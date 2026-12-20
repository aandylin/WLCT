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

// A workout session: exercises, each with a list of sets. Weights are kg.
export type LoggedSet = {
  id: string;
  weight: number;
  reps: number;
  done: boolean;
};

export type WorkoutExercise = {
  id: string;
  name: string;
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
