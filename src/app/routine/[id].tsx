import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { UnitColumnLabel } from '@/components/UnitSheet';
import { ExercisePicker } from '@/components/workout/ExercisePicker';
import { confirmAction, notify } from '@/lib/dialog';
import { st } from '@/lib/styles';
import { C } from '@/lib/theme';
import type { RoutineExercise, RoutineSet } from '@/lib/types';
import { uid } from '@/lib/utils';
import { useAppStore } from '@/store/AppStore';

function TargetSetRow({ index, set, onChange }: { index: number; set: RoutineSet; onChange: (p: Partial<RoutineSet>) => void }) {
  const { unit, show, toKg } = useAppStore();
  const [w, setW] = useState(set.weight > 0 ? String(show(set.weight)) : '');
  const [r, setR] = useState(set.reps > 0 ? String(set.reps) : '');
  return (
    <View style={s.setRow}>
      <Text style={s.setNum}>{index + 1}</Text>
      <TextInput
        style={s.cell} value={w} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={C.dim}
        accessibilityLabel={`Set ${index + 1} target weight in ${unit}`}
        onChangeText={(t) => {
          setW(t);
          const n = parseFloat(t.replace(',', '.'));
          onChange({ weight: isNaN(n) || n < 0 ? 0 : toKg(n) });
        }}
      />
      <TextInput
        style={s.cell} value={r} keyboardType="number-pad" placeholder="0" placeholderTextColor={C.dim}
        accessibilityLabel={`Set ${index + 1} target reps`}
        onChangeText={(t) => {
          setR(t);
          const n = parseInt(t, 10);
          onChange({ reps: isNaN(n) || n < 0 ? 0 : n });
        }}
      />
    </View>
  );
}

function Editor({ routineId, presetFolder }: { routineId: string; presetFolder: string | null }) {
  const { routines, folders, saveRoutine, unit, lastPerformance } = useAppStore();
  const existing = routines.find((r) => r.id === routineId);
  const [name, setName] = useState(existing?.name ?? '');
  const [folderId, setFolderId] = useState<string | null>(existing?.folderId ?? presetFolder);
  const [exercises, setExercises] = useState<RoutineExercise[]>(existing?.exercises ?? []);
  const [pickerOpen, setPickerOpen] = useState(false);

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

  const move = (i: number, dir: -1 | 1) =>
    setExercises((p) => {
      const j = i + dir;
      if (j < 0 || j >= p.length) return p;
      const next = [...p];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const save = () => {
    if (!name.trim()) return notify('Name your routine', 'Give the routine a name, like "Push Day".');
    if (!exercises.length) return notify('Add an exercise', 'A routine needs at least one exercise.');
    saveRoutine({
      id: existing?.id ?? uid(),
      name: name.trim(),
      folderId,
      exercises,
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
          {exercises.map((e, i) => (
            <View key={e.id} style={s.card}>
              <View style={s.exHead}>
                <Text style={s.exName}>{e.name}</Text>
                <TouchableOpacity onPress={() => move(i, -1)} disabled={i === 0} style={[s.icon, i === 0 && { opacity: 0.3 }]} accessibilityLabel={`Move ${e.name} up`}>
                  <Ionicons name="chevron-up" size={20} color={C.dim} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => move(i, 1)} disabled={i === exercises.length - 1} style={[s.icon, i === exercises.length - 1 && { opacity: 0.3 }]} accessibilityLabel={`Move ${e.name} down`}>
                  <Ionicons name="chevron-down" size={20} color={C.dim} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => confirmAction('Remove exercise?', `Remove ${e.name} from this routine?`, 'Remove', () => setExercises((p) => p.filter((x) => x.id !== e.id)), true)}
                  style={s.icon} accessibilityLabel={`Remove ${e.name}`}
                >
                  <Ionicons name="trash-outline" size={20} color={C.dim} />
                </TouchableOpacity>
              </View>
              <View style={s.colHead}>
                <Text style={[s.colTxt, { width: 28 }]}>Sets</Text>
                <UnitColumnLabel style={s.colCell} />
                <Text style={[s.colTxt, s.colCell, { textAlign: 'center' }]}>Reps</Text>
              </View>
              {e.sets.map((set, k) => (
                <TargetSetRow
                  key={`${set.id}-${unit}`} index={k} set={set}
                  onChange={(p) => patchEx(e.id, (x) => ({ ...x, sets: x.sets.map((y) => (y.id === set.id ? { ...y, ...p } : y)) }))}
                />
              ))}
              <View style={{ flexDirection: 'row', marginTop: 8 }}>
                <TouchableOpacity
                  style={[s.smallBtn, { flex: 1, marginRight: 8 }]}
                  onPress={() => patchEx(e.id, (x) => {
                    const last = x.sets[x.sets.length - 1];
                    return { ...x, sets: [...x.sets, { id: uid(), weight: last?.weight ?? 0, reps: last?.reps ?? 0 }] };
                  })}
                >
                  <Text style={s.smallTxt}>+ Add set</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[s.smallBtn, e.sets.length === 0 && { opacity: 0.4 }]} disabled={e.sets.length === 0}
                  onPress={() => patchEx(e.id, (x) => ({ ...x, sets: x.sets.slice(0, -1) }))}
                >
                  <Text style={s.smallTxt}>Remove last</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}

          <TouchableOpacity style={st.primary} onPress={() => setPickerOpen(true)}>
            <Text style={st.primaryTxt}>+ Add exercise</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <ExercisePicker visible={pickerOpen} onClose={() => setPickerOpen(false)} onPick={addExercise} />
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
  exHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  exName: { color: C.accent, fontSize: 17, fontWeight: '800', flex: 1, marginRight: 8 },
  icon: { padding: 6 },
  colHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  colTxt: { color: C.dim, fontSize: 12, fontWeight: '600' },
  colCell: { flex: 1, minWidth: 0, marginHorizontal: 4 },
  setRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  setNum: { width: 28, color: C.text, fontWeight: '700' },
  cell: {
    flex: 1, minWidth: 0, backgroundColor: C.bg, color: C.text, borderRadius: 8, textAlign: 'center',
    fontSize: 16, fontWeight: '600', paddingVertical: 8, marginHorizontal: 4,
  },
  smallBtn: { backgroundColor: C.bg, borderRadius: 8, paddingVertical: 10, paddingHorizontal: 14, alignItems: 'center' },
  smallTxt: { color: C.text, fontWeight: '600', fontSize: 14 },
  link: { alignItems: 'center', marginTop: 16 },
  linkTxt: { color: C.accent, fontWeight: '700', fontSize: 16 },
});
