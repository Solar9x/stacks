import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

// Zeichnungen für die Schatztruhe (Chest.tsx): eine Schatulle aus dunkelgrünem Lack mit feinen Goldkanten.
// Jedes Teil ist ein eigenes, unbewegtes Bild. Chest.tsx bewegt nur die fertigen Teile (transform und opacity), deshalb läuft es flüssig.

export const CW = 184; // Breite der Truhe
export const BODY_H = 88, LID_H = 60; // Höhe von Korpus und geschlossenem Deckel
export const MOUTH_H = 12; // so viel sieht man von oben in die offene Truhe hinein
export const INNER_W = 172, INNER_H = 74; // Innenseite des aufgeklappten Deckels
export const LOCK = 44; // Durchmesser des Schlosses
export const BEAM_W = 340, BEAM_H = 210;

const BODY = `M0 4 Q0 0 4 0 H${CW - 4} Q${CW} 0 ${CW} 4 V${BODY_H - 18} Q${CW} ${BODY_H} ${CW - 18} ${BODY_H} H18 Q0 ${BODY_H} 0 ${BODY_H - 18} Z`;
const LID = `M0 ${LID_H} V30 C0 10 12 0 34 0 H${CW - 34} C${CW - 12} 0 ${CW} 10 ${CW} 30 V${LID_H} Z`;
const STRAPS = [28, CW - 36]; // linke Kante der beiden Goldbänder (8 breit)

const stops = (list: [number, string, number?][]) => list.map(([o, c, a]) => <Stop key={o} offset={o} stopColor={c} stopOpacity={a ?? 1} />);
const GOLD: [number, string][] = [[0, '#FFF2C2'], [0.28, '#EFCB6C'], [0.6, '#C4913A'], [0.85, '#94671F'], [1, '#D9AE55']];
const BAND: [number, string][] = [[0, '#80581A'], [0.28, '#F8E3A0'], [0.55, '#D9AB4E'], [1, '#755012']];
const goldV = (id: string) => <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">{stops(GOLD)}</LinearGradient>;
const goldH = (id: string) => <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">{stops(BAND)}</LinearGradient>;
// Seiten leicht abgedunkelt, damit Korpus und Deckel rund wirken
const sides = (id: string) => <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">{stops([[0, '#000', 0.42], [0.1, '#000', 0], [0.9, '#000', 0], [1, '#000', 0.42]])}</LinearGradient>;

export function BodyArt() {
  return (
    <Svg width={CW} height={BODY_H}>
      <Defs>
        <LinearGradient id="tcB" x1="0" y1="0" x2="0" y2="1">{stops([[0, '#2A6D57'], [0.2, '#1D5443'], [0.65, '#12382C'], [1, '#0A2019']])}</LinearGradient>
        <LinearGradient id="tcBGloss" x1="0" y1="0" x2="0" y2="1">{stops([[0, '#fff', 0.14], [1, '#fff', 0]])}</LinearGradient>
        {goldV('tcBGold')}{goldH('tcBBand')}{sides('tcBSide')}
        <ClipPath id="tcBClip"><Path d={BODY} /></ClipPath>
      </Defs>
      <G clipPath="url(#tcBClip)">
        <Rect width={CW} height={BODY_H} fill="url(#tcB)" />
        {/* eingelassenes Feld in der Mitte: dunkle Kante oben, helle Kante unten */}
        <Rect x="48" y="20" width={CW - 96} height="54" rx="11" fill="#000" fillOpacity="0.16" />
        <Rect x="48" y="21" width={CW - 96} height="54" rx="11" fill="none" stroke="#fff" strokeOpacity="0.1" strokeWidth="1" />
        <Rect x="48" y="20" width={CW - 96} height="54" rx="11" fill="none" stroke="#04100C" strokeOpacity="0.55" strokeWidth="1" />
        <Path d={`M0 0 H112 L64 ${BODY_H} H0 Z`} fill="url(#tcBGloss)" />
        {STRAPS.map((x) => (
          <G key={x}>
            <Rect x={x + 1.5} y="0" width="9" height={BODY_H} fill="#000" fillOpacity="0.28" />
            <Rect x={x} y="0" width="8" height={BODY_H} fill="url(#tcBBand)" />
          </G>
        ))}
        <Rect width={CW} height={BODY_H} fill="url(#tcBSide)" />
        {/* Goldkante oben und unten */}
        <Rect y="7" width={CW} height="3" fill="#000" fillOpacity="0.3" />
        <Rect width={CW} height="7" fill="url(#tcBGold)" />
        <Path d={BODY} fill="none" stroke="url(#tcBGold)" strokeWidth="6" strokeOpacity="0.95" />
      </G>
    </Svg>
  );
}

// Deckel von außen, so wie man ihn geschlossen sieht
export function LidArt() {
  return (
    <Svg width={CW} height={LID_H}>
      <Defs>
        <LinearGradient id="tcL" x1="0" y1="0" x2="0" y2="1">{stops([[0, '#4C9B80'], [0.16, '#327A63'], [0.5, '#1C5242'], [1, '#103428']])}</LinearGradient>
        <LinearGradient id="tcLGloss" x1="0" y1="0" x2="0" y2="1">{stops([[0, '#fff', 0.42], [1, '#fff', 0]])}</LinearGradient>
        {goldV('tcLGold')}{goldH('tcLBand')}{sides('tcLSide')}
        <ClipPath id="tcLClip"><Path d={LID} /></ClipPath>
      </Defs>
      <G clipPath="url(#tcLClip)">
        <Rect width={CW} height={LID_H} fill="url(#tcL)" />
        {STRAPS.map((x) => (
          <G key={x}>
            <Rect x={x + 1.5} y="0" width="9" height={LID_H} fill="#000" fillOpacity="0.28" />
            <Rect x={x} y="0" width="8" height={LID_H} fill="url(#tcLBand)" />
          </G>
        ))}
        {/* Spiegelung auf der Wölbung */}
        <Path d={`M16 24 C18 12 26 7 40 7 H${CW - 40} C${CW - 26} 7 ${CW - 18} 12 ${CW - 16} 24 C${CW - 40} 17 40 17 16 24 Z`} fill="url(#tcLGloss)" />
        <Rect width={CW} height={LID_H} fill="url(#tcLSide)" />
        <Rect y={LID_H - 10} width={CW} height="3" fill="#fff" fillOpacity="0.08" />
        <Path d={LID} fill="none" stroke="url(#tcLGold)" strokeWidth="5" />
        <Rect y={LID_H - 8} width={CW} height="8" fill="url(#tcLGold)" />
        <Rect y={LID_H - 1.2} width={CW} height="1.2" fill="#3A2708" fillOpacity="0.7" />
      </G>
    </Svg>
  );
}

// Innenseite des Deckels: dunkler Samt mit Goldrahmen, von unten angestrahlt
export function InnerArt() {
  const w = INNER_W, h = INNER_H;
  return (
    <Svg width={w} height={h}>
      <Defs>
        <LinearGradient id="tcI" x1="0" y1="0" x2="0" y2="1">{stops([[0, '#0C2A21'], [0.45, '#17493A'], [1, '#3C7F55']])}</LinearGradient>
        <RadialGradient id="tcIGlow" cx="50%" cy="104%" rx="62%" ry="92%" fx="50%" fy="104%">{stops([[0, '#FFF9D2', 0.98], [0.3, '#F3EE94', 0.75], [0.65, '#D6F25A', 0.25], [1, '#D6F25A', 0]])}</RadialGradient>
        {goldV('tcIGold')}
        <ClipPath id="tcIClip"><Rect x="7" y="7" width={w - 14} height={h} rx="9" /></ClipPath>
      </Defs>
      <Rect width={w} height={h + 14} rx="15" fill="url(#tcIGold)" />
      <G clipPath="url(#tcIClip)">
        <Rect width={w} height={h} fill="url(#tcI)" />
        {/* feine Steppung wie in einem Schmucketui */}
        {Array.from({ length: 14 }, (_, i) => (
          <G key={i} stroke="#000" strokeOpacity="0.2" strokeWidth="1">
            <Path d={`M${i * 22 - 60} 0 l${h} ${h}`} /><Path d={`M${i * 22 - 60} ${h} l${h} ${-h}`} />
          </G>
        ))}
        <Rect width={w} height="12" fill="#000" fillOpacity="0.25" />
        <Rect width={w} height={h} fill="url(#tcIGlow)" />
      </G>
    </Svg>
  );
}

// Öffnung und Münzen, die oben herausschauen
export const HEAP_H = 34;
export function HeapArt() {
  const coins: [number, number, number][] = [[36, 25, 15], [148, 25, 15], [60, 19, 16], [124, 19, 16], [92, 13, 18], [78, 26, 16], [108, 26, 16], [20, 31, 13], [164, 31, 13], [48, 31, 15], [136, 31, 15], [92, 31, 17]];
  return (
    <Svg width={CW} height={HEAP_H}>
      <Defs>
        <LinearGradient id="tcM" x1="0" y1="0" x2="0" y2="1">{stops([[0, '#FFFBDD'], [1, '#E7C75A']])}</LinearGradient>
        {goldV('tcHGold')}
        <LinearGradient id="tcHTop" x1="0" y1="0" x2="0" y2="1">{stops([[0, '#FFF6CF'], [1, '#E9BE56']])}</LinearGradient>
      </Defs>
      <Path d={`M6 ${HEAP_H - MOUTH_H} H${CW - 6} L${CW} ${HEAP_H} H0 Z`} fill="url(#tcM)" />
      {coins.map(([x, y, r], i) => (
        <G key={i}>
          <Ellipse cx={x} cy={y + 3.5} rx={r} ry={r * 0.36} fill="#9A6B1E" />
          <Ellipse cx={x} cy={y} rx={r} ry={r * 0.36} fill="url(#tcHTop)" />
          <Ellipse cx={x} cy={y} rx={r * 0.68} ry={r * 0.22} fill="none" stroke="#B98327" strokeOpacity="0.75" strokeWidth="1" />
        </G>
      ))}
    </Svg>
  );
}

// Rundes Schloss. Das Schlüsselloch ist ein eigenes Teil, weil es sich beim Aufschließen dreht.
export function LockArt() {
  const c = LOCK / 2;
  return (
    <Svg width={LOCK} height={LOCK}>
      <Defs>
        {goldV('tcKGold')}
        <LinearGradient id="tcKIn" x1="0" y1="0" x2="0" y2="1">{stops([[0, '#8A5F1B'], [1, '#FBE6A6']])}</LinearGradient>
        <RadialGradient id="tcKDisc" cx="50%" cy="35%" rx="70%" ry="70%" fx="50%" fy="35%">{stops([[0, '#1F5544'], [1, '#081A14']])}</RadialGradient>
      </Defs>
      <Circle cx={c} cy={c} r={c - 0.5} fill="#000" fillOpacity="0.3" />
      <Circle cx={c} cy={c} r={c - 1.5} fill="url(#tcKGold)" />
      <Circle cx={c} cy={c} r={c - 6} fill="url(#tcKIn)" />
      <Circle cx={c} cy={c} r={c - 7.5} fill="url(#tcKDisc)" />
      <Path d={`M${c - 10} ${c - 7} A12.5 12.5 0 0 1 ${c + 10} ${c - 7}`} stroke="#fff" strokeOpacity="0.28" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </Svg>
  );
}
export function KeyholeArt() {
  return (
    <Svg width={20} height={20}>
      <Path d="M10 3.2 A4 4 0 0 1 12.2 10.5 L13.3 16 Q13.4 16.9 12.5 16.9 H7.5 Q6.6 16.9 6.7 16 L7.8 10.5 A4 4 0 0 1 10 3.2 Z" fill="#E6F98A" />
    </Svg>
  );
}

// Einzelne Münze, die herausfliegt
export function CoinArt() {
  return (
    <Svg width={26} height={26}>
      <Defs>
        <LinearGradient id="tcC1" x1="0" y1="0" x2="1" y2="1">{stops([[0, '#FFF3C6'], [0.45, '#E9BF59'], [1, '#93651C']])}</LinearGradient>
        <LinearGradient id="tcC2" x1="0" y1="0" x2="1" y2="1">{stops([[0, '#C99638'], [0.5, '#F2D07A'], [1, '#FFF0BC']])}</LinearGradient>
      </Defs>
      <Circle cx="13" cy="13" r="12.5" fill="url(#tcC1)" />
      <Circle cx="13" cy="13" r="9.2" fill="url(#tcC2)" />
      <Path d="M10.4 8.2 H13 A4.8 4.8 0 0 1 13 17.8 H10.4 Z" fill="none" stroke="#8A5E17" strokeWidth="2" strokeLinejoin="round" />
    </Svg>
  );
}

// Weiche runde Lichtquelle. c = Farbe, a = Stärke in der Mitte
export function GlowArt({ id, size, c, a }: { id: string; size: number; c: string; a: number }) {
  return (
    <Svg width={size} height={size}>
      <Defs><RadialGradient id={id} cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">{stops([[0, c, a], [0.35, c, a * 0.5], [0.7, c, a * 0.12], [1, c, 0]])}</RadialGradient></Defs>
      <Rect width={size} height={size} fill={`url(#${id})`} />
    </Svg>
  );
}

// Lichtfächer aus der Öffnung. list = Winkel in Grad, Länge, Breite am Ende.
// Jeder Strahl besteht aus vier immer schmaleren Lagen, dadurch werden seine Kanten weich.
export function BeamsArt({ id, c, a, list }: { id: string; c: string; a: number; list: [number, number, number][] }) {
  const rays = list.map(([deg, len, w]) => {
    const r = (deg * Math.PI) / 180, bx = BEAM_W / 2 + deg * 1.3;
    return { bx, tx: bx + Math.tan(r) * len, ty: BEAM_H - len, w };
  });
  return (
    <Svg width={BEAM_W} height={BEAM_H}>
      <Defs>
        {rays.map((r, i) => (
          <LinearGradient key={i} id={id + i} gradientUnits="userSpaceOnUse" x1={r.bx} y1={BEAM_H} x2={r.tx} y2={r.ty}>{stops([[0, c, a], [0.45, c, a * 0.42], [0.8, c, a * 0.08], [1, c, 0]])}</LinearGradient>
        ))}
      </Defs>
      {rays.map((r, i) => [1, 0.78, 0.55, 0.3].map((k) => (
        <Path key={i + '-' + k} d={`M${r.bx - 9 * k} ${BEAM_H} L${r.tx - r.w * k} ${r.ty} L${r.tx + r.w * k} ${r.ty} L${r.bx + 9 * k} ${BEAM_H} Z`} fill={`url(#${id + i})`} />
      )))}
    </Svg>
  );
}

// Schatten auf dem Boden
export function ShadowArt({ a }: { a: number }) {
  return (
    <Svg width={CW + 40} height={30}>
      <Defs><RadialGradient id="tcS" cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">{stops([[0, '#000', a], [0.55, '#000', a * 0.55], [1, '#000', 0]])}</RadialGradient></Defs>
      <Ellipse cx={(CW + 40) / 2} cy="15" rx={(CW + 40) / 2} ry="15" fill="url(#tcS)" />
    </Svg>
  );
}
