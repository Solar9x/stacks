// Daily Stories: Jeden Tag kommt die nächste Story aus dieser Liste (nach 21 Tagen geht es von vorn los).
// Eine Story hat 3 Karten und eine Mini-Frage. Neue Story = einfach unten einen Block anhängen.
//
// Kartenarten (Feld k):
//   fact  { icon, t, x }                          „Wusstest du?“: Symbol, Überschrift, Text
//   myth  { claim, myth, x }                      „Mythos oder Fakt?“: Behauptung, myth = true heißt Mythos, x = Erklärung
//   calc  { t, a, b, dec?, pre?, post?, x }       „Rechenbeispiel“: a = Ausgangslage, b = Ergebnis (zählt hoch), dec = Nachkommastellen
//   tip   { t, items }                            „Profi-Tipp“: Überschrift und 2 bis 3 kurze Punkte
// Mini-Frage: { q, o, a, why } (a = Nummer der richtigen Antwort) oder { type: 'tf', q, a: true/false, why }
//
// Regeln: einfache Sprache, du-Form, keine Anlageberatung, keine Gewinnversprechen. Beispiele immer als Beispiel kennzeichnen.

export type StorySlide =
  | { k: 'fact'; icon: string; t: string; x: string }
  | { k: 'myth'; claim: string; myth: boolean; x: string }
  | { k: 'calc'; t: string; a: string; b: number; dec?: number; pre?: string; post?: string; x: string }
  | { k: 'tip'; t: string; items: string[] };
export type StoryQ = { type?: 'mc'; q: string; o: string[]; a: number; why: string } | { type: 'tf'; q: string; a: boolean; why: string };
export type DailyStory = { id: string; title: string; icon: string; c: [string, string]; slides: StorySlide[]; q: StoryQ };

export const STORIES: DailyStory[] = [
  {
    id: 'inflation', title: 'Der stille Preis-Dieb', icon: 'cash', c: ['#6D3FD6', '#2F80ED'],
    slides: [
      { k: 'fact', icon: 'ice-cream', t: 'Alles wird teurer', x: 'Ein Eis kostet heute mehr als vor zehn Jahren. Wenn Preise mit der Zeit steigen, nennt man das Inflation.' },
      { k: 'calc', t: 'So viel kostet dein Eis in 10 Jahren', a: 'heute 2 €', b: 2.69, dec: 2, post: ' €', x: 'Beispiel mit 3 % Inflation pro Jahr. Dasselbe Eis wird also gut ein Drittel teurer.' },
      { k: 'myth', claim: 'Auf dem Sparbuch kann mein Geld an Wert verlieren.', myth: false, x: 'Steigen die Preise schneller als die Zinsen, kaufst du später weniger für dasselbe Geld.' },
    ],
    q: { q: 'Was bedeutet Inflation?', o: ['Aktien fallen', 'Preise steigen mit der Zeit', 'Zinsen werden verboten'], a: 1, why: 'Inflation heißt: Alles wird nach und nach teurer.' },
  },
  {
    id: 'zinseszins', title: 'Geld, das Geld verdient', icon: 'leaf', c: ['#1F9D6B', '#0F5B43'],
    slides: [
      { k: 'fact', icon: 'leaf', t: 'Der Zinseszins', x: 'Bekommst du Zinsen, gibt es im nächsten Jahr auch Zinsen auf diese Zinsen. So wächst Geld wie ein Schneeball.' },
      { k: 'calc', t: '100 € nach 10 Jahren', a: '100 € mit 5 % pro Jahr', b: 163, post: ' €', x: 'Nur ein Beispiel: Ohne Zinseszins wären es 150 €. Sicher sind 5 % im Jahr aber nie.' },
      { k: 'tip', t: 'So hilft dir die Zeit', items: ['Früh anfangen, auch mit wenig Geld', 'Zinsen liegen lassen statt ausgeben', 'Geduld haben: Der Effekt wird mit den Jahren stärker'] },
    ],
    q: { type: 'tf', q: 'Beim Zinseszins bekommst du auch Zinsen auf frühere Zinsen.', a: true, why: 'Deshalb wächst das Geld mit der Zeit immer schneller.' },
  },
  {
    id: 'aktie', title: 'Ein Stück Firma', icon: 'pizza', c: ['#F2994A', '#EF5A45'],
    slides: [
      { k: 'fact', icon: 'pizza', t: 'Eine Aktie ist ein Firmen-Stück', x: 'Eine Firma teilt sich in viele kleine Stücke auf. Mit einer Aktie gehört dir eines davon.' },
      { k: 'calc', t: 'So viel ist die Firma wert', a: '1 Mio. Aktien × 50 €', b: 50, post: ' Mio. €', x: 'Anzahl der Aktien mal Kurs ergibt den Börsenwert der Firma.' },
      { k: 'myth', claim: 'Aktien sind nur was für Reiche.', myth: true, x: 'Viele Anbieter erlauben schon kleine Beträge. Unter 18 geht das nur zusammen mit deinen Eltern über ein Junior-Depot.' },
    ],
    q: { q: 'Was bekommst du mit einer Aktie?', o: ['Feste Zinsen', 'Ein Produkt der Firma gratis', 'Ein kleines Stück der Firma'], a: 2, why: 'Dir gehört ein Teil der Firma, nur eben ein sehr kleiner.' },
  },
  {
    id: 'streuung', title: 'Nicht alle Eier in einen Korb', icon: 'basket', c: ['#0EA5A4', '#1C4E80'],
    slides: [
      { k: 'fact', icon: 'basket', t: 'Streuen heißt verteilen', x: 'Fällt ein Korb mit allen Eiern runter, ist alles kaputt. Mit mehreren Körben passiert das nicht so leicht. Genauso ist es mit Geld.' },
      { k: 'calc', t: 'Eine von zehn Firmen geht pleite', a: 'Geld auf 10 Firmen verteilt', b: 10, post: ' %', x: 'Dann trifft es nur etwa ein Zehntel deines Geldes. Steckt alles in dieser einen Firma, wären es 100 %.' },
      { k: 'tip', t: 'So streust du', items: ['Mehrere Firmen statt nur einer', 'Verschiedene Branchen und Länder', 'Ein ETF bündelt viele Firmen auf einmal'] },
    ],
    q: { q: 'Warum streut man sein Geld?', o: ['Damit ein Flop nicht alles kaputt macht', 'Damit man garantiert gewinnt', 'Weil eine Firma zu teuer ist'], a: 0, why: 'Streuung senkt das Risiko. Garantieren kann sie aber nichts.' },
  },
  {
    id: 'etf', title: 'Der ETF-Einkaufskorb', icon: 'cart', c: ['#2F80ED', '#1B2A4A'],
    slides: [
      { k: 'fact', icon: 'cart', t: 'Viele Aktien in einem Korb', x: 'Ein ETF ist wie ein Einkaufskorb voller Aktien. Du kaufst den ganzen Korb auf einmal statt jede Aktie einzeln.' },
      { k: 'calc', t: 'In einem Welt-ETF stecken', a: 'ein einziger ETF', b: 1000, pre: 'über ', post: ' Firmen', x: 'Viele ETFs folgen einer festen Liste, zum Beispiel mit großen Firmen aus vielen Ländern.' },
      { k: 'myth', claim: 'Ein ETF kann nicht an Wert verlieren.', myth: true, x: 'Fällt der ganze Markt, fällt auch der ETF. Er verteilt nur das Risiko einzelner Firmen.' },
    ],
    q: { type: 'tf', q: 'Geht eine Firma im Welt-ETF pleite, ist dein ganzes Geld weg.', a: false, why: 'Im Welt-ETF stecken über tausend Firmen. Eine einzelne Pleite spürst du kaum.' },
  },
  {
    id: 'dividende', title: 'Ein Stück vom Gewinn', icon: 'gift', c: ['#E8A100', '#B5461B'],
    slides: [
      { k: 'fact', icon: 'gift', t: 'Die Dividende', x: 'Macht eine Firma Gewinn, zahlt sie manchmal einen Teil davon an alle aus, denen ihre Aktien gehören. Das ist die Dividende.' },
      { k: 'calc', t: 'So viel bekommst du', a: '10 Aktien × 0,50 €', b: 5, dec: 2, post: ' €', x: 'Zahlt die Firma 0,50 € pro Aktie, bekommst du mit 10 Aktien 5 €.' },
      { k: 'myth', claim: 'Eine Dividende ist garantiert.', myth: true, x: 'Läuft es schlecht, kann die Firma die Dividende kürzen oder ganz streichen.' },
    ],
    q: { q: 'Was ist eine Dividende?', o: ['Eine Gebühr beim Kaufen', 'Ein Teil vom Gewinn der Firma', 'Ein anderes Wort für Aktie'], a: 1, why: 'Die Firma gibt etwas von ihrem Gewinn ab. Pflicht ist das nicht.' },
  },
  {
    id: 'crash', title: 'Wenn die Kurse fallen', icon: 'trending-down', c: ['#C23F2E', '#3A1020'],
    slides: [
      { k: 'fact', icon: 'thunderstorm', t: 'Ein Crash', x: 'Manchmal fallen die Kurse an der Börse stark und schnell. Das nennt man Crash. Das gab es schon oft, zum Beispiel 2008 und 2020.' },
      { k: 'calc', t: 'Von 100 € auf 50 € gefallen', a: 'minus 50 %', b: 100, pre: '+', post: ' %', x: 'So viel muss der Kurs danach steigen, um wieder bei 100 € zu sein. Verluste aufzuholen dauert oft lange.' },
      { k: 'tip', t: 'Was im Crash hilft', items: ['Nicht aus Panik handeln', 'Nur Geld anlegen, das du lange nicht brauchst', 'In der Zeitreise ausprobieren, wie sich ein Crash anfühlt'] },
    ],
    q: { type: 'tf', q: 'Fällt ein Kurs um 50 %, reichen danach 50 % Plus, um wieder auf dem alten Stand zu sein.', a: false, why: 'Von 50 € aus brauchst du +100 %, um wieder auf 100 € zu kommen.' },
  },
  {
    id: 'gebuehren', title: 'Kleine Kosten, große Wirkung', icon: 'receipt', c: ['#7C3AED', '#3A1C71'],
    slides: [
      { k: 'fact', icon: 'receipt', t: 'Gebühren essen mit', x: 'Beim Kaufen, Verkaufen oder für einen Fonds fallen oft Kosten an. Sie wirken klein, summieren sich aber über die Jahre.' },
      { k: 'calc', t: 'Kosten pro Jahr bei 1.000 €', a: '1 % Gebühren', b: 10, post: ' €', x: 'Bei 0,2 % wären es nur 2 € im Jahr. Über viele Jahre macht das einen großen Unterschied.' },
      { k: 'myth', claim: 'Gebühren sind egal, es sind ja nur kleine Beträge.', myth: true, x: 'Kosten fallen jedes Jahr wieder an und bremsen dein Wachstum dauerhaft.' },
    ],
    q: { q: 'Was passiert mit hohen Gebühren über viele Jahre?', o: ['Man bekommt sie am Ende zurück', 'Sie machen dein Geld sicherer', 'Sie bremsen dein Wachstum spürbar'], a: 2, why: 'Die Kosten fallen jedes Jahr an. Am Ende bleibt dir weniger übrig.' },
  },
  {
    id: 'fomo', title: 'Die Angst, was zu verpassen', icon: 'flame', c: ['#EC4899', '#7C3AED'],
    slides: [
      { k: 'fact', icon: 'people', t: 'FOMO', x: 'FOMO heißt „Fear of missing out“: Alle reden über eine Aktie, und du willst schnell auch dabei sein. Genau dann passieren oft Fehler.' },
      { k: 'tip', t: 'Dein Anti-FOMO-Plan', items: ['Erst eine Nacht drüber schlafen', 'Fragen: Woher kommt der Tipp?', 'Prüfen: Passt das zu meinem Plan?'] },
      { k: 'myth', claim: 'Influencer-Tipps sind immer neutral.', myth: true, x: 'Manche werden für Werbung bezahlt oder besitzen die Aktie selbst. Frag immer: Wer verdient daran?' },
    ],
    q: { q: 'Alle reden über eine Aktie. Was ist eine gute Idee?', o: ['Sofort alles kaufen', 'Erst nachdenken und prüfen', 'Geld leihen, um mitzumachen'], a: 1, why: 'Wer ruhig prüft, fällt seltener auf einen Hype herein.' },
  },
  {
    id: 'sparplan', title: 'Sparen auf Autopilot', icon: 'repeat', c: ['#0CA678', '#1C7ED6'],
    slides: [
      { k: 'fact', icon: 'calendar', t: 'Ein Sparplan', x: 'Bei einem Sparplan legst du jeden Monat automatisch einen festen Betrag an. So musst du nicht jedes Mal neu entscheiden.' },
      { k: 'calc', t: '20 € im Monat für 5 Jahre', a: '20 € × 60 Monate', b: 1200, post: ' €', x: 'So viel hast du selbst eingezahlt. Ob am Ende mehr oder weniger da ist, hängt von den Kursen ab.' },
      { k: 'tip', t: 'So startest du', items: ['Ziel festlegen: Wofür sparst du?', 'Einen Betrag wählen, der locker passt', 'Automatisch laufen lassen und dranbleiben'] },
    ],
    q: { type: 'tf', q: 'Bei einem Sparplan musst du jeden Monat neu entscheiden, ob und wie viel du anlegst.', a: false, why: 'Der feste Betrag läuft automatisch. So wird Sparen zur Gewohnheit.' },
  },
  {
    id: 'rendite', title: 'Rendite und Risiko', icon: 'stats-chart', c: ['#0B4F8A', '#14382E'],
    slides: [
      { k: 'fact', icon: 'stats-chart', t: 'Rendite', x: 'Rendite ist das, was dein Geld in einer bestimmten Zeit dazugewinnt oder verliert, meist in Prozent.' },
      { k: 'calc', t: 'Für 40 € gekauft, für 50 € verkauft', a: '10 € Gewinn', b: 25, pre: '+', post: ' %', x: '10 € Gewinn bei 40 € Einsatz sind 25 % Rendite.' },
      { k: 'myth', claim: 'Hohe Rendite ohne Risiko gibt es nicht.', myth: false, x: 'Wer mehr Rendite will, muss meist auch größere Schwankungen aushalten. Klingt etwas zu gut, ist Vorsicht angesagt.' },
    ],
    q: { q: 'Jemand verspricht dir 20 % Gewinn ohne Risiko. Was denkst du?', o: ['Klingt nach Betrug, Finger weg', 'Super Deal, sofort zugreifen', 'Das ist ganz normal'], a: 0, why: 'Hohe Rendite ohne Risiko gibt es nicht. Solche Versprechen sind ein Warnsignal.' },
  },
  {
    id: 'notgroschen', title: 'Erst das Polster', icon: 'umbrella', c: ['#16A34A', '#0E5A42'],
    slides: [
      { k: 'fact', icon: 'umbrella', t: 'Der Notgroschen', x: 'Ein Notgroschen ist Geld für Überraschungen, zum Beispiel wenn dein Handy kaputtgeht. Er sollte schnell verfügbar sein.' },
      { k: 'myth', claim: 'Ein Notgroschen gehört nicht in Aktien.', myth: false, x: 'Aktien können genau dann im Minus sein, wenn du das Geld brauchst. Dafür ist ein Konto besser.' },
      { k: 'tip', t: 'Eine Reihenfolge, die Sinn ergibt', items: ['Zuerst geliehenes Geld zurückzahlen', 'Dann einen Notgroschen ansparen', 'Erst danach anlegen, was du lange nicht brauchst'] },
    ],
    q: { type: 'tf', q: 'Geld, das du nächsten Monat brauchst, ist in Aktien gut aufgehoben.', a: false, why: 'Kurzfristig können Aktien stark schwanken. Geld für bald bleibt besser auf dem Konto.' },
  },
  {
    id: 'charts', title: 'Charts lesen', icon: 'analytics', c: ['#2F80ED', '#6D3FD6'],
    slides: [
      { k: 'fact', icon: 'analytics', t: 'Ein Chart zeigt die Vergangenheit', x: 'Ein Chart ist eine Linie, die zeigt, wie sich ein Kurs bisher bewegt hat. Steil nach oben heißt: Er ist stark gestiegen.' },
      { k: 'calc', t: 'Von 50 € auf 60 €', a: 'Kursanstieg um 10 €', b: 20, pre: '+', post: ' %', x: '10 € Plus bei 50 € Start sind 20 %. Im Chart siehst du das als Anstieg der Linie.' },
      { k: 'myth', claim: 'Ein Chart zeigt, wohin der Kurs morgen geht.', myth: true, x: 'Charts zeigen nur, was war. Niemand weiß sicher, was morgen passiert.' },
    ],
    q: { q: 'Was zeigt dir ein Kurs-Chart?', o: ['Den Kurs von nächster Woche', 'Wie viel Gewinn garantiert ist', 'Wie sich der Kurs bisher entwickelt hat'], a: 2, why: 'Ein Chart blickt zurück, nicht in die Zukunft.' },
  },
  {
    id: 'anleihen', title: 'Geld verleihen', icon: 'document-text', c: ['#0B4F8A', '#0EA5A4'],
    slides: [
      { k: 'fact', icon: 'document-text', t: 'Eine Anleihe', x: 'Mit einer Anleihe leihst du einem Staat oder einer Firma Geld. Dafür bekommst du Zinsen und am Ende dein Geld zurück, wenn alles gut geht.' },
      { k: 'calc', t: 'Zinsen pro Jahr', a: '1.000 € mit 3 % Zins', b: 30, post: ' €', x: 'Bei einer Anleihe über 1.000 € mit 3 % Zins bekommst du jedes Jahr 30 €.' },
      { k: 'myth', claim: 'Mit einer Anleihe kann man kein Geld verlieren.', myth: true, x: 'Geht der Staat oder die Firma pleite, kann dein Geld ganz oder teilweise weg sein. Auch der Kurs einer Anleihe schwankt.' },
    ],
    q: { type: 'tf', q: 'Mit einer Anleihe gehört dir ein Stück der Firma.', a: false, why: 'Mit einer Anleihe verleihst du nur dein Geld. Ein Stück der Firma bekommst du mit einer Aktie.' },
  },
  {
    id: 'krypto', title: 'Krypto: Achtung, Achterbahn', icon: 'logo-bitcoin', c: ['#F2994A', '#3A1C71'],
    slides: [
      { k: 'fact', icon: 'logo-bitcoin', t: 'Was ist Krypto?', x: 'Kryptowährungen wie Bitcoin sind digitales Geld ohne Bank in der Mitte. Ihre Kurse schwanken oft extrem.' },
      { k: 'myth', claim: 'Krypto ist sicher, weil es digital ist.', myth: true, x: 'Kurse können sich in kurzer Zeit halbieren, und es gibt viele Betrugsmaschen. Ein Hack kann alles kosten.' },
      { k: 'tip', t: 'Bevor du dich mit Krypto beschäftigst', items: ['Erst verstehen, dann entscheiden', 'Nie Passwörter oder Codes weitergeben', 'Garantierte Gewinne sind immer ein Warnsignal'] },
    ],
    q: { q: 'Was stimmt über Krypto?', o: ['Krypto kann nie an Wert verlieren', 'Die Kurse können stark schwanken', 'Krypto ist von der Bank garantiert'], a: 1, why: 'Krypto ist sehr riskant. Die Kurse gehen oft steil rauf und runter.' },
  },
  {
    id: 'zeit', title: 'Zeit ist dein Vorteil', icon: 'hourglass', c: ['#B5461B', '#E8A100'],
    slides: [
      { k: 'fact', icon: 'hourglass', t: 'Auf lange Sicht', x: 'Wer lange anlegt, kann kurze Schwankungen besser aussitzen. Über viele Jahre gleichen sich Auf und Ab oft teilweise aus.' },
      { k: 'calc', t: 'Mit 15 statt mit 25 starten', a: '25 € im Monat, bis du 45 bist', b: 10000, pre: '+', post: ' €', x: 'Ungefähr so viel mehr wäre es mit 5 % pro Jahr. Selbst eingezahlt sind davon nur 3.000 €, den Rest macht die Zeit. Sicher ist das nie.' },
      { k: 'myth', claim: 'Die Börse ist wie ein Casino.', myth: true, x: 'Wer lange und gestreut anlegt, besitzt echte Firmenteile. Wer nur kurz zockt, spielt aber tatsächlich mit dem Zufall.' },
    ],
    q: { type: 'tf', q: 'Wer lange anlegt, kann kurze Schwankungen besser aussitzen.', a: true, why: 'Mit viel Zeit musst du nicht im schlechtesten Moment verkaufen.' },
  },
  {
    id: 'betrug', title: 'Fake-Tipps erkennen', icon: 'warning', c: ['#EF5A45', '#7C3AED'],
    slides: [
      { k: 'fact', icon: 'chatbubbles', t: 'Die Masche', x: 'Jemand schreibt dir: „Verdopple dein Geld in einer Woche!“ So fangen viele Betrugsmaschen an, oft über Social Media.' },
      { k: 'tip', t: 'Drei Warnsignale', items: ['Gewinne werden garantiert', 'Zeitdruck wie „Nur heute!“', 'Ein Fremder schreibt dich einfach an'] },
      { k: 'myth', claim: 'Wenn viele Leute etwas teilen, ist es seriös.', myth: true, x: 'Auch Betrüger nutzen Fake-Profile und gekaufte Likes. Frag lieber deine Eltern oder Lehrer.' },
    ],
    q: { q: 'Ein Fremder verspricht dir 50 % Gewinn pro Woche. Was tust du?', o: ['Schnell Geld überweisen', 'Freunden den Link schicken', 'Nicht reagieren und Eltern Bescheid sagen'], a: 2, why: 'Riesige, garantierte Gewinne sind ein klares Warnsignal für Betrug.' },
  },
  {
    id: 'boerse', title: 'Was ist die Börse?', icon: 'business', c: ['#14382E', '#1F9D6B'],
    slides: [
      { k: 'fact', icon: 'storefront', t: 'Ein Marktplatz', x: 'Die Börse ist ein Marktplatz für Aktien. Käufer und Verkäufer einigen sich dort auf einen Preis.' },
      { k: 'myth', claim: 'Den Kurs einer Aktie legt die Regierung fest.', myth: true, x: 'Der Kurs entsteht durch Angebot und Nachfrage: Wollen viele kaufen, steigt er. Wollen viele verkaufen, fällt er.' },
      { k: 'tip', t: 'Das bewegt Kurse', items: ['Gute oder schlechte Nachrichten', 'Gewinne und Pläne der Firma', 'Die Stimmung: Hoffnung oder Angst'] },
    ],
    q: { type: 'tf', q: 'Wollen viel mehr Leute eine Aktie kaufen als verkaufen, steigt meist der Kurs.', a: true, why: 'Angebot und Nachfrage bestimmen den Preis.' },
  },
  {
    id: 'index', title: 'Der DAX und seine Freunde', icon: 'podium', c: ['#1B2A4A', '#2F80ED'],
    slides: [
      { k: 'fact', icon: 'podium', t: 'Ein Index', x: 'Ein Index misst, wie es einer Gruppe von Aktien geht. Der DAX zeigt zum Beispiel große Firmen aus Deutschland.' },
      { k: 'calc', t: 'Firmen im DAX', a: 'seit 2021', b: 40, post: ' Firmen', x: 'Vorher waren es 30. Steigt der DAX, ging es diesen Firmen im Schnitt gut.' },
      { k: 'myth', claim: 'Steigt der DAX, steigt jede Aktie darin.', myth: true, x: 'Der DAX zeigt, wie es allen zusammen geht. Einzelne Firmen können trotzdem fallen.' },
    ],
    q: { q: 'Was zeigt ein Index wie der DAX?', o: ['Wie es einer Gruppe von Aktien geht', 'Den Preis von einem Euro', 'Die Zinsen auf dem Sparbuch'], a: 0, why: 'Ein Index ist wie ein Fieberthermometer für viele Aktien zugleich.' },
  },
  {
    id: 'budget', title: 'Dein Taschengeld-Plan', icon: 'wallet', c: ['#D6336C', '#E8590C'],
    slides: [
      { k: 'fact', icon: 'wallet', t: 'Erst planen, dann ausgeben', x: 'Ein Budget ist ein Plan für dein Geld: Wie viel gibst du aus, wie viel legst du zur Seite? So behältst du den Überblick.' },
      { k: 'calc', t: 'Spar-Ziel: Kopfhörer für 120 €', a: '20 € pro Monat zur Seite legen', b: 6, post: ' Monate', x: 'So lange dauert es, bis du das Geld zusammen hast.' },
      { k: 'tip', t: 'Drei Töpfe', items: ['Ausgeben: für jetzt', 'Sparen: für ein Ziel', 'Puffer: für Überraschungen'] },
    ],
    q: { q: 'Was ist ein Budget?', o: ['Ein Konto mit hohen Zinsen', 'Geld, das du geschenkt bekommst', 'Ein Plan, was du ausgibst und was du sparst'], a: 2, why: 'Mit einem Plan weißt du, wohin dein Geld geht.' },
  },
  {
    id: 'gefuehle', title: 'Kopf schlägt Bauch', icon: 'pulse', c: ['#6D3FD6', '#D6336C'],
    slides: [
      { k: 'fact', icon: 'pulse', t: 'Gefühle an der Börse', x: 'Steigen die Kurse, werden viele gierig. Fallen sie, bekommen viele Angst. Beides verleitet zu schnellen Entscheidungen.' },
      { k: 'myth', claim: 'Wer ständig kauft und verkauft, verdient mehr.', myth: true, x: 'Viel Hin und Her kostet Gebühren und führt oft zu Fehlern. Ruhe ist oft klüger.' },
      { k: 'tip', t: 'Bevor du klickst', items: ['Kurz Pause machen und durchatmen', 'Aufschreiben: Warum will ich das?', 'Einen Plan festlegen und dabei bleiben'] },
    ],
    q: { q: 'Die Kurse fallen stark. Was hilft dir am meisten?', o: ['Aus Panik alles verkaufen', 'Ruhig bleiben und den eigenen Plan prüfen', 'Schnell Geld leihen und nachkaufen'], a: 1, why: 'Wer ruhig bleibt, entscheidet besser als jemand in Panik.' },
  },
];

// Die Story für einen Tag (today() aus lib/store). Jeder Tag bekommt die nächste Story aus der Liste.
export const storyFor = (day: number) => STORIES[((day % STORIES.length) + STORIES.length) % STORIES.length];
