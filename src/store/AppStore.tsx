import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Meal, Unit, WorkoutSet } from '@/lib/types';
import { LB, r1, today, uid } from '@/lib/utils';

// Same key and shape as the original lift-tracker app, so existing sets stay intact.
const KEY = 'lift-tracker:v1';

type NewSet = Omit<WorkoutSet, 'id' | 'date' | 'ts'>;
type NewMeal = Omit<Meal, 'id' | 'date' | 'ts'>;

type Store = {
  loaded: boolean;
  sets: WorkoutSet[];
  meals: Meal[];
  unit: Unit;
  exercises: string[];
  setUnit: (u: Unit) => void;
  show: (kg: number) => number;
  toKg: (v: number) => number;
  addSet: (s: NewSet) => void;
  delSet: (id: string) => void;
  addMeal: (m: NewMeal) => void;
  delMeal: (id: string) => void;
};

const Ctx = createContext<Store | null>(null);

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [sets, setSets] = useState<WorkoutSet[]>([]);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [unit, setUnit] = useState<Unit>('lb');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) {
          const d = JSON.parse(raw);
          setSets(d.sets || []);
          setUnit(d.unit || 'lb');
          setMeals(d.meals || []);
        }
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(KEY, JSON.stringify({ sets, unit, meals })).catch(() => {});
  }, [sets, unit, meals, loaded]);

  const show = useCallback((kg: number) => r1(unit === 'kg' ? kg : kg * LB), [unit]);
  const toKg = useCallback((v: number) => (unit === 'kg' ? v : v / LB), [unit]);

  const exercises = useMemo(() => {
    const count: Record<string, number> = {};
    sets.forEach((s) => (count[s.exercise] = (count[s.exercise] || 0) + 1));
    return Object.keys(count).sort((a, b) => count[b] - count[a]);
  }, [sets]);

  const value: Store = {
    loaded, sets, meals, unit, exercises, setUnit, show, toKg,
    addSet: (s) => setSets((p) => [...p, { id: uid(), date: today(), ts: Date.now(), ...s }]),
    delSet: (id) => setSets((p) => p.filter((s) => s.id !== id)),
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
