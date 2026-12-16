// Themes: alle Farben der App, pro Theme eine Palette. Nur Rechnen, nichts Sichtbares (die Bilder dazu: components/ThemeArt.tsx).
// Das Theme legt seine Farben über die Grundfarben (LIGHT und DARK). feedback.ts hält das Ergebnis in C, danach zeichnet sich die ganze App neu.
//
// Markenfarben (folgen dem Theme): lime, onLime, accent, onAccent, green, accent2, tint, deep, dark, cta, bar, barHi, ring, glow und alle Flächen.
// Bedeutungsfarben (bleiben immer gleich): mint und okBg = richtig oder Gewinn, coral und badBg = falsch oder Verlust.
// Neues Theme: hier in THEMES einen Block ergänzen, in shop.ts den Artikel und in ThemeArt.tsx die Szene.
// Der Test server/test/themes.test.ts prüft danach, ob alle Texte gut lesbar sind.

export type Theme = {
  id: string;
  icon: string; // Ionicons-Symbol
  hue: number | null; // Farbton der Flächen (OKLCH, 0 bis 360). null = die Grundfarben bleiben, wie sie sind
  tone: number; // wie stark die Flächen eingefärbt sind
  glow: string | null; // zarter Schimmer oben auf jeder Seite und um die Level-Karte, im Original keiner
  lime: string; onLime: string; // helle Hauptfarbe und die Schrift darauf
  cta: [string, string]; // Verlauf für große Knöpfe und die Markierung in der Leiste (Schrift darauf: onLime)
  bar: [string, string, string]; // Verlauf des Level-Balkens, von links nach rechts
  path: string[]; // Farben der Kapitel: Kapitel 1 bekommt die erste, das letzte Kapitel die letzte, dazwischen wird gemischt
  dark: { green: string; accent2: string; deep: string; dark: string };
  light: { green: string; accent: string; accent2: string; deep: string; dark: string };
};

export const DEFAULT_THEME = 'wald';

export const THEMES: Record<string, Theme> = {
  // Das Original: hier bleiben alle Farben und die Kapitelfarben unverändert
  wald: {
    id: 'wald', icon: 'trending-up', hue: null, tone: 0, glow: null,
    lime: '#D6F25A', onLime: '#10201A', cta: ['#DDF76B', '#CDEB4C'], bar: ['#3FC68A', '#A5E66B', '#E4FB7A'], path: [],
    dark: { green: '#9BE38A', accent2: '#5DDE9A', deep: '#17211D', dark: '#0C1210' },
    light: { green: '#0E5A42', accent: '#14382E', accent2: '#178A5C', deep: '#14382E', dark: '#0C2A22' },
  },
  nacht: {
    id: 'nacht', icon: 'moon', hue: 272, tone: 2, glow: '#5C7CFF',
    lime: '#B7C6FF', onLime: '#0E1536', cta: ['#CDD8FF', '#9DB2FF'], bar: ['#5C7CFF', '#9FB6FF', '#EDF1FF'], path: ['#4A63D6', '#5B55C8', '#7A4CC0', '#3B6FB8'],
    dark: { green: '#A9BBFF', accent2: '#86D3FF', deep: '#171D39', dark: '#0D1124' },
    light: { green: '#3A4AA6', accent: '#3546A0', accent2: '#1F6FA8', deep: '#1C2552', dark: '#131A3D' },
  },
  sunset: {
    id: 'sunset', icon: 'sunny', hue: 22, tone: 1.9, glow: '#FF5C7C',
    lime: '#FFB35C', onLime: '#2E0F12', cta: ['#FFC870', '#FF8A57'], bar: ['#FF5C7C', '#FF9650', '#FFDC7C'], path: ['#CF4A1A', '#C73B4A', '#A83278', '#6C3396'],
    dark: { green: '#FFB27C', accent2: '#FF9BB0', deep: '#2C1826', dark: '#1A0D17' },
    light: { green: '#AD3A0C', accent: '#C2410C', accent2: '#B4356E', deep: '#4A1838', dark: '#2F0E24' },
  },
  neon: {
    id: 'neon', icon: 'sparkles', hue: 170, tone: 1.9, glow: '#12C98F',
    lime: '#45FFC4', onLime: '#00261B', cta: ['#8BFFE0', '#2FF0B0'], bar: ['#00C08A', '#3DFFC1', '#D2FFF1'], path: ['#00845F', '#007D83', '#0D68A6', '#4450B4'],
    dark: { green: '#62F3C6', accent2: '#5CE4FF', deep: '#0A2A22', dark: '#05160F' },
    light: { green: '#006E54', accent: '#007759', accent2: '#0E7490', deep: '#04382B', dark: '#02241B' },
  },
  cyber: {
    id: 'cyber', icon: 'hardware-chip', hue: 308, tone: 2.2, glow: '#B04DFF',
    lime: '#FF85DE', onLime: '#2B0631', cta: ['#FF97E2', '#C48DFF'], bar: ['#38DCFF', '#A78DFF', '#FF74D8'], path: ['#BF259F', '#8A36D4', '#5148D6', '#0E7BA3'],
    dark: { green: '#F699E4', accent2: '#58E6FF', deep: '#261040', dark: '#160726' },
    light: { green: '#971AA0', accent: '#A21CAF', accent2: '#0E7490', deep: '#2E0F4F', dark: '#1D0834' },
  },
  ocean: {
    id: 'ocean', icon: 'water', hue: 238, tone: 2, glow: '#1F8BEF',
    lime: '#66D6FF', onLime: '#042130', cta: ['#93E8FF', '#45BBF6'], bar: ['#1F8BEF', '#45D2F4', '#B4FCEB'], path: ['#0E70B2', '#0B7A90', '#0C7B70', '#2C57B8'],
    dark: { green: '#7FD3F7', accent2: '#5BE5D2', deep: '#0D2740', dark: '#071827' },
    light: { green: '#0B5C99', accent: '#0B63A5', accent2: '#0F766E', deep: '#0A2F52', dark: '#061F38' },
  },
  berry: {
    id: 'berry', icon: 'ice-cream', hue: 302, tone: 2, glow: '#8B5CF6',
    lime: '#D5ACFF', onLime: '#240B40', cta: ['#E2C4FF', '#F39ACB'], bar: ['#8B5CF6', '#D36DDF', '#FF9CBF'], path: ['#7C3AED', '#9A2FBF', '#B52A83', '#B32D55'],
    dark: { green: '#CBA8F8', accent2: '#FF97C5', deep: '#281340', dark: '#170A26' },
    light: { green: '#6A24BF', accent: '#7026C9', accent2: '#B4276F', deep: '#35115E', dark: '#210A3D' },
  },
  candy: {
    id: 'candy', icon: 'heart', hue: 352, tone: 2, glow: '#FF5C9E',
    lime: '#FFA6CE', onLime: '#3B0A23', cta: ['#FFC6DD', '#FF97C0'], bar: ['#FF5C9E', '#FF9BBB', '#FFE6D2'], path: ['#CB2C73', '#B23A9C', '#8A47BF', '#B8452C'],
    dark: { green: '#FFADCE', accent2: '#FFC994', deep: '#341630', dark: '#1F0C1B' },
    light: { green: '#AE165A', accent: '#BE1862', accent2: '#A34A0B', deep: '#5A1238', dark: '#3C0A25' },
  },
  mint: {
    id: 'mint', icon: 'leaf', hue: 176, tone: 1.5, glow: '#2CBE93',
    lime: '#AEF5D6', onLime: '#06291F', cta: ['#CBFBE6', '#8BE8C2'], bar: ['#2CBE93', '#90EFC8', '#F3FFFA'], path: ['#0A7C69', '#2C7B4F', '#5A7423', '#1B768A'],
    dark: { green: '#9DE8C9', accent2: '#93DFEE', deep: '#12302A', dark: '#0A1D19' },
    light: { green: '#0B6A58', accent: '#0B7360', accent2: '#0E7490', deep: '#0F3F36', dark: '#092B25' },
  },
  sky: {
    id: 'sky', icon: 'cloud', hue: 250, tone: 2, glow: '#3D8FF3',
    lime: '#A6DAFF', onLime: '#092440', cta: ['#D6EFFF', '#90CBFF'], bar: ['#3D8FF3', '#92CFFF', '#FFFFFF'], path: ['#1F6EC6', '#3B62C5', '#5A56C2', '#0F7998'],
    dark: { green: '#A0D1F9', accent2: '#FFDC93', deep: '#152C47', dark: '#0C1B2D' },
    light: { green: '#175BAE', accent: '#1763BE', accent2: '#8F5A0C', deep: '#123A6E', dark: '#0B274D' },
  },
  lava: {
    id: 'lava', icon: 'flame', hue: 38, tone: 1.7, glow: '#FF5A2E',
    lime: '#FF8A5C', onLime: '#2A0802', cta: ['#FFA04E', '#FF6238'], bar: ['#DE2410', '#FF6A2C', '#FFC85E'], path: ['#BC3B10', '#AC2C1E', '#8F2340', '#9B560B'],
    dark: { green: '#FFA06E', accent2: '#FFD766', deep: '#2E1510', dark: '#1A0B07' },
    light: { green: '#95300A', accent: '#A3360B', accent2: '#8F5A0C', deep: '#3B120A', dark: '#260A05' },
  },
  gold: {
    id: 'gold', icon: 'trophy', hue: 84, tone: 1.8, glow: '#D9A032',
    lime: '#F6D170', onLime: '#2A1E02', cta: ['#FFE6A0', '#E8B948'], bar: ['#B57E14', '#F1C34F', '#FFF5D0'], path: ['#8E6108', '#8B571C', '#79502E', '#6A6013'],
    dark: { green: '#F1CF7B', accent2: '#EDB986', deep: '#2B220C', dark: '#191405' },
    light: { green: '#7A5100', accent: '#855800', accent2: '#974E12', deep: '#3B2A07', dark: '#261B04' },
  },
};

export const themeOf = (id?: string | null): Theme => THEMES[id || ''] || THEMES[DEFAULT_THEME];

// ---------- Rechnen mit Farben ----------
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const rgb = (hex: string) => { const n = parseInt(hex.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const hexOf = (c: number[]) => '#' + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('').toUpperCase();
const toLin = (v: number) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
const toSrgb = (x: number) => 255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055);

// Zwei Farben mischen (t = 0: nur a, t = 1: nur b)
export const mix = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return hexOf(x.map((v, i) => v + (y[i] - v) * t)); };
// Farbe mit Deckkraft, zum Beispiel für Schimmer und Ränder
export const alpha = (hex: string, a: number) => { const [r, g, b] = rgb(hex); return `rgba(${r},${g},${b},${a})`; };
// Kontrast nach WCAG: 1 = gleich, 21 = schwarz auf weiß. Ab 4,5 ist normaler Text gut lesbar.
const lum = (hex: string) => { const [r, g, b] = rgb(hex).map(toLin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

// Farbe so weit aufhellen (dunkler Grund) oder abdunkeln (heller Grund), bis man sie auf bg gut sieht
export function legible(color: string, bg: string, min = 4.5): string {
  const to = contrast('#FFFFFF', bg) > contrast('#000000', bg) ? '#FFFFFF' : '#000000';
  for (let t = 0; t < 1; t += 0.05) { const c = mix(color, to, t); if (contrast(c, bg) >= min) return c; }
  return to;
}

// OKLCH: Helligkeit, Farbkraft und Farbton getrennt, so wie das Auge sie sieht.
// Damit bekommt eine Fläche einen neuen Farbton und bleibt genau gleich hell. Der Kontrast zum Text ändert sich dadurch kaum.
function oklch(hex: string): [number, number, number] {
  const [r, g, b] = rgb(hex).map(toLin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), (Math.atan2(B, A) * 180) / Math.PI];
}
function fromOklch(L: number, c: number, h: number): string {
  for (let k = c; ; k *= 0.92) { // Farbkraft senken, bis es die Farbe auf dem Bildschirm gibt
    const a = k * Math.cos((h * Math.PI) / 180), b = k * Math.sin((h * Math.PI) / 180);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const out = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
    if (k < 0.002 || out.every((v) => v >= -0.0005 && v <= 1.0005)) return hexOf(out.map((v) => toSrgb(clamp(v))));
  }
}
const retint = (hex: string, hue: number, tone: number) => { const [L, c] = oklch(hex); return fromOklch(L, c * tone, hue); };

// ---------- Farben für die App ----------
// Grundfarben, hell und dunkel. Genau so sieht die App mit dem Original „Divito“ aus.
const LIGHT: any = {
  bg: '#F4F6F5', stage: '#E7ECE9', card: '#FFFFFF', ink: '#121816', mute: '#5E6B66', line: '#E1E6E3',
  tile: '#EEF2F0', tile2: '#E4EAE7', tile3: '#D5DDD9', okBg: '#E5F6EE', badBg: '#FDECEA',
  pill: '#121816', green: '#0E5A42', deep: '#14382E', dark: '#0C2A22', lime: '#D6F25A',
  coral: '#E15A48', mint: '#178A5C', sun: '#C4922A', dk: '#101612', accent: '#14382E', onAccent: '#FFFFFF',
};
const DARK: any = {
  bg: '#090C0B', stage: '#050706', card: '#121816', ink: '#F4F6F5', mute: '#8E9B95', line: '#24302B',
  tile: '#1C2622', tile2: '#24302B', tile3: '#141C19', okBg: '#13261E', badBg: '#2A1715',
  pill: '#0C100F', green: '#9BE38A', deep: '#17211D', dark: '#0C1210', lime: '#D6F25A',
  coral: '#FF7A6E', mint: '#5DDE9A', sun: '#E4C15A', dk: '#101612', accent: '#D6F25A', onAccent: '#101612',
};
const SURFACES = ['bg', 'stage', 'card', 'ink', 'mute', 'line', 'tile', 'tile2', 'tile3', 'pill']; // bekommen den Farbton des Themes

// Alle Farben eines Themes, hell oder dunkel. Ergebnis: dieselben Namen wie in den Grundfarben, dazu theme, onLime, accent2, tint, up, cta, bar, barHi, ring, hero, night, glow und glowA.
export function themeColors(id: string | undefined, dark: boolean): Record<string, any> {
  const t = themeOf(id), m = dark ? t.dark : t.light, base = dark ? DARK : LIGHT;
  const own = !!t.hue; // false = das Original
  const out: Record<string, any> = { ...base, theme: t.id, lime: t.lime, onLime: t.onLime, cta: t.cta, green: m.green, accent2: m.accent2, deep: m.deep, dark: m.dark };
  out.accent = dark ? t.lime : t.light.accent;
  out.onAccent = !dark ? '#FFFFFF' : own ? t.onLime : base.onAccent;
  if (own) for (const k of SURFACES) out[k] = retint(base[k], t.hue as number, t.tone);
  // Zarte Fläche in der Theme-Farbe (Hinweise, Auswahl, Belohnungen)
  out.tint = own ? (dark ? mix(out.card, t.lime, 0.11) : mix('#FFFFFF', t.light.accent, 0.1)) : base.okBg;
  // Gewinn auf den dunklen Karten (deep). Im Original war das schon immer Lime, sonst ein klares Grün.
  out.up = own ? '#7DF0B2' : t.lime;
  // Verlauf der Fortschrittsbalken: bar auf normalen Flächen, barHi auf den dunklen Karten (dort auch im hellen Design kräftig)
  out.barHi = t.bar;
  out.bar = dark ? t.bar : own ? [m.accent2, t.light.accent, mix(t.light.accent, t.lime, 0.42)] : ['#0E5A42', '#178A5C', '#46B57F'];
  // Verlauf im Ring des Tagesziels
  out.ring = dark ? [t.lime, m.accent2] : own ? [mix(t.light.accent, t.lime, 0.42), t.light.accent] : ['#8FD14F', '#1F9D6B'];
  // Verlauf großer Karten, die in beiden Designs dunkel sind (Zeitreise)
  out.hero = own ? [mix(t.dark.deep, t.path[t.path.length - 1], 0.4), t.dark.dark] : ['#1B2550', '#090C18'];
  // Hintergrund der Zeitreise-Missionen: Vollbild und immer dunkel
  out.night = own ? [mix(out.hero[0], '#000000', 0.42), mix(out.hero[1], '#000000', 0.5)] : ['#141B2E', '#06080E'];
  out.glow = t.glow;
  out.glowA = dark ? 0.18 : 0.12; // Deckkraft des Schimmers: auf hellem Grund schwächer, sonst leidet die graue Schrift darüber
  return out;
}

// Schrift und Symbole auf einer Farbfläche: weiß, auf hellen Farben wie Gelb oder Limette dunkel
export const inkOn = (bg: string) => (contrast('#FFFFFF', bg) >= 3 ? '#FFFFFF' : '#10201A');

// Farbe eines Kapitels im Lernpfad (auch der Karten einer Lektion). Im Original hat jedes Kapitel seine eigene Farbe,
// mit Theme wandern die Kapitel durch die Farben des Themes (Sunset: von Orange über Koralle bis Violett).
export function chapterColor(id: string | undefined, i: number, n: number, own: { color: string; edge: string }): { color: string; edge: string; ink: string } {
  const p = themeOf(id).path;
  let { color, edge } = own;
  if (p.length) {
    const x = (n > 1 ? clamp(i / (n - 1)) : 0) * (p.length - 1), k = Math.min(p.length - 2, Math.floor(x));
    color = mix(p[k], p[k + 1], x - k);
    edge = mix(color, '#000000', 0.22);
  }
  return { color, edge, ink: inkOn(color) };
}
