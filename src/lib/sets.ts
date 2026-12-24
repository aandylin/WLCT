import type { SetField, SetType } from './types';

export type { SetField };
export type SetValues = {
  weight?: number;
  reps?: number;
  repsMin?: number;
  repsMax?: number;
  typed?: Partial<Record<SetField, number>>;
};
export type SetPatch = Partial<SetValues>;

export const SET_TYPES: Record<SetType, { name: string; letter: string; color: string }> = {
  normal: { name: 'Normal set', letter: '1', color: '#f2f3f5' },
  warmup: { name: 'Warm up set', letter: 'W', color: '#ffd23f' },
  drop: { name: 'Drop set', letter: 'D', color: '#4da3ff' },
  failure: { name: 'Failure set', letter: 'F', color: '#ff5c5c' },
};

export const SET_TYPE_ORDER: SetType[] = ['normal', 'warmup', 'drop', 'failure'];

// Warm-ups don't take a number, so the first working set is always 1.
export function setNumbers(sets: { type?: SetType }[]) {
  let n = 0;
  return sets.map((s) => (s.type === 'warmup' ? 0 : ++n));
}

// Warm-ups are left out of volume, best set and progress charts.
export const isWorkingSet = (s: { type?: SetType }) => s.type !== 'warmup';

export const formatRange = (s: { repsMin?: number; repsMax?: number }) =>
  s.repsMin || s.repsMax ? `${s.repsMin ?? ''}–${s.repsMax ?? ''}` : '';

// "" or junk -> undefined, so an empty box stays empty.
export const parseCount = (t: string) => {
  const n = parseInt(t, 10);
  return isNaN(n) || n <= 0 ? undefined : n;
};

export const isEntered = (set: SetValues, field: SetField) => set.typed?.[field] !== undefined;

// What a box shows: the typed value, else the stored one, else last time's, else 0.
export function shownValue(set: SetValues, field: SetField, prev?: SetValues) {
  if (isEntered(set, field)) return set[field] ?? 0;
  return set[field] || prev?.[field] || 0;
}

const isRangeField = (f: SetField) => f === 'repsMin' || f === 'repsMax';

export function enterValue(set: SetValues, field: SetField, value: number): SetPatch {
  const before = set.typed?.[field] ?? set[field] ?? 0;
  return {
    [field]: isRangeField(field) && value === 0 ? undefined : value,
    typed: { ...set.typed, [field]: before },
  };
}

export function clearValue(set: SetValues, field: SetField): SetPatch {
  if (!isEntered(set, field)) return {};
  const typed = { ...set.typed };
  const before = typed[field] ?? 0;
  delete typed[field];
  return { [field]: isRangeField(field) && before === 0 ? undefined : before, typed };
}
