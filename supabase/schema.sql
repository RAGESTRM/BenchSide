-- Benchside sync schema. Run once in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
-- Safe to re-run.
--
-- One row per synced item (protocol, run, table, plate map, note, counter or equation) per user.
-- Row-level security means a signed-in user can only ever read or write their own rows,
-- which is why the app can safely ship the public "publishable" (anon) key.

create table if not exists public.items (
  user_id           uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  id                text        not null,
  kind              text        not null,
  data              jsonb,
  updated_at        bigint      not null,                -- client edit time (ms since epoch); newest edit wins
  deleted           boolean     not null default false,  -- tombstone, so deletions reach other devices
  server_updated_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id),
  constraint item_size check (octet_length(coalesce(data::text, '')) < 5000000)
);

-- Kinds the app syncs. Dropped and re-added so re-running this file upgrades older installs.
alter table public.items drop constraint if exists items_kind_check;
alter table public.items add constraint items_kind_check
  check (kind in ('protocol', 'plate', 'dataset', 'run', 'note', 'counter', 'equation'));

create index if not exists items_user_server_updated on public.items (user_id, server_updated_at);

alter table public.items enable row level security;

drop policy if exists "read own items"   on public.items;
drop policy if exists "insert own items" on public.items;
drop policy if exists "update own items" on public.items;
drop policy if exists "delete own items" on public.items;
create policy "read own items"   on public.items for select to authenticated using ((select auth.uid()) = user_id);
create policy "insert own items" on public.items for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own items" on public.items for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own items" on public.items for delete to authenticated using ((select auth.uid()) = user_id);

-- Newest edit wins, enforced on the server too: an update carrying an older edit time is ignored,
-- so a phone that was offline can't overwrite newer work from the web app.
create or replace function public.items_newest_wins()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.updated_at < old.updated_at then
    return old;
  end if;
  new.server_updated_at := clock_timestamp();
  return new;
end;
$$;

drop trigger if exists items_newest_wins on public.items;
create trigger items_newest_wins
  before update on public.items
  for each row execute function public.items_newest_wins();

-- Lets the keep-alive job (.github/workflows/keepalive.yml) touch the database without reading anyone's data.
create or replace function public.ping()
returns text
language sql
security invoker
set search_path = ''
as $$ select 'ok'::text $$;
grant execute on function public.ping() to anon, authenticated;
