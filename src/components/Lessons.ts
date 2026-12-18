import { EXTRA_LESSONS } from '../content/extraLessons';
import { MORE_LESSONS } from '../content/moreLessons';
import { CHAPTERS } from '../lib/chapters';

// Hier stehen ALLE Lektionen der App, in der Reihenfolge des Lernpfads.
// Eine Lektion wird erst frei, wenn die davor geschafft ist (Schloss-Logik in MainApp).
// Neue Lektion = einfach einen neuen Block an der richtigen Stelle einfügen.
// icon = Ionicons-Symbol, a = Nummer der richtigen Antwort (0 = erste, 1 = zweite, ...)

// Fragetypen (Feld "type"; ohne type ist es Mehrfachauswahl wie bisher):
//   mc    { q, o, a, why, hint }                              o = Antworten, a = Nummer der richtigen
//   tf    { type: 'tf', q, a, why, hint }                     Wahr oder Falsch, a = true oder false
//   fill  { type: 'fill', q, text, bank, answer, why, hint }  Lückentext: ___ = eine Lücke, answer = die Wörter der Reihe nach, bank = alle Wörter zum Antippen
//   match { type: 'match', q, pairs, why, hint }              Zuordnen: pairs = [['links', 'rechts'], ...], 2 bis 5 Paare
// q = Frage oder Aufgabe, why = Erklärung nach der Antwort (bei „Richtig!“ und zur Lösung nach einem Fehler)
// hint = kurzer Tipp. Wird gerade nicht angezeigt, weil jede Frage nur einen Versuch hat.
// drill (optional) = Mini-Übung mit simulierten Kursen, die nach der richtigen Antwort angeboten wird.
//   Nur bei passenden Grundsatz-Fragen, nicht bei jeder. Die Übungen stehen in src/lib/drills.ts,
//   jede Übung hängt an genau einer Frage.
type Base = { q: string; why: string; hint: string; drill?: string };
export type MC = Base & { type?: 'mc'; o: string[]; a: number };
export type TF = Base & { type: 'tf'; a: boolean };
export type Fill = Base & { type: 'fill'; text: string; bank: string[]; answer: string[] };
export type Match = Base & { type: 'match'; pairs: [string, string][] };
export type Question = MC | TF | Fill | Match;
export type Lesson = {
  id: string;
  title: string;
  icon: string;
  min: number;
  xp: number; // XP-Belohnung beim ersten Abschluss
  coins: number; // Münzen-Belohnung beim ersten Abschluss
  soon?: boolean;
  cards: { e: string; t: string; x: string; fact: string }[];
  quiz: Question[];
  reward: string;
};

export const LESSONS: Lesson[] = [
  // 1 ------------------------------------------------------------
  {
    id: 'inflation', title: 'Warum nicht einfach Sparbuch?', icon: 'wallet', min: 2, xp: 40, coins: 20,
    cards: [
      { e: 'pricetag', t: 'Dein Eis wird teurer', x: 'Heute kostet ein Eis 2 €, in ein paar Jahren vielleicht 3 €. Alles wird mit der Zeit etwas teurer. Das nennt man Inflation.', fact: 'Inflation = alles wird nach und nach teurer.' },
      { e: 'wallet', t: 'Dein Geld wird weniger wert', x: 'Du hast 100 € im Schrank. Die Preise steigen, also kannst du später weniger dafür kaufen. Die Zahl bleibt gleich, aber der Wert schrumpft.', fact: 'Rumliegendes Geld verliert langsam an Kaufkraft.' },
      { e: 'trending-down', t: 'Das Sparbuch hinkt hinterher', x: 'Aufs Sparbuch gibt es oft nur wenig Zinsen. Steigen die Preise schneller, ist dein Geld am Ende trotzdem weniger wert. Es fühlt sich sicher an, kann aber still verlieren.', fact: 'Zu wenig Zinsen: Die Preise laufen davon.' },
      { e: 'rocket', t: 'Darum investieren Leute', x: 'Mit Aktien kann dein Geld mitwachsen, denn Firmen verkaufen ihre Sachen auch teurer. Sicher ist das nie, aber auf lange Sicht oft besser als nur rumliegen.', fact: 'Investieren kann helfen, mit den Preisen mitzuwachsen.' },
    ],
    quiz: [
      { q: 'Eis, Kino, Bus: Fast alles kostet in ein paar Jahren mehr als heute. Wie heißt das?', o: ['Inflation', 'Rabatt', 'Zinsen'], a: 0, why: 'Wird fast alles nach und nach teurer, nennt man das Inflation.', hint: 'Denk an Preise, die langsam steigen.' },
      { q: 'Du lässt 100 € zehn Jahre im Schrank liegen. Was stimmt?', o: ['Die 100 € werden von allein mehr', 'Du kannst später weniger dafür kaufen', 'Nichts ändert sich'], a: 1, why: 'Die Preise steigen, dein Geld kauft weniger.', hint: 'Was kostet dein Eis in zehn Jahren?' },
      { q: 'Warum reicht ein Sparbuch manchmal nicht?', o: ['Weil man sein Geld dort nie zurückbekommt', 'Weil dort jedes Jahr Geld verschwindet', 'Weil Preise schneller steigen können als Zinsen'], a: 2, why: 'Dann wächst das Geld langsamer als die Preise.', hint: 'Wer rennt schneller: die Zinsen oder die Preise?' },
      { type: 'tf', q: 'Wer investiert, kann mit den Preisen mitwachsen. Sicher ist das aber nie.', a: true, why: 'Auf lange Sicht hat das oft geklappt. Dein Geld kann dabei aber auch weniger werden.', hint: 'Gibt es an der Börse eine Garantie?' },
    ],
    reward: 'Du kennst jetzt den Gegner Nummer 1: die Inflation.\nWeiter geht es mit den Aktien!',
  },
  // 2 ------------------------------------------------------------
  {
    id: 'aktie', title: 'Was ist eine Aktie?', icon: 'briefcase', min: 2, xp: 50, coins: 25,
    cards: [
      { e: 'pizza', t: 'Eine Aktie ist ein Pizzastück', x: 'Eine Firma ist wie eine riesige Pizza. Sie teilt sie in winzige Stücke. Jedes Stück ist eine Aktie.', fact: 'Aktie = ein winziges Stück einer Firma.' },
      { e: 'game-controller', t: 'Dir gehört ein Stück von Nintendo', x: 'Kaufst du eine Nintendo-Aktie, gehört dir ein kleiner Teil der Firma. Läuft das Geschäft gut, wird dein Stück meist mehr wert. Läuft es schlecht, wird es weniger wert.', fact: 'Dein Stück kann mehr wert werden, aber auch weniger.' },
      { e: 'swap-horizontal', t: 'Viele wollen, Preis steigt', x: 'Wollen viele eine Aktie haben, steigt der Preis, so wie bei einem seltenen Sammelkärtchen. Floppt die neue Konsole, wollen alle ihre Aktie loswerden und der Preis sinkt.', fact: 'Viele Käufer: Preis hoch. Viele Verkäufer: Preis runter.' },
    ],
    quiz: [
      { q: 'Du kaufst eine Nintendo-Aktie. Was gehört dir dann?', o: ['Ein winziges Stück von Nintendo', 'Eine Konsole gratis', 'Ein Konto bei Nintendo'], a: 0, why: 'Eine Aktie ist ein Mini-Stück einer Firma.', hint: 'Denk an das Pizzastück.' },
      { q: 'Nintendo bringt eine Konsole raus, die alle haben wollen. Was macht die Aktie wohl?', o: ['Der Preis fällt sofort', 'Der Preis steigt wahrscheinlich', 'Dem Preis ist das egal'], a: 1, why: 'Viele Käufer treiben den Preis hoch.', hint: 'Viele wollen etwas haben. Was passiert mit dem Preis?' },
      { type: 'fill', q: 'Setze das richtige Wort ein.', text: 'Wollen alle ihre Aktie loswerden und kaum jemand kauft, dann ___ der Preis.', bank: ['steigt', 'sinkt', 'bleibt'], answer: ['sinkt'], why: 'Zu viele Verkäufer drücken den Preis.', hint: 'Stell dir ein Sammelkärtchen vor, das keiner mehr will.' },
      { type: 'tf', q: 'Mit einer Aktie kann dein Geld mehr werden, aber auch weniger.', a: true, why: 'Geht es der Firma gut, hilft das deinem Stück. Geht es ihr schlecht, verliert es an Wert.', hint: 'Was passiert, wenn es der Firma schlecht geht?' },
    ],
    reward: 'Du weißt jetzt, was eine Aktie ist.\nIn der Zeitreise wartet Spielgeld auf dich!',
  },
  // 3 ------------------------------------------------------------
  {
    id: 'boerse', title: 'Wie funktioniert die Börse?', icon: 'storefront', min: 3, xp: 50, coins: 25,
    cards: [
      { e: 'storefront', t: 'Die Börse ist ein Marktplatz', x: 'Stell dir einen riesigen Flohmarkt im Internet vor. Dort treffen sich Leute, die Aktien kaufen wollen, und Leute, die Aktien verkaufen wollen.', fact: 'Börse = digitaler Marktplatz für Aktien.' },
      { e: 'swap-horizontal', t: 'Käufer treffen Verkäufer', x: 'Du willst eine Aktie kaufen, jemand anderes will seine verkaufen. Die Börse bringt euch zusammen. Der Preis ist das, worauf ihr euch einigt.', fact: 'Der Preis entsteht aus Angebot und Nachfrage.' },
      { e: 'cart', t: 'Dein Depot ist dein Einkaufskonto', x: 'Du gehst nicht selbst an die Börse. Du kaufst über ein Depot bei einer Bank oder App. Dort liegen deine Aktien, so wie Geld auf einem Konto. Nur schwankt ihr Wert.', fact: 'Depot = das Konto für deine Aktien.' },
      { e: 'time', t: 'Der Kurs wackelt ständig', x: 'Der Kurs ist einfach der aktuelle Preis einer Aktie. Solange die Börse offen ist, ändert er sich dauernd. Ein Tag mit Minus ist ganz normal.', fact: 'Kurs = der aktuelle Preis einer Aktie.' },
    ],
    quiz: [
      { q: 'Was passiert an der Börse?', o: ['Käufer und Verkäufer von Aktien treffen sich', 'Firmen verkaufen dort ihre Produkte', 'Man bekommt dort Zinsen fürs Sparen'], a: 0, why: 'Die Börse ist ein Marktplatz für Aktien, wie ein riesiger Flohmarkt im Internet.', hint: 'Denk an einen Flohmarkt im Internet.' },
      { q: 'Wer bestimmt den Preis einer Aktie?', o: ['Der Chef der Firma', 'Die Bank, bei der dein Depot ist', 'Käufer und Verkäufer zusammen'], a: 2, why: 'Angebot und Nachfrage machen den Preis. Keiner kann ihn allein festlegen.', hint: 'Wie auf dem Flohmarkt: Es zählt, was beide zahlen wollen.' },
      { q: 'Wo liegen deine gekauften Aktien?', o: ['Auf deinem Sparbuch', 'In deinem Depot', 'Als Papier bei dir zu Hause'], a: 1, why: 'Das Depot ist das Konto für deine Aktien.', hint: 'Es ist wie ein Konto, nur für Aktien.' },
      { type: 'tf', q: 'Deine Aktie ist heute ein bisschen im Minus. Dann muss etwas Schlimmes passiert sein.', a: false, why: 'Kurse wackeln ständig. Ein Tag mit Minus ist ganz normal.', hint: 'Wie oft ändert sich ein Kurs?' },
      { type: 'match', q: 'Verbinde jeden Begriff mit seiner Bedeutung.', pairs: [['Börse', 'Marktplatz für Aktien'], ['Depot', 'Konto für deine Aktien'], ['Kurs', 'Aktueller Preis einer Aktie']], why: 'Die Börse ist der Marktplatz, das Depot dein Konto und der Kurs der Preis.', hint: 'Marktplatz, Konto, Preis: Was passt wozu?' },
    ],
    reward: 'Du kennst jetzt den Marktplatz der Aktien.\nBald probierst du ihn unter „Märkte“ aus: mit echten Kursen und Spielgeld.',
  },
  // 4 ------------------------------------------------------------
  {
    id: 'chart', title: 'Wie lese ich einen Chart?', icon: 'stats-chart', min: 3, xp: 60, coins: 30,
    cards: [
      { e: 'stats-chart', t: 'Ein Chart ist ein Kurs-Tagebuch', x: 'Ein Chart zeigt, wie sich der Kurs einer Aktie über die Zeit verändert. Unten läuft die Zeit von links nach rechts, an der Seite steht der Preis. Steigt die Linie, wird die Aktie teurer, fällt sie, wird sie billiger.', fact: 'Chart = der Kurs im Zeitverlauf.' },
      { e: 'analytics', t: 'Kerzen zeigen mehr', x: 'Statt einer Linie kann ein Chart auch Kerzen zeigen. Eine Kerze steht zum Beispiel für einen Tag: Grün heißt gestiegen, Rot gefallen. Der dünne Strich zeigt, wie hoch und wie tief es an diesem Tag ging.', fact: 'Eine Kerze = ein ganzer Tag auf einen Blick.' },
      { e: 'trending-up', t: 'Zeitraum und Trend', x: 'Über eine Woche wirkt ein Kurs oft wild, über zehn Jahre meist ruhiger. Geht die Linie lange nach oben, ist das ein Aufwärtstrend, geht sie lange nach unten, ein Abwärtstrend. Kleine Zacken dazwischen sind normal.', fact: 'Trend = die Richtung über längere Zeit.' },
      { e: 'pulse', t: 'Schwankung und Vorsicht', x: 'Wie stark der Kurs hin und her springt, nennt man Schwankung. Ein Chart zeigt nur, was schon passiert ist, die Zukunft verrät er nicht. Auch ein langer Aufwärtstrend kann drehen.', fact: 'Ein Chart zeigt die Vergangenheit, keine Garantie.' },
    ],
    quiz: [
      { q: 'Was zeigt ein Chart?', o: ['Wie sich ein Kurs über die Zeit verändert', 'Wie viele Leute in einer Firma arbeiten', 'Wie viel Geld du auf dem Konto hast'], a: 0, why: 'Ein Chart zeigt den Kurs im Zeitverlauf.', hint: 'Denk an das Kurs-Tagebuch.', drill: 'chart' },
      { type: 'tf', q: 'Die Linie geht seit drei Monaten nach oben. Also steigt der Kurs morgen sicher weiter.', a: false, why: 'Ein Chart zeigt nur, was schon passiert ist. Was morgen kommt, weiß niemand.', hint: 'Schaut ein Chart nach vorn oder zurück?' },
      { type: 'fill', q: 'Setze das richtige Wort ein.', text: 'Geht der Kurs über längere Zeit nach oben, nennt man das einen ___.', bank: ['Abwärtstrend', 'Seitwärtstrend', 'Aufwärtstrend'], answer: ['Aufwärtstrend'], why: 'Steigt der Kurs über längere Zeit, ist das ein Aufwärtstrend.', hint: 'Die Linie geht nach oben.' },
      { type: 'match', q: 'Verbinde jeden Begriff mit seiner Bedeutung.', pairs: [['Linie', 'Der Kurs im Zeitverlauf'], ['Kerze', 'Ein Tag mit Hoch und Tief'], ['Trend', 'Richtung über längere Zeit'], ['Schwankung', 'Wie stark der Kurs springt']], why: 'Die Linie zeigt den Weg, der Trend die Richtung, die Schwankung das Gewackel.', hint: 'Weg, Tag, Richtung oder Sprünge?' },
    ],
    reward: 'Du kannst jetzt Charts lesen.\nDer Tab Märkte ist offen: Dort siehst du echte Kurse, als Linie und als Kerzen!',
  },
  // 5 ------------------------------------------------------------
  {
    id: 'wege', title: 'Zwei Wege zum Gewinn', icon: 'trending-up', min: 3, xp: 60, coins: 30,
    cards: [
      { e: 'trending-up', t: 'Weg 1: Der Kurs steigt', x: 'Du kaufst eine Aktie für 50 € und verkaufst sie später für 60 €. Die 10 € Plus sind dein Kursgewinn. Fällt der Kurs und du verkaufst, machst du Verlust.', fact: 'Kursgewinn = Verkaufspreis minus Kaufpreis.' },
      { e: 'gift', t: 'Weg 2: Die Firma teilt aus', x: 'Manche Firmen geben einen Teil ihres Gewinns an alle weiter, denen ihre Aktien gehören. Das ist die Dividende. Pflicht ist sie nicht: Läuft es schlecht, kann sie ausfallen.', fact: 'Dividende = ein Teil vom Gewinn der Firma.' },
      { e: 'cash', t: 'Beides zusammen zählt', x: 'Dein Gesamtgewinn ist Kursgewinn plus Dividende. Manche Aktien steigen stark und zahlen nichts aus. Andere steigen langsamer und zahlen dafür regelmäßig.', fact: 'Gesamtgewinn = Kursgewinn + Dividende.' },
      { e: 'bulb', t: 'Keine Dividende ist okay', x: 'Spotify zahlt zum Beispiel keine Dividende, die Firma steckt ihr Geld lieber ins Wachstum. Coca-Cola zahlt dagegen regelmäßig. Beides kann sinnvoll sein.', fact: 'Keine Dividende heißt nicht schlecht.' },
    ],
    quiz: [
      { type: 'fill', q: 'Setze das richtige Wort ein.', text: 'Du kaufst für 50 € und verkaufst für 60 €. Die 10 € Plus heißen ___.', bank: ['Dividende', 'Kursgewinn', 'Zinsen'], answer: ['Kursgewinn'], why: 'Du hast teurer verkauft, als du gekauft hast: Das ist dein Kursgewinn.', hint: 'Der Kurs ist gestiegen.' },
      { q: 'Eine Firma schickt dir Geld, weil dir ein Stück von ihr gehört. Wie heißt das?', o: ['Zinsen', 'Dividende', 'Taschengeld'], a: 1, why: 'Die Firma gibt einen Teil ihres Gewinns weiter. Zinsen bekommst du dagegen fürs Sparen.', hint: 'Ein Teil vom Gewinn der Firma.' },
      { q: 'Deine Aktie zahlt keine Dividende. Wie kannst du trotzdem Gewinn machen?', o: ['Gar nicht, ohne Dividende gibt es nie Gewinn', 'Wenn der Kurs fällt und du dann verkaufst', 'Wenn der Kurs steigt und du dann verkaufst'], a: 2, why: 'Auch ein steigender Kurs bringt dir Gewinn.', hint: 'Es gibt noch Weg 1.' },
      { q: 'Du kaufst eine Aktie für 20 €, bekommst 1 € Dividende und verkaufst sie für 23 €. Wie viel Gewinn ist das zusammen?', o: ['4 €', '3 €', '24 €'], a: 0, why: '3 € Kursgewinn plus 1 € Dividende sind 4 €.', hint: 'Beide Wege zählen zusammen.' },
    ],
    reward: 'Du kennst jetzt beide Wege, wie Aktien Gewinn bringen können.\nNach jeder Zeitreise-Mission zeigt dir ein Hinweis, welche Rolle Dividenden spielen.',
  },
  // 6 ------------------------------------------------------------
  {
    id: 'risiko', title: 'Risiko und Streuung', icon: 'pie-chart', min: 3, xp: 60, coins: 30,
    cards: [
      { e: 'basket', t: 'Nicht alle Eier in einen Korb', x: 'Stell dir vor, du trägst alle deine Eier in einem einzigen Korb. Fällt er runter, ist alles kaputt. Bei Aktien ist das genauso: Steckt dein ganzes Geld in einer Firma und die hat Pech, ist viel davon weg.', fact: 'Nicht alles in einen Korb legen!' },
      { e: 'trending-down', t: 'Firmen-Risiko: Eine Firma hat Pech', x: 'Stell dir vor, eine Schuh-Firma kann nicht liefern und ihr Kurs rutscht ab. Wer nur diese eine Aktie hat, spürt das voll. Das ist das Firmen-Risiko: Es trifft nur eine Firma.', fact: 'Firmen-Risiko: Nur eine Firma ist betroffen.' },
      { e: 'pie-chart', t: 'Streuung: Verteile dein Geld', x: 'Du kaufst ein bisschen Nintendo, ein bisschen Adidas und ein bisschen Spotify. Hat eine Firma einen schlechten Monat, können die anderen das abfedern. Das nennt man Streuung.', fact: 'Streuung = Geld auf mehrere Firmen verteilen.' },
      { e: 'shield-checkmark', t: 'Markt-Risiko: Alles wackelt', x: 'Manchmal fällt der ganze Markt, zum Beispiel bei einer Krise. Streuung hilft gegen Firmen-Pech, aber nicht gegen jeden Absturz.', fact: 'Streuung schützt vor Firmen-Pech, nicht vor jedem Absturz.' },
    ],
    quiz: [
      { q: 'Dein ganzes Taschengeld steckt in einer einzigen Firma. Die hat Pech. Was passiert?', o: ['Dein ganzes Geld ist betroffen', 'Nichts, Aktien sind immer sicher', 'Die Bank zahlt alles zurück'], a: 0, why: 'Alles liegt in einem Korb. Geht es dieser Firma schlecht, trifft es dein ganzes Geld.', hint: 'Denk an den Korb mit den Eiern.' },
      { q: 'Welcher Plan verteilt das Risiko am besten?', o: ['Alles in Nintendo', 'Alles in Adidas, weil der Kurs gerade fällt', 'Etwas in Nintendo, Adidas und Spotify'], a: 2, why: 'Drei Firmen sind drei Körbe, nicht nur einer.', hint: 'Nicht alles auf eine Karte setzen.', drill: 'streuen' },
      { q: 'Der ganze Markt rutscht wegen einer Krise ab. Was stimmt?', o: ['Streuung verhindert jeden Verlust', 'Auch ein gestreutes Depot kann fallen', 'Dann steigen alle Aktien sofort'], a: 1, why: 'Streuung hilft, aber sie ist kein Schutzschild.', hint: 'Streuung hilft gegen Firmen-Pech, nicht gegen alles.' },
      { type: 'fill', q: 'Setze das richtige Wort ein.', text: 'Wer sein Geld auf mehrere Firmen verteilt, nutzt die ___.', bank: ['Inflation', 'Streuung', 'Dividende'], answer: ['Streuung'], why: 'Streuung verteilt das Risiko auf mehrere Firmen.', hint: 'Nicht alle Eier in einen Korb.' },
      { type: 'tf', q: 'Heute fallen fast alle Kurse gleichzeitig. Das ist ein Firmen-Risiko.', a: false, why: 'Fällt fast alles, ist es das Markt-Risiko. Ein Firmen-Risiko trifft nur eine einzelne Firma.', hint: 'Ist eine Firma schuld oder der ganze Markt?' },
    ],
    reward: 'Du weißt jetzt, warum man nicht alles auf eine Karte setzt.\nProbier es in der Zeitreise aus!',
  },
  // 7 ------------------------------------------------------------
  {
    id: 'etf', title: 'Einzelaktien vs. ETFs', icon: 'layers', min: 3, xp: 70, coins: 35,
    cards: [
      { e: 'musical-notes', t: 'Einzelaktie = ein Song', x: 'Bei einer Einzelaktie suchst du dir eine einzelne Firma aus, wie einen einzelnen Song. Läuft sie gut, freust du dich. Floppt sie, hörst du den Flop ganz laut.', fact: 'Einzelaktie = du wählst selbst eine Firma.' },
      { e: 'albums', t: 'ETF = die ganze Playlist', x: 'Ein ETF ist ein Paket mit vielen Firmen, oft sind es Hunderte. Statt einen Song zu kaufen, nimmst du die ganze Playlist. Mit einem einzigen Kauf bist du bei vielen Firmen dabei.', fact: 'ETF = Playlist aus Aktien.' },
      { e: 'earth', t: 'Welt-ETF: einmal um den Globus', x: 'Ein Welt-ETF enthält Firmen aus vielen Ländern. Du musst nichts aussuchen, die Streuung ist schon eingebaut. Man nennt das passiv investieren: Der ETF folgt einfach dem Markt.', fact: 'Passiv = der ETF folgt einfach dem Markt.' },
      { e: 'trending-up', t: 'Einfach, aber nicht risikofrei', x: 'Einzelaktien brauchen Zeit und Wissen. ETFs sind einfacher und oft günstiger. Aber Achtung: Fällt der ganze Markt, fällt auch dein ETF.', fact: 'Einfach heißt nicht ohne Risiko.' },
    ],
    quiz: [
      { q: 'Du willst mit nur einem Kauf bei vielen Firmen dabei sein. Was passt?', o: ['Eine Einzelaktie', 'Ein ETF', 'Ein Sparbuch'], a: 1, why: 'Ein ETF packt viele Firmen in ein Paket.', hint: 'Welches Wort steht für die Playlist?' },
      { type: 'tf', q: 'Bei einem Welt-ETF musst du keine einzelnen Firmen aussuchen.', a: true, why: 'Die Firmen stecken schon im Paket. Die Streuung ist eingebaut.', hint: 'Kaufst du Songs oder die Playlist?' },
      { q: 'Dein Welt-ETF ist diesen Monat gefallen. Woran kann das liegen?', o: ['Er enthält nur eine einzige Firma', 'Du hast beim Kauf etwas falsch gemacht', 'Auch der ganze Markt fällt manchmal'], a: 2, why: 'Ein ETF folgt dem Markt, auch nach unten.', hint: 'Er folgt dem Markt, egal wohin der geht.' },
      { type: 'match', q: 'Was passt zusammen?', pairs: [['Einzelaktie', 'Eine einzelne Firma'], ['ETF', 'Ein Paket aus vielen Firmen'], ['Welt-ETF', 'Firmen aus vielen Ländern'], ['Passiv', 'Einfach dem Markt folgen']], why: 'Eine Einzelaktie ist ein Song, ein ETF die ganze Playlist.', hint: 'Song, Playlist, Globus.' },
    ],
    reward: 'Du kannst jetzt Einzelaktien und ETFs auseinanderhalten.\nIm Tab Märkte findest du beides zum Vergleichen.',
  },
  // 8 ------------------------------------------------------------
  {
    id: 'zins', title: 'Zinseszins', icon: 'leaf', min: 3, xp: 80, coins: 40,
    cards: [
      { e: 'leaf', t: 'Dein Geld bekommt Zinsen', x: 'Auf dein Geld kannst du Zinsen oder Gewinne bekommen. Das ist wie ein Samen, aus dem etwas wächst. Und jetzt kommt der Trick ...', fact: 'Zinsen sind Geld auf dein Geld.' },
      { e: 'snow', t: 'Der Schneeball-Effekt', x: 'Das Geld, das du dazubekommst, lässt du liegen. Nächstes Jahr bringt auch dieses Geld wieder Geld. Wie ein Schneeball, der beim Rollen immer größer wird.', fact: 'Zinseszins = Zinsen auf deine Zinsen.' },
      { e: 'calculator', t: 'Ein Rechenbeispiel', x: 'Mit 10 % Plus pro Jahr werden aus 100 € erst 110 €, dann 121 €, dann 133 €. Jedes Jahr kommt mehr dazu als im Jahr davor. Das ist nur ein Beispiel, keine Garantie.', fact: 'Jedes Jahr wächst es ein Stück schneller.' },
      { e: 'hourglass', t: 'Zeit ist dein Turbo', x: 'Je früher du startest, desto länger rollt der Schneeball. Auch kleine Beträge können über viele Jahre groß werden. Aber: Kurse schwanken und Gewinne sind nie sicher.', fact: 'Früh anfangen und Geduld haben.' },
    ],
    quiz: [
      { q: 'Was ist Zinseszins?', o: ['Zinsen auf deine Zinsen', 'Eine Gebühr der Bank', 'Zinsen nur im ersten Jahr'], a: 0, why: 'Dein Gewinn bekommt selbst wieder Gewinn.', hint: 'Denk an den Schneeball.' },
      { q: '100 € wachsen um 10 % im Jahr. Wie viel sind es nach einem Jahr?', o: ['100 €', '110 €', '200 €'], a: 1, why: '10 % von 100 € sind 10 €. Also 110 €.', hint: '10 Prozent von 100 sind 10.' },
      { q: 'Aus 100 € wurden nach einem Jahr 110 €. Im zweiten Jahr kommen wieder 10 % dazu. Wie viel hast du dann?', o: ['120 €', '130 €', '121 €'], a: 2, why: '10 % von 110 € sind 11 €. Auch die 10 € vom ersten Jahr haben mitverdient.', hint: '10 Prozent von 110, nicht von 100.' },
      { type: 'tf', q: 'Je früher du anfängst, desto stärker kann der Zinseszins wirken.', a: true, why: 'Mit jedem Jahr rollt der Schneeball weiter. Sicher sind Gewinne trotzdem nie.', hint: 'Je länger der Schneeball rollt, desto größer wird er.' },
    ],
    reward: 'Du kennst jetzt den Schneeball-Effekt.\nIn der Zeitreise kannst du 30 Jahre in einer Minute erleben!',
  },
  // 9 ------------------------------------------------------------
  {
    id: 'panik', title: 'Warum Panik teuer wird', icon: 'alert-circle', min: 3, xp: 70, coins: 35,
    cards: [
      { e: 'rainy', t: 'Plötzlich fallen die Kurse', x: 'Manchmal stürzen fast alle Kurse auf einmal ab. Das heißt Crash. Im Frühjahr 2020 verloren viele Börsen in wenigen Wochen rund ein Drittel an Wert. Das fühlt sich schlimm an, gehört aber zur Börse dazu.', fact: 'Crash = viele Kurse stürzen auf einmal ab.' },
      { e: 'flash', t: 'Panik: Alle wollen raus', x: 'Bekommen viele gleichzeitig Angst, verkaufen sie hektisch. Das drückt die Kurse noch tiefer. Solange du nicht verkaufst, kann sich dein Minus noch ändern. Mit dem Verkauf wird es endgültig.', fact: 'Panikverkauf = das Minus wird endgültig.' },
      { e: 'calculator', t: 'Die gemeine Rechnung', x: 'Fällt dein Depot um 50 %, brauchst du danach 100 % Plus, um wieder beim Startwert zu landen. Aus 100 € werden erst 50 €, und diese 50 € müssen sich verdoppeln. Je tiefer der Absturz, desto länger der Weg zurück.', fact: 'Minus 50 % braucht Plus 100 % zum Ausgleich.' },
      { e: 'shield-checkmark', t: 'Ruhe bewahren hilft', x: '2020 erholten sich viele große Märkte nach einigen Monaten, nach anderen Krisen dauerte es Jahre. Wer alles verkauft hat, ist dann nicht mehr dabei. Darum vorher planen und nur Geld anlegen, das du lange nicht brauchst.', fact: 'Plan, Streuung und Geduld helfen gegen Panik.' },
    ],
    quiz: [
      { q: 'Dein Depot ist um 50 % gefallen. Wie viel Plus brauchst du, um wieder auf den Startwert zu kommen?', o: ['50 %', '75 %', '100 %'], a: 2, why: 'Aus 50 € brauchst du 100 % Plus, damit wieder 100 € daraus werden.', hint: 'Rechne: Aus 100 € werden 50 €. Wie viel muss dazukommen, um wieder 100 € zu haben?' },
      { type: 'tf', q: 'Ein Minus im Depot wird erst endgültig, wenn du verkaufst.', a: true, why: 'Bis dahin kann der Kurs wieder steigen oder weiter fallen. Sicher weiß das niemand.', hint: 'Was kann noch passieren, solange du die Aktie behältst?', drill: 'panik' },
      { type: 'fill', q: 'Setze das richtige Wort ein.', text: 'Wenn in einer Krise fast alle gleichzeitig ___, fallen die Kurse noch tiefer.', bank: ['kaufen', 'verkaufen', 'abwarten'], answer: ['verkaufen'], why: 'Viele Verkäufer und kaum Käufer: Das drückt die Kurse immer weiter.', hint: 'Was drückt den Preis?' },
      { q: 'Die Kurse stürzen ab, und alle reden von einer Krise. Was hilft dir am meisten?', o: ['Schnell verkaufen wie alle anderen', 'Ein Plan, den du vorher gemacht hast', 'Jede Stunde nachschauen'], a: 1, why: 'Wer vorher weiß, warum und wie lange er anlegt, muss in der Panik nichts entscheiden.', hint: 'Wann denkst du am klarsten: vorher oder mittendrin?' },
    ],
    reward: 'Du weißt jetzt, warum Panik teuer wird.\nTeste deine Nerven in der Zeitreise: Der Crash-Test wartet!',
  },
  // 10 ------------------------------------------------------------
  {
    id: 'sparplan', title: 'Dein erster Sparplan', icon: 'calendar', min: 4, xp: 90, coins: 45,
    cards: [
      { e: 'calendar', t: 'Klein anfangen, dranbleiben', x: 'Bei einem Sparplan legst du jeden Monat einen festen Betrag an, zum Beispiel 25 €. Das läuft automatisch, wie ein Abo für deine Zukunft. Du musst nicht auf den perfekten Moment warten.', fact: 'Sparplan = fester Betrag, regelmäßig, automatisch.' },
      { e: 'layers', t: 'Oft mit einem ETF', x: 'Viele Sparpläne laufen in einen Welt-ETF. Mit jeder Rate kaufst du ein kleines Stück vom ganzen Paket. Die Streuung ist schon eingebaut und du musst keine einzelne Firma aussuchen.', fact: 'Sparplan + ETF = einfach und gestreut.' },
      { e: 'swap-horizontal', t: 'Mal teuer, mal günstig', x: 'Für 25 € bekommst du bei hohen Kursen weniger Anteile und bei niedrigen mehr. So kaufst du mit der Zeit zu einem Durchschnittspreis, das ist der Durchschnittskosten-Effekt. Du musst also nicht den perfekten Zeitpunkt finden.', fact: 'Mal teuer, mal günstig gekauft: Der Preis mittelt sich.' },
      { e: 'calculator', t: 'Was kleine Beträge schaffen', x: '50 € im Monat sind in 10 Jahren 6.000 €. Bei angenommenen 5 % Plus pro Jahr könnten daraus etwa 7.700 € werden, aber das ist nur ein Rechenbeispiel. Je früher du startest, desto mehr hilft dir der Zinseszins.', fact: 'Früh starten, regelmäßig sparen, Geduld haben.' },
      { e: 'shield-checkmark', t: 'Das solltest du vorher wissen', x: 'Für ein echtes Depot brauchst du unter 18 deine Eltern. Vergleiche vorher die Gebühren und lege nur Geld an, das du lange nicht brauchst. Diese App ist ein Lernspiel und keine Anlageberatung.', fact: 'Gebühren prüfen und nur Geld anlegen, das du lange nicht brauchst.' },
    ],
    quiz: [
      { q: 'Du sparst jeden Monat 25 €. Der Kurs fällt. Was passiert beim nächsten Kauf?', o: ['Du bekommst für 25 € mehr Anteile', 'Der Sparplan wird gelöscht', 'Du bekommst für 25 € weniger Anteile'], a: 0, why: 'Ist der Kurs niedriger, bekommst du für denselben Betrag mehr Anteile.', hint: 'Niedriger Preis: Wie viele Stücke bekommst du für 25 €?', drill: 'sparplan' },
      { type: 'tf', q: 'Für einen Sparplan musst du den perfekten Einstiegszeitpunkt finden.', a: false, why: 'Du kaufst regelmäßig und musst nicht raten, wann der Kurs am tiefsten ist.', hint: 'Wann kaufst du bei einem Sparplan: einmal oder regelmäßig?' },
      { type: 'fill', q: 'Setze die richtigen Wörter ein.', text: 'Ein Sparplan in einen ___ verteilt dein Geld auf viele ___.', bank: ['Firmen', 'Steuern', 'ETF'], answer: ['ETF', 'Firmen'], why: 'Ein ETF bündelt viele Firmen, so streust du dein Geld.', hint: 'Welches Paket enthält viele Firmen?' },
      { q: 'Welches Geld passt in einen Sparplan?', o: ['Das Geld für die Klassenfahrt nächsten Monat', 'Geld, das du dir geliehen hast', 'Geld, das du lange nicht brauchst'], a: 2, why: 'Kurse können jahrelang unten sein. Geld, das du bald brauchst, gehört aufs Konto.', hint: 'Welches Geld hat am meisten Zeit?' },
      { type: 'match', q: 'Verbinde jeden Begriff mit seiner Bedeutung.', pairs: [['Sparplan', 'Fester Betrag, jeden Monat'], ['ETF', 'Ein Paket aus vielen Aktien'], ['Zinseszins', 'Zinsen auf deine Zinsen'], ['Streuung', 'Nicht alles in einen Korb']], why: 'Mit einem Sparplan in einen ETF nutzt du Streuung und Zinseszins.', hint: 'Regelmäßig, Paket, Schneeball, Korb.' },
    ],
    reward: 'Du kennst jetzt den Weg zum ersten Sparplan.\nKlein anfangen, dranbleiben, Geduld haben!',
  },
  ...MORE_LESSONS,
  ...EXTRA_LESSONS,
];

// Die Lektionen stehen in der Reihenfolge des Lernpfads (Kapitel für Kapitel), nicht in der Reihenfolge der Dateien.
const RANK = new Map(CHAPTERS.flatMap((c) => c.lessons).map((id, i) => [id, i] as [string, number]));
LESSONS.sort((a, b) => (RANK.get(a.id) ?? 999) - (RANK.get(b.id) ?? 999));

// Bei Mehrfachauswahl werden die Antworten pro Frage fest durchgedreht, damit die richtige Antwort nicht immer an der gleichen Stelle steht.
LESSONS.forEach((l, li) =>
  l.quiz.forEach((q) => {
    if (q.type && q.type !== 'mc') return; // Wahr/Falsch, Lückentext und Zuordnen mischen sich selbst
    const m = q as MC;
    const r = (li + 1) % m.o.length;
    if (r) { m.o = [...m.o.slice(r), ...m.o.slice(0, r)]; m.a = (m.a - r + m.o.length) % m.o.length; }
  })
);
