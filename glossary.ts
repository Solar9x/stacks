// Glossar: Alle Begriffe der App. Neuer Begriff = einfach unten einen Block anhängen.
// n = Name im Glossar, full = ausgeschriebener Name (optional), cat = Kategorie (siehe CATS)
// aka = weitere Schreibweisen, die in Lektionen automatisch anklickbar werden.
//   Groß/klein ist egal, Endungen wie -n, -s oder -en werden erkannt (Dividende findet auch Dividenden).
// rel = verwandte Begriffe ("Siehe auch"), auto: false = nur im Glossar, nicht automatisch in Texten verlinken.
export type Term = { id: string; n: string; full?: string; cat: string; short: string; long: string; ex: string; rel: string[]; aka?: string[]; auto?: boolean };

export const CATS = ['Grundlagen', 'Aktien und Fonds', 'Risiko', 'Zahlen', 'Charts', 'Sparen'];

export const GLOSSARY: Term[] = [
  // ---- Grundlagen ----
  { id: 'aktie', n: 'Aktie', cat: 'Grundlagen', aka: ['Aktien'],
    short: 'Ein winziges Stück einer Firma.',
    long: 'Mit einer Aktie gehört dir ein kleiner Teil einer Firma. Läuft die Firma gut, kann deine Aktie mehr wert werden. Läuft es schlecht, kann sie auch an Wert verlieren.',
    ex: 'Du kaufst eine Nintendo-Aktie. Damit gehört dir ein Mini-Stück von Nintendo.', rel: ['boerse', 'kurs', 'dividende'] },
  { id: 'boerse', n: 'Börse', cat: 'Grundlagen', aka: ['Börsen'],
    short: 'Der Marktplatz, auf dem Aktien gekauft und verkauft werden.',
    long: 'An der Börse treffen sich Käufer und Verkäufer. Der Preis entsteht aus Angebot und Nachfrage. Du gehst nicht selbst dorthin, sondern kaufst über ein Depot bei einer Bank oder einem Broker.',
    ex: 'Wollen viele Leute dieselbe Aktie haben, steigt ihr Preis an der Börse.', rel: ['kurs', 'depot', 'broker'] },
  { id: 'depot', n: 'Depot', cat: 'Grundlagen',
    short: 'Das Konto für deine Aktien.',
    long: 'Im Depot liegen deine Aktien und ETFs, so wie Geld auf einem Konto liegt. Du bekommst ein Depot bei einer Bank oder einem Broker. In dieser App ist dein Depot ein Spiel mit Spielgeld.',
    ex: 'Im Depot siehst du, wie viel deine Aktien gerade wert sind.', rel: ['aktie', 'broker', 'etf'] },
  { id: 'kurs', n: 'Kurs', cat: 'Grundlagen',
    short: 'Der aktuelle Preis einer Aktie.',
    long: 'Solange die Börse offen ist, ändert sich der Kurs ständig. Er hängt davon ab, wie viele Leute gerade kaufen oder verkaufen wollen.',
    ex: 'Steht der Kurs bei 60 €, kostet eine Aktie gerade 60 €.', rel: ['boerse', 'chart', 'kursgewinn'] },
  { id: 'broker', n: 'Broker', cat: 'Grundlagen',
    short: 'Die Bank oder App, über die du Aktien kaufst.',
    long: 'Ein Broker führt dein Depot und gibt deine Kauf- und Verkaufsaufträge an die Börse weiter. Vergleiche vorher die Gebühren. Unter 18 brauchst du für ein echtes Depot deine Eltern.',
    ex: 'Du willst einen ETF kaufen. Dafür eröffnest du ein Depot bei einem Broker.', rel: ['depot', 'gebuehren'] },
  { id: 'inflation', n: 'Inflation', cat: 'Grundlagen',
    short: 'Alles wird nach und nach teurer.',
    long: 'Bei Inflation steigen die Preise. Für dieselben 100 € bekommst du später weniger. Darum verliert Geld, das nur rumliegt, langsam an Kaufkraft.',
    ex: 'Dein Eis kostet heute 2 € und in ein paar Jahren 3 €.', rel: ['kaufkraft', 'sparbuch', 'zinseszins'] },
  { id: 'kaufkraft', n: 'Kaufkraft', cat: 'Grundlagen',
    short: 'Wie viel du dir mit deinem Geld kaufen kannst.',
    long: 'Steigen die Preise, sinkt die Kaufkraft deines Geldes. Mit denselben 10 € bekommst du dann weniger als vorher.',
    ex: 'Früher gab es für 10 € zwei Eis. Heute vielleicht nur noch eins.', rel: ['inflation'] },
  { id: 'sparbuch', n: 'Sparbuch', cat: 'Grundlagen', aka: ['Sparbücher'],
    short: 'Ein sicheres Konto, auf dem dein Geld Zinsen bekommt.',
    long: 'Auf dem Sparbuch ist dein Geld ziemlich sicher, die Zinsen sind aber oft niedrig. Steigen die Preise schneller als die Zinsen, verliert dein Geld trotzdem an Kaufkraft.',
    ex: 'Dein Sparbuch bringt 1 % Zinsen, die Preise steigen um 3 %. Am Ende kannst du dir weniger kaufen.', rel: ['zins', 'inflation', 'kaufkraft'] },

  // ---- Aktien und Fonds ----
  { id: 'dividende', n: 'Dividende', cat: 'Aktien und Fonds', aka: ['Dividenden'],
    short: 'Geld, das eine Firma an ihre Aktionäre auszahlt.',
    long: 'Manche Firmen verteilen einen Teil ihres Gewinns an alle, denen Aktien von ihnen gehören. Das ist die Dividende. Nicht jede Firma zahlt eine, und sie kann auch gekürzt werden.',
    ex: 'Coca-Cola zahlt regelmäßig Dividende. Spotify zahlt keine.', rel: ['aktie', 'kursgewinn', 'rendite'] },
  { id: 'etf', n: 'ETF', full: 'Exchange Traded Fund', cat: 'Aktien und Fonds',
    short: 'Ein Paket aus vielen Aktien, das du mit einem Kauf bekommst.',
    long: 'Ein ETF ist ein Paket aus vielen Aktien, das du mit einem einzigen Kauf bekommst. Meist stecken viele Firmen aus aller Welt darin. So verteilst du dein Geld ganz leicht auf viele Firmen.',
    ex: 'Ein Welt-ETF enthält Firmen aus vielen Ländern. Die Streuung ist schon eingebaut.', rel: ['streuung', 'index', 'sparplan'] },
  { id: 'index', n: 'Index', cat: 'Aktien und Fonds', aka: ['Indizes'],
    short: 'Eine Auswahl von Firmen, die zeigt, wie der Markt läuft.',
    long: 'Ein Index fasst viele Aktien zu einer Zahl zusammen. So siehst du, wie sich ein Markt insgesamt bewegt. Bekannt sind zum Beispiel der DAX für Deutschland und der S&P 500 für die USA.',
    ex: 'Steigt der DAX, sind die großen deutschen Firmen zusammen mehr wert.', rel: ['etf'] },
  { id: 'passiv', n: 'Passiv investieren', cat: 'Aktien und Fonds',
    short: 'Du folgst dem Markt, statt einzelne Gewinner zu suchen.',
    long: 'Du kaufst zum Beispiel einen ETF und lässt ihn einfach laufen. Du suchst keine einzelnen Gewinner-Aktien aus und musst nicht ständig kaufen und verkaufen. Das ist einfach und meist günstig, aber der Markt kann natürlich auch fallen.',
    ex: 'Ein Welt-ETF enthält einfach die großen Firmen der Welt, ganz ohne Auswahl.', rel: ['etf', 'index'] },

  // ---- Risiko ----
  { id: 'risiko', n: 'Risiko', cat: 'Risiko', aka: ['Risiken', 'Firmen-Risiko', 'Markt-Risiko'],
    short: 'Die Gefahr, dass es anders läuft als gehofft.',
    long: 'An der Börse kann dein Geld mehr werden, aber auch weniger. Je größer die möglichen Gewinne, desto größer sind meist auch die möglichen Verluste. Streuung und Geduld senken das Risiko, ausschalten kannst du es nie.',
    ex: 'Alles in eine einzige Aktie zu stecken, ist riskanter als ein Welt-ETF.', rel: ['streuung', 'volatilitaet'] },
  { id: 'streuung', n: 'Streuung', cat: 'Risiko', aka: ['Diversifikation'],
    short: 'Geld auf mehrere Firmen verteilen.',
    long: 'Wer streut, legt nicht alle Eier in einen Korb. Hat eine Firma Pech, trifft es nur einen Teil deines Geldes. Fachleute sagen auch Diversifikation dazu.',
    ex: 'Nintendo, Adidas und Spotify im Depot: Drei Körbe statt einem.', rel: ['etf', 'risiko'] },
  { id: 'volatilitaet', n: 'Schwankung', full: 'Volatilität', cat: 'Risiko', aka: ['Volatilität', 'Schwankungen'],
    short: 'Wie stark ein Kurs hin und her springt.',
    long: 'Ein Kurs mit hoher Schwankung kann an einem Tag stark steigen oder fallen. Große, etablierte Firmen schwanken oft weniger als junge Wachstumsfirmen. Mehr Schwankung bedeutet mehr Chancen, aber auch mehr Risiko.',
    ex: 'Im Spiel schwankt Coca-Cola weniger als Spotify.', rel: ['risiko', 'chart'] },
  { id: 'panikverkauf', n: 'Panikverkauf', cat: 'Risiko', aka: ['Panikverkäufe'],
    short: 'Aus Angst verkaufen, wenn die Kurse fallen.',
    long: 'Wenn alle Angst haben, verkaufen viele gleichzeitig. Das drückt die Kurse weiter. Wer dabei verkauft, macht aus einem Verlust auf dem Papier einen echten Verlust und verpasst eine mögliche Erholung.',
    ex: 'Dein Depot fällt um 20 % und du verkaufst alles. Danach erholt sich der Markt, doch du bist nicht mehr dabei.', rel: ['buchverlust', 'streuung'] },
  { id: 'buchverlust', n: 'Buchverlust', cat: 'Risiko', aka: ['Verlust auf dem Papier'],
    short: 'Ein Minus, das erst echt wird, wenn du verkaufst.',
    long: 'Fällt der Kurs, ist dein Depot weniger wert, aber du hast noch nichts verkauft. Erst beim Verkauf wird aus dem Buchverlust ein echter Verlust. Ob sich der Kurs wieder erholt, weiß niemand sicher.',
    ex: 'Du hast für 100 € gekauft und die Aktie steht bei 80 €. Solange du sie behältst, ist das ein Buchverlust.', rel: ['panikverkauf'] },

  // ---- Zahlen ----
  { id: 'kursgewinn', n: 'Kursgewinn', cat: 'Zahlen', aka: ['Kursverlust'],
    short: 'Das Plus, wenn du teurer verkaufst, als du gekauft hast.',
    long: 'Kaufst du eine Aktie für 50 € und verkaufst sie für 60 €, ist dein Kursgewinn 10 €. Er entsteht nur, wenn der Preis steigt. Verkaufst du günstiger, hast du einen Kursverlust.',
    ex: 'Kaufpreis 50 €, Verkaufspreis 60 €: Kursgewinn 10 €.', rel: ['dividende', 'rendite'] },
  { id: 'rendite', n: 'Rendite', cat: 'Zahlen', aka: ['Renditen'],
    short: 'Wie viel Plus oder Minus deine Geldanlage gemacht hat, in Prozent.',
    long: 'Die Rendite zeigt Gewinn oder Verlust im Verhältnis zum eingesetzten Geld. Kursgewinne und Dividenden zählen dazu. Aus 100 € werden 110 €: Das sind 10 % Rendite.',
    ex: 'Dein Depot startet mit 1.000 € und steht nach einem Jahr bei 1.050 €. Das sind 5 % Rendite.', rel: ['kursgewinn', 'dividende'] },
  { id: 'zins', n: 'Zinsen', cat: 'Zahlen', aka: ['Zins'],
    short: 'Geld, das du fürs Verleihen von Geld bekommst.',
    long: 'Legst du Geld bei einer Bank an, bekommst du dafür Zinsen. Leihst du dir Geld, zahlst du Zinsen. Die Höhe wird meist in Prozent pro Jahr angegeben.',
    ex: 'Bei 2 % Zinsen werden aus 100 € nach einem Jahr 102 €.', rel: ['zinseszins', 'sparbuch'] },
  { id: 'zinseszins', n: 'Zinseszins', cat: 'Zahlen',
    short: 'Zinsen auf deine Zinsen.',
    long: 'Das Geld, das du verdienst, bleibt im Depot und bringt im nächsten Jahr selbst wieder Geld. So wächst es wie ein Schneeball immer schneller. Je früher du startest, desto stärker wirkt der Effekt.',
    ex: '100 € mit 10 % Plus pro Jahr: Nach 2 Jahren sind es 121 €. Das ist nur ein Beispiel, keine Garantie.', rel: ['sparplan', 'zins', 'inflation'] },
  { id: 'kgv', n: 'KGV', full: 'Kurs-Gewinn-Verhältnis', cat: 'Zahlen', aka: ['Kurs-Gewinn-Verhältnis'],
    short: 'Zeigt, wie teuer eine Aktie im Vergleich zum Gewinn der Firma ist.',
    long: 'Das KGV zeigt, wie teuer eine Aktie im Vergleich zum Gewinn der Firma ist. Du teilst den Kurs durch den Gewinn pro Aktie. Je höher die Zahl, desto teurer ist die Aktie im Vergleich. Es ist nur ein Hinweis und nie die ganze Wahrheit.',
    ex: 'Kurs 100 €, Gewinn 5 € pro Aktie: KGV = 100 geteilt durch 5 = 20.', rel: ['kurs', 'aktie'] },
  { id: 'gebuehren', n: 'Gebühren', cat: 'Zahlen', aka: ['Gebühr'],
    short: 'Was dich Kauf, Depot oder ETF kosten.',
    long: 'Broker und ETFs verlangen oft kleine Gebühren. Über viele Jahre können sie dein Ergebnis spürbar drücken. Darum lohnt sich ein Vergleich, bevor du startest.',
    ex: '2 € Gebühr bei jedem Sparplan-Kauf von 25 € sind fast 8 %. Das ist viel.', rel: ['broker', 'sparplan'] },

  // ---- Charts ----
  { id: 'chart', n: 'Chart', cat: 'Charts', aka: ['Charts'],
    short: 'Eine Grafik, die den Kurs im Zeitverlauf zeigt.',
    long: 'Unten läuft die Zeit, an der Seite steht der Preis. Steigt die Linie, wird die Aktie teurer. Mit Charts erkennst du Trends und Schwankungen. Sie zeigen aber nur die Vergangenheit, nicht die Zukunft.',
    ex: 'Im Depot siehst du jeden Kurs als Linie. Das ist ein Chart.', rel: ['trend', 'kerzenchart', 'volatilitaet'] },
  { id: 'trend', n: 'Trend', cat: 'Charts', aka: ['Aufwärtstrend', 'Abwärtstrend'],
    short: 'Die Richtung, in die ein Kurs über längere Zeit läuft.',
    long: 'Geht der Kurs über Wochen oder Monate nach oben, ist das ein Aufwärtstrend. Geht er nach unten, ist es ein Abwärtstrend. Kleine Zacken dazwischen sind normal. Ein Trend kann jederzeit drehen.',
    ex: 'Ein Kurs, der seit Monaten klettert, hat einen Aufwärtstrend.', rel: ['chart', 'volatilitaet'] },
  { id: 'kerzenchart', n: 'Kerzen-Chart', cat: 'Charts', aka: ['Kerzenchart', 'Kerze'],
    short: 'Ein Chart aus Kerzen, die je einen Zeitabschnitt zeigen.',
    long: 'Jede Kerze zeigt, wo der Kurs in einem Zeitraum gestartet und geendet hat. Der dünne Strich zeigt den Höchst- und den Tiefstkurs. Oft sind steigende Kerzen grün und fallende rot, je nach App.',
    ex: 'Eine Tageskerze zeigt Start, Ende, Hoch und Tief eines einzigen Tages.', rel: ['chart', 'trend'] },

  // ---- Sparen ----
  { id: 'sparplan', n: 'Sparplan', cat: 'Sparen', aka: ['Sparpläne'],
    short: 'Jeden Monat automatisch einen festen Betrag anlegen.',
    long: 'Bei einem Sparplan legst du regelmäßig denselben Betrag an, zum Beispiel 25 € im Monat, meist in einen ETF. Du musst keinen perfekten Zeitpunkt finden. Auch kleine Beträge können über Jahre wachsen, sicher ist das aber nie.',
    ex: '25 € pro Monat in einen Welt-ETF: Jeden Monat kaufst du automatisch ein kleines Stück.', rel: ['etf', 'durchschnittskosten', 'zinseszins'] },
  { id: 'durchschnittskosten', n: 'Durchschnittskosten-Effekt', cat: 'Sparen', aka: ['Durchschnittskosteneffekt'],
    short: 'Mal teuer, mal günstig gekauft: Der Preis mittelt sich.',
    long: 'Du legst jedes Mal denselben Betrag an. Ist der Kurs niedrig, bekommst du mehr Anteile, ist er hoch, weniger. So mittelt sich der Preis über die Zeit. Du musst nicht den perfekten Zeitpunkt finden. Einen Gewinn garantiert das aber nicht.',
    ex: '25 € bei Kurs 25 ergeben 1 Anteil. Bei Kurs 12,50 ergeben dieselben 25 € 2 Anteile.', rel: ['sparplan'] },
];

export const byId = (id: string) => GLOSSARY.find((t) => t.id === id);

// ---------- Suchen und sortieren ----------
// Umlaute vereinheitlichen: "Börse" und "Boerse" werden beide als "boerse" gesucht
const fold = (s: string) => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');

export function searchTerms(q: string, cat = 'Alle'): Term[] {
  const k = fold(q.trim());
  return GLOSSARY
    .filter((t) => (cat === 'Alle' || t.cat === cat) && (!k || fold([t.n, t.full || '', ...(t.aka || []), t.short].join(' ')).includes(k)))
    .sort((a, b) => (fold(a.n) < fold(b.n) ? -1 : 1));
}

// ---------- Begriffe in einem Text finden (für anklickbare Wörter in den Lektionen) ----------
const isLetter = (c: string | undefined) => !!c && /[a-zäöüß0-9]/.test(c);
const ENDS = ['en', 'es', 'er', 'n', 's', 'e']; // erlaubte Endungen: Aktie → Aktien, ETF → ETFs
const ALIASES = GLOSSARY.filter((t) => t.auto !== false).flatMap((t) => [t.n, ...(t.aka || [])].map((a) => ({ a: a.toLowerCase(), id: t.id })));

export type Seg = { t: string; id?: string };

// Zerlegt den Text in Stücke. Jeder Begriff wird nur beim ersten Auftreten markiert (id gesetzt).
// skip = ein Begriff, der nicht markiert werden soll (z. B. der, dessen Erklärung gerade offen ist)
export function linkify(text: string, skip?: string): Seg[] {
  const low = text.toLowerCase();
  const hits: { s: number; e: number; id: string }[] = [];
  for (const { a, id } of ALIASES) {
    if (id === skip) continue;
    let from = 0;
    for (;;) {
      const i = low.indexOf(a, from);
      if (i < 0) break;
      from = i + 1;
      if (i > 0 && isLetter(low[i - 1])) continue; // mitten in einem Wort
      let e = i + a.length;
      if (isLetter(low[e])) {
        const en = ENDS.find((x) => low.startsWith(x, e) && !isLetter(low[e + x.length]));
        if (!en) continue;
        e += en.length;
      }
      if (low[e] === '-' && isLetter(low[e + 1])) continue; // Teil eines Bindestrich-Worts (Börsen-Krise)
      hits.push({ s: i, e, id });
    }
  }
  hits.sort((x, y) => x.s - y.s || y.e - y.s - (x.e - x.s));
  const out: Seg[] = [];
  const used = new Set<string>();
  let pos = 0;
  for (const h of hits) {
    if (h.s < pos || used.has(h.id)) continue;
    if (h.s > pos) out.push({ t: text.slice(pos, h.s) });
    out.push({ t: text.slice(h.s, h.e), id: h.id });
    used.add(h.id);
    pos = h.e;
  }
  if (pos < text.length) out.push({ t: text.slice(pos) });
  return out;
}
