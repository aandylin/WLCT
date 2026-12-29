import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Mannequin } from '@/components/Mannequin';
import { MUSCLE_GROUPS, muscleInfo } from '@/lib/exercises';
import { SET_TYPES } from '@/lib/sets';
import { st } from '@/lib/styles';
import { C } from '@/lib/theme';
import { useAppStore } from '@/store/AppStore';

export default function ExerciseScreen() {
  const { name = '' } = useLocalSearchParams<{ name: string }>();
  const { workouts, customExercises, saveCustomExercise, unit, show } = useAppStore();
  const info = muscleInfo(name, customExercises);
  const history = workouts
    .map((w) => ({ w, sets: w.exercises.filter((e) => e.name.toLowerCase() === name.toLowerCase()).flatMap((e) => e.sets) }))
    .filter((h) => h.sets.length)
    .sort((a, b) => b.w.startedAt - a.w.startedAt);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12 }}>
        <TouchableOpacity onPress={() => router.back()} accessibilityLabel="Back" hitSlop={10}>
          <Ionicons name="chevron-back" size={28} color={C.text} />
        </TouchableOpacity>
        <Text style={{ flex: 1, color: C.text, fontSize: 20, fontWeight: '800', marginLeft: 8 }}>{name}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }}>
        <View style={{ backgroundColor: '#f4f4f5', borderRadius: 14 }}>
          <Mannequin name={name} primary={info?.primary} secondary={info?.secondary ?? []} />
        </View>
        {!info && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 }}>
            <Text style={[st.label, { width: '100%' }]}>Pick a muscle group to highlight</Text>
            {MUSCLE_GROUPS.map((g) => (
              <TouchableOpacity key={g} style={[st.chip, { marginBottom: 8 }]} onPress={() => saveCustomExercise({ name, muscle: g })}>
                <Text style={st.chipTxt}>{g}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
        <Text style={[st.secTitle, { marginTop: 24, marginBottom: 10 }]}>History</Text>
        {!history.length && <Text style={st.dim}>No finished workouts with this exercise yet.</Text>}
        {history.map(({ w, sets }) => (
          <View key={w.id} style={[st.row, { flexDirection: 'column', alignItems: 'flex-start' }]}>
            <Text style={st.rowMain}>{w.title}</Text>
            <Text style={[st.dim, { marginBottom: 6 }]}>{w.date}</Text>
            {sets.map((x, i) => (
              <Text key={x.id} style={{ color: SET_TYPES[x.type ?? 'normal'].color, fontSize: 14 }}>
                {x.type && x.type !== 'normal' ? SET_TYPES[x.type].letter : i + 1}   {show(x.weight)} {unit === 'lb' ? 'lbs' : 'kg'} × {x.reps}
              </Text>
            ))}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
