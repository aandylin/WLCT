-- Phase 3: routines and folders
-- Run once in the Supabase SQL Editor (after schema.sql). Private to each user.

create table public.routine_folders (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 60),
  position   int  not null default 0,
  created_at timestamptz not null default now()
);
create index routine_folders_user_idx on public.routine_folders (user_id, position);

create table public.routines (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  folder_id  uuid references public.routine_folders (id) on delete set null,  -- null = not in a folder
  name       text not null check (char_length(name) between 1 and 80),
  notes      text,
  position   int  not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index routines_user_idx on public.routines (user_id, folder_id, position);

create table public.routine_exercises (
  id          uuid primary key default gen_random_uuid(),
  routine_id  uuid not null references public.routines (id) on delete cascade,
  exercise_id uuid references public.exercises (id) on delete set null,
  name        text not null,   -- copied so the routine survives exercise edits
  position    int  not null default 0
);
create index routine_exercises_routine_idx on public.routine_exercises (routine_id, position);

create table public.routine_sets (
  id                  uuid primary key default gen_random_uuid(),
  routine_exercise_id uuid not null references public.routine_exercises (id) on delete cascade,
  position            int not null default 0,
  target_weight_kg    numeric(7, 2) not null default 0 check (target_weight_kg >= 0),
  target_reps         int not null default 0 check (target_reps >= 0)
);
create index routine_sets_exercise_idx on public.routine_sets (routine_exercise_id, position);

alter table public.routine_folders   enable row level security;
alter table public.routines          enable row level security;
alter table public.routine_exercises enable row level security;
alter table public.routine_sets      enable row level security;

create policy "routine_folders: own"
  on public.routine_folders for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- A routine can only point at one of your own folders.
create policy "routines: own"
  on public.routines for all to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and (folder_id is null or exists (
      select 1 from public.routine_folders f where f.id = folder_id and f.user_id = auth.uid()))
  );

create policy "routine_exercises: own"
  on public.routine_exercises for all to authenticated
  using (exists (select 1 from public.routines r where r.id = routine_id and r.user_id = auth.uid()))
  with check (exists (select 1 from public.routines r where r.id = routine_id and r.user_id = auth.uid()));

create policy "routine_sets: own"
  on public.routine_sets for all to authenticated
  using (exists (
    select 1 from public.routine_exercises re
    join public.routines r on r.id = re.routine_id
    where re.id = routine_exercise_id and r.user_id = auth.uid()))
  with check (exists (
    select 1 from public.routine_exercises re
    join public.routines r on r.id = re.routine_id
    where re.id = routine_exercise_id and r.user_id = auth.uid()));

-- This project does not expose new tables automatically, so grant access explicitly.
-- (Row-level security above still limits every row to its owner.)
grant select, insert, update, delete on
  public.routine_folders, public.routines, public.routine_exercises, public.routine_sets
to authenticated;
