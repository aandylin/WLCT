import React, { useMemo, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { C } from '@/lib/theme';
import { st } from '@/lib/styles';
import { e1rm } from '@/lib/utils';
import { useAppStore } from '@/store/AppStore';

const Stat = ({ label, value }: { label: string; value: string | number }) => (
  <View style={st.stat}>
    <Text style={st.statVal}>{value}</Text>
    <Text style={st.statLbl}>{label}</Text>
  </View>
);

export function ProgressView() {
  const { sets, exercises, unit, show } = useAppStore();
  const [sel, setSel] = useState<string | null>(null);
  const ex = sel && exercises.includes(sel) ? sel : exercises[0];

  const data = useMemo(() => {
    if (!ex) return null;
    const mine = sets.filter((s) => s.exercise === ex);
    const byDay: Record<string, number> = {};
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

  if (!ex || !data) return <Text style={st.empty}>Log some sets to see your progress.</Text>;
  const top = Math.max(...data.days.map((x) => x.v));

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {exercises.map((e) => (
          <TouchableOpacity
            key={e}
            style={[st.chip, e === ex && { backgroundColor: C.accent }]}
            onPress={() => setSel(e)}
          >
            <Text style={[st.chipTxt, e === ex && { color: '#fff' }]}>{e}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={{ flexDirection: 'row', marginTop: 16 }}>
        <Stat label="Heaviest" value={`${show(data.maxWeight)} ${unit}`} />
        <Stat label="Best est. 1RM" value={`${show(data.bestE1)} ${unit}`} />
        <Stat label="Sets" value={data.total} />
      </View>

      <Text style={[st.label, { marginTop: 24 }]}>Estimated 1RM per session</Text>
      <View style={st.chart}>
        {data.days.map((x) => (
          <View key={x.d} style={st.barCol}>
            <Text style={st.barVal}>{Math.round(show(x.v))}</Text>
            <View
              style={[st.bar, {
                height: Math.max(6, (x.v / top) * 140),
                backgroundColor: x.v === top ? C.good : C.accent,
              }]}
            />
            <Text style={st.barLbl}>{x.d.slice(5)}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
