import type { Meal } from './types';

export const LB = 2.20462;
export const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local
export const r1 = (n: number) => Math.round(n * 10) / 10;
export const e1rm = (kg: number, reps: number) => kg * (1 + reps / 30); // Epley formula
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function mealTotals(meals: Meal[]) {
  const t = { calories: 0, protein: 0, carbs: 0, fat: 0 };
  for (const m of meals) {
    for (const i of m.items) {
      t.calories += i.calories;
      t.protein += i.protein;
      t.carbs += i.carbs;
      t.fat += i.fat;
    }
  }
  return {
    calories: Math.round(t.calories),
    protein: Math.round(t.protein),
    carbs: Math.round(t.carbs),
    fat: Math.round(t.fat),
  };
}

export function formatDuration(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}
