begin;
create table public.point_adjustments (
  id bigint generated always as identity primary key,
  team text not null check (team in ('croatia','argentina','barcelona','baloch','velorex','alnassr')),
  delta int not null check (delta between -99 and 99 and delta<>0),
  reason text not null check (char_length(trim(reason)) between 1 and 160),
  created_at timestamptz not null default now()
);
alter table public.point_adjustments enable row level security;
revoke all on public.point_adjustments from anon,authenticated;
grant select on public.point_adjustments to anon,authenticated;
create policy read_point_adjustments on public.point_adjustments for select to anon,authenticated using(true);
create function public.add_point_adjustment(p_team text,p_delta int,p_reason text)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not exists(select 1 from public.organizers where user_id=auth.uid()) then
    raise exception 'Organizer access required';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(26012026);
  if exists(select 1 from public.results where match_id>=16) then
    raise exception 'Clear knockout scores before changing points';
  end if;
  insert into public.point_adjustments(team,delta,reason) values(p_team,p_delta,trim(p_reason));
end $$;
revoke all on function public.add_point_adjustment(text,int,text) from public;
grant execute on function public.add_point_adjustment(text,int,text) to authenticated;
create or replace function public.publish_score(p_match int,p_home int,p_away int,p_shootout text default null)
returns void language plpgsql security definer set search_path='' as $$
declare
  seeds text[];
  side_home text;
  side_away text;
begin
  if not exists(select 1 from public.organizers where user_id=auth.uid()) then
    raise exception 'Organizer access required';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(26012026);
  if p_match is null or p_match not between 1 and 18 then raise exception 'Unknown match'; end if;
  if p_match <= 15 then
    if exists(select 1 from public.results where match_id>=16) then
      raise exception 'Clear knockout scores before changing group results';
    end if;
    if p_shootout is not null then raise exception 'Group games have no shootout'; end if;
  else
    if (select count(*) from public.results where match_id<=15) <> 15 then
      raise exception 'Publish all group scores first';
    end if;
    if p_match < 18 and exists(select 1 from public.results where match_id=18) then
      raise exception 'Clear the final score before changing semi-finals';
    end if;
    with sides as (
      select f.home as team,r.home_goals as gf,r.away_goals as ga from public.group_fixtures f join public.results r using(match_id)
      union all
      select f.away,r.away_goals,r.home_goals from public.group_fixtures f join public.results r using(match_id)
    ), ranked as (
      select team,sum(case when gf>ga then 3 when gf=ga then 1 else 0 end) pts,sum(gf-ga) gd,sum(gf) goals
      from sides group by team
    )
    select array_agg(r.team order by r.pts + coalesce(a.delta,0) desc,r.gd desc,r.goals desc,r.team collate "C")
    into seeds from ranked r left join
    (select team,sum(delta) as delta from public.point_adjustments group by team) a on a.team=r.team;
    if p_match=16 then side_home:=seeds[1]; side_away:=seeds[4];
    elsif p_match=17 then side_home:=seeds[2]; side_away:=seeds[3];
    else
      select case when home_goals>away_goals then seeds[1] when home_goals<away_goals then seeds[4] else shootout_winner end
        into side_home from public.results where match_id=16;
      select case when home_goals>away_goals then seeds[2] when home_goals<away_goals then seeds[3] else shootout_winner end
        into side_away from public.results where match_id=17;
      if side_home is null or side_away is null then raise exception 'Publish both semi-finals first'; end if;
    end if;
    if p_home=p_away and (p_shootout is null or p_shootout not in (side_home,side_away)) then
      raise exception 'Choose the shootout winner';
    elsif p_home<>p_away and p_shootout is not null then
      raise exception 'A shootout winner only applies to a tied score';
    end if;
  end if;
  insert into public.results values (p_match,p_home,p_away,p_shootout)
  on conflict (match_id) do update set home_goals=excluded.home_goals,away_goals=excluded.away_goals,shootout_winner=excluded.shootout_winner;
end $$;

commit;
