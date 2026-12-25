import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  CustomExercise, LoggedSet, Meal, Routine, RoutineFolder, Unit, Workout, WorkoutSet, WorkoutTemplate,
} from '@/lib/types';
import { LB, r1, today, uid } from '@/lib/utils';
import { upgradeName } from '@/lib/exercises';
import { defaultTitle, flattenSets, legacySetsToWorkouts, upgradeExerciseNames } from '@/lib/workouts';

const KEY = 'wlct:v2';
const LEGACY_KEY = 'lift-tracker:v1'; // read once for migration, never modified
const NAMES_VERSION = 2; // 2 = library names include the attachment

type Persisted = {
  workouts: Workout[];
  active: Workout | null;
  unit: Unit;
  meals: Meal[];
  restSeconds: number;
  routines?: Routine[];
  folders?: RoutineFolder[];
  customExercises?: CustomExercise[];
  namesVersion?: number;
};

type NewMeal = Omit<Meal, 'id' | 'date' | 'ts'>;

type Store = {
  loaded: boolean;
  unit: Unit;
  setUnit: (u: Unit) => void;
  show: (kg: number) => number;
  toKg: (v: number) => number;

  workouts: Workout[]; // finished workouts
  activeWorkout: Workout | null;
  sets: WorkoutSet[]; // completed sets, flattened (for Progress)
  exercises: string[]; // exercise names you have logged, most used first
  restSeconds: number;
  setRestSeconds: (s: number) => void;
  startWorkout: (template?: WorkoutTemplate) => void;
  updateActive: (fn: (w: Workout) => Workout) => void;
  discardActive: () => void;
  finishActive: () => Workout | null;
  deleteWorkout: (id: string) => void;
  lastPerformance: (exerciseName: string) => LoggedSet[] | undefined;

  folders: RoutineFolder[];
  routines: Routine[];
  addFolder: (name: string) => string;
  renameFolder: (id: string, name: string) => void;
  deleteFolder: (id: string) => void; // routines inside are kept and become unfiled
  saveRoutine: (r: Routine) => void; // add or replace by id
  deleteRoutine: (id: string) => void;
  saveWorkoutAsRoutine: (w: Workout) => void;

  customExercises: CustomExercise[];
  saveCustomExercise: (e: CustomExercise) => void; // add or replace by name

  meals: Meal[];
  addMeal: (m: NewMeal) => void;
  delMeal: (id: string) => void;
};

const Ctx = createContext<Store | null>(null);

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [active, setActive] = useState<Workout | null>(null);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [folders, setFolders] = useState<RoutineFolder[]>([]);
  const [customExercises, setCustomExercises] = useState<CustomExercise[]>([]);
  const [unit, setUnit] = useState<Unit>('lb');
  const [restSeconds, setRestSeconds] = useState(90);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) {
          const d = JSON.parse(raw) as Partial<Persisted>;
          const rename = (d.namesVersion ?? 1) < NAMES_VERSION;
          const upgrade = <T extends { exercises: { name: string }[] }>(x: T) => (rename ? upgradeExerciseNames(x) : x);
          setWorkouts((d.workouts || []).map(upgrade));
          setActive(d.active ? upgrade(d.active) : null);
          setRoutines((d.routines || []).map(upgrade));
          setCustomExercises(
            (d.customExercises || []).map((c) => (rename ? { ...c, name: upgradeName(c.name) } : c)),
          );
          setUnit(d.unit || 'lb');
          setMeals(d.meals || []);
          setFolders(d.folders || []);
          setRestSeconds(typeof d.restSeconds === 'number' ? d.restSeconds : 90);
        } else {
          const old = await AsyncStorage.getItem(LEGACY_KEY);
          if (old) {
            const d = JSON.parse(old);
            setWorkouts(legacySetsToWorkouts(d.sets || []).map(upgradeExerciseNames));
            setUnit(d.unit || 'lb');
            setMeals(d.meals || []);
          }
        }
      } catch {
        // start empty if storage is unreadable
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const data: Persisted = {
      workouts, active, unit, meals, restSeconds, routines, folders, customExercises,
      namesVersion: NAMES_VERSION,
    };
    AsyncStorage.setItem(KEY, JSON.stringify(data)).catch(() => {});
  }, [workouts, active, unit, meals, restSeconds, routines, folders, customExercises, loaded]);

  const show = useCallback((kg: number) => r1(unit === 'kg' ? kg : kg * LB), [unit]);
  const toKg = useCallback((v: number) => (unit === 'kg' ? v : v / LB), [unit]);

  const sets = useMemo(() => flattenSets(workouts), [workouts]);
  const exercises = useMemo(() => {
    const count: Record<string, number> = {};
    sets.forEach((s) => (count[s.exercise] = (count[s.exercise] || 0) + 1));
    return Object.keys(count).sort((a, b) => count[b] - count[a]);
  }, [sets]);

  const lastPerformance = useCallback(
    (name: string) => {
      const key = name.trim().toLowerCase();
      let best: Workout | undefined;
      for (const w of workouts) {
        if (w.exercises.some((e) => e.name.toLowerCase() === key) && (!best || w.startedAt > best.startedAt)) best = w;
      }
      return best?.exercises.find((e) => e.name.toLowerCase() === key)?.sets;
    },
    [workouts],
  );

  const startWorkout = (template?: WorkoutTemplate) => {
    const now = Date.now();
    setActive({
      id: uid(),
      title: template?.title || defaultTitle(now),
      date: today(),
      startedAt: now,
      exercises: (template?.exercises || []).map((e) => ({
        id: uid(),
        name: e.name,
        notes: e.notes,
        repRange: e.repRange,
        sets: e.sets.map((s) => ({
          id: uid(), weight: s.weight, reps: e.repRange ? 0 : s.reps, done: false,
          type: s.type, repsMin: s.repsMin, repsMax: s.repsMax,
        })),
      })),
    });
  };

  const finishActive = () => {
    if (!active) return null;
    const exs = active.exercises
      .map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) }))
      .filter((e) => e.sets.length > 0);
    if (!exs.length) return null;
    const saved: Workout = { ...active, exercises: exs, endedAt: Date.now() };
    setWorkouts((p) => [...p, saved]);
    setActive(null);
    return saved;
  };

  const value: Store = {
    loaded, unit, setUnit, show, toKg,
    workouts, activeWorkout: active, sets, exercises, restSeconds, setRestSeconds,
    startWorkout,
    updateActive: (fn) => setActive((w) => (w ? fn(w) : w)),
    discardActive: () => setActive(null),
    finishActive,
    deleteWorkout: (id) => setWorkouts((p) => p.filter((w) => w.id !== id)),
    lastPerformance,
    folders,
    routines,
    addFolder: (name) => {
      const id = uid();
      setFolders((p) => [...p, { id, name: name.trim(), createdAt: Date.now() }]);
      return id;
    },
    renameFolder: (id, name) => setFolders((p) => p.map((f) => (f.id === id ? { ...f, name: name.trim() } : f))),
    deleteFolder: (id) => {
      setFolders((p) => p.filter((f) => f.id !== id));
      setRoutines((p) => p.map((r) => (r.folderId === id ? { ...r, folderId: null } : r)));
    },
    saveRoutine: (r) =>
      setRoutines((p) => (p.some((x) => x.id === r.id) ? p.map((x) => (x.id === r.id ? r : x)) : [...p, r])),
    deleteRoutine: (id) => setRoutines((p) => p.filter((r) => r.id !== id)),
    saveWorkoutAsRoutine: (w) =>
      setRoutines((p) => [
        ...p,
        {
          id: uid(), name: w.title, folderId: null, createdAt: Date.now(),
          exercises: w.exercises.map((e) => ({
            id: uid(), name: e.name, notes: e.notes, repRange: e.repRange,
            sets: e.sets.map((s) => ({
              id: uid(), weight: s.weight, reps: s.reps,
              type: s.type, repsMin: s.repsMin, repsMax: s.repsMax,
            })),
          })),
        },
      ]),
    customExercises,
    saveCustomExercise: (entry) =>
      setCustomExercises((p) => [...p.filter((c) => c.name.toLowerCase() !== entry.name.toLowerCase()), entry]),
    meals,
    addMeal: (m) => setMeals((p) => [...p, { id: uid(), date: today(), ts: Date.now(), ...m }]),
    delMeal: (id) => setMeals((p) => p.filter((m) => m.id !== id)),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppStore must be used inside AppStoreProvider');
  return v;
}
