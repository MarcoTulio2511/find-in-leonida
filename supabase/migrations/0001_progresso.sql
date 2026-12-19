-- Diário de Leonida: progresso privado por usuário.
-- O catálogo (missões, colecionáveis, mapa) é estático no front-end;
-- o banco guarda só o que você marcou.

create table if not exists public.story_progress (
  user_id         uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  last_mission_id text,
  source          text not null default 'manual' check (source in ('manual', 'save')),
  save_label      text,
  updated_at      timestamptz not null default now()
);

create table if not exists public.collected_items (
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  item_id      text not null,
  collected_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

create table if not exists public.activity_log (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind       text not null check (kind in ('mission_done', 'mission_undone', 'item_collected', 'item_uncollected')),
  ref_id     text,
  source     text not null default 'manual' check (source in ('manual', 'save')),
  created_at timestamptz not null default now()
);

create index if not exists activity_log_user_created_idx on public.activity_log (user_id, created_at desc);

alter table public.story_progress  enable row level security;
alter table public.collected_items enable row level security;
alter table public.activity_log    enable row level security;

-- Cada usuário só enxerga e altera as próprias linhas.
drop policy if exists "own progress" on public.story_progress;
create policy "own progress" on public.story_progress
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "own items" on public.collected_items;
create policy "own items" on public.collected_items
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "own activity" on public.activity_log;
create policy "own activity" on public.activity_log
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.story_progress, public.collected_items, public.activity_log from anon;
grant select, insert, update, delete on public.story_progress, public.collected_items, public.activity_log to authenticated;
