-- Habit Forge 2027 — Supabase Postgres Schema with Row Level Security (RLS)
-- Run this once in your Supabase Dashboard -> SQL Editor.

create table if not exists public.hf_habits (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  title text not null,
  subtitle text,
  category text not null,
  kind text not null,
  target double precision not null,
  step double precision not null,
  unit text not null,
  schedule_days jsonb not null default '[0,1,2,3,4,5,6]'::jsonb,
  preset_group text not null default 'custom',
  sort_order integer not null default 0,
  archived_at timestamptz,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

create table if not exists public.hf_daily_logs (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  date_key text not null,
  habit_id text not null,
  value double precision not null default 0,
  target_snapshot double precision not null,
  completed boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.hf_freezes (
  user_id uuid not null references auth.users (id) on delete cascade,
  date_key text not null,
  reason text,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, date_key)
);

create table if not exists public.hf_settings (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null,
  value text not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

create index if not exists idx_hf_daily_logs_user_date
  on public.hf_daily_logs (user_id, date_key);

create index if not exists idx_hf_habits_user_sort
  on public.hf_habits (user_id, sort_order);

-- Enable Row Level Security so each account only accesses its own data
alter table public.hf_habits enable row level security;
alter table public.hf_daily_logs enable row level security;
alter table public.hf_freezes enable row level security;
alter table public.hf_settings enable row level security;

drop policy if exists "hf_habits_own" on public.hf_habits;
create policy "hf_habits_own" on public.hf_habits
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "hf_daily_logs_own" on public.hf_daily_logs;
create policy "hf_daily_logs_own" on public.hf_daily_logs
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "hf_freezes_own" on public.hf_freezes;
create policy "hf_freezes_own" on public.hf_freezes
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "hf_settings_own" on public.hf_settings;
create policy "hf_settings_own" on public.hf_settings
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Enable instant Supabase Realtime WebSocket broadcasts (idempotent)
do $$
declare
  tbl text;
begin
  foreach tbl in array array['hf_habits', 'hf_daily_logs', 'hf_freezes', 'hf_settings'] loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end $$;
