import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C } from '@/lib/theme';

// Phase 4: expo-camera viewfinder, shutter at the bottom, resize, Gemini call, editable review, save.
export default function ScanScreen() {
  return (
    <SafeAreaView style={s.root}>
      <TouchableOpacity
        style={s.close}
        onPress={() => router.back()}
        accessibilityRole="button"
        accessibilityLabel="Close camera"
      >
        <Ionicons name="close" size={28} color={C.text} />
      </TouchableOpacity>
      <View style={s.center}>
        <Ionicons name="camera-outline" size={56} color={C.dim} />
        <Text style={s.txt}>The meal scanner is coming in a later phase.</Text>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  close: { padding: 16, alignSelf: 'flex-start' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  txt: { color: C.dim, fontSize: 16, marginTop: 12, textAlign: 'center' },
});
