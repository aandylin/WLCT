import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Keyboard, StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { C } from '@/lib/theme';
import type { Unit } from '@/lib/types';
import { useAppStore } from '@/store/AppStore';
import { BottomSheet } from './BottomSheet';

// Pop-ups behind the tappable column headings (weight unit and reps type).

type Option = { value: string; label: string };

type OptionSheetProps = {
  title: string; // e.g. "Weight unit"
  value: string;
  options: Option[];
  onSelect: (value: string) => void;
  onClose: () => void;
};

// Page 1 shows the current value; tapping it goes to page 2 with the choices.
function OptionSheet({ title, value, options, onSelect, onClose }: OptionSheetProps) {
  const [page, setPage] = useState<'main' | 'choose'>('main');
  const current = options.find((o) => o.value === value)?.label;

  return (
    <BottomSheet visible onClose={onClose} onBack={page === 'choose' ? () => setPage('main') : undefined}>
      {page === 'main' ? (
        <>
          <Text style={s.title}>Options</Text>
          <TouchableOpacity style={s.row} onPress={() => setPage('choose')} accessibilityRole="button">
            <Text style={s.rowTxt}>{title}</Text>
            <View style={s.right}>
              <Text style={s.value}>{current}</Text>
              <Ionicons name="chevron-forward" size={18} color={C.dim} />
            </View>
          </TouchableOpacity>
        </>
      ) : (
        <>
          <View style={s.head}>
            <TouchableOpacity style={s.back} onPress={() => setPage('main')} accessibilityLabel="Back">
              <Ionicons name="chevron-back" size={24} color={C.text} />
            </TouchableOpacity>
            <Text style={s.title}>{title}</Text>
          </View>
          {options.map((o) => (
            <TouchableOpacity
              key={o.value}
              style={s.row}
              onPress={() => {
                onSelect(o.value);
                setPage('main');
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked: value === o.value }}
            >
              <Text style={s.rowTxt}>{o.label}</Text>
              {value === o.value && <Ionicons name="checkmark" size={22} color={C.accent} />}
            </TouchableOpacity>
          ))}
        </>
      )}
    </BottomSheet>
  );
}

type ColumnLabelProps = OptionSheetProps & {
  text: string;
  a11y: string;
  style?: StyleProp<ViewStyle>;
};

function ColumnLabel({ text, a11y, style, onClose, ...sheet }: Omit<ColumnLabelProps, 'onClose'> & { onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <TouchableOpacity
        style={[s.label, style]}
        onPress={() => {
          Keyboard.dismiss();
          setOpen(true);
        }}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={a11y}
      >
        <Text style={s.labelTxt} numberOfLines={1}>{text}</Text>
        <Ionicons name="chevron-down" size={12} color={C.accent} style={{ marginLeft: 3 }} />
      </TouchableOpacity>
      {open && (
        <OptionSheet
          {...sheet}
          onClose={() => {
            setOpen(false);
            onClose?.();
          }}
        />
      )}
    </>
  );
}

const UNIT_NAMES: Record<Unit, string> = { lb: 'lbs', kg: 'kg' };

export function UnitColumnLabel({ style }: { style?: StyleProp<ViewStyle> }) {
  const { unit, setUnit } = useAppStore();
  return (
    <ColumnLabel
      style={style}
      text={UNIT_NAMES[unit].toUpperCase()}
      a11y={`Weight unit is ${UNIT_NAMES[unit]}. Tap to change.`}
      title="Weight unit"
      value={unit}
      options={[{ value: 'lb', label: 'lbs' }, { value: 'kg', label: 'kg' }]}
      onSelect={(v) => setUnit(v as Unit)}
    />
  );
}

type RepsProps = { range: boolean; onChange: (range: boolean) => void; style?: StyleProp<ViewStyle> };

// Applies to one exercise, not the whole app.
export function RepsColumnLabel({ range, onChange, style }: RepsProps) {
  return (
    <ColumnLabel
      style={style}
      text={range ? 'REP RANGE' : 'REPS'}
      a11y={`Reps type is ${range ? 'rep range' : 'reps'}. Tap to change.`}
      title="Reps type"
      value={range ? 'range' : 'reps'}
      options={[{ value: 'reps', label: 'Reps' }, { value: 'range', label: 'Rep range' }]}
      onSelect={(v) => onChange(v === 'range')}
    />
  );
}

const s = StyleSheet.create({
  title: { color: C.text, fontSize: 18, fontWeight: '800', marginBottom: 8, textAlign: 'center' },
  head: { justifyContent: 'center' },
  back: { position: 'absolute', left: -4, top: -2, padding: 4, zIndex: 1 },
  row: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 16, borderTopWidth: 1, borderTopColor: C.border,
  },
  rowTxt: { color: C.text, fontSize: 16, fontWeight: '600' },
  right: { flexDirection: 'row', alignItems: 'center' },
  value: { color: C.dim, fontSize: 16, marginRight: 6 },
  label: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  labelTxt: { color: C.accent, fontSize: 12, fontWeight: '800' },
});
