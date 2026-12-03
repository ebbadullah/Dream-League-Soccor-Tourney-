begin;

create table if not exists public.news (
  id bigint generated always as identity primary key,
  title text not null check (char_length(trim(title)) between 3 and 140),
  category text not null default 'Tournament' check (category in ('Match Report','Announcement','Squads','Knockout Watch','Tournament')),
  summary text not null check (char_length(trim(summary)) between 10 and 320),
  body text not null check (char_length(trim(body)) between 10 and 4000),
  image_url text,
  featured boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.news enable row level security;

revoke all on public.news from anon, authenticated;
grant select on public.news to anon, authenticated;
grant insert, update, delete on public.news to authenticated;

create policy read_news on public.news
  for select to anon, authenticated
  using (true);

create policy manage_news_insert on public.news
  for insert to authenticated
  with check (exists (select 1 from public.organizers where user_id = auth.uid()));

create policy manage_news_update on public.news
  for update to authenticated
  using (exists (select 1 from public.organizers where user_id = auth.uid()))
  with check (exists (select 1 from public.organizers where user_id = auth.uid()));

create policy manage_news_delete on public.news
  for delete to authenticated
  using (exists (select 1 from public.organizers where user_id = auth.uid()));

insert into storage.buckets (id, name, public)
values ('news-images', 'news-images', true)
on conflict (id) do nothing;

create policy public_read_news_images on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'news-images');

create policy organizer_upload_news_images on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'news-images'
    and exists (select 1 from public.organizers where user_id = auth.uid())
  );

create policy organizer_delete_news_images on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'news-images'
    and exists (select 1 from public.organizers where user_id = auth.uid())
  );

commit;
