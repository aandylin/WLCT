import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Keyboard, StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { C } from '@/lib/theme';
import type { Unit } from '@/lib/types';
import { useAppStore } from '@/store/AppStore';
import { BottomSheet } from './BottomSheet';

const NAMES: Record<Unit, string> = { lb: 'lbs', kg: 'kg' };

function UnitSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { unit, setUnit } = useAppStore();
  const [page, setPage] = useState<'main' | 'unit'>('main');

  useEffect(() => {
    if (visible) setPage('main');
  }, [visible]);

  return (
    <BottomSheet visible={visible} onClose={onClose} onBack={page === 'unit' ? () => setPage('main') : undefined}>
      {page === 'main' ? (
        <>
          <Text style={s.title}>Options</Text>
          <TouchableOpacity style={s.row} onPress={() => setPage('unit')} accessibilityRole="button">
            <Text style={s.rowTxt}>Weight unit</Text>
            <View style={s.right}>
              <Text style={s.value}>{NAMES[unit]}</Text>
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
            <Text style={s.title}>Weight unit</Text>
          </View>
          {(['lb', 'kg'] as Unit[]).map((u) => (
            <TouchableOpacity
              key={u}
              style={s.row}
              onPress={() => {
                setUnit(u);
                setPage('main');
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked: unit === u }}
            >
              <Text style={s.rowTxt}>{NAMES[u]}</Text>
              {unit === u && <Ionicons name="checkmark" size={22} color={C.accent} />}
            </TouchableOpacity>
          ))}
        </>
      )}
    </BottomSheet>
  );
}

// The tappable "LBS" / "KG" column heading above weight inputs.
export function UnitColumnLabel({ style }: { style?: StyleProp<ViewStyle> }) {
  const { unit } = useAppStore();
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
        accessibilityLabel={`Weight unit is ${NAMES[unit]}. Tap to change.`}
      >
        <Text style={s.labelTxt}>{NAMES[unit].toUpperCase()}</Text>
        <Ionicons name="chevron-down" size={12} color={C.accent} style={{ marginLeft: 3 }} />
      </TouchableOpacity>
      <UnitSheet visible={open} onClose={() => setOpen(false)} />
    </>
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
