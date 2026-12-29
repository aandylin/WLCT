import { Ionicons } from '@expo/vector-icons';
import React, { createContext, useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { st } from '@/lib/styles';
import { C } from '@/lib/theme';
import { useAppStore } from '@/store/AppStore';
import { BottomSheet } from './BottomSheet';

export const PlateContext = createContext(''); // the exercise a number box belongs to
export const usesPlates = (name: string) => /barbell|ez bar|smith|leg press/i.test(name);

type Target = { name: string; value: number; apply: (total: number) => void };
let listener: (t: Target | null) => void = () => {};
let timer: ReturnType<typeof setTimeout> | undefined;
export const showPlateButton = (t: Target) => {
  clearTimeout(timer);
  listener(t);
};
// Delayed, so tapping the button still works after the number box loses focus.
export const hidePlateButton = () => {
  timer = setTimeout(() => listener(null), 300);
};

function Calculator({ target, onClose }: { target: Target; onClose: () => void }) {
  const { unit } = useAppStore();
  const lb = unit === 'lb';
  const sizes = lb ? [45, 35, 25, 10, 5, 2.5] : [25, 20, 15, 10, 5, 2.5, 1.25];
  const bars = lb ? [45, 35, 25, 15, 0] : [20, 15, 10, 7.5, 0];
  const [bar, setBar] = useState(/leg press/i.test(target.name) ? bars[4] : /ez bar/i.test(target.name) ? bars[2] : bars[0]);
  const [plates, setPlates] = useState<number[]>(() => {
    let side = (target.value - bar) / 2;
    const out: number[] = [];
    for (const p of sizes) while (side >= p - 0.01) { out.push(p); side -= p; }
    return out;
  });
  const total = (b: number, list: number[]) => b + 2 * list.reduce((a, p) => a + p, 0);
  const change = (b: number, list: number[]) => {
    const sorted = [...list].sort((x, y) => y - x);
    setBar(b);
    setPlates(sorted);
    target.apply(total(b, sorted));
  };
  const stack = (mirror: boolean) => (
    <View style={[s.side, { flexDirection: mirror ? 'row-reverse' : 'row' }]}>
      {plates.map((p, i) => (
        <TouchableOpacity key={i} onPress={() => change(bar, plates.filter((_, k) => k !== i))}
          style={[s.plate, { height: 34 + (p / sizes[0]) * 56 }]} accessibilityLabel={`Remove ${p} plate`} />
      ))}
    </View>
  );
  const chip = (label: string, on: boolean, press: () => void) => (
    <TouchableOpacity key={label} style={[st.chip, s.chip, on && { borderColor: C.accent }]} onPress={press}>
      <Text style={st.chipTxt}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <BottomSheet visible onClose={onClose}>
      <Text style={s.total}>{total(bar, plates)} {lb ? 'lbs' : 'kg'}</Text>
      <View style={s.visual}>
        <View style={s.shaft} />
        {stack(true)}
        <View style={{ width: 70 }} />
        {stack(false)}
      </View>
      <Text style={st.label}>Bar</Text>
      <View style={s.wrap}>{bars.map((b) => chip(b ? String(b) : 'No bar', b === bar, () => change(b, plates)))}</View>
      <Text style={st.label}>Add a plate to each side (tap a plate above to remove it)</Text>
      <View style={s.wrap}>{sizes.map((p) => chip(`+${p}`, false, () => change(bar, [...plates, p])))}</View>
    </BottomSheet>
  );
}

// Floating button at the bottom left while a plate-loaded weight is selected.
export function PlateButton() {
  const [target, setTarget] = useState<Target | null>(null);
  const [open, setOpen] = useState<Target | null>(null);
  useEffect(() => {
    listener = setTarget;
    return () => { listener = () => {}; };
  }, []);
  return (
    <>
      {target && !open && (
        <TouchableOpacity style={s.fab} onPress={() => setOpen(target)} accessibilityLabel="Plate calculator">
          <Ionicons name="calculator" size={24} color="#fff" />
        </TouchableOpacity>
      )}
      {open && <Calculator target={open} onClose={() => { setOpen(null); setTarget(null); }} />}
    </>
  );
}

const s = StyleSheet.create({
  fab: { position: 'absolute', left: 14, bottom: 88, zIndex: 5, width: 50, height: 50, borderRadius: 25, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  total: { color: C.text, fontSize: 26, fontWeight: '800', textAlign: 'center' },
  visual: { height: 100, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginVertical: 8 },
  shaft: { position: 'absolute', left: 0, right: 0, height: 7, borderRadius: 3, backgroundColor: '#b9bdc7' },
  side: { flex: 1, alignItems: 'center', justifyContent: 'flex-start', overflow: 'hidden' },
  plate: { width: 11, marginHorizontal: 1, borderRadius: 3, backgroundColor: '#111', borderWidth: 1, borderColor: '#777' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 },
  chip: { marginBottom: 6 },
});
