// Kapitel und Lernpfad. Nur Rechnen, nichts Sichtbares.
// Jede Lektion gehört per ID zu einem Kapitel. Meilensteine (Schatztruhe, Boss-Fight) stehen "nach" einer Lektion.
// Neues Kapitel oder neuer Meilenstein: in CHAPTERS einen Block ergänzen. Lektionen ohne Kapitel landen automatisch im letzten Kapitel.
// Boss-Fights stehen am Ende jedes dritten Kapitels (nach seiner letzten Lektion) und fragen nur diese drei Kapitel ab.
// Die übrigen Kapitel haben eine Schatztruhe.
export type Mile = { id: string; kind: 'chest' | 'boss'; after: string; coins?: number };
// color, edge = die Farben im Original, mit einem Theme aus dem Shop kommen sie aus lib/themes.ts (chapterColor). ink = Schrift darauf
export type Chapter = { id: string; n: string; sub: string; icon: string; color: string; edge: string; ink?: string; lessons: string[]; miles: Mile[] };

export const CHAPTERS: Chapter[] = [
  {
    id: 'k1', n: 'Erste Schritte', sub: 'Inflation, Aktien und Börse', icon: 'rocket', color: '#1F9D6B', edge: '#187A53',
    lessons: ['inflation', 'aktie', 'boerse'],
    miles: [{ id: 'k1-kiste', kind: 'chest', after: 'aktie', coins: 15 }],
  },
  {
    id: 'k2', n: 'Kurse lesen', sub: 'Charts, Gewinn und Risiko', icon: 'stats-chart', color: '#2F80ED', edge: '#2463B8',
    lessons: ['chart', 'wege', 'risiko'],
    miles: [{ id: 'k2-kiste', kind: 'chest', after: 'risiko', coins: 20 }],
  },
  {
    id: 'k3', n: 'ETF und Sparplan', sub: 'Streuen, Zinsen und regelmäßig anlegen', icon: 'layers', color: '#8B5CF6', edge: '#6C47BF',
    lessons: ['etf', 'zins', 'panik', 'sparplan'],
    miles: [{ id: 'k3-kiste', kind: 'chest', after: 'panik', coins: 25 }, { id: 'k3-boss', kind: 'boss', after: 'sparplan' }],
  },
  {
    id: 'k4', n: 'So funktioniert Handel', sub: 'Orders, Handelszeiten und Kosten', icon: 'swap-horizontal', color: '#F59E0B', edge: '#BF7B08',
    lessons: ['orderarten', 'handelszeiten', 'liquiditaet', 'gebuehren'],
    miles: [{ id: 'k4-kiste', kind: 'chest', after: 'liquiditaet', coins: 30 }],
  },
  {
    id: 'k5', n: 'Fonds und Indizes', sub: 'Index, Factsheet, aktiv oder passiv', icon: 'pie-chart', color: '#EC4899', edge: '#B83877',
    lessons: ['index', 'factsheet', 'thesaurierend', 'aktivfond'],
    miles: [{ id: 'k5-kiste', kind: 'chest', after: 'thesaurierend', coins: 30 }],
  },
  {
    id: 'k6', n: 'Streuung und Portfolio', sub: 'Risiko verteilen, Gleichgewicht halten', icon: 'shield-checkmark', color: '#14B8A6', edge: '#0F8F81',
    lessons: ['streuung', 'korrelation', 'rebalance'],
    miles: [{ id: 'k6-kiste', kind: 'chest', after: 'korrelation', coins: 35 }, { id: 'k6-boss', kind: 'boss', after: 'rebalance' }],
  },
  {
    id: 'k7', n: 'Nachrichten und Schutz', sub: 'Quellen prüfen, Betrug erkennen', icon: 'newspaper', color: '#EF4444', edge: '#BA3535',
    lessons: ['schlagzeile', 'quellen', 'betrug', 'einlage'],
    miles: [{ id: 'k7-kiste', kind: 'chest', after: 'betrug', coins: 40 }],
  },
  {
    id: 'k8', n: 'Zinsen und Anleihen', sub: 'Kaufkraft, Puffer und feste Zinsen', icon: 'cash', color: '#0EA5E9', edge: '#0A80B5',
    lessons: ['realzins', 'notgroschen', 'anleihe', 'zinsrisiko'],
    miles: [{ id: 'k8-kiste', kind: 'chest', after: 'notgroschen', coins: 45 }],
  },
  {
    id: 'k9', n: 'Aktien genauer ansehen', sub: 'Arten, Kennzahlen und Berichte', icon: 'business', color: '#84CC16', edge: '#669F11',
    lessons: ['aktienarten', 'rueckkauf', 'kennzahlen', 'bericht'],
    miles: [{ id: 'k9-kiste', kind: 'chest', after: 'kennzahlen', coins: 50 }, { id: 'k9-boss', kind: 'boss', after: 'bericht' }],
  },
  {
    id: 'k10', n: 'Rendite und Zeit', sub: 'Rechnen mit Prozent, Reihenfolge und Betrag', icon: 'calculator', color: '#6366F1', edge: '#4D4FBB',
    lessons: ['renditerechnen', 'reihenfolge', 'betrag'],
    miles: [{ id: 'k10-kiste', kind: 'chest', after: 'reihenfolge', coins: 50 }],
  },
  {
    id: 'k11', n: 'Währungen und Sachwerte', sub: 'Wechselkurse, Immobilien, Rohstoffe', icon: 'earth', color: '#F97316', edge: '#C25911',
    lessons: ['wechselkurs', 'waehrungsrisiko', 'immobilie', 'rohstoff'],
    miles: [{ id: 'k11-kiste', kind: 'chest', after: 'waehrungsrisiko', coins: 55 }],
  },
  {
    id: 'k12', n: 'Krypto verstehen', sub: 'Blockchain, Wallet und Risiko', icon: 'logo-bitcoin', color: '#EAB308', edge: '#B68B06',
    lessons: ['blockchain', 'wallet', 'kryptorisiko', 'stablecoin'],
    miles: [{ id: 'k12-kiste', kind: 'chest', after: 'wallet', coins: 60 }, { id: 'k12-boss', kind: 'boss', after: 'stablecoin' }],
  },
  {
    id: 'k13', n: 'Kopf und Gefühle', sub: 'FOMO und Denkfehler erkennen', icon: 'bulb', color: '#D946EF', edge: '#A936BA',
    lessons: ['fomo', 'verzerrung'],
    miles: [{ id: 'k13-kiste', kind: 'chest', after: 'verzerrung', coins: 70 }],
  },
];

// Passt die Kapitel an die vorhandenen Lektionen an: Unbekannte IDs fliegen raus, neue Lektionen kommen ins letzte Kapitel.
export function buildChapters(ids: string[], base: Chapter[] = CHAPTERS): Chapter[] {
  const known = new Set(ids);
  const list = base
    .map((c) => ({ ...c, lessons: c.lessons.filter((id) => known.has(id)), miles: c.miles.filter((m) => known.has(m.after)) }))
    .filter((c) => c.lessons.length > 0);
  if (!list.length) return ids.length ? [{ id: 'k0', n: 'Lektionen', sub: 'Alle Lektionen', icon: 'book', color: '#1F9D6B', edge: '#157A52', lessons: ids, miles: [] }] : [];
  const used = new Set(list.flatMap((c) => c.lessons));
  const extra = ids.filter((id) => !used.has(id));
  if (extra.length) list[list.length - 1] = { ...list[list.length - 1], lessons: [...list[list.length - 1].lessons, ...extra] };
  return list;
}

// ---------- Zustand der Knoten ----------
export type LessonLike = { id: string; title: string; icon: string; min: number; xp: number; soon?: boolean };
// Alles, was der Pfad über deinen Stand wissen muss (kommt aus MainApp, der gespeicherte Stand bleibt unverändert)
export type PathCtx = {
  lessons: LessonLike[];
  isOpen: (k: number) => boolean;
  isDone: (id: string) => boolean;
  nextK: number; // Nummer der aktuellen Lektion, -1 = alles geschafft
  saved: (k: number) => { text: string; short: string; prog: number } | null; // gemerkter Stand in der Lektion
  claimed: string[]; // schon abgeholte Schatztruhen
  bossLabel?: (mileId: string) => string | null; // welche Kapitel ein Boss abfragt, zum Beispiel „Kapitel 1 bis 3“
};

// Kapitel eines Bosses: vom Kapitel nach dem vorigen Boss bis zu seinem eigenen (normalerweise drei)
export function bossScope(chs: Chapter[], mileId: string): { ids: string[]; label: string } | null {
  const idx = chs.findIndex((c) => c.miles.some((m) => m.id === mileId));
  if (idx < 0) return null;
  let prev = -1;
  for (let j = idx - 1; j >= 0; j--) if (chs[j].miles.some((m) => m.kind === 'boss')) { prev = j; break; }
  const list = chs.slice(prev + 1, idx + 1);
  return { ids: list.flatMap((c) => c.lessons), label: list.length > 1 ? 'Kapitel ' + (prev + 2) + ' bis ' + (idx + 1) : 'Kapitel ' + (idx + 1) };
}
export type NodeState = 'done' | 'current' | 'open' | 'locked' | 'soon' | 'ready' | 'claimed';
export type PNode = { key: string; kind: 'lesson' | 'chest' | 'boss'; state: NodeState; title: string; sub: string; short?: string; icon: string; k?: number; mile?: Mile; prog?: number }; // short = Kurzform von sub für die schmale Beschriftung im Pfad
export type ChapterStat = { done: number; total: number; open: boolean };

function mileNode(m: Mile, afterDone: boolean, claimed: string[], label?: string | null): PNode {
  if (m.kind === 'chest') {
    const got = claimed.includes(m.id);
    return {
      key: m.id, kind: 'chest', mile: m, icon: 'gift', title: 'Bonus-Schatztruhe',
      state: got ? 'claimed' : afterDone ? 'ready' : 'locked',
      sub: got ? 'Schon geöffnet' : afterDone ? '+' + (m.coins || 0) + ' Münzen abholen' : 'Noch gesperrt',
    };
  }
  return { key: m.id, kind: 'boss', mile: m, icon: 'skull', title: 'Boss-Fight', state: afterDone ? 'ready' : 'locked', sub: afterDone ? (label ? label + ' testen' : 'Teste dein Wissen') : label ? 'Prüft ' + label : 'Noch gesperrt' };
}

// Die Knoten eines Kapitels in der Reihenfolge des Pfads (Lektionen und Meilensteine gemischt)
export function buildNodes(ch: Chapter, c: PathCtx): PNode[] {
  const out: PNode[] = [];
  for (const id of ch.lessons) {
    const k = c.lessons.findIndex((l) => l.id === id);
    if (k < 0) continue;
    const l = c.lessons[k], open = c.isOpen(k), done = c.isDone(id), sv = open ? c.saved(k) : null;
    const state: NodeState = l.soon ? 'soon' : done ? 'done' : !open ? 'locked' : k === c.nextK ? 'current' : 'open';
    const sub = l.soon ? 'Kommt bald' : !open ? 'Zuerst: ' + (c.lessons[k - 1] ? c.lessons[k - 1].title : '') : sv ? sv.text : done ? 'Geschafft' : l.min + ' Min · +' + l.xp + ' XP';
    const short = state === 'locked' ? 'Noch gesperrt' : sv ? sv.short : sub; // beim Antippen steht der ganze Hinweis (sub) da
    out.push({ key: id, kind: 'lesson', state, title: l.title, sub, short, icon: l.icon, k, prog: sv ? sv.prog : 0 });
    for (const m of ch.miles) if (m.after === id) out.push(mileNode(m, done, c.claimed, m.kind === 'boss' && c.bossLabel ? c.bossLabel(m.id) : null));
  }
  return out;
}

export function chapterStats(ch: Chapter, c: PathCtx): ChapterStat {
  const ks = ch.lessons.map((id) => c.lessons.findIndex((l) => l.id === id)).filter((k) => k >= 0);
  return { done: ks.filter((k) => c.isDone(c.lessons[k].id)).length, total: ks.length, open: ks.some((k) => c.isOpen(k)) };
}

// In welchem Kapitel ist die aktuelle Lektion? (Alles geschafft = letztes Kapitel)
export function currentChapter(chs: Chapter[], lessons: { id: string }[], nextK: number): Chapter {
  const id = lessons[nextK] ? lessons[nextK].id : '';
  return chs.find((c) => c.lessons.includes(id)) || chs[chs.length - 1];
}

// Reihenfolge des Lernpfads (Kapitel für Kapitel). Danach richtet sich das Freischalten.
let _pk = '', _po: string[] = [];
export function pathOrder(ids: string[]): string[] {
  const key = ids.join(',');
  if (key !== _pk) { _pk = key; _po = buildChapters(ids).flatMap((c) => c.lessons); }
  return _po;
}

// Eine geschaffte Lektion bleibt immer offen. Sonst ist nur die erste Lektion des Pfads offen, jede weitere erst,
// wenn die Lektion davor im Pfad geschafft ist. Das gilt auch von Kapitel zu Kapitel.
// all = Entwickler-Schalter "Alle Lektionen freischalten"
export function unlocked(k: number, lessons: { id: string; soon?: boolean }[], isDone: (id: string) => boolean, all = false): boolean {
  const l = lessons[k];
  if (!l || l.soon) return false;
  if (all || isDone(l.id)) return true;
  const order = pathOrder(lessons.map((x) => x.id));
  const pos = order.indexOf(l.id);
  return pos <= 0 || isDone(order[pos - 1]);
}

// ---------- Form des Pfads ----------
export const GEO = { ROW: 164, BOX: 96, TOP: 4, CHIP: 150 }; // Zeilenhöhe, Knoten-Feld, Abstand oben, maximale Breite der Beschriftung
export const WAVE = [0, 0.6, 1, 0.6, 0, -0.6, -1, -0.6]; // Zickzack: so weit rutscht jeder Knoten nach links oder rechts (Anteil der Auslenkung)

// Maximale Auslenkung in Pixeln: Die Beschriftung darf nie über den Rand ragen
export const amplitude = (w: number) => Math.max(0, Math.min(90, w / 2 - GEO.CHIP / 2 - 6));

export type Pt = { x: number; y: number };
export function centers(n: number, w: number): Pt[] {
  const a = amplitude(w);
  return Array.from({ length: n }, (_, i) => ({ x: w / 2 + a * WAVE[i % WAVE.length], y: i * GEO.ROW + GEO.TOP + GEO.BOX / 2 }));
}

// Weiche S-Kurve von einem Knoten zum nächsten (SVG-Pfad)
const r1 = (x: number) => Math.round(x * 10) / 10;
export function curve(p: Pt, q: Pt): string {
  const m = (p.y + q.y) / 2;
  return 'M' + r1(p.x) + ' ' + r1(p.y) + ' C' + r1(p.x) + ' ' + r1(m) + ' ' + r1(q.x) + ' ' + r1(m) + ' ' + r1(q.x) + ' ' + r1(q.y);
}
