begin;
create table public.team_requests (
  user_id uuid primary key references auth.users(id) on delete cascade,
  team text not null check (team in ('croatia','argentina','barcelona','baloch','velorex','alnassr')),
  status text not null default 'pending' check (status in ('pending','approved','rejected'))
);
create unique index one_approved_account_per_team on public.team_requests(team) where status='approved';
alter table public.team_requests enable row level security;
create table public.organizers (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.organizers enable row level security;
create policy own_organizer on public.organizers for select to authenticated using (auth.uid()=user_id);
create policy read_team_requests on public.team_requests for select to authenticated
using (auth.uid()=user_id or exists (select 1 from public.organizers where user_id=auth.uid()));
create policy decide_team_requests on public.team_requests for update to authenticated
using (exists (select 1 from public.organizers where user_id=auth.uid()))
with check (exists (select 1 from public.organizers where user_id=auth.uid()));
create policy request_own_team on public.team_requests for insert to authenticated
with check (auth.uid()=user_id and status='pending');
revoke all on public.team_requests,public.organizers from anon,authenticated;
grant select on public.team_requests,public.organizers to authenticated;
grant insert(user_id,team),update(status) on public.team_requests to authenticated;

create table public.group_fixtures (
  match_id integer primary key, home text not null, away text not null
);
insert into public.group_fixtures values
(1,'croatia','argentina'),(2,'barcelona','baloch'),(3,'velorex','alnassr'),
(4,'croatia','barcelona'),(5,'argentina','velorex'),(6,'baloch','alnassr'),
(7,'croatia','baloch'),(8,'barcelona','velorex'),(9,'argentina','alnassr'),
(10,'croatia','velorex'),(11,'argentina','baloch'),(12,'barcelona','alnassr'),
(13,'croatia','alnassr'),(14,'argentina','barcelona'),(15,'baloch','velorex');
alter table public.group_fixtures enable row level security;
revoke all on public.group_fixtures from anon,authenticated;

create table public.results (
  match_id integer primary key check (match_id between 1 and 18),
  home_goals integer not null check (home_goals between 0 and 99),
  away_goals integer not null check (away_goals between 0 and 99),
  shootout_winner text
);
alter table public.results enable row level security;
create policy read_results on public.results for select to anon,authenticated using (true);
revoke all on public.results from anon,authenticated;
grant select on public.results to anon,authenticated;

create function public.publish_score(p_match int,p_home int,p_away int,p_shootout text default null)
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
    select array_agg(team order by pts desc,gd desc,goals desc,team collate "C") into seeds from ranked;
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

create function public.clear_score(p_match int)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not exists(select 1 from public.organizers where user_id=auth.uid()) then
    raise exception 'Organizer access required';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(26012026);
  if exists(select 1 from public.results where (p_match<=15 and match_id>=16) or (p_match in (16,17) and match_id=18)) then
    raise exception 'Clear dependent knockout scores first';
  end if;
  delete from public.results where match_id=p_match;
end $$;
revoke all on function public.publish_score(int,int,int,text),public.clear_score(int) from public;
grant execute on function public.publish_score(int,int,int,text),public.clear_score(int) to authenticated;
commit;
