import { Ionicons } from '@expo/vector-icons';
import React, { useRef, useState } from 'react';
import {
  Animated, Modal, PanResponder, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View, ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C } from '@/lib/theme';

export type ReorderItem = { id: string; name: string };

const ROW = 60; // fixed row height keeps the drop position easy to calculate
const native = Platform.OS !== 'web';
const webHandle = Platform.OS === 'web'
  ? ({ touchAction: 'none', userSelect: 'none', cursor: 'grab' } as unknown as ViewStyle)
  : null;

type RowProps = {
  item: ReorderItem;
  active: boolean;
  shift: number;
  dragY: Animated.Value;
  onStart: () => void;
  onMove: (dy: number) => void;
  onEnd: (dy: number) => void;
};

function Row(props: RowProps) {
  // The responder is created once, so read the latest callbacks through a ref.
  const latest = useRef(props);
  latest.current = props;
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => latest.current.onStart(),
      onPanResponderMove: (_, g) => latest.current.onMove(g.dy),
      onPanResponderRelease: (_, g) => latest.current.onEnd(g.dy),
      onPanResponderTerminate: (_, g) => latest.current.onEnd(g.dy),
    }),
  ).current;

  const { item, active, shift, dragY } = props;
  return (
    <Animated.View
      style={[s.rowWrap, { zIndex: active ? 2 : 0, transform: [{ translateY: active ? dragY : shift }] }]}
    >
      <View style={[s.row, active && s.rowActive]}>
        <Text style={s.name} numberOfLines={1}>{item.name}</Text>
        <View {...pan.panHandlers} style={[s.handle, webHandle]} accessibilityLabel={`Drag ${item.name}`}>
          <Ionicons name="reorder-three" size={30} color={C.dim} />
        </View>
      </View>
    </Animated.View>
  );
}

type Props = {
  items: ReorderItem[];
  onReorder: (from: number, to: number) => void;
  onClose: () => void;
};

export function ReorderModal({ items, onReorder, onClose }: Props) {
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  const dragY = useRef(new Animated.Value(0)).current;

  const target = (from: number, dy: number) =>
    Math.max(0, Math.min(items.length - 1, from + Math.round(dy / ROW)));

  const shiftFor = (i: number) => {
    if (!drag) return 0;
    if (i > drag.from && i <= drag.to) return -ROW;
    if (i < drag.from && i >= drag.to) return ROW;
    return 0;
  };

  return (
    <Modal visible animationType={native ? 'slide' : 'fade'} onRequestClose={onClose}>
      <SafeAreaView style={s.root}>
        <View style={s.top}>
          <Text style={s.title}>Reorder exercises</Text>
          <TouchableOpacity onPress={onClose} accessibilityRole="button">
            <Text style={s.done}>Done</Text>
          </TouchableOpacity>
        </View>
        <Text style={s.hint}>Drag the ☰ handle to move an exercise.</Text>
        <ScrollView scrollEnabled={!drag} contentContainerStyle={{ padding: 16 }}>
          {items.map((item, i) => (
            <Row
              key={item.id}
              item={item}
              active={drag?.from === i}
              shift={shiftFor(i)}
              dragY={dragY}
              onStart={() => {
                dragY.setValue(0);
                setDrag({ from: i, to: i });
              }}
              onMove={(dy) => {
                dragY.setValue(dy);
                const to = target(i, dy);
                setDrag((d) => (d && d.to !== to ? { ...d, to } : d));
              }}
              onEnd={(dy) => {
                const to = target(i, dy);
                if (to !== i) onReorder(i, to);
                setDrag(null);
                dragY.setValue(0);
              }}
            />
          ))}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

export function moveItem<T>(list: T[], from: number, to: number) {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  title: { color: C.text, fontSize: 20, fontWeight: '800' },
  done: { color: C.accent, fontSize: 16, fontWeight: '800' },
  hint: { color: C.dim, fontSize: 14, paddingHorizontal: 16 },
  rowWrap: { height: ROW, paddingBottom: 8 },
  row: {
    flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 10,
    paddingLeft: 14, borderWidth: 1, borderColor: C.border,
  },
  rowActive: { borderColor: C.accent, backgroundColor: '#242833' },
  name: { flex: 1, color: C.text, fontSize: 16, fontWeight: '700' },
  handle: { alignSelf: 'stretch', justifyContent: 'center', paddingHorizontal: 14 },
});
