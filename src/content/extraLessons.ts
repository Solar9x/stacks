import type { Lesson } from '../components/Lessons';

// Weitere Lektionen ab Kapitel 4. Die Reihenfolge im Lernpfad steht in src/lib/chapters.ts, nicht hier.
// Wie man sie schreibt (ein Gedanke pro Karte, Alltagsbeispiele, keine doppelten Fragen), steht oben in moreLessons.ts.
export const EXTRA_LESSONS: Lesson[] = [
  {
    id: 'realzins', title: 'Zins und Kaufkraft', icon: 'calculator', min: 3, xp: 55, coins: 25,
    cards: [
      { e: 'ice-cream', t: 'Mehr Euro, weniger Eis', x: 'Aus 100 € auf dem Konto werden mit 2 % Zinsen 102 €. Klingt gut! Aber was vorher 100 € gekostet hat, kostet jetzt 105 €. Du kannst dir also weniger kaufen, obwohl du mehr Euro hast.', fact: 'Mehr Euro heißt nicht automatisch mehr Kaufkraft.' },
      { e: 'calculator', t: 'Die schnelle Rechnung', x: 'Zieh einfach die Inflation vom Zins ab: 2 % Zinsen minus 5 % Inflation sind −3 %. Das ist der Realzins. Er zeigt dir ungefähr, ob du dir am Ende mehr oder weniger kaufen kannst.', fact: 'Realzins = Zins minus Inflation.' },
      { e: 'happy', t: 'Es geht auch andersrum', x: 'Bekommst du 4 % Zinsen und die Preise steigen nur um 3 %, bleibt etwa 1 % übrig. Dann kannst du dir wirklich mehr kaufen. Schau also immer auf beide Zahlen.', fact: 'Gut ist es erst, wenn der Zins höher ist als die Inflation.' },
    ],
    quiz: [
      { q: 'Du bekommst 2 % Zinsen, die Preise steigen um 5 %. Was kannst du dir am Ende kaufen?', o: ['Weniger als vorher', 'Mehr als vorher', 'Genau gleich viel'], a: 0, why: 'Die Preise sind schneller gestiegen als dein Geld. Grob gerechnet fehlen dir 3 %.', hint: 'Was wächst schneller: dein Geld oder die Preise?' },
      { q: 'Es gibt 4 % Zinsen bei 3 % Inflation. Wie hoch ist der Realzins ungefähr?', o: ['7 %', '1 %', '−1 %'], a: 1, why: '4 % minus 3 % sind 1 %. Dein Geld wächst ein bisschen schneller als die Preise.', hint: 'Zins minus Inflation.' },
      { type: 'tf', q: 'Solange es Zinsen gibt, kannst du dir jedes Jahr mehr kaufen.', a: false, why: 'Das klappt nur, wenn der Zins höher ist als die Inflation. Sonst laufen dir die Preise davon.', hint: 'Was machen die Preise in der Zeit?' },
      { type: 'fill', q: 'Setze die richtigen Wörter ein.', text: 'Der ___ ist der Zins minus die ___.', bank: ['Inflation', 'Dividende', 'Realzins'], answer: ['Realzins', 'Inflation'], why: 'So siehst du, ob dein Geld schneller wächst als die Preise.', hint: 'Was ziehst du vom Zins ab?' },
    ],
    reward: 'Du erkennst jetzt, ob Zinsen wirklich etwas bringen oder nur gut aussehen.',
  },
  {
    id: 'notgroschen', title: 'Der Notgroschen', icon: 'wallet', min: 3, xp: 55, coins: 25,
    cards: [
      { e: 'phone-portrait', t: 'Das Display ist kaputt', x: 'Dein Handy fällt runter, die Reparatur kostet 90 €. Gut, wenn du dafür Geld zur Seite gelegt hast. So eine Rücklage heißt Notgroschen.', fact: 'Notgroschen = Geld für Überraschungen.' },
      { e: 'trending-down', t: 'Warum nicht in Aktien?', x: 'Stell dir vor, der Notgroschen steckt in Aktien, und die sind gerade 20 % im Minus. Dann müsstest du im schlechtesten Moment verkaufen. Vom Konto bekommst du das Geld sofort und ohne Verlust.', fact: 'Der Notgroschen liegt auf dem Konto, nicht an der Börse.' },
      { e: 'layers', t: 'Drei Töpfe', x: 'Topf 1 ist für den Alltag. Topf 2 ist der Notgroschen. Erst was dann noch übrig ist und lange liegen kann, kommt in Topf 3: Geld zum Anlegen.', fact: 'Erst Alltag, dann Notgroschen, dann anlegen.' },
      { e: 'help-circle', t: 'Wie viel ist genug?', x: 'Erwachsene legen oft ein paar Monatsgehälter zurück. Für dich reicht vielleicht schon so viel, wie eine Handy-Reparatur kostet. Es hängt davon ab, was dir passieren kann.', fact: 'Wie groß der Notgroschen ist, hängt von deinem Leben ab.' },
    ],
    quiz: [
      { q: 'Wo ist dein Notgroschen am besten aufgehoben?', o: ['In einer Aktie, die gerade steigt', 'Auf einem Konto, an das du sofort rankommst', 'Bei Bitcoin, weil der auch nachts handelbar ist'], a: 1, why: 'Überraschungen warten nicht, bis der Kurs wieder oben ist.', hint: 'Wo kommst du sofort und ohne Verlust dran?' },
      { type: 'tf', q: 'Es gibt einen festen Betrag, der für alle Menschen als Notgroschen passt.', a: false, why: 'Eine Familie mit Auto braucht mehr als du mit deinem Handy. Faustregeln sind nur eine Hilfe.', hint: 'Braucht eine Familie gleich viel wie du?' },
      { q: 'Welches Geld kannst du am ehesten anlegen?', o: ['Das Geld für den Bus diese Woche', 'Deinen Notgroschen', 'Geld, das du viele Jahre nicht brauchst'], a: 2, why: 'Alltag und Notgroschen gehen vor. Nur Geld mit viel Zeit hält Schwankungen aus.', hint: 'Welches Geld hat am meisten Zeit?' },
      { type: 'match', q: 'In welchen Topf gehört das?', pairs: [['Bus, Essen, Handyvertrag', 'Alltag'], ['Kaputtes Display', 'Notgroschen'], ['Ziel in 15 Jahren', 'Anlegen']], why: 'Jeder Topf hat seine Aufgabe: jetzt, für Überraschungen und für später.', hint: 'Jetzt, plötzlich oder in vielen Jahren?' },
    ],
    reward: 'Du weißt jetzt, welches Geld nicht an die Börse gehört.',
  },
  {
    id: 'anleihe', title: 'Was ist eine Anleihe?', icon: 'document-text', min: 4, xp: 60, coins: 30,
    cards: [
      { e: 'cash', t: 'Du verleihst dein Geld', x: 'Auch Staaten und Firmen leihen sich Geld, zum Beispiel für Schulen oder eine neue Fabrik. Kaufst du eine Anleihe, leihst du ihnen etwas. Dafür bekommst du Zinsen.', fact: 'Anleihe = du leihst einem Staat oder einer Firma Geld.' },
      { e: 'calculator', t: 'So läuft das ab', x: 'Ein Beispiel: Du leihst 1.000 € für 5 Jahre zu 3 % Zinsen. Jedes Jahr bekommst du 30 €. Nach 5 Jahren bekommst du deine 1.000 € zurück.', fact: 'Jedes Jahr Zinsen, am Ende dein Geld zurück.' },
      { e: 'git-compare', t: 'Nicht dasselbe wie eine Aktie', x: 'Mit einer Aktie gehört dir ein Stück der Firma. Mit einer Anleihe schuldet sie dir Geld. Läuft es bei der Firma super, bekommst du mit der Anleihe trotzdem nur deine Zinsen.', fact: 'Aktie = Stück der Firma. Anleihe = geliehenes Geld.' },
      { e: 'warning', t: 'Und wenn jemand nicht zahlt?', x: 'Geht die Firma pleite, kann dein Geld ganz oder teilweise weg sein. Wem man weniger vertraut, der muss mehr Zinsen bieten. Sehr hohe Zinsen sind darum oft ein Warnzeichen.', fact: 'Hohe Zinsen heißen oft: hohes Risiko.' },
    ],
    quiz: [
      { q: 'Du kaufst eine Anleihe von einer Firma. Was bedeutet das?', o: ['Dir gehört ein Stück der Firma', 'Du bekommst Rabatt auf ihre Produkte', 'Die Firma schuldet dir Geld'], a: 2, why: 'Du hast ihr Geld geliehen. Ein Stück der Firma gehört dir nur mit einer Aktie.', hint: 'Kaufst du etwas oder verleihst du etwas?' },
      { q: 'Du leihst 1.000 € zu 3 % Zinsen. Wie viel bekommst du jedes Jahr?', o: ['30 €', '3 €', '300 €'], a: 0, why: '3 % von 1.000 € sind 30 €.', hint: '1 % von 1.000 € sind 10 €.' },
      { type: 'tf', q: 'Bietet eine Firma besonders hohe Zinsen, ist meist auch das Risiko höher.', a: true, why: 'Wem man weniger vertraut, der muss mehr bieten, damit ihm jemand Geld leiht.', hint: 'Warum muss sie so viel bieten?' },
      { type: 'match', q: 'Was passt zusammen?', pairs: [['Aktie', 'Ein Stück der Firma'], ['Dividende', 'Teil vom Gewinn'], ['Anleihe', 'Geliehenes Geld'], ['Zinsen', 'Lohn fürs Verleihen']], why: 'Aktie und Dividende gehören zusammen, Anleihe und Zinsen auch.', hint: 'Besitzen oder verleihen?' },
    ],
    reward: 'Du kannst Aktien und Anleihen jetzt auseinanderhalten.',
  },
  {
    id: 'zinsrisiko', title: 'Wenn die Zinsen steigen', icon: 'trending-down', min: 4, xp: 60, coins: 30,
    cards: [
      { e: 'git-compare', t: 'Alt gegen neu', x: 'Du hast eine alte Anleihe, die 1 % Zinsen zahlt. Jetzt gibt es neue mit 3 %. Willst du deine alte verkaufen, nimmt sie kaum jemand zum vollen Preis. Ihr Kurs fällt.', fact: 'Steigen die Zinsen, fallen die Kurse alter Anleihen.' },
      { e: 'swap-vertical', t: 'Wie eine Wippe', x: 'Zinsen und Anleihekurse sind wie eine Wippe: Geht die eine Seite hoch, geht die andere runter. Fallen die Zinsen, sind alte Anleihen mit hohen Zinsen plötzlich begehrt.', fact: 'Zinsen hoch, alte Anleihen runter. Und umgekehrt.' },
      { e: 'hourglass', t: 'Bis zum Ende warten', x: 'Verkaufst du vorher, zählt der Kurs von heute. Wartest du bis zum Ende, bekommst du dein geliehenes Geld zurück, wenn der Staat oder die Firma zahlen kann. Das Auf und Ab dazwischen ist dann egal.', fact: 'Wer bis zum Ende wartet, spürt die Wippe kaum.' },
    ],
    quiz: [
      { q: 'Deine Anleihe zahlt 1 %, neue zahlen 3 %. Du willst deine verkaufen. Was passiert?', o: ['Du bekommst weniger als den vollen Preis', 'Alle wollen lieber deine haben', 'Deine zahlt ab sofort auch 3 %'], a: 0, why: 'Warum sollte jemand 1 % nehmen, wenn es 3 % gibt? Deine Zinsen bleiben gleich, also sinkt der Preis.', hint: 'Welche Anleihe würdest du nehmen?' },
      { type: 'fill', q: 'Setze das richtige Wort ein.', text: 'Fallen die Zinsen, dann ___ die Kurse alter Anleihen meistens.', bank: ['fallen', 'steigen', 'stoppen'], answer: ['steigen'], why: 'Hohe Zinsen sind jetzt selten. Dafür zahlen andere gern mehr.', hint: 'Denk an die Wippe.' },
      { type: 'tf', q: 'Die Zinsen einer Anleihe stehen fest. Also kann ihr Kurs nicht schwanken.', a: false, why: 'Die Zinsen stehen fest, der Kurs nicht. Er bewegt sich, bis die Anleihe endet.', hint: 'Was ist fest, was nicht?' },
      { q: 'Wann kann dir der Kurs deiner Anleihe ziemlich egal sein?', o: ['Wenn du sie morgen verkaufen willst', 'Wenn die Zinsen gerade steigen', 'Wenn du bis zum Ende wartest'], a: 2, why: 'Am Ende bekommst du den vereinbarten Betrag, wenn der Staat oder die Firma zahlen kann.', hint: 'Wann zählt der Preis von heute nicht?' },
    ],
    reward: 'Du kennst jetzt die Wippe aus Zinsen und Anleihen.',
  },
  {
    id: 'thesaurierend', title: 'Ausschütten oder behalten', icon: 'layers', min: 3, xp: 55, coins: 25,
    cards: [
      { e: 'leaf', t: 'Der Apfelbaum', x: 'Ein Baum trägt jedes Jahr Äpfel. Du kannst sie essen oder neue Bäume daraus ziehen. Bei einem ETF sind die Äpfel die Dividenden der Firmen, die drinstecken.', fact: 'Auch ein ETF bekommt Dividenden von seinen Firmen.' },
      { e: 'gift', t: 'Ausschüttend: Äpfel essen', x: 'Ein ausschüttender ETF zahlt dir die Dividenden aufs Konto. Du kannst das Geld ausgeben oder selbst wieder anlegen.', fact: 'Ausschüttend = das Geld kommt zu dir.' },
      { e: 'repeat', t: 'Thesaurierend: neu pflanzen', x: 'Das schwere Wort heißt nur: Der ETF behält die Dividenden und kauft davon neue Aktien. Du bekommst nichts aufs Konto, dafür wird dein Anteil mehr wert. So arbeitet der Zinseszins von allein.', fact: 'Thesaurierend = das Geld bleibt im ETF.' },
      { e: 'calculator', t: 'Einmal nachgerechnet', x: 'Ein Anteil steht bei 100 €, dazu kommen 2 € Dividende. Ausschüttend: 100 € im ETF und 2 € auf dem Konto. Thesaurierend: 102 € im ETF. Zusammen ist es gleich viel.', fact: 'Keins von beiden schenkt dir etwas extra.' },
    ],
    quiz: [
      { q: 'Dein ETF ist thesaurierend. Was passiert mit den Dividenden?', o: ['Sie landen auf deinem Konto', 'Die Bank behält sie', 'Sie bleiben im ETF und werden neu angelegt'], a: 2, why: 'Wie Äpfel, aus denen neue Bäume werden: Das Geld arbeitet im ETF weiter.', hint: 'Äpfel essen oder neu pflanzen?' },
      { q: 'Du möchtest ab und zu Geld aufs Konto bekommen, ohne etwas zu verkaufen. Was passt?', o: ['Ein ausschüttender ETF', 'Ein thesaurierender ETF', 'Das geht mit ETFs nicht'], a: 0, why: 'Ausschüttend heißt: Die Dividenden kommen zu dir aufs Konto.', hint: 'Wer schüttet etwas aus?' },
      { type: 'tf', q: 'Ein thesaurierender ETF nutzt den Zinseszins von allein.', a: true, why: 'Die Dividenden werden gleich wieder angelegt und können selbst wieder etwas bringen.', hint: 'Was passiert mit dem Geld im ETF?' },
      { type: 'fill', q: 'Setze die richtigen Wörter ein.', text: 'Kommt das Geld zu dir, heißt das ___. Bleibt es im ETF, heißt das ___.', bank: ['thesaurieren', 'verkaufen', 'ausschütten'], answer: ['ausschütten', 'thesaurieren'], why: 'Ausschütten ist wie Äpfel essen. Thesaurieren ist wie neue Bäume pflanzen.', hint: 'Denk an den Apfelbaum.' },
    ],
    reward: 'Das Wort „thesaurierend“ macht dir jetzt keine Angst mehr.',
  },
  {
    id: 'aktivfond', title: 'Aktiver Fonds oder ETF?', icon: 'people', min: 4, xp: 60, coins: 30,
    cards: [
      { e: 'people', t: 'Ein Team sucht aus', x: 'Bei einem aktiven Fonds entscheidet ein Team, welche Aktien in den Topf kommen. Es will besser sein als der Markt. Ein ETF folgt dagegen einfach der Liste eines Index.', fact: 'Aktiver Fonds = ein Team wählt aus. ETF = folgt der Liste.' },
      { e: 'receipt', t: 'Das Team kostet Geld', x: 'Ein Beispiel mit 1.000 €: Ein aktiver Fonds mit 1,5 % Kosten nimmt 15 € im Jahr, ein ETF mit 0,2 % nur 2 €. Diesen Abstand muss das Team jedes Jahr erst aufholen.', fact: 'Höhere Kosten sind ein Rückstand, kein Qualitätszeichen.' },
      { e: 'podium', t: 'Der Sieger von gestern', x: 'In der Werbung stehen gern Fonds, die zuletzt super waren. Ob sie das wieder schaffen, weiß niemand. Auf lange Sicht liegen viele aktive Fonds nach Kosten hinter ihrem Index.', fact: 'Gestern vorn heißt nicht morgen vorn.' },
    ],
    quiz: [
      { q: 'Was macht ein aktiver Fonds anders als ein ETF?', o: ['Er kann nicht fallen', 'Ein Team sucht die Aktien aus', 'Er enthält nur eine einzige Firma'], a: 1, why: 'Das Team will besser sein als der Markt. Ein ETF folgt einfach einer Liste.', hint: 'Wer entscheidet, was reinkommt?' },
      { q: 'Ein Fonds kostet 1,5 % im Jahr. Wie viel ist das bei 1.000 €?', o: ['1,50 €', '150 €', '15 €'], a: 2, why: '1,5 % von 1.000 € sind 15 €, und zwar jedes Jahr.', hint: '1 % von 1.000 € sind 10 €.' },
      { type: 'tf', q: 'Ein teurer Fonds ist automatisch besser als ein günstiger.', a: false, why: 'Die höheren Kosten muss er erst wieder hereinholen. Das schaffen viele nicht.', hint: 'Wer muss mehr aufholen?' },
      { type: 'tf', q: 'Ein Fonds war fünf Jahre lang der beste. Trotzdem weiß niemand, ob er vorn bleibt.', a: true, why: 'Die Vergangenheit ist kein Versprechen. Sieger von gestern fallen oft wieder zurück.', hint: 'Kann jemand die Zukunft sehen?' },
    ],
    reward: 'Du fragst bei einem Fonds jetzt zuerst nach den Kosten und nicht nach der Siegerliste.',
  },
  {
    id: 'aktienarten', title: 'Aktienarten und Split', icon: 'git-compare', min: 3, xp: 55, coins: 25,
    cards: [
      { e: 'hand-left', t: 'Mitstimmen oder mehr Dividende', x: 'Manche Firmen haben zwei Arten von Aktien. Mit der Stammaktie darfst du bei Abstimmungen der Firma mitmachen. Mit der Vorzugsaktie meist nicht, dafür gibt es oft etwas mehr Dividende.', fact: 'Stammaktie = mitstimmen. Vorzugsaktie = oft mehr Dividende.' },
      { e: 'pizza', t: 'Split: dieselbe Pizza, mehr Stücke', x: 'Schneidest du eine Pizza in 8 statt 4 Stücke, hast du nicht mehr Pizza. Genauso ist ein Aktiensplit: Aus 1 Aktie zu 100 € werden 2 zu je 50 €. Dein Anteil bleibt gleich.', fact: 'Split = mehr Stücke, gleich viel Pizza.' },
      { e: 'eye', t: 'Billig sieht nur so aus', x: 'Nach einem Split sieht die Aktie günstiger aus, die Firma ist aber genauso viel wert wie vorher. Ob eine Aktie teuer ist, siehst du also nicht am Preis für ein einzelnes Stück.', fact: 'Ein kleiner Kurs heißt nicht: billige Aktie.' },
    ],
    quiz: [
      { q: 'Du hast 1 Aktie zu 100 €. Nach einem Split sind es 2. Wie viel sind sie zusammen wert?', o: ['200 €', '100 €', '50 €'], a: 1, why: 'Zwei Stücke zu je 50 € sind wieder 100 €. Die Pizza wurde nur anders geschnitten.', hint: 'Wird die Pizza größer?' },
      { q: 'Du möchtest bei einer Firma mitstimmen. Welche Aktie passt?', o: ['Die Stammaktie', 'Die Vorzugsaktie', 'Egal, jede Aktie hat eine Stimme'], a: 0, why: 'Stammaktien haben normalerweise ein Stimmrecht. Bei Vorzugsaktien fehlt es meist.', hint: 'Stamm oder Vorzug: Wer hat eine Stimme?' },
      { type: 'tf', q: 'Aktie A kostet 10 €, Aktie B kostet 500 €. Also ist Firma A billiger.', a: false, why: 'Es kommt darauf an, wie viele Stücke es gibt und was die Firma verdient.', hint: 'Wie groß ist ein Pizzastück, und wie viele gibt es?' },
      { type: 'fill', q: 'Setze das richtige Wort ein.', text: 'Nach einem ___ gibt es mehr Stücke, aber jedes ist weniger wert.', bank: ['Index', 'Split', 'Trend'], answer: ['Split'], why: 'Mehr Stücke, kleinerer Preis, gleicher Anteil: Das ist ein Split.', hint: 'Das englische Wort für teilen.' },
    ],
    reward: 'Du weißt jetzt: Ein kleiner Kurs ist nicht gleich ein Schnäppchen.',
  },
  {
    id: 'rueckkauf', title: 'Dividende oder Rückkauf', icon: 'refresh', min: 4, xp: 60, coins: 30,
    cards: [
      { e: 'gift', t: 'Wohin mit dem Gewinn?', x: 'Eine Firma hat gut verdient. Sie kann neue Produkte entwickeln, eine Dividende zahlen oder eigene Aktien zurückkaufen. Die Dividende kennst du schon: Da kommt Geld auf dein Konto.', fact: 'Dividende = Geld kommt zu dir.' },
      { e: 'pizza', t: 'Rückkauf: weniger Stücke', x: 'Stell dir eine Pizza mit 10 Stücken vor, eins gehört dir. Kauft die Firma 5 Stücke zurück und streicht sie, gibt es nur noch 5. Dir gehört jetzt ein Fünftel, vorher war es ein Zehntel.', fact: 'Rückkauf = weniger Aktien, dein Anteil wird größer.' },
      { e: 'cash', t: 'Geschenkt ist das nicht', x: 'Für den Rückkauf gibt die Firma Geld aus, das ihr danach fehlt. Kauft sie ihre Aktien viel zu teuer zurück, ist das schlecht für alle, die noch dabei sind.', fact: 'Ein Rückkauf ist nur so gut wie sein Preis.' },
    ],
    quiz: [
      { q: 'Es gibt 100 Aktien, dir gehören 10. Die Firma kauft 50 zurück und streicht sie. Wie groß ist dein Anteil jetzt?', o: ['10 %', '5 %', '20 %'], a: 2, why: '10 von noch 50 Aktien sind 20 %. Vorher waren es 10 von 100, also 10 %.', hint: 'Wie viele Aktien gibt es danach noch?' },
      { type: 'tf', q: 'Bei einem Rückkauf bekommst du automatisch Geld aufs Konto, auch wenn du nichts verkaufst.', a: false, why: 'Geld aufs Konto gibt es bei der Dividende. Beim Rückkauf wird nur dein Anteil größer.', hint: 'Was war noch mal die Dividende?' },
      { q: 'Wann ist ein Rückkauf eher schlecht für dich?', o: ['Wenn die Firma dafür viel zu viel bezahlt', 'Wenn es danach weniger Aktien gibt', 'Wenn die Firma gerade Gewinn macht'], a: 0, why: 'Dann gibt die Firma viel Geld für wenig aus. Das fehlt ihr später.', hint: 'Worauf kommt es bei jedem Kauf an?' },
      { type: 'match', q: 'Was macht die Firma mit ihrem Gewinn?', pairs: [['Dividende', 'Geld auf dein Konto'], ['Rückkauf', 'Weniger Aktien'], ['Neue Produkte', 'Geld bleibt in der Firma']], why: 'Drei Wege, und keiner ist immer der beste.', hint: 'Auszahlen, zurückkaufen oder behalten?' },
    ],
    reward: 'Du weißt jetzt, was Firmen mit ihrem Gewinn machen können.',
  },
  {
    id: 'wechselkurs', title: 'Wechselkurse verstehen', icon: 'swap-horizontal', min: 3, xp: 55, coins: 25,
    cards: [
      { e: 'airplane', t: 'Urlaub in den USA', x: 'Im Urlaub brauchst du Dollar. Der Wechselkurs sagt, wie viele du für deine Euro bekommst. Steht er bei 1,10, bekommst du für 1 € genau 1,10 $. Für 100 € sind das 110 $.', fact: 'Wechselkurs = wie viel eine Währung in einer anderen wert ist.' },
      { e: 'swap-vertical', t: 'Starker Euro, schwacher Euro', x: 'Bekommst du später 1,20 $ für 1 €, ist der Euro stärker geworden. Dein Urlaub in den USA wird günstiger. Bekommst du nur noch 1,00 $, ist er schwächer, und dort kostet dich alles mehr.', fact: 'Starker Euro = du bekommst mehr Dollar.' },
      { e: 'repeat', t: 'Hin und zurück', x: 'Du tauschst 100 € in 110 $. Später steht der Kurs bei 1,00, und du tauschst zurück: Jetzt hast du 110 €. Du hast nichts gekauft und trotzdem 10 € mehr. Es kann aber genauso gut andersrum laufen.', fact: 'Schon durchs Tauschen kann Geld mehr oder weniger werden.' },
    ],
    quiz: [
      { q: 'Für 1 Euro gibt es 1,10 Dollar. Wie viele Dollar bekommst du für 100 €?', o: ['110 $', '90 $', '100 $'], a: 0, why: '100 mal 1,10 sind 110. Gebühren fürs Tauschen sind hier nicht mitgerechnet.', hint: '100 mal 1,10.' },
      { q: 'Letztes Jahr gab es 1,20 $ für 1 €, heute nur 1,00 $. Was ist passiert?', o: ['Der Euro ist stärker geworden', 'Der Euro ist schwächer geworden', 'Der Dollar ist schwächer geworden'], a: 1, why: 'Für jeden Euro gibt es jetzt weniger Dollar. Der Dollar ist dagegen stärker geworden.', hint: 'Bekommst du mehr oder weniger für deinen Euro?' },
      { type: 'tf', q: 'Wird der Euro stärker, wird dein Urlaub in den USA günstiger.', a: true, why: 'Du bekommst für jeden Euro mehr Dollar und kannst dir dort mehr leisten.', hint: 'Was bekommst du für deine Euro?' },
      { type: 'fill', q: 'Setze das richtige Wort ein.', text: 'Der ___ sagt dir, wie viele Dollar du für einen Euro bekommst.', bank: ['Realzins', 'Wechselkurs', 'Index'], answer: ['Wechselkurs'], why: 'Er ändert sich ständig, genau wie der Kurs einer Aktie.', hint: 'Du wechselst Geld.' },
    ],
    reward: 'Du kannst jetzt Wechselkurse lesen, auch im Urlaub.',
  },
  {
    id: 'waehrungsrisiko', title: 'Wenn der Dollar mitspielt', icon: 'earth', min: 4, xp: 60, coins: 30,
    cards: [
      { e: 'earth', t: 'Zwei Kurse auf einmal', x: 'Eine US-Aktie wird in Dollar gehandelt, du rechnest aber in Euro. Für dich zählen darum zwei Dinge: der Kurs der Aktie und der Kurs des Dollars.', fact: 'Bei US-Aktien spielt auch der Dollar mit.' },
      { e: 'calculator', t: 'Aktie gleich, trotzdem weniger', x: 'Die Aktie kostet 100 $. Heute sind das 100 €. Wird der Dollar schwächer, sind 100 $ vielleicht nur noch 90 €. Die Aktie ist nicht gefallen, trotzdem hast du 10 € weniger.', fact: 'Schwacher Dollar = deine US-Aktie ist in Euro weniger wert.' },
      { e: 'swap-horizontal', t: 'Es geht auch andersrum', x: 'Wird der Dollar stärker, sind dieselben 100 $ vielleicht 110 €. Dieses Auf und Ab heißt Währungsrisiko. Es kommt zum normalen Auf und Ab der Aktie dazu.', fact: 'Währungsrisiko = der Wechselkurs kann helfen oder schaden.' },
      { e: 'layers', t: 'Auch im Welt-ETF', x: 'Du kaufst einen Welt-ETF in Euro. Darin stecken trotzdem viele US-Firmen, deren Aktien in Dollar gehandelt werden. Der Dollar spielt also auch hier mit.', fact: 'In Euro gekauft heißt nicht ohne Dollar.' },
    ],
    quiz: [
      { q: 'Deine US-Aktie kostet weiter 100 $, aber der Dollar wird 10 % schwächer. Was passiert in Euro?', o: ['Nichts, die Aktie ist ja gleich geblieben', 'Sie ist ungefähr 10 % mehr wert', 'Sie ist ungefähr 10 % weniger wert'], a: 2, why: 'Für dieselben 100 $ bekommst du jetzt weniger Euro.', hint: 'Wie viele Euro sind 100 $ jetzt?' },
      { q: 'Der Dollar wird stärker, die Aktie bleibt gleich. Was heißt das für dich in Euro?', o: ['Deine US-Aktie ist mehr wert', 'Deine US-Aktie ist weniger wert', 'Du musst sie sofort verkaufen'], a: 0, why: 'Jeder Dollar ist jetzt mehr Euro wert. Das hilft dir, ohne dass sich an der Firma etwas ändert.', hint: 'Was ist ein Dollar jetzt in Euro wert?' },
      { type: 'tf', q: 'Einen Welt-ETF kaufst du in Euro. Der Dollar kann dir also egal sein.', a: false, why: 'Im Welt-ETF stecken viele US-Firmen. Ihr Wert in Euro hängt auch am Dollar.', hint: 'Welche Firmen stecken im Welt-ETF?' },
      { type: 'fill', q: 'Setze die richtigen Wörter ein.', text: 'Bei einer US-Aktie zählen zwei Kurse: der Kurs der ___ und der Kurs des ___.', bank: ['Dollars', 'Sparbuchs', 'Aktie'], answer: ['Aktie', 'Dollars'], why: 'Beide zusammen entscheiden, wie viel deine US-Aktie in Euro wert ist.', hint: 'Was wird gehandelt, und womit wird bezahlt?' },
    ],
    reward: 'Du weißt jetzt, warum bei US-Aktien der Dollar mitspielt.\nIm Tab Märkte siehst du die Preise schon in Euro umgerechnet.',
  },
  {
    id: 'fomo', title: 'Die Angst, zu spät zu sein', icon: 'flash', min: 3, xp: 55, coins: 25,
    cards: [
      { e: 'megaphone', t: 'Alle reden davon', x: 'Deine ganze Klasse redet über eine Aktie, die sich verdoppelt hat. Du willst auch dabei sein, und zwar sofort. Dieses Gefühl heißt FOMO.', fact: 'FOMO = die Angst, etwas zu verpassen.' },
      { e: 'pricetag', t: 'Der Anstieg ist schon passiert', x: 'Wer früher gekauft hat, hat den Gewinn. Du würdest heute den hohen Preis zahlen. Ob es danach weiter hochgeht, weiß niemand.', fact: 'Den Anstieg von gestern kannst du nicht mehr kaufen.' },
      { e: 'volume-mute', t: 'Verluste sind leise', x: 'Im Netz zeigen viele ihre Gewinne. Von Verlusten hörst du fast nie etwas. Darum sieht es so aus, als würden alle gewinnen.', fact: 'Du siehst die Gewinner, nicht die Verlierer.' },
      { e: 'create', t: 'Erst aufschreiben, dann klicken', x: 'Schreib vor jedem Kauf zwei Dinge auf: Warum will ich das? Wie lange behalte ich es? Steht da nur „weil alle es haben“, schlaf eine Nacht drüber.', fact: 'Kein guter Grund? Dann warte.' },
    ],
    quiz: [
      { q: 'Eine Aktie hat sich verdoppelt, und alle reden davon. Was weißt du sicher?', o: ['Sie steigt jetzt weiter', 'Nur, dass sie schon gestiegen ist', 'Sie fällt morgen'], a: 1, why: 'Der Anstieg ist passiert. Was danach kommt, weiß niemand.', hint: 'Was davon ist schon passiert?' },
      { type: 'tf', q: 'In deinem Feed zeigen alle nur Gewinne. Also machen fast alle Gewinn.', a: false, why: 'Verluste postet kaum jemand. Du siehst nur einen kleinen, lauten Teil.', hint: 'Wer postet schon einen Verlust?' },
      { q: 'Jemand ruft: „Kauf schnell, sonst ist es zu spät!“ Was ist am klügsten?', o: ['Sofort kaufen, bevor es teurer wird', 'Geld leihen, um mehr zu kaufen', 'Kurz stoppen und fragen: Warum will ich das?'], a: 2, why: 'Ein guter Grund ist auch morgen noch gut. Eile führt oft zu Fehlern.', hint: 'Ist ein guter Grund morgen noch gut?' },
      { type: 'fill', q: 'Setze das richtige Wort ein.', text: 'Die Angst, etwas zu verpassen, nennt man ___.', bank: ['KGV', 'FOMO', 'ISIN'], answer: ['FOMO'], why: 'Die Abkürzung kommt aus dem Englischen: Fear of missing out.', hint: 'Englisch: Fear of missing out.' },
    ],
    reward: 'Du merkst jetzt, wann dein Bauch kaufen will und nicht dein Kopf.',
  },
  {
    id: 'verzerrung', title: 'Denkfehler beim Geld', icon: 'eye', min: 4, xp: 60, coins: 30,
    cards: [
      { e: 'search', t: 'Nur hören, was passt', x: 'Du findest eine Aktie toll und liest nur, was sie lobt. Kritik überspringst du. Das heißt Bestätigungsfehler. Such deshalb absichtlich auch nach Gründen dagegen.', fact: 'Lies auch, was gegen deine Idee spricht.' },
      { e: 'pricetag', t: 'Der alte Preis klebt im Kopf', x: 'Ein Pulli kostete 80 €, jetzt 40 €. Wow, billig! Aber ist er 40 € wert? Bei einer Aktie, die von 200 € auf 80 € fällt, ist es genauso. Der alte Preis wirkt wie ein Anker.', fact: 'Früher teurer heißt nicht heute billig.' },
      { e: 'film', t: 'Der schlechte Kinofilm', x: 'Der Film ist langweilig, aber du bleibst, weil du bezahlt hast. Das Geld ist trotzdem weg. Bei Aktien hilft diese Frage: Nicht „Was habe ich verloren?“, sondern „Würde ich sie heute noch kaufen?“', fact: 'Frag dich: Würde ich das heute noch einmal kaufen?' },
    ],
    quiz: [
      { q: 'Eine Aktie stand bei 200 € und kostet jetzt 80 €. Was weißt du dadurch?', o: ['Sie ist jetzt ein Schnäppchen', 'Sie steigt bestimmt wieder auf 200 €', 'Nur, dass sie gefallen ist'], a: 2, why: 'Der alte Preis sagt nichts darüber, was die Firma heute wert ist.', hint: 'Denk an den Pulli.' },
      { type: 'tf', q: 'Es hilft, auch nach Gründen gegen die eigene Idee zu suchen.', a: true, why: 'Sonst siehst du nur, was du sehen willst. Das ist der Bestätigungsfehler.', hint: 'Was übersiehst du sonst?' },
      { q: 'Deine Aktie ist stark gefallen. Welche Frage hilft dir am meisten?', o: ['Würde ich sie heute noch kaufen?', 'Wie hole ich den Verlust schnell zurück?', 'Wer ist schuld daran?'], a: 0, why: 'Was passiert ist, kannst du nicht ändern. Es zählt, ob du heute noch an die Firma glaubst.', hint: 'Denk an den Kinofilm.' },
      { type: 'match', q: 'Welcher Denkfehler ist das?', pairs: [['Bestätigungsfehler', 'Nur lesen, was mir passt'], ['Anker', 'Am alten Preis hängen'], ['Schlechter Kinofilm', 'Bleiben, weil schon bezahlt']], why: 'Diese Denkfehler passieren allen. Wer sie kennt, merkt sie schneller.', hint: 'Lesen, vergleichen oder festhalten?' },
    ],
    reward: 'Du kennst jetzt drei Denkfehler, auf die auch Erwachsene ständig reinfallen.',
  },
  {
    id: 'betrug', title: 'Betrug erkennen', icon: 'warning', min: 4, xp: 60, coins: 30,
    cards: [
      { e: 'gift', t: 'Zu schön, um wahr zu sein', x: '„Garantiert 10 % Gewinn pro Woche!“ Das kann niemand versprechen. Wäre es echt, würde es dir kein Fremder schreiben. Garantiert und viel Gewinn passen nie zusammen.', fact: 'Garantiert hoher Gewinn = Finger weg.' },
      { e: 'alarm', t: 'Eilig und geheim', x: '„Nur noch heute!“ und „Sag es niemandem!“ sollen dich davon abhalten, nachzudenken oder zu fragen. Ein ehrliches Angebot ist auch morgen noch da, und deine Eltern dürfen davon wissen.', fact: 'Eile und Geheimnisse sind Warnzeichen.' },
      { e: 'person', t: 'Das Gesicht kann gefälscht sein', x: 'Ein Star wirbt im Video für eine Geld-App? Fotos, Stimmen und ganze Videos lassen sich heute fälschen. Auch ein Freund, der plötzlich Geld braucht, kann ein gehackter Account sein.', fact: 'Ein bekanntes Gesicht ist kein Beweis.' },
      { e: 'shield-checkmark', t: 'Was du tun kannst', x: 'Nichts überweisen, keine Codes und keine Ausweisfotos schicken. Mach einen Screenshot, blockier den Kontakt und zeig es deinen Eltern. Ist schon Geld weg, ruft schnell die Bank an und geht zur Polizei.', fact: 'Stoppen, nichts schicken, Eltern fragen.' },
    ],
    quiz: [
      { q: 'Jemand schreibt dir: „Garantiert 10 % Gewinn pro Woche, nur heute!“ Was ist das?', o: ['Ein normales Angebot einer Bank', 'Sehr wahrscheinlich Betrug', 'Ein Glücksfall, den du nutzen solltest'], a: 1, why: 'Garantiert, viel zu hoch und eilig: Das sind drei Warnzeichen auf einmal.', hint: 'Zähl die Warnzeichen.' },
      { type: 'tf', q: 'Ein Star wirbt im Video für eine Geld-App. Dann ist sie sicher echt.', a: false, why: 'Videos und Stimmen lassen sich fälschen. Ein bekanntes Gesicht beweist nichts.', hint: 'Kann man Videos fälschen?' },
      { q: 'Ein Freund bittet im Chat plötzlich um einen Code aus deiner SMS. Was machst du?', o: ['Ihn anrufen und nachfragen', 'Den Code schnell schicken', 'Den Code schicken und danach löschen'], a: 0, why: 'Vielleicht wurde der Account gehackt. Codes gibst du nie weiter, auch nicht an Freunde.', hint: 'Ist das wirklich dein Freund?' },
      { type: 'match', q: 'Welcher Trick steckt dahinter?', pairs: [['„Garantiert!“', 'Das Risiko wird versteckt'], ['„Nur heute!“', 'Du sollst nicht nachdenken'], ['„Sag es niemandem!“', 'Du sollst keine Hilfe holen']], why: 'Hinter jedem Spruch steckt ein Trick. Wer ihn kennt, kann in Ruhe stoppen.', hint: 'Was sollst du nicht tun?' },
    ],
    reward: 'Du erkennst jetzt die typischen Tricks von Betrügern.',
  },
  {
    id: 'einlage', title: 'Was ist bei der Bank geschützt?', icon: 'shield-checkmark', min: 4, xp: 60, coins: 30,
    cards: [
      { e: 'business', t: 'Wenn die Bank pleitegeht', x: 'Das kommt selten vor. Falls doch, springt in der EU die Einlagensicherung ein. Sie ersetzt dein Geld auf dem Konto, und zwar bis 100.000 € pro Person und Bank.', fact: 'Einlagensicherung = Schutz fürs Konto bis 100.000 €.' },
      { e: 'trending-down', t: 'Für fallende Kurse gilt sie nicht', x: 'Fällt deine Aktie oder dein ETF, zahlt dir die Einlagensicherung nichts. Sie ist für den Fall da, dass die Bank pleitegeht, nicht für schlechte Tage an der Börse.', fact: 'Ein Minus an der Börse ersetzt dir niemand.' },
      { e: 'lock-closed', t: 'Dein Depot ist wie ein Schließfach', x: 'Die Aktien in deinem Depot gehören dir, nicht der Bank. Geht sie pleite, ziehst du damit zu einer anderen Bank um. Das kann etwas dauern, aber weg sind sie nicht.', fact: 'Aktien im Depot gehören dir, nicht der Bank.' },
    ],
    quiz: [
      { q: 'Deine Bank geht pleite. Auf dem Konto liegen 500 €. Was passiert?', o: ['Das Geld ist weg', 'Du bekommst die Hälfte zurück', 'Die Einlagensicherung ersetzt es dir'], a: 2, why: 'Geld auf dem Konto ist in der EU bis 100.000 € pro Person und Bank geschützt.', hint: 'Wer springt dann ein?' },
      { type: 'tf', q: 'Dein ETF ist 20 % gefallen. Die Einlagensicherung zahlt dir das zurück.', a: false, why: 'Sie schützt Geld auf dem Konto, falls die Bank pleitegeht. Fallende Kurse gehören nicht dazu.', hint: 'Ist die Bank pleite oder der Kurs gefallen?' },
      { q: 'Was passiert mit den Aktien in deinem Depot, wenn die Bank pleitegeht?', o: ['Sie gehören weiter dir', 'Sie gehören jetzt dem Staat', 'Sie sind sofort wertlos'], a: 0, why: 'Das Depot ist wie ein Schließfach: Der Inhalt gehört dir, nicht der Bank.', hint: 'Denk an das Schließfach.' },
      { type: 'match', q: 'Wie ist das geschützt?', pairs: [['Geld auf dem Konto', 'Bis 100.000 € ersetzt'], ['Aktien im Depot', 'Gehören immer dir'], ['Fallender Kurs', 'Ersetzt dir niemand']], why: 'Schutz gibt es für den Fall, dass die Bank pleitegeht. Für Kurse gibt es keinen.', hint: 'Konto, Schließfach oder Börse?' },
    ],
    reward: 'Du weißt jetzt, was bei der Bank geschützt ist und was nicht.',
  },
  {
    id: 'renditerechnen', title: 'Rendite ausrechnen', icon: 'calculator', min: 3, xp: 55, coins: 25,
    cards: [
      { e: 'calculator', t: 'Gewinn durch Einsatz', x: 'Aus 50 € werden 60 €, das sind 10 € Gewinn. Teile ihn durch die 50 €, mit denen du gestartet bist. Das ergibt 0,20, also 20 % Rendite.', fact: 'Rendite = Gewinn geteilt durch den Einsatz.' },
      { e: 'podium', t: 'Warum Prozent fair sind', x: 'Mia macht aus 100 € einen Gewinn von 10 €, Ben aus 1.000 € auch. Mias Rendite ist 10 %, Bens nur 1 %. Erst mit Prozent siehst du, was besser lief.', fact: 'Prozent machen den Vergleich fair.' },
      { e: 'gift', t: 'Die Dividende zählt mit', x: 'Deine Aktie kostet nach einem Jahr immer noch 100 €, aber du hast 3 € Dividende bekommen. Deine Rendite ist 3 %, obwohl sich der Kurs nicht bewegt hat.', fact: 'Zur Rendite gehören Kursgewinn und Dividende.' },
      { e: 'calendar', t: 'In welcher Zeit?', x: '10 % in einem Jahr ist etwas ganz anderes als 10 % in zehn Jahren. Ohne Zeitraum sagt dir eine Prozentzahl wenig. Und ein guter Monat wiederholt sich nicht einfach zwölfmal.', fact: 'Zur Rendite gehört immer ein Zeitraum.' },
    ],
    quiz: [
      { q: 'Aus 100 € werden 80 €. Wie hoch ist deine Rendite?', o: ['−80 %', '−20 %', '+20 %'], a: 1, why: 'Du hast 20 € verloren. 20 € von 100 € sind 20 %, mit Minus davor.', hint: 'Wie viel ist weg?' },
      { q: 'Aus 40 € werden 50 €. Wie viel Prozent Rendite sind das?', o: ['25 %', '10 %', '50 %'], a: 0, why: '10 € Gewinn geteilt durch 40 € Einsatz sind 0,25, also 25 %.', hint: 'Gewinn geteilt durch Einsatz.' },
      { type: 'tf', q: 'Bleibt der Kurs genau gleich, kannst du trotzdem eine Rendite haben.', a: true, why: 'Die Dividende zählt mit. 3 € bei 100 € Einsatz sind 3 %.', hint: 'Gibt es noch einen zweiten Weg zum Gewinn?' },
      { q: '„Diese Aktie hat 30 % gemacht!“ Was fehlt bei dieser Aussage?', o: ['Nichts, 30 % sind immer super', 'Wie viele Leute sie haben', 'In welcher Zeit'], a: 2, why: '30 % in einem Jahr sind viel, in 20 Jahren sehr wenig. Ohne Zeitraum sagt die Zahl nichts.', hint: 'Ein Jahr oder zwanzig?' },
    ],
    reward: 'Du kannst jetzt jede Rendite selbst ausrechnen.\nProbier es im Tab Märkte mit deinem Übungsdepot!',
  },
  {
    id: 'reihenfolge', title: 'Gute und schlechte Jahre', icon: 'hourglass', min: 4, xp: 65, coins: 30,
    cards: [
      { e: 'stats-chart', t: 'Der Durchschnitt kann täuschen', x: 'Ein Jahr −50 %, ein Jahr +50 %: Im Durchschnitt sind das 0 %. Klingt, als wäre nichts passiert. In echt werden aus 100 € aber erst 50 € und dann 75 €.', fact: 'Ein Durchschnitt von 0 % kann ein Verlust sein.' },
      { e: 'swap-horizontal', t: 'Erst runter oder erst hoch?', x: 'Andersrum ist es genauso: Aus 100 € werden erst 150 € und dann 75 €. Solange du kein Geld herausnimmst, ist die Reihenfolge egal.', fact: 'Ohne Auszahlung ist die Reihenfolge egal.' },
      { e: 'wallet', t: 'Nimmst du Geld heraus, zählt sie', x: 'Jetzt nimmst du nach jedem Jahr 10 € heraus. Kommt das schlechte Jahr zuerst, bleiben am Ende 50 €. Kommt es zuletzt, bleiben 60 €. Gleiche Jahre, anderes Ergebnis.', fact: 'Wer Geld herausnimmt, den trifft ein schlechter Start härter.' },
      { e: 'calendar', t: 'Was heißt das für dich?', x: 'Brauchst du das Geld bald, kann ein schlechtes Jahr kurz davor richtig wehtun. Viele holen darum Geld, das sie bald brauchen, rechtzeitig aus den Aktien heraus.', fact: 'Geld für bald früh genug in Sicherheit bringen.' },
    ],
    quiz: [
      { q: 'Erst +50 %, dann −50 %. Was wird aus 100 €?', o: ['100 €', '75 €', '150 €'], a: 1, why: 'Aus 100 € werden 150 €, und die Hälfte davon sind 75 €. Plus und Minus gleichen sich nicht einfach aus.', hint: 'Rechne Jahr für Jahr.' },
      { type: 'tf', q: 'Nimmst du kein Geld heraus, ist es egal, ob das schlechte Jahr am Anfang oder am Ende kommt.', a: true, why: 'Das Ergebnis bleibt gleich. Erst wenn du Geld herausnimmst, zählt die Reihenfolge.', hint: 'Was kam in beiden Fällen heraus?' },
      { q: 'Du willst nächstes Jahr Geld aus deinem Depot nehmen. Was trifft dich am härtesten?', o: ['Ein starkes Minus kurz davor', 'Ein starkes Minus vor zehn Jahren', 'Ein starkes Plus kurz davor'], a: 0, why: 'Dann musst du bei niedrigen Kursen verkaufen. Für eine Erholung bleibt keine Zeit.', hint: 'Wann fehlt die Zeit zum Erholen?' },
      { type: 'fill', q: 'Setze das richtige Wort ein.', text: 'Minus 50 % und plus 50 % sind im ___ 0 %. Trotzdem ist Geld weg.', bank: ['Spread', 'Durchschnitt', 'Depot'], answer: ['Durchschnitt'], why: 'Aus 100 € werden erst 50 € und dann 75 €. Der Durchschnitt kann also täuschen.', hint: 'Welche Zahl kann täuschen?' },
    ],
    reward: 'Du weißt jetzt, warum Geld für bald nicht bis zuletzt in Aktien bleiben sollte.',
  },
  {
    id: 'handelszeiten', title: 'Wann hat die Börse offen?', icon: 'time', min: 3, xp: 55, coins: 25,
    cards: [
      { e: 'time', t: 'Die Börse hat Öffnungszeiten', x: 'Eine Börse hat nicht immer offen, genau wie ein Laden. In New York wird werktags gehandelt, nach deutscher Zeit meist von 15:30 bis 22:00 Uhr. Nachts, am Wochenende und an Feiertagen ist zu.', fact: 'New York: meist 15:30 bis 22:00 Uhr deutscher Zeit.' },
      { e: 'moon', t: 'Dann bleibt der Kurs stehen', x: 'Ist die Börse zu, bewegt sich der Kurs dort nicht. Du siehst dann den letzten Kurs. Bitcoin macht keine Pause, er wird auch nachts und am Wochenende gehandelt.', fact: 'Börse zu = du siehst den letzten Kurs.' },
      { e: 'flash', t: 'Der Sprung am Montag', x: 'Am Freitag steht eine Aktie bei 50 €. Am Wochenende kommt eine schlechte Nachricht. Am Montag startet sie gleich bei 46 €, ohne Zwischenschritte. So ein Sprung heißt Gap, auf Deutsch Lücke.', fact: 'Gap = ein Sprung, während die Börse zu war.' },
    ],
    quiz: [
      { type: 'tf', q: 'An der Börse in New York kannst du auch am Sonntag Aktien kaufen.', a: false, why: 'Am Wochenende ist dort zu. Eine Order wartet dann, bis die Börse wieder öffnet.', hint: 'Wann hat die Börse Pause?' },
      { q: 'Es ist Samstag, und der Aktienkurs in der App bewegt sich nicht. Warum?', o: ['Die App ist kaputt', 'Die Firma arbeitet am Wochenende nicht', 'Die Börse hat zu, du siehst den letzten Kurs'], a: 2, why: 'Erst wenn die Börse wieder öffnet, gibt es neue Kurse.', hint: 'Was ist am Samstag zu?' },
      { q: 'Eine Aktie steht am Freitag bei 40 € und startet am Montag bei 36 €. Wie heißt so ein Sprung?', o: ['Trend', 'Gap', 'Dividende'], a: 1, why: 'Gap heißt Lücke: Der Kurs ist gesprungen, während die Börse zu war.', hint: 'Das englische Wort für Lücke.' },
      { type: 'match', q: 'Wann wird gehandelt?', pairs: [['Aktien in New York', 'Nur werktags'], ['Bitcoin', 'Auch nachts und sonntags'], ['Feiertag an der Börse', 'Gar nicht']], why: 'Aktienbörsen machen Pause, Bitcoin nicht.', hint: 'Wer macht nie Pause?' },
    ],
    reward: 'Du wunderst dich nicht mehr, wenn sich im Tab Märkte mal nichts bewegt.',
  },
  {
    id: 'liquiditaet', title: 'Schnell verkaufen können', icon: 'water', min: 4, xp: 60, coins: 30,
    cards: [
      { e: 'albums', t: 'Die seltene Sammelkarte', x: 'Eine beliebte Karte wirst du in fünf Minuten los. Für eine, die kaum jemand kennt, musst du lange suchen oder billiger verkaufen. Bei Aktien ist es genauso. Das nennt man Liquidität.', fact: 'Liquidität = wie leicht du etwas loswirst.' },
      { e: 'swap-horizontal', t: 'Zwei Preise zur selben Zeit', x: 'Verkäufer wollen gerade 10,20 €, Käufer bieten nur 10,00 €. Kaufst du sofort, zahlst du 10,20 €. Verkaufst du sofort, bekommst du 10,00 €. Die Lücke von 0,20 € heißt Spread.', fact: 'Spread = Lücke zwischen Kaufpreis und Verkaufspreis.' },
      { e: 'people', t: 'Viel los, kleine Lücke', x: 'Bei großen, bekannten Firmen handeln ständig viele Leute. Dann ist der Spread meist winzig. Bei kaum bekannten Aktien ist die Lücke oft groß, und du zahlst sie bei jedem Kauf mit.', fact: 'Viele Käufer und Verkäufer = kleiner Spread.' },
    ],
    quiz: [
      { q: 'Käufer bieten 10,00 €, Verkäufer wollen 10,20 €. Du kaufst sofort. Was zahlst du?', o: ['10,00 €', '10,10 €', '10,20 €'], a: 2, why: 'Wer sofort kaufen will, nimmt den Preis der Verkäufer.', hint: 'Wer verkauft dir die Aktie?' },
      { type: 'tf', q: 'Eine Aktie, die kaum jemand kennt, wirst du genauso leicht los wie eine sehr bekannte.', a: false, why: 'Gibt es nur wenige Käufer, musst du warten oder billiger verkaufen.', hint: 'Denk an die Sammelkarten.' },
      { q: 'Wo ist der Spread meist am kleinsten?', o: ['Bei einer großen Firma, die viele handeln', 'Bei einer Aktie, die kaum jemand kennt', 'Er ist überall gleich groß'], a: 0, why: 'Je mehr Käufer und Verkäufer, desto näher liegen die Preise beieinander.', hint: 'Wo ist am meisten los?' },
      { type: 'fill', q: 'Setze das richtige Wort ein.', text: 'Die Lücke zwischen Kaufpreis und Verkaufspreis heißt ___.', bank: ['Trend', 'Spread', 'Depot'], answer: ['Spread'], why: 'Je kleiner der Spread, desto weniger kostet dich schnelles Kaufen und Verkaufen.', hint: 'Im Beispiel waren es 0,20 €.' },
    ],
    reward: 'Du weißt jetzt, warum bekannte Aktien leichter zu handeln sind.',
  },
  {
    id: 'immobilie', title: 'Wohnung oder ETF?', icon: 'home', min: 4, xp: 60, coins: 30,
    cards: [
      { e: 'home', t: 'Ein Haus, ein Ort', x: 'Eine Wohnung ist ein einziger großer Korb. Zieht der Mieter aus oder ist das Dach kaputt, trifft es genau dich. Ein ETF verteilt dein Geld dagegen auf viele Firmen.', fact: 'Nur eine Wohnung zu haben ist das Gegenteil von Streuung.' },
      { e: 'receipt', t: 'Der Preis ist nicht alles', x: 'In der Anzeige stehen 200.000 €. Dazu kommen Steuern, Notar und oft ein Makler. Später kosten Reparaturen Geld, und manchmal fehlt die Miete.', fact: 'Zum Kaufpreis kommen noch viele Kosten dazu.' },
      { e: 'hourglass', t: 'Verkaufen dauert', x: 'Eine Aktie verkaufst du an einem Börsentag in Sekunden. Für eine Wohnung suchst du Käufer, machst Termine und gehst zum Notar. Das dauert oft Monate.', fact: 'Eine Wohnung wird man nicht schnell los.' },
      { e: 'key', t: 'Dafür kann man drin wohnen', x: 'Eine eigene Wohnung hat auch Vorteile: Du zahlst keine Miete oder bekommst selbst welche. Ob sich das lohnt, hängt von Ort, Preis und Kredit ab.', fact: 'Es kommt auf Ort, Preis und Kredit an.' },
    ],
    quiz: [
      { q: 'Was ist der größte Unterschied zwischen einer Wohnung und einem Welt-ETF?', o: ['Bei der Wohnung steckt alles in einem Haus', 'Die Wohnung kann nie an Wert verlieren', 'Den Welt-ETF kann man nicht verkaufen'], a: 0, why: 'Ein Haus an einem Ort: Geht dort etwas schief, trifft es dich voll.', hint: 'Wie viele Körbe sind es jeweils?' },
      { q: 'In der Anzeige steht: 200.000 €. Was zahlst du am Ende?', o: ['Genau 200.000 €', 'Mehr, wegen Steuern und Notar', 'Weniger, man handelt immer runter'], a: 1, why: 'Zum Kaufpreis kommen Steuern, Notar und oft ein Makler.', hint: 'Was steht nicht in der Anzeige?' },
      { type: 'tf', q: 'Eine Aktie bist du meist viel schneller los als eine Wohnung.', a: true, why: 'Eine Aktie verkaufst du an der Börse in Sekunden, eine Wohnung oft erst nach Monaten.', hint: 'Wofür brauchst du einen Notar?' },
      { type: 'fill', q: 'Setze das richtige Wort ein.', text: 'Alles in eine einzige Wohnung zu stecken ist das Gegenteil von ___.', bank: ['Inflation', 'Streuung', 'Rebalancing'], answer: ['Streuung'], why: 'Streuung heißt viele Körbe. Eine Wohnung ist nur ein einziger.', hint: 'Nicht alle Eier in einen Korb.' },
    ],
    reward: 'Du kannst jetzt erklären, was an einer Wohnung anders ist als an einem ETF.',
  },
  {
    id: 'rohstoff', title: 'Gold, Öl und Weizen', icon: 'cube', min: 4, xp: 60, coins: 30,
    cards: [
      { e: 'cube', t: 'Gold arbeitet nicht', x: 'Gold, Öl und Weizen sind Rohstoffe. Ein Goldbarren macht keinen Gewinn und zahlt keine Dividende. Er liegt einfach da. Gewinn machst du nur, wenn ihn später jemand teurer kauft.', fact: 'Rohstoffe machen keinen Gewinn und zahlen nichts aus.' },
      { e: 'rainy', t: 'Was den Preis bewegt', x: 'Gibt es wenig von etwas und viele wollen es haben, steigt der Preis. Regnet es zu wenig, wird Weizen knapp und teurer. Das kennst du schon: Angebot und Nachfrage.', fact: 'Wenig da und viele wollen es: Der Preis steigt.' },
      { e: 'document-text', t: 'Barren oder Papier?', x: 'Kaum jemand stellt sich ein Fass Öl ins Zimmer. Die meisten kaufen ein Papier, das dem Preis folgen soll. Dann gehört dir kein Öl, sondern nur ein Vertrag, und der kostet oft Gebühren.', fact: 'Ein Papier auf Öl ist kein Fass Öl.' },
    ],
    quiz: [
      { q: 'Warum zahlt ein Goldbarren keine Dividende?', o: ['Weil Gold immer gleich viel wert ist', 'Weil er keine Firma ist, die Gewinn macht', 'Weil Dividenden nur für Reiche sind'], a: 1, why: 'Eine Dividende kommt vom Gewinn einer Firma. Gold liegt einfach nur da.', hint: 'Woher kommt eine Dividende?' },
      { q: 'Es regnet viel zu wenig, und die Weizenernte fällt klein aus. Was macht der Preis wohl?', o: ['Er steigt', 'Er fällt', 'Das Wetter hat damit nichts zu tun'], a: 0, why: 'Weniger Weizen, aber gleich viele Käufer: Das treibt den Preis nach oben.', hint: 'Angebot und Nachfrage.' },
      { type: 'tf', q: 'Kaufst du ein Papier, das dem Ölpreis folgt, gehört dir ein Fass Öl.', a: false, why: 'Dir gehört nur ein Vertrag, der sich mit dem Ölpreis bewegen soll.', hint: 'Fass oder Papier?' },
      { type: 'match', q: 'Was bekommst du fürs Behalten?', pairs: [['Aktie', 'Manchmal Dividende'], ['Anleihe', 'Zinsen'], ['Gold', 'Nichts']], why: 'Mit Gold verdienst du nur, wenn es später jemand teurer kauft.', hint: 'Wer zahlt etwas aus?' },
    ],
    reward: 'Du weißt jetzt, warum Gold anders funktioniert als eine Aktie.',
  },
];
