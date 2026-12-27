import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Platform, StyleSheet, Text, TextInput, TextStyle, TouchableOpacity } from 'react-native';
import { C } from '@/lib/theme';

type Props = { value?: string; exercise: string; onChange: (note: string) => void };

// Small "Add note" button under an exercise name; turns into a text box.
export function NoteField({ value, exercise, onChange }: Props) {
  const [editing, setEditing] = useState(false);

  if (!editing && !value) {
    return (
      <TouchableOpacity style={s.btn} onPress={() => setEditing(true)} accessibilityRole="button" accessibilityLabel={`Add note for ${exercise}`}>
        <Ionicons name="create-outline" size={14} color={C.dim} />
        <Text style={s.btnTxt}>Add note</Text>
      </TouchableOpacity>
    );
  }

  return (
    <TextInput
      // the exercise card blocks text selection on web; typing needs it back
      style={[s.input, Platform.OS === 'web' && ({ userSelect: 'text' } as unknown as TextStyle)]}
      value={value ?? ''}
      onChangeText={onChange}
      onFocus={() => setEditing(true)}
      onBlur={() => setEditing(false)}
      autoFocus={editing && !value}
      multiline
      maxLength={500}
      placeholder="Write a note…"
      placeholderTextColor={C.dim}
      accessibilityLabel={`Note for ${exercise}`}
    />
  );
}

const s = StyleSheet.create({
  btn: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingVertical: 4, marginBottom: 8 },
  btnTxt: { color: C.dim, fontSize: 13, fontWeight: '600', marginLeft: 4 },
  input: {
    color: C.text, fontSize: 14, backgroundColor: C.bg, borderRadius: 8, paddingHorizontal: 10,
    paddingVertical: 8, minHeight: 38, marginBottom: 10,
  },
});
