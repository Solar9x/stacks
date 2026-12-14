// Die Sounds der App, direkt im Code erzeugt: keine Audiodateien, keine fremden Rechte, überall gleich.
// Jeder Sound hat mehrere leicht unterschiedliche Varianten, damit es beim Üben nicht eintönig klingt.
// Alles bleibt in C-Dur: So passen die Töne zueinander, egal welche Variante gerade kommt.
// Abgespielt werden sie in lib/feedback.ts (sound, feedback).

export const SR = 44100;
export const SFX_VERSION = 3; // erhöhen, wenn sich ein Sound ändert (sonst nutzt das Handy die alte Datei im Cache)

type Kind = 'bell' | 'glass' | 'soft' | 'wood' | 'thump' | 'noise' | 'swell';
// t = Start (s), f = Ton (Hz), a = Lautstärke, d = Abklingzeit (s), g = Tonhöhe gleitet um diesen Anteil (z. B. -0.03)
type V = { t: number; f: number; a: number; d: number; k: Kind; g?: number };
type Recipe = { n: number; peak: number; lp?: number; room?: number; make: (i: number, rnd: () => number) => V[] };

const N: Record<string, number> = {
  Bb3: 233.08, C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392, Ab4: 415.3, A4: 440,
  C5: 523.25, D5: 587.33, E5: 659.26, G5: 783.99, A5: 880,
  C6: 1046.5, D6: 1174.66, E6: 1318.51, G6: 1567.98, A6: 1760, B6: 1975.53,
  C7: 2093, D7: 2349.32, E7: 2637.02, G7: 3135.96,
};

// Teiltöne je Klangfarbe: [Verhältnis zum Grundton, Lautstärke]
const PARTIALS: Partial<Record<Kind, [number, number][]>> = {
  bell: [[1, 1], [2, 0.16], [3, 0.05], [4.2, 0.025]], // warmes Glöckchen, wie ein weiches Marimba
  glass: [[1, 1], [2.76, 0.28], [5.4, 0.08]], // heller Glitzer-Ton
  soft: [[1, 1], [2, 0.12], [3, 0.03]], // runder, gedämpfter Ton
  wood: [[1, 1], [2.57, 0.22]], // kurzes Holzklopfen
};

// Kleiner Zufallsgenerator mit festem Startwert: Jede Variante klingt bei jedem Abspielen gleich
const rng = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

const RECIPES: Record<string, Recipe> = {
  // Richtig: zwei, drei helle Glöckchen nach oben, mit einem Hauch Glitzer. Kurz und belohnend.
  ok: {
    n: 3, peak: 0.5, room: 1,
    make: (i) => {
      const notes = [[N.C6, N.G6], [N.E6, N.A6], [N.C6, N.E6, N.G6]][i], step = i === 2 ? 0.055 : 0.075;
      const v: V[] = notes.map((f, j) => ({ t: j * step, f, a: j === notes.length - 1 ? 0.9 : 0.7, d: j === notes.length - 1 ? 0.24 : 0.12, k: 'bell' as Kind }));
      const top = notes[notes.length - 1], tt = (notes.length - 1) * step;
      v.push({ t: tt, f: top * 2, a: 0.12, d: 0.08, k: 'glass' }, { t: tt, f: top / 2, a: 0.22, d: 0.16, k: 'soft' });
      return v;
    },
  },
  // Falsch: zwei weiche, tiefe Töne nach unten. Klar erkennbar, aber leise und rund statt schrill.
  bad: {
    n: 3, peak: 0.4, lp: 1600, room: 0.6,
    make: (i) => {
      const [a, b] = [[N.E4, N.C4], [N.D4, N.Bb3], [N.F4, N.D4]][i];
      return [{ t: 0, f: a, a: 0.9, d: 0.09, k: 'soft', g: -0.015 }, { t: 0.12, f: b, a: 0.85, d: 0.16, k: 'soft', g: -0.03 }];
    },
  },
  // Geht nicht (gesperrt, deaktiviert, zu wenig Münzen): ein gedämpftes Doppel-Klopfen, sehr kurz
  nope: {
    n: 3, peak: 0.32, lp: 2400, room: 0.4,
    make: (i) => {
      const [a, b] = [[N.Ab4, N.Fs4], [N.G4, N.F4], [N.A4, N.G4]][i];
      return [{ t: 0, f: a, a: 0.85, d: 0.035, k: 'wood', g: -0.06 }, { t: 0.085, f: b, a: 0.6, d: 0.045, k: 'wood', g: -0.06 }];
    },
  },
  // Treffer gegen den Boss: dumpfer Schlag, kurzer Knall und ein heller Ping
  hit: {
    n: 3, peak: 0.62, room: 0.7,
    make: (i) => {
      const base = [64, 72, 58][i], ping = [N.E6, N.G6, N.D6][i];
      return [
        { t: 0, f: base, a: 1, d: 0.11, k: 'thump' },
        { t: 0, f: 4200, a: 0.5, d: 0.028, k: 'noise' },
        { t: 0.012, f: ping, a: 0.22, d: 0.12, k: 'glass' },
        { t: 0.012, f: ping / 2, a: 0.15, d: 0.08, k: 'bell' },
      ];
    },
  },
  // Großer Treffer (Combo oder K.o.): tiefer, länger und mit einem aufsteigenden Akkord
  hitBig: {
    n: 2, peak: 0.7, room: 1,
    make: (i) => {
      const base = [52, 58][i], ch = [[N.C6, N.E6, N.G6], [N.E6, N.G6, N.C7]][i];
      return [
        { t: 0, f: base, a: 1, d: 0.17, k: 'thump' },
        { t: 0, f: 3800, a: 0.65, d: 0.05, k: 'noise' },
        ...ch.map((f, j) => ({ t: 0.03 + j * 0.04, f, a: 0.3, d: j === 2 ? 0.35 : 0.25, k: 'bell' as Kind })),
        { t: 0.11, f: ch[2] * 2, a: 0.1, d: 0.15, k: 'glass' },
      ];
    },
  },
  // Münzen: zwei helle, metallische Pings
  coin: {
    n: 3, peak: 0.42, room: 0.8,
    make: (i) => {
      const [a, b] = [[N.E6, N.B6], [N.D6, N.A6], [N.G6, N.D7]][i];
      return [{ t: 0, f: a, a: 0.6, d: 0.06, k: 'glass' }, { t: 0.065, f: b, a: 0.8, d: 0.22, k: 'glass' }, { t: 0.065, f: b / 2, a: 0.25, d: 0.18, k: 'bell' }];
    },
  },
  // Truhe auf: Luft strömt heraus, ein Lauf nach oben, ein klingender Akkord und Glitzer wie fallende Münzen
  chest: {
    n: 3, peak: 0.55, room: 1.2,
    make: (i, rnd) => {
      const arp = [[N.C5, N.E5, N.G5, N.C6, N.E6], [N.E5, N.G5, N.C6, N.E6, N.G6], [N.C5, N.G5, N.C6, N.E6, N.G6]][i];
      const v: V[] = [{ t: 0, f: 3000, a: 0.25, d: 0.22, k: 'swell' }];
      arp.forEach((f, j) => v.push({ t: 0.12 + j * 0.055, f, a: j === arp.length - 1 ? 0.7 : 0.55, d: j === arp.length - 1 ? 0.42 : 0.14, k: 'bell' }));
      const tc = 0.12 + (arp.length - 1) * 0.055;
      arp.slice(-3).forEach((f) => v.push({ t: tc, f, a: 0.26, d: 0.45, k: 'bell' }));
      const sp = [N.C7, N.E7, N.G7, N.D7, N.A6];
      for (let s = 0; s < 6; s++) v.push({ t: tc + 0.02 + rnd() * 0.6, f: sp[Math.floor(rnd() * sp.length)], a: 0.08 + rnd() * 0.1, d: 0.05 + rnd() * 0.05, k: 'glass' });
      return v;
    },
  },
  // Geschafft (Lektion fertig, neues Level, Sieg): kleine Fanfare mit Akkord
  done: {
    n: 2, peak: 0.55, room: 1.1,
    make: (i, rnd) => {
      const notes = [[N.C5, N.E5, N.G5, N.C6], [N.E5, N.G5, N.C6, N.E6]][i];
      const last = notes[notes.length - 1], tl = (notes.length - 1) * 0.085;
      const v: V[] = notes.map((f, j) => ({ t: j * 0.085, f, a: j === notes.length - 1 ? 0.85 : 0.7, d: j === notes.length - 1 ? 0.42 : 0.12, k: 'bell' as Kind }));
      v.push({ t: tl, f: last / 2, a: 0.3, d: 0.3, k: 'soft' }, { t: tl, f: last * 1.26, a: 0.25, d: 0.38, k: 'bell' }, { t: tl, f: last * 1.5, a: 0.22, d: 0.38, k: 'bell' });
      for (let s = 0; s < 3; s++) v.push({ t: tl + 0.03 + rnd() * 0.3, f: [N.C7, N.E7, N.G7][s], a: 0.08 + rnd() * 0.06, d: 0.06, k: 'glass' });
      return v;
    },
  },
};

export const VARIANTS: Record<string, number> = Object.fromEntries(Object.entries(RECIPES).map(([k, r]) => [k, r.n]));
export const hasSound = (name: string) => !!RECIPES[name];

const smooth = (x: number) => (x >= 1 ? 1 : x * x * (3 - 2 * x));
const lpCoef = (fc: number) => 1 - Math.exp((-2 * Math.PI * fc) / SR);

// Wie lange eine Stimme klingt: bis sie auf gut 1 % abgeklungen ist, danach hört man sie nicht mehr
const lifeOf = (v: V) => (v.k === 'swell' ? v.d + 0.3 : v.d * 4.5);

function addVoice(out: Float32Array, v: V, rnd: () => number) {
  const start = Math.floor(v.t * SR);
  const len = Math.min(out.length - start, Math.floor(lifeOf(v) * SR));
  if (len <= 0) return;
  // Sanft ausblenden statt abschneiden
  const fadeN = Math.min(len, Math.floor(0.03 * SR));
  const tailGain = (n: number) => (n > len - fadeN ? (len - n) / fadeN : 1);
  if (v.k === 'noise' || v.k === 'swell') {
    // Rauschen: für den Knall hell gefiltert, für das Ausströmen der Truhe mit steigender Helligkeit
    let lo = 0, lo2 = 0, cLo = lpCoef(v.f);
    const cHi = lpCoef(v.k === 'noise' ? 700 : 300);
    for (let n = 0; n < len; n++) {
      const t = n / SR;
      if (v.k === 'swell' && n % 64 === 0) cLo = lpCoef(400 + (v.f - 400) * Math.min(1, t / v.d));
      const x = rnd() * 2 - 1;
      lo += cLo * (x - lo);
      lo2 += cHi * (lo - lo2);
      const env = v.k === 'swell' ? (t < v.d ? Math.pow(t / v.d, 2) : Math.exp(-(t - v.d) / 0.06)) : smooth(t / 0.001) * Math.exp(-t / v.d);
      out[start + n] += (lo - lo2) * env * v.a * 2.2 * tailGain(n);
    }
    return;
  }
  if (v.k === 'thump') {
    // Schlag: Sinus, der schnell von hoch nach tief fällt
    let ph = 0;
    for (let n = 0; n < len; n++) {
      const t = n / SR;
      ph += (2 * Math.PI * v.f * (1 + 1.6 * Math.exp(-t / 0.025))) / SR;
      out[start + n] += Math.sin(ph) * smooth(t / 0.0015) * Math.exp(-t / v.d) * v.a * tailGain(n);
    }
    return;
  }
  const parts = (PARTIALS[v.k] || PARTIALS.bell!).filter(([r]) => v.f * r < SR * 0.42); // nichts über der Hörgrenze (sonst klirrt es)
  const atk = v.k === 'soft' ? 0.008 : v.k === 'wood' ? 0.001 : v.k === 'glass' ? 0.002 : 0.004;
  const atkN = Math.max(1, Math.floor(atk * SR));
  const decayPow = v.k === 'glass' ? 0.8 : 0.6;
  for (const [r, amp] of parts) {
    // Jeder Teilton als Zeiger, der sich pro Abtastwert ein Stück weiterdreht (schnell und ohne Sinus-Rechnung)
    const mul = Math.exp(-1 / ((v.d / Math.pow(r, decayPow)) * SR));
    const w0 = (2 * Math.PI * v.f * r) / SR;
    let c = 1, s = 0, env = amp * v.a, cw = Math.cos(w0), sw = Math.sin(w0);
    const glideN = v.g ? Math.floor(0.15 * SR) : 0;
    const quiet = 0.0005 * v.a;
    for (let n = 0; n < len; n++) {
      if (n < glideN && n % 32 === 0) { const w = w0 * (1 + (v.g as number) * (n / glideN)); cw = Math.cos(w); sw = Math.sin(w); }
      else if (n === glideN && glideN) { const w = w0 * (1 + (v.g as number)); cw = Math.cos(w); sw = Math.sin(w); }
      const nc = c * cw - s * sw; s = c * sw + s * cw; c = nc;
      out[start + n] += s * env * (n < atkN ? smooth(n / atkN) : 1) * tailGain(n);
      env *= mul;
      if (env < quiet && n > atkN) break; // abgeklungen
    }
  }
}

// Ein Sound als Audiodaten (Werte von -1 bis 1, Mono, 44,1 kHz)
export function renderSound(name: string, variant = 0): Float32Array {
  const r = RECIPES[name];
  if (!r) return new Float32Array(0);
  const i = ((variant % r.n) + r.n) % r.n;
  const rnd = rng(1234 + i * 977 + name.length * 31);
  const voices = r.make(i, rnd);
  const end = Math.max(...voices.map((v) => v.t + lifeOf(v)));
  const tail = r.room ? 0.14 : 0.02;
  const out = new Float32Array(Math.ceil(Math.min(2, end + tail) * SR));
  for (const v of voices) addVoice(out, v, rnd);
  // Sanfter Tiefpass, damit nichts spitz klingt
  if (r.lp) { const c = lpCoef(r.lp); let y = 0; for (let n = 0; n < out.length; n++) { y += c * (out[n] - y); out[n] = y; } }
  // Ein bisschen Raum: leise, gedämpfte Echos kurz nacheinander
  if (r.room) {
    const dry = out.slice(), c = lpCoef(3500);
    let y = 0;
    for (let n = 0; n < dry.length; n++) { y += c * (dry[n] - y); dry[n] = y; }
    for (const [ms, g] of [[29, 0.2], [43, 0.14], [61, 0.1], [89, 0.06], [127, 0.035]]) {
      const D = Math.floor((ms / 1000) * SR), gg = g * r.room;
      for (let n = D; n < out.length; n++) out[n] += dry[n - D] * gg;
    }
  }
  // Auf die gewünschte Lautstärke bringen, Anfang und Ende ohne Knacksen
  let peak = 0;
  for (let n = 0; n < out.length; n++) peak = Math.max(peak, Math.abs(out[n]));
  const k = peak > 0 ? r.peak / peak : 0, fade = Math.floor(0.015 * SR);
  for (let n = 0; n < out.length; n++) {
    const edge = Math.min(1, (out.length - 1 - n) / fade);
    out[n] *= k * edge;
  }
  return out;
}

// Als WAV-Datei (16 Bit), für das Handy
export function toWav(s: Float32Array): Uint8Array {
  const n = s.length, b = new Uint8Array(44 + n * 2), v = new DataView(b.buffer);
  const w = (o: number, str: string) => { for (let i = 0; i < str.length; i++) v.setUint8(o + i, str.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 2, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, s[i])) * 32767), true);
  return b;
}
