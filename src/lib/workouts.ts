import type { LoggedSet, Workout, WorkoutSet } from './types';
import { uid } from './utils';
import { upgradeName } from './exercises';
import { isWorkingSet } from './sets';

export const defaultTitle = (ts: number) => {
  const h = new Date(ts).getHours();
  const part = h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : h < 21 ? 'Evening' : 'Night';
  return `${part} Workout`;
};

export const blankSet = (from?: { weight: number; reps: number; repsMin?: number; repsMax?: number }): LoggedSet => ({
  id: uid(),
  weight: from?.weight ?? 0,
  reps: from?.reps ?? 0,
  repsMin: from?.repsMin,
  repsMax: from?.repsMax,
  done: false,
});

// Volume counts completed working sets only (no warm-ups).
export const workoutVolume = (w: Workout) =>
  w.exercises.reduce((a, e) => a + e.sets.filter((s) => s.done && isWorkingSet(s)).reduce((b, s) => b + s.weight * s.reps, 0), 0);

export const doneSetCount = (w: Workout) =>
  w.exercises.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0);

// Flat list of completed sets, for the Progress charts.
export function flattenSets(workouts: Workout[]): WorkoutSet[] {
  const out: WorkoutSet[] = [];
  for (const w of workouts) {
    let n = 0;
    for (const e of w.exercises) {
      for (const s of e.sets) {
        if (s.done && isWorkingSet(s)) out.push({ id: s.id, date: w.date, ts: w.startedAt + n++, exercise: e.name, weight: s.weight, reps: s.reps });
      }
    }
  }
  return out;
}

// One-time import of the old flat "one row per set" data: one workout per day.
export function legacySetsToWorkouts(sets: WorkoutSet[]): Workout[] {
  const byDay: Record<string, WorkoutSet[]> = {};
  sets.forEach((s) => (byDay[s.date] = byDay[s.date] || []).push(s));
  return Object.keys(byDay)
    .sort()
    .map((date) => {
      const day = [...byDay[date]].sort((a, b) => a.ts - b.ts);
      const exercises: Workout['exercises'] = [];
      day.forEach((s) => {
        let ex = exercises.find((e) => e.name === s.exercise);
        if (!ex) {
          ex = { id: uid(), name: s.exercise, sets: [] };
          exercises.push(ex);
        }
        ex.sets.push({ id: s.id, weight: s.weight, reps: s.reps, done: true });
      });
      return {
        id: uid(), title: defaultTitle(day[0].ts), date,
        startedAt: day[0].ts, endedAt: day[day.length - 1].ts, exercises,
      };
    });
}

// Works for workouts and routines: renames their exercises to the current library names.
export const upgradeExerciseNames = <T extends { exercises: { name: string }[] }>(item: T): T => ({
  ...item,
  exercises: item.exercises.map((e) => ({ ...e, name: upgradeName(e.name) })),
});
