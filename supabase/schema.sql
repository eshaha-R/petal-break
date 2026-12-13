-- Petal Break cloud sync: one row per signed-in user holding their whole garden.
-- Paste this into Supabase: SQL Editor > New query > Run. Safe to run more than once.

create table if not exists public.saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- New Supabase projects no longer expose new tables to the Data API automatically,
-- so grant the signed-in role access explicitly (row-level security below still
-- limits each user to their own row). Nothing is granted to anonymous visitors.
grant select, insert, update on table public.saves to authenticated;
revoke all on table public.saves from anon;

-- Row-level security: every user can only ever see and change their own row.
alter table public.saves enable row level security;

drop policy if exists "read own save" on public.saves;
create policy "read own save" on public.saves
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "insert own save" on public.saves;
create policy "insert own save" on public.saves
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "update own save" on public.saves;
create policy "update own save" on public.saves
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Keep gardens a sensible size (a few years of play is well under this).
alter table public.saves drop constraint if exists saves_data_size;
alter table public.saves add constraint saves_data_size check (pg_column_size(data) < 500000);
