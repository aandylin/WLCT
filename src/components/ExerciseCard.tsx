import React from 'react';
import { Platform, Pressable, StyleProp, ViewStyle } from 'react-native';
import { PlateContext } from './PlateCalculator';

export const HOLD_MS = 400;
// Stop a long press from selecting text or opening the browser menu on web.
const webHold = Platform.OS === 'web' ? ({ userSelect: 'none', cursor: 'default' } as unknown as ViewStyle) : null;

type Props = { name: string; onHold?: () => void; style: StyleProp<ViewStyle>; children: React.ReactNode };

// The box around one exercise. Press and hold it to reorder exercises.
export function ExerciseCard({ name, onHold, style, children }: Props) {
  return (
    <Pressable style={[style, webHold]} onLongPress={onHold} delayLongPress={HOLD_MS} accessible={false} focusable={false}>
      <PlateContext.Provider value={name}>{children}</PlateContext.Provider>
    </Pressable>
  );
}
