import React, { useEffect, useState } from 'react';
import Svg, { Circle, Ellipse, G, Line, Path } from 'react-native-svg';
import { C } from '@/lib/theme';

type V = number[]; // x (side), y (up), z (forward)
type Pose = { sh: V; el: V; ha: V; hi: V; kn: V; ft: V };
const P = (o: Partial<Pose> = {}): Pose => ({
  sh: [18, 140, 0], el: [24, 110, 0], ha: [26, 80, 2], hi: [10, 80, 0], kn: [11, 42, 2], ft: [12, 4, 0], ...o,
});
const lie = (o: Partial<Pose>) =>
  P({ sh: [18, 50, -30], hi: [10, 50, 30], kn: [16, 58, 60], ft: [18, 5, 66], el: [26, 30, -10], ha: [28, 40, 10], ...o });
const prone = (up: number, elbow: V) =>
  P({ sh: [18, up, 40], hi: [10, up - 6, -10], kn: [10, 22, -45], ft: [10, 5, -80], el: elbow, ha: [20, 4, 46] });
const bent = (el: V, ha: V) => P({ sh: [18, 112, 38], hi: [10, 78, -12], kn: [13, 42, 8], el, ha });
const seat = (ft: V) => P({ sh: [18, 118, -20], hi: [10, 60, -15], kn: [12, 60, 25], el: [24, 90, -18], ha: [20, 62, -5], ft });

// Each movement is two poses; the figure swings between them. First match wins.
const MOVES: [RegExp, Pose, Pose][] = [
  [/bench|fly/i, lie({ el: [38, 40, -28], ha: [34, 66, -30] }), lie({ el: [22, 76, -30], ha: [16, 102, -30] })],
  [/overhead press|shoulder press/i, P({ el: [32, 118, 8], ha: [26, 144, 8] }), P({ el: [22, 168, 2], ha: [14, 196, 0] })],
  [/pushdown|extension \(cable|skull/i, P({ el: [22, 112, 2], ha: [18, 134, 18] }), P({ el: [22, 112, 2], ha: [22, 82, 14] })],
  [/leg (extension|curl)/i, seat([12, 22, 25]), seat([12, 58, 64])],
  [/curl/i, P(), P({ el: [23, 110, 2], ha: [22, 136, 20] })],
  [/lateral|rear delt/i, P(), P({ el: [50, 136, 2], ha: [78, 138, 6] })],
  [/pulldown|pull-up|chin/i, P({ el: [28, 168, 0], ha: [34, 196, 0] }), P({ el: [36, 116, -6], ha: [32, 144, 4] })],
  [/row|face pull/i, bent([20, 84, 42], [20, 58, 44]), bent([30, 110, 10], [22, 88, 24])],
  [/deadlift/i, P(), P({ sh: [18, 98, 46], hi: [10, 72, -20], kn: [14, 40, 10], el: [20, 70, 46], ha: [20, 42, 42] })],
  [/squat|lunge|leg press/i, P({ el: [34, 118, -8], ha: [30, 142, -4], kn: [18, 42, 2], ft: [22, 4, 0] }),
    P({ sh: [18, 102, 8], hi: [12, 44, -24], kn: [32, 46, 18], ft: [22, 4, 0], el: [34, 80, 0], ha: [30, 104, 4] })],
  [/hip thrust/i, lie({ hi: [10, 24, 26] }), lie({ hi: [10, 56, 30] })],
  [/push-up|dip/i, prone(66, [22, 36, 42]), prone(34, [36, 26, 26])],
  [/plank/i, prone(44, [22, 6, 40]), prone(47, [22, 6, 40])],
  [/leg raise/i, P({ el: [24, 170, 0], ha: [24, 198, 0] }), P({ el: [24, 170, 0], ha: [24, 198, 0], kn: [12, 92, 34], ft: [12, 58, 40] })],
  [/crunch/i, lie({}), lie({ sh: [18, 76, -8], el: [28, 62, 8], ha: [14, 84, 6] })],
  [/calf/i, P(), P({ sh: [18, 150, 0], el: [24, 120, 0], ha: [26, 90, 2], hi: [10, 90, 0], kn: [11, 52, 2], ft: [12, 14, 0] })],
];

const mix = (a: V, b: V, t: number) => a.map((n, i) => n + (b[i] - n) * t);

export function Mannequin({ name, primary, secondary }: { name: string; primary?: string; secondary: string[] }) {
  const [t, setT] = useState(0);
  useEffect(() => {
    let frame = 0;
    const tick = (ms: number) => {
      setT((1 - Math.cos((ms / 2600) * 2 * Math.PI)) / 2);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const move = MOVES.find(([r]) => r.test(name));
  const a = move?.[1] ?? P();
  const b = move?.[2] ?? P();
  const yaw = (/bench|fly|row|deadlift|push-up|plank|thrust|crunch|leg |dip|face/i.test(name) ? 65 : 30) * (Math.PI / 180);
  // turn the 3D point around the vertical axis, then flatten: [screen x, screen y, depth]
  const to2d = ([x, y, z]: V): V => [110 + x * Math.cos(yaw) + z * Math.sin(yaw), 214 - y, z * Math.cos(yaw) - x * Math.sin(yaw)];
  const side = (s: number) => {
    const at = (k: keyof Pose) => {
      const v = mix(a[k], b[k], t);
      return to2d([v[0] * s, v[1], v[2]]);
    };
    return { sh: at('sh'), el: at('el'), ha: at('ha'), hi: at('hi'), kn: at('kn'), ft: at('ft') };
  };
  const L = side(-1);
  const R = side(1);
  const color = (groups: string[], base: string) =>
    primary === 'Full Body' || groups.includes(primary ?? '') ? '#d9481f'
      : groups.some((g) => secondary.includes(g)) ? '#e8906c' : base;

  const parts: { z: number; el: React.ReactElement }[] = [];
  const stroke = (key: string, p: V, q: V, w: number, c: string, opacity = 1) =>
    <Line key={key} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} strokeWidth={w} strokeLinecap="round" stroke={c} strokeOpacity={opacity} />;
  // outline, limb, a bulging muscle belly, then two pale fibre lines for a sculpted look
  const limb = (key: string, p: V, q: V, w: number, groups: string[], base: string) => {
    const from = mix(p, q, 0.18);
    const to = mix(p, q, 0.68);
    const nudge = (v: V, d: number) => [v[0] + d, v[1], v[2]];
    parts.push({
      z: (p[2] + q[2]) / 2,
      el: (
        <G key={key}>
          {stroke('o', p, q, w + 1.5, '#8f929a')}
          {stroke('b', p, q, w, base)}
          {stroke('m', from, to, w * 1.2, color(groups, base))}
          {stroke('f1', nudge(from, -w * 0.18), nudge(to, -w * 0.18), 1.2, '#fff', 0.55)}
          {stroke('f2', nudge(from, w * 0.2), nudge(to, w * 0.2), 0.8, '#fff', 0.35)}
        </G>
      ),
    });
  };
  [L, R].forEach((s, i) => {
    const base = s.sh[2] > (i ? L : R).sh[2] ? '#d3d5da' : '#b9bcc4'; // near side lighter
    limb(`ua${i}`, s.sh, s.el, 11, ['Biceps', 'Triceps'], base);
    limb(`fa${i}`, s.el, s.ha, 8, ['Forearms'], base);
    limb(`th${i}`, s.hi, s.kn, 15, ['Quads', 'Hamstrings'], base);
    limb(`sn${i}`, s.kn, s.ft, 10, ['Calves'], base);
    limb(`de${i}`, s.sh, s.sh, 16, ['Shoulders'], base);
    limb(`gl${i}`, s.hi, s.hi, 17, ['Glutes'], base);
  });
  const mid = (p: V, q: V) => mix(p, q, 0.5);
  const top = mid(L.sh, R.sh);
  const low = mid(L.hi, R.hi);
  const waist = mid(top, low);
  const wl = mid(L.sh, L.hi);
  const wr = mid(R.sh, R.hi);
  const quad = (key: string, pts: V[], groups: string[]) =>
    parts.push({
      z: waist[2],
      el: <Path key={key} d={`M${pts.map((p) => `${p[0]} ${p[1]}`).join('L')}Z`} fill={color(groups, '#cdd0d6')} stroke={color(groups, '#cdd0d6')} strokeWidth={9} strokeLinejoin="round" />,
    });
  quad('belly', [wl, wr, R.hi, L.hi], ['Abs']);
  quad('upper', [L.sh, R.sh, wr, wl], ['Chest', 'Back']);
  const head = mix(low, top, 1.34);
  parts.push({ z: head[2], el: <Circle key="head" cx={head[0]} cy={head[1]} r={12} fill="#d3d5da" stroke="#8f929a" /> });
  parts.sort((x, y) => x.z - y.z);

  const bar = /barbell|ez bar|smith/i.test(name);
  const ext = (p: V, q: V) => mix(p, q, 1.5);
  return (
    <Svg width="100%" height={260} viewBox="0 0 220 230" accessibilityLabel={`Animation of ${name}`}>
      <Ellipse cx={110} cy={216} rx={80} ry={8} fill="#dcdce0" />
      {parts.map((p) => p.el)}
      {bar && (
        <G>
          {stroke('bar', ext(R.ha, L.ha), ext(L.ha, R.ha), 4, '#8d9097')}
          {[ext(R.ha, L.ha), ext(L.ha, R.ha)].map((p, i) => (
            <G key={i}>
              <Ellipse cx={p[0]} cy={p[1]} rx={8} ry={23} fill="#17181b" stroke="#55575e" />
              <Ellipse cx={p[0]} cy={p[1]} rx={3} ry={8} fill="#55575e" />
            </G>
          ))}
        </G>
      )}
      {/dumbbell/i.test(name) && [L, R].map((s, i) => <Circle key={i} cx={s.ha[0]} cy={s.ha[1]} r={7} fill="#e8e9ec" />)}
    </Svg>
  );
}
