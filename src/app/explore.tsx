import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { notify } from '@/lib/dialog';
import { EQUIPMENT, Equipment, GOALS, LEVELS, Program, PROGRAMS } from '@/lib/programs';
import { st } from '@/lib/styles';
import { C } from '@/lib/theme';
import { uid } from '@/lib/utils';
import { useAppStore } from '@/store/AppStore';

function Gear({ kind }: { kind: Equipment }) {
  return (
    <Svg width={48} height={48} viewBox="0 0 48 48" accessibilityLabel={`Equipment: ${kind}`}>
      {kind === 'Gym' && <><Rect x={2} y={22} width={44} height={4} fill={C.dim} />{[8, 35].map((x) => <Rect key={x} x={x} y={8} width={5} height={32} rx={2} fill={C.accent} />)}{[3, 41].map((x) => <Rect key={x} x={x} y={14} width={4} height={20} rx={2} fill={C.accent} />)}</>}
      {kind === 'Dumbbells' && <><Rect x={14} y={21} width={20} height={6} fill={C.dim} />{[6, 34].map((x) => <Rect key={x} x={x} y={13} width={8} height={22} rx={3} fill={C.accent} />)}</>}
      {kind === 'None' && <><Circle cx={24} cy={9} r={6} fill={C.accent} /><Path d="M8 18L24 22L40 18M24 22V30L16 44M24 30L32 44" stroke={C.accent} strokeWidth={5} strokeLinecap="round" fill="none" /></>}
    </Svg>
  );
}

function Filter({ label, options, value, onChange }: { label: string; options: readonly string[]; value: string; onChange: (v: string) => void }) {
  return (
    <View style={{ marginBottom: 10 }}>
      <Text style={st.label}>{label}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {options.map((o) => (
          <TouchableOpacity key={o} style={[st.chip, value === o && { backgroundColor: C.accent, borderColor: C.accent }]} onPress={() => onChange(value === o ? '' : o)} accessibilityState={{ selected: value === o }}>
            <Text style={[st.chipTxt, value === o && { color: '#fff' }]}>{o}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

function Detail({ p }: { p: Program }) {
  const { folders, addFolder, saveRoutine } = useAppStore();
  const save = () => {
    if (folders.some((f) => f.name === p.name)) return notify('Already saved', `"${p.name}" is in your routines.`);
    const folderId = addFolder(p.name);
    p.routines.forEach((r) => saveRoutine({
      id: uid(), name: r.name, folderId, createdAt: Date.now(),
      exercises: r.exercises.map((e) => ({
        id: uid(), name: e.name, repRange: true,
        sets: Array.from({ length: e.sets }, () => ({ id: uid(), weight: 0, reps: 0, repsMin: e.min, repsMax: e.max })),
      })),
    }));
    notify('Saved', 'The program is now a folder in your routines.');
  };
  return (
    <>
      <Text style={st.dim}>{p.level} · {p.goal} · {p.routines.length} routines</Text>
      <Text style={{ color: C.text, fontSize: 15, lineHeight: 22, marginTop: 8 }}>{p.about}</Text>
      <TouchableOpacity style={[st.primary, { marginBottom: 16 }]} onPress={save}>
        <Text style={st.primaryTxt}>Save to my routines</Text>
      </TouchableOpacity>
      {p.routines.map((r) => (
        <View key={r.name} style={[st.row, { flexDirection: 'column', alignItems: 'stretch' }]}>
          <Text style={[st.rowMain, { marginBottom: 6 }]}>{r.name}</Text>
          {r.exercises.map((e) => (
            <View key={e.name} style={{ flexDirection: 'row', paddingVertical: 2 }}>
              <Text style={[st.dim, { flex: 1 }]}>{e.name}</Text>
              <Text style={st.dim}>{e.sets} × {e.min}–{e.max}</Text>
            </View>
          ))}
        </View>
      ))}
    </>
  );
}

export default function ExploreScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const program = PROGRAMS.find((p) => p.id === id);
  const [level, setLevel] = useState('');
  const [goal, setGoal] = useState('');
  const [gear, setGear] = useState('');
  const list = PROGRAMS.filter((p) => (!level || p.level === level) && (!goal || p.goal === goal) && (!gear || p.equipment === gear));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12 }}>
        <TouchableOpacity onPress={() => (router.canGoBack() ? router.back() : router.replace('/workout'))} accessibilityLabel="Back" hitSlop={10}>
          <Ionicons name="chevron-back" size={28} color={C.text} />
        </TouchableOpacity>
        <Text style={{ flex: 1, color: C.text, fontSize: 20, fontWeight: '800', marginLeft: 8 }}>{program?.name ?? 'Explore'}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }}>
        {program ? <Detail p={program} /> : (
          <>
            <View style={[st.row, { borderWidth: 1, borderColor: C.accent, marginBottom: 16 }]}>
              <Ionicons name="person-circle-outline" size={36} color={C.accent} style={{ marginRight: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={st.rowMain}>Your trainer</Text>
                <Text style={st.dim}>Coming soon: a program built around you.</Text>
              </View>
            </View>
            <Filter label="Level" options={LEVELS} value={level} onChange={setLevel} />
            <Filter label="Goal" options={GOALS} value={goal} onChange={setGoal} />
            <Filter label="Equipment" options={EQUIPMENT} value={gear} onChange={setGear} />
            <Text style={[st.label, { marginTop: 8 }]}>{list.length} programs</Text>
            {list.map((p) => (
              <TouchableOpacity key={p.id} style={st.row} onPress={() => router.push({ pathname: '/explore', params: { id: p.id } })}>
                <Gear kind={p.equipment} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={st.rowMain}>{p.name}</Text>
                  <Text style={st.dim}>{p.level} · {p.routines.length} routines</Text>
                </View>
              </TouchableOpacity>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
