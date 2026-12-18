import React, { useMemo } from 'react';
import { Alert, SectionList, Text, TouchableOpacity, View } from 'react-native';
import { st } from '@/lib/styles';
import type { WorkoutSet } from '@/lib/types';
import { useAppStore } from '@/store/AppStore';

type Section = { title: string; vol: number; data: WorkoutSet[] };

export function HistoryView() {
  const { sets, unit, show, delSet } = useAppStore();

  const sections = useMemo<Section[]>(() => {
    const byDay: Record<string, WorkoutSet[]> = {};
    sets.forEach((s) => (byDay[s.date] = byDay[s.date] || []).push(s));
    return Object.keys(byDay).sort().reverse().map((d) => ({
      title: d,
      vol: byDay[d].reduce((a, s) => a + s.weight * s.reps, 0),
      data: [...byDay[d]].sort((a, b) => a.ts - b.ts),
    }));
  }, [sets]);

  if (!sets.length) return <Text style={st.empty}>Your workouts will show up here once you log a set.</Text>;

  return (
    <SectionList<WorkoutSet, Section>
      sections={sections}
      keyExtractor={(s) => s.id}
      contentContainerStyle={{ padding: 16 }}
      renderSectionHeader={({ section }) => (
        <View style={st.secHead}>
          <Text style={st.secTitle}>{section.title}</Text>
          <Text style={st.dim}>{Math.round(show(section.vol)).toLocaleString()} {unit} volume</Text>
        </View>
      )}
      renderItem={({ item }) => (
        <TouchableOpacity
          style={st.row}
          onLongPress={() =>
            Alert.alert('Delete set?', `${item.exercise} ${show(item.weight)} ${unit} × ${item.reps}`, [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete', style: 'destructive', onPress: () => delSet(item.id) },
            ])
          }
        >
          <Text style={[st.rowMain, { flex: 1 }]}>{item.exercise}</Text>
          <Text style={st.dim}>{show(item.weight)} {unit} × {item.reps}</Text>
        </TouchableOpacity>
      )}
    />
  );
}
