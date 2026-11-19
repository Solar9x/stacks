// Kapitel und Lernpfad. Nur Rechnen, nichts Sichtbares.
// Jede Lektion gehört per ID zu einem Kapitel. Meilensteine (Schatztruhe, Boss-Fight) stehen "nach" einer Lektion.
// Neues Kapitel oder neuer Meilenstein: in CHAPTERS einen Block ergänzen. Lektionen ohne Kapitel landen automatisch im letzten Kapitel.
export type Mile = { id: string; kind: 'chest' | 'boss'; after: string; coins?: number };
export type Chapter = { id: string; n: string; sub: string; icon: string; color: string; edge: string; lessons: string[]; miles: Mile[] };

export const CHAPTERS: Chapter[] = [
  {
    id: 'k1', n: 'Preise und Aktien', sub: 'Anfänger', icon: 'rocket', color: '#1F9D6B', edge: '#157A52',
    lessons: ['inflation', 'aktie'],
    miles: [{ id: 'k1-kiste', kind: 'chest', after: 'aktie', coins: 15 }],
  },
  {
    id: 'k2', n: 'Börse und Chart', sub: 'Anfänger', icon: 'stats-chart', color: '#1F9D6B', edge: '#157A52',
    lessons: ['boerse', 'chart'],
    miles: [{ id: 'k1-boss', kind: 'boss', after: 'chart' }],
  },
  {
    id: 'k3', n: 'Risiko verstehen', sub: 'Anfänger', icon: 'shield-checkmark', color: '#2F80ED', edge: '#1F5FB8',
    lessons: ['wege', 'risiko'],
    miles: [{ id: 'k2-kiste', kind: 'chest', after: 'risiko', coins: 20 }],
  },
  {
    id: 'k4', n: 'ETF und Zinsen', sub: 'Anfänger', icon: 'layers', color: '#2F80ED', edge: '#1F5FB8',
    lessons: ['etf', 'zins'],
    miles: [{ id: 'k2-boss', kind: 'boss', after: 'etf' }],
  },
  {
    id: 'k5', n: 'Ruhe und Sparplan', sub: 'Anfänger', icon: 'trophy', color: '#8B5CF6', edge: '#6A3FD0',
    lessons: ['panik', 'sparplan'],
    miles: [{ id: 'k3-kiste', kind: 'chest', after: 'panik', coins: 25 }, { id: 'k3-boss', kind: 'boss', after: 'sparplan' }],
  },
  {
    id: 'm1', n: 'Orders und Kosten', sub: 'Mittelstufe', icon: 'swap-horizontal', color: '#1F9D6B', edge: '#157A52',
    lessons: ['orderarten', 'gebuehren'],
    miles: [{ id: 'm1-boss', kind: 'boss', after: 'gebuehren' }],
  },
  {
    id: 'm2', n: 'Fonds lesen', sub: 'Mittelstufe', icon: 'document-text', color: '#1F9D6B', edge: '#157A52',
    lessons: ['factsheet', 'index'],
    miles: [{ id: 'm2-kiste', kind: 'chest', after: 'index', coins: 20 }],
  },
  {
    id: 'm3', n: 'Nachrichten und Streuung', sub: 'Mittelstufe', icon: 'newspaper', color: '#2F80ED', edge: '#1F5FB8',
    lessons: ['schlagzeile', 'streuung'],
    miles: [{ id: 'm3-boss', kind: 'boss', after: 'streuung' }],
  },
  {
    id: 'm4', n: 'Krypto-Grundlagen', sub: 'Mittelstufe', icon: 'link', color: '#2F80ED', edge: '#1F5FB8',
    lessons: ['blockchain', 'wallet'],
    miles: [{ id: 'm4-kiste', kind: 'chest', after: 'wallet', coins: 20 }],
  },
  {
    id: 'm5', n: 'Krypto-Risiken', sub: 'Mittelstufe', icon: 'warning', color: '#C47B2B', edge: '#8C5718',
    lessons: ['kryptorisiko', 'stablecoin'],
    miles: [{ id: 'm5-boss', kind: 'boss', after: 'stablecoin' }],
  },
  {
    id: 'a1', n: 'Berichte lesen', sub: 'Fortgeschritten', icon: 'calculator', color: '#8B5CF6', edge: '#6A3FD0',
    lessons: ['kennzahlen', 'bericht'],
    miles: [{ id: 'a1-boss', kind: 'boss', after: 'bericht' }],
  },
  {
    id: 'a2', n: 'Portfolio', sub: 'Fortgeschritten', icon: 'git-compare', color: '#8B5CF6', edge: '#6A3FD0',
    lessons: ['korrelation', 'rebalance'],
    miles: [{ id: 'a2-kiste', kind: 'chest', after: 'rebalance', coins: 30 }],
  },
  {
    id: 'a3', n: 'Quellen und Zeithorizont', sub: 'Fortgeschritten', icon: 'library', color: '#C47B2B', edge: '#8C5718',
    lessons: ['quellen', 'betrag'],
    miles: [{ id: 'a3-boss', kind: 'boss', after: 'betrag' }],
  },
  {
    id: 'b1', n: 'Kaufkraft und Puffer', sub: 'Aufbau', icon: 'wallet', color: '#1F9D6B', edge: '#157A52',
    lessons: ['realzins', 'notgroschen'],
    miles: [{ id: 'b1-kiste', kind: 'chest', after: 'notgroschen', coins: 20 }],
  },
  {
    id: 'b2', n: 'Anleihen', sub: 'Aufbau', icon: 'document-text', color: '#1F9D6B', edge: '#157A52',
    lessons: ['anleihe', 'zinsrisiko'],
    miles: [{ id: 'b2-boss', kind: 'boss', after: 'zinsrisiko' }],
  },
  {
    id: 'b3', n: 'Fonds im Detail', sub: 'Aufbau', icon: 'layers', color: '#2F80ED', edge: '#1F5FB8',
    lessons: ['thesaurierend', 'aktivfond'],
    miles: [{ id: 'b3-kiste', kind: 'chest', after: 'aktivfond', coins: 25 }],
  },
  {
    id: 'b4', n: 'Aktien im Detail', sub: 'Aufbau', icon: 'git-compare', color: '#2F80ED', edge: '#1F5FB8',
    lessons: ['aktienarten', 'rueckkauf'],
    miles: [{ id: 'b4-boss', kind: 'boss', after: 'rueckkauf' }],
  },
  {
    id: 'b5', n: 'Währungen', sub: 'Aufbau', icon: 'swap-horizontal', color: '#8B5CF6', edge: '#6A3FD0',
    lessons: ['wechselkurs', 'waehrungsrisiko'],
    miles: [{ id: 'b5-kiste', kind: 'chest', after: 'waehrungsrisiko', coins: 25 }],
  },
  {
    id: 'b6', n: 'Kopf und Muster', sub: 'Aufbau', icon: 'eye', color: '#8B5CF6', edge: '#6A3FD0',
    lessons: ['fomo', 'verzerrung'],
    miles: [{ id: 'b6-boss', kind: 'boss', after: 'verzerrung' }],
  },
  {
    id: 'b7', n: 'Schutz und Betrug', sub: 'Aufbau', icon: 'warning', color: '#C47B2B', edge: '#8C5718',
    lessons: ['betrug', 'einlage'],
    miles: [{ id: 'b7-kiste', kind: 'chest', after: 'einlage', coins: 30 }],
  },
  {
    id: 'b8', n: 'Rendite rechnen', sub: 'Aufbau', icon: 'calculator', color: '#C47B2B', edge: '#8C5718',
    lessons: ['renditerechnen', 'reihenfolge'],
    miles: [{ id: 'b8-boss', kind: 'boss', after: 'reihenfolge' }],
  },
  {
    id: 'b9', n: 'Handel', sub: 'Aufbau', icon: 'time', color: '#1F9D6B', edge: '#157A52',
    lessons: ['handelszeiten', 'liquiditaet'],
    miles: [{ id: 'b9-kiste', kind: 'chest', after: 'liquiditaet', coins: 25 }],
  },
  {
    id: 'b10', n: 'Sachwerte', sub: 'Aufbau', icon: 'business', color: '#2F80ED', edge: '#1F5FB8',
    lessons: ['immobilie', 'rohstoff'],
    miles: [{ id: 'b10-boss', kind: 'boss', after: 'rohstoff' }],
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
  saved: (k: number) => { text: string; prog: number } | null; // gemerkter Stand in der Lektion
  claimed: string[]; // schon abgeholte Schatztruhen
};
export type NodeState = 'done' | 'current' | 'open' | 'locked' | 'soon' | 'ready' | 'claimed';
export type PNode = { key: string; kind: 'lesson' | 'chest' | 'boss'; state: NodeState; title: string; sub: string; icon: string; k?: number; mile?: Mile; prog?: number };
export type ChapterStat = { done: number; total: number; open: boolean };

function mileNode(m: Mile, afterDone: boolean, claimed: string[]): PNode {
  if (m.kind === 'chest') {
    const got = claimed.includes(m.id);
    return {
      key: m.id, kind: 'chest', mile: m, icon: 'gift', title: 'Bonus-Schatztruhe',
      state: got ? 'claimed' : afterDone ? 'ready' : 'locked',
      sub: got ? 'Schon geöffnet' : afterDone ? '+' + (m.coins || 0) + ' Münzen abholen' : 'Noch gesperrt',
    };
  }
  return { key: m.id, kind: 'boss', mile: m, icon: 'skull', title: 'Boss-Fight', state: afterDone ? 'ready' : 'locked', sub: afterDone ? 'Teste dein Wissen' : 'Noch gesperrt' };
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
    out.push({ key: id, kind: 'lesson', state, title: l.title, sub, icon: l.icon, k, prog: sv ? sv.prog : 0 });
    for (const m of ch.miles) if (m.after === id) out.push(mileNode(m, done, c.claimed));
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

// ---------- Freischalten (streng der Reihe nach) ----------
// Eine geschaffte Lektion bleibt immer offen. Sonst ist nur die erste Lektion offen, jede weitere erst,
// wenn die Lektion davor geschafft ist. Das gilt auch von Kapitel zu Kapitel. XP schalten nichts mehr frei.
// all = Entwickler-Schalter "Alle Lektionen freischalten"
export function unlocked(k: number, lessons: { id: string; soon?: boolean }[], isDone: (id: string) => boolean, all = false): boolean {
  const l = lessons[k];
  if (!l || l.soon) return false;
  return all || isDone(l.id) || k === 0 || isDone(lessons[k - 1].id);
}

// ---------- Form des Pfads ----------
export const GEO = { ROW: 150, BOX: 96, TOP: 4, CHIP: 150 }; // Zeilenhöhe, Knoten-Feld, Abstand oben, maximale Breite der Beschriftung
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
