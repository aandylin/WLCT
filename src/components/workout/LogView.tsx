import React, { useMemo, useState } from 'react';
import {
  Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { C } from '@/lib/theme';
import { st } from '@/lib/styles';
import { today } from '@/lib/utils';
import { useAppStore } from '@/store/AppStore';

// Phase 1: the original quick-log screen, unchanged in behaviour.
// Phase 2 replaces this with a start-workout session flow.
export function LogView() {
  const { sets, exercises, unit, show, toKg, addSet, delSet } = useAppStore();
  const [name, setName] = useState('');
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');

  const ex = name.trim();
  const todays = sets.filter((s) => s.date === today()).sort((a, b) => b.ts - a.ts);
  const last = useMemo(() => {
    const prev = sets.filter((s) => s.exercise.toLowerCase() === ex.toLowerCase() && s.date !== today());
    if (!prev.length) return null;
    const d = prev.reduce((m, s) => (s.date > m ? s.date : m), '');
    return { date: d, list: prev.filter((s) => s.date === d) };
  }, [sets, ex]);

  const submit = () => {
    const w = parseFloat(weight);
    const r = parseInt(reps, 10);
    if (!ex || isNaN(w) || isNaN(r) || w < 0 || r < 1) {
      Alert.alert('Missing info', 'Enter an exercise, weight, and reps.');
      return;
    }
    addSet({ exercise: ex, weight: toKg(w), reps: r });
    setReps(''); // keep exercise + weight for quick repeat sets
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        <Text style={st.label}>Exercise</Text>
        <TextInput
          style={st.input} value={name} onChangeText={setName} placeholder="e.g. Bench Press"
          placeholderTextColor={C.dim} autoCapitalize="words"
        />
        {exercises.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
            {exercises.slice(0, 12).map((e) => (
              <TouchableOpacity key={e} style={st.chip} onPress={() => setName(e)}>
                <Text style={st.chipTxt}>{e}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
        {last && (
          <Text style={st.hint}>
            Last ({last.date}): {last.list.map((s) => `${show(s.weight)}×${s.reps}`).join('  ')}
          </Text>
        )}

        <View style={{ flexDirection: 'row', marginTop: 16 }}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text style={st.label}>Weight ({unit})</Text>
            <TextInput
              style={st.input} value={weight} onChangeText={setWeight}
              keyboardType="decimal-pad" placeholder="0" placeholderTextColor={C.dim}
            />
          </View>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={st.label}>Reps</Text>
            <TextInput
              style={st.input} value={reps} onChangeText={setReps}
              keyboardType="number-pad" placeholder="0" placeholderTextColor={C.dim}
            />
          </View>
        </View>

        <TouchableOpacity style={st.primary} onPress={submit}>
          <Text style={st.primaryTxt}>Add set</Text>
        </TouchableOpacity>

        <Text style={[st.label, { marginTop: 28 }]}>Today</Text>
        {todays.length === 0 && <Text style={st.dim}>No sets logged yet.</Text>}
        {todays.map((s) => (
          <View key={s.id} style={st.row}>
            <View style={{ flex: 1 }}>
              <Text style={st.rowMain}>{s.exercise}</Text>
              <Text style={st.dim}>{show(s.weight)} {unit} × {s.reps}</Text>
            </View>
            <TouchableOpacity onPress={() => delSet(s.id)} accessibilityLabel={`Delete ${s.exercise} set`}>
              <Text style={{ color: C.dim, fontSize: 20 }}>✕</Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
