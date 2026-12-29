import React, { useContext, useRef, useState } from 'react';
import { Platform, Pressable, StyleProp, StyleSheet, Text, TextInput, TextStyle, View } from 'react-native';
import { clearValue, enterValue, isEntered, shownValue, SetField, SetPatch, SetValues } from '@/lib/sets';
import { C } from '@/lib/theme';
import { useAppStore } from '@/store/AppStore';
import { HOLD_MS } from './ExerciseCard';
import { hidePlateButton, PlateContext, showPlateButton, usesPlates } from './PlateCalculator';

// The row around the box blocks text selection on web; typing needs it back.
const webSelectable = Platform.OS === 'web' ? ({ userSelect: 'text' } as unknown as TextStyle) : null;

type ValueProps = {
  set: SetValues;
  field: SetField;
  prev?: SetValues; // same set from last time, used when nothing is stored
  done?: boolean;
  style: StyleProp<TextStyle>;
  label: string;
  onChange: (patch: SetPatch) => void;
  onHold?: () => void;
};

// Grey = the value you started with. White = typed by you, or checked off.
// Selecting a grey box blanks it; leaving without typing brings the grey number back.
export function ValueInput({ set, field, prev, done, style, label, onChange, onHold }: ValueProps) {
  const { show, toKg } = useAppStore();
  const [draft, setDraft] = useState<string | null>(null); // text while editing
  const weight = field === 'weight';
  const value = shownValue(set, field, prev);
  const display = String(weight ? show(value) : value);
  const white = done || isEntered(set, field) || (draft !== null && draft !== '');
  const input = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);
  const exercise = useContext(PlateContext);
  // the outer box takes the layout; the text field fills it
  const { flex, marginHorizontal, minWidth, ...look } = StyleSheet.flatten(style);

  return (
    <View style={{ flex, marginHorizontal, minWidth }}>
      <TextInput
        ref={input}
        style={[look, webSelectable, { color: white ? C.text : C.dim }]}
        value={draft ?? display}
        selectTextOnFocus // so typing replaces a number you entered earlier
        keyboardType={weight ? 'decimal-pad' : 'number-pad'}
        accessibilityLabel={label}
        onFocus={() => {
          setFocused(true);
          if (!white) setDraft('');
          if (weight && usesPlates(exercise)) {
            showPlateButton({
              name: exercise,
              value: show(value),
              apply: (n) => {
                input.current?.blur();
                setDraft(null);
                onChange(enterValue(set, field, toKg(n)));
              },
            });
          } else hidePlateButton();
        }}
        onBlur={() => {
          setFocused(false);
          setDraft(null);
          hidePlateButton();
        }}
        onChangeText={(t) => {
          setDraft(t);
          if (t.trim() === '') return onChange(clearValue(set, field));
          const n = weight ? parseFloat(t.replace(',', '.')) : parseInt(t, 10);
          if (isNaN(n) || n < 0) return;
          onChange(enterValue(set, field, weight ? toKg(n) : n));
        }}
      />
      {/* Covers the field until it's selected, so a swipe can start on top of it. */}
      {!focused && (
        <Pressable
          style={s.cover}
          onPress={() => input.current?.focus()}
          onLongPress={onHold}
          delayLongPress={HOLD_MS}
          accessible={false}
          focusable={false}
        />
      )}
    </View>
  );
}

type RangeProps = {
  index: number;
  set: SetValues;
  prev?: SetValues;
  cellStyle: StyleProp<TextStyle>;
  onChange: (patch: SetPatch) => void;
  onHold?: () => void;
};

// The "[ ] - [ ]" pair used when an exercise is set to rep range.
export function RangeInputs({ index, set, prev, cellStyle, onChange, onHold }: RangeProps) {
  return (
    <View style={s.range}>
      <ValueInput set={set} prev={prev} field="repsMin" onHold={onHold} style={[cellStyle, s.box]} onChange={onChange} label={`Set ${index + 1} minimum reps`} />
      <Text style={s.dash}>-</Text>
      <ValueInput set={set} prev={prev} field="repsMax" onHold={onHold} style={[cellStyle, s.box]} onChange={onChange} label={`Set ${index + 1} maximum reps`} />
    </View>
  );
}

const s = StyleSheet.create({
  cover: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 },
  range: { flex: 1.4, minWidth: 0, flexDirection: 'row', alignItems: 'center', marginHorizontal: 3 },
  box: { flex: 1, minWidth: 0, marginHorizontal: 0, paddingHorizontal: 0 } as TextStyle,
  dash: { color: C.dim, marginHorizontal: 3, fontWeight: '700' },
});
