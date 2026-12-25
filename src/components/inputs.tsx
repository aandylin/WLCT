import React, { useState } from 'react';
import { StyleProp, StyleSheet, Text, TextInput, TextStyle, View } from 'react-native';
import { clearValue, enterValue, isEntered, shownValue, SetField, SetPatch, SetValues } from '@/lib/sets';
import { C } from '@/lib/theme';
import { useAppStore } from '@/store/AppStore';

type ValueProps = {
  set: SetValues;
  field: SetField;
  prev?: SetValues; // same set from last time, used when nothing is stored
  done?: boolean;
  style: StyleProp<TextStyle>;
  label: string;
  onChange: (patch: SetPatch) => void;
};

// Grey = the value you started with. White = typed by you, or checked off.
// Selecting a grey box blanks it; leaving without typing brings the grey number back.
export function ValueInput({ set, field, prev, done, style, label, onChange }: ValueProps) {
  const { show, toKg } = useAppStore();
  const [draft, setDraft] = useState<string | null>(null); // text while editing
  const weight = field === 'weight';
  const value = shownValue(set, field, prev);
  const display = String(weight ? show(value) : value);
  const white = done || isEntered(set, field) || (draft !== null && draft !== '');

  return (
    <TextInput
      style={[style, { color: white ? C.text : C.dim }]}
      value={draft ?? display}
      selectTextOnFocus // so typing replaces the grey number
      keyboardType={weight ? 'decimal-pad' : 'number-pad'}
      accessibilityLabel={label}
      onFocus={() => {
        if (!white) setDraft('');
      }}
      onBlur={() => setDraft(null)}
      onChangeText={(t) => {
        setDraft(t);
        if (t.trim() === '') return onChange(clearValue(set, field));
        const n = weight ? parseFloat(t.replace(',', '.')) : parseInt(t, 10);
        if (isNaN(n) || n < 0) return;
        onChange(enterValue(set, field, weight ? toKg(n) : n));
      }}
    />
  );
}

type RangeProps = {
  index: number;
  set: SetValues;
  prev?: SetValues;
  cellStyle: StyleProp<TextStyle>;
  onChange: (patch: SetPatch) => void;
};

// The "[ ] - [ ]" pair used when an exercise is set to rep range.
export function RangeInputs({ index, set, prev, cellStyle, onChange }: RangeProps) {
  return (
    <View style={s.range}>
      <ValueInput set={set} prev={prev} field="repsMin" style={[cellStyle, s.box]} onChange={onChange} label={`Set ${index + 1} minimum reps`} />
      <Text style={s.dash}>-</Text>
      <ValueInput set={set} prev={prev} field="repsMax" style={[cellStyle, s.box]} onChange={onChange} label={`Set ${index + 1} maximum reps`} />
    </View>
  );
}

const s = StyleSheet.create({
  range: { flex: 1.4, minWidth: 0, flexDirection: 'row', alignItems: 'center', marginHorizontal: 3 },
  box: { flex: 1, minWidth: 0, marginHorizontal: 0, paddingHorizontal: 0 } as TextStyle,
  dash: { color: C.dim, marginHorizontal: 3, fontWeight: '700' },
});
