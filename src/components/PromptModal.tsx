import React, { useEffect, useState } from 'react';
import {
  KeyboardTypeOptions, Modal, Pressable, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { st } from '@/lib/styles';
import { C } from '@/lib/theme';

type Props = {
  visible: boolean;
  title: string;
  initial?: string;
  placeholder?: string;
  confirmLabel?: string;
  keyboardType?: KeyboardTypeOptions;
  onCancel: () => void;
  onSubmit: (value: string) => void;
};

// Cross-platform text prompt (Alert.prompt is iOS-only).
export function PromptModal({ visible, title, initial = '', placeholder, confirmLabel = 'Save', keyboardType, onCancel, onSubmit }: Props) {
  const [text, setText] = useState(initial);
  useEffect(() => {
    if (visible) setText(initial);
  }, [visible, initial]);

  const submit = () => {
    const v = text.trim();
    if (v) onSubmit(v);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={s.backdrop} onPress={onCancel}>
        <Pressable style={s.box} onPress={() => {}}>
          <Text style={s.title}>{title}</Text>
          <TextInput
            style={st.input}
            value={text}
            onChangeText={setText}
            placeholder={placeholder}
            placeholderTextColor={C.dim}
            autoFocus
            keyboardType={keyboardType}
            maxLength={60}
            returnKeyType="done"
            onSubmitEditing={submit}
          />
          <View style={s.btnRow}>
            <TouchableOpacity style={s.btn} onPress={onCancel}>
              <Text style={{ color: C.dim, fontWeight: '700' }}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.btn, { opacity: text.trim() ? 1 : 0.4 }]} disabled={!text.trim()} onPress={submit}>
              <Text style={{ color: C.accent, fontWeight: '800' }}>{confirmLabel}</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 24 },
  box: { backgroundColor: C.card, borderRadius: 14, padding: 18, borderWidth: 1, borderColor: C.border },
  title: { color: C.text, fontSize: 18, fontWeight: '800', marginBottom: 12 },
  btnRow: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 16 },
  btn: { paddingHorizontal: 16, paddingVertical: 8 },
});
