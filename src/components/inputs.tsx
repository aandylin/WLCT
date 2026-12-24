import React, { useState } from 'react';
import { StyleProp, StyleSheet, Text, TextInput, TextInputProps, TextStyle, View } from 'react-native';
import { clearValue, enterValue, isEntered, shownValue, SetField, SetPatch, SetValues } from '@/lib/sets';
import { C } from '@/lib/theme';
import { useAppStore } from '@/store/AppStore';

type NumberInputProps = Omit<TextInputProps, 'value' | 'onChangeText'> & {
  initial: string;
  onText: (t: string) => void;
};

// Keeps its own text so partial input like "12." isn't rewritten while typing.
function NumberInput({ initial, onText, ...props }: NumberInputProps) {
  const [text, setText] = useState(initial);
  return (
    <TextInput
      placeholderTextColor={C.dim}
      {...props}
      value={text}
      onChangeText={(t) => {
        setText(t);
        onText(t);
      }}
    />
  );
}

type ValueProps = {
  set: SetValues;
  field: SetField;
  prev?: SetValues; // same set from last time, used when nothing is stored
  done?: boolean;
  style: StyleProp<TextStyle>;
  label: string;
  onChange: (patch: SetPatch) => void;
};

// Grey = carried over from before (or 0 if never done). White = typed now, or checked off.
export function ValueInput({ set, field, prev, done, style, label, onChange }: ValueProps) {
  const { show, toKg } = useAppStore();
  const weight = field === 'weight';
  const value = shownValue(set, field, prev);
  const display = String(weight ? show(value) : value);

  return (
    <NumberInput
      key={done ? 'done' : 'open'} // remount when checked so the value turns white
      style={style}
      initial={done || isEntered(set, field) ? display : ''}
      placeholder={display}
      keyboardType={weight ? 'decimal-pad' : 'number-pad'}
      accessibilityLabel={label}
      onText={(t) => {
        if (t.trim() === '') return onChange(clearValue(set, field)); // back to the grey value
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
