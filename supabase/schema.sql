-- LIFE OS optional cloud backup.
-- Run this once in your Supabase project: Dashboard -> SQL Editor -> New query -> paste -> Run.
--
-- One row per user holds that user's whole LIFE OS data set as JSON.
-- Row Level Security guarantees each person can only ever read or write their own row,
-- which is what makes it safe for the public "anon" key to live in a web app.

create table if not exists public.life_os_backups (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb       not null,
  updated_at timestamptz not null default now()
);

alter table public.life_os_backups enable row level security;

drop policy if exists "Users read their own backup"   on public.life_os_backups;
drop policy if exists "Users insert their own backup" on public.life_os_backups;
drop policy if exists "Users update their own backup" on public.life_os_backups;
drop policy if exists "Users delete their own backup" on public.life_os_backups;

create policy "Users read their own backup"
  on public.life_os_backups for select
  using (auth.uid() = user_id);

create policy "Users insert their own backup"
  on public.life_os_backups for insert
  with check (auth.uid() = user_id);

create policy "Users update their own backup"
  on public.life_os_backups for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users delete their own backup"
  on public.life_os_backups for delete
  using (auth.uid() = user_id);
