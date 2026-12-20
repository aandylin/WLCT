import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { FlatList, Modal, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EXERCISE_LIBRARY } from '@/lib/exercises';
import { st } from '@/lib/styles';
import { C } from '@/lib/theme';
import { useAppStore } from '@/store/AppStore';

type Props = { visible: boolean; onClose: () => void; onPick: (name: string) => void };
type Row = { name: string; isNew?: boolean };

export function ExercisePicker({ visible, onClose, onPick }: Props) {
  const { exercises: history } = useAppStore();
  const [query, setQuery] = useState('');

  const rows = useMemo<Row[]>(() => {
    const seen = new Set(history.map((n) => n.toLowerCase()));
    const all = [...history, ...EXERCISE_LIBRARY.filter((n) => !seen.has(n.toLowerCase())).sort()];
    const q = query.trim().toLowerCase();
    const list: Row[] = all.filter((n) => n.toLowerCase().includes(q)).map((name) => ({ name }));
    const exact = all.some((n) => n.toLowerCase() === q);
    return q && !exact ? [{ name: query.trim(), isNew: true }, ...list] : list;
  }, [history, query]);

  const pick = (name: string) => {
    onPick(name);
    setQuery('');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={s.root}>
        <View style={s.top}>
          <Text style={s.title}>Add exercise</Text>
          <TouchableOpacity onPress={onClose} accessibilityLabel="Close">
            <Ionicons name="close" size={26} color={C.text} />
          </TouchableOpacity>
        </View>
        <TextInput
          style={[st.input, { margin: 16, marginTop: 4 }]}
          value={query}
          onChangeText={setQuery}
          placeholder="Search or type a new exercise"
          placeholderTextColor={C.dim}
          autoCapitalize="words"
          autoFocus
        />
        <FlatList
          data={rows}
          keyExtractor={(r) => (r.isNew ? '__new__' : r.name)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 16 }}
          renderItem={({ item }) => (
            <TouchableOpacity style={st.row} onPress={() => pick(item.name)}>
              {item.isNew && <Ionicons name="add-circle" size={20} color={C.accent} style={{ marginRight: 8 }} />}
              <Text style={st.rowMain}>{item.isNew ? `Add "${item.name}"` : item.name}</Text>
            </TouchableOpacity>
          )}
        />
      </SafeAreaView>
    </Modal>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  title: { color: C.text, fontSize: 20, fontWeight: '800' },
});
