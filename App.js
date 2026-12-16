import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, SectionList,
  StyleSheet, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { FoodScreen } from './food';

const KEY = 'lift-tracker:v1';
const LB = 2.20462;
const C = {
  bg: '#0f1115', card: '#1a1d24', border: '#2a2e38', text: '#f2f3f5',
  dim: '#8b909c', accent: '#ff6b2c', good: '#3ddc97',
};

const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local
const r1 = (n) => Math.round(n * 10) / 10;
const e1rm = (kg, reps) => kg * (1 + reps / 30); // Epley formula
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export default function App() {
  const [sets, setSets] = useState([]);
  const [meals, setMeals] = useState([]);
  const [unit, setUnit] = useState('lb');
  const [tab, setTab] = useState('log');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) {
          const d = JSON.parse(raw);
          setSets(d.sets || []);
          setUnit(d.unit || 'lb');
          setMeals(d.meals || []);
        }
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(KEY, JSON.stringify({ sets, unit, meals })).catch(() => {});
  }, [sets, unit, meals, loaded]);

  // weights are stored in kg; these convert for display/input
  const show = (kg) => r1(unit === 'kg' ? kg : kg * LB);
  const toKg = (v) => (unit === 'kg' ? v : v / LB);

  const addSet = (s) => setSets((p) => [...p, { id: uid(), date: today(), ts: Date.now(), ...s }]);
  const delSet = (id) => setSets((p) => p.filter((s) => s.id !== id));
  const addMeal = (partial) => setMeals((p) => [...p, { id: uid(), date: today(), ts: Date.now(), ...partial }]);
  const delMeal = (id) => setMeals((p) => p.filter((m) => m.id !== id));

  const exercises = useMemo(() => {
    const count = {};
    sets.forEach((s) => (count[s.exercise] = (count[s.exercise] || 0) + 1));
    return Object.keys(count).sort((a, b) => count[b] - count[a]);
  }, [sets]);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={st.root} edges={['top', 'bottom']}>
        <StatusBar style="light" />
        <View style={st.header}>
          <Text style={st.title}>LIFT LOG</Text>
          <TouchableOpacity style={st.unitBtn} onPress={() => setUnit(unit === 'kg' ? 'lb' : 'kg')}>
            <Text style={st.unitTxt}>{unit.toUpperCase()}</Text>
          </TouchableOpacity>
        </View>

        <View style={{ flex: 1 }}>
          {tab === 'log' && <LogScreen {...{ sets, exercises, unit, show, toKg, addSet, delSet }} />}
          {tab === 'history' && <HistoryScreen {...{ sets, unit, show, delSet }} />}
          {tab === 'progress' && <ProgressScreen {...{ sets, exercises, unit, show }} />}
          {tab === 'food' && <FoodScreen meals={meals} addMeal={addMeal} delMeal={delMeal} />}
        </View>

        <View style={st.tabBar}>
          {[['log', 'Log'], ['history', 'History'], ['progress', 'Progress'], ['food', 'Food']].map(([k, label]) => (
            <TouchableOpacity key={k} style={st.tab} onPress={() => setTab(k)}>
              <Text style={[st.tabTxt, tab === k && { color: C.accent }]}>{label}</Text>
              {tab === k && <View style={st.tabDot} />}
            </TouchableOpacity>
          ))}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function LogScreen({ sets, exercises, unit, show, toKg, addSet, delSet }) {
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
    const w = parseFloat(weight), r = parseInt(reps, 10);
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
        <Text style={st.label}>EXERCISE</Text>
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
            <Text style={st.label}>WEIGHT ({unit})</Text>
            <TextInput style={st.input} value={weight} onChangeText={setWeight}
              keyboardType="decimal-pad" placeholder="0" placeholderTextColor={C.dim} />
          </View>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={st.label}>REPS</Text>
            <TextInput style={st.input} value={reps} onChangeText={setReps}
              keyboardType="number-pad" placeholder="0" placeholderTextColor={C.dim} />
          </View>
        </View>

        <TouchableOpacity style={st.primary} onPress={submit}>
          <Text style={st.primaryTxt}>ADD SET</Text>
        </TouchableOpacity>

        <Text style={[st.label, { marginTop: 28 }]}>TODAY</Text>
        {todays.length === 0 && <Text style={st.dim}>No sets logged yet.</Text>}
        {todays.map((s) => (
          <View key={s.id} style={st.row}>
            <View style={{ flex: 1 }}>
              <Text style={st.rowMain}>{s.exercise}</Text>
              <Text style={st.dim}>{show(s.weight)} {unit} × {s.reps}</Text>
            </View>
            <TouchableOpacity onPress={() => delSet(s.id)}>
              <Text style={{ color: C.dim, fontSize: 20 }}>✕</Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function HistoryScreen({ sets, unit, show, delSet }) {
  const sections = useMemo(() => {
    const byDay = {};
    sets.forEach((s) => (byDay[s.date] = byDay[s.date] || []).push(s));
    return Object.keys(byDay).sort().reverse().map((d) => {
      const vol = byDay[d].reduce((a, s) => a + s.weight * s.reps, 0);
      return { title: d, vol, data: byDay[d].sort((a, b) => a.ts - b.ts) };
    });
  }, [sets]);

  if (!sets.length) return <Text style={[st.dim, { padding: 16 }]}>Your workouts will show up here.</Text>;

  return (
    <SectionList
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

function ProgressScreen({ sets, exercises, unit, show }) {
  const [sel, setSel] = useState(null);
  const ex = sel && exercises.includes(sel) ? sel : exercises[0];

  const data = useMemo(() => {
    if (!ex) return null;
    const mine = sets.filter((s) => s.exercise === ex);
    const byDay = {};
    mine.forEach((s) => {
      byDay[s.date] = Math.max(byDay[s.date] || 0, e1rm(s.weight, s.reps));
    });
    const days = Object.keys(byDay).sort().slice(-10).map((d) => ({ d, v: byDay[d] }));
    return {
      days,
      maxWeight: Math.max(...mine.map((s) => s.weight)),
      bestE1: Math.max(...mine.map((s) => e1rm(s.weight, s.reps))),
      total: mine.length,
    };
  }, [sets, ex]);

  if (!ex) return <Text style={[st.dim, { padding: 16 }]}>Log some sets to see progress.</Text>;
  const top = Math.max(...data.days.map((x) => x.v));

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {exercises.map((e) => (
          <TouchableOpacity key={e} style={[st.chip, e === ex && { backgroundColor: C.accent }]} onPress={() => setSel(e)}>
            <Text style={[st.chipTxt, e === ex && { color: '#fff' }]}>{e}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={{ flexDirection: 'row', marginTop: 16 }}>
        <Stat label="HEAVIEST" value={`${show(data.maxWeight)} ${unit}`} />
        <Stat label="BEST EST. 1RM" value={`${show(data.bestE1)} ${unit}`} />
        <Stat label="SETS" value={data.total} />
      </View>

      <Text style={[st.label, { marginTop: 24 }]}>ESTIMATED 1RM PER SESSION</Text>
      <View style={st.chart}>
        {data.days.map((x) => (
          <View key={x.d} style={st.barCol}>
            <Text style={st.barVal}>{Math.round(show(x.v))}</Text>
            <View style={[st.bar, { height: Math.max(6, (x.v / top) * 140), backgroundColor: x.v === top ? C.good : C.accent }]} />
            <Text style={st.barLbl}>{x.d.slice(5)}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const Stat = ({ label, value }) => (
  <View style={st.stat}>
    <Text style={st.statVal}>{value}</Text>
    <Text style={st.statLbl}>{label}</Text>
  </View>
);

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  title: { color: C.text, fontSize: 22, fontWeight: '900', letterSpacing: 3 },
  unitBtn: { borderWidth: 1, borderColor: C.accent, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  unitTxt: { color: C.accent, fontWeight: '700' },
  tabBar: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.border, backgroundColor: C.card },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 14 },
  tabTxt: { color: C.dim, fontWeight: '700', fontSize: 14 },
  tabDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: C.accent, marginTop: 4 },
  label: { color: C.dim, fontSize: 11, fontWeight: '700', letterSpacing: 1.5, marginBottom: 6 },
  input: { backgroundColor: C.card, color: C.text, borderRadius: 10, borderWidth: 1, borderColor: C.border, padding: 14, fontSize: 18 },
  chip: { backgroundColor: C.card, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 8, marginRight: 8, borderWidth: 1, borderColor: C.border },
  chipTxt: { color: C.text, fontSize: 13, fontWeight: '600' },
  hint: { color: C.good, fontSize: 13, marginTop: 10 },
  primary: { backgroundColor: C.accent, borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 20 },
  primaryTxt: { color: '#fff', fontWeight: '900', letterSpacing: 2, fontSize: 16 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 10, padding: 14, marginBottom: 8 },
  rowMain: { color: C.text, fontSize: 16, fontWeight: '600' },
  dim: { color: C.dim, fontSize: 14 },
  secHead: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 16, paddingBottom: 8, backgroundColor: C.bg },
  secTitle: { color: C.text, fontWeight: '800', fontSize: 15 },
  stat: { flex: 1, backgroundColor: C.card, borderRadius: 10, padding: 12, marginRight: 8 },
  statVal: { color: C.text, fontSize: 18, fontWeight: '800' },
  statLbl: { color: C.dim, fontSize: 10, fontWeight: '700', letterSpacing: 1, marginTop: 4 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', height: 190, backgroundColor: C.card, borderRadius: 10, padding: 12, marginTop: 4 },
  barCol: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  bar: { width: '60%', borderRadius: 4 },
  barVal: { color: C.dim, fontSize: 10, marginBottom: 4 },
  barLbl: { color: C.dim, fontSize: 9, marginTop: 4 },
});
