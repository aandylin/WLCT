-- WLCT Supabase schema
-- Run in the Supabase dashboard: SQL Editor > New query > paste > Run.
-- Safe to run on a fresh project. All tables use row-level security (RLS).
--
-- Privacy model:
--   * Workouts and meals are private to their owner by default.
--   * A workout or meal becomes visible to a user only when it is attached to a post
--     by someone they follow (or by themselves).
--   * Posts are visible to their author and to the author's followers.
--   * Profiles (username, avatar, bio) are visible to every signed-in user.
--
-- Weights are stored in kg, matching the app. Macros are stored in grams.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  username     text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text,
  avatar_path  text,
  bio          text check (char_length(bio) <= 280),
  unit         text not null default 'lb' check (unit in ('kg', 'lb')),
  created_at   timestamptz not null default now()
);

-- Create a profile row automatically when someone signs up.
-- The app can pass { username } in signUp options.data; otherwise one is generated.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  wanted text := lower(coalesce(new.raw_user_meta_data ->> 'username', ''));
  final_name text;
begin
  if wanted ~ '^[a-z0-9_]{3,20}$' and not exists (select 1 from public.profiles where username = wanted) then
    final_name := wanted;
  else
    final_name := 'user_' || substr(replace(new.id::text, '-', ''), 1, 10);
  end if;

  insert into public.profiles (id, username) values (new.id, final_name);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Follows
-- ---------------------------------------------------------------------------
create table public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  followee_id uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index follows_followee_idx on public.follows (followee_id);

-- ---------------------------------------------------------------------------
-- Exercises (global library rows have owner_id null; users can add their own)
-- ---------------------------------------------------------------------------
create table public.exercises (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid references public.profiles (id) on delete cascade,
  name         text not null,
  muscle_group text,
  created_at   timestamptz not null default now()
);
create unique index exercises_global_name_idx on public.exercises (lower(name)) where owner_id is null;
create unique index exercises_owner_name_idx on public.exercises (owner_id, lower(name)) where owner_id is not null;

-- ---------------------------------------------------------------------------
-- Workouts: workout -> exercises in the workout -> sets
-- ---------------------------------------------------------------------------
create table public.workouts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title      text not null default 'Workout',
  notes      text,
  started_at timestamptz not null default now(),
  ended_at   timestamptz,
  created_at timestamptz not null default now()
);
create index workouts_user_started_idx on public.workouts (user_id, started_at desc);

create table public.workout_exercises (
  id          uuid primary key default gen_random_uuid(),
  workout_id  uuid not null references public.workouts (id) on delete cascade,
  exercise_id uuid references public.exercises (id) on delete set null,
  name        text not null,   -- copied from the exercise so history survives edits/deletes
  position    int  not null default 0,
  notes       text
);
create index workout_exercises_workout_idx on public.workout_exercises (workout_id, position);

create table public.sets (
  id                  uuid primary key default gen_random_uuid(),
  workout_exercise_id uuid not null references public.workout_exercises (id) on delete cascade,
  position            int not null default 0,
  weight_kg           numeric(7, 2) not null check (weight_kg >= 0),
  reps                int not null check (reps >= 1),
  is_warmup           boolean not null default false,
  created_at          timestamptz not null default now()
);
create index sets_workout_exercise_idx on public.sets (workout_exercise_id, position);

-- ---------------------------------------------------------------------------
-- Meals: meal -> food items
-- ---------------------------------------------------------------------------
create table public.meals (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  eaten_at   timestamptz not null default now(),
  eaten_on   date not null default current_date,   -- the user's local day; the app sends it explicitly
  notes      text,
  photo_path text,                                  -- path in the food-photos bucket, never base64
  source     text not null default 'manual' check (source in ('manual', 'scan')),
  created_at timestamptz not null default now()
);
create index meals_user_day_idx on public.meals (user_id, eaten_on desc);

create table public.meal_items (
  id        uuid primary key default gen_random_uuid(),
  meal_id   uuid not null references public.meals (id) on delete cascade,
  name      text not null,
  portion   text,
  calories  numeric(7, 1) not null check (calories >= 0),
  protein_g numeric(6, 1) not null default 0 check (protein_g >= 0),
  carbs_g   numeric(6, 1) not null default 0 check (carbs_g >= 0),
  fat_g     numeric(6, 1) not null default 0 check (fat_g >= 0)
);
create index meal_items_meal_idx on public.meal_items (meal_id);

-- Per-meal totals, computed on read. security_invoker makes the view obey the caller's RLS.
create view public.meal_totals with (security_invoker = true) as
select
  m.id as meal_id,
  m.user_id,
  m.eaten_on,
  coalesce(sum(i.calories), 0)  as calories,
  coalesce(sum(i.protein_g), 0) as protein_g,
  coalesce(sum(i.carbs_g), 0)   as carbs_g,
  coalesce(sum(i.fat_g), 0)     as fat_g
from public.meals m
left join public.meal_items i on i.meal_id = m.id
group by m.id;

-- ---------------------------------------------------------------------------
-- Social: posts, likes, comments
-- ---------------------------------------------------------------------------
create table public.posts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind       text not null check (kind in ('workout', 'meal', 'text')),
  caption    text check (char_length(caption) <= 1000),
  workout_id uuid references public.workouts (id) on delete cascade,
  meal_id    uuid references public.meals (id) on delete cascade,
  photo_path text,                                  -- path in the post-photos bucket
  created_at timestamptz not null default now(),
  -- a post points at exactly what its kind says
  check (
    (kind = 'workout' and workout_id is not null and meal_id is null) or
    (kind = 'meal'    and meal_id is not null and workout_id is null) or
    (kind = 'text'    and workout_id is null and meal_id is null)
  )
);
create index posts_user_created_idx on public.posts (user_id, created_at desc);
create index posts_created_idx on public.posts (created_at desc);

create table public.likes (
  post_id    uuid not null references public.posts (id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table public.comments (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts (id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);
create index comments_post_idx on public.comments (post_id, created_at);

-- ---------------------------------------------------------------------------
-- Helper functions for policies
-- ---------------------------------------------------------------------------
-- security definer so these can read follows/posts without recursing through RLS.
create or replace function public.is_following(target uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.follows
    where follower_id = auth.uid() and followee_id = target
  );
$$;

create or replace function public.can_view_post(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_user = auth.uid() or public.is_following(p_user);
$$;

-- True if a post the caller may view shows this workout / meal.
create or replace function public.workout_shared_with_me(w uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.posts p
    where p.workout_id = w and public.can_view_post(p.user_id)
  );
$$;

create or replace function public.meal_shared_with_me(m uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.posts p
    where p.meal_id = m and public.can_view_post(p.user_id)
  );
$$;

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table public.profiles          enable row level security;
alter table public.follows           enable row level security;
alter table public.exercises         enable row level security;
alter table public.workouts          enable row level security;
alter table public.workout_exercises enable row level security;
alter table public.sets              enable row level security;
alter table public.meals             enable row level security;
alter table public.meal_items        enable row level security;
alter table public.posts             enable row level security;
alter table public.likes             enable row level security;
alter table public.comments          enable row level security;

-- profiles
create policy "profiles: signed-in users can read"
  on public.profiles for select to authenticated using (true);
create policy "profiles: update own"
  on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- follows
create policy "follows: read own relationships"
  on public.follows for select to authenticated
  using (follower_id = auth.uid() or followee_id = auth.uid());
create policy "follows: follow as yourself"
  on public.follows for insert to authenticated with check (follower_id = auth.uid());
create policy "follows: unfollow as yourself"
  on public.follows for delete to authenticated using (follower_id = auth.uid());

-- exercises
create policy "exercises: read global and own"
  on public.exercises for select to authenticated
  using (owner_id is null or owner_id = auth.uid());
create policy "exercises: insert own"
  on public.exercises for insert to authenticated with check (owner_id = auth.uid());
create policy "exercises: update own"
  on public.exercises for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "exercises: delete own"
  on public.exercises for delete to authenticated using (owner_id = auth.uid());

-- workouts
create policy "workouts: read own or shared via a post"
  on public.workouts for select to authenticated
  using (user_id = auth.uid() or public.workout_shared_with_me(id));
create policy "workouts: insert own"
  on public.workouts for insert to authenticated with check (user_id = auth.uid());
create policy "workouts: update own"
  on public.workouts for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "workouts: delete own"
  on public.workouts for delete to authenticated using (user_id = auth.uid());

-- workout_exercises (reads follow the parent workout's visibility)
create policy "workout_exercises: read if workout visible"
  on public.workout_exercises for select to authenticated
  using (exists (select 1 from public.workouts w where w.id = workout_id));
create policy "workout_exercises: write own"
  on public.workout_exercises for all to authenticated
  using (exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = auth.uid()))
  with check (exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = auth.uid()));

-- sets
create policy "sets: read if workout visible"
  on public.sets for select to authenticated
  using (exists (select 1 from public.workout_exercises we where we.id = workout_exercise_id));
create policy "sets: write own"
  on public.sets for all to authenticated
  using (exists (
    select 1 from public.workout_exercises we
    join public.workouts w on w.id = we.workout_id
    where we.id = workout_exercise_id and w.user_id = auth.uid()))
  with check (exists (
    select 1 from public.workout_exercises we
    join public.workouts w on w.id = we.workout_id
    where we.id = workout_exercise_id and w.user_id = auth.uid()));

-- meals
create policy "meals: read own or shared via a post"
  on public.meals for select to authenticated
  using (user_id = auth.uid() or public.meal_shared_with_me(id));
create policy "meals: insert own"
  on public.meals for insert to authenticated with check (user_id = auth.uid());
create policy "meals: update own"
  on public.meals for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "meals: delete own"
  on public.meals for delete to authenticated using (user_id = auth.uid());

-- meal_items
create policy "meal_items: read if meal visible"
  on public.meal_items for select to authenticated
  using (exists (select 1 from public.meals m where m.id = meal_id));
create policy "meal_items: write own"
  on public.meal_items for all to authenticated
  using (exists (select 1 from public.meals m where m.id = meal_id and m.user_id = auth.uid()))
  with check (exists (select 1 from public.meals m where m.id = meal_id and m.user_id = auth.uid()));

-- posts: the home feed is just "select from posts order by created_at desc"; RLS limits it
-- to your own posts and posts from people you follow.
create policy "posts: read own and followed"
  on public.posts for select to authenticated using (public.can_view_post(user_id));
create policy "posts: insert own (and only share things you own)"
  on public.posts for insert to authenticated
  with check (
    user_id = auth.uid()
    and (workout_id is null or exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = auth.uid()))
    and (meal_id    is null or exists (select 1 from public.meals    m where m.id = meal_id    and m.user_id = auth.uid()))
  );
create policy "posts: update own caption"
  on public.posts for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "posts: delete own"
  on public.posts for delete to authenticated using (user_id = auth.uid());

-- likes
create policy "likes: read on visible posts"
  on public.likes for select to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id));
create policy "likes: like as yourself"
  on public.likes for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.posts p where p.id = post_id));
create policy "likes: unlike as yourself"
  on public.likes for delete to authenticated using (user_id = auth.uid());

-- comments
create policy "comments: read on visible posts"
  on public.comments for select to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id));
create policy "comments: comment as yourself"
  on public.comments for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.posts p where p.id = post_id));
create policy "comments: delete own"
  on public.comments for delete to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Storage: private buckets. Files live at <user_id>/<filename>; the app uses signed URLs.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', false),
       ('food-photos', 'food-photos', false),
       ('post-photos', 'post-photos', false)
on conflict (id) do nothing;

-- Owners can upload, replace and delete files in their own folder.
create policy "storage: write own folder"
  on storage.objects for all to authenticated
  using (
    bucket_id in ('avatars', 'food-photos', 'post-photos')
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id in ('avatars', 'food-photos', 'post-photos')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Anyone signed in can read avatars.
create policy "storage: read avatars"
  on storage.objects for select to authenticated using (bucket_id = 'avatars');

-- Post photos are readable by the author and their followers.
create policy "storage: read post photos of people you follow"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'post-photos'
    and public.can_view_post(((storage.foldername(name))[1])::uuid)
  );

-- food-photos stay private to the owner (covered by the "write own folder" policy above).
-- To show a meal photo in the feed, copy it into post-photos when creating the post.

-- ---------------------------------------------------------------------------
-- Seed: a starter global exercise library (optional; edit freely)
-- ---------------------------------------------------------------------------
insert into public.exercises (owner_id, name, muscle_group) values
  (null, 'Bench Press', 'Chest'),
  (null, 'Incline Dumbbell Press', 'Chest'),
  (null, 'Overhead Press', 'Shoulders'),
  (null, 'Lateral Raise', 'Shoulders'),
  (null, 'Barbell Row', 'Back'),
  (null, 'Pull-up', 'Back'),
  (null, 'Lat Pulldown', 'Back'),
  (null, 'Squat', 'Legs'),
  (null, 'Romanian Deadlift', 'Legs'),
  (null, 'Deadlift', 'Back'),
  (null, 'Leg Press', 'Legs'),
  (null, 'Barbell Curl', 'Arms'),
  (null, 'Triceps Pushdown', 'Arms')
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- API access (grants)
-- Some Supabase projects do not expose new tables to the API automatically.
-- Grants say which roles may touch a table at all; the RLS policies above then decide
-- which ROWS they may touch. Signed-out visitors (anon) get nothing, by design.
-- When you add a table later, add its grant here too (and enable RLS on it).
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on
  public.profiles, public.follows, public.exercises,
  public.workouts, public.workout_exercises, public.sets,
  public.meals, public.meal_items,
  public.posts, public.likes, public.comments
to authenticated;

grant select on public.meal_totals to authenticated;

-- ---------------------------------------------------------------------------
-- Phase 3: routines and folders (same as supabase/migrations/003_routines.sql)
-- ---------------------------------------------------------------------------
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

-- Set types and rep ranges (same as supabase/migrations/004_set_types.sql)
-- Phase 3: set types and rep ranges. Run once in the SQL Editor, after 003_routines.sql.
-- Only adds columns, so existing grants and row-level security still apply.
alter table public.sets
  add column set_type text not null default 'normal' check (set_type in ('normal', 'warmup', 'drop', 'failure')),
  add column reps_min int check (reps_min > 0),
  add column reps_max int check (reps_max > 0);

alter table public.routine_sets
  add column set_type text not null default 'normal' check (set_type in ('normal', 'warmup', 'drop', 'failure')),
  add column reps_min int check (reps_min > 0),
  add column reps_max int check (reps_max > 0);

alter table public.workout_exercises add column rep_range boolean not null default false;
alter table public.routine_exercises add column rep_range boolean not null default false;

-- set_type replaces the older sets.is_warmup column, which the app will not write to.

-- Notes and attachments (same as supabase/migrations/005_notes_and_custom_exercises.sql)
-- Phase 3: exercise notes and custom-exercise attachments. Run once, after 004_set_types.sql.
-- Only adds columns, so existing grants and row-level security still apply.
-- (workout_exercises already has notes, and exercises already has muscle_group.)
alter table public.routine_exercises add column notes text check (char_length(notes) <= 500);
alter table public.exercises add column attachment text;
