import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { UnitToggle } from '@/components/UnitToggle';
import { HistoryView } from '@/components/workout/HistoryView';
import { ProgressView } from '@/components/workout/ProgressView';
import { WorkoutView } from '@/components/workout/WorkoutView';
import { C } from '@/lib/theme';

const VIEWS = [
  { key: 'workout', label: 'Workout' },
  { key: 'history', label: 'History' },
  { key: 'progress', label: 'Progress' },
] as const;

type ViewKey = (typeof VIEWS)[number]['key'];

export default function WorkoutScreen() {
  const [view, setView] = useState<ViewKey>('workout');

  return (
    <Screen title="Workout" right={<UnitToggle />}>
      <View style={s.seg}>
        {VIEWS.map((v) => (
          <TouchableOpacity
            key={v.key}
            style={[s.segBtn, view === v.key && s.segOn]}
            onPress={() => setView(v.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: view === v.key }}
          >
            <Text style={[s.segTxt, view === v.key && { color: '#fff' }]}>{v.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={{ flex: 1 }}>
        {view === 'workout' && <WorkoutView />}
        {view === 'history' && <HistoryView />}
        {view === 'progress' && <ProgressView />}
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  seg: {
    flexDirection: 'row', marginHorizontal: 16, backgroundColor: C.card, borderRadius: 10,
    padding: 3, borderWidth: 1, borderColor: C.border,
  },
  segBtn: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 8 },
  segOn: { backgroundColor: C.accent },
  segTxt: { color: C.dim, fontWeight: '700', fontSize: 14 },
});
