import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { C } from '@/lib/theme';

const BODY = '#2f3440';
const MUSCLE = '#4a5160';
const PRIMARY = C.accent;
const SECONDARY = '#a8603f';
const MIRROR = 'translate(200, 0) scale(-1, 1)';

type Shape = { group: string; d: string };

// Muscles for the left half of the figure; the right half is a mirror image.
const ARM: Shape[] = [
  { group: 'Shoulders', d: 'M66 74 Q48 75 44 99 Q53 103 63 99 Q65 86 76 76 Z' },
  { group: 'Forearms', d: 'M39 154 Q32 172 28 208 Q34 213 40 210 Q50 182 53 155 Q46 159 39 154 Z' },
];
const FRONT: Shape[] = [
  ...ARM,
  { group: 'Biceps', d: 'M46 104 Q40 124 40 143 Q48 150 55 143 Q61 122 62 102 Q54 108 46 104 Z' },
  { group: 'Chest', d: 'M98 83 Q82 76 69 87 Q64 108 77 116 Q91 120 98 111 Z' },
  { group: 'Quads', d: 'M69 222 Q62 258 72 302 Q82 308 91 302 Q95 262 97 231 Q84 229 69 222 Z' },
];
const BACK: Shape[] = [
  ...ARM,
  { group: 'Triceps', d: 'M46 104 Q40 124 40 143 Q48 150 55 143 Q61 122 62 102 Q54 108 46 104 Z' },
  { group: 'Back', d: 'M98 68 Q88 76 72 80 Q86 94 98 126 Z' }, // trapezius
  { group: 'Back', d: 'M68 90 Q69 128 81 162 Q90 172 98 173 L98 134 Q86 100 68 90 Z' }, // lats
  { group: 'Glutes', d: 'M98 195 Q78 190 69 209 Q66 232 83 235 Q96 236 98 224 Z' },
  { group: 'Hamstrings', d: 'M69 240 Q64 268 73 302 Q82 308 91 302 Q95 268 97 242 Q84 247 69 240 Z' },
  { group: 'Calves', d: 'M72 314 Q65 336 74 362 Q82 370 89 362 Q95 336 91 314 Q81 309 72 314 Z' },
];

const ABS_ROWS = [122, 141, 160, 179];

function Silhouette() {
  const half = (
    <>
      <Path d="M64 72 Q45 75 42 98 L36 148 Q30 170 24 212 Q31 218 41 214 L55 152 L66 104 Z" />
      <Ellipse cx="31" cy="225" rx="8" ry="13" />
      <Path d="M67 212 Q58 250 70 308 Q62 338 75 394 L89 394 Q96 342 92 308 Q98 262 100 226 Z" />
      <Ellipse cx="80" cy="402" rx="13" ry="7" />
    </>
  );
  return (
    <G fill={BODY}>
      <Circle cx="100" cy="34" r="22" />
      <Rect x="90" y="52" width="20" height="18" />
      <Path d="M62 72 Q100 60 138 72 L132 140 Q128 170 132 200 L134 218 Q100 238 66 218 L68 200 Q72 170 68 140 Z" />
      {half}
      <G transform={MIRROR}>{half}</G>
    </G>
  );
}

function Figure({ view, colour }: { view: 'front' | 'back'; colour: (group: string) => string }) {
  const half = (
    <>
      {(view === 'front' ? FRONT : BACK).map((s) => (
        <Path key={s.group + s.d} d={s.d} fill={colour(s.group)} />
      ))}
      {view === 'front' &&
        ABS_ROWS.map((y) => <Rect key={y} x="85" y={y} width="13" height="16" rx="4" fill={colour('Abs')} />)}
    </>
  );
  return (
    <View style={s.figure}>
      <Svg width={132} height={272} viewBox="0 0 200 412">
        <Silhouette />
        {half}
        <G transform={MIRROR}>{half}</G>
      </Svg>
      <Text style={s.caption}>{view === 'front' ? 'Front' : 'Back'}</Text>
    </View>
  );
}

// Front and back view with the worked muscles filled in.
export function BodyDiagram({ primary, secondary }: { primary: string; secondary: string[] }) {
  const colour = (group: string) => {
    if (primary === 'Full Body' || primary === group) return PRIMARY;
    return secondary.includes(group) ? SECONDARY : MUSCLE;
  };
  const description = `Body diagram highlighting ${primary}${secondary.length ? `, also ${secondary.join(', ')}` : ''}`;

  return (
    <View accessible accessibilityLabel={description}>
      <View style={s.row}>
        <Figure view="front" colour={colour} />
        <Figure view="back" colour={colour} />
      </View>
      {primary === 'Cardio' && <Text style={s.cardio}>♥ Cardio: works your heart and lungs</Text>}
      <View style={s.legend}>
        {primary !== 'Cardio' && (
          <>
            <View style={[s.dot, { backgroundColor: PRIMARY }]} />
            <Text style={s.caption}>Main</Text>
          </>
        )}
        {secondary.length > 0 && (
          <>
            <View style={[s.dot, { backgroundColor: SECONDARY, marginLeft: 16 }]} />
            <Text style={s.caption}>Also works</Text>
          </>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-evenly' },
  figure: { alignItems: 'center' },
  caption: { color: C.dim, fontSize: 12, fontWeight: '600' },
  legend: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 10, minHeight: 16 },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 6 },
  cardio: { color: C.accent, fontSize: 14, fontWeight: '700', textAlign: 'center', marginTop: 8 },
});
