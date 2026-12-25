import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { FlatList, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ATTACHMENTS, EXERCISE_LIBRARY, exerciseName, MUSCLE_GROUPS, muscleInfo } from '@/lib/exercises';
import { st } from '@/lib/styles';
import { C } from '@/lib/theme';
import { useAppStore } from '@/store/AppStore';

type Props = { visible: boolean; title?: string; onClose: () => void; onPick: (name: string) => void };
type Row = { name: string; isNew?: boolean };

function Chips({ options, value, onSelect }: { options: string[]; value: string; onSelect: (v: string) => void }) {
  return (
    <View style={s.wrap}>
      {options.map((o) => (
        <TouchableOpacity
          key={o}
          style={[st.chip, s.chip, value === o && s.chipOn]}
          onPress={() => onSelect(o)}
          accessibilityRole="radio"
          accessibilityState={{ checked: value === o }}
        >
          <Text style={[st.chipTxt, value === o && { color: '#fff' }]}>{o}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export function ExercisePicker({ visible, title = 'Add exercise', onClose, onPick }: Props) {
  const { exercises: history, customExercises, saveCustomExercise } = useAppStore();
  const [query, setQuery] = useState('');
  // null = the list; otherwise the "new custom exercise" page
  const [draft, setDraft] = useState<{ name: string; muscle: string; attachment: string } | null>(null);

  const rows = useMemo<Row[]>(() => {
    const seen = new Set<string>();
    const unique = (names: string[]) =>
      names.filter((n) => !seen.has(n.toLowerCase()) && seen.add(n.toLowerCase()));
    const all = [
      ...unique(history),
      ...unique(customExercises.map((c) => c.name)),
      ...unique([...EXERCISE_LIBRARY].sort()),
    ];
    const q = query.trim().toLowerCase();
    const list: Row[] = all.filter((n) => n.toLowerCase().includes(q)).map((name) => ({ name }));
    const exact = all.some((n) => n.toLowerCase() === q);
    return q && !exact ? [{ name: query.trim(), isNew: true }, ...list] : list;
  }, [history, customExercises, query]);

  const close = () => {
    setQuery('');
    setDraft(null);
    onClose();
  };
  const pick = (name: string) => {
    onPick(name);
    close();
  };
  const startCustom = (name: string) => setDraft({ name, muscle: '', attachment: 'None' });

  const ready = !!draft && !!draft.name.trim() && !!draft.muscle;
  const create = () => {
    if (!draft || !ready) return;
    const name = exerciseName(draft.name, draft.attachment);
    saveCustomExercise({
      name,
      muscle: draft.muscle,
      attachment: draft.attachment === 'None' ? undefined : draft.attachment,
    });
    pick(name);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={draft ? () => setDraft(null) : close}>
      <SafeAreaView style={s.root}>
        <View style={s.top}>
          {draft ? (
            <TouchableOpacity onPress={() => setDraft(null)} accessibilityLabel="Back">
              <Ionicons name="chevron-back" size={26} color={C.text} />
            </TouchableOpacity>
          ) : null}
          <Text style={s.title}>{draft ? 'New exercise' : title}</Text>
          <TouchableOpacity onPress={close} accessibilityLabel="Close">
            <Ionicons name="close" size={26} color={C.text} />
          </TouchableOpacity>
        </View>

        {draft ? (
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
            <Text style={st.label}>Exercise name</Text>
            <TextInput
              style={st.input}
              value={draft.name}
              onChangeText={(name) => setDraft({ ...draft, name })}
              placeholder="e.g. Triceps Extension"
              placeholderTextColor={C.dim}
              autoCapitalize="words"
              maxLength={60}
              accessibilityLabel="Exercise name"
            />
            <Text style={[st.label, s.section]}>Muscle group</Text>
            <Chips options={MUSCLE_GROUPS} value={draft.muscle} onSelect={(muscle) => setDraft({ ...draft, muscle })} />
            <Text style={[st.label, s.section]}>Attachment</Text>
            <Chips options={ATTACHMENTS} value={draft.attachment} onSelect={(attachment) => setDraft({ ...draft, attachment })} />

            <Text style={[st.label, s.section]}>Will appear as</Text>
            <Text style={s.preview}>{exerciseName(draft.name || 'Exercise', draft.attachment)}</Text>
            <TouchableOpacity style={[st.primary, !ready && { opacity: 0.4 }]} disabled={!ready} onPress={create}>
              <Text style={st.primaryTxt}>Save exercise</Text>
            </TouchableOpacity>
            {!ready && <Text style={s.hint}>Enter a name and pick a muscle group.</Text>}
          </ScrollView>
        ) : (
          <>
            <TextInput
              style={[st.input, { margin: 16, marginTop: 4, marginBottom: 8 }]}
              value={query}
              onChangeText={setQuery}
              placeholder="Search or type a new exercise"
              placeholderTextColor={C.dim}
              autoCapitalize="words"
            />
            <TouchableOpacity style={s.createBtn} onPress={() => startCustom(query.trim())}>
              <Text style={s.createTxt}>+ Create custom exercise</Text>
            </TouchableOpacity>
            <FlatList
              data={rows}
              keyExtractor={(r) => (r.isNew ? '__new__' : r.name)}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingHorizontal: 16 }}
              renderItem={({ item }) => (
                <TouchableOpacity style={st.row} onPress={() => (item.isNew ? startCustom(item.name) : pick(item.name))}>
                  {item.isNew && <Ionicons name="add-circle" size={20} color={C.accent} style={{ marginRight: 8 }} />}
                  <Text style={[st.rowMain, { flex: 1 }]}>{item.isNew ? `Add "${item.name}"` : item.name}</Text>
                  {!item.isNew && <Text style={st.dim}>{muscleInfo(item.name, customExercises)?.primary}</Text>}
                </TouchableOpacity>
              )}
            />
          </>
        )}
      </SafeAreaView>
    </Modal>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  title: { flex: 1, color: C.text, fontSize: 20, fontWeight: '800', marginHorizontal: 4 },
  section: { marginTop: 20 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { marginBottom: 8 },
  chipOn: { backgroundColor: C.accent, borderColor: C.accent },
  preview: { color: C.text, fontSize: 20, fontWeight: '800' },
  hint: { color: C.dim, fontSize: 13, textAlign: 'center', marginTop: 8 },
  createBtn: { paddingHorizontal: 16, paddingBottom: 12 },
  createTxt: { color: C.accent, fontWeight: '800', fontSize: 15 },
});
