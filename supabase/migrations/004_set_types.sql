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
