import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MUSCLE_GROUPS, muscleInfo } from '@/lib/exercises';
import { st } from '@/lib/styles';
import { C } from '@/lib/theme';
import { useAppStore } from '@/store/AppStore';
import { BodyDiagram } from './BodyDiagram';
import { BottomSheet } from './BottomSheet';

// Opens when an exercise name is tapped.
export function ExerciseInfoSheet({ name, onClose }: { name: string; onClose: () => void }) {
  const { customExercises, saveCustomExercise } = useAppStore();
  const info = muscleInfo(name, customExercises);

  return (
    <BottomSheet visible onClose={onClose}>
      <Text style={s.title}>{name}</Text>
      {info ? (
        <BodyDiagram primary={info.primary} secondary={info.secondary} />
      ) : (
        <>
          <Text style={[st.dim, { marginBottom: 12 }]}>No muscle group set yet. Pick one:</Text>
          <View style={s.wrap}>
            {MUSCLE_GROUPS.map((g) => (
              <TouchableOpacity key={g} style={[st.chip, { marginBottom: 8 }]} onPress={() => saveCustomExercise({ name, muscle: g })}>
                <Text style={st.chipTxt}>{g}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      )}
    </BottomSheet>
  );
}

const s = StyleSheet.create({
  title: { color: C.text, fontSize: 18, fontWeight: '800', marginBottom: 16, textAlign: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
});
