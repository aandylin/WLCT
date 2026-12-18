import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C } from '@/lib/theme';

type Props = { title: string; right?: React.ReactNode; children: React.ReactNode };

// Shared page frame: top safe area, title row, content. The tab bar handles the bottom inset.
export function Screen({ title, right, children }: Props) {
  return (
    <SafeAreaView style={s.root} edges={['top']}>
      <View style={s.header}>
        <Text style={s.title} accessibilityRole="header">{title}</Text>
        {right}
      </View>
      <View style={{ flex: 1 }}>{children}</View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12,
  },
  title: { color: C.text, fontSize: 24, fontWeight: '800' },
});
