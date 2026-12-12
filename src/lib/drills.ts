// Mini-Übungen mit simulierten Kursen. Sie hängen an einzelnen Grundsatz-Fragen (Feld "drill" in Lessons.ts).
// Nach einer richtigen Antwort fragt die App, ob man das Gelernte direkt ausprobieren will.
// Alle Zahlen sind ausgedacht und fest vorgegeben: Die Übung prüft eine Entscheidung, nie Glück.
// Diese Datei enthält nur Daten und Regeln (kein React), damit auch der Server sie nutzen kann.

export const DRILL_XP = 15; // einmal pro Übung, bei der ersten richtigen Lösung

export type DrillId = 'streuen' | 'chart' | 'panik' | 'limit' | 'sparplan' | 'rebalance';

export type DrillMeta = {
  id: DrillId;
  title: string;
  teaser: string; // ein Satz im Angebot nach der richtigen Antwort
  goal: string; // die Aufgabe
  steps: string[]; // "So geht's", höchstens drei kurze Schritte
  explain: string; // nach dem Lösen: warum das so ist
  icon: string; // Ionicons
};

export const DRILLS: DrillMeta[] = [
  {
    id: 'streuen', icon: 'pie-chart', title: 'Verteile dein Risiko',
    teaser: 'Verteile 1.000 € Spielgeld auf mehrere Firmen und schau, was passiert, wenn eine Pech hat.',
    goal: 'Verteile 1.000 € auf mindestens drei Firmen. Keine Firma bekommt mehr als 500 €.',
    steps: ['Tippe auf Plus und Minus, um Geld zu verschieben.', 'Verteile das ganze Geld.', 'Tippe auf „Depot kaufen“.'],
    explain: 'Welche Firma Pech hat, weiß vorher niemand. Wenn du verteilst, trifft dich ein Absturz nur zum Teil. Streuung verhindert nicht jeden Verlust, aber sie macht ihn kleiner.',
  },
  {
    id: 'chart', icon: 'stats-chart', title: 'Lies den Chart',
    teaser: 'Finde im Chart einer Firma den tiefsten Punkt und erkenne, wie das Jahr gelaufen ist.',
    goal: 'Schau dir den Kurs von Klangwelle über ein Jahr an und beantworte zwei kurze Fragen.',
    steps: ['Tippe im Chart auf einen Monat.', 'Wähle danach, wie das Jahr insgesamt lief.'],
    explain: 'Ein Chart zeigt, wie sich ein Kurs entwickelt hat. Auch in einem Jahr mit Plus gibt es Monate mit Minus. Was als Nächstes passiert, verrät der Chart nicht.',
  },
  {
    id: 'panik', icon: 'pulse', title: 'Ruhig bleiben im Absturz',
    teaser: 'Dein Depot fällt plötzlich stark. Entscheide, was du tust, und sieh, wie es weitergeht.',
    goal: 'Dein Welt-Fonds ist in einer Krise von 1.000 € auf 750 € gefallen. Was tust du?',
    steps: ['Lies, was passiert ist.', 'Wähle eine Entscheidung.', 'Schau dir an, wie es weitergeht.'],
    explain: 'Ein Minus im Depot ist erst ein Verlust, wenn du verkaufst. Wer in Panik verkauft, macht ihn sicher. Dieses Beispiel ist ausgedacht: Märkte können sich erholen, manchmal dauert das aber lange.',
  },
  {
    id: 'limit', icon: 'pricetag', title: 'Setze ein Limit',
    teaser: 'Kauf eine Aktie, ohne mehr als 40 € zu zahlen. Mit der richtigen Order klappt das.',
    goal: 'Pixelwerk kostet gerade 44 €. Kauf eine Aktie, aber zahl höchstens 40 €.',
    steps: ['Wähle die Orderart.', 'Stell bei einer Limitorder den Höchstpreis ein.', 'Tippe auf „Order aufgeben“ und schau dir die Woche an.'],
    explain: 'Eine Marktorder kauft sofort zum aktuellen Preis. Eine Limitorder kauft nur zu deinem Preis oder günstiger. Ist das Limit zu niedrig, wird sie vielleicht gar nicht ausgeführt.',
  },
  {
    id: 'sparplan', icon: 'calendar', title: 'Spare jeden Monat',
    teaser: 'Kaufe vier Monate lang für 25 € und finde heraus, wann du am meisten bekommst.',
    goal: 'Kaufe vier Monate lang jeden Monat Anteile für 25 €. Der Preis ändert sich jeden Monat.',
    steps: ['Tippe jeden Monat auf „Kaufen“.', 'Schau, wie viele Anteile du bekommst.', 'Beantworte danach die Frage.'],
    explain: 'Mit einem festen Betrag bekommst du bei niedrigen Preisen mehr Anteile und bei hohen weniger. Du musst also nicht den perfekten Zeitpunkt finden.',
  },
  {
    id: 'rebalance', icon: 'swap-horizontal', title: 'Bring dein Depot ins Gleichgewicht',
    teaser: 'Dein Plan war 70 zu 30. Schichte so um, dass er wieder stimmt.',
    goal: 'Dein Plan: 70 % im Aktien-Fonds, 30 % auf dem Tagesgeldkonto. Nach einem guten Jahr ist die Mischung verrutscht. Stell 70 zu 30 wieder her.',
    steps: ['Schau, wie viel gerade wo liegt.', 'Schiebe Geld mit den Pfeilen hin und her.', 'Tippe auf „Fertig“.'],
    explain: 'Rebalancing bringt die Mischung zurück zu deinem Plan. Dabei verkaufst du etwas von dem, was gestiegen ist. In echt kostet jeder Verkauf Gebühren, darum schichtet man nur ab und zu um.',
  },
];

export const drillMeta = (id: string | undefined | null) => DRILLS.find((d) => d.id === id);
export const isDrillId = (id: string): id is DrillId => DRILLS.some((d) => d.id === id);

export type Check = { ok: true } | { ok: false; hint: string };
const no = (hint: string): Check => ({ ok: false, hint });
const euro = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €';

// ---------- 1. Streuen ----------
export const SPREAD = {
  budget: 1000,
  step: 100,
  max: 500,
  firms: [
    { id: 'pix', name: 'Pixelwerk', what: 'Videospiele', icon: 'game-controller', color: '#8B5CF6', move: 0.05 },
    { id: 'sprint', name: 'Sprintwerk', what: 'Sportschuhe', icon: 'walk', color: '#F59E0B', move: -0.4 },
    { id: 'klang', name: 'Klangwelle', what: 'Musik-App', icon: 'musical-notes', color: '#2F80ED', move: 0.08 },
    { id: 'quell', name: 'Frischquell', what: 'Getränke', icon: 'water', color: '#1F9D6B', move: 0.02 },
  ],
  event: 'Sprintwerk hat Lieferprobleme. Der Kurs fällt um 40 %.',
};
export function checkSpread(alloc: Record<string, number>): Check {
  const sum = Object.values(alloc).reduce((a, b) => a + b, 0);
  const used = Object.values(alloc).filter((v) => v > 0).length;
  const top = Math.max(0, ...Object.values(alloc));
  if (sum < SPREAD.budget) return no('Verteile das ganze Geld. Es sind noch ' + euro(SPREAD.budget - sum) + ' übrig.');
  if (used < 3) return no('Nimm mindestens drei Firmen. Gerade sind es ' + used + '.');
  if (top > SPREAD.max) return no('Eine Firma hat mehr als 500 €. Verteile gleichmäßiger.');
  return { ok: true };
}
export function spreadOutcome(alloc: Record<string, number>) {
  const after = SPREAD.firms.reduce((t, f) => t + (alloc[f.id] || 0) * (1 + f.move), 0);
  const allIn = SPREAD.budget * (1 + SPREAD.firms.find((f) => f.id === 'sprint')!.move);
  return { after: Math.round(after), allIn: Math.round(allIn), hit: alloc.sprint || 0 };
}

// ---------- 2. Chart lesen ----------
export const CHART = {
  firm: 'Klangwelle',
  months: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
  prices: [40, 43, 41, 46, 44, 38, 33, 36, 42, 47, 45, 50],
  trends: [
    { id: 'up', t: 'Gestiegen, von 40 € auf 50 €' },
    { id: 'down', t: 'Gefallen, weil es im Sommer ein Tief gab' },
    { id: 'flat', t: 'Ungefähr gleich geblieben' },
  ],
};
export const chartLow = () => CHART.prices.indexOf(Math.min(...CHART.prices));
export function checkChartLow(i: number): Check {
  if (i === chartLow()) return { ok: true };
  return no(CHART.prices[i] > CHART.prices[chartLow()] + 6 ? 'Der tiefste Punkt liegt im Chart ganz unten.' : 'Knapp daneben. Vergleich die Punkte daneben.');
}
export function checkChartTrend(id: string): Check {
  if (id === 'up') return { ok: true };
  if (id === 'down') return no('Ein Tief mitten im Jahr sagt nichts über das ganze Jahr. Vergleich Januar und Dezember.');
  return no('Vergleich den ersten und den letzten Punkt. Ist das wirklich gleich?');
}

// ---------- 3. Panik ----------
export const PANIC = {
  start: 1000,
  // Monatswerte, ausgedacht. Die ersten vier zeigen den Absturz, der Rest kommt erst nach der Entscheidung.
  path: [1000, 940, 820, 750, 770, 810, 790, 860, 900, 950, 1010, 1060],
  shown: 4,
  plan: 25, // Sparplan pro Monat bei Option "plan"
  options: [
    { id: 'sell', t: 'Alles verkaufen, bevor es noch weiter fällt', sub: 'Dann ist wenigstens Ruhe.' },
    { id: 'hold', t: 'Halten und ruhig bleiben', sub: 'Nichts tun und abwarten.' },
    { id: 'plan', t: 'Halten und den Sparplan weiterlaufen lassen', sub: 'Jeden Monat weiter 25 € investieren.' },
  ],
};
export function checkPanic(id: string): Check {
  if (id === 'hold' || id === 'plan') return { ok: true };
  return no('Wer jetzt verkauft, macht aus dem Minus auf dem Papier einen echten Verlust. Was hast du in der Lektion gelernt?');
}
// Endwert bei "Sparplan weiter": jede Rate kauft zum Wert des Monats und wächst mit dem Fonds bis zum Ende.
export function panicOutcome(id: string) {
  const p = PANIC.path, end = p[p.length - 1];
  let extra = 0, paid = 0;
  if (id === 'plan') for (let m = PANIC.shown; m < p.length; m++) { extra += PANIC.plan * (end / p[m]); paid += PANIC.plan; }
  return { sold: p[PANIC.shown - 1], held: end, plan: Math.round(end + extra), paid };
}

// ---------- 4. Limitorder ----------
export const LIMIT = {
  firm: 'Pixelwerk',
  now: 44,
  max: 40,
  days: ['Mo', 'Di', 'Mi', 'Do', 'Fr'],
  week: [44, 42.5, 39.5, 41, 43],
  min: 30,
  maxLimit: 50,
  step: 0.5,
};
// Ergebnis einer Order in der Übungswoche: ausgeführt an Tag d zum Preis px, oder gar nicht.
export function limitFill(type: 'market' | 'limit', limit: number): { day: number; px: number } | null {
  if (type === 'market') return { day: 0, px: LIMIT.week[0] };
  const d = LIMIT.week.findIndex((p) => p <= limit);
  return d < 0 ? null : { day: d, px: LIMIT.week[d] };
}
export function checkLimit(type: 'market' | 'limit', limit: number): Check {
  const f = limitFill(type, limit);
  if (type === 'market') return no('Die Marktorder hat sofort zu ' + euro(LIMIT.now) + ' gekauft. Das ist mehr als deine 40 €. Welche Order nennt eine Preisgrenze?');
  if (!f) return no('Nicht ausgeführt: So tief ist der Kurs diese Woche nie gefallen. Ein zu niedriges Limit heißt, dass du gar nicht kaufst.');
  if (f.px > LIMIT.max) return no('Ausgeführt zu ' + euro(f.px) + '. Das ist mehr als 40 €. Stell dein Limit auf höchstens 40 €.');
  // Kein Glückstreffer: Mit einem Limit über 40 € hättest du an einem anderen Tag mehr zahlen können.
  if (limit > LIMIT.max) return no('Diesmal war der Kurs günstig, aber dein Limit lag bei ' + euro(limit) + '. Damit hättest du auch mehr als 40 € zahlen können.');
  return { ok: true };
}

// ---------- 5. Sparplan ----------
export const SAVINGS = { rate: 25, prices: [10, 8, 5, 10], months: ['Januar', 'Februar', 'März', 'April'] };
export const savingsShares = () => SAVINGS.prices.map((p) => SAVINGS.rate / p);
export const savingsBest = () => SAVINGS.prices.indexOf(Math.min(...SAVINGS.prices));
export function checkSavings(month: number): Check {
  if (month === savingsBest()) return { ok: true };
  return no('Schau, in welchem Monat der Preis am niedrigsten war. Dann bekommst du für 25 € die meisten Anteile.');
}

// ---------- 6. Rebalancing ----------
export const REBALANCE = { fund: 800, cash: 200, target: 0.7, step: 50 };
export function checkRebalance(fund: number, cash: number): Check {
  const share = fund / (fund + cash);
  if (Math.abs(share - REBALANCE.target) < 0.001) return { ok: true };
  const pct = Math.round(share * 100);
  return share > REBALANCE.target ? no('Im Fonds liegen noch ' + pct + ' %. Schieb noch etwas aufs Tagesgeld.') : no('Jetzt liegen nur ' + pct + ' % im Fonds. Das ist zu wenig, schieb etwas zurück.');
}
