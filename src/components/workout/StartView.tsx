import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { st } from '@/lib/styles';
import { C } from '@/lib/theme';
import { useAppStore } from '@/store/AppStore';
import { RoutineList } from './RoutineList';

export function StartView() {
  const { workouts, startWorkout } = useAppStore();
  const last = workouts.length ? [...workouts].sort((a, b) => b.startedAt - a.startedAt)[0] : null;

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
      <Text style={st.label}>Quick start</Text>
      <View style={st.primaryBtn}>
        <TouchableOpacity style={[st.primaryBtn, { marginTop: 0 }]} onPress={() => startWorkout()}>
          <Ionicons name="add" size={18} color={C.text} />
          <Text style={st.primaryTxt}>Start Empty Workout</Text>
        </TouchableOpacity>
      </View>

      <View style={{ marginTop: 28 }}>
        <RoutineList />
      </View>

      {last && (
        <>
          <Text style={[st.label, { marginTop: 24 }]}>Last workout</Text>
          <View style={s.card}>
            <Text style={st.rowMain}>{last.title}</Text>
            <Text style={[st.dim, { marginTop: 2 }]}>{last.date}</Text>
            <Text style={[st.dim, { marginTop: 8 }]}>
              {last.exercises.map((e) => `${e.sets.length} × ${e.name}`).join('\n')}
            </Text>
            <TouchableOpacity style={s.repeat} onPress={() => startWorkout({ exercises: last.exercises })}>
              <Text style={{ color: C.accent, fontWeight: '700' }}>Repeat this workout</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: C.border },
  repeat: { marginTop: 14, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 12, alignItems: 'center' },
});
