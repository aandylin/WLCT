export type Unit = 'kg' | 'lb';

// A single completed set, flattened out of a workout (used by Progress) or read from the old v1 data.
// Weights are always stored in kg; convert for display with the store's show()/toKg().
export type WorkoutSet = {
  id: string;
  date: string; // YYYY-MM-DD, local
  ts: number;
  exercise: string;
  weight: number;
  reps: number;
};

export type SetType = 'normal' | 'warmup' | 'drop' | 'failure';

// Optional per-set details. A missing type means a normal set.
// `typed` marks values entered just now. Each entry remembers the value it replaced,
// so clearing the box brings the old (grey) value back.
export type SetField = 'weight' | 'reps' | 'repsMin' | 'repsMax';
type SetExtras = {
  type?: SetType;
  repsMin?: number;
  repsMax?: number;
  typed?: Partial<Record<SetField, number>>;
};

// A workout session: exercises, each with a list of sets. Weights are kg.
export type LoggedSet = {
  id: string;
  weight: number;
  reps: number;
  done: boolean;
} & SetExtras;

export type WorkoutExercise = {
  id: string;
  name: string;
  notes?: string;
  repRange?: boolean;
  sets: LoggedSet[];
};

export type Workout = {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD, local, the day it started
  startedAt: number;
  endedAt?: number; // missing while the workout is still in progress
  exercises: WorkoutExercise[];
};

// Routines: reusable workout plans, optionally grouped into folders. Weights are kg.
export type RoutineSet = { id: string; weight: number; reps: number } & SetExtras;
export type RoutineExercise = { id: string; name: string; notes?: string; repRange?: boolean; sets: RoutineSet[] };

// An exercise you created. `name` already includes the attachment, e.g. "Curl (Rope)".
export type CustomExercise = { name: string; muscle: string; attachment?: string };
export type RoutineFolder = { id: string; name: string; createdAt: number };
export type Routine = {
  id: string;
  name: string;
  folderId: string | null; // null = not in a folder
  exercises: RoutineExercise[];
  createdAt: number;
};

// Anything a workout can be started from: a routine, a past workout, a program day.
export type WorkoutTemplate = {
  title?: string;
  exercises: { name: string; notes?: string; repRange?: boolean; sets: ({ weight: number; reps: number } & SetExtras)[] }[];
};

export type FoodItem = {
  name: string;
  portion?: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

export type Meal = {
  id: string;
  date: string; // YYYY-MM-DD, local
  ts: number;
  items: FoodItem[];
  notes?: string;
  photoUri?: string; // local file path, never base64
};

export type Post = {
  id: string;
  username: string;
  kind: 'workout' | 'meal' | 'text';
  caption?: string;
  createdAt: string;
};
