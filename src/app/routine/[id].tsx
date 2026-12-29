import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ExerciseCard, HOLD_MS } from '@/components/ExerciseCard';
import { PlateButton } from '@/components/PlateCalculator';
import { ExerciseMenu } from '@/components/ExerciseMenu';
import { NoteField } from '@/components/NoteField';
import { RangeInputs, ValueInput } from '@/components/inputs';
import { moveItem, ReorderModal } from '@/components/ReorderModal';
import { SetTypeButton } from '@/components/SetTypeButton';
import { SwipeToDelete } from '@/components/SwipeToDelete';
import { RepsColumnLabel, UnitColumnLabel } from '@/components/UnitSheet';
import { ExercisePicker } from '@/components/workout/ExercisePicker';
import { confirmAction, notify } from '@/lib/dialog';
import { setNumbers } from '@/lib/sets';
import { st } from '@/lib/styles';
import { C } from '@/lib/theme';
import type { RoutineExercise, RoutineSet } from '@/lib/types';
import { uid } from '@/lib/utils';
import { useAppStore } from '@/store/AppStore';

type TargetSetRowProps = {
  index: number;
  number: number;
  range: boolean;
  set: RoutineSet;
  prev?: RoutineSet;
  onChange: (p: Partial<RoutineSet>) => void;
  onDelete: () => void;
  onHold?: () => void;
};

function TargetSetRow({ index, number, range, set, prev, onChange, onDelete, onHold }: TargetSetRowProps) {
  const { unit } = useAppStore();
  return (
    <SwipeToDelete onDelete={onDelete} label={`Delete set ${index + 1}`}>
      <View style={s.setRow}>
        <SetTypeButton type={set.type} number={number} onChange={(type) => onChange({ type })} />
        <ValueInput
          onHold={onHold} set={set} prev={prev} field="weight" style={s.cell} onChange={onChange}
          label={`Set ${index + 1} target weight in ${unit}`}
        />
        {range ? (
          <RangeInputs onHold={onHold} index={index} set={set} prev={prev} cellStyle={s.cell} onChange={onChange} />
        ) : (
          <ValueInput
            onHold={onHold} set={set} prev={prev} field="reps" style={s.cell} onChange={onChange}
            label={`Set ${index + 1} target reps`}
          />
        )}
      </View>
    </SwipeToDelete>
  );
}

function Editor({ routineId, presetFolder }: { routineId: string; presetFolder: string | null }) {
  const { routines, folders, saveRoutine, unit, lastPerformance } = useAppStore();
  const existing = routines.find((r) => r.id === routineId);
  const [name, setName] = useState(existing?.name ?? '');
  const [folderId, setFolderId] = useState<string | null>(existing?.folderId ?? presetFolder);
  const [exercises, setExercises] = useState<RoutineExercise[]>(existing?.exercises ?? []);
  const [picker, setPicker] = useState<{ replaceId?: string } | null>(null);
  const [reordering, setReordering] = useState(false);

  if (routineId !== 'new' && !existing) {
    return (
      <SafeAreaView style={s.root}>
        <Text style={[st.empty, { marginTop: 80 }]}>That routine no longer exists.</Text>
        <TouchableOpacity style={s.link} onPress={() => router.back()}><Text style={s.linkTxt}>Go back</Text></TouchableOpacity>
      </SafeAreaView>
    );
  }

  const patchEx = (id: string, fn: (e: RoutineExercise) => RoutineExercise) =>
    setExercises((p) => p.map((e) => (e.id === id ? fn(e) : e)));

  const addExercise = (exName: string) => {
    const first = lastPerformance(exName)?.[0];
    setExercises((p) => [...p, { id: uid(), name: exName, sets: [{ id: uid(), weight: first?.weight ?? 0, reps: first?.reps ?? 0 }] }]);
  };

  const replaceExercise = (exId: string, exName: string) => {
    const last = lastPerformance(exName);
    patchEx(exId, (e) => ({
      ...e,
      name: exName,
      notes: undefined,
      sets: e.sets.map((y, i) => ({
        id: uid(), type: y.type, repsMin: y.repsMin, repsMax: y.repsMax,
        weight: last?.[i]?.weight ?? 0, reps: last?.[i]?.reps ?? 0,
      })),
    }));
  };

  const save = () => {
    if (!name.trim()) return notify('Name your routine', 'Give the routine a name, like "Push Day".');
    if (!exercises.length) return notify('Add an exercise', 'A routine needs at least one exercise.');
    const backwards = exercises.find((e) => e.repRange && e.sets.some((x) => x.repsMin && x.repsMax && x.repsMin > x.repsMax));
    if (backwards) return notify('Check the rep range', `In ${backwards.name}, the first number should be the smaller one.`);
    saveRoutine({
      id: existing?.id ?? uid(),
      name: name.trim(),
      folderId,
      // drop the "just typed" markers so these values show grey next time
      exercises: exercises.map((e) => ({ ...e, sets: e.sets.map(({ typed, ...rest }) => rest) })),
      createdAt: existing?.createdAt ?? Date.now(),
    });
    router.back();
  };

  return (
    <SafeAreaView style={s.root}>
      <View style={s.top}>
        <TouchableOpacity onPress={() => router.back()}><Text style={{ color: C.dim, fontSize: 16 }}>Cancel</Text></TouchableOpacity>
        <Text style={s.title}>{existing ? 'Edit routine' : 'New routine'}</Text>
        <TouchableOpacity onPress={save}><Text style={{ color: C.accent, fontSize: 16, fontWeight: '800' }}>Save</Text></TouchableOpacity>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
          <Text style={st.label}>Routine name</Text>
          <TextInput style={st.input} value={name} onChangeText={setName} placeholder="e.g. Push Day" placeholderTextColor={C.dim} maxLength={80} />

          <Text style={[st.label, { marginTop: 16 }]}>Folder</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <TouchableOpacity style={[st.chip, folderId === null && s.chipOn]} onPress={() => setFolderId(null)}>
              <Text style={[st.chipTxt, folderId === null && { color: '#fff' }]}>No folder</Text>
            </TouchableOpacity>
            {folders.map((f) => (
              <TouchableOpacity key={f.id} style={[st.chip, folderId === f.id && s.chipOn]} onPress={() => setFolderId(f.id)}>
                <Text style={[st.chipTxt, folderId === f.id && { color: '#fff' }]}>{f.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          {folders.length === 0 && <Text style={[st.dim, { marginTop: 6 }]}>Create folders from the Routines header to organize routines.</Text>}

          <Text style={[st.label, { marginTop: 20 }]}>Exercises</Text>
          {exercises.length === 0 && <Text style={st.dim}>No exercises yet.</Text>}
          {exercises.map((e) => {
            const numbers = setNumbers(e.sets);
            const range = !!e.repRange;
            const hold = exercises.length > 1 ? () => setReordering(true) : undefined;
            return (
              <ExerciseCard key={e.id} name={e.name} style={s.card} onHold={hold}>
                <View style={s.exHead}>
                  <TouchableOpacity style={{ flex: 1 }} onPress={() => router.push({ pathname: '/exercise', params: { name: e.name } })} onLongPress={hold} delayLongPress={HOLD_MS} accessibilityLabel={`Show muscles for ${e.name}`}>
                    <Text style={s.exName}>{e.name}</Text>
                  </TouchableOpacity>
                  <ExerciseMenu
                    name={e.name}
                    canReorder={exercises.length > 1}
                    onReorder={() => setReordering(true)}
                    onReplace={() => setPicker({ replaceId: e.id })}
                    onRemove={() =>
                      confirmAction('Remove exercise?', `Remove ${e.name} from this routine?`, 'Remove', () => setExercises((p) => p.filter((x) => x.id !== e.id)), true)}
                  />
                </View>
                <NoteField value={e.notes} exercise={e.name} onChange={(notes) => patchEx(e.id, (x) => ({ ...x, notes }))} />
                <View style={s.colHead}>
                  <Text style={[s.colTxt, { width: 30 }]}>Sets</Text>
                  <UnitColumnLabel style={s.colCell} />
                  <RepsColumnLabel
                    range={range}
                    onChange={(v) => patchEx(e.id, (x) => ({ ...x, repRange: v }))}
                    style={[s.colCell, range && { flex: 1.4 }]}
                  />
                </View>
                {e.sets.map((set, k) => (
                  <TargetSetRow
                    key={`${set.id}-${unit}`} index={k} number={numbers[k]} range={range} set={set}
                    prev={lastPerformance(e.name)?.[k]}
                    onHold={hold}
                    onChange={(p) => patchEx(e.id, (x) => ({ ...x, sets: x.sets.map((y) => (y.id === set.id ? { ...y, ...p } : y)) }))}
                    onDelete={() => patchEx(e.id, (x) => ({ ...x, sets: x.sets.filter((y) => y.id !== set.id) }))}
                  />
                ))}
                <TouchableOpacity
                  style={[s.smallBtn, { marginTop: 8 }]}
                  onPress={() => patchEx(e.id, (x) => {
                    const last = x.sets[x.sets.length - 1];
                    return {
                      ...x,
                      sets: [...x.sets, {
                        id: uid(), weight: last?.weight ?? 0, reps: last?.reps ?? 0,
                        repsMin: last?.repsMin, repsMax: last?.repsMax,
                      }],
                    };
                  })}
                >
                  <Text style={s.smallTxt}>+ Add set</Text>
                </TouchableOpacity>
              </ExerciseCard>
            );
          })}

          <TouchableOpacity style={st.primary} onPress={() => setPicker({})}>
            <Text style={st.primaryTxt}>+ Add exercise</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <PlateButton />
      <ExercisePicker
        visible={picker !== null}
        title={picker?.replaceId ? 'Replace exercise' : 'Add exercise'}
        onClose={() => setPicker(null)}
        onPick={(n) => (picker?.replaceId ? replaceExercise(picker.replaceId, n) : addExercise(n))}
      />
      {reordering && (
        <ReorderModal
          items={exercises}
          onReorder={(from, to) => setExercises((p) => moveItem(p, from, to))}
          onClose={() => setReordering(false)}
        />
      )}
    </SafeAreaView>
  );
}

export default function RoutineScreen() {
  const { id, folderId } = useLocalSearchParams<{ id: string; folderId?: string }>();
  const { loaded } = useAppStore();
  // Wait for storage to load so a refreshed page doesn't start with an empty editor.
  if (!loaded) return null;
  return <Editor routineId={String(id)} presetFolder={folderId ? String(folderId) : null} />;
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  title: { color: C.text, fontSize: 18, fontWeight: '800' },
  chipOn: { backgroundColor: C.accent, borderColor: C.accent },
  card: { backgroundColor: C.card, borderRadius: 12, padding: 12, marginBottom: 14, borderWidth: 1, borderColor: C.border },
  exHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 2 },
  exName: { color: C.accent, fontSize: 17, fontWeight: '800', marginRight: 8 },
  colHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  colTxt: { color: C.dim, fontSize: 12, fontWeight: '600' },
  colCell: { flex: 1, minWidth: 0, marginHorizontal: 3 },
  setRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 2, backgroundColor: C.card },
  cell: {
    flex: 1, minWidth: 0, backgroundColor: C.bg, color: C.text, borderRadius: 8, textAlign: 'center',
    fontSize: 16, fontWeight: '600', paddingVertical: 8, paddingHorizontal: 0, marginHorizontal: 3,
  },
  smallBtn: { backgroundColor: C.bg, borderRadius: 8, paddingVertical: 10, paddingHorizontal: 14, alignItems: 'center' },
  smallTxt: { color: C.text, fontWeight: '600', fontSize: 14 },
  link: { alignItems: 'center', marginTop: 16 },
  linkTxt: { color: C.accent, fontWeight: '700', fontSize: 16 },
});
