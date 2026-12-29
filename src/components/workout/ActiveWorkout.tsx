import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput,
  TouchableOpacity, Vibration, View,
} from 'react-native';
import { ExerciseCard, HOLD_MS } from '@/components/ExerciseCard';
import { PlateButton } from '@/components/PlateCalculator';
import { ExerciseMenu } from '@/components/ExerciseMenu';
import { NoteField } from '@/components/NoteField';
import { RangeInputs, ValueInput } from '@/components/inputs';
import { PromptModal } from '@/components/PromptModal';
import { moveItem, ReorderModal } from '@/components/ReorderModal';
import { SetTypeButton } from '@/components/SetTypeButton';
import { SwipeToDelete } from '@/components/SwipeToDelete';
import { RepsColumnLabel, UnitColumnLabel } from '@/components/UnitSheet';
import { confirmAction, notify } from '@/lib/dialog';
import { formatRange, parseCount, setNumbers, shownValue } from '@/lib/sets';
import { st } from '@/lib/styles';
import { C } from '@/lib/theme';
import type { LoggedSet } from '@/lib/types';
import { formatDuration, uid } from '@/lib/utils';
import { blankSet, doneSetCount, workoutVolume } from '@/lib/workouts';
import { useAppStore } from '@/store/AppStore';
import { ExercisePicker } from './ExercisePicker';

const REST_OPTIONS = [60, 90, 120, 180, 0]; // 0 = off
const restLabel = (s: number) => (s === 0 ? 'off' : formatDuration(s * 1000));

type SetRowProps = {
  index: number;
  number: number;
  range: boolean;
  set: LoggedSet;
  prev?: LoggedSet;
  onChange: (patch: Partial<LoggedSet>) => void;
  onToggle: () => void;
  onDelete: () => void;
  onHold?: () => void;
};

function SetRow({ index, number, range, set, prev, onChange, onToggle, onDelete, onHold }: SetRowProps) {
  const { unit, show } = useAppStore();

  return (
    <SwipeToDelete onDelete={onDelete} label={`Delete set ${index + 1}`}>
      <View style={[s.setRow, set.done && s.setDone]}>
        <SetTypeButton type={set.type} number={number} onChange={(type) => onChange({ type })} />
        <Text style={s.prev} numberOfLines={1}>{prev ? `${show(prev.weight)}×${prev.reps}` : '–'}</Text>
        <ValueInput
          onHold={onHold} set={set} prev={prev} field="weight" done={set.done} style={s.cell} onChange={onChange}
          label={`Set ${index + 1} weight in ${unit}`}
        />
        {/* Rep range: show the target until the set is checked, then the reps actually done. */}
        {range && !set.done ? (
          <RangeInputs onHold={onHold} index={index} set={set} prev={prev} cellStyle={s.cell} onChange={onChange} />
        ) : (
          <ValueInput
            onHold={onHold} set={set} prev={prev} field="reps" done={set.done} style={[s.cell, range && { flex: 1.4 }]}
            onChange={onChange} label={`Set ${index + 1} reps`}
          />
        )}
        <TouchableOpacity
          style={[s.check, set.done && { backgroundColor: C.good, borderColor: C.good }]}
          onPress={onToggle}
          accessibilityRole="button"
          accessibilityLabel={set.done ? `Unmark set ${index + 1}` : `Complete set ${index + 1}`}
        >
          <Ionicons name="checkmark" size={18} color={set.done ? '#0f1115' : C.dim} />
        </TouchableOpacity>
      </View>
    </SwipeToDelete>
  );
}

export function ActiveWorkout() {
  const {
    activeWorkout: w, updateActive, finishActive, discardActive,
    unit, show, lastPerformance, restSeconds, setRestSeconds,
  } = useAppStore();
  const [now, setNow] = useState(Date.now());
  // the exercise picker adds a new exercise, or replaces the one with this id
  const [picker, setPicker] = useState<{ replaceId?: string } | null>(null);
  const [restEnd, setRestEnd] = useState<number | null>(null);
  const [reordering, setReordering] = useState(false);
  // Rep-range sets ask how many reps were actually done when they're checked off.
  const [asking, setAsking] = useState<{ exId: string; set: LoggedSet } | null>(null);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (restEnd && now >= restEnd) {
      Vibration.vibrate(400);
      setRestEnd(null);
    }
  }, [now, restEnd]);

  if (!w) return null;

  const totalSets = w.exercises.reduce((a, e) => a + e.sets.length, 0);
  const doneSets = doneSetCount(w);
  const resting = restEnd !== null && now < restEnd;
  const remaining = resting && restEnd ? Math.ceil((restEnd - now) / 1000) : 0;

  const addExercise = (name: string) => {
    const first = lastPerformance(name)?.[0];
    updateActive((x) => ({ ...x, exercises: [...x.exercises, { id: uid(), name, sets: [blankSet(first)] }] }));
  };

  const removeExercise = (id: string, name: string) =>
    confirmAction('Remove exercise?', `Remove ${name} from this workout?`, 'Remove', () =>
      updateActive((x) => ({ ...x, exercises: x.exercises.filter((e) => e.id !== id) })), true);

  // Keeps the sets (count, types, rep targets); weights and reps come from the new exercise's history.
  const replaceExercise = (exId: string, name: string) => {
    const last = lastPerformance(name);
    updateActive((x) => ({
      ...x,
      exercises: x.exercises.map((e) => (e.id !== exId ? e : {
        ...e,
        name,
        notes: undefined,
        sets: e.sets.map((y, i) => ({
          id: uid(), type: y.type, repsMin: y.repsMin, repsMax: y.repsMax, done: false,
          weight: last?.[i]?.weight ?? 0, reps: e.repRange ? 0 : last?.[i]?.reps ?? 0,
        })),
      })),
    }));
  };

  const askReplace = (exId: string, name: string, hasDone: boolean) => {
    const open = () => setPicker({ replaceId: exId });
    if (!hasDone) return open();
    confirmAction('Replace exercise?', `The checked sets for ${name} will be cleared.`, 'Replace', open, true);
  };

  const addSet = (exId: string) =>
    updateActive((x) => ({
      ...x,
      exercises: x.exercises.map((e) => {
        if (e.id !== exId) return e;
        const seed = e.sets[e.sets.length - 1] ?? lastPerformance(e.name)?.[e.sets.length];
        return { ...e, sets: [...e.sets, blankSet(seed)] };
      }),
    }));

  const removeSet = (exId: string, setId: string) =>
    updateActive((x) => ({
      ...x,
      exercises: x.exercises.map((e) => (e.id === exId ? { ...e, sets: e.sets.filter((y) => y.id !== setId) } : e)),
    }));

  const setRepRange = (exId: string, repRange: boolean) =>
    updateActive((x) => ({
      ...x,
      exercises: x.exercises.map((e) => (e.id === exId ? { ...e, repRange } : e)),
    }));

  const patchSet = (exId: string, setId: string, patch: Partial<LoggedSet>) =>
    updateActive((x) => ({
      ...x,
      exercises: x.exercises.map((e) =>
        e.id === exId ? { ...e, sets: e.sets.map((st2) => {
          if (st2.id !== setId) return st2;
          const next = { ...st2, ...patch };
          return next.done && next.reps < 1 ? { ...next, done: false } : next;
        }) } : e),
    }));

  const complete = (exId: string, setId: string, patch: Partial<LoggedSet>) => {
    patchSet(exId, setId, { ...patch, done: true });
    if (restSeconds > 0) setRestEnd(Date.now() + restSeconds * 1000);
  };

  // Checking a set logs exactly what the boxes show, grey or white.
  const toggle = (exId: string, set: LoggedSet, range: boolean, prev?: LoggedSet) => {
    if (set.done) return patchSet(exId, set.id, { done: false });
    const weight = shownValue(set, 'weight', prev);
    if (range) return setAsking({ exId, set: { ...set, weight } });
    const reps = shownValue(set, 'reps', prev);
    if (reps < 1) return notify('Enter reps', 'Add the number of reps before checking off a set.');
    complete(exId, set.id, { weight, reps });
  };

  const finish = () => {
    if (doneSets === 0) {
      notify('No completed sets', 'Tap the check mark on a set when you finish it, then finish the workout.');
      return;
    }
    const save = () => {
      const saved = finishActive();
      if (saved) {
        const mins = formatDuration((saved.endedAt ?? Date.now()) - saved.startedAt);
        notify('Workout saved', `${mins} · ${doneSetCount(saved)} sets · ${Math.round(show(workoutVolume(saved))).toLocaleString()} ${unit} volume`);
      }
    };
    if (totalSets > doneSets) {
      confirmAction('Finish workout?', `${totalSets - doneSets} unchecked set(s) will be left out.`, 'Finish', save);
    } else save();
  };

  const discard = () =>
    confirmAction('Discard workout?', 'Everything in this workout will be lost.', 'Discard', discardActive, true);

  const cycleRest = () => {
    const i = REST_OPTIONS.indexOf(restSeconds);
    setRestSeconds(REST_OPTIONS[(i + 1) % REST_OPTIONS.length]);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: resting ? 120 : 48 }} keyboardShouldPersistTaps="handled">
        <View style={s.headRow}>
          <TextInput
            style={s.titleInput}
            value={w.title}
            onChangeText={(t) => updateActive((x) => ({ ...x, title: t }))}
            placeholder="Workout name"
            placeholderTextColor={C.dim}
            accessibilityLabel="Workout name"
          />
          <TouchableOpacity style={s.finishBtn} onPress={finish}>
            <Text style={s.finishTxt}>Finish</Text>
          </TouchableOpacity>
        </View>
        <View style={s.statsRow}>
          <Text style={st.dim}>{formatDuration(now - w.startedAt)}</Text>
          <Text style={st.dim}>{Math.round(show(workoutVolume(w))).toLocaleString()} {unit}</Text>
          <Text style={st.dim}>{doneSets}/{totalSets} sets</Text>
          <TouchableOpacity onPress={cycleRest} accessibilityLabel="Change rest timer length">
            <Text style={{ color: C.accent, fontSize: 14, fontWeight: '600' }}>Rest: {restLabel(restSeconds)}</Text>
          </TouchableOpacity>
        </View>

        {w.exercises.map((e) => {
          const prevSets = lastPerformance(e.name);
          const numbers = setNumbers(e.sets);
          const range = !!e.repRange;
          const hold = w.exercises.length > 1 ? () => setReordering(true) : undefined;
          return (
            <ExerciseCard key={e.id} name={e.name} style={s.card} onHold={hold}>
              <View style={s.exHead}>
                <TouchableOpacity style={{ flex: 1 }} onPress={() => router.push({ pathname: '/exercise', params: { name: e.name } })} onLongPress={hold} delayLongPress={HOLD_MS} accessibilityLabel={`Show muscles for ${e.name}`}>
                  <Text style={s.exName}>{e.name}</Text>
                </TouchableOpacity>
                <ExerciseMenu
                  name={e.name}
                  canReorder={w.exercises.length > 1}
                  onReorder={() => setReordering(true)}
                  onReplace={() => askReplace(e.id, e.name, e.sets.some((y) => y.done))}
                  onRemove={() => removeExercise(e.id, e.name)}
                />
              </View>
              <NoteField
                value={e.notes}
                exercise={e.name}
                onChange={(notes) =>
                  updateActive((x) => ({ ...x, exercises: x.exercises.map((y) => (y.id === e.id ? { ...y, notes } : y)) }))}
              />
              <View style={s.colHead}>
                <Text style={[s.colTxt, { width: 30 }]}>Set</Text>
                <Text style={[s.colTxt, { flex: 0.9 }]} numberOfLines={1}>Previous</Text>
                <UnitColumnLabel style={{ flex: 1, marginHorizontal: 3 }} />
                <RepsColumnLabel
                  range={range}
                  onChange={(v) => setRepRange(e.id, v)}
                  style={{ flex: range ? 1.4 : 1, marginHorizontal: 3 }}
                />
                <View style={{ width: 36 }} />
              </View>
              {e.sets.map((set, i) => (
                <SetRow
                  key={`${set.id}-${unit}`}
                  index={i}
                  number={numbers[i]}
                  range={range}
                  set={set}
                  prev={prevSets?.[i]}
                  onChange={(patch) => patchSet(e.id, set.id, patch)}
                  onToggle={() => toggle(e.id, set, range, prevSets?.[i])}
                  onDelete={() => removeSet(e.id, set.id)}
                  onHold={hold}
                />
              ))}
              <TouchableOpacity style={[s.smallBtn, { marginTop: 8 }]} onPress={() => addSet(e.id)}>
                <Text style={s.smallTxt}>+ Add set</Text>
              </TouchableOpacity>
            </ExerciseCard>
          );
        })}

        <TouchableOpacity style={st.primary} onPress={() => setPicker({})}>
          <Text style={st.primaryTxt}>+ Add exercise</Text>
        </TouchableOpacity>
        <TouchableOpacity style={{ alignItems: 'center', marginTop: 20, padding: 8 }} onPress={discard}>
          <Text style={{ color: '#ff6b6b', fontWeight: '600' }}>Discard workout</Text>
        </TouchableOpacity>
      </ScrollView>

      {resting && (
        <View style={s.rest}>
          <Text style={s.restTime}>Rest {formatDuration(remaining * 1000)}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TouchableOpacity style={s.restBtn} onPress={() => setRestEnd((r) => (r ? Math.max(Date.now() + 1000, r - 15000) : r))}>
              <Text style={s.restBtnTxt}>−15</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.restBtn} onPress={() => setRestEnd((r) => (r ? r + 15000 : r))}>
              <Text style={s.restBtnTxt}>+15</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.restBtn, { backgroundColor: C.accent, borderColor: C.accent }]} onPress={() => setRestEnd(null)}>
              <Text style={[s.restBtnTxt, { color: '#fff' }]}>Skip</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <PlateButton />
      <ExercisePicker
        visible={picker !== null}
        title={picker?.replaceId ? 'Replace exercise' : 'Add exercise'}
        onClose={() => setPicker(null)}
        onPick={(name) => (picker?.replaceId ? replaceExercise(picker.replaceId, name) : addExercise(name))}
      />

      {reordering && (
        <ReorderModal
          items={w.exercises}
          onReorder={(from, to) => updateActive((x) => ({ ...x, exercises: moveItem(x.exercises, from, to) }))}
          onClose={() => setReordering(false)}
        />
      )}

      <PromptModal
        visible={asking !== null}
        title="Reps completed"
        initial={asking && asking.set.reps > 0 ? String(asking.set.reps) : ''}
        placeholder={asking && formatRange(asking.set) ? `Target ${formatRange(asking.set)}` : 'Reps'}
        keyboardType="number-pad"
        confirmLabel="Done"
        onCancel={() => setAsking(null)}
        onSubmit={(v) => {
          const reps = parseCount(v);
          if (asking && reps) {
            complete(asking.exId, asking.set.id, { weight: asking.set.weight, reps });
            setAsking(null);
          }
        }}
      />
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  headRow: { flexDirection: 'row', alignItems: 'center' },
  titleInput: { flex: 1, minWidth: 0, color: C.text, fontSize: 20, fontWeight: '800', paddingVertical: 6, marginRight: 12 },
  finishBtn: { backgroundColor: C.good, borderRadius: 10, paddingHorizontal: 18, paddingVertical: 10 },
  finishTxt: { color: '#0f1115', fontWeight: '800', fontSize: 15 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4, marginBottom: 16 },
  card: { backgroundColor: C.card, borderRadius: 12, padding: 12, marginBottom: 14, borderWidth: 1, borderColor: C.border },
  exHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 },
  exName: { color: C.accent, fontSize: 17, fontWeight: '800', marginRight: 8 },
  colHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  colTxt: { color: C.dim, fontSize: 12, fontWeight: '600' },
  // Solid colours so the red Delete button stays hidden behind the row.
  setRow: { flexDirection: 'row', alignItems: 'center', borderRadius: 8, paddingVertical: 4, backgroundColor: C.card },
  setDone: { backgroundColor: '#1f3a33' },
  prev: { flex: 0.9, minWidth: 0, color: C.dim, fontSize: 13 },
  cell: {
    flex: 1, minWidth: 0, backgroundColor: C.bg, color: C.text, borderRadius: 8, textAlign: 'center',
    fontSize: 15, fontWeight: '600', paddingVertical: 8, paddingHorizontal: 0, marginHorizontal: 3,
  },
  check: {
    width: 32, height: 32, borderRadius: 8, borderWidth: 1, borderColor: C.border,
    alignItems: 'center', justifyContent: 'center', marginLeft: 4,
  },
  smallBtn: { backgroundColor: C.bg, borderRadius: 8, paddingVertical: 10, paddingHorizontal: 14, alignItems: 'center' },
  smallTxt: { color: C.text, fontWeight: '600', fontSize: 14 },
  rest: {
    position: 'absolute', left: 12, right: 12, bottom: 12, backgroundColor: C.card, borderRadius: 14,
    borderWidth: 1, borderColor: C.accent, padding: 12, flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'center',
  },
  restTime: { color: C.text, fontSize: 20, fontWeight: '800' },
  restBtn: { borderWidth: 1, borderColor: C.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, marginLeft: 8 },
  restBtnTxt: { color: C.text, fontWeight: '700' },
});
