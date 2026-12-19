'use no memo'; // liest prefs.dark: Schein und Schatten passen sich beim Wechsel von Hell und Dunkel sofort an
// Profil-Badges als Sammler-Embleme: Metallfassung, dunkler Glaskern mit zart leuchtendem Innenrand und ein selbst gezeichnetes
// Symbol mit Schrägen, Verläufen und Glanzlichtern. Keine Emojis, keine Schrift-Symbole.
// Die Seltenheit hängt am Preis (badgeTier): Basis bleibt schlicht und sauber, Selten bekommt ein inneres Leuchten,
// Episch einen Perlrand, einen Schein nach außen und einen Glanzpunkt, Legendär eine facettierte Fassung, einen Lichtring und mehr Glanz.
// shine ist ein Zähler: Steigt er (Kauf, Nutzen, Antippen), sinkt das Emblem kurz ein, leuchtet auf, und ein Lichtstreif läuft darüber.
// Diese Datei darf Extras.tsx nicht importieren, denn Extras nutzt sie.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { prefs } from '../lib/feedback';
import { mix } from '../lib/themes';
import { badgeTier, ITEMS } from '../lib/shop';

type Pt = [number, number];
// hi = Glanzlicht, light = helle Fläche, base = Grundfarbe, deep = Schatten, core = Tönung des Glaskerns
type Mat = { hi: string; light: string; base: string; deep: string; core: string };
const MAT: Record<string, Mat> = {
  star: { hi: '#FFF4C2', light: '#FFE07A', base: '#F5C232', deep: '#94650A', core: '#33260A' },
  bolt: { hi: '#FFF8CC', light: '#FFD84D', base: '#FFB61C', deep: '#A15F00', core: '#352306' },
  flame: { hi: '#FFE2B0', light: '#FF9F55', base: '#FF6A2B', deep: '#A12E0C', core: '#3A1309' },
  shield: { hi: '#CCF9E4', light: '#5CE3AE', base: '#1FBF82', deep: '#0A6343', core: '#082C21' },
  leaf: { hi: '#E0FAC8', light: '#92E07C', base: '#4DBB3E', deep: '#1E6618', core: '#10290D' },
  sparkle: { hi: '#FFE2F4', light: '#FF92D2', base: '#EE4FAE', deep: '#86195A', core: '#330D24' },
  bulb: { hi: '#FFFAD8', light: '#FFE98A', base: '#FFD03D', deep: '#9A7000', core: '#332A08' },
  trophy: { hi: '#FFF1BA', light: '#FFD866', base: '#EDB124', deep: '#83520A', core: '#33240A' },
  medal: { hi: '#FFE8C6', light: '#FFBF72', base: '#E08E36', deep: '#784312', core: '#331E0C' },
  crown: { hi: '#FFF7D4', light: '#FFE08A', base: '#FFC23A', deep: '#8C5A00', core: '#382708' },
  planet: { hi: '#E6E0FF', light: '#ADA2FF', base: '#7E6CF7', deep: '#34279A', core: '#1A1442' },
  diamond: { hi: '#F2FEFF', light: '#8DE9FF', base: '#3CC8F0', deep: '#0C6890', core: '#082838' },
};

// Seltenheit nach Preis (badgeTier, RARITY): lib/shop.ts
const itemOf = (id: string) => ITEMS.find((it) => it.k === 'badge' && it.e === id);
// Name, Seltenheit und Farben eines Badges (für Pillen und Beschriftungen). null = kein bekanntes Badge
export function badgeInfo(id: string) {
  const it = itemOf(id);
  if (!it) return null;
  const m = MAT[id] || MAT.star;
  return { n: it.n, tier: badgeTier(id), color: m.base, glow: m.light };
}

// ---------- Geometrie ----------
const f1 = (v: number) => Math.round(v * 10) / 10;
const pts = (p: Pt[]) => p.map(([x, y]) => f1(x) + ',' + f1(y)).join(' ');
const url = (id: string) => `url(#${id})`;
// Glanzpunkt: Stern mit vier nach innen gebogenen Zacken
const spark = (x: number, y: number, r: number) => `M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z`;
// Licht kommt von oben, leicht von links. lit = wie hell eine Fläche ist, die in Richtung (nx, ny) zeigt (0 bis 1)
const LIGHT: Pt = [-0.45, -0.89];
const lit = (nx: number, ny: number) => { const l = Math.hypot(nx, ny) || 1; return 0.5 + 0.5 * ((nx * LIGHT[0] + ny * LIGHT[1]) / l); };
// Farbe einer Fläche nach ihrer Helligkeit b, über die Grundfarbe statt durch Grau
const shade = (m: Mat, b: number) => (b < 0.5 ? mix(m.deep, m.base, b * 2) : mix(m.base, m.hi, (b - 0.5) * 2));
type Facet = { p: Pt[]; b: number };
const facets = (list: Facet[], m: Mat) => list.map((f, i) => <Polygon key={i} points={pts(f.p)} fill={shade(m, f.b)} />);

// Stern als flache Pyramide: Jede Zacke hat zwei Flächen, eine im Licht und eine im Schatten (wie geschliffenes Metall). sx = Breite
function starGeo(cx: number, cy: number, n: number, R: number, r: number, sx = 1) {
  const tip = (k: number): Pt => { const a = -Math.PI / 2 + (k * 2 * Math.PI) / n; return [cx + Math.cos(a) * R * sx, cy + Math.sin(a) * R]; };
  const dip = (k: number): Pt => { const a = -Math.PI / 2 + ((k + 0.5) * 2 * Math.PI) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
  const outline: Pt[] = [], list: Facet[] = [];
  for (let k = 0; k < n; k++) {
    outline.push(tip(k), dip(k));
    for (const [A, B] of [[dip(k - 1 + n), tip(k)], [tip(k), dip(k)]] as [Pt, Pt][]) {
      let nx = B[1] - A[1], ny = A[0] - B[0];
      if (nx * ((A[0] + B[0]) / 2 - cx) + ny * ((A[1] + B[1]) / 2 - cy) < 0) { nx = -nx; ny = -ny; }
      list.push({ p: [[cx, cy], A, B], b: 0.12 + 0.82 * lit(nx, ny) });
    }
  }
  return { outline, facets: list };
}

// Abgeschrägte Kante für eckige Formen: Die Fläche liegt um d nach innen versetzt, ringsum schmale Schrägen im Licht oder im Schatten
function bevel(p: Pt[], d: number) {
  const n = p.length;
  let area = 0;
  for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const s = area > 0 ? 1 : -1;
  const nin = p.map((a, i) => { const b = p[(i + 1) % n], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey) || 1; return [(-ey / l) * s, (ex / l) * s] as Pt; });
  const face = p.map((a, i) => {
    const n0 = nin[(i + n - 1) % n], n1 = nin[i], k = d / Math.max(0.05, 1 + n0[0] * n1[0] + n0[1] * n1[1]);
    return [a[0] + (n0[0] + n1[0]) * k, a[1] + (n0[1] + n1[1]) * k] as Pt;
  });
  const sides: Facet[] = p.map((a, i) => ({ p: [a, p[(i + 1) % n], face[(i + 1) % n], face[i]], b: 0.1 + 0.85 * lit(-nin[i][0], -nin[i][1]) }));
  return { face, sides };
}

// Facetten der legendären Fassung: Jede Facette ist flach und so hell, wie ihre Lage zum Licht es vorgibt. So wirkt der Ring geschliffen.
// Dazu der Perlrand der epischen Fassung.
const FACETS = Array.from({ length: 28 }, (_, k) => {
  const a = (k / 28) * Math.PI * 2, b = ((k + 1) / 28) * Math.PI * 2, mid = (a + b) / 2;
  const P = (w: number, r: number) => f1(50 + Math.cos(w) * r) + ' ' + f1(50 + Math.sin(w) * r);
  return { d: `M${P(a, 43)} L${P(b, 43)} L${P(b, 37.2)} L${P(a, 37.2)} Z`, b: 0.14 + 0.78 * lit(Math.cos(mid), Math.sin(mid)) + (k % 2 ? -0.05 : 0.05) };
});
const BEADS: Pt[] = Array.from({ length: 30 }, (_, k) => { const a = (k / 30) * Math.PI * 2; return [f1(50 + Math.cos(a) * 40.1), f1(50 + Math.sin(a) * 40.1)]; });

// ---------- Symbole (Feld 100 × 100, Mitte bei 50/50, passen in den Glaskern) ----------
// sh = nur die Silhouette in Schwarz zeichnen (für den Schatten unter dem Symbol)
type Draw = (m: Mat, g: (k: string) => string, sh: boolean) => ReactNode;
const STAR = starGeo(50, 51.5, 5, 23, 9.6);
const SPARK_BIG = starGeo(47.5, 52.5, 4, 25, 5.4, 0.8), SPARK_SMALL = starGeo(68.5, 31, 4, 9, 2.2);
const MEDAL_STAR = starGeo(50, 60, 5, 8.4, 3.5), CUP_STAR = starGeo(50, 40.5, 5, 6.2, 2.6);
const BOLT: Pt[] = [[56, 24], [66, 24], [56, 45], [66, 45], [44, 78], [49, 55], [36, 55]];
const BOLT_B = bevel(BOLT, 2);
const CROWN: Pt[] = [[28, 67], [25.5, 38.5], [39, 51], [50, 31], [61, 51], [74.5, 38.5], [72, 67]];
const CROWN_B = bevel(CROWN, 2.2), CROWN_TIPS: Pt[] = [[25.5, 38.5], [50, 31], [74.5, 38.5]];
// Diamant im Brillantschliff: oben die Krone mit Tafel, unten der spitze Unterteil
const DG: Pt[] = [[31, 37], [40.5, 37], [50, 37], [59.5, 37], [69, 37]], DU: Pt[] = [[40.5, 26], [59.5, 26]], DB: Pt = [50, 75];
const DIA_OUT: Pt[] = [DG[0], DU[0], DU[1], DG[4], DB];
const DIA: [Pt[], number][] = [
  [[DG[0], DU[0], DG[1]], 0.8], [[DU[0], DG[2], DG[1]], 0.62], [[DU[0], DU[1], DG[2]], 0.97], [[DU[1], DG[3], DG[2]], 0.5], [[DU[1], DG[4], DG[3]], 0.34],
  [[DG[0], DG[1], DB], 0.5], [[DG[1], DG[2], DB], 0.74], [[DG[2], DG[3], DB], 0.3], [[DG[3], DG[4], DB], 0.14],
];
const SH_OUT = 'M50 23.5 L70 31 V47.5 C70 61 61.5 70.5 50 76.5 C38.5 70.5 30 61 30 47.5 V31 Z';
const SH_L = 'M50 28.2 L34.2 34.1 V47.5 C34.2 58.6 41 66.6 50 71.6 Z', SH_R = 'M50 28.2 L65.8 34.1 V47.5 C65.8 58.6 59 66.6 50 71.6 Z';
const CHECK = 'M41 50.5 L47.5 57 L60 44';
const LF_OUT = 'M32 69 C27 49 40 31.5 70 28.5 C71 53.5 56 70 32 69 Z', LF_UP = 'M32 69 C27 49 40 31.5 70 28.5 Q49 47 32 69 Z', LF_LO = 'M32 69 Q49 47 70 28.5 C71 53.5 56 70 32 69 Z';
const LF_VEINS = 'M42.6 56.1 L40.1 47.4 M51.9 45.9 L49.4 37.2 M61 36.8 L59.8 32.5 M42.6 56.1 L51.4 58 M51.9 45.9 L60.7 47.8 M61 36.8 L66.9 38.1';
const FL_OUT = 'M50 22 C56 31 67 39 67 54 C67 67 59.5 76.5 50 76.5 C40 76.5 33 69 33 58.5 C33 50 37.5 44.5 41.5 40 C41.5 45 43.5 48.5 46.5 50 C46 41 47.5 31 50 22 Z';
const FL_IN = 'M50.5 46 C54.5 52.5 59.5 56.5 59.5 63.5 C59.5 69.5 55.5 73.5 50 73.5 C44.5 73.5 40.5 69.5 40.5 64 C40.5 58.5 46 55 50.5 46 Z';
const BULB = 'M50 23.5 C60.5 23.5 68 31 68 41 C68 48 64.5 52 61 55.5 C59 57.5 58 60 58 62.5 H42 C42 60 41 57.5 39 55.5 C35.5 52 32 48 32 41 C32 31 39.5 23.5 50 23.5 Z';

const ICONS: Record<string, Draw> = {
  star: (m, g, sh) => sh ? <Polygon points={pts(STAR.outline)} fill="#000" /> : (
    <>
      <Polygon points={pts(STAR.outline)} fill={m.base} />
      {facets(STAR.facets, m)}
      <Polygon points={pts(STAR.outline)} fill="none" stroke={m.hi} strokeOpacity={0.6} strokeWidth={0.7} strokeLinejoin="round" />
    </>
  ),
  bolt: (m, g, sh) => sh ? <Polygon points={pts(BOLT)} fill="#000" /> : (
    <>
      <Polygon points={pts(BOLT)} fill={m.base} />
      {facets(BOLT_B.sides, m)}
      <Polygon points={pts(BOLT_B.face)} fill={url(g('v'))} />
      <Polygon points={pts(BOLT)} fill="none" stroke={m.hi} strokeOpacity={0.5} strokeWidth={0.6} strokeLinejoin="round" />
    </>
  ),
  flame: (m, g, sh) => sh ? <Path d={FL_OUT} fill="#000" /> : (
    <>
      <Defs>
        <LinearGradient id={g('fo')} x1="0.25" y1="0" x2="0.75" y2="1"><Stop offset="0" stopColor="#FFC07A" /><Stop offset="0.45" stopColor={m.base} /><Stop offset="1" stopColor={m.deep} /></LinearGradient>
        <LinearGradient id={g('fi')} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FFF7D6" /><Stop offset="1" stopColor="#FFC93D" /></LinearGradient>
      </Defs>
      <Path d={FL_OUT} fill={url(g('fo'))} />
      <Path d={FL_IN} fill={url(g('fi'))} />
      <Path d="M41 42.5 C37.5 47 35.5 52 35.5 58" fill="none" stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={1.6} strokeLinecap="round" />
      <Path d={FL_OUT} fill="none" stroke={m.hi} strokeOpacity={0.5} strokeWidth={0.7} strokeLinejoin="round" />
    </>
  ),
  shield: (m, g, sh) => sh ? <Path d={SH_OUT} fill="#000" /> : (
    <>
      <Path d={SH_OUT} fill={url(g('v'))} />
      <Path d={SH_L} fill={mix(m.base, m.light, 0.2)} />
      <Path d={SH_R} fill={mix(m.base, m.deep, 0.45)} />
      <Path d={SH_OUT} fill="none" stroke={m.hi} strokeOpacity={0.6} strokeWidth={0.7} strokeLinejoin="round" />
      <Path d={CHECK} fill="none" stroke="#000000" strokeOpacity={0.3} strokeWidth={4.6} strokeLinecap="round" strokeLinejoin="round" transform="translate(0 1.5)" />
      <Path d={CHECK} fill="none" stroke={m.hi} strokeWidth={4.3} strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  leaf: (m, g, sh) => {
    const F = (c: string) => (sh ? '#000' : c);
    return (
      <>
        <Path d="M33.5 67.5 L27 74" stroke={F(m.deep)} strokeWidth={3.2} strokeLinecap="round" />
        <Path d={LF_UP} fill={F(url(g('v')))} />
        <Path d={LF_LO} fill={F(mix(m.base, m.deep, 0.3))} />
        {sh ? null : (
          <>
            <Path d={LF_VEINS} fill="none" stroke={m.deep} strokeOpacity={0.45} strokeWidth={1} strokeLinecap="round" />
            <Path d="M32 69 Q49 47 70 28.5" fill="none" stroke={m.hi} strokeOpacity={0.85} strokeWidth={1.3} strokeLinecap="round" />
            <Path d={LF_OUT} fill="none" stroke={m.hi} strokeOpacity={0.45} strokeWidth={0.7} />
          </>
        )}
      </>
    );
  },
  sparkle: (m, g, sh) => (
    <>
      {[SPARK_BIG, SPARK_SMALL].map((s, k) => sh ? <Polygon key={k} points={pts(s.outline)} fill="#000" /> : (
        <G key={k}>
          <Polygon points={pts(s.outline)} fill={m.base} />
          {facets(s.facets, m)}
        </G>
      ))}
      <Circle cx={31} cy={33} r={2} fill={sh ? '#000' : m.light} />
    </>
  ),
  bulb: (m, g, sh) => {
    const F = (c: string) => (sh ? '#000' : c);
    return (
      <>
        {sh ? null : (
          <Defs>
            <RadialGradient id={g('bg')} cx="0.4" cy="0.36" r="0.7"><Stop offset="0" stopColor="#FFFFFF" /><Stop offset="0.35" stopColor={m.hi} /><Stop offset="0.75" stopColor={m.light} /><Stop offset="1" stopColor={m.base} /></RadialGradient>
            <LinearGradient id={g('st')} x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#5F6A78" /><Stop offset="0.3" stopColor="#EEF2F6" /><Stop offset="0.62" stopColor="#AAB4C0" /><Stop offset="1" stopColor="#55606D" /></LinearGradient>
          </Defs>
        )}
        <Path d={BULB} fill={F(url(g('bg')))} />
        <Rect x={41.5} y={63.5} width={17} height={4.2} rx={1.6} fill={F(url(g('st')))} />
        <Rect x={42.5} y={68.6} width={15} height={4.2} rx={1.6} fill={F(url(g('st')))} />
        <Path d="M45.5 73.8 H54.5 C54.5 76.3 52.5 78.3 50 78.3 C47.5 78.3 45.5 76.3 45.5 73.8 Z" fill={F('#3A434E')} />
        {sh ? null : (
          <>
            <Path d="M45.5 62.5 V54 M54.5 62.5 V54" stroke={m.deep} strokeOpacity={0.5} strokeWidth={1} />
            <Path d="M45.5 54 L47.8 46.5 L50 52.5 L52.2 46.5 L54.5 54" fill="none" stroke="#FF8A1F" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
            <Path d="M37.5 40.5 C37.5 34 42 29.5 47.5 28.8" fill="none" stroke="#FFFFFF" strokeOpacity={0.85} strokeWidth={2.2} strokeLinecap="round" />
            <Path d={BULB} fill="none" stroke={m.deep} strokeOpacity={0.4} strokeWidth={0.8} />
          </>
        )}
      </>
    );
  },
  trophy: (m, g, sh) => {
    const F = (c: string) => (sh ? '#000' : c);
    return (
      <>
        <Path d="M35.5 31.5 H30.5 C28.6 31.5 27.5 32.8 27.5 34.8 C27.5 41.2 31.6 46.2 37.8 47.6" fill="none" stroke={F(url(g('v')))} strokeWidth={3.4} strokeLinecap="round" />
        <Path d="M64.5 31.5 H69.5 C71.4 31.5 72.5 32.8 72.5 34.8 C72.5 41.2 68.4 46.2 62.2 47.6" fill="none" stroke={F(url(g('v')))} strokeWidth={3.4} strokeLinecap="round" />
        <Path d="M35 27 H65 V37.5 C65 48.5 58.5 56 50 57 C41.5 56 35 48.5 35 37.5 Z" fill={F(url(g('x')))} />
        <Rect x={32.5} y={24.5} width={35} height={4.5} rx={2} fill={F(url(g('v')))} />
        <Path d="M46.5 56.5 H53.5 L54.5 64 H45.5 Z" fill={F(url(g('x')))} />
        <Rect x={39} y={63.5} width={22} height={4.5} rx={1.6} fill={F(url(g('v')))} />
        <Rect x={35} y={67.5} width={30} height={8.5} rx={2} fill={F(url(g('x')))} />
        {sh ? null : (
          <>
            <Rect x={43} y={70} width={14} height={3.5} rx={1} fill={m.deep} fillOpacity={0.55} />
            <Polygon points={pts(CUP_STAR.outline)} fill={m.deep} fillOpacity={0.55} />
            <Path d="M39.5 31 V38 C39.5 43.5 41.5 47.5 44.5 50.5" fill="none" stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={2} strokeLinecap="round" />
          </>
        )}
      </>
    );
  },
  medal: (m, g, sh) => {
    const F = (c: string) => (sh ? '#000' : c);
    // Zwei Bänder als V, das rechte liegt oben. Jedes mit einem hellen Streifen.
    const straps: [string, string][] = [['33.5,21.5 44.5,21.5 55,46 45,46', '37.8,21.5 40.4,21.5 50.6,45 48,45'], ['66.5,21.5 55.5,21.5 45,46 55,46', '62.2,21.5 59.6,21.5 49.4,45 52,45']];
    return (
      <>
        {sh ? null : (
          <Defs>
            <LinearGradient id={g('rb')} x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#2A55C4" /><Stop offset="0.5" stopColor="#5C94FF" /><Stop offset="1" stopColor="#21459E" /></LinearGradient>
            <LinearGradient id={g('md')} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={m.deep} /><Stop offset="1" stopColor={m.light} /></LinearGradient>
          </Defs>
        )}
        {straps.map(([band, stripe], k) => (
          <G key={k}>
            <Polygon points={band} fill={F(url(g('rb')))} />
            {sh ? null : <Polygon points={stripe} fill="#FFFFFF" fillOpacity={0.6} />}
            {sh || !k ? null : <Polygon points={band} fill="none" stroke="#10265E" strokeOpacity={0.5} strokeWidth={0.6} />}
          </G>
        ))}
        <Rect x={45} y={40.5} width={10} height={5.5} rx={2} fill={F(url(g('v')))} />
        <Circle cx={50} cy={60} r={16.5} fill={F(url(g('s')))} />
        {sh ? null : (
          <>
            <Circle cx={50} cy={60} r={15.8} fill="none" stroke={url(g('e'))} strokeWidth={0.9} />
            <Circle cx={50} cy={60} r={12} fill={url(g('md'))} />
            <Circle cx={50} cy={60} r={12} fill="none" stroke={m.hi} strokeOpacity={0.35} strokeWidth={0.6} />
            <Polygon points={pts(MEDAL_STAR.outline)} fill={m.base} />
            {facets(MEDAL_STAR.facets, m)}
          </>
        )}
      </>
    );
  },
  crown: (m, g, sh) => {
    const F = (c: string) => (sh ? '#000' : c);
    return (
      <>
        {sh ? null : (
          <Defs>
            <RadialGradient id={g('g1')} cx="0.35" cy="0.3" r="0.8"><Stop offset="0" stopColor="#FFD0DA" /><Stop offset="0.45" stopColor="#FF4D6D" /><Stop offset="1" stopColor="#9C0F2E" /></RadialGradient>
            <RadialGradient id={g('g2')} cx="0.35" cy="0.3" r="0.8"><Stop offset="0" stopColor="#D6F1FF" /><Stop offset="0.45" stopColor="#3FA8FF" /><Stop offset="1" stopColor="#1648A8" /></RadialGradient>
            <RadialGradient id={g('g3')} cx="0.35" cy="0.3" r="0.8"><Stop offset="0" stopColor="#D2FFE9" /><Stop offset="0.45" stopColor="#2FD68C" /><Stop offset="1" stopColor="#0B7247" /></RadialGradient>
          </Defs>
        )}
        <Polygon points={pts(CROWN)} fill={F(m.base)} />
        {sh ? null : <>{facets(CROWN_B.sides, m)}<Polygon points={pts(CROWN_B.face)} fill={url(g('v'))} /></>}
        {CROWN_TIPS.map(([cx, cy], k) => <Circle key={k} cx={cx} cy={cy - 1.2} r={3.3} fill={F(url(g('s')))} />)}
        <Rect x={26.5} y={63.5} width={47} height={10.5} rx={2.4} fill={F(url(g('x')))} />
        {sh ? null : (
          <>
            <Rect x={26.5} y={63.5} width={47} height={10.5} rx={2.4} fill="none" stroke={m.hi} strokeOpacity={0.45} strokeWidth={0.6} />
            <Path d="M50 64.9 L54 68.75 L50 72.6 L46 68.75 Z" fill={url(g('g1'))} />
            <Circle cx={37.5} cy={68.75} r={2.5} fill={url(g('g2'))} />
            <Circle cx={62.5} cy={68.75} r={2.5} fill={url(g('g3'))} />
            <Circle cx={48.9} cy={67.4} r={0.8} fill="#FFFFFF" fillOpacity={0.9} />
            <Circle cx={36.8} cy={67.9} r={0.7} fill="#FFFFFF" fillOpacity={0.9} />
            <Circle cx={61.8} cy={67.9} r={0.7} fill="#FFFFFF" fillOpacity={0.9} />
          </>
        )}
      </>
    );
  },
  planet: (m, g, sh) => {
    const F = (c: string) => (sh ? '#000' : c);
    // Der Ring ist eine schräge Ellipse: die obere Hälfte liegt hinter der Kugel, die untere davor
    const ring = (d: string) => (
      <G transform="rotate(-18 50 52)">
        <Path d={d} fill="none" stroke={F(url(g('pr')))} strokeWidth={3.8} strokeLinecap="round" />
        {sh ? null : <Path d={d} fill="none" stroke={m.hi} strokeOpacity={0.6} strokeWidth={0.7} strokeLinecap="round" />}
      </G>
    );
    return (
      <>
        {sh ? null : <Defs><LinearGradient id={g('pr')} x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={m.deep} /><Stop offset="0.3" stopColor={m.hi} /><Stop offset="0.6" stopColor={m.light} /><Stop offset="1" stopColor={m.deep} /></LinearGradient></Defs>}
        {ring('M20 52 A30 8.5 0 0 1 80 52')}
        <Circle cx={50} cy={52} r={17} fill={F(url(g('s')))} />
        {sh ? null : (
          <>
            <Path d="M35 46.5 C42 44.5 58 44.5 65 46.5" fill="none" stroke={m.deep} strokeOpacity={0.35} strokeWidth={2.4} />
            <Path d="M35.5 57.5 C43 60 57 60 64.5 57.5" fill="none" stroke={m.hi} strokeOpacity={0.25} strokeWidth={1.8} />
            <Path d="M38 45 C39 40.5 42.5 37.2 47 36.2" fill="none" stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={1.6} strokeLinecap="round" />
          </>
        )}
        {ring('M80 52 A30 8.5 0 0 1 20 52')}
        <Circle cx={74.5} cy={29.5} r={4} fill={F(url(g('s')))} />
      </>
    );
  },
  diamond: (m, g, sh) => sh ? <Polygon points={pts(DIA_OUT)} fill="#000" /> : (
    <>
      <Polygon points={pts(DIA_OUT)} fill={m.base} />
      {DIA.map(([p, b], k) => <Polygon key={k} points={pts(p)} fill={shade(m, b)} stroke={m.hi} strokeOpacity={0.4} strokeWidth={0.45} strokeLinejoin="round" />)}
      <Polygon points={pts(DIA_OUT)} fill="none" stroke={m.hi} strokeOpacity={0.75} strokeWidth={0.7} strokeLinejoin="round" />
      <Path d={spark(44.5, 30, 3.2)} fill="#FFFFFF" />
    </>
  ),
};

// ---------- Das Emblem ----------
// u = eigener Name für die Verläufe dieses Emblems. Im Browser gelten Namen für die ganze Seite, sonst färben sich Embleme gegenseitig.
function Art({ id, size, u }: { id: string; size: number; u: string }) {
  const m = MAT[id] || MAT.star, draw = ICONS[id] || ICONS.star, t = badgeTier(id), small = size < 34, dark = prefs.dark;
  const g = (k: string) => u + k;
  const halo = dark ? m.light : m.base, ha = (dark ? 0.6 : 0.42) + (t === 3 ? 0.2 : 0);
  return (
    // Klein (Pille, Menü): Ausschnitt ohne Rand für Schein und Lichtring, damit das Emblem groß genug bleibt
    <Svg width={size} height={size} viewBox={small ? '5 5 90 90' : '0 0 100 100'}>
      <Defs>
        {/* Fassung: Metall, oben links im Licht */}
        <LinearGradient id={g('m')} x1="0.15" y1="0" x2="0.85" y2="1">
          <Stop offset="0" stopColor={m.hi} /><Stop offset="0.3" stopColor={m.light} /><Stop offset="0.58" stopColor={m.base} /><Stop offset="0.86" stopColor={m.deep} /><Stop offset="1" stopColor={mix(m.deep, m.base, 0.55)} />
        </LinearGradient>
        {/* Lichtkante oben auf der Fassung */}
        <LinearGradient id={g('e')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.9} /><Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.12} /><Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </LinearGradient>
        {/* Rille zwischen Fassung und Kern: unten fängt sie Licht */}
        <LinearGradient id={g('g')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={m.hi} stopOpacity={0} /><Stop offset="0.55" stopColor={m.hi} stopOpacity={0.08} /><Stop offset="1" stopColor={m.hi} stopOpacity={0.8} />
        </LinearGradient>
        {/* Glaskern: dunkel, in der Farbe des Badges getönt, oben etwas heller */}
        <RadialGradient id={g('c')} cx="0.5" cy="0.28" r="0.8">
          <Stop offset="0" stopColor={m.core} /><Stop offset="0.62" stopColor={mix(m.core, '#07090D', 0.72)} /><Stop offset="1" stopColor="#030406" />
        </RadialGradient>
        <RadialGradient id={g('i')} cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor={m.light} stopOpacity={t === 3 ? 0.5 : 0.38} /><Stop offset="0.55" stopColor={m.light} stopOpacity={0.12} /><Stop offset="1" stopColor={m.light} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id={g('h')} cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor={halo} stopOpacity={ha} /><Stop offset="0.8" stopColor={halo} stopOpacity={ha} /><Stop offset="0.9" stopColor={halo} stopOpacity={ha * 0.35} /><Stop offset="1" stopColor={halo} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id={g('d')} cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0.8" stopColor="#000000" stopOpacity={dark ? 0.55 : 0.28} /><Stop offset="1" stopColor="#000000" stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id={g('o')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={halo} stopOpacity={0.95} /><Stop offset="1" stopColor={halo} stopOpacity={0.15} />
        </LinearGradient>
        {/* Spiegelung auf dem Glas */}
        <LinearGradient id={g('r')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.26} /><Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </LinearGradient>
        {/* Für die Symbole: Metall von oben, Zylinder (Pokal, Band) und Kugel */}
        <LinearGradient id={g('v')} x1="0.3" y1="0" x2="0.7" y2="1">
          <Stop offset="0" stopColor={m.hi} /><Stop offset="0.45" stopColor={m.light} /><Stop offset="1" stopColor={m.base} />
        </LinearGradient>
        <LinearGradient id={g('x')} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={m.deep} /><Stop offset="0.22" stopColor={m.light} /><Stop offset="0.38" stopColor={m.hi} /><Stop offset="0.7" stopColor={m.base} /><Stop offset="1" stopColor={m.deep} />
        </LinearGradient>
        <RadialGradient id={g('s')} cx="0.38" cy="0.32" r="0.78">
          <Stop offset="0" stopColor={m.hi} /><Stop offset="0.45" stopColor={m.light} /><Stop offset="0.85" stopColor={m.base} /><Stop offset="1" stopColor={m.deep} />
        </RadialGradient>
      </Defs>
      {small ? null : <Circle cx={50} cy={53} r={47} fill={url(g('d'))} />}
      {/* Episch und Legendär: feiner Schein um das Emblem */}
      {t >= 2 && !small ? <Circle cx={50} cy={50} r={50} fill={url(g('h'))} /> : null}
      {t === 3 && !small ? (
        <>
          <Circle cx={50} cy={50} r={47.6} fill="none" stroke={url(g('o'))} strokeWidth={0.8} />
          <Circle cx={5.3} cy={33.7} r={1.3} fill={m.hi} />
          <Circle cx={94.7} cy={66.3} r={1.3} fill={m.hi} />
        </>
      ) : null}
      {/* Fassung */}
      <Circle cx={50} cy={50} r={43} fill={url(g('m'))} />
      {t === 3 && !small ? FACETS.map((f, k) => <Path key={k} d={f.d} fill={shade(m, f.b)} stroke={shade(m, f.b)} strokeWidth={0.3} />) : null}
      {t === 2 && !small ? BEADS.map(([cx, cy], k) => <Circle key={k} cx={cx} cy={cy} r={1.25} fill={m.hi} fillOpacity={0.9} />) : null}
      <Circle cx={50} cy={50} r={42.3} fill="none" stroke={url(g('e'))} strokeWidth={1.3} />
      <Circle cx={50} cy={50} r={43} fill="none" stroke={m.deep} strokeOpacity={0.6} strokeWidth={0.6} />
      {/* Rille, Glaskern und leuchtender Innenrand */}
      <Circle cx={50} cy={50} r={37.2} fill={m.deep} />
      <Circle cx={50} cy={50} r={36.7} fill="none" stroke={url(g('g'))} strokeWidth={1} />
      <Circle cx={50} cy={50} r={35.6} fill={url(g('c'))} />
      <Circle cx={50} cy={50} r={34.8} fill="none" stroke={m.light} strokeOpacity={t ? 0.85 : 0.45} strokeWidth={t ? 1.1 : 0.8} />
      {t ? <Circle cx={50} cy={52} r={30} fill={url(g('i'))} /> : null}
      {/* Symbol mit weichem Schatten darunter */}
      <G transform="translate(0 2.4)" opacity={0.5}>{draw(m, g, true)}</G>
      {draw(m, g, false)}
      <Ellipse cx={50} cy={31} rx={25} ry={13.5} fill={url(g('r'))} />
      <Path d="M22.5 40.5 A29 29 0 0 1 40.5 22.5" fill="none" stroke="#FFFFFF" strokeOpacity={0.4} strokeWidth={1.4} strokeLinecap="round" />
      {/* Glanzpunkte: ab Episch einer auf der Fassung, Legendär hat mehr */}
      {t >= 2 ? <Path d={spark(79, 22, small ? 6 : 5.5)} fill="#FFFFFF" /> : null}
      {t === 3 && !small ? <><Path d={spark(22.5, 77.5, 3.6)} fill="#FFFFFF" fillOpacity={0.9} /><Path d={spark(68.5, 68, 2.6)} fill="#FFFFFF" fillOpacity={0.85} /></> : null}
    </Svg>
  );
}

let seq = 0;
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1), EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);

// Ein Profil-Badge als Emblem. id = Badge (star, crown, …), shine = Zähler für den Lichtschimmer
export function BadgeEmblem({ id, size = 60, shine = 0 }: { id: string; size?: number; shine?: number }) {
  const [u] = useState(() => 'bd' + ++seq + '-');
  const [armed, setArmed] = useState(false); // Licht-Ebenen erst nach dem ersten Schimmer zeichnen, das spart Arbeit in langen Listen
  const calm = useReducedMotion();
  const sink = useSharedValue(1), glow = useSharedValue(0), sweep = useSharedValue(0);
  const seen = useRef(shine);
  useEffect(() => {
    if (shine === seen.current) return; // nur nach einer Aktion, nicht beim ersten Zeichnen
    seen.current = shine;
    setArmed(true);
    glow.value = withSequence(withTiming(1, { duration: 140, easing: EASE_OUT }), withTiming(0, { duration: 720, easing: EASE_OUT }));
    if (calm) return; // „Bewegung reduzieren“: nur das Aufleuchten, kein Einsinken und kein Streif
    sink.value = withSequence(withTiming(0.9, { duration: 110, easing: EASE_OUT }), withSpring(1, { damping: 10, stiffness: 260, mass: 0.6 }));
    sweep.value = 0;
    sweep.value = withDelay(90, withTiming(1, { duration: 700, easing: EASE_IN_OUT }));
  }, [shine]);
  // Lage der Fassung im Bild (für den Lichtstreif) und Größe des Scheins
  const vb = size < 34 ? 90 : 100, bz = (86 / vb) * size, off = ((size < 34 ? 2 : 7) / vb) * size, gs = size * 1.5;
  const m = MAT[id] || MAT.star;
  const body = useAnimatedStyle(() => ({ transform: [{ scale: sink.value }] }));
  const halo = useAnimatedStyle(() => ({ opacity: glow.value, transform: [{ scale: calm ? 1 : 0.9 + glow.value * 0.18 }] }));
  const band = useAnimatedStyle(() => ({ opacity: sweep.value > 0.001 && sweep.value < 0.999 ? 1 : 0, transform: [{ translateX: (sweep.value * 1.7 - 0.85) * bz }, { rotate: '22deg' }] }));
  return (
    <View style={{ width: size, height: size }}>
      {armed ? (
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: (size - gs) / 2, top: (size - gs) / 2, width: gs, height: gs }, halo]}>
          <Svg width={gs} height={gs} viewBox="0 0 100 100">
            <Defs>
              <RadialGradient id={u + 'f'} cx="0.5" cy="0.5" r="0.5">
                <Stop offset="0.5" stopColor={m.light} stopOpacity={0.95} /><Stop offset="0.62" stopColor={m.light} stopOpacity={0.6} /><Stop offset="0.8" stopColor={m.light} stopOpacity={0.18} /><Stop offset="1" stopColor={m.light} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={50} cy={50} r={50} fill={url(u + 'f')} />
          </Svg>
        </Animated.View>
      ) : null}
      <Animated.View style={body}>
        <Art id={id} size={size} u={u} />
        {armed && !calm ? (
          <View pointerEvents="none" style={{ position: 'absolute', left: off, top: off, width: bz, height: bz, borderRadius: bz / 2, overflow: 'hidden' }}>
            <Animated.View style={[{ position: 'absolute', top: -bz * 0.35, left: bz * 0.32, width: bz * 0.36, height: bz * 1.7 }, band]}>
              <Svg width="100%" height="100%">
                <Defs>
                  <LinearGradient id={u + 'b'} x1="0" y1="0" x2="1" y2="0">
                    <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0} /><Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.62} /><Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
                  </LinearGradient>
                </Defs>
                <Rect width="100%" height="100%" fill={url(u + 'b')} />
              </Svg>
            </Animated.View>
          </View>
        ) : null}
      </Animated.View>
    </View>
  );
}
