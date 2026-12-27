import React, { useRef } from 'react';
import { Animated, PanResponder, Platform, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';

const WIDTH = 76;
const native = Platform.OS !== 'web';
// On web, leave vertical scrolling to the browser and keep horizontal drags for the swipe.
const webSwipe = Platform.OS === 'web'
  ? ({ touchAction: 'pan-y', userSelect: 'none' } as unknown as ViewStyle)
  : null;

// With a mouse the row moves along with the pointer, so the browser counts a swipe as a click
// on whatever was under it (a number box, the checkmark...). Swallow that one click.
function ignoreNextClick() {
  if (Platform.OS !== 'web') return;
  const swallow = (e: Event) => {
    e.stopPropagation();
    e.preventDefault();
  };
  window.addEventListener('click', swallow, true);
  const stop = () => {
    window.removeEventListener('pointerup', stop, true);
    setTimeout(() => window.removeEventListener('click', swallow, true), 50);
  };
  window.addEventListener('pointerup', stop, true);
}

type Props = { onDelete: () => void; label: string; children: React.ReactNode };

// Drag a row left to reveal a red Delete button. Drag right to hide it again.
export function SwipeToDelete({ onDelete, label, children }: Props) {
  const x = useRef(new Animated.Value(0)).current;
  const open = useRef(false);

  const pan = useRef(
    (() => {
      const settle = (show: boolean) => {
        open.current = show;
        Animated.spring(x, { toValue: show ? -WIDTH : 0, bounciness: 0, useNativeDriver: native }).start();
      };
      const offset = (dx: number) => (open.current ? -WIDTH : 0) + dx;
      return PanResponder.create({
        // Capture only clearly horizontal drags, so taps and typing still reach the inputs.
        onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.2,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: ignoreNextClick,
        onPanResponderMove: (_, g) => x.setValue(Math.max(-WIDTH, Math.min(0, offset(g.dx)))),
        // a quick flick counts, even if it's short
        onPanResponderRelease: (_, g) => settle(g.vx < -0.3 || (g.vx <= 0.3 && offset(g.dx) < -WIDTH / 2)),
        onPanResponderTerminate: () => settle(open.current),
      });
    })(),
  ).current;

  const opacity = x.interpolate({ inputRange: [-16, 0], outputRange: [1, 0], extrapolate: 'clamp' });

  return (
    <View style={s.wrap}>
      <Animated.View style={[s.under, { opacity }]}>
        <TouchableOpacity style={s.btn} onPress={onDelete} accessibilityRole="button" accessibilityLabel={label}>
          <Text style={s.txt}>Delete</Text>
        </TouchableOpacity>
      </Animated.View>
      <Animated.View {...pan.panHandlers} style={[webSwipe, { transform: [{ translateX: x }] }]}>
        {children}
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { overflow: 'hidden', marginBottom: 4 },
  under: { position: 'absolute', top: 0, bottom: 0, right: 0, width: WIDTH - 6 },
  btn: { flex: 1, backgroundColor: '#e5484d', borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  txt: { color: '#fff', fontWeight: '800', fontSize: 13 },
});
