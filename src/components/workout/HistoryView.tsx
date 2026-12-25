import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { confirmAction, notify } from '@/lib/dialog';
import { isWorkingSet } from '@/lib/sets';
import { st } from '@/lib/styles';
import { C } from '@/lib/theme';
import { e1rm, formatDuration } from '@/lib/utils';
import { workoutVolume } from '@/lib/workouts';
import { useAppStore } from '@/store/AppStore';

export function HistoryView() {
  const { workouts, unit, show, deleteWorkout, saveWorkoutAsRoutine } = useAppStore();
  const list = [...workouts].sort((a, b) => b.startedAt - a.startedAt);

  if (!list.length) return <Text style={st.empty}>Your finished workouts will show up here.</Text>;

  return (
    <FlatList
      data={list}
      keyExtractor={(w) => w.id}
      contentContainerStyle={{ padding: 16 }}
      renderItem={({ item: w }) => (
        <View style={s.card}>
          <View style={s.head}>
            <View style={{ flex: 1 }}>
              <Text style={st.rowMain}>{w.title}</Text>
              <Text style={st.dim}>
                {w.date}
                {w.endedAt ? ` · ${formatDuration(w.endedAt - w.startedAt)}` : ''}
                {` · ${Math.round(show(workoutVolume(w))).toLocaleString()} ${unit}`}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                saveWorkoutAsRoutine(w);
                notify('Saved as routine', `"${w.title}" is now in your routines.`);
              }}
              accessibilityLabel={`Save ${w.title} as a routine`}
              style={{ padding: 6, marginRight: 4 }}
            >
              <Ionicons name="bookmark-outline" size={20} color={C.dim} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => confirmAction('Delete workout?', `${w.title} on ${w.date} will be removed.`, 'Delete', () => deleteWorkout(w.id), true)}
              accessibilityLabel={`Delete ${w.title}`}
            >
              <Ionicons name="trash-outline" size={20} color={C.dim} />
            </TouchableOpacity>
          </View>
          {w.exercises.map((e) => {
            const working = e.sets.filter(isWorkingSet);
            const best = (working.length ? working : e.sets).reduce((a, b) => (e1rm(b.weight, b.reps) > e1rm(a.weight, a.reps) ? b : a));
            return (
              <View key={e.id}>
                <View style={s.exRow}>
                  <Text style={[st.dim, { flex: 1 }]}>{e.sets.length} × {e.name}</Text>
                  <Text style={st.dim}>{show(best.weight)} {unit} × {best.reps}</Text>
                </View>
                {!!e.notes && <Text style={[st.dim, { fontStyle: 'italic' }]}>{e.notes}</Text>}
              </View>
            );
          })}
        </View>
      )}
    />
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 12, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: C.border },
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  exRow: { flexDirection: 'row', paddingVertical: 3 },
});
