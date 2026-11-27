-- Run this ONCE in Supabase: SQL Editor -> New query -> paste -> Run

create table if not exists admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists site_content (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

create table if not exists posts (
  id bigint generated always as identity primary key,
  title text not null,
  body text,
  image_url text,
  created_at timestamptz not null default now()
);

create or replace function is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (select 1 from admins where user_id = auth.uid())
$$;

alter table admins       enable row level security;
alter table site_content enable row level security;
alter table posts        enable row level security;

-- admins: a user can only see their own row; nobody can write from the browser
create policy "admin reads own row" on admins
  for select using (user_id = auth.uid());

-- everyone can READ the website content, only admins can change it
create policy "public read content" on site_content
  for select using (true);
create policy "admin write content" on site_content
  for all using (is_admin()) with check (is_admin());

create policy "public read posts" on posts
  for select using (true);
create policy "admin write posts" on posts
  for all using (is_admin()) with check (is_admin());

-- image storage bucket (public so visitors can see images)
insert into storage.buckets (id, name, public)
values ('site-images', 'site-images', true)
on conflict (id) do nothing;

create policy "public read images" on storage.objects
  for select using (bucket_id = 'site-images');
create policy "admin upload images" on storage.objects
  for insert with check (bucket_id = 'site-images' and is_admin());
create policy "admin update images" on storage.objects
  for update using (bucket_id = 'site-images' and is_admin());
create policy "admin delete images" on storage.objects
  for delete using (bucket_id = 'site-images' and is_admin());

-- AFTER you create your admin user (Authentication -> Users -> Add user),
-- run this with your real email:
-- insert into admins (user_id) select id from auth.users where email = 'YOUR_EMAIL_HERE';
