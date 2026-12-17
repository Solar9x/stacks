// Die 15 echten Werte aus dem Tab „Märkte“. Nur Texte und Zuordnungen, nichts zum Rechnen.
// Dieselben Schlüssel stehen auf dem Server in server/src/market/starter.ts.
export type Starter = {
  key: string;
  name: string;
  kind: 'stock' | 'etf' | 'crypto';
  icon: string; // Ionicons
  tag: string; // Branche in Alltagswörtern. Steht in der Liste und hilft beim Hinweis zur Streuung
  about: string; // Was die Firma oder der Fonds macht, ein bis zwei kurze Sätze
  look: string; // „Schau genau hin“: eine kleine Beobachtung, die man auf der Seite selbst machen kann. Muss an jedem Tag stimmen.
  lesson: string; // passende Lektion (id aus Lessons.ts)
  link: string; // warum die Lektion passt
};

export const STARTERS: Starter[] = [
  {
    key: 'AAPL:NASDAQ', name: 'Apple', kind: 'stock', icon: 'phone-portrait', tag: 'Technik',
    about: 'Apple baut iPhones und Macs und verdient auch am App Store und an Musik-Abos.',
    look: 'Tippe irgendwo in den Chart. Das Schild zeigt dir den Tag, den Kurs und wie viel Prozent es seit dem Start sind.',
    lesson: 'rueckkauf', link: 'Apple kauft regelmäßig eigene Aktien zurück. Was das mit deinem Anteil macht, lernst du hier.',
  },
  {
    key: 'SONY:NYSE', name: 'Sony', kind: 'stock', icon: 'game-controller', tag: 'Unterhaltung',
    about: 'Sony aus Japan macht die PlayStation, Kameras, Musik und Filme.',
    look: 'Rechne mal: Wie viele Aktien bekommst du hier für 100 €? Nach einem Kauf siehst du, ob du richtig lagst.',
    lesson: 'aktie', link: 'Mit einer Aktie gehört dir ein winziges Stück der Firma, so wie bei Nintendo in der Lektion.',
  },
  {
    key: 'NKE:NYSE', name: 'Nike', kind: 'stock', icon: 'football', tag: 'Kleidung',
    about: 'Nike verkauft Sportschuhe und Sportkleidung auf der ganzen Welt.',
    look: 'Bewegt sich nur Nike oder fast alles? Vergleiche Nike mit dem MSCI World ETF.',
    lesson: 'risiko', link: 'Hat eine einzelne Firma Pech, spürst du das voll. Das ist das Firmen-Risiko.',
  },
  {
    key: 'SPOT:NYSE', name: 'Spotify', kind: 'stock', icon: 'musical-notes', tag: 'Unterhaltung',
    about: 'Spotify ist ein Dienst für Musik und Podcasts aus Schweden.',
    look: 'Stell auf 1 Jahr. Spotify zahlt keine Dividende, hier zählt nur der Kurs: Wäre es ein Plus oder ein Minus geworden?',
    lesson: 'wege', link: 'Spotify zahlt keine Dividende. Gewinn machst du hier nur, wenn der Kurs steigt.',
  },
  {
    key: 'KO:NYSE', name: 'Coca-Cola', kind: 'stock', icon: 'wine', tag: 'Essen und Trinken',
    about: 'Coca-Cola verkauft Getränke in fast jedem Land der Welt.',
    look: 'Vergleiche Coca-Cola mit Tesla. Wer macht an einem normalen Tag die größeren Schritte?',
    lesson: 'wege', link: 'Coca-Cola zahlt seit Jahrzehnten eine Dividende. Das ist der zweite Weg zum Gewinn.',
  },
  {
    key: 'MCD:NYSE', name: "McDonald's", kind: 'stock', icon: 'fast-food', tag: 'Essen und Trinken',
    about: "McDonald's verkauft Burger und Pommes in über 100 Ländern.",
    look: 'Oben steht der Preis in Euro, darunter in Dollar. Warum sind die beiden Zahlen verschieden?',
    lesson: 'wechselkurs', link: 'Die Aktie kostet Dollar. Was sie in Euro wert ist, hängt auch vom Wechselkurs ab.',
  },
  {
    key: 'DIS:NYSE', name: 'Disney', kind: 'stock', icon: 'film', tag: 'Unterhaltung',
    about: 'Disney macht Filme und Serien und betreibt Freizeitparks und den Streaming-Dienst Disney+.',
    look: 'Schalte die Kerzen ein und such die längste. An dem Tag ist viel passiert. Was genau, verrät der Chart nicht.',
    lesson: 'schlagzeile', link: 'Ein neuer Film macht Schlagzeilen. Ob er den Kurs lange bewegt, ist eine andere Frage.',
  },
  {
    key: 'NFLX:NASDAQ', name: 'Netflix', kind: 'stock', icon: 'tv', tag: 'Unterhaltung',
    about: 'Netflix ist ein Streaming-Dienst für Filme und Serien.',
    look: 'Vergleiche den Preis einer Aktie mit dem von Spotify. Welche Firma größer ist, siehst du daran nicht.',
    lesson: 'kennzahlen', link: 'Ob Netflix teuer ist, siehst du nicht am Kurs allein. Worauf man schaut, lernst du hier.',
  },
  {
    key: 'NVDA:NASDAQ', name: 'NVIDIA', kind: 'stock', icon: 'hardware-chip', tag: 'Technik',
    about: 'NVIDIA baut Chips für Spiele-PCs und für die großen Computer hinter KI.',
    look: 'Schalte die Kerzen ein und wieder aus. Was zeigen dir die Kerzen, das die Linie nicht zeigt?',
    lesson: 'chart', link: 'Was Linie, Kerzen und Trend bedeuten, steht in dieser Lektion.',
  },
  {
    key: 'TSLA:NASDAQ', name: 'Tesla', kind: 'stock', icon: 'car-sport', tag: 'Autos',
    about: 'Tesla baut Elektroautos und große Batterien.',
    look: 'Stell auf 1 Jahr und such den höchsten Punkt. Stell dir vor, du hättest genau dort gekauft: Wie stündest du heute da?',
    lesson: 'fomo', link: 'Über Tesla wird viel geredet. Die Angst, etwas zu verpassen, kann teuer werden.',
  },
  {
    key: 'GOOGL:NASDAQ', name: 'Alphabet (A)', kind: 'stock', icon: 'search', tag: 'Technik',
    about: 'Alphabet ist die Firma hinter Google, YouTube und Android.',
    look: 'Stell auf 6 Monate und schalte die Kerzen ein. Gab es mehr grüne oder mehr rote Wochen?',
    lesson: 'aktienarten', link: 'Von Alphabet gibt es mehrere Aktienarten. Mit der A-Aktie darfst du mitstimmen.',
  },
  {
    key: 'SAP:NYSE', name: 'SAP', kind: 'stock', icon: 'business', tag: 'Technik',
    about: 'SAP aus Deutschland macht Software, mit der Firmen zum Beispiel ihr Lager und ihre Rechnungen verwalten.',
    look: 'SAP wird in Frankfurt und in New York gehandelt. Hier siehst du New York: Vor 15:30 Uhr bewegt sich darum meist nichts.',
    lesson: 'handelszeiten', link: 'Börsen haben Öffnungszeiten. Warum ein Kurs manchmal stillsteht, lernst du hier.',
  },
  {
    key: 'VOO:NYSE ARCA', name: 'S&P 500 ETF', kind: 'etf', icon: 'layers', tag: 'USA-ETF, rund 500 Firmen',
    about: 'Ein Paket aus rund 500 großen US-Firmen. Der ETF folgt einer festen Liste, dem S&P 500.',
    look: 'Stell auf 1 Jahr und öffne danach eine einzelne Firma. Wer ist vom höchsten Punkt aus weiter gefallen?',
    lesson: 'index', link: 'Der S&P 500 ist ein Index. Was so ein Index misst, lernst du hier.',
  },
  {
    key: 'URTH:NYSE ARCA', name: 'MSCI World ETF', kind: 'etf', icon: 'globe', tag: 'Welt-ETF, über tausend Firmen',
    about: 'Ein Paket aus über tausend Firmen aus vielen Industrieländern. Der ETF folgt der Liste MSCI World.',
    look: 'Stell auf 1 Jahr. Auch so ein großes Paket fällt zwischendurch. Wie weit ging es vom höchsten Punkt runter?',
    lesson: 'etf', link: 'Ein ETF verteilt dein Geld mit einem einzigen Kauf auf viele Firmen.',
  },
  {
    key: 'BTC:CRYPTO', name: 'Bitcoin', kind: 'crypto', icon: 'logo-bitcoin', tag: 'Kryptowährung',
    about: 'Bitcoin ist eine Kryptowährung. Dahinter steht keine Firma, die Gewinn macht oder eine Dividende zahlt.',
    look: 'Vergleiche Bitcoin mit dem MSCI World ETF. Wer macht an einem normalen Tag die größeren Schritte?',
    lesson: 'kryptorisiko', link: 'Krypto schwankt meist viel stärker als Aktien. Was noch schiefgehen kann, lernst du hier.',
  },
];
export const starter = (key: string) => STARTERS.find((s) => s.key === key);

// Der Welt-ETF steht für „den ganzen Markt“, mit ihm werden einzelne Firmen verglichen
export const WORLD = 'URTH:NYSE ARCA';
export const BITCOIN = 'BTC:CRYPTO';

// Nach welcher Lektion oder Mission sich ein Blick auf echte Kurse lohnt. Leerer Schlüssel = die Übersicht der Märkte.
// Alle anderen Lektionen (zum Beispiel der Notgroschen) haben mit Kursen nichts zu tun und bekommen keinen Knopf.
const MORE: Record<string, string> = { boerse: '', chart: '', handelszeiten: '', streuung: '', korrelation: '', renditerechnen: '', panik: WORLD, sparplan: WORLD, waehrungsrisiko: 'MCD:NYSE' };
export function marketFor(lesson: string): { key: string | null; label: string } | null {
  const key = MORE[lesson] ?? STARTERS.find((s) => s.lesson === lesson)?.key;
  if (key === undefined) return null;
  const x = starter(key);
  return x ? { key, label: x.name + ' in echt ansehen' } : { key: null, label: 'Echte Kurse ansehen' };
}
