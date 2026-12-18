export type Unit = 'kg' | 'lb';

// Weights are always stored in kg; convert for display with the store's show()/toKg().
export type WorkoutSet = {
  id: string;
  date: string; // YYYY-MM-DD, local
  ts: number;
  exercise: string;
  weight: number;
  reps: number;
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
