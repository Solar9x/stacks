// Marktlogik des Depots. Nur Rechnen, nichts Sichtbares.
// Ein Spieljahr hat 52 Wochen. Pro Woche ändern sich alle Kurse.

export const WEEKS = 52;

export type Stock = { id: string; n: string; i: string; c: string; sector: string; p0: number; vol: number; mu: number; div: number; about: string };
export type Ev = { w: number; text: string; icon: string; sectors: string[] | 'ALL'; shock: number };
export type Scenario = {
  id: string; name: string; icon: string; risk: string; riskC: string; blurb: string;
  capital: number; volX: number; shockX: number; mu1: number; mu2: number;
  preset?: Record<string, number>; fixed?: Ev[];
};
export type Pos = { sh: number; cost: number };
export type Tx = { w: number; t: 'buy' | 'sell' | 'div'; id: string; eur: number; sh: number; px: number };
export type Depot = {
  sc: string; w: number; cash: number; start: number;
  pos: Record<string, Pos>; px: Record<string, number>; ph: Record<string, number[]>; vh: number[];
  tx: Tx[]; log: { w: number; text: string; icon: string; up: boolean }[];
  ev: Ev[]; rs: number; real: number; divs: number;
};
export type Res = { ok: true; d: Depot } | { ok: false; err: string };

// vol = Schwankung pro Woche, mu = Trend pro Woche, div = Dividende pro Jahr
export const STOCKS: Stock[] = [
  { id: 'nin', n: 'Nintendo', i: 'N', c: '#E60012', sector: 'Gaming', p0: 60, vol: 0.045, mu: 0.002, div: 0.02, about: 'Spielkonsolen und Spiele.' },
  { id: 'spo', n: 'Spotify', i: 'S', c: '#1F9D6B', sector: 'Medien', p0: 90, vol: 0.05, mu: 0.0025, div: 0, about: 'Musik-Streaming. Zahlt keine Dividende.' },
  { id: 'adi', n: 'Adidas', i: 'A', c: '#3D4A5C', sector: 'Sport', p0: 120, vol: 0.04, mu: 0.0015, div: 0.015, about: 'Sportschuhe und Sportkleidung.' },
  { id: 'coc', n: 'Coca-Cola', i: 'C', c: '#F2994A', sector: 'Konsum', p0: 55, vol: 0.02, mu: 0.001, div: 0.03, about: 'Getränke. Ruhig und zahlt oft Dividende.' },
  { id: 'app', n: 'Apple', i: 'Ap', c: '#8B5CF6', sector: 'Tech', p0: 180, vol: 0.035, mu: 0.002, div: 0.005, about: 'Handys und Computer.' },
  { id: 'etf', n: 'Welt-ETF', i: 'W', c: '#2F80ED', sector: 'ETF', p0: 100, vol: 0.02, mu: 0.0018, div: 0, about: 'Ein Paket aus vielen Firmen weltweit. Streuung ist schon drin.' },
];

export const SC: Scenario[] = [
  { id: 'ruhig', name: 'Ruhiger Start', icon: 'leaf', risk: 'Ruhig', riskC: '#1F9D6B', blurb: 'Ruhiger Markt, kleine Ausschläge. Gut zum Üben.', capital: 1000, volX: 0.7, shockX: 0.8, mu1: 0.002, mu2: 0.002 },
  { id: 'mutig', name: 'Wilde Kurse', icon: 'flash', risk: 'Riskant', riskC: '#EF5A45', blurb: 'Hier springen die Kurse stark: große Chancen und große Verluste.', capital: 500, volX: 1.7, shockX: 1.5, mu1: 0.003, mu2: 0.003 },
  {
    id: 'krise', name: 'Börsen-Krise', icon: 'rainy', risk: 'Stürmisch', riskC: '#E8A100', blurb: 'Der Markt startet mit Panik. Schaffst du es, ruhig zu bleiben?',
    capital: 2000, volX: 1.2, shockX: 1, mu1: -0.008, mu2: 0.006,
    fixed: [{ w: 3, text: 'Börsen-Panik: Alle verkaufen!', icon: 'alert-circle', sectors: 'ALL', shock: -0.09 }],
  },
  {
    id: 'klumpen', name: 'Alles auf Nintendo', icon: 'game-controller', risk: 'Lernfall', riskC: '#8B5CF6', blurb: 'Du startest mit fast allem in einer Firma. Kannst du das Risiko verteilen?',
    capital: 1000, volX: 1, shockX: 1, mu1: 0.002, mu2: 0.002, preset: { nin: 800 },
    fixed: [{ w: 6, text: 'Neue Konsole floppt: Fans sind enttäuscht', icon: 'trending-down', sectors: ['Gaming'], shock: -0.15 }],
  },
];

// Nachrichten, die zufällig im Jahr auftauchen
const POOL = [
  { text: 'Neue Konsole begeistert die Fans', icon: 'game-controller', sectors: ['Gaming'], shock: 0.09 },
  { text: 'Wichtiges Spiel wird verschoben', icon: 'game-controller', sectors: ['Gaming'], shock: -0.08 },
  { text: 'Spotify meldet Nutzerrekord', icon: 'musical-notes', sectors: ['Medien'], shock: 0.08 },
  { text: 'Lieferprobleme bei Sportmode', icon: 'shirt', sectors: ['Sport'], shock: -0.07 },
  { text: 'Sport-Hype: Trikots verkaufen sich super', icon: 'shirt', sectors: ['Sport'], shock: 0.07 },
  { text: 'Heißer Sommer: Getränke sind gefragt', icon: 'sunny', sectors: ['Konsum'], shock: 0.05 },
  { text: 'Neues Handy kommt richtig gut an', icon: 'phone-portrait', sectors: ['Tech'], shock: 0.07 },
  { text: 'Chip-Mangel bremst die Tech-Firmen', icon: 'hardware-chip', sectors: ['Tech'], shock: -0.06 },
  { text: 'Zinsen steigen: Tech und Medien fallen', icon: 'trending-down', sectors: ['Tech', 'Medien'], shock: -0.05 },
  { text: 'Die Wirtschaft boomt', icon: 'trending-up', sectors: 'ALL' as const, shock: 0.04 },
  { text: 'Börsen-Panik: Alle verkaufen', icon: 'alert-circle', sectors: 'ALL' as const, shock: -0.08 },
  { text: 'Entspannung an den Märkten', icon: 'sunny', sectors: 'ALL' as const, shock: 0.05 },
];

// ---------- Formatierung ----------
export const fmt = (x: number) => {
  if (Math.abs(x) < 0.005) x = 0;
  const [a, b] = Math.abs(x).toFixed(2).split('.');
  return (x < 0 ? '-' : '') + a.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + b + '\u00A0€';
};
export const pc = (x: number, sign = true) => (sign && x > 0.00049 ? '+' : '') + (x * 100).toFixed(1).replace('.', ',') + '\u00A0%';
const r2 = (x: number) => Math.round(x * 100) / 100;

// ---------- Zufall mit Startwert (gleicher Startwert = gleicher Ablauf) ----------
function rnd(st: { r: number }) {
  st.r = (st.r + 0x6d2b79f5) >>> 0;
  let t = st.r;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const gauss = (st: { r: number }) => Math.sqrt(-2 * Math.log(1 - rnd(st))) * Math.cos(2 * Math.PI * rnd(st));

// ---------- Kennzahlen ----------
export const val = (d: Depot, id: string) => (d.pos[id] ? d.pos[id].sh * d.px[id] : 0);
export const invested = (d: Depot) => STOCKS.reduce((t, s) => t + val(d, s.id), 0);
export const total = (d: Depot) => d.cash + invested(d);
export const gain = (d: Depot, id: string) => {
  const v = val(d, id), c = d.pos[id] ? d.pos[id].cost : 0;
  return { eur: v - c, pct: c > 0 ? (v - c) / c : 0 };
};
export const weekly = (d: Depot, id: string) => {
  const h = d.ph[id];
  return h.length > 1 ? h[h.length - 1] / h[h.length - 2] - 1 : 0;
};
export const alloc = (d: Depot) =>
  [{ id: 'cash', n: 'Frei', c: '#9AA69F', v: d.cash }, ...STOCKS.map((s) => ({ id: s.id, n: s.n, c: s.c, v: val(d, s.id) }))].filter((a) => a.v > 0.005);

// Wie gut ist das angelegte Geld verteilt? Für den Tipp unter der Aufteilung und für das Ergebnis am Ende des Jahres.
// schief = mehrere Werte, aber der größte macht mehr als 60 % aus. Dann hilft die Streuung kaum.
// zwei = halb und halb in zwei einzelnen Firmen. Besser als eine, aber noch keine starke Streuung.
export type SpreadKind = 'leer' | 'eine' | 'schief' | 'zwei' | 'etf' | 'gut';
export function spread(d: Depot): { kind: SpreadKind; top: string } {
  const list = STOCKS.map((s) => ({ s, v: val(d, s.id) })).filter((x) => x.v > 0.005).sort((a, b) => b.v - a.v);
  if (!list.length) return { kind: 'leer', top: '' };
  const { s, v } = list[0], most = v / invested(d) > 0.6;
  return { kind: most && s.id === 'etf' ? 'etf' : list.length === 1 ? 'eine' : most ? 'schief' : list.length === 2 && !d.pos.etf ? 'zwei' : 'gut', top: s.n };
}

// ---------- Neues Spiel ----------
export function newGame(scId: string, seed: number = Date.now()): Depot {
  const sc = SC.find((x) => x.id === scId) || SC[0];
  const rs = { r: seed >>> 0 };
  const ev: Ev[] = (sc.fixed || []).map((e) => ({ ...e }));
  const used = new Set(ev.map((e) => e.w));
  const want = ev.length + 6;
  while (ev.length < want) {
    const w = 3 + Math.floor(rnd(rs) * 48);
    if (used.has(w)) continue;
    used.add(w);
    const p = POOL[Math.floor(rnd(rs) * POOL.length)];
    ev.push({ w, text: p.text, icon: p.icon, sectors: p.sectors, shock: p.shock * sc.shockX });
  }
  ev.sort((a, b) => a.w - b.w);
  const px: Record<string, number> = {}, ph: Record<string, number[]> = {}, pos: Record<string, Pos> = {};
  let cash = sc.capital;
  for (const s of STOCKS) {
    px[s.id] = s.p0; ph[s.id] = [s.p0];
    const eur = sc.preset ? sc.preset[s.id] : 0;
    if (eur) { pos[s.id] = { sh: eur / s.p0, cost: eur }; cash -= eur; }
  }
  return { sc: sc.id, w: 0, cash: r2(cash), start: sc.capital, pos, px, ph, vh: [sc.capital], tx: [], log: [], ev, rs: rs.r, real: 0, divs: 0 };
}

// ---------- Eine Woche weiter ----------
export function step(d: Depot): { d: Depot; ev: Ev[] } {
  const sc = SC.find((x) => x.id === d.sc) || SC[0];
  const w = d.w + 1, rs = { r: d.rs };
  const mood = w <= 26 ? sc.mu1 : sc.mu2; // Marktstimmung: erste und zweite Jahreshälfte
  const evs = d.ev.filter((e) => e.w === w);
  const px = { ...d.px }, ph = { ...d.ph };
  for (const s of STOCKS) {
    const vol = s.vol * sc.volX;
    let p = px[s.id] * Math.exp(s.mu + mood - 0.5 * vol * vol + vol * gauss(rs)); // zufällige Bewegung
    for (const e of evs) {
      const k = e.sectors === 'ALL' || e.sectors.includes(s.sector) ? 1 : s.sector === 'ETF' ? 0.25 : 0; // ETF spürt Branchen-News nur wenig
      p *= 1 + e.shock * k;
    }
    p = Math.max(1, r2(p));
    px[s.id] = p; ph[s.id] = [...d.ph[s.id], p];
  }
  // Dividende alle 13 Wochen (ein Viertel der Jahres-Dividende)
  const tx = [...d.tx];
  let cash = d.cash, divs = d.divs;
  if (w % 13 === 0) {
    for (const s of STOCKS) {
      const pos = d.pos[s.id];
      if (!pos || s.div <= 0) continue;
      const eur = r2((pos.sh * px[s.id] * s.div) / 4);
      if (eur >= 0.01) { cash = r2(cash + eur); divs = r2(divs + eur); tx.push({ w, t: 'div', id: s.id, eur, sh: pos.sh, px: px[s.id] }); }
    }
  }
  const log = [...d.log, ...evs.map((e) => ({ w, text: e.text, icon: e.icon, up: e.shock >= 0 }))];
  const nd: Depot = { ...d, w, px, ph, cash, divs, tx, log, rs: rs.r };
  nd.vh = [...d.vh, total(nd)];
  return { d: nd, ev: evs };
}

// untilNews = true: weiterspielen, bis eine Nachricht kommt (oder das Jahr endet)
export function advance(d: Depot, untilNews: boolean): Depot {
  let cur = d;
  while (cur.w < WEEKS) {
    const r = step(cur);
    cur = r.d;
    if (!untilNews || r.ev.length) break;
  }
  return cur;
}

// ---------- Kaufen und Verkaufen (mit Prüfung) ----------
export function buy(d: Depot, id: string, eur: number): Res {
  eur = r2(eur);
  if (!(eur >= 1)) return { ok: false, err: 'Mindestens 1 € kaufen.' };
  if (eur > d.cash + 1e-9) return { ok: false, err: 'Zu wenig Geld: Nur ' + fmt(d.cash) + ' sind frei.' };
  const px = d.px[id], sh = eur / px, old = d.pos[id] || { sh: 0, cost: 0 };
  return {
    ok: true,
    d: { ...d, cash: r2(d.cash - eur), pos: { ...d.pos, [id]: { sh: old.sh + sh, cost: old.cost + eur } }, tx: [...d.tx, { w: d.w, t: 'buy', id, eur, sh, px }] },
  };
}

export function sell(d: Depot, id: string, eur: number): Res {
  const pos = d.pos[id];
  if (!pos) return { ok: false, err: 'Du besitzt diese Aktie nicht.' };
  const v = pos.sh * d.px[id];
  eur = r2(eur);
  if (!(eur >= 1)) return { ok: false, err: 'Mindestens 1 € verkaufen.' };
  if (eur > v + 0.005) return { ok: false, err: 'So viel ist nicht im Depot: Nur ' + fmt(v) + '.' };
  const all = eur >= v - 0.005;
  const sh = all ? pos.sh : eur / d.px[id];
  const out = all ? r2(v) : eur;
  const costPart = pos.cost * (sh / pos.sh);
  const pos2 = { ...d.pos };
  if (all) delete pos2[id]; else pos2[id] = { sh: pos.sh - sh, cost: pos.cost - costPart };
  return {
    ok: true,
    d: { ...d, cash: r2(d.cash + out), pos: pos2, real: r2(d.real + out - costPart), tx: [...d.tx, { w: d.w, t: 'sell', id, eur: out, sh, px: d.px[id] }] },
  };
}
