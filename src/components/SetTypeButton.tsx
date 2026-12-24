import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Keyboard, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { SET_TYPES, SET_TYPE_ORDER } from '@/lib/sets';
import { C } from '@/lib/theme';
import type { SetType } from '@/lib/types';
import { BottomSheet } from './BottomSheet';

type Props = { type?: SetType; number: number; onChange: (t: SetType) => void };

// The number under the "Set" column. Tap it to pick the set type.
export function SetTypeButton({ type = 'normal', number, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const info = SET_TYPES[type];

  return (
    <>
      <TouchableOpacity
        style={s.btn}
        onPress={() => {
          Keyboard.dismiss();
          setOpen(true);
        }}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`${info.name}${type === 'warmup' ? '' : ` ${number}`}. Tap to change set type.`}
      >
        <Text style={[s.txt, { color: info.color }]}>{type === 'normal' ? number : info.letter}</Text>
      </TouchableOpacity>
      {open && (
        <BottomSheet visible onClose={() => setOpen(false)}>
          <Text style={s.title}>Set type</Text>
          {SET_TYPE_ORDER.map((t) => (
            <TouchableOpacity
              key={t}
              style={s.row}
              onPress={() => {
                onChange(t);
                setOpen(false);
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked: type === t }}
            >
              <Text style={[s.badge, { color: SET_TYPES[t].color }]}>{SET_TYPES[t].letter}</Text>
              <Text style={[s.rowTxt, { color: SET_TYPES[t].color }]}>{SET_TYPES[t].name}</Text>
              {type === t && <Ionicons name="checkmark" size={22} color={C.accent} />}
            </TouchableOpacity>
          ))}
        </BottomSheet>
      )}
    </>
  );
}

const s = StyleSheet.create({
  btn: { width: 30, height: 32, justifyContent: 'center' },
  txt: { fontSize: 15, fontWeight: '800' },
  title: { color: C.text, fontSize: 18, fontWeight: '800', marginBottom: 8, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, borderTopWidth: 1, borderTopColor: C.border },
  badge: { width: 36, fontSize: 18, fontWeight: '800' },
  rowTxt: { flex: 1, fontSize: 16, fontWeight: '600' },
});
