// Zeitreise: Missionen, in denen du in einer Minute erlebst, was an der Börse sonst Monate oder Jahre dauert.
// Nur Rechnen, nichts Sichtbares. Wird von der App (components/TimeTravel.tsx) und vom Server (Belohnung) genutzt.
//
// Jede Mission gehört zu einer Lektion und wird mit ihr freigeschaltet. Sie erzählt eine kurze Geschichte,
// an einer spannenden Stelle triffst du eine Entscheidung, dann spult die Zeitmaschine vor.
// Pro Entscheidung gibt es einen Versuch. Passt die Wahl nicht zur Lektion, kostet das ein Leben (lib/hearts.ts)
// und die passende Wahl wird gezeigt. Danach geht die Reise mit deiner eigenen Wahl weiter, damit du die Folgen siehst.
// Am Ende gibt es 1 bis 3 Sterne: nicht für Glück oder Gewinn, sondern dafür, ob deine Entscheidung zur Lektion passt.
// Unterwegs hält die Zeitmaschine bei jeder Nachricht kurz an und erklärt in einem Satz, was sie bedeutet (Mark.why).
// Steckt nach deiner Wahl alles in einer Firma (Choice.one), zeigt die Reise den Klumpenrisiko-Hinweis ONE_CARD.
// Die Auswertung bleibt schlank: Ergebnis, Dividenden-Hinweis (div) und ein Merksatz (takeaway).
// Alle Kurse sind ausgedacht. Keine Anlageberatung, keine Gewinnversprechen.

// Antworten haben absichtlich keine eigene Farbe: Vor der Wahl sehen alle gleich aus, sonst verrät die Farbe die Lösung.
export type Choice = { id: string; t: string; sub: string; icon: string; one?: boolean }; // one = alles steckt in einer einzigen Firma
export type Decision = { id: string; at: number; title: string; text: string; icon: string; choices: Choice[]; why: string }; // why = warum die Lösung zur Lektion passt
export type Mark = { at: number; text: string; icon: string; up: boolean; why?: string }; // why = was die Nachricht bedeutet, in einem Satz
// v = Wert deines Geldes pro Schritt, paid = selbst eingezahlt (nur bei Spar-Missionen), marks = Nachrichten
export type Run = { v: number[]; paid?: number[]; marks: Mark[] };
export type Picks = Record<string, string>;
export type Mission = {
  id: string; n: string; icon: string; c: [string, string]; lesson: string;
  unit: 'Woche' | 'Monat' | 'Jahr'; steps: number; label?: (i: number) => string;
  pitch: string; story: string[]; goal: string; setup: string;
  decisions: Decision[];
  run: (p: Picks) => Run;
  stars: (p: Picks) => 1 | 2 | 3;
  verdict: (p: Picks) => string;
  takeaway: string; // der Merksatz
  div: string; // Dividenden-Hinweis in der Auswertung, ein bis zwei kurze Sätze
  compare: string; // die Entscheidung, die in der Auswertung „Was wäre wenn?“ verglichen wird
  note?: string; // Hinweis unter dem Ergebnis
  // Vergleichslinie nach der Entscheidung (gestrichelt im Kurs-Bild), zum Beispiel der Markt, während dein Geld schon verkauft ist
  ghost?: (p: Picks) => { pick: Picks; label: string } | null;
};

// ---------- Kursverläufe ----------
// Zufall mit festem Startwert: Gleiche Mission, gleiche Kurse. So kann man Entscheidungen fair vergleichen.
function rng(seed: number) {
  let r = seed >>> 0;
  return () => {
    r = (r + 0x6d2b79f5) >>> 0;
    let t = r;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Verlauf durch feste Punkte [Schritt, Kurs]. Dazwischen etwas Zufall, der an den Punkten wieder genau aufgeht.
export function path(keys: [number, number][], steps: number, vol: number, seed: number): number[] {
  const rnd = rng(seed);
  const out: number[] = [];
  for (let k = 0; k < keys.length - 1; k++) {
    const [a, pa] = keys[k], [b, pb] = keys[k + 1];
    const n = b - a;
    const walk = [0];
    for (let i = 1; i <= n; i++) walk.push(walk[i - 1] + (rnd() + rnd() + rnd() - 1.5) * vol);
    for (let i = k === 0 ? 0 : 1; i <= n; i++) {
      const t = i / n;
      const noise = walk[i] - t * walk[n]; // am Ende jedes Abschnitts wieder null
      out.push(Math.exp(Math.log(pa) + t * (Math.log(pb) - Math.log(pa)) + noise));
    }
  }
  while (out.length <= steps) out.push(out[out.length - 1]);
  return out.slice(0, steps + 1);
}
const r2 = (x: number) => Math.round(x * 100) / 100;
// ganze Euro mit Tausenderpunkt (ohne Intl, damit es auf jedem Handy gleich aussieht)
export const eur = (x: number) => (x < 0 ? '-' : '') + String(Math.round(Math.abs(x))).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' €';
const pick = (p: Picks, id: string, fallback: string) => p[id] || fallback;
// tiefster Rückgang vom bisherigen Höchststand
export const maxDrop = (v: number[]) => { let hi = v[0], dd = 0; for (const x of v) { hi = Math.max(hi, x); dd = Math.min(dd, x / hi - 1); } return dd; };

// ---------- Die Missionen ----------
const W52 = (i: number) => 'Woche ' + i;

// 1. Dein erstes Börsenjahr (nach „Was ist eine Aktie?“)
const game = path([[0, 1], [10, 1.18], [22, 0.84], [36, 1.04], [52, 1.12]], 52, 0.045, 11);
const drink = path([[0, 1], [20, 1.03], [34, 0.98], [52, 1.06]], 52, 0.014, 12);
const START: Mission = {
  id: 'start', n: 'Dein erstes Börsenjahr', icon: 'rocket', c: ['#2F80ED', '#1B2A4A'], lesson: 'aktie',
  unit: 'Woche', steps: 52, label: W52,
  pitch: 'Erlebe ein ganzes Jahr an der Börse in einer Minute.',
  story: ['Du hast 1.000 € Spielgeld.', 'Die Zeitmaschine spult ein ganzes Jahr vor, Woche für Woche.', 'Du siehst live, wie dein Geld schwankt.'],
  goal: 'Kurse gehen rauf und runter. Wer sein Geld verteilt, den trifft eine einzelne Firma nicht so hart.',
  setup: '1.000 € Spielgeld',
  decisions: [{
    id: 'buy', at: 0, title: 'Worin steckst du dein Geld?', text: 'Such die Wahl, bei der dich ein schlechtes Jahr einer einzelnen Firma am wenigsten trifft.', icon: 'cart',
    why: 'Halb und halb verteilt das Risiko: Läuft es bei einer Firma schlecht, kann die andere das abfedern.',
    choices: [
      { id: 'game', t: 'Alles in eine Gaming-Firma', sub: 'Spannend, aber wild', icon: 'game-controller', one: true },
      { id: 'drink', t: 'Alles in eine Getränke-Firma', sub: 'Eher ruhig', icon: 'water', one: true },
      { id: 'mix', t: 'Halb und halb', sub: 'Auf beide verteilen', icon: 'pie-chart' },
    ],
  }],
  run: (p) => {
    const b = pick(p, 'buy', 'mix');
    const v = game.map((g, i) => r2(1000 * (b === 'game' ? g : b === 'drink' ? drink[i] : (g + drink[i]) / 2)));
    return { v, marks: [
      { at: 10, text: 'Neues Spiel wird ein Hit', icon: 'game-controller', up: true, why: 'Gute Nachrichten über eine Firma lassen ihren Kurs oft steigen.' },
      { at: 22, text: 'Konsole verschoben: Gaming-Aktien fallen', icon: 'trending-down', up: false, why: 'Eine schlechte Nachricht trifft vor allem die Firmen, um die es geht.' },
      { at: 35, text: 'Heißer Sommer: Getränke sind gefragt', icon: 'sunny', up: true, why: 'Jede Firma hat eigene gute und schlechte Zeiten. Darum hilft Verteilen.' },
    ] };
  },
  stars: (p) => (pick(p, 'buy', 'mix') === 'mix' ? 3 : 2),
  verdict: (p) => {
    const b = pick(p, 'buy', 'mix'), r = START.run(p);
    const dd = maxDrop(r.v);
    if (b === 'game') return 'Wilde Fahrt! Zwischendurch lag dein Geld ' + Math.round(-dd * 100) + ' % unter dem Höchststand. Am Ende ist sogar am meisten übrig. Das war aber Glück, vorher konnte es niemand wissen.';
    if (b === 'drink') return 'Diesmal lief es ruhig. Aber alles hing an einer einzigen Firma: Hätte sie ein schlechtes Jahr gehabt, hätte dich nichts abgefedert.';
    return 'Klug verteilt: Als die Gaming-Aktie fiel, hat die Getränke-Firma dich abgefedert.';
  },
  takeaway: 'Ein Kurs läuft nie in einer geraden Linie. Verteilst du dein Geld auf mehrere Firmen, wird die Fahrt ruhiger.',
  div: 'Dividende heißt: Eine Firma zahlt dir einen Teil ihres Gewinns aus. Ruhige Firmen wie die Getränke-Firma machen das oft, sicher ist es aber nie.',
  compare: 'buy',
};

// 2. Alles auf eine Karte? (nach „Risiko und Streuung“)
const taxi = path([[0, 1], [12, 1.24], [20, 0.52], [52, 0.6]], 52, 0.04, 21);
const others = path([[0, 1], [26, 1.03], [52, 1.09]], 52, 0.018, 22);
const world = path([[0, 1], [20, 0.99], [52, 1.07]], 52, 0.012, 23);
const KORB: Mission = {
  id: 'korb', n: 'Alles auf eine Karte?', icon: 'basket', c: ['#8B5CF6', '#3A1C71'], lesson: 'risiko',
  unit: 'Woche', steps: 52, label: W52,
  pitch: 'Ein Hype, eine Entscheidung und ein Jahr, das alles zeigt.',
  story: ['Alle reden über die FlugTaxi AG: Taxis, die fliegen!', 'Du hast 1.000 € und entscheidest einmal am Anfang.', 'Dann spult die Zeitmaschine ein Jahr vor.'],
  goal: 'Streuung schützt dich davor, dass ein einzelner Flop alles mitreißt.',
  setup: '1.000 € Spielgeld',
  decisions: [{
    id: 'buy', at: 0, title: 'Wie legst du die 1.000 € an?', text: 'Die FlugTaxi AG ist gerade in aller Munde.', icon: 'airplane',
    why: 'Verteilst du dein Geld auf mehrere Firmen, kann ein einzelner Flop nicht alles mitreißen.',
    choices: [
      { id: 'one', t: 'Alles in die FlugTaxi AG', sub: 'Volles Risiko auf eine Firma', icon: 'airplane', one: true },
      { id: 'four', t: 'Auf 4 Firmen verteilen', sub: 'Eine davon ist die FlugTaxi AG', icon: 'grid' },
      { id: 'etf', t: 'Welt-ETF', sub: 'Über 1.000 Firmen auf einmal', icon: 'earth' },
    ],
  }],
  run: (p) => {
    const b = pick(p, 'buy', 'etf');
    const v = taxi.map((t, i) => r2(1000 * (b === 'one' ? t : b === 'four' ? 0.25 * t + 0.75 * others[i] : world[i])));
    return { v, marks: [
      { at: 8, text: 'FlugTaxi zeigt den ersten Prototyp', icon: 'airplane', up: true, why: 'Ein Hype treibt den Kurs hoch, obwohl die Firma noch nichts verdient.' },
      { at: 18, text: 'Rückruf! Die Flugtaxis bleiben am Boden', icon: 'warning', up: false, why: 'Ein einziger Rückschlag kann eine einzelne Firma hart treffen.' },
      { at: 40, text: 'Der Rest des Marktes läuft ruhig weiter', icon: 'sunny', up: true, why: 'Die anderen Firmen trifft der Flop kaum. Genau dafür ist Streuung da.' },
    ] };
  },
  stars: (p) => (pick(p, 'buy', 'etf') === 'one' ? 1 : 3),
  verdict: (p) => {
    const b = pick(p, 'buy', 'etf');
    if (b === 'one') return 'Autsch. Nach einem einzigen Rückruf fehlen dir am Ende ' + eur(1000 - KORB.run(p).v[52]) + '. Alles auf eine Karte ist riskant.';
    if (b === 'four') return 'Der Flop hat dich nur zu einem Viertel getroffen. Die anderen drei Firmen haben dich aufgefangen.';
    return 'Im Welt-ETF war die FlugTaxi AG nur ein winziger Teil. Der Rückruf ist kaum aufgefallen.';
  },
  takeaway: 'Streuung verteilt dein Geld auf viele Körbe. Ein einzelner Flop kann dann nicht mehr alles mitreißen. Eine Garantie ist sie aber nicht.',
  div: 'Die FlugTaxi AG macht noch keinen Gewinn, also zahlt sie auch keine Dividende. Ein Welt-ETF sammelt die Dividenden von vielen Firmen ein.',
  compare: 'buy',
  ghost: (p) => (pick(p, 'buy', 'etf') === 'etf' ? null : { pick: { buy: 'etf' }, label: 'Welt-ETF' }),
};

// 3. Der Zinseszins-Turbo (nach „Zinseszins“)
const ZINS = 0.05;
const SCHNEEBALL: Mission = {
  id: 'schneeball', n: 'Der Zinseszins-Turbo', icon: 'snow', c: ['#1F9D6B', '#0F5B43'], lesson: 'zins',
  unit: 'Jahr', steps: 30, label: (i) => 'Alter ' + (15 + i),
  pitch: 'Reise 30 Jahre in die Zukunft und sieh den Schneeball wachsen.',
  story: ['Du bist 15 und kannst 25 € im Monat zur Seite legen.', 'Im Beispiel wächst das Geld um 5 % pro Jahr. Echte Märkte schwanken, aber das Prinzip bleibt.', 'Die Zeitmaschine springt Jahr für Jahr, bis du 45 bist.'],
  goal: 'Beim Zinseszins zählt vor allem die Zeit.',
  setup: '25 € pro Monat · Beispiel: 5 % pro Jahr',
  decisions: [
    {
      id: 'start', at: 0, title: 'Wann fängst du an?', text: 'Du kannst jetzt loslegen oder erst später.', icon: 'time',
      why: 'Je früher du anfängst, desto mehr Jahre hat der Zinseszins zum Arbeiten.',
      choices: [
        { id: 'now', t: 'Jetzt, mit 15', sub: '25 € jeden Monat ab heute', icon: 'flash' },
        { id: 'later', t: 'Später, mit 25', sub: 'Erst mal das Leben genießen', icon: 'bed' },
      ],
    },
    {
      id: 'gains', at: 10, title: 'Du bist jetzt 25.', text: 'Dein Geld bringt jedes Jahr Erträge. Was machst du ab jetzt damit?', icon: 'cash',
      why: 'Bleiben die Erträge drin, bringen sie selbst wieder Erträge. Genau das ist der Zinseszins.',
      choices: [
        { id: 'keep', t: 'Drin lassen', sub: 'Die Erträge arbeiten weiter', icon: 'repeat' },
        { id: 'spend', t: 'Jedes Jahr auszahlen', sub: 'Und für Schönes ausgeben', icon: 'bag-handle' },
      ],
    },
  ],
  run: (p) => {
    const late = pick(p, 'start', 'now') === 'later', spend = pick(p, 'gains', 'keep') === 'spend';
    const v = [0], paid = [0];
    let bal = 0, inn = 0;
    for (let y = 1; y <= 30; y++) {
      const save = late && y <= 10 ? 0 : 300;
      const gain = bal * ZINS;
      bal += save + gain * (spend && y > 10 ? 0 : 1) + save * ZINS * 0.5; // Einzahlungen übers Jahr verteilt
      inn += save;
      v.push(r2(bal)); paid.push(inn);
    }
    return { v, paid, marks: [
      { at: 10, text: 'Du bist 25: Zeit für eine Entscheidung', icon: 'flag', up: true },
      { at: 20, text: 'Der Schneeball rollt immer schneller', icon: 'snow', up: true, why: 'Je mehr Geld schon da ist, desto mehr Erträge kommen jedes Jahr dazu.' },
    ] };
  },
  stars: (p) => {
    const now = pick(p, 'start', 'now') === 'now', keep = pick(p, 'gains', 'keep') === 'keep';
    return now && keep ? 3 : now || keep ? 2 : 1;
  },
  verdict: (p) => {
    const r = SCHNEEBALL.run(p), last = r.v[30], paid = r.paid![30];
    if (pick(p, 'gains', 'keep') === 'spend') {
      const out = r.v.slice(10, 30).reduce((t, x) => t + x * ZINS, 0); // ab 25 jedes Jahr ausgezahlt
      return 'Eingezahlt hast du ' + eur(paid) + ', am Ende sind ' + eur(last) + ' da. Deine Erträge hast du ab 25 ausgegeben, zusammen ' + eur(out) + '. Sie konnten nicht mehr mitwachsen.';
    }
    return 'Eingezahlt hast du ' + eur(paid) + '. Daraus wurden ' + eur(last) + '. Die Differenz von ' + eur(last - paid) + ' hat dein Geld selbst verdient.';
  },
  takeaway: 'Wer früh startet und Erträge drin lässt, gibt dem Schneeball mehr Jahre zum Rollen. Die letzten Jahre bringen dann am meisten.',
  div: 'Die 5 % im Beispiel sind Kursgewinne und Dividenden zusammen. Lässt du beides drin, wächst dein Schneeball schneller.',
  compare: 'start',
  note: 'Beispielrechnung mit festen 5 % pro Jahr. Echte Erträge schwanken und können auch negativ sein.',
};

// 4. Der Crash-Test (nach „Warum Panik teuer wird“)
const crash = path([[0, 1], [6, 1.02], [10, 0.82], [14, 0.7], [20, 0.74], [32, 0.88], [44, 0.98], [52, 1.06]], 52, 0.014, 41);
const CRASH: Mission = {
  id: 'crash', n: 'Der Crash-Test', icon: 'thunderstorm', c: ['#C23F2E', '#3A1020'], lesson: 'panik',
  unit: 'Woche', steps: 52, label: W52,
  pitch: 'Alles fällt. Behältst du die Nerven?',
  story: ['Deine 1.000 € stecken in einem Welt-ETF.', 'Plötzlich kommt eine Krise. Die Kurse rauschen nach unten.', 'Was machst du, wenn alles rot ist?'],
  goal: 'Ein Minus wird erst endgültig, wenn du verkaufst.',
  setup: '1.000 € im Welt-ETF · 200 € übrig auf dem Konto',
  decisions: [{
    id: 'move', at: 14, title: 'Dein ETF ist 30 % im Minus!', text: 'Die Nachrichten sind voller Angst. Freunde verkaufen.', icon: 'alert-circle',
    why: 'Das Minus wird erst durch den Verkauf endgültig. Wer vorher einen Plan macht, verkauft nicht aus Panik.',
    choices: [
      { id: 'sell', t: 'Alles verkaufen', sub: 'Raus, bevor es noch schlimmer wird', icon: 'exit' },
      { id: 'hold', t: 'Ruhig bleiben', sub: 'Ich bleibe bei meinem Plan', icon: 'shield-checkmark' },
      { id: 'add', t: 'Für 200 € nachkaufen', sub: 'Geld, das ich lange nicht brauche', icon: 'add-circle' },
    ],
  }],
  run: (p) => {
    const m = pick(p, 'move', 'hold');
    const sh = 1000 / crash[0], extra = 200 / crash[14];
    const v = crash.map((c, i) => {
      if (i < 14) return r2(200 + sh * c); // die 200 € auf dem Konto zählen mit
      if (m === 'sell') return r2(200 + sh * crash[14]);
      if (m === 'add') return r2((sh + extra) * c);
      return r2(200 + sh * c);
    });
    return { v, marks: [
      { at: 8, text: 'Krise! Die Börsen fallen weltweit', icon: 'thunderstorm', up: false, why: 'In einer Krise fallen fast alle Kurse gleichzeitig. Das gehört zur Börse dazu.' },
      { at: 13, text: 'Schlagzeilen voller Angst', icon: 'newspaper', up: false, why: 'Angst macht laut. Wer einen Plan hat, muss jetzt nichts überstürzen.' },
      { at: 30, text: 'Die Lage beruhigt sich', icon: 'partly-sunny', up: true, why: 'Krisen gehen oft vorbei. Wie lange das dauert, weiß vorher niemand.' },
      { at: 47, text: 'Der Markt hat sich erholt', icon: 'sunny', up: true, why: 'Wer dabei geblieben ist, hat die Erholung mitgenommen.' },
    ] };
  },
  stars: (p) => (pick(p, 'move', 'hold') === 'sell' ? 1 : 3),
  verdict: (p) => {
    const m = pick(p, 'move', 'hold');
    if (m === 'sell') return 'Du hast im Tief verkauft. Damit war der Verlust endgültig, und die Erholung danach hast du verpasst.';
    if (m === 'add') return 'Mutig und mit Plan: Du hast günstig nachgekauft, und zwar nur mit Geld, das du lange nicht brauchst.';
    return 'Starke Nerven! Du bist bei deinem Plan geblieben und hast die Erholung mitgenommen.';
  },
  takeaway: 'Wer in Panik verkauft, macht sein Minus endgültig. Darum vorher planen und nur Geld anlegen, das du lange nicht brauchst.',
  div: 'Auch in einer Krise zahlen viele Firmen weiter Dividende, manche kürzen sie aber. Wer verkauft, bekommt davon nichts mehr.',
  compare: 'move',
  ghost: (p) => (pick(p, 'move', 'hold') === 'hold' ? null : { pick: { move: 'hold' }, label: pick(p, 'move', 'hold') === 'sell' ? 'ohne Verkauf' : 'ohne Nachkauf' }),
  note: 'In dieser Zeitreise hat sich der Markt erholt. Das passiert oft, aber nicht immer und nicht immer so schnell.',
};

// 5. Sparplan im Auf und Ab (nach „Dein erster Sparplan“)
const plan = path([[0, 1], [4, 1.02], [7, 0.78], [12, 0.8], [18, 0.96], [24, 1.08]], 24, 0.02, 51);
const SPARPLAN: Mission = {
  id: 'sparplan', n: 'Sparplan im Auf und Ab', icon: 'repeat', c: ['#0CA678', '#1C7ED6'], lesson: 'sparplan',
  unit: 'Monat', steps: 24, label: (i) => 'Monat ' + i,
  pitch: 'Zwei Jahre Sparplan, mitten durch ein Kurstief.',
  story: ['Du sparst jeden Monat 25 € in einen ETF.', 'Nach ein paar Monaten fällt der Kurs deutlich.', 'Lässt du den Sparplan weiterlaufen?'],
  goal: 'Im Tief bekommst du für dieselben 25 € mehr Anteile.',
  setup: '25 € pro Monat in einen ETF',
  decisions: [{
    id: 'dip', at: 7, title: 'Der Kurs ist 22 % gefallen.', text: 'Dein Sparplan ist gerade im Minus.', icon: 'trending-down',
    why: 'Im Tief bekommst du für dieselben 25 € mehr Anteile. Wer pausiert, verpasst genau diese Monate.',
    choices: [
      { id: 'pause', t: 'Sparplan pausieren', sub: 'Erst weiter, wenn es wieder gut aussieht', icon: 'pause-circle' },
      { id: 'keep', t: 'Weiterlaufen lassen', sub: 'Jeden Monat 25 €, egal was passiert', icon: 'play-circle' },
    ],
  }],
  run: (p) => {
    const pause = pick(p, 'dip', 'keep') === 'pause';
    let sh = 0, inn = 0;
    const v = [0], paid = [0];
    for (let m = 1; m <= 24; m++) {
      const buy = !(pause && m > 7 && m < 18); // Pause gilt ab dem Monat nach der Entscheidung
      if (buy) { sh += 25 / plan[m - 1]; inn += 25; }
      v.push(r2(sh * plan[m])); paid.push(inn);
    }
    return { v, paid, marks: [
      { at: 6, text: 'Der Kurs fällt: Für 25 € gibt es jetzt mehr Anteile', icon: 'pricetag', up: false, why: 'Für einen Sparplan ist ein tiefer Kurs kein Grund zur Panik: Er kauft jetzt günstiger ein.' },
      { at: 17, text: 'Der Kurs erholt sich langsam', icon: 'trending-up', up: true, why: 'Die günstig gekauften Anteile sind jetzt wieder mehr wert.' },
    ] };
  },
  stars: (p) => (pick(p, 'dip', 'keep') === 'keep' ? 3 : 1),
  verdict: (p) => {
    const r = SPARPLAN.run(p), gain = r.v[24] - r.paid![24];
    return pick(p, 'dip', 'keep') === 'keep'
      ? 'Dein Sparplan hat im Tief günstig eingekauft. Plus am Ende: ' + eur(gain) + '.'
      : 'Du hast genau die günstigen Monate verpasst. Plus am Ende: ' + eur(gain) + '.';
  },
  takeaway: 'Ein Sparplan kauft bei tiefen Kursen automatisch mehr Anteile. Wer im Tief pausiert, verpasst genau die günstigen Monate.',
  div: 'Viele ETFs stecken Dividenden automatisch wieder in die Firmen im ETF. So arbeitet auch dieses Geld weiter für dich.',
  compare: 'dip',
  ghost: (p) => (pick(p, 'dip', 'keep') === 'keep' ? { pick: { dip: 'pause' }, label: 'mit Pause' } : { pick: { dip: 'keep' }, label: 'ohne Pause' }),
  note:'Ausgedachter Kursverlauf. Ob und wann sich ein Kurs erholt, weiß vorher niemand.',
};

// 6. Der Gebühren-Fresser (nach „Gebühren“)
const market20 = path([[0, 1], [20, Math.pow(1.06, 20)]], 20, 0.05, 61);
const GEBUEHREN: Mission = {
  id: 'gebuehren', n: 'Der Gebühren-Fresser', icon: 'receipt', c: ['#7C3AED', '#3A1C71'], lesson: 'gebuehren',
  unit: 'Jahr', steps: 20, label: (i) => 'Jahr ' + i,
  pitch: 'Zwei Fonds, gleiche Firmen, 20 Jahre. Wo bleibt mehr übrig?',
  story: ['Du legst 2.000 € für 20 Jahre an.', 'Zwei Fonds stehen zur Wahl. Ein Fonds ist ein Paket aus vielen Firmen, auch ein ETF ist einer.', 'Beide kaufen dieselben Firmen. Nur die Kosten sind verschieden.'],
  goal: 'Kleine Kosten wirken jedes Jahr und wachsen mit.',
  setup: '2.000 € · 20 Jahre · Beispiel: rund 6 % pro Jahr',
  decisions: [{
    id: 'fund', at: 0, title: 'Welchen Fonds nimmst du?', text: 'In beiden stecken dieselben Firmen.', icon: 'documents',
    why: 'Wenn beide dasselbe kaufen, zählen die Kosten. Weniger Kosten heißt: Jedes Jahr bleibt mehr von deinem Geld übrig.',
    choices: [
      { id: 'pricey', t: 'Fonds A: 2 % Kosten pro Jahr', sub: 'Mit schicker Werbung', icon: 'megaphone' },
      { id: 'cheap', t: 'Fonds B: 0,2 % Kosten pro Jahr', sub: 'Ein schlichter ETF', icon: 'leaf' },
    ],
  }],
  run: (p) => {
    const fee = pick(p, 'fund', 'cheap') === 'pricey' ? 0.02 : 0.002;
    return { v: market20.map((m, i) => r2(2000 * m * Math.pow(1 - fee, i))), marks: [
      { at: 5, text: 'Die Kosten werden jedes Jahr abgezogen', icon: 'receipt', up: false, why: 'Kosten fallen jedes Jahr an, egal ob der Kurs steigt oder fällt.' },
      { at: 15, text: 'Der Abstand wird immer größer', icon: 'resize', up: true, why: 'Kosten wachsen mit deinem Geld mit. Darum zählen schon kleine Unterschiede.' },
    ] };
  },
  stars: (p) => (pick(p, 'fund', 'cheap') === 'cheap' ? 3 : 1),
  verdict: (p) => {
    const a = Math.round(GEBUEHREN.run({ fund: 'pricey' }).v[20]), b = Math.round(GEBUEHREN.run({ fund: 'cheap' }).v[20]); // gerundet, damit man den Unterschied nachrechnen kann
    return pick(p, 'fund', 'cheap') === 'cheap'
      ? 'Gute Wahl! Der günstige Fonds hat dir ' + eur(b - a) + ' mehr gelassen.'
      : 'Die Werbung war teuer: Fonds A hat dich ' + eur(b - a) + ' gekostet, bei genau denselben Kursen.';
  },
  takeaway: 'Kosten fallen jedes Jahr an und wachsen mit deinem Geld mit. Aus einem kleinen Prozent-Unterschied wird über Jahre ein großer Betrag.',
  div: 'Ein Fonds sammelt auch Dividenden ein. Hohe Kosten knabbern jedes Jahr auch daran.',
  compare: 'fund',
  ghost: (p) => (pick(p, 'fund', 'cheap') === 'cheap' ? { pick: { fund: 'pricey' }, label: 'Fonds A' } : { pick: { fund: 'cheap' }, label: 'Fonds B' }),
  note:'Beispielrechnung. Echte Fonds entwickeln sich unterschiedlich.',
};

// 7. Die Hype-Falle (nach „Schlagzeilen einordnen“)
const hype = path([[0, 1], [3, 1.35], [6, 2.2], [9, 1.6], [14, 0.9], [26, 0.75]], 26, 0.05, 71);
const calm = path([[0, 1], [26, 1.03]], 26, 0.01, 72);
const HYPE: Mission = {
  id: 'hype', n: 'Die Hype-Falle', icon: 'flame', c: ['#EC4899', '#7C3AED'], lesson: 'schlagzeile',
  unit: 'Woche', steps: 26, label: W52,
  pitch: 'Alle reden über eine Aktie. Springst du auf?',
  story: ['Deine 1.000 € liegen ruhig in einem ETF.', 'Dann geht ein Video viral: Die Aktie von HypeCam schießt nach oben.', 'Alle in deiner Klasse reden davon.'],
  goal: 'Wenn alle über eine Aktie reden, ist der große Anstieg oft schon vorbei.',
  setup: '1.000 € in einem ruhigen ETF',
  decisions: [{
    id: 'jump', at: 6, title: 'HypeCam: +120 % in 6 Wochen!', text: 'Überall Videos und Kommentare. Alle wollen rein.', icon: 'flame',
    why: 'Nach so einem Anstieg ist der große Sprung oft schon vorbei. Dein Plan schützt dich vor einer hektischen Entscheidung.',
    choices: [
      { id: 'all', t: 'Alles in HypeCam', sub: 'Ich will auch dabei sein!', icon: 'rocket', one: true },
      { id: 'some', t: 'Nur 100 € als Versuch', sub: 'Der Rest bleibt im ETF', icon: 'flask' },
      { id: 'plan', t: 'Bei meinem Plan bleiben', sub: 'Ich lasse mich nicht hetzen', icon: 'shield-checkmark' },
    ],
  }],
  run: (p) => {
    const j = pick(p, 'jump', 'plan');
    const at = 6, base = 1000 / calm[0];
    const v = hype.map((h, i) => {
      if (i <= at || j === 'plan') return r2(base * calm[i]);
      const etfAt = base * calm[at];
      if (j === 'all') return r2((etfAt / hype[at]) * h);
      return r2(((etfAt - 100) / calm[at]) * calm[i] + (100 / hype[at]) * h);
    });
    return { v, marks: [
      { at: 3, text: 'Video geht viral: HypeCam hebt ab', icon: 'videocam', up: true, why: 'Ein virales Video sagt nichts darüber, ob eine Firma wirklich Geld verdient.' },
      { at: 9, text: 'Die Ersten nehmen Gewinne mit', icon: 'trending-down', up: false, why: 'Wer früh gekauft hat, verkauft jetzt. Dann fällt der Kurs.' },
      { at: 14, text: 'Ernüchterung: Die Zahlen sind schwach', icon: 'newspaper', up: false, why: 'Am Ende zählt, was eine Firma verdient, nicht wie viel über sie geredet wird.' },
    ] };
  },
  stars: (p) => { const j = pick(p, 'jump', 'plan'); return j === 'plan' ? 3 : j === 'some' ? 2 : 1; },
  verdict: (p) => {
    const j = pick(p, 'jump', 'plan');
    if (j === 'all') return 'Du bist ganz oben eingestiegen. Als der Hype vorbei war, fiel HypeCam weit unter deinen Kaufpreis.';
    if (j === 'some') return 'Lehrgeld mit kleinem Einsatz: Von den 100 € ist viel weg, der Rest lief ruhig im ETF weiter.';
    return 'Cool geblieben! Der Hype ist an dir vorbeigezogen, und dein Plan lief einfach weiter.';
  },
  takeaway: 'Hypes leben von Aufregung. Wer erst einsteigt, wenn alle davon reden, kauft oft ganz oben. Ein Plan schützt vor teuren Bauchentscheidungen.',
  div: 'HypeCam zahlt keine Dividende. Ihr Kurs lebt nur von der Hoffnung, dass sie später viel verdient.',
  compare: 'jump',
  ghost: (p) => (pick(p, 'jump', 'plan') === 'plan' ? { pick: { jump: 'all' }, label: 'HypeCam' } : { pick: { jump: 'plan' }, label: 'ETF' }),
};

// Klumpenrisiko in einem Satz: erscheint, sobald nach deiner Wahl alles in einer Firma steckt
export const ONE_CARD = 'Alles auf eine Karte: Wenn es bei der Firma hakt, trifft es alles.';
export const allInOne = (m: Mission, p: Picks) => m.decisions.some((d) => d.choices.some((c) => c.one && p[d.id] === c.id));

export const MISSIONS: Mission[] = [START, KORB, SCHNEEBALL, CRASH, SPARPLAN, GEBUEHREN, HYPE];
export const missionById = (id: string) => MISSIONS.find((m) => m.id === id);
export const MAX_STARS = MISSIONS.length * 3;

// Belohnung: 10 Münzen für jeden neuen Stern, beim ersten Abschluss zusätzlich 15 XP.
export function missionReward(best: number, stars: number) {
  const add = Math.max(0, stars - best);
  return { xp: best === 0 && stars > 0 ? 15 : 0, coins: add * 10 };
}

// Bewertungsfarbe erst in der Auswertung: 3 Sterne grün, 2 Sterne gelb, sonst rot
export const gradeColor = (stars: number) => (stars >= 3 ? '#1F9D6B' : stars === 2 ? '#E8A100' : '#EF5A45');

// Welche Antworten passen zur Lektion? Die, mit denen noch die meisten Sterne möglich sind. Manchmal sind es zwei.
export function rightChoices(m: Mission, d: Decision): string[] {
  const others = m.decisions.filter((x) => x.id !== d.id)
    .reduce<Picks[]>((acc, x) => acc.flatMap((p) => x.choices.map((c) => ({ ...p, [x.id]: c.id }))), [{}]);
  const top = d.choices.map((c) => Math.max(...others.map((p) => m.stars({ ...p, [d.id]: c.id }))));
  const max = Math.max(...top);
  return d.choices.filter((_, k) => top[k] === max).map((c) => c.id);
}

// Ergebnis jeder Wahl einer Entscheidung, die anderen Entscheidungen bleiben wie gewählt (für „Was wäre wenn?“).
// paid = selbst eingezahlt: Wer pausiert oder später anfängt, hat weniger eingezahlt. Ohne diese Zahl wäre der Vergleich unfair.
export function whatIf(m: Mission, p: Picks) {
  const d = m.decisions.find((x) => x.id === m.compare)!;
  return d.choices.map((c) => {
    const pp = { ...p, [d.id]: c.id };
    const r = m.run(pp);
    return { c, end: r.v[r.v.length - 1], paid: r.paid?.[r.paid.length - 1], stars: m.stars(pp), mine: p[d.id] === c.id };
  });
}
