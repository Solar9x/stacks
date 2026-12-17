import type { Lesson } from '../components/Lessons';

// Lektionen ab Kapitel 4. Die Reihenfolge im Lernpfad steht in src/lib/chapters.ts, nicht hier.
//
// So bleiben die Inhalte einsteigertauglich:
//   Karte = ein Gedanke mit einem Beispiel aus dem Alltag. Ein neues Fachwort wird dort erklärt, wo es zum ersten Mal vorkommt.
//   Frage = prüft genau einen Gedanken aus den Karten, am besten an einer kleinen Situation. Keine zwei Fragen prüfen dasselbe.
//   Falsche Antworten sind typische Irrtümer, keine Witze und keine unbekannten Fachwörter.
//   a = Platz der richtigen Antwort: innerhalb einer Lektion abwechseln (0, 1, 2).
export const MORE_LESSONS: Lesson[] = [
  {
    id: 'orderarten', title: 'Orderarten', icon: 'swap-horizontal', min: 3, xp: 50, coins: 25,
    cards: [
      { e: 'paper-plane', t: 'Eine Order ist dein Auftrag', x: 'Willst du eine Aktie kaufen, gibst du in der App einen Auftrag auf. Der heißt Order. Erst wenn sie ausgeführt ist, gehört dir die Aktie wirklich.', fact: 'Order = dein Auftrag zum Kaufen oder Verkaufen.' },
      { e: 'flash', t: 'Marktorder: Hauptsache schnell', x: 'Eine Marktorder kauft oder verkauft sofort zum nächsten Kurs. Den genauen Preis kennst du vorher nicht. Meist liegt er nah am angezeigten Kurs, an hektischen Tagen kann er anders sein.', fact: 'Marktorder = sofort, zum nächsten Kurs.' },
      { e: 'pricetag', t: 'Limitorder: Hauptsache, der Preis passt', x: 'Hier legst du eine Grenze fest, zum Beispiel: höchstens 40 €. Kostet die Aktie mehr, passiert nichts. So zahlst du nie zu viel, gehst aber vielleicht leer aus.', fact: 'Limitorder = nur zu deinem Preis oder besser.' },
      { e: 'time', t: 'Offene Orders nicht vergessen', x: 'Eine Limitorder kann Tage oder Wochen warten. Erreicht der Kurs deine Grenze, wird sie ausgeführt, auch wenn du gar nicht mehr daran denkst. Schau deshalb ab und zu nach, was noch offen ist.', fact: 'Eine offene Order kann auch später noch ausgeführt werden.' },
    ],
    quiz: [
      { q: 'Du willst eine Aktie kaufen, aber höchstens 40 € zahlen. Was passt?', o: ['Eine Limitorder mit 40 €', 'Eine Marktorder', 'Egal, beide machen dasselbe'], a: 0, why: 'Das Limit ist deine Obergrenze. Eine Marktorder kauft sofort, auch wenn die Aktie gerade mehr als 40 € kostet.', hint: 'Welche Order hat eine Preisgrenze?', drill: 'limit' },
      { type: 'tf', q: 'Eine Limitorder wird immer sofort ausgeführt.', a: false, why: 'Sie wartet, bis der Kurs deine Grenze erreicht. Passiert das nie, kaufst du auch nicht.', hint: 'Was passiert, wenn die Aktie teurer ist als dein Limit?' },
      { q: 'Vor zwei Wochen hast du eine Limitorder aufgegeben und vergessen. Heute erreicht der Kurs deine Grenze. Was passiert?', o: ['Nichts, Orders gelten nur eine Stunde', 'Die Bank fragt dich vorher am Telefon', 'Gilt sie noch, wird sie jetzt ausgeführt'], a: 2, why: 'Offene Orders warten im Hintergrund, bis sie ausgeführt werden oder ablaufen.', hint: 'Denkt die Order auch ohne dich weiter?' },
      { type: 'match', q: 'Was passt zusammen?', pairs: [['Marktorder', 'Sofort zum nächsten Kurs'], ['Limit beim Kauf', 'Höchstens dieser Preis'], ['Limit beim Verkauf', 'Mindestens dieser Preis']], why: 'Marktorder: Hauptsache schnell. Limitorder: Hauptsache, der Preis passt.', hint: 'Schnell, höchstens oder mindestens?' },
    ],
    reward: 'Du weißt jetzt, wann eine Marktorder passt und wann eine Limitorder.',
  },
  {
    id: 'gebuehren', title: 'Gebühren', icon: 'receipt', min: 3, xp: 50, coins: 25,
    cards: [
      { e: 'cash', t: 'Kaufen kostet oft extra', x: 'Aktien kaufst du nicht direkt an der Börse, sondern über einen Broker. Das ist eine Bank oder eine App. Viele nehmen für jeden Kauf und jeden Verkauf eine Gebühr.', fact: 'Broker = die Bank oder App, über die du kaufst.' },
      { e: 'calculator', t: 'Kleiner Kauf, große Gebühr', x: '1 € Gebühr klingt nach wenig. Kaufst du aber nur für 20 €, sind das schon 5 %. Bei 200 € wären es 0,5 %. Die Gebühr muss der Kurs erst aufholen, bevor du im Plus bist.', fact: 'Bei kleinen Beträgen wiegt eine Gebühr schwerer.' },
      { e: 'swap-horizontal', t: 'Der Spread kostet auch', x: 'Du kennst ihn schon: Sofort kaufen ist etwas teurer, als du beim Verkaufen bekommst. Diese Lücke steht auf keiner Rechnung. Wer ständig hin und her handelt, zahlt sie jedes Mal.', fact: 'Viel Hin und Her kostet Gebühren und Spread.' },
      { e: 'repeat', t: 'Kosten, die man nicht sieht', x: 'Auch ein ETF kostet etwas, zum Beispiel 0,2 % im Jahr. Dafür kommt keine Rechnung, das Geld geht direkt vom ETF ab. Über viele Jahre macht das einen Unterschied.', fact: 'Ein ETF kostet jedes Jahr etwas, auch ohne Rechnung.' },
    ],
    quiz: [
      { q: 'Jeder Kauf kostet 1 € Gebühr. Wobei zahlst du am meisten Gebühren?', o: ['20 Käufe zu je 10 €', 'Ein Kauf zu 200 €', 'Bei beiden gleich viel'], a: 0, why: '20 Käufe kosten 20 € Gebühr, ein Kauf nur 1 €. Angelegt hast du beide Male 200 €.', hint: 'Zähl die Käufe.' },
      { type: 'tf', q: 'Für deinen ETF kommt nie eine Rechnung. Also kostet er nichts.', a: false, why: 'Die Kosten gehen direkt vom ETF ab. Wie hoch sie sind, muss dir der Anbieter sagen.', hint: 'Geht das Geld vielleicht woanders ab?' },
      { q: 'Du kaufst für 50 € und zahlst 1 € Gebühr. Wie viel Prozent sind das?', o: ['1 %', '2 %', '5 %'], a: 1, why: '1 € von 50 € sind 2 %. So viel muss der Kurs erst steigen, damit du wieder bei null bist.', hint: 'Wie viel wären es bei 100 €?' },
      { type: 'fill', q: 'Setze das richtige Wort ein.', text: 'Die Bank oder App, über die du Aktien kaufst, heißt ___.', bank: ['Börse', 'Broker', 'Depot'], answer: ['Broker'], why: 'Der Broker gibt deine Order weiter. Die Börse ist der Marktplatz und das Depot dein Konto für Aktien.', hint: 'Marktplatz, Konto oder Vermittler?' },
    ],
    reward: 'Du siehst jetzt, wie Gebühren einen kleinen Betrag auffressen können.\nIn der Zeitreise wartet der Gebühren-Fresser auf dich!',
  },
  {
    id: 'factsheet', title: 'Der Steckbrief eines Fonds', icon: 'document-text', min: 4, xp: 55, coins: 25,
    cards: [
      { e: 'basket', t: 'Ein Fonds ist ein gemeinsamer Topf', x: 'In einen Fonds zahlen viele Leute ein. Von dem Geld werden zum Beispiel viele Aktien gekauft. Auch ein ETF ist so ein Fonds.', fact: 'Fonds = ein gemeinsamer Topf. Ein ETF ist einer davon.' },
      { e: 'document-text', t: 'Das Factsheet ist der Steckbrief', x: 'Zu jedem Fonds gibt es ein kurzes Blatt vom Anbieter. Dort steht, was drinsteckt, was er kostet und welche Firmen am größten sind. So siehst du, was du wirklich kaufst.', fact: 'Factsheet = der Steckbrief eines Fonds.' },
      { e: 'finger-print', t: 'Die ISIN ist die Ausweisnummer', x: 'Viele Fonds heißen fast gleich. Verwechseln musst du sie trotzdem nicht, denn jeder hat eine eigene Nummer: die ISIN. Stimmt sie überein, hast du den richtigen.', fact: 'ISIN = die Ausweisnummer einer Aktie oder eines Fonds.' },
      { e: 'calendar', t: 'Schau aufs Datum', x: 'Was in einem Fonds steckt, ändert sich mit der Zeit. Ein Steckbrief von vor zwei Jahren zeigt nicht, was heute drin ist. Darum steht auf jedem Blatt, von wann die Zahlen sind.', fact: 'Alte Zahlen sagen wenig über heute.' },
    ],
    quiz: [
      { q: 'Du willst wissen, welche Firmen in einem ETF stecken und was er kostet. Wo schaust du nach?', o: ['Im Kurs von heute', 'Im Factsheet', 'Im Namen des ETFs'], a: 1, why: 'Das Factsheet ist der Steckbrief: Inhalt und Kosten auf einen Blick.', hint: 'Wie heißt der Steckbrief?' },
      { q: 'Zwei ETFs heißen fast gleich. Woran erkennst du, welcher der richtige ist?', o: ['An der ISIN', 'Am höheren Kurs', 'Am bekannteren Logo'], a: 0, why: 'Jede ISIN gibt es nur einmal, wie eine Ausweisnummer.', hint: 'Was ist bei jedem Fonds einzigartig?' },
      { type: 'tf', q: 'Das Factsheet ist zwei Jahre alt. Die Liste der größten Firmen stimmt trotzdem sicher noch.', a: false, why: 'Was im Fonds steckt, ändert sich mit der Zeit. Achte deshalb immer auf das Datum.', hint: 'Bleibt der Inhalt immer gleich?' },
      { type: 'fill', q: 'Setze die richtigen Wörter ein.', text: 'Ein ___ ist ein Topf, in den viele Leute Geld geben. Sein Steckbrief heißt ___.', bank: ['Factsheet', 'Kurs', 'Fonds'], answer: ['Fonds', 'Factsheet'], why: 'Im gemeinsamen Topf steckt das Geld vieler Leute. Was davon gekauft wurde, steht im Factsheet.', hint: 'Topf und Steckbrief.' },
    ],
    reward: 'Du kannst jetzt den Steckbrief eines Fonds lesen: Inhalt, Kosten und Datum.',
  },
  {
    id: 'index', title: 'Was ein Index misst', icon: 'podium', min: 3, xp: 55, coins: 25,
    cards: [
      { e: 'thermometer', t: 'Ein Thermometer für viele Aktien', x: 'Ein Index fasst viele Aktien zu einer Zahl zusammen. Steigt die Zahl, ging es den Firmen zusammen besser. So siehst du auf einen Blick, wie ein ganzer Markt läuft.', fact: 'Index = eine Zahl für viele Aktien.' },
      { e: 'flag', t: 'Drei bekannte Namen', x: 'Der DAX zeigt 40 große Firmen aus Deutschland, der S&P 500 rund 500 große Firmen aus den USA. Im MSCI World stecken über tausend Firmen aus vielen Industrieländern.', fact: 'DAX = Deutschland, S&P 500 = USA, MSCI World = viele Länder.' },
      { e: 'barbell', t: 'Große Firmen zählen mehr', x: 'In den meisten Indizes hat eine riesige Firma mehr Gewicht als eine kleine. Steigen ein paar Riesen stark, kann der Index steigen, obwohl viele andere Firmen fallen.', fact: 'Große Firmen bewegen einen Index stärker.' },
      { e: 'copy', t: 'Der ETF folgt der Liste', x: 'Ein ETF baut so eine Liste nach. Steigt der Index um 5 %, steigt der ETF ungefähr genauso viel. Ganz genau gleich ist es nicht, denn der ETF kostet ein bisschen was.', fact: 'Index = die Liste. ETF = das, was du kaufen kannst.' },
    ],
    quiz: [
      { q: 'Was zeigt dir ein Index?', o: ['Wie es einer ganzen Gruppe von Aktien geht', 'Welche Aktie morgen am meisten steigt', 'Wie viel Geld in deinem Depot liegt'], a: 0, why: 'Ein Index fasst viele Aktien zu einer Zahl zusammen. Vorhersagen kann er nichts.', hint: 'Denk an das Thermometer.' },
      { type: 'match', q: 'Welcher Index zeigt was?', pairs: [['DAX', 'Große Firmen aus Deutschland'], ['S&P 500', 'Große Firmen aus den USA'], ['MSCI World', 'Firmen aus vielen Ländern']], why: 'Jeder Index hat seine eigene Liste von Firmen.', hint: 'Deutschland, USA oder die Welt?' },
      { q: 'Der Index steigt, obwohl die meisten Firmen darin fallen. Wie kann das sein?', o: ['Das kann nicht sein', 'Fallende Kurse zählen nicht mit', 'Ein paar sehr große Firmen sind stark gestiegen'], a: 2, why: 'Große Firmen zählen mehr. Ein paar Riesen können den Index allein nach oben ziehen.', hint: 'Zählt jede Firma gleich viel?' },
      { type: 'tf', q: 'Den DAX selbst kannst du nicht kaufen, aber einen ETF, der ihm folgt.', a: true, why: 'Der Index ist nur eine Liste mit einer Zahl. Der ETF baut diese Liste nach.', hint: 'Was ist die Liste, was kannst du kaufen?' },
    ],
    reward: 'Du weißt jetzt, was hinter Namen wie DAX und MSCI World steckt.\nIm Tab Märkte findest du zwei ETFs, die einem Index folgen.',
  },
  {
    id: 'schlagzeile', title: 'Schlagzeilen einordnen', icon: 'newspaper', min: 3, xp: 50, coins: 25,
    cards: [
      { e: 'megaphone', t: 'Gute Nachricht, Kurs fällt?', x: 'Stell dir vor, alle erwarten von dir eine 1, und es wird eine 2. Eigentlich gut, trotzdem sind alle enttäuscht. An der Börse ist es genauso: Ist die Nachricht schwächer als erwartet, kann der Kurs fallen.', fact: 'Der Kurs vergleicht die Nachricht mit der Erwartung.' },
      { e: 'time', t: 'Der Sprung ist oft schon vorbei', x: 'Profis reagieren auf Nachrichten in Sekunden. Wenn du eine Schlagzeile siehst, steckt sie meist schon im Kurs. Schnell noch aufspringen klappt deshalb selten.', fact: 'Was alle wissen, steckt meist schon im Kurs.' },
      { e: 'search', t: 'Frag nach dem Vergleich', x: '„Gewinn um 50 % gestiegen!“ klingt toll. War das Jahr davor aber ganz schlecht, ist das gar nicht so viel. Frag darum bei jeder großen Zahl nach.', fact: 'Frag: Verglichen womit? Seit wann? Wer sagt das?' },
    ],
    quiz: [
      { q: 'Eine Firma meldet mehr Gewinn, trotzdem fällt der Kurs. Was kann dahinterstecken?', o: ['Viele hatten noch mehr erwartet', 'Mehr Gewinn ist schlecht für die Firma', 'Der Kurs reagiert nie auf Nachrichten'], a: 0, why: 'Der Kurs vergleicht die Nachricht mit der Erwartung. Auch etwas Gutes kann enttäuschen.', hint: 'Denk an die 1 und die 2.' },
      { type: 'tf', q: 'Eine gute Nachricht steht schon seit heute Morgen überall. Dann steckt sie meist schon im Kurs.', a: true, why: 'Profis reagieren in Sekunden. Wer die Schlagzeile später liest, zahlt meist schon den neuen Preis.', hint: 'Wer war schneller?' },
      { q: '„Gewinn um 80 % gestiegen!“ Was solltest du zuerst fragen?', o: ['Wie schnell kann ich kaufen?', 'Verglichen womit?', 'Wie viele Likes hat das?'], a: 1, why: 'Nach einem sehr schlechten Jahr sind 80 % mehr schnell erreicht. Erst der Vergleich macht die Zahl verständlich.', hint: 'Was fehlt bei der Zahl?' },
      { type: 'match', q: 'So reagiert der Kurs oft. Was passt?', pairs: [['Besser als erwartet', 'Der Kurs steigt oft'], ['Schlechter als erwartet', 'Der Kurs fällt oft'], ['Genau wie erwartet', 'Es passiert oft wenig']], why: 'Nicht die Nachricht allein zählt, sondern der Unterschied zur Erwartung.', hint: 'Überrascht oder nicht?' },
    ],
    reward: 'Du lässt dich von einer Schlagzeile nicht mehr hetzen.\nTeste es in der Zeitreise mit der Mission „Die Hype-Falle“!',
  },
  {
    id: 'streuung', title: 'Richtig streuen', icon: 'git-network', min: 4, xp: 55, coins: 25,
    cards: [
      { e: 'car-sport', t: 'Zehn Aktien, ein Risiko', x: 'Du hast Aktien von zehn Autofirmen. Klingt gut verteilt, oder? Kauft plötzlich kaum noch jemand Autos, fallen alle zehn zusammen. Firmen, die Ähnliches machen, nennt man eine Branche.', fact: 'Viele ähnliche Firmen sind wenig Streuung.' },
      { e: 'earth', t: 'Verschieden ist besser als viele', x: 'Gut gestreut heißt: verschiedene Branchen und verschiedene Länder. Trifft es gerade die Autofirmen, laufen Spiele, Getränke oder Medizin vielleicht weiter.', fact: 'Misch verschiedene Branchen und Länder.' },
      { e: 'musical-notes', t: 'Doppelt gekauft', x: 'Zwei Playlists können fast dieselben Songs enthalten. Bei ETFs ist das auch so: In einem Welt-ETF und einem USA-ETF stecken oft dieselben großen US-Firmen.', fact: 'Zwei ETFs können dieselben Firmen enthalten.' },
    ],
    quiz: [
      { q: 'In einem Depot liegen zehn Autofirmen. Warum ist das trotzdem riskant?', o: ['Weil zehn Aktien immer zu viele sind', 'Weil alle zehn vom Autoverkauf abhängen', 'Weil Autofirmen nie Gewinn machen'], a: 1, why: 'Läuft es mit Autos schlecht, trifft es alle zehn auf einmal. Es ist nur eine Branche.', hint: 'Was haben alle zehn gemeinsam?' },
      { q: 'Welches Depot ist am besten gestreut?', o: ['Spiele, Getränke und Medizin aus drei Ländern', 'Fünf Spiele-Firmen aus Japan', 'Ganz viele Aktien von einer Firma'], a: 0, why: 'Verschiedene Branchen und Länder: So trifft ein Problem nicht alles auf einmal.', hint: 'Wo ist am meisten verschieden?' },
      { type: 'tf', q: 'Wer zwei ETFs hat, ist automatisch doppelt so gut gestreut.', a: false, why: 'In beiden können dieselben großen Firmen stecken. Dann hast du sie einfach doppelt.', hint: 'Denk an die zwei Playlists.' },
      { type: 'fill', q: 'Setze das richtige Wort ein.', text: 'Firmen, die Ähnliches machen, gehören zu einer ___.', bank: ['Börse', 'Branche', 'Dividende'], answer: ['Branche'], why: 'Autofirmen, Banken oder Spiele-Firmen sind jeweils eine Branche.', hint: 'Autos, Banken, Spiele: Was ist das jeweils?' },
    ],
    reward: 'Du erkennst jetzt, ob ein Depot wirklich gestreut ist.\nIm Tab Märkte siehst du es bei deinem eigenen Übungsdepot!',
  },
  {
    id: 'blockchain', title: 'Was ist eine Blockchain?', icon: 'link', min: 4, xp: 55, coins: 25,
    cards: [
      { e: 'book', t: 'Ein Kassenbuch für alle', x: 'Stell dir ein Kassenbuch vor, in dem jede Zahlung steht. Nicht eine Bank führt es, sondern Tausende Computer gleichzeitig. Jeder hat dieselbe Kopie. Das ist eine Blockchain.', fact: 'Blockchain = ein Kassenbuch, das viele zusammen führen.' },
      { e: 'link', t: 'Seite für Seite verkettet', x: 'Neue Zahlungen kommen auf eine neue Seite, den Block. Jeder Block hängt am vorherigen, wie bei einer Kette. Wer eine alte Zahlung fälschen will, müsste auch alles danach ändern. Das fällt den anderen auf.', fact: 'Alte Einträge lassen sich kaum heimlich ändern.' },
      { e: 'logo-bitcoin', t: 'Bitcoin läuft darauf', x: 'Bitcoin ist die erste und bekannteste Kryptowährung. Das ist Geld, das es nur digital gibt. Welche Zahlung gilt, entscheidet keine Bank, sondern das Netzwerk nach festen Regeln.', fact: 'Kryptowährung = digitales Geld ohne Bank dahinter.' },
    ],
    quiz: [
      { q: 'Womit kannst du eine Blockchain am besten vergleichen?', o: ['Mit einem Tresor in der Bank', 'Mit einem Kassenbuch, das viele zusammen führen', 'Mit dem Passwort für dein Handy'], a: 1, why: 'Alle Computer haben dieselbe Liste aller Zahlungen. Keiner führt sie allein.', hint: 'Wo stehen alle Zahlungen?' },
      { type: 'tf', q: 'Bei Bitcoin entscheidet eine Bank, welche Zahlung gilt.', a: false, why: 'Das Netzwerk entscheidet nach festen Regeln, ganz ohne Bank.', hint: 'Wer führt das Kassenbuch?' },
      { q: 'Warum kann niemand heimlich eine alte Zahlung ändern?', o: ['Weil viele Computer dieselbe Liste haben', 'Weil alte Zahlungen gelöscht werden', 'Weil eine Behörde jede Zahlung prüft'], a: 0, why: 'Die anderen Kopien würden nicht mehr passen. Der Schwindel fällt sofort auf.', hint: 'Was haben die anderen Computer?' },
      { type: 'fill', q: 'Woher kommt der Name Blockchain?', text: 'Neue Zahlungen kommen in einen ___. Alle zusammen bilden eine ___.', bank: ['Kette', 'Bank', 'Block'], answer: ['Block', 'Kette'], why: 'Auf Englisch heißt Block „block“ und Kette „chain“. Zusammen ergibt das Blockchain.', hint: 'Übersetze „block“ und „chain“.' },
    ],
    reward: 'Du kannst jetzt erklären, was eine Blockchain ist, ganz ohne Fachwörter.',
  },
  {
    id: 'wallet', title: 'Die Wallet und dein Schlüssel', icon: 'wallet', min: 3, xp: 50, coins: 25,
    cards: [
      { e: 'key', t: 'Ein geheimer Schlüssel', x: 'Vergisst du dein Bank-Passwort, hilft dir die Bank. Bei Krypto gibt es stattdessen einen geheimen Schlüssel, wie ein sehr langes Passwort. Nur wer ihn hat, kann die Coins verschicken, also die digitalen Münzen.', fact: 'Wer den Schlüssel hat, hat die Coins.' },
      { e: 'wallet', t: 'Die Wallet bewahrt ihn auf', x: 'Eine Wallet ist eine App oder ein kleines Gerät, das deinen Schlüssel speichert. Verlierst du ihn und hast keine Sicherung, kommt niemand mehr an die Coins. Auch du nicht.', fact: 'Wallet = der Schlüsselbund für deine Coins.' },
      { e: 'business', t: 'Oder eine Firma hat den Schlüssel', x: 'Kaufst du auf einer Krypto-Börse, hat meist die Firma den Schlüssel. Das ist bequem, aber du musst ihr vertrauen. Geht sie pleite oder wird gehackt, kann dein Geld weg sein.', fact: 'Auf einer Krypto-Börse hat meist die Firma den Schlüssel.' },
      { e: 'lock-closed', t: 'Niemals weitergeben', x: 'Echte Firmen fragen nie nach deinem geheimen Schlüssel. Wer danach fragt, will dich bestehlen. Und prüf jede Adresse genau: Schickst du Coins an die falsche, holt sie niemand zurück.', fact: 'Fragt jemand nach deinem Schlüssel, ist es Betrug.' },
    ],
    quiz: [
      { q: 'Was bewahrt eine Wallet auf?', o: ['Deine Coins als Dateien', 'Deinen geheimen Schlüssel', 'Das Geld von deinem Bankkonto'], a: 1, why: 'Die Coins selbst stehen in der Blockchain. In der Wallet liegt der Schlüssel dazu.', hint: 'Denk an den Schlüsselbund.' },
      { q: 'Jemand vom „Support“ fragt nach deinem geheimen Schlüssel. Was machst du?', o: ['Schnell antworten, damit nichts gesperrt wird', 'Nur die Hälfte verraten', 'Nichts verraten, das ist Betrug'], a: 2, why: 'Echte Firmen fragen nie danach. Mit dem Schlüssel könnte die Person alle Coins wegschicken.', hint: 'Wer darf den Schlüssel kennen?' },
      { type: 'tf', q: 'Coins, die du an eine falsche Adresse schickst, sind meist für immer weg.', a: true, why: 'Es gibt keinen Kundendienst, der die Zahlung zurückholt. Darum die Adresse immer genau prüfen.', hint: 'Wer könnte sie zurückholen?' },
      { type: 'match', q: 'Wer hat den Schlüssel?', pairs: [['Eigene Wallet', 'Du selbst'], ['Krypto-Börse', 'Meist die Firma'], ['Verloren, keine Sicherung', 'Niemand mehr']], why: 'Bei Krypto zählt immer, wer den Schlüssel hat.', hint: 'Du, die Firma oder niemand?' },
    ],
    reward: 'Du weißt jetzt, warum bei Krypto der Schlüssel alles ist.',
  },
  {
    id: 'kryptorisiko', title: 'Risiken von Krypto', icon: 'warning', min: 4, xp: 60, coins: 30,
    cards: [
      { e: 'pulse', t: 'Achterbahn statt Karussell', x: 'Kryptokurse springen oft viel stärker als Aktien. Manche Coins haben in wenigen Monaten 80 % verloren. Aus 100 € wurden dann 20 €.', fact: 'Krypto schwankt meist viel stärker als Aktien.' },
      { e: 'cube', t: 'Kein Stück einer Firma', x: 'Mit einer Aktie gehört dir ein Teil einer Firma, die etwas verkauft. Hinter einem Coin steht meist keine Firma, die Gewinn macht. Er ist so viel wert, wie andere gerade dafür zahlen.', fact: 'Ein Coin ist kein Anteil an einer Firma.' },
      { e: 'copy', t: 'Gleicher Name, falscher Coin', x: 'Jeder kann einen neuen Coin erfinden und ihn fast wie einen bekannten nennen. Betrüger nutzen das aus, oft mit geklauten Fotos von Stars.', fact: 'Ein bekannter Name macht einen Coin nicht echt.' },
      { e: 'alert-circle', t: 'Es kann alles weg sein', x: 'Kurs abgestürzt, Coin gefälscht, Schlüssel verloren: Bei Krypto gibt es viele Wege, alles zu verlieren. Eine Einlagensicherung wie bei der Bank gibt es nicht.', fact: 'Bei Krypto kann auch das ganze Geld weg sein.' },
    ],
    quiz: [
      { q: 'Du hast einen Coin für 100 €. Er fällt um 80 %. Was ist davon übrig?', o: ['80 €', '20 €', '0 €'], a: 1, why: '80 € sind weg, 20 € bleiben. Für 100 € müsste sich der Kurs jetzt verfünffachen.', hint: '80 % von 100 € sind weg.' },
      { type: 'tf', q: 'Mit einem Bitcoin gehört dir ein Stück einer Firma.', a: false, why: 'Das ist bei einer Aktie so. Hinter Bitcoin steht keine Firma, die Gewinn macht.', hint: 'Coin oder Aktie?' },
      { q: 'Im Netz wirbt ein Star für einen Coin, der fast wie Bitcoin heißt. Was denkst du?', o: ['Wenn ein Star wirbt, ist er echt', 'Ähnlicher Name, also gleich viel wert', 'Das kann eine Fälschung sein'], a: 2, why: 'Namen und Fotos lassen sich leicht klauen. Das ist ein typischer Trick.', hint: 'Was beweist ein bekannter Name?' },
      { type: 'match', q: 'Was ist was?', pairs: [['Aktie', 'Stück einer Firma'], ['Coin', 'Eintrag in einer Blockchain'], ['Bankkonto', 'Geschützt bis 100.000 €']], why: 'Nur das Bankkonto hat einen Schutz, falls die Bank pleitegeht.', hint: 'Firma, Blockchain oder Bank?' },
    ],
    reward: 'Du kennst jetzt die größten Fallen bei Krypto.\nIm Tab Märkte siehst du, wie stark Bitcoin wirklich schwankt.',
  },
  {
    id: 'stablecoin', title: 'Stablecoins', icon: 'link', min: 3, xp: 55, coins: 25,
    cards: [
      { e: 'scale', t: 'Ein Coin, der stillhalten soll', x: 'Ein Stablecoin soll immer gleich viel wert sein, meistens 1 Dollar. „Stable“ ist Englisch und heißt stabil. Das ist ein Ziel, keine Garantie.', fact: 'Stablecoin = ein Coin, der bei 1 Dollar bleiben soll.' },
      { e: 'file-tray-full', t: 'Was steckt dahinter?', x: 'Am besten liegt für jeden Coin wirklich 1 Dollar bereit. Das nennt man Deckung. Ob das stimmt, zeigt nur ein geprüfter Bericht und nicht die Werbung.', fact: 'Deckung = echtes Geld, das für die Coins bereitliegt.' },
      { e: 'alert-circle', t: 'Es ist schon schiefgegangen', x: '2022 verlor der Stablecoin TerraUSD in wenigen Tagen den größten Teil seines Werts. Es lag nicht genug echtes Geld dahinter. Viele Menschen haben sehr viel verloren.', fact: 'Stabil im Namen heißt nicht stabil im Wert.' },
    ],
    quiz: [
      { q: 'Was bedeutet der Name Stablecoin?', o: ['Der Coin soll ungefähr gleich viel wert bleiben', 'Der Coin kann nie fallen', 'Der Staat garantiert den Wert'], a: 0, why: 'Stabil zu bleiben ist das Ziel. Eine Garantie gibt es nicht.', hint: 'Ziel oder Garantie?' },
      { type: 'tf', q: 'Ein Stablecoin kann unter 1 Dollar fallen und dort bleiben.', a: true, why: 'Das ist schon passiert, zum Beispiel 2022 bei TerraUSD.', hint: 'Was war 2022?' },
      { q: 'Woran erkennst du am ehesten, ob echtes Geld hinter einem Stablecoin steckt?', o: ['Am Wort „Stable“ im Namen', 'An vielen guten Kommentaren', 'An einem aktuellen, geprüften Bericht'], a: 2, why: 'Behaupten kann das jeder. Ein geprüfter Bericht zeigt, was wirklich da ist.', hint: 'Wer hat nachgeschaut?' },
      { type: 'fill', q: 'Setze das richtige Wort ein.', text: 'Liegt für jeden Coin echtes Geld bereit, nennt man das ___.', bank: ['Streuung', 'Deckung', 'Inflation'], answer: ['Deckung'], why: 'Ohne genug Deckung kann auch ein Stablecoin schnell abstürzen.', hint: 'Der Coin ist durch echtes Geld gedeckt.' },
    ],
    reward: 'Du weißt jetzt: Auch ein „stabiler“ Coin kann abstürzen.',
  },
  {
    id: 'kennzahlen', title: 'Ist eine Firma teuer?', icon: 'calculator', min: 4, xp: 70, coins: 30,
    cards: [
      { e: 'pricetags', t: 'Was kostet die ganze Firma?', x: 'Stell dir vor, du kaufst alle Aktien einer Firma. 4 Millionen Aktien zu je 50 € kosten zusammen 200 Millionen €. Das ist der Börsenwert.', fact: 'Börsenwert = Kurs mal Anzahl der Aktien.' },
      { e: 'cafe', t: 'Das KGV: Wie viele Jahre?', x: 'Ein Limo-Stand kostet 200 € und macht 10 € Gewinn im Jahr. Nach 20 Jahren hätte er seinen Preis verdient. Diese 20 ist das KGV, das Kurs-Gewinn-Verhältnis.', fact: 'KGV = Preis der Firma geteilt durch den Jahresgewinn.' },
      { e: 'help-circle', t: 'Niedrig heißt nicht billig', x: 'Ein niedriges KGV klingt nach Schnäppchen. Vielleicht glauben aber viele, dass die Firma bald weniger verdient. Ein hohes KGV heißt oft: Viele erwarten, dass der Gewinn stark wächst.', fact: 'Das KGV ist ein Hinweis, keine Antwort.' },
      { e: 'trending-up', t: 'Wächst die Firma?', x: 'Steigt der Gewinn einer Firma von 100 € auf 110 €, ist er um 10 % gewachsen. Du vergleichst immer mit dem Jahr davor. Ein einzelnes gutes Jahr sagt noch nicht viel.', fact: 'Wachstum = wie viel mehr als im Jahr davor.' },
    ],
    quiz: [
      { q: 'Ein Eisstand kostet 300 € und macht 30 € Gewinn im Jahr. Wie hoch ist das KGV?', o: ['3', '10', '270'], a: 1, why: '300 geteilt durch 30 sind 10. Nach 10 Jahren hätte der Stand seinen Preis verdient.', hint: 'Nach wie vielen Jahren ist der Preis verdient?' },
      { type: 'tf', q: 'Ein niedriges KGV heißt immer: Die Aktie ist ein Schnäppchen.', a: false, why: 'Vielleicht erwarten viele, dass die Firma bald weniger verdient. Das KGV ist nur ein Hinweis.', hint: 'Warum könnte die Aktie so wenig kosten?' },
      { q: 'Eine Firma hat 1.000 Aktien, jede kostet 5 €. Wie hoch ist der Börsenwert?', o: ['200 €', '1.005 €', '5.000 €'], a: 2, why: '1.000 mal 5 € sind 5.000 €. So viel würden alle Aktien zusammen kosten.', hint: 'Was kosten alle Aktien zusammen?' },
      { type: 'match', q: 'Welche Zahl ist was?', pairs: [['Börsenwert', 'Kurs mal Anzahl der Aktien'], ['KGV', 'Preis geteilt durch Gewinn'], ['Wachstum', 'Mehr als im Jahr davor']], why: 'Der Börsenwert ist der Preis der Firma. Das KGV vergleicht ihn mit dem Gewinn.', hint: 'Mal, geteilt oder Vergleich?' },
    ],
    reward: 'Du weißt jetzt, was hinter Börsenwert und KGV steckt.',
  },
  {
    id: 'bericht', title: 'Das Zeugnis einer Firma', icon: 'book', min: 4, xp: 70, coins: 30,
    cards: [
      { e: 'school', t: 'Auch Firmen bekommen Zeugnisse', x: 'Große Firmen an der Börse müssen jedes Jahr zeigen, wie es ihnen geht. Das steht im Geschäftsbericht. Prüfer schauen sich die Zahlen an.', fact: 'Geschäftsbericht = das Zeugnis einer Firma.' },
      { e: 'cafe', t: 'Umsatz ist nicht Gewinn', x: 'Euer Kuchenverkauf nimmt 100 € ein. Das ist der Umsatz. Zutaten und Stand kosten 70 €. Übrig bleiben 30 €, das ist der Gewinn.', fact: 'Gewinn = Umsatz minus Kosten.' },
      { e: 'camera', t: 'Die Bilanz ist ein Foto', x: 'Die Bilanz zeigt, was einer Firma an einem bestimmten Tag gehört und wie viele Schulden sie hat. Eine Firma kann Gewinn machen und trotzdem viele Schulden haben.', fact: 'Bilanz = Besitz und Schulden an einem Tag.' },
      { e: 'telescope', t: 'Pläne sind keine Zahlen', x: 'Im Bericht stehen auch Pläne für die Zukunft. Geprüft wird, was schon war. Was kommt, weiß auch die Firma nicht sicher.', fact: 'Geprüft ist die Vergangenheit, nicht die Zukunft.' },
    ],
    quiz: [
      { q: 'Ein Café nimmt 500 € ein und hat 450 € Kosten. Wie hoch ist der Gewinn?', o: ['500 €', '950 €', '50 €'], a: 2, why: '500 € Umsatz minus 450 € Kosten sind 50 € Gewinn.', hint: 'Was bleibt nach den Kosten übrig?' },
      { type: 'tf', q: 'Eine Firma mit viel Umsatz kann trotzdem Verlust machen.', a: true, why: 'Sind die Kosten höher als der Umsatz, bleibt am Ende ein Minus.', hint: 'Was, wenn die Kosten noch höher sind?' },
      { q: 'Im Bericht steht: „Nächstes Jahr verdoppeln wir den Gewinn.“ Was ist das?', o: ['Ein Plan, der auch schiefgehen kann', 'Eine geprüfte Zahl', 'Eine Garantie für alle Aktionäre'], a: 0, why: 'Geprüft wird nur, was schon passiert ist. Die Zukunft bleibt offen.', hint: 'Ist das schon passiert?' },
      { type: 'match', q: 'Was zeigt was?', pairs: [['Umsatz', 'Alles, was reinkommt'], ['Gewinn', 'Was nach den Kosten bleibt'], ['Bilanz', 'Besitz und Schulden']], why: 'Umsatz und Gewinn zeigen ein ganzes Jahr. Die Bilanz ist ein Foto von einem Tag.', hint: 'Denk an den Kuchenverkauf.' },
    ],
    reward: 'Du kannst jetzt das Zeugnis einer Firma lesen: Umsatz, Gewinn und Schulden.',
  },
  {
    id: 'korrelation', title: 'Aktien im Gleichschritt', icon: 'git-compare', min: 4, xp: 70, coins: 30,
    cards: [
      { e: 'sunny', t: 'Eis und Sonnencreme', x: 'Im Sommer verkaufen sich Eis und Sonnencreme gut, im Winter beides schlecht. Sie laufen im Gleichschritt. Bei Aktien heißt das Korrelation.', fact: 'Korrelation = wie ähnlich sich zwei Kurse bewegen.' },
      { e: 'umbrella', t: 'Eis und Regenschirme', x: 'Verkaufst du Eis und Regenschirme, läuft fast immer eins von beiden. Im Depot ist es genauso: Bewegen sich deine Aktien verschieden, schwankt das Ganze weniger.', fact: 'Weniger Gleichschritt macht ein Depot ruhiger.' },
      { e: 'thunderstorm', t: 'In der Krise fällt oft alles', x: 'Haben viele Angst, verkaufen sie fast alles auf einmal. Dann fallen auch Aktien zusammen, die sonst verschieden laufen. Streuen hilft also, schützt aber nicht vor allem.', fact: 'In Krisen fallen oft auch verschiedene Aktien zusammen.' },
    ],
    quiz: [
      { q: 'Zwei Aktien steigen und fallen fast immer zusammen. Was heißt das für dein Depot?', o: ['Sie gleichen sich gut aus', 'Du bist kaum besser gestreut als mit einer', 'Zusammen können sie nicht fallen'], a: 1, why: 'Fällt die eine, fällt meist auch die andere. Zum Ausgleichen brauchst du Verschiedenes.', hint: 'Was passiert, wenn eine fällt?' },
      { q: 'Welches Paar läuft am wenigsten im Gleichschritt?', o: ['Eisstand und Regenschirme', 'Eisstand und Freibad', 'Skiverleih und Skischule'], a: 0, why: 'Bei Sonne läuft das Eis, bei Regen der Schirm. So gleicht sich das aus.', hint: 'Wer verdient bei verschiedenem Wetter?' },
      { type: 'tf', q: 'In einer Krise können auch Aktien zusammen fallen, die sonst verschieden laufen.', a: true, why: 'Bekommen viele Angst, verkaufen sie fast alles. Dann hilft auch gute Streuung nur zum Teil.', hint: 'Was machen viele, wenn sie Angst haben?' },
      { type: 'fill', q: 'Setze das richtige Wort ein.', text: 'Laufen zwei Kurse im Gleichschritt, ist ihre ___ hoch.', bank: ['Dividende', 'Korrelation', 'Inflation'], answer: ['Korrelation'], why: 'Die Korrelation sagt dir, wie ähnlich sich zwei Kurse bewegen.', hint: 'Das Fachwort für Gleichschritt.' },
    ],
    reward: 'Du weißt jetzt, warum verschiedene Firmen ein Depot ruhiger machen.',
  },
  {
    id: 'rebalance', title: 'Das Depot aufräumen', icon: 'refresh', min: 4, xp: 70, coins: 30,
    cards: [
      { e: 'pie-chart', t: 'Dein Plan: 70 zu 30', x: 'Du legst fest: 70 % in einen ETF, 30 % aufs Tagesgeld. Das ist ein Konto mit Zinsen, auf dem dein Geld nicht schwankt. So entscheidest du vorher, wie viel Auf und Ab du willst.', fact: 'Erst die Mischung festlegen, dann anlegen.' },
      { e: 'trending-up', t: 'Die Mischung verrutscht', x: 'Steigt der ETF stark, liegen plötzlich 80 % im ETF und nur noch 20 % auf dem Konto. Du hast nichts gemacht, trotzdem ist dein Depot jetzt riskanter als geplant.', fact: 'Kurse verschieben deine Mischung von allein.' },
      { e: 'swap-horizontal', t: 'Aufräumen heißt Rebalancing', x: 'Jetzt verkaufst du etwas vom ETF und legst es aufs Konto, bis es wieder 70 zu 30 steht. Das ist kein Tipp, was als Nächstes steigt. Du räumst nur auf.', fact: 'Rebalancing = zurück zu deiner geplanten Mischung.' },
      { e: 'calendar', t: 'Nicht jede Woche', x: 'Jeder Verkauf kann Gebühren und Steuern kosten. Viele räumen darum nur einmal im Jahr auf, oder erst wenn die Mischung deutlich verrutscht ist.', fact: 'Selten aufräumen spart Kosten.' },
    ],
    quiz: [
      { q: 'Dein Plan war 70 % ETF, jetzt sind es 80 %. Was machst du beim Rebalancing?', o: ['Etwas vom ETF verkaufen, bis es wieder 70 % sind', 'Noch mehr ETF kaufen, weil er gut läuft', 'Alles verkaufen und neu anfangen'], a: 0, why: 'Du stellst einfach deine geplante Mischung wieder her. Mehr ist es nicht.', hint: 'Wohin soll der Anteil zurück?', drill: 'rebalance' },
      { type: 'tf', q: 'Die Mischung in deinem Depot kann sich ändern, ohne dass du etwas kaufst oder verkaufst.', a: true, why: 'Steigt ein Teil stark, wird er von allein größer als geplant.', hint: 'Was machen die Kurse mit den Anteilen?' },
      { q: 'Warum räumt man sein Depot nicht jede Woche auf?', o: ['Weil die Börse das verbietet', 'Weil jeder Verkauf Geld kosten kann', 'Weil sich die Kurse nur einmal im Jahr ändern'], a: 1, why: 'Gebühren und Steuern fressen sonst auf, was das Aufräumen bringt.', hint: 'Was kann bei jedem Verkauf anfallen?' },
      { type: 'match', q: 'Was passt zusammen?', pairs: [['Plan', 'Die Mischung, die du willst'], ['Verrutscht', 'Kurse ändern die Anteile'], ['Rebalancing', 'Zurück zum Plan']], why: 'Erst planen, dann ab und zu schauen, ob die Mischung noch passt.', hint: 'Ziel, Verschiebung oder Aufräumen?' },
    ],
    reward: 'Du kannst ein verrutschtes Depot wieder geradeziehen.',
  },
  {
    id: 'quellen', title: 'Wem kannst du glauben?', icon: 'library', min: 4, xp: 75, coins: 35,
    cards: [
      { e: 'person-circle', t: 'Wer sagt das?', x: 'Ein Video behauptet, eine Aktie werde sich verdoppeln. Frag zuerst, wer da spricht. Hat die Person die Aktie selbst oder bekommt sie Geld für Werbung? Dann ist der Tipp nicht neutral.', fact: 'Frag zuerst: Wer verdient an diesem Tipp?' },
      { e: 'document', t: 'Näher ans Original', x: 'Wie viel eine Firma verdient, steht in ihrem eigenen Bericht. Was in einem ETF steckt, steht im Factsheet. Das ist besser als ein Kommentar von jemandem, der etwas gehört hat.', fact: 'Je näher am Original, desto besser.' },
      { e: 'copy', t: 'Oft kopiert ist nicht bewiesen', x: 'Steht dieselbe Behauptung auf zehn Seiten, klingt sie wahr. Vielleicht haben aber neun nur abgeschrieben. Besser ist eine zweite Quelle, die selbst nachgeschaut hat.', fact: 'Zehn Kopien sind kein Beweis.' },
      { e: 'calendar', t: 'Von wann ist das?', x: 'Auch eine richtige Zahl kann veraltet sein. Ein Artikel von vor drei Jahren sagt wenig über die Firma von heute.', fact: 'Kein Datum? Dann Vorsicht.' },
    ],
    quiz: [
      { q: 'Ein Video lobt eine Aktie. Unten steht ganz klein „Werbung“. Was heißt das?', o: ['Die Aktie ist besonders gut geprüft', 'Für das Lob gibt es Geld, es ist nicht neutral', 'Die Börse hat das Video erlaubt'], a: 1, why: 'Wer bezahlt wird, sagt selten etwas Schlechtes. Such dir lieber eine unabhängige Quelle.', hint: 'Wer verdient an dem Video?' },
      { type: 'tf', q: 'Dieselbe Behauptung steht auf zehn Seiten. Dann stimmt sie sicher.', a: false, why: 'Vielleicht haben alle voneinander abgeschrieben. Es zählt, wer selbst nachgeschaut hat.', hint: 'Wird eine Kopie zum Beweis?' },
      { q: 'Du willst wissen, wie viel Gewinn eine Firma gemacht hat. Wo schaust du am besten nach?', o: ['In den Kommentaren unter einem Video', 'Bei Freunden, die die Aktie haben', 'Im Bericht der Firma selbst'], a: 2, why: 'Dort steht die Zahl im Original, und Prüfer haben sie angeschaut.', hint: 'Wo steht das Original?' },
      { type: 'fill', q: 'Setze das richtige Wort ein.', text: 'Auch eine richtige Zahl kann veraltet sein. Schau darum immer aufs ___.', bank: ['Logo', 'Datum', 'Foto'], answer: ['Datum'], why: 'Was vor drei Jahren stimmte, kann heute ganz anders sein.', hint: 'Von wann ist die Zahl?' },
    ],
    reward: 'Du fällst auf laute Tipps nicht mehr so leicht herein.',
  },
  {
    id: 'betrag', title: 'Wie viel und wie lange?', icon: 'hourglass', min: 4, xp: 75, coins: 35,
    cards: [
      { e: 'flag', t: 'Wofür ist das Geld?', x: 'Die Klassenfahrt ist in drei Monaten, der Führerschein in drei Jahren, die eigene Wohnung vielleicht in zehn. Jedes Ziel hat ein Datum. Das entscheidet, wo dein Geld gut aufgehoben ist.', fact: 'Erst Ziel und Datum klären, dann anlegen.' },
      { e: 'hourglass', t: 'Mit viel Zeit wird es leichter', x: 'Kurse können in einem Jahr stark fallen. Brauchst du das Geld bald, musst du vielleicht genau dann verkaufen. Hast du zehn Jahre Zeit, kannst du ein Tief eher abwarten. Eine Garantie ist das nicht.', fact: 'Je mehr Zeit du hast, desto mehr Auf und Ab hältst du aus.' },
      { e: 'moon', t: 'Nur so viel, dass du ruhig schläfst', x: 'Stell dir vor, aus deinen 100 € werden 70 €. Würde dir das den Schlaf rauben? Dann ist der Betrag zu hoch. Niemand muss alles anlegen.', fact: 'Leg nur an, was du lange nicht brauchst.' },
      { e: 'heart', t: 'Fan sein ist kein Grund', x: 'Du liebst die Schuhe einer Firma? Das sagt nichts darüber, ob ihre Aktie gerade teuer ist oder wie viel die Firma verdient. Fan sein und Geld anlegen sind zwei verschiedene Dinge.', fact: 'Eine Marke zu mögen ist kein Kaufgrund.' },
    ],
    quiz: [
      { q: 'Welches Geld gehört am wenigsten in Aktien?', o: ['Das Geld für die Klassenfahrt in drei Monaten', 'Geld für ein Ziel in 15 Jahren', 'Geld, das du lange nicht brauchst'], a: 0, why: 'In drei Monaten kann der Kurs gerade unten sein. Dann fehlt dir Geld für die Fahrt.', hint: 'Welches Geld brauchst du zuerst?' },
      { q: 'Du legst 200 € an, und der Kurs fällt um 30 %. Wie viel ist dein Geld dann wert?', o: ['170 €', '140 €', '60 €'], a: 1, why: '30 % von 200 € sind 60 €. Es bleiben 140 €. Überleg vorher, ob du das aushältst.', hint: 'Wie viel sind 30 % von 200 €?' },
      { type: 'tf', q: 'Du liebst die Schuhe einer Marke. Also ist ihre Aktie ein guter Kauf.', a: false, why: 'Ob eine Aktie gerade teuer ist, hat nichts damit zu tun, wie sehr du die Marke magst.', hint: 'Weiß dein Lieblingsschuh, was die Firma verdient?' },
      { type: 'fill', q: 'Setze das richtige Wort ein.', text: 'Je mehr ___ du hast, desto eher kannst du ein Kurstief abwarten.', bank: ['Angst', 'Zeit', 'Eile'], answer: ['Zeit'], why: 'Mit viel Zeit musst du nicht verkaufen, wenn der Kurs gerade unten ist.', hint: 'Was hilft beim Warten?' },
    ],
    reward: 'Du fragst jetzt zuerst: Wofür ist das Geld, und wann brauche ich es?',
  },
];
