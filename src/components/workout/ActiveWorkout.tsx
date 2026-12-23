import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput,
  TouchableOpacity, Vibration, View,
} from 'react-native';
import { UnitColumnLabel } from '@/components/UnitSheet';
import { confirmAction, notify } from '@/lib/dialog';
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
  set: LoggedSet;
  prev?: LoggedSet;
  onChange: (patch: Partial<LoggedSet>) => void;
  onToggle: () => void;
};

function SetRow({ index, set, prev, onChange, onToggle }: SetRowProps) {
  const { unit, show, toKg } = useAppStore();
  const [wText, setWText] = useState(set.weight > 0 ? String(show(set.weight)) : '');
  const [rText, setRText] = useState(set.reps > 0 ? String(set.reps) : '');

  return (
    <View style={[s.setRow, set.done && s.setDone]}>
      <Text style={s.setNum}>{index + 1}</Text>
      <Text style={s.prev}>{prev ? `${show(prev.weight)}×${prev.reps}` : '–'}</Text>
      <TextInput
        style={s.cell}
        value={wText}
        onChangeText={(t) => {
          setWText(t);
          const n = parseFloat(t.replace(',', '.'));
          onChange({ weight: isNaN(n) || n < 0 ? 0 : toKg(n) });
        }}
        keyboardType="decimal-pad"
        placeholder={prev ? String(show(prev.weight)) : '0'}
        placeholderTextColor={C.dim}
        accessibilityLabel={`Set ${index + 1} weight in ${unit}`}
      />
      <TextInput
        style={s.cell}
        value={rText}
        onChangeText={(t) => {
          setRText(t);
          const n = parseInt(t, 10);
          onChange({ reps: isNaN(n) || n < 0 ? 0 : n });
        }}
        keyboardType="number-pad"
        placeholder={prev ? String(prev.reps) : '0'}
        placeholderTextColor={C.dim}
        accessibilityLabel={`Set ${index + 1} reps`}
      />
      <TouchableOpacity
        style={[s.check, set.done && { backgroundColor: C.good, borderColor: C.good }]}
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityLabel={set.done ? `Unmark set ${index + 1}` : `Complete set ${index + 1}`}
      >
        <Ionicons name="checkmark" size={20} color={set.done ? '#0f1115' : C.dim} />
      </TouchableOpacity>
    </View>
  );
}

export function ActiveWorkout() {
  const {
    activeWorkout: w, updateActive, finishActive, discardActive,
    unit, show, lastPerformance, restSeconds, setRestSeconds,
  } = useAppStore();
  const [now, setNow] = useState(Date.now());
  const [pickerOpen, setPickerOpen] = useState(false);
  const [restEnd, setRestEnd] = useState<number | null>(null);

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

  const addSet = (exId: string) =>
    updateActive((x) => ({
      ...x,
      exercises: x.exercises.map((e) => {
        if (e.id !== exId) return e;
        const seed = e.sets[e.sets.length - 1] ?? lastPerformance(e.name)?.[e.sets.length];
        return { ...e, sets: [...e.sets, blankSet(seed)] };
      }),
    }));

  const removeLastSet = (exId: string) =>
    updateActive((x) => ({
      ...x,
      exercises: x.exercises.map((e) => (e.id === exId ? { ...e, sets: e.sets.slice(0, -1) } : e)),
    }));

  const patchSet = (exId: string, setId: string, patch: Partial<LoggedSet>) =>
    updateActive((x) => ({
      ...x,
      exercises: x.exercises.map((e) =>
        e.id === exId ? { ...e, sets: e.sets.map((st2) => (st2.id === setId ? { ...st2, ...patch } : st2)) } : e),
    }));

  const toggle = (exId: string, set: LoggedSet) => {
    if (!set.done && set.reps < 1) {
      notify('Enter reps', 'Add the number of reps before checking off a set.');
      return;
    }
    patchSet(exId, set.id, { done: !set.done });
    if (!set.done && restSeconds > 0) setRestEnd(Date.now() + restSeconds * 1000);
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
          return (
            <View key={e.id} style={s.card}>
              <View style={s.exHead}>
                <Text style={s.exName}>{e.name}</Text>
                <TouchableOpacity onPress={() => removeExercise(e.id, e.name)} accessibilityLabel={`Remove ${e.name}`}>
                  <Ionicons name="trash-outline" size={20} color={C.dim} />
                </TouchableOpacity>
              </View>
              <View style={s.colHead}>
                <Text style={[s.colTxt, { width: 28 }]}>Set</Text>
                <Text style={[s.colTxt, { flex: 1 }]}>Previous</Text>
                <UnitColumnLabel style={{ flex: 1, marginHorizontal: 4 }} />
                <Text style={[s.colTxt, { flex: 1, marginHorizontal: 4, textAlign: 'center' }]}>Reps</Text>
                <View style={{ width: 44 }} />
              </View>
              {e.sets.map((set, i) => (
                <SetRow
                  key={`${set.id}-${unit}`}
                  index={i}
                  set={set}
                  prev={prevSets?.[i]}
                  onChange={(patch) => patchSet(e.id, set.id, patch)}
                  onToggle={() => toggle(e.id, set)}
                />
              ))}
              <View style={{ flexDirection: 'row', marginTop: 8 }}>
                <TouchableOpacity style={[s.smallBtn, { flex: 1, marginRight: 8 }]} onPress={() => addSet(e.id)}>
                  <Text style={s.smallTxt}>+ Add set</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[s.smallBtn, e.sets.length === 0 && { opacity: 0.4 }]}
                  disabled={e.sets.length === 0}
                  onPress={() => removeLastSet(e.id)}
                >
                  <Text style={s.smallTxt}>Remove last</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}

        <TouchableOpacity style={st.primary} onPress={() => setPickerOpen(true)}>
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

      <ExercisePicker visible={pickerOpen} onClose={() => setPickerOpen(false)} onPick={addExercise} />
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
  exHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  exName: { color: C.accent, fontSize: 17, fontWeight: '800', flex: 1, marginRight: 8 },
  colHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  colTxt: { color: C.dim, fontSize: 12, fontWeight: '600' },
  setRow: { flexDirection: 'row', alignItems: 'center', borderRadius: 8, paddingVertical: 4, marginBottom: 4 },
  setDone: { backgroundColor: 'rgba(61,220,151,0.14)' },
  setNum: { width: 28, color: C.text, fontWeight: '700' },
  prev: { flex: 1, color: C.dim, fontSize: 14 },
  cell: {
    flex: 1, minWidth: 0, backgroundColor: C.bg, color: C.text, borderRadius: 8, textAlign: 'center',
    fontSize: 16, fontWeight: '600', paddingVertical: 8, marginHorizontal: 4,
  },
  check: {
    width: 36, height: 36, borderRadius: 8, borderWidth: 1, borderColor: C.border,
    alignItems: 'center', justifyContent: 'center', marginLeft: 8,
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
