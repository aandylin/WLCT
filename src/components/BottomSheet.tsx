import React, { useEffect, useRef } from 'react';
import { Animated, Modal, PanResponder, Platform, Pressable, StyleSheet, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '@/lib/theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  onBack?: () => void; // Android back button goes here first, when the sheet has sub-pages
  children: React.ReactNode;
};

const OFFSCREEN = 500;
const native = Platform.OS !== 'web';
// Stop the browser from scrolling or selecting text while the sheet is dragged.
const webDrag = Platform.OS === 'web'
  ? ({ touchAction: 'none', userSelect: 'none' } as unknown as ViewStyle)
  : null;

// Slides up from the bottom. Close it by dragging down (touch or mouse) or tapping outside.
export function BottomSheet({ visible, onClose, onBack, children }: Props) {
  const y = useRef(new Animated.Value(OFFSCREEN)).current;
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!visible) return;
    y.setValue(OFFSCREEN);
    Animated.timing(y, { toValue: 0, duration: 220, useNativeDriver: native }).start();
  }, [visible, y]);

  const close = () => {
    Animated.timing(y, { toValue: OFFSCREEN, duration: 180, useNativeDriver: native }).start(() => onClose());
  };
  const closeRef = useRef(close);
  closeRef.current = close;

  const pan = useRef(
    (() => {
      const isDownDrag = (dx: number, dy: number) => dy > 6 && dy > Math.abs(dx);
      const snapBack = () => Animated.spring(y, { toValue: 0, useNativeDriver: native }).start();
      return PanResponder.create({
        // Claim only downward drags, so taps on the rows still work.
        onMoveShouldSetPanResponder: (_, g) => isDownDrag(g.dx, g.dy),
        onMoveShouldSetPanResponderCapture: (_, g) => isDownDrag(g.dx, g.dy),
        onPanResponderMove: (_, g) => y.setValue(Math.max(0, g.dy)),
        onPanResponderRelease: (_, g) => {
          if (g.dy > 90 || g.vy > 0.8) closeRef.current();
          else snapBack();
        },
        onPanResponderTerminate: snapBack,
      });
    })(),
  ).current;

  const fade = y.interpolate({ inputRange: [0, OFFSCREEN], outputRange: [1, 0], extrapolate: 'clamp' });

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onBack ?? close}>
      <View style={s.root}>
        <Animated.View style={[s.backdrop, { opacity: fade }]}>
          <Pressable style={{ flex: 1 }} onPress={close} accessibilityLabel="Close" />
        </Animated.View>
        <Animated.View
          {...pan.panHandlers}
          style={[s.sheet, webDrag, { paddingBottom: insets.bottom + 24, transform: [{ translateY: y }] }]}
        >
          <View style={s.handle} />
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: {
    width: '100%', maxWidth: 560, alignSelf: 'center', backgroundColor: C.card, paddingHorizontal: 16,
    paddingTop: 10, borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, borderColor: C.border,
  },
  handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: C.dim, alignSelf: 'center', marginBottom: 14 },
});
