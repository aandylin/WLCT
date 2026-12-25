import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Keyboard, Platform, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { C } from '@/lib/theme';
import { BottomSheet } from './BottomSheet';

type Props = {
  name: string;
  canReorder: boolean;
  onReorder: () => void;
  onReplace: () => void;
  onRemove: () => void;
};

// The three dots at the top right of an exercise card.
export function ExerciseMenu({ name, canReorder, onReorder, onReplace, onRemove }: Props) {
  const [open, setOpen] = useState(false);

  // iOS can't show a second pop-up until the first has finished closing.
  const pick = (action: () => void) => {
    setOpen(false);
    setTimeout(action, Platform.OS === 'ios' ? 400 : 0);
  };

  return (
    <>
      <TouchableOpacity
        style={s.dots}
        onPress={() => {
          Keyboard.dismiss();
          setOpen(true);
        }}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`Options for ${name}`}
      >
        <Ionicons name="ellipsis-horizontal" size={22} color={C.dim} />
      </TouchableOpacity>
      {open && (
        <BottomSheet visible onClose={() => setOpen(false)}>
          <Text style={s.title}>{name}</Text>
          <TouchableOpacity
            style={[s.row, !canReorder && { opacity: 0.4 }]}
            disabled={!canReorder}
            onPress={() => pick(onReorder)}
            accessibilityRole="button"
          >
            <Ionicons name="swap-vertical" size={22} color={C.text} />
            <Text style={s.rowTxt}>Reorder exercises</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.row} onPress={() => pick(onReplace)} accessibilityRole="button">
            <Ionicons name="repeat" size={22} color={C.text} />
            <Text style={s.rowTxt}>Replace exercise</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.row} onPress={() => pick(onRemove)} accessibilityRole="button">
            <Ionicons name="close-circle-outline" size={22} color="#ff5c5c" />
            <Text style={[s.rowTxt, { color: '#ff5c5c' }]}>Remove exercise</Text>
          </TouchableOpacity>
        </BottomSheet>
      )}
    </>
  );
}

const s = StyleSheet.create({
  dots: { padding: 4, marginLeft: 8 },
  title: { color: C.text, fontSize: 18, fontWeight: '800', marginBottom: 8, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, borderTopWidth: 1, borderTopColor: C.border },
  rowTxt: { color: C.text, fontSize: 16, fontWeight: '600', marginLeft: 12 },
});
