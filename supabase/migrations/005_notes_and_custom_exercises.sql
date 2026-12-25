-- Phase 3: exercise notes and custom-exercise attachments. Run once, after 004_set_types.sql.
-- Only adds columns, so existing grants and row-level security still apply.
-- (workout_exercises already has notes, and exercises already has muscle_group.)
alter table public.routine_exercises add column notes text check (char_length(notes) <= 500);
alter table public.exercises add column attachment text;
