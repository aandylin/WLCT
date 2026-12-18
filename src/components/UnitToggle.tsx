import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { C } from '@/lib/theme';
import { useAppStore } from '@/store/AppStore';

export function UnitToggle() {
  const { unit, setUnit } = useAppStore();
  return (
    <TouchableOpacity
      style={s.btn}
      onPress={() => setUnit(unit === 'kg' ? 'lb' : 'kg')}
      accessibilityRole="button"
      accessibilityLabel={`Weight unit: ${unit}. Tap to switch.`}
    >
      <Text style={s.txt}>{unit}</Text>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  btn: { borderWidth: 1, borderColor: C.accent, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  txt: { color: C.accent, fontWeight: '700' },
});
