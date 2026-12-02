begin;
create function public.publish_day_scores(p_scores jsonb)
returns void language plpgsql security invoker set search_path='' as $$
declare
  entry record;
begin
  if not exists(select 1 from public.organizers where user_id=auth.uid()) then
    raise exception 'Organizer access required';
  end if;
  if jsonb_typeof(p_scores) is distinct from 'array' then
    raise exception 'Provide an array of match scores';
  end if;
  if jsonb_array_length(p_scores) not between 1 and 2 then
    raise exception 'Enter one or two scores for the matchday';
  end if;
  for entry in select * from jsonb_to_recordset(p_scores) as x(match_id int,home_goals int,away_goals int,shootout_winner text) order by match_id loop
    perform public.publish_score(entry.match_id,entry.home_goals,entry.away_goals,entry.shootout_winner);
  end loop;
end $$;
revoke all on function public.publish_day_scores(jsonb) from public;
grant execute on function public.publish_day_scores(jsonb) to authenticated;
commit;
