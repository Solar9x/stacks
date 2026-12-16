// Die Bilder zu den Themes: eine ruhige Landschaft pro Theme, nur aus Verläufen und Linien gezeichnet.
// Sie liegt hinter der Level-Karte (groß) und im Shop als Vorschau (klein). Die Farben der App stehen in lib/themes.ts.
// Regeln für neue Szenen: Das Licht sitzt rechts. In der Level-Karte liegt das Bild nur im oberen Teil und läuft nach unten in eine
// ruhige, dunkle Fläche aus (BASE), dort steht der Text. Alle Maße hängen an w und h.
import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

type Pt = [number, number];
type Draw = (w: number, h: number, u: string) => ReactNode; // u = Vorsilbe für die Namen der Verläufe, damit sich zwei Szenen nicht stören

const r1 = (n: number) => Math.round(n * 10) / 10;
const url = (id: string) => `url(#${id})`;
// Zufall, der immer gleich ausfällt (Sterne und Funken springen beim Neuzeichnen nicht)
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

// Punkte als weiche Linie
const smooth = (p: Pt[]) => {
  let d = `M${r1(p[0][0])} ${r1(p[0][1])}`;
  for (let i = 1; i < p.length - 1; i++) d += ` Q${r1(p[i][0])} ${r1(p[i][1])} ${r1((p[i][0] + p[i + 1][0]) / 2)} ${r1((p[i][1] + p[i + 1][1]) / 2)}`;
  const l = p[p.length - 1];
  return d + ` L${r1(l[0])} ${r1(l[1])}`;
};
const line = (w: number, f: (t: number) => number, n = 26, from = 0): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const t = from + ((1 - from) * i) / n; return [t * w, f(t)] as Pt; });
const area = (p: Pt[], h: number) => smooth(p) + ` L${r1(p[p.length - 1][0])} ${h} L${r1(p[0][0])} ${h} Z`;

// Verlauf aus Farb-Stopps: [Stelle, Farbe, Deckkraft]
type S = [number, string, number?];
const stops = (s: S[]) => s.map(([o, c, a], i) => <Stop key={i} offset={o} stopColor={c} stopOpacity={a ?? 1} />);
const Lin = (id: string, s: S[], x2 = 0, y2 = 1, x1 = 0, y1 = 0) => <LinearGradient key={id} id={id} x1={x1} y1={y1} x2={x2} y2={y2}>{stops(s)}</LinearGradient>;
const Rad = (id: string, s: S[]) => <RadialGradient key={id} id={id} cx="0.5" cy="0.5" r="0.5">{stops(s)}</RadialGradient>;

const SCENES: Record<string, Draw> = {
  // Hügel, die wie ein steigender Kurs aussehen, mit Lime-Licht auf dem Kamm
  wald: (w, h, u) => {
    const hill = (k: number) => line(w, (t) => h * (0.98 - k * 0.13 - Math.pow(t, 1.35) * (0.22 + k * 0.1)) + Math.sin(t * 9 + k * 1.9) * h * 0.035 + Math.sin(t * 21 + k) * h * 0.012);
    return (
      <>
        <Defs>
          {Lin(u + 'a', [[0, '#041C14'], [0.55, '#0B4432'], [1, '#14734F']], 1, 1)}
          {Rad(u + 'b', [[0, '#D6F25A', 0.5], [0.45, '#7FD05A', 0.2], [1, '#7FD05A', 0]])}
          {Lin(u + 'c', [[0, '#D6F25A', 0], [0.55, '#D6F25A', 0.25], [1, '#F0FFA0', 1]], 1, 0)}
          {[['#1E8A5E', '#0D4D38'], ['#14694A', '#093A2A'], ['#0D4A35', '#05251B'], ['#07301F', '#031610']].map(([a, b], i) => Lin(u + 'h' + i, [[0, a], [1, b]]))}
        </Defs>
        <Rect width={w} height={h} fill={url(u + 'a')} />
        <Ellipse cx={w * 0.86} cy={h * 0.14} rx={h * 1.1} ry={h * 0.95} fill={url(u + 'b')} />
        {[3, 2, 1, 0].map((k, i) => { const p = hill(k); return <Fragment key={k}><Path d={area(p, h)} fill={url(u + 'h' + i)} opacity={i ? 1 : 0.85} /><Path d={smooth(p)} stroke={url(u + 'c')} strokeWidth={i ? 1 : 2} strokeOpacity={[1, 0.5, 0.35, 0.2][i]} fill="none" /></Fragment>; })}
      </>
    );
  },

  // Mondnacht über Bergen
  nacht: (w, h, u) => {
    const ridge = (y: number, a: number, k: number) => line(w, (t) => h * y - (Math.sin(t * 5.3 + k * 2.1) * 0.5 + Math.sin(t * 11.7 + k * 4.7) * 0.28 + Math.sin(t * 23 + k) * 0.1) * h * a, 34);
    const mx = w * 0.64, my = h * 0.26, m = h * 0.115;
    return (
      <>
        <Defs>
          {Lin(u + 'a', [[0, '#050817'], [0.42, '#0E1945'], [0.78, '#2C408F'], [1, '#5B71C9']], 0.25, 1)}
          {Rad(u + 'b', [[0, '#DCE5FF', 0.55], [0.3, '#9DB2FF', 0.26], [1, '#7F97FF', 0]])}
          {Lin(u + 'm', [[0, '#FFFFFF'], [1, '#C3D0FF']], 0.6, 1)}
          {Lin(u + 'r', [[0, '#C7D4FF', 0.05], [0.6, '#C7D4FF', 0.5], [1, '#C7D4FF', 0.2]], 1, 0)}
          {[['#4459AE', '#202C66'], ['#202B66', '#111943'], ['#0E1438', '#070A1F']].map(([a, b], i) => Lin(u + 'h' + i, [[0, a], [1, b]]))}
        </Defs>
        <Rect width={w} height={h} fill={url(u + 'a')} />
        {Array.from({ length: 44 }, (_, i) => <Circle key={i} cx={r1(rnd(i) * w)} cy={r1(rnd(i + 80) * h * 0.6)} r={r1((0.5 + rnd(i + 160) * 0.9) * Math.max(0.75, h / 150))} fill="#FFFFFF" opacity={r1(0.3 + rnd(i + 240) * 0.65)} />)}
        <Circle cx={mx} cy={my} r={h * 0.72} fill={url(u + 'b')} />
        {/* Mondsichel: großer Bogen außen, flacherer Bogen innen */}
        <Path d={`M${r1(mx + m * 0.25)} ${r1(my - m)} A${r1(m)} ${r1(m)} 0 1 0 ${r1(mx + m * 0.97)} ${r1(my + m * 0.42)} A${r1(m * 0.82)} ${r1(m * 0.82)} 0 0 1 ${r1(mx + m * 0.25)} ${r1(my - m)} Z`} fill={url(u + 'm')} />
        {[ridge(0.7, 0.13, 1), ridge(0.82, 0.1, 2.6), ridge(0.95, 0.08, 4.2)].map((p, i) => <Fragment key={i}><Path d={area(p, h)} fill={url(u + 'h' + i)} /><Path d={smooth(p)} stroke={url(u + 'r')} strokeWidth={1} strokeOpacity={[0.9, 0.45, 0.2][i]} fill="none" /></Fragment>)}
      </>
    );
  },

  // Sonnenuntergang über dem Meer
  sunset: (w, h, u) => {
    const hz = h * 0.63, x = w * 0.69, r = h * 0.19, cy = hz - r * 0.22;
    const clouds: number[][] = [[0.5, 0.27, 0.2, 2.2, 0.5], [0.6, 0.2, 0.26, 1.6, 0.35], [0.82, 0.31, 0.2, 2.6, 0.55], [0.57, 0.39, 0.16, 2.2, 0.6], [0.8, 0.43, 0.24, 2, 0.5], [0.93, 0.22, 0.13, 1.6, 0.35], [0.42, 0.47, 0.15, 1.8, 0.4]];
    const glint = [1.75, 1.3, 1.55, 0.95, 1.15, 0.6, 0.75, 0.35];
    return (
      <>
        <Defs>
          {Lin(u + 'a', [[0, '#26104A'], [0.28, '#66227A'], [0.52, '#B7387A'], [0.73, '#F05E62'], [0.88, '#FF9450'], [1, '#FFCB72']])}
          {Rad(u + 'b', [[0, '#FFF3CB', 0.95], [0.2, '#FFDD94', 0.6], [0.5, '#FF9F5C', 0.24], [1, '#FF8350', 0]])}
          {Lin(u + 's', [[0, '#FFFBE8'], [1, '#FFD27A']])}
          {Lin(u + 'w', [[0, '#D9506C'], [0.16, '#93336C'], [0.5, '#481A58'], [1, '#1B0932']])}
          {Lin(u + 'l', [[0, '#FFE7B5', 0], [0.5, '#FFE7B5', 0.5], [0.7, '#FFF6DC', 1], [1, '#FFE7B5', 0.45]], 1, 0)}
          {Lin(u + 'd', [[0, '#1D0A3A', 0.78], [0.5, '#1D0A3A', 0.25], [0.72, '#1D0A3A', 0]], 1, 0)}
          <ClipPath id={u + 'k'}><Rect width={w} height={hz} /></ClipPath>
        </Defs>
        <Rect width={w} height={hz + 1} fill={url(u + 'a')} />
        <G clipPath={url(u + 'k')}>
          <Circle cx={x} cy={cy} r={h * 0.98} fill={url(u + 'b')} />
          <Circle cx={x} cy={cy} r={r} fill={url(u + 's')} />
        </G>
        {clouds.map(([cx, y, len, t, o], i) => <Rect key={i} x={r1((cx - len / 2) * w)} y={r1(y * h)} width={r1(len * w)} height={r1((t * h) / 130)} rx={r1((t * h) / 260)} fill={i % 2 ? '#FFD0A0' : '#FFA487'} opacity={o} />)}
        <Rect y={hz} width={w} height={h - hz} fill={url(u + 'w')} />
        {glint.map((k, i) => <Rect key={i} x={r1(x - r * k + (i % 2 ? 3 : -2))} y={r1(hz + h * (0.022 + i * 0.043))} width={r1(r * k * 2)} height={r1(h * 0.014)} rx={r1(h * 0.007)} fill="#FFE0A0" opacity={r1(0.85 - i * 0.09)} />)}
        <Rect y={hz - 0.6} width={w} height={1.2} fill={url(u + 'l')} />
        <Rect width={w} height={h} fill={url(u + 'd')} />
      </>
    );
  },

  // Leuchtspuren aus Mint
  neon: (w, h, u) => {
    const trail = (i: number) => line(w, (t) => h * (0.62 - t * 0.2) + Math.sin(t * 5.4 + i * 0.2) * h * (0.07 + t * 0.2) * Math.cos(i * 0.21) + (i - 5) * h * 0.035 * (1.2 - t), 30);
    return (
      <>
        <Defs>
          {Lin(u + 'a', [[0, '#010806'], [0.55, '#03201A'], [1, '#064636']], 1, 0.9)}
          {Rad(u + 'b', [[0, '#3DFFC1', 0.42], [0.5, '#12C48C', 0.14], [1, '#12C48C', 0]])}
          {Lin(u + 'c', [[0, '#17F2AC', 0], [0.35, '#17F2AC', 0.35], [0.8, '#6BFFD4', 1], [1, '#E4FFF6', 1]], 1, 0)}
        </Defs>
        <Rect width={w} height={h} fill={url(u + 'a')} />
        <Ellipse cx={w * 0.83} cy={h * 0.42} rx={h * 1.25} ry={h * 0.8} fill={url(u + 'b')} />
        {[2, 7].map((i) => <Path key={'g' + i} d={smooth(trail(i))} stroke={url(u + 'c')} strokeWidth={h * 0.075} strokeOpacity={0.13} strokeLinecap="round" fill="none" />)}
        {Array.from({ length: 11 }, (_, i) => <Path key={i} d={smooth(trail(i))} stroke={url(u + 'c')} strokeWidth={i === 2 || i === 7 ? 2.1 : 0.9} strokeOpacity={i === 2 || i === 7 ? 1 : 0.55} fill="none" />)}
      </>
    );
  },

  // Skyline aus Balken über einem Neon-Raster
  cyber: (w, h, u) => {
    const hz = h * 0.64, vx = w * 0.7;
    const tower = [0.16, 0.24, 0.2, 0.33, 0.27, 0.41, 0.3, 0.37, 0.48, 0.35, 0.43, 0.29, 0.38, 0.25, 0.31];
    const x0 = w * 0.4, step = (w - x0) / tower.length;
    return (
      <>
        <Defs>
          {Lin(u + 'a', [[0, '#0B0120'], [0.45, '#310A5C'], [0.8, '#8C1689'], [1, '#FF5AB6']])}
          {Rad(u + 'b', [[0, '#FF9FE6', 0.85], [0.35, '#FF4FC0', 0.35], [1, '#B026C9', 0]])}
          {Lin(u + 'f', [[0, '#3B0B5E'], [0.35, '#1A0536'], [1, '#0B0220']])}
          {Lin(u + 't', [[0, '#3C1272'], [1, '#180536']])}
          {Lin(u + 'g', [[0, '#39DDFF', 0], [0.4, '#39DDFF', 0.25], [0.72, '#7BEBFF', 0.9], [1, '#39DDFF', 0.5]], 1, 0)}
          {Lin(u + 'd', [[0, '#0B0120', 0.8], [0.55, '#0B0120', 0.1], [0.7, '#0B0120', 0]], 1, 0)}
          <ClipPath id={u + 'k'}><Rect y={hz} width={w} height={h - hz} /></ClipPath>
        </Defs>
        <Rect width={w} height={hz + 1} fill={url(u + 'a')} />
        <Ellipse cx={vx} cy={hz} rx={h * 1.15} ry={h * 0.62} fill={url(u + 'b')} />
        {tower.map((t, i) => {
          const x = x0 + i * step, y = hz - t * h, c = i % 3 ? '#FF8AE0' : '#58E6FF';
          return (
            <Fragment key={i}>
              <Rect x={r1(x)} y={r1(y)} width={r1(step * 0.82)} height={r1(t * h)} fill={url(u + 't')} />
              <Rect x={r1(x)} y={r1(y)} width={r1(step * 0.82)} height={1.4} fill={c} opacity={0.95} />
              {Array.from({ length: Math.max(1, Math.floor(t * 9)) }, (_, k) => rnd(i * 7 + k) > 0.35 ? <Rect key={k} x={r1(x + step * (0.18 + 0.3 * (k % 2)))} y={r1(y + h * 0.04 + k * h * 0.045)} width={r1(step * 0.16)} height={r1(h * 0.016)} fill={c} opacity={0.6} /> : null)}
            </Fragment>
          );
        })}
        <Rect y={hz} width={w} height={h - hz} fill={url(u + 'f')} />
        <G clipPath={url(u + 'k')}>
          {Array.from({ length: 19 }, (_, i) => <Path key={i} d={`M${r1(vx + (i - 9) * step * 0.42)} ${r1(hz)} L${r1(vx + (i - 9) * w * 0.15)} ${h}`} stroke="#58E6FF" strokeWidth={0.8} strokeOpacity={0.38} />)}
          {[0.05, 0.13, 0.25, 0.43, 0.68].map((t) => <Rect key={t} y={r1(hz + (h - hz) * t)} width={w} height={0.8 + t * 0.6} fill={url(u + 'g')} opacity={0.55} />)}
        </G>
        <Rect y={hz - 0.8} width={w} height={1.8} fill={url(u + 'g')} />
        <Rect width={w} height={h} fill={url(u + 'd')} />
      </>
    );
  },

  // Wellen mit Lichtstrahlen
  ocean: (w, h, u) => {
    const sea = (y: number, a: number, k: number) => line(w, (t) => h * y - t * h * 0.06 + (Math.sin(t * 7.4 + k) + Math.sin(t * 3.1 + k * 2.3) * 0.7) * h * a, 30);
    return (
      <>
        <Defs>
          {Lin(u + 'a', [[0, '#02142B'], [0.5, '#06467D'], [1, '#12A5C6']], 1, 0.35)}
          {Rad(u + 'b', [[0, '#D8FFFB', 0.75], [0.3, '#7BEBF0', 0.35], [1, '#35C4E0', 0]])}
          {Lin(u + 'y', [[0, '#E6FFFD', 0.34], [1, '#E6FFFD', 0]])}
          {Lin(u + 'c', [[0, '#B6FFF5', 0], [0.5, '#B6FFF5', 0.35], [1, '#F2FFFD', 1]], 1, 0)}
          {Lin(u + 'd', [[0, '#02142B', 0.6], [0.45, '#02142B', 0.3], [0.75, '#02142B', 0]], 1, 0)}
          {[['#1BA3C4', '#0C6A9C'], ['#0E7DAE', '#084E80'], ['#0A5A8C', '#053660'], ['#063C68', '#021D3A']].map(([a, b], i) => Lin(u + 'h' + i, [[0, a], [1, b]]))}
        </Defs>
        <Rect width={w} height={h} fill={url(u + 'a')} />
        <Circle cx={w * 0.8} cy={-h * 0.06} r={h * 0.95} fill={url(u + 'b')} />
        {[[0.7, 0.4, 0.52], [0.77, 0.6, 0.7], [0.84, 0.78, 0.9], [0.9, 0.98, 1.1]].map(([a, b, c], i) => <Path key={i} d={`M${r1(w * a)} 0 L${r1(w * (a + 0.035))} 0 L${r1(w * c)} ${r1(h * 0.78)} L${r1(w * b)} ${r1(h * 0.78)} Z`} fill={url(u + 'y')} />)}
        {[sea(0.6, 0.035, 0.4), sea(0.71, 0.04, 2.2), sea(0.83, 0.035, 4.1), sea(0.95, 0.03, 5.8)].map((p, i) => <Fragment key={i}><Path d={area(p, h)} fill={url(u + 'h' + i)} opacity={i ? 0.94 : 0.8} /><Path d={smooth(p)} stroke={url(u + 'c')} strokeWidth={i ? 1 : 1.6} strokeOpacity={[0.95, 0.6, 0.4, 0.22][i]} fill="none" /></Fragment>)}
        <Rect width={w} height={h} fill={url(u + 'd')} />
      </>
    );
  },

  // Weiche Kugeln in Violett und Himbeere
  berry: (w, h, u) => {
    const orbs: number[][] = [[0.93, 0.2, 0.36, 0], [0.76, 0.42, 0.29, 1], [0.6, 0.18, 0.13, 2], [0.95, 0.7, 0.21, 1], [0.6, 0.66, 0.1, 0], [0.49, 0.42, 0.055, 1], [0.83, 0.8, 0.075, 2]];
    return (
      <>
        <Defs>
          {Lin(u + 'a', [[0, '#150528'], [0.5, '#431078'], [1, '#97216F']], 1, 0.7)}
          {Rad(u + 'b', [[0, '#FF8DC4', 0.55], [0.5, '#C23AA0', 0.2], [1, '#C23AA0', 0]])}
          {[['#FFC2DF', '#E0488F', '#7A1458'], ['#E3C6FF', '#9A4DF0', '#3E0F86'], ['#FFD9E4', '#F57FB0', '#A32A78']].map((c, i) => (
            <RadialGradient key={i} id={u + 'o' + i} cx="0.36" cy="0.28" r="0.82">{stops([[0, c[0]], [0.42, c[1]], [1, c[2]]])}</RadialGradient>
          ))}
        </Defs>
        <Rect width={w} height={h} fill={url(u + 'a')} />
        <Ellipse cx={w * 0.8} cy={h * 0.45} rx={h * 1.2} ry={h * 0.85} fill={url(u + 'b')} />
        {orbs.map(([x, y, r, c], i) => <Fragment key={i}><Circle cx={r1(w * x)} cy={r1(h * (y + r * 0.22))} r={r1(h * r * 1.02)} fill="#150528" opacity={0.28} /><Circle cx={r1(w * x)} cy={r1(h * y)} r={r1(h * r)} fill={url(u + 'o' + c)} opacity={[0.9, 0.96, 0.75, 0.92, 0.85, 0.6, 0.8][i]} /></Fragment>)}
      </>
    );
  },

  // Geschwungene Bänder wie Zuckerwatte
  candy: (w, h, u) => {
    const band = (i: number) => { const o = i * h * 0.135; return `M${r1(w * 0.3 + o * 0.5)} ${r1(h * 1.16 + o * 0.2)} C${r1(w * 0.5 + o * 0.55)} ${r1(h * 1.02)} ${r1(w * 0.52 + o * 0.75)} ${r1(h * 0.42 + o * 0.1)} ${r1(w * 0.72 + o * 0.8)} ${r1(h * 0.34 + o * 0.62)} S${r1(w * 0.95 + o * 0.5)} ${r1(h * 0.1 + o)} ${r1(w * 1.1)} ${r1(-h * 0.24 + o * 1.25)}`; };
    const cols = ['#8F1D5E', '#C93C82', '#F0669F', '#FF93B9', '#FFBFCF', '#FFDCCB', '#FFF0DF'];
    return (
      <>
        <Defs>
          {Lin(u + 'a', [[0, '#3A0727'], [0.5, '#8A1C58'], [1, '#D04A83']], 1, 0.5)}
          {Rad(u + 'b', [[0, '#FFD0C2', 0.6], [0.5, '#FF8FB0', 0.2], [1, '#FF8FB0', 0]])}
        </Defs>
        <Rect width={w} height={h} fill={url(u + 'a')} />
        <Ellipse cx={w * 0.92} cy={h * 0.75} rx={h * 1.1} ry={h * 0.95} fill={url(u + 'b')} />
        {cols.map((c, i) => <Path key={i} d={band(i)} stroke={c} strokeWidth={h * 0.145} strokeLinecap="round" fill="none" />)}
        {cols.map((c, i) => <Path key={'l' + i} d={band(i)} stroke="#FFFFFF" strokeWidth={0.8} strokeOpacity={0.28} fill="none" />)}
      </>
    );
  },

  // Große Blätter im Gegenlicht
  mint: (w, h, u) => {
    // Blatt: Spitze oben, Stiel unten, gedreht und skaliert
    const leaf = (x: number, y: number, len: number, rot: number, f: number, o: number, k: string) => {
      const b = len * 0.3;
      return (
        <G key={k} transform={`translate(${r1(w * x)} ${r1(h * y)}) rotate(${rot})`} opacity={o}>
          <Path d={`M0 0 C${r1(-b)} ${r1(-len * 0.3)} ${r1(-b * 0.92)} ${r1(-len * 0.72)} 0 ${r1(-len)} C${r1(b * 0.92)} ${r1(-len * 0.72)} ${r1(b)} ${r1(-len * 0.3)} 0 0 Z`} fill={url(u + 'f' + f)} />
          <Path d={`M0 0 C${r1(-b)} ${r1(-len * 0.3)} ${r1(-b * 0.92)} ${r1(-len * 0.72)} 0 ${r1(-len)} L0 0 Z`} fill="#FFFFFF" opacity={0.1} />
          <Path d={`M0 ${r1(len * 0.06)} L0 ${r1(-len * 0.95)}`} stroke="#EFFFF8" strokeWidth={1.2} strokeOpacity={0.7} />
          {[0.22, 0.38, 0.54, 0.7].map((t) => <Path key={t} d={`M0 ${r1(-len * t)} L${r1(-b * 0.62 * (1.12 - t))} ${r1(-len * (t + 0.13))} M0 ${r1(-len * t)} L${r1(b * 0.62 * (1.12 - t))} ${r1(-len * (t + 0.13))}`} stroke="#EFFFF8" strokeWidth={0.8} strokeOpacity={0.38} fill="none" />)}
        </G>
      );
    };
    return (
      <>
        <Defs>
          {Lin(u + 'a', [[0, '#031A15'], [0.5, '#0A4A3C'], [1, '#2A9474']], 1, 0.6)}
          {Rad(u + 'b', [[0, '#E9FFF5', 0.6], [0.45, '#8FF0CB', 0.24], [1, '#8FF0CB', 0]])}
          {[['#C4FBE2', '#3DB48B'], ['#7FE6BD', '#1B7F62'], ['#3FB48C', '#0C5A46']].map(([a, b], i) => Lin(u + 'f' + i, [[0, a], [1, b]], 0.4, 1))}
        </Defs>
        <Rect width={w} height={h} fill={url(u + 'a')} />
        <Ellipse cx={w * 0.78} cy={h * 0.2} rx={h * 1.05} ry={h * 0.9} fill={url(u + 'b')} />
        {leaf(0.98, 1.14, h * 1.06, -52, 2, 0.75, 'a')}
        {leaf(1.03, 0.92, h * 1.12, -82, 1, 0.85, 'b')}
        {leaf(0.9, 1.2, h * 1.05, -18, 1, 0.9, 'c')}
        {leaf(0.97, 1.16, h * 0.98, 8, 0, 0.95, 'd')}
        {leaf(0.7, 1.22, h * 0.72, -34, 2, 0.8, 'e')}
      </>
    );
  },

  // Tag am Himmel, Wolken in mehreren Ebenen
  sky: (w, h, u) => {
    const puff = (x: number, y: number, s: number) => { const p = (dx: number, r: number, dy = 0) => <Circle key={dx} cx={r1(w * x + dx * h * s)} cy={r1(h * y + dy * h * s)} r={r1(r * h * s)} />; return [p(-0.62, 0.2, 0.06), p(-0.36, 0.3, -0.06), p(0, 0.4, -0.18), p(0.36, 0.31, -0.07), p(0.64, 0.21, 0.05)]; };
    const cloud = (x: number, y: number, s: number, fill: string, o: number) => <G key={x + '' + y} fill={fill} opacity={o}>{puff(x, y, s)}<Rect x={r1(w * x - 0.82 * h * s)} y={r1(h * y - 0.05 * h * s)} width={r1(1.66 * h * s)} height={r1(0.31 * h * s)} rx={r1(0.155 * h * s)} /></G>;
    return (
      <>
        <Defs>
          {Lin(u + 'a', [[0, '#0B3384'], [0.5, '#2476DA'], [1, '#8CCBFB']], 0.35, 1)}
          {Rad(u + 'b', [[0, '#FFF8DF', 0.95], [0.25, '#FFE9B4', 0.5], [1, '#BFE3FF', 0]])}
          {Lin(u + 'c', [[0, '#FFFFFF'], [1, '#BFE0FB']])}
          {Lin(u + 'e', [[0, '#9CCBF5'], [1, '#4C92DC']])}
          {Lin(u + 'f', [[0, '#2C6FC4'], [1, '#0F3F8C']])}
          {Lin(u + 'd', [[0, '#08276B', 0.7], [0.6, '#08276B', 0]], 1, 0)}
        </Defs>
        <Rect width={w} height={h} fill={url(u + 'a')} />
        <Circle cx={w * 0.72} cy={h * 0.2} r={h * 0.7} fill={url(u + 'b')} />
        {cloud(0.86, 0.46, 0.46, url(u + 'c'), 0.96)}
        {cloud(0.58, 0.52, 0.27, url(u + 'c'), 0.8)}
        {cloud(0.68, 0.74, 0.46, url(u + 'e'), 0.95)}
        <Rect width={w} height={h} fill={url(u + 'd')} />
        {cloud(0.97, 0.9, 0.56, url(u + 'f'), 1)}
        {cloud(0.42, 1.02, 0.62, url(u + 'f'), 1)}
        {cloud(0.1, 1.06, 0.56, url(u + 'f'), 1)}
        {cloud(0.74, 1.08, 0.5, url(u + 'f'), 1)}
      </>
    );
  },

  // Dunkler Fels, an den Kanten glüht die Lava
  lava: (w, h, u) => {
    const rock = (y: number, a: number, k: number) => line(w, (t) => h * y - t * h * 0.1 + (Math.sin(t * 6.1 + k) * 0.6 + Math.abs(Math.sin(t * 9.7 + k * 1.7)) * 0.75 - 0.4) * h * a, 34);
    return (
      <>
        <Defs>
          {Lin(u + 'a', [[0, '#080202'], [0.5, '#2E0805'], [1, '#8A1D08']], 1, 0.7)}
          {Rad(u + 'b', [[0, '#FFD774', 0.75], [0.28, '#FF7A2B', 0.45], [1, '#E72C0D', 0]])}
          {Lin(u + 'c', [[0, '#FF4415', 0], [0.4, '#FF4415', 0.5], [0.75, '#FF9A3A', 1], [1, '#FFE59A', 1]], 1, 0)}
          {[['#5A1409', '#2A0805'], ['#3A0D07', '#190504'], ['#240806', '#0F0303'], ['#150504', '#070101']].map(([a, b], i) => Lin(u + 'h' + i, [[0, a], [1, b]]))}
        </Defs>
        <Rect width={w} height={h} fill={url(u + 'a')} />
        <Ellipse cx={w * 0.82} cy={h * 0.5} rx={h * 1.15} ry={h * 0.72} fill={url(u + 'b')} />
        {Array.from({ length: 20 }, (_, i) => <Circle key={i} cx={r1(w * (0.45 + rnd(i) * 0.55))} cy={r1(h * (0.06 + rnd(i + 40) * 0.5))} r={r1((0.6 + rnd(i + 90) * 1.3) * Math.max(0.7, h / 150))} fill={i % 3 ? '#FFB155' : '#FFE7A6'} opacity={r1(0.35 + rnd(i + 130) * 0.6)} />)}
        {[rock(0.55, 0.11, 0.8), rock(0.69, 0.09, 2.9), rock(0.83, 0.08, 4.6), rock(0.97, 0.07, 6.2)].map((p, i) => (
          <Fragment key={i}>
            <Path d={area(p, h)} fill={url(u + 'h' + i)} />
            <Path d={smooth(p)} stroke={url(u + 'c')} strokeWidth={h * 0.06} strokeOpacity={[0.28, 0.2, 0.14, 0.08][i]} fill="none" />
            <Path d={smooth(p)} stroke={url(u + 'c')} strokeWidth={[2.2, 1.7, 1.3, 1][i]} strokeOpacity={[1, 0.85, 0.6, 0.35][i]} fill="none" />
          </Fragment>
        ))}
      </>
    );
  },

  // Feine Linien wie auf einem Wertpapier (Guilloche), in Gold
  gold: (w, h, u) => {
    const thread = (i: number) => line(w, (t) => h * 0.47 + Math.sin(t * 8.4 + i * 0.4) * h * (0.06 + t * 0.34) * Math.cos(t * 2.1 + i * 0.12), 44, 0.18);
    return (
      <>
        <Defs>
          {Lin(u + 'a', [[0, '#0A0702'], [0.5, '#2C1F07'], [1, '#6E5015']], 1, 0.7)}
          {Rad(u + 'b', [[0, '#FFE9A8', 0.5], [0.45, '#D9A93C', 0.2], [1, '#D9A93C', 0]])}
          {Lin(u + 'c', [[0, '#A87A1E', 0], [0.3, '#C8962E', 0.5], [0.72, '#FFE9A6', 1], [1, '#D9A93C', 0.9]], 1, 0)}
          {Lin(u + 's', [[0, '#FFF6D6', 0], [0.5, '#FFF6D6', 0.16], [1, '#FFF6D6', 0]], 1, 0)}
        </Defs>
        <Rect width={w} height={h} fill={url(u + 'a')} />
        <Ellipse cx={w * 0.8} cy={h * 0.45} rx={h * 1.15} ry={h * 0.8} fill={url(u + 'b')} />
        {Array.from({ length: 17 }, (_, i) => <Path key={i} d={smooth(thread(i))} stroke={url(u + 'c')} strokeWidth={i % 8 === 0 ? 1.5 : 0.75} strokeOpacity={i % 8 === 0 ? 1 : 0.75} fill="none" />)}
        <Path d={`M${r1(w * 0.62)} 0 L${r1(w * 0.8)} 0 L${r1(w * 0.62)} ${h} L${r1(w * 0.44)} ${h} Z`} fill={url(u + 's')} />
      </>
    );
  },
};

// Wo das Licht der Szene sitzt (Anteile von Breite und Höhe) und seine Farbe. Dort atmet auf der Level-Karte ein leichter Schein.
export const SCENE_LIGHT: Record<string, { x: number; y: number; c: string }> = {
  wald: { x: 0.9, y: 0.22, c: '#E4FF8A' }, nacht: { x: 0.64, y: 0.26, c: '#C9D6FF' }, sunset: { x: 0.69, y: 0.56, c: '#FFE3A0' }, neon: { x: 0.88, y: 0.4, c: '#8BFFE0' },
  cyber: { x: 0.7, y: 0.62, c: '#FF9FE6' }, ocean: { x: 0.8, y: 0.06, c: '#D8FFFB' }, berry: { x: 0.8, y: 0.4, c: '#FFB3DA' }, candy: { x: 0.9, y: 0.6, c: '#FFE0D2' },
  mint: { x: 0.78, y: 0.2, c: '#E9FFF5' }, sky: { x: 0.72, y: 0.2, c: '#FFF3C9' }, lava: { x: 0.82, y: 0.48, c: '#FFC869' }, gold: { x: 0.8, y: 0.45, c: '#FFEBB0' },
};
// Dunkler Grund unter der Szene: Auf der Level-Karte läuft das Bild nach unten in diesen Ton aus, darauf stehen Schrift und Balken
const BASE: Record<string, string> = { wald: '#062419', nacht: '#0A1030', sunset: '#2A0F45', neon: '#02150F', cyber: '#150530', ocean: '#042242', berry: '#210A3D', candy: '#430B2C', mint: '#06251D', sky: '#0A2E72', lava: '#1A0705', gold: '#1A1304' };
const STAGE = 0.67; // so viel der Karte nimmt das Bild ein

let seq = 0;
const uid = (p: string) => p + ++seq; // eigener Name für jeden Verlauf
// Die Szene eines Themes. shade = Fassung der Level-Karte: Das Bild sitzt oben und läuft nach unten in einen dunklen Grund aus. Im Shop bleibt es klar.
export function ThemeScene({ id, w, h, shade }: { id: string; w: number; h: number; shade?: boolean }) {
  const [u] = useState(() => uid('sc'));
  if (w <= 0 || h <= 0) return null;
  const key = SCENES[id] ? id : 'wald', base = BASE[key], sh = shade ? Math.round(h * STAGE) : h, y0 = Math.round(h * 0.41);
  return (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Als Gruppe mit 99 % Deckkraft: Bild und Verlauf werden erst fertig gemischt und dann beschnitten. Sonst blitzt am Rand eine helle Kante durch. */}
      <G opacity={shade ? 0.99 : 1}>
        {SCENES[key](w, sh, u)}
        {shade ? (
          <>
            <Defs>{Lin(u + 'base', [[0, base, 0], [0.3, base, 0.45], [0.62, base, 0.82], [1, base, 1]])}</Defs>
            <Rect y={y0} width={w} height={sh - y0 + 1} fill={url(u + 'base')} />
            <Rect y={sh} width={w} height={h - sh} fill={base} />
          </>
        ) : null}
      </G>
    </Svg>
  );
}

// Verlauf als Hintergrund (Knöpfe, Balken, Markierungen). Eine Farbe kann auch [Farbe, Deckkraft] sein.
// Runde Ecken: entweder schneidet der Eltern-View ab (overflow hidden) oder radius ist gesetzt. from = Stelle, an der der Verlauf anfängt (0 bis 1).
export function Grad({ colors, dir = 'x', radius = 0, from = 0 }: { colors: (string | [string, number])[]; dir?: 'x' | 'y' | 'xy'; radius?: number; from?: number }) {
  const [u] = useState(() => uid('gr'));
  const s = colors.map((c, i) => { const o = i / Math.max(1, colors.length - 1); return (typeof c === 'string' ? [o, c] : [o, c[0], c[1]]) as S; });
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>{Lin(u, s, dir === 'y' ? 0 : 1, dir === 'x' ? 0 : 1, dir === 'y' ? 0 : from, 0)}</Defs>
      <Rect width="100%" height="100%" rx={radius} fill={url(u)} />
    </Svg>
  );
}

// Weicher Lichtschein, der nach außen ausläuft
export function Halo({ size, color, a = 1 }: { size: number; color: string; a?: number }) {
  const [u] = useState(() => uid('ha'));
  return (
    <Svg width={size} height={size} pointerEvents="none">
      <Defs>{Rad(u, [[0, color, a], [0.25, color, a * 0.55], [0.5, color, a * 0.22], [0.75, color, a * 0.06], [1, color, 0]])}</Defs>
      <Rect width={size} height={size} fill={url(u)} />
    </Svg>
  );
}

// Die Szene als Hintergrund einer Karte: füllt den Eltern-View (der braucht overflow hidden), misst sich selbst aus.
// glow = wo das Licht sitzt (Sonne, Mond, Glut), atmet ein leichter Schein. Bei „Bewegung reduzieren“ bleibt er ruhig.
export function SceneFill({ id, shade, glow }: { id: string; shade?: boolean; glow?: boolean }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const still = useReducedMotion();
  const b = useSharedValue(0.5);
  useEffect(() => {
    if (still || !glow) return;
    b.value = 0;
    b.value = withRepeat(withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [still, glow]);
  const breathe = useAnimatedStyle(() => ({ opacity: 0.25 + b.value * 0.6, transform: [{ scale: 0.92 + b.value * 0.16 }] }));
  const l = SCENE_LIGHT[id] || SCENE_LIGHT.wald, sh = shade ? box.h * STAGE : box.h, size = Math.round(sh);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}
      onLayout={(e) => { const w = Math.ceil(e.nativeEvent.layout.width), h = Math.ceil(e.nativeEvent.layout.height); setBox((o) => (o.w === w && o.h === h ? o : { w, h })); }}>
      <ThemeScene id={id} w={box.w} h={box.h} shade={shade} />
      {glow && box.h ? (
        <Animated.View style={[{ position: 'absolute', left: box.w * l.x - size / 2, top: sh * l.y - size / 2, width: size, height: size }, breathe]}><Halo size={size} color={l.c} a={0.45} /></Animated.View>
      ) : null}
    </View>
  );
}

// Zarter Schimmer in der Theme-Farbe oben auf jeder Seite, scrollt mit. Ohne Farbe (Original) ist nichts zu sehen.
// a = Deckkraft, inset = Abstand bis zum Bildschirmrand. Auf dem Handy reicht er über die ganze Breite, auf breiten Bildschirmen läuft er vorher aus.
export function TopGlow({ color, a, inset = 0 }: { color: string | null; a: number; inset?: number }) {
  const [u] = useState(() => uid('tg'));
  const side = useWindowDimensions().width > 760 ? 0 : -130;
  if (!color) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: -210, left: -inset, right: -inset, height: 560, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', top: 0, bottom: 0, left: side, right: side }}>
        <Svg width="100%" height="100%">
          <Defs>{Rad(u, [[0, color, a], [0.45, color, a * 0.45], [1, color, 0]])}</Defs>
          <Rect width="100%" height="100%" fill={url(u)} />
        </Svg>
      </View>
    </View>
  );
}
