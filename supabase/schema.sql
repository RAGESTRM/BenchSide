-- BenchSide account schema (2.6.0+). Run once in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
-- Safe to re-run.
--
-- Supabase keeps only the account (auth.users, managed by Supabase) and harmless app preferences.
-- Research data (protocols, runs, tables, plate maps, notes, counters, equations, backups) is stored in
-- each user's own Google Drive app folder, never here.

create table if not exists public.user_settings (
  user_id    uuid   primary key default auth.uid() references auth.users (id) on delete cascade,
  settings   jsonb  not null default '{}'::jsonb,  -- alert sound, sort order, calculator tab, sync switches
  updated_at bigint not null default 0,            -- client time (ms); newest wins
  constraint settings_size check (octet_length(settings::text) < 100000)
);

alter table public.user_settings enable row level security;

drop policy if exists "read own settings"   on public.user_settings;
drop policy if exists "insert own settings" on public.user_settings;
drop policy if exists "update own settings" on public.user_settings;
create policy "read own settings"   on public.user_settings for select to authenticated using ((select auth.uid()) = user_id);
create policy "insert own settings" on public.user_settings for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own settings" on public.user_settings for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Lets the keep-alive job (.github/workflows/keepalive.yml) touch the database without reading anyone's data.
create or replace function public.ping()
returns text
language sql
security invoker
set search_path = ''
as $$ select 'ok'::text $$;
grant execute on function public.ping() to anon, authenticated;

-- "Delete my account" on the Account page. A person can only delete themselves: the function takes no input and uses
-- the id of the signed-in session. Their row in user_settings goes with it (on delete cascade).
create or replace function public.delete_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Not signed in' using errcode = '28000'; end if;
  delete from auth.users where id = auth.uid();
end;
$$;
revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;

-- Version 2.5.0 synced research data into a table called public.items. 2.6.0 no longer uses it.
-- If you ran the 2.5.0 schema and want it gone (each device still has its own copy, and 2.6.0 uploads
-- that copy to Google Drive on first sign-in), uncomment the next line and run it:
-- drop table if exists public.items cascade;
