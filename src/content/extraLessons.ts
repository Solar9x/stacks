import type { Lesson } from '../components/Lessons';

// Weitere Lektionen hinter dem bestehenden Pfad. Die ersten drei Lektionen bleiben unverändert.
export const EXTRA_LESSONS: Lesson[] = [
  {
    id: 'realzins', title: 'Zins und Kaufkraft', icon: 'calculator', min: 3, xp: 55, coins: 25,
    cards: [
      { e: 'pricetag', t: 'Mehr Euro, weniger Eis', x: 'Auf dem Konto können mehr Euro stehen, und trotzdem kannst du dir weniger kaufen. Das passiert, wenn die Preise schneller steigen als der Zins. Die Zahl auf dem Konto heißt Nominalwert, was du dafür kaufen kannst, ist die Kaufkraft.', fact: 'Mehr Euro heißen nicht automatisch mehr Kaufkraft.' },
      { e: 'calculator', t: 'Die Rechnung', x: 'Grob gilt: Zins minus Inflation. Ganz genau rechnet man mit einem Bruch: (1 + Zins) geteilt durch (1 + Inflation), minus 1. Bei 2 % Zins und 5 % Inflation sind das rund 2,9 % weniger Kaufkraft.', fact: 'Realzins = was nach den gestiegenen Preisen übrig bleibt.' },
      { e: 'alert-circle', t: 'Positiv ist nicht genug', x: 'Ein Zins über null kann die Kaufkraft trotzdem senken. Umgekehrt ist ein hoher Zins kein Grund, alles in ein Produkt zu stecken, dessen Kurs stark schwankt. Erst die Preise, dann die Frage, wie lange du das Geld nicht brauchst.', fact: 'Ein Plus auf dem Konto kann real ein Minus sein.' },
    ],
    quiz: [
      { q: 'Der Zins liegt bei 2 %, die Preise steigen um 5 %. Was passiert mit der Kaufkraft näherungsweise?', o: ['Sie sinkt', 'Sie steigt um 7 %', 'Sie bleibt gleich, weil der Zins positiv ist'], a: 0, why: 'Die Preise laufen dem Zins davon. Aus mehr Euro wird nicht automatisch mehr Kaufkraft.', hint: 'Welche der beiden Raten ist größer?' },
      { type: 'tf', q: 'Die genaue Kaufkraft-Rechnung ist einfach Zins minus Inflation, ohne Bruch.', a: false, why: 'Die Differenz ist eine Näherung. Genauer ist (1 + Zins) / (1 + Inflation) − 1.', hint: 'Steht im Text eine genauere Formel?' },
      { type: 'fill', q: 'Setze die Wörter ein.', text: 'Der ___ steht auf dem Konto. Die ___ sagt, was du dir dafür kaufen kannst.', bank: ['Nominalwert', 'Kaufkraft', 'Dividende'], answer: ['Nominalwert', 'Kaufkraft'], why: 'Euro auf dem Konto und kaufbare Menge sind zwei verschiedene Fragen.', hint: 'Zahl oder Einkauf?' },
    ],
    reward: 'Du trennst die Zahl auf dem Konto von dem, was sie noch kauft.',
  },
  {
    id: 'notgroschen', title: 'Der Notgroschen', icon: 'wallet', min: 3, xp: 55, coins: 25,
    cards: [
      { e: 'home', t: 'Erst das, was bald fällig ist', x: 'Miete, Essen und eine Reparatur haben ein nahes Datum. Geld dafür gehört nicht in einen Fonds, der um 20 % fallen kann. Ein Notgroschen ist die Rücklage, die du in Tagen erreichen kannst, nicht in einem guten Börsenjahr.', fact: 'Bald fälliges Geld bleibt erreichbar.' },
      { e: 'layers', t: 'Drei Töpfe', x: 'Alltagsgeld aufs Konto, der Notgroschen getrennt und langweilig, und nur der Rest darf schwanken. Wie viele Monatsausgaben in den Notgroschen gehören, ist nur eine Faustregel. Sie hängt von deiner Lage ab, die App legt das nicht für dich fest.', fact: 'Drei Fristen, drei Töpfe.' },
      { e: 'hand-left', t: 'Nicht der Börsenplan', x: 'Wer den Notgroschen in einen gerade gestiegenen Kurs schiebt, hat bei der nächsten Rechnung kein Polster. Der Lernpfad ist kein Auftrag, echtes Geld umzuschichten. Unter 18 brauchst du für ein echtes Depot die Eltern.', fact: 'Ein Notgroschen ist kein ungenutztes Investment.' },
    ],
    quiz: [
      { q: 'Welches Geld kommt zuletzt an die Börse?', o: ['Geld, das du diesen Monat für die Miete brauchst', 'Geld für ein Ziel in vielen Jahren', 'Ein Betrag, den du laut eigenem Plan lange nicht anfasst'], a: 0, why: 'Die Miete hat ein Datum. Ein Kursrückgang lässt sich bis dahin oft nicht aussitzen.', hint: 'Was ist als Nächstes fällig?' },
      { type: 'tf', q: 'Es gibt eine Monatszahl für den Notgroschen, die für jeden Menschen gilt.', a: false, why: 'Die Größe hängt an Fixkosten und Sicherheit des Einkommens. Eine Faustregel ist kein Gesetz.', hint: 'Kennt die App deine Miete?' },
      { type: 'match', q: 'Ordne den Topf seiner Frist zu.', pairs: [['Alltag', 'In den nächsten Tagen fällig'], ['Notgroschen', 'Erreichbar, nicht im schwankenden Kurs'], ['Langfristiges Geld', 'Jahre Zeit']], why: 'Die Frist entscheidet über den Topf, nicht der Name einer Firma.', hint: 'Tage, Puffer oder Jahre?' },
    ],
    reward: 'Du lässt kurzfristiges Geld aus dem schwankenden Topf draußen.',
  },
  {
    id: 'anleihe', title: 'Was ist eine Anleihe?', icon: 'document-text', min: 4, xp: 60, coins: 30,
    cards: [
      { e: 'cash', t: 'Du leihst, du besitzt nicht', x: 'Eine Aktie ist ein Stück einer Firma, eine Anleihe ist ein Kredit an einen Staat oder eine Firma, den Emittenten. Dafür bekommst du feste Zahlungen, den Kupon, und am Ende meist den Nennwert zurück. Das klappt aber nur, wenn der Emittent auch zahlt.', fact: 'Anleihe = Kredit, Aktie = Anteil.' },
      { e: 'warning', t: 'Auch Staaten und Firmen können ausfallen', x: 'Zahlt der Emittent nicht, ist der Kredit weniger wert oder verloren. Eine höhere versprochene Zahlung ist oft der Preis für ein höheres Ausfallrisiko. Der Name „sicher“ auf einer Werbung ersetzt keine Prüfung, wer zahlen soll.', fact: 'Der Kupon ist ein Versprechen, keine Garantie.' },
      { e: 'swap-horizontal', t: 'Der Kurs schwankt trotzdem', x: 'Bis zum Laufzeitende wird die Anleihe gehandelt. Ihr Kurs kann steigen oder fallen, auch wenn der Kupon gleich bleibt. Verkaufst du vorher, zählt der Marktpreis, nicht nur der Nennwert am Ende.', fact: 'Vor dem Ende zählt der Kurs, nicht nur der Nennwert.' },
    ],
    quiz: [
      { q: 'Was bist du mit einer Anleihe der Firma, nicht mit ihrer Aktie?', o: ['Gläubiger: Die Firma schuldet dir Zahlungen', 'Miteigentümer mit Stimmrecht', 'Kunde mit einem Rabatt'], a: 0, why: 'Die Anleihe ist ein Kredit. Die Aktie ist ein Anteil an der Firma.', hint: 'Leihst du Geld oder kaufst du ein Stück Firma?' },
      { type: 'tf', q: 'Ein fest vereinbarter Kupon bedeutet, dass der Emittent mit Sicherheit zahlt.', a: false, why: 'Die Zahlung steht im Vertrag. Ob sie ankommt, hängt daran, ob der Emittent zahlen kann und will.', hint: 'Was passiert, wenn der Emittent kein Geld hat?' },
      { type: 'match', q: 'Ordne den Begriff zu.', pairs: [['Aktie', 'Anteil an der Firma'], ['Anleihe', 'Kredit an den Emittenten'], ['Kupon', 'Vereinbarte Zahlung'], ['Nennwert', 'Betrag, der am Ende vorgesehen ist']], why: 'Anteil, Kredit, Zahlung und Rückzahlung sind vier verschiedene Dinge.', hint: 'Wem gehört was, und was ist nur versprochen?' },
    ],
    reward: 'Du verwechselst einen Kredit nicht mehr mit einem Firmenanteil.',
  },
  {
    id: 'zinsrisiko', title: 'Wenn die Zinsen steigen', icon: 'trending-down', min: 4, xp: 60, coins: 30,
    cards: [
      { e: 'git-compare', t: 'Alt gegen neu', x: 'Deine alte Anleihe zahlt 1 % Zinsen, neue Anleihen derselben Art zahlen plötzlich 3 %. Dann will kaum jemand deine alte haben, und ihr Kurs fällt. Der Kupon deiner Anleihe bleibt dabei gleich.', fact: 'Steigende Marktzinsen drücken oft die Kurse alter Anleihen.' },
      { e: 'hourglass', t: 'Lange Laufzeit, stärkerer Ausschlag', x: 'Eine Anleihe, die noch viele Jahre den niedrigen Kupon zahlt, reagiert stärker auf eine Zinsänderung als eine, die bald endet. Das ist eine Richtung, keine feste Prozentzahl für ein bestimmtes Papier. Die genaue Empfindlichkeit steht in den Konditionen, nicht in dieser Lektion.', fact: 'Mehr Restlaufzeit heißt meist mehr Kursbewegung.' },
      { e: 'shield-checkmark', t: 'Halten ist nicht dasselbe wie verkaufen', x: 'Fällt der Kurs und du verkaufst, ist der niedrigere Preis dein Ergebnis. Hältst du bis zum Ende und der Emittent zahlt Nennwert und Kupons, bekommst du die vereinbarten Beträge, unabhängig vom Zwischenkurs. Ausfall und ein Verkauf davor bleiben die beiden anderen Ausgänge.', fact: 'Der Zwischenkurs trifft dich, wenn du vor dem Ende verkaufst.' },
    ],
    quiz: [
      { q: 'Die Marktzinsen steigen, deine alte Anleihe zahlt weiter denselben niedrigen Kupon. Was macht der Kurs meist?', o: ['Er fällt', 'Er steigt automatisch auf den Nennwert', 'Er bleibt exakt gleich, weil der Kupon fest ist'], a: 0, why: 'Neue Anleihen zahlen mehr. Die alte wird billiger, damit ihre Rendite zum Markt passt.', hint: 'Wer will die niedrigere Zahlung, wenn es eine höhere gibt?' },
      { type: 'tf', q: 'Jede Anleihe verliert bei steigenden Zinsen denselben Prozentsatz, egal wie lang sie noch läuft.', a: false, why: 'Eine lange Restlaufzeit reagiert in der Regel stärker als eine kurze. Eine feste Zahl für alle Papiere gibt es nicht.', hint: 'Spielt die Restlaufzeit eine Rolle?' },
      { type: 'fill', q: 'Setze die Wörter ein.', text: 'Der ___ der alten Anleihe bleibt vertraglich gleich. Der ___ kann trotzdem fallen.', bank: ['Kupon', 'Kurs', 'Notgroschen'], answer: ['Kupon', 'Kurs'], why: 'Der Vertrag ändert die Zahlung nicht. Der Markt ändert den Preis.', hint: 'Was steht fest, was wird gehandelt?' },
    ],
    reward: 'Du weißt, warum ein fester Kupon den Kurs nicht einfriert.',
  },
  {
    id: 'thesaurierend', title: 'Ausschütten oder behalten', icon: 'layers', min: 3, xp: 55, coins: 25,
    cards: [
      { e: 'gift', t: 'Zwei Arten, derselbe Topf', x: 'Ein ausschüttender Fonds zahlt seine Erträge auf dein Konto. Ein thesaurierender Fonds behält sie und legt sie im Fonds wieder an. Die Firmen im Fonds können dieselben sein, nur das Geld fließt anders.', fact: 'Ausschütten und Thesaurieren sind zwei Wege für denselben Ertrag.' },
      { e: 'calculator', t: 'Der Anteilswert', x: 'Ein Beispiel ohne Kosten und Steuern: Ein Fondsanteil ist 100 wert, und es kommt eine Dividende von 2 rein. Beim Ausschütten bekommst du 2 aufs Konto, und der Anteil steht bei 100. Beim Thesaurieren bleibt das Geld im Fonds, und der Anteil steht bei 102.', fact: 'Thesaurieren erhöht den Anteil, Ausschütten zahlt aus.' },
      { e: 'document-text', t: 'Steuer ist ein eigenes Thema', x: 'Auch ohne Auszahlung kann in Deutschland Steuer anfallen, je nach Fonds und deiner Lage. Diese App ist ein Lernspiel und rechnet keine Steuer. Welche Art von Fonds du vor dir hast, steht im Factsheet.', fact: 'Keine Auszahlung heißt nicht automatisch keine Steuer.' },
    ],
    quiz: [
      { q: 'Im Beispiel kommt eine Dividende von 2 auf einen Anteil von 100. Was passt zum thesaurierenden Fonds, ohne Kosten und Steuer?', o: ['Der Anteil steht bei 102, es fließt kein Geld aufs Konto', 'Du bekommst 2 aufs Konto und der Anteil bleibt 102', 'Der Anteil fällt auf 98'], a: 0, why: 'Das Geld bleibt im Fonds. Der Anteilswert steigt, das Konto bekommt in diesem Beispiel nichts.', hint: 'Wohin geht die 2, wenn nichts ausgeschüttet wird?' },
      { type: 'tf', q: 'Ein thesaurierender Fonds ist in Deutschland automatisch steuerfrei, weil nichts ausgezahlt wird.', a: false, why: 'Die Auszahlung und die Steuer sind zwei Fragen. Die App ersetzt keine Steuerauskunft.', hint: 'Rechnet diese App deine Steuer?' },
      { type: 'match', q: 'Was passt zusammen?', pairs: [['Ausschüttend', 'Ertrag fließt aufs Konto'], ['Thesaurierend', 'Ertrag bleibt im Fonds'], ['Factsheet', 'Zeigt die Anteilsklasse']], why: 'Wohin der Ertrag geht und welches Papier du hast, sind zwei Prüfpunkte.', hint: 'Konto, Fonds oder Blatt?' },
    ],
    reward: 'Du erkennst, wohin der Ertrag geht, bevor du die Anteilsklasse kaufst.',
  },
  {
    id: 'aktivfond', title: 'Aktiv oder dem Index folgen', icon: 'people', min: 4, xp: 60, coins: 30,
    cards: [
      { e: 'search', t: 'Jemand wählt aus', x: 'Bei einem aktiven Fonds sucht ein Team die Aktien aus und will damit besser sein als ein Vergleichsindex. Ein ETF folgt dagegen einfach der Regel seines Index. Beide können fallen, aber der aktive Fonds kostet meist mehr.', fact: 'Aktiv heißt Auswahl. Passiv heißt der Indexregel folgen.' },
      { e: 'receipt', t: 'Die Kosten zuerst verdienen', x: 'Ein aktiver Fonds kostet meist mehr als ein Indexfonds. Diesen Abstand muss das Team jedes Jahr erst aufholen, bevor du vorne liegst. Eine höhere Gebühr ist also eine Hürde und kein Beweis für eine bessere Auswahl.', fact: 'Mehr Gebühr ist eine Hürde, kein Qualitätsstempel.' },
      { e: 'podium', t: 'Vergangene Sieger', x: 'Ein Fonds, der fünf Jahre vorn lag, kann die nächsten fünf zurückliegen. Fair ist nur der Vergleich mit seinem eigenen Index, im selben Zeitraum und nach Kosten.', fact: 'Ein guter Zeitraum ist kein Anspruch auf den nächsten.' },
    ],
    quiz: [
      { q: 'Was muss ein teurerer aktiver Fonds schaffen, damit du nach Kosten vor einem billigeren Indexfonds liegst?', o: ['Die Auswahl muss den Kostenabstand erst verdienen', 'Nichts, die höhere Gebühr bringt das bessere Ergebnis von allein', 'Er muss denselben Index exakt kopieren'], a: 0, why: 'Die Gebühr geht jedes Jahr ab. Erst danach zählt, ob die Auswahl mehr eingebracht hat.', hint: 'Wer zahlt die höhere Gebühr?' },
      { type: 'tf', q: 'Fünf gute Jahre eines Fonds belegen, dass er auch die nächsten fünf Jahre vor seinem Index liegt.', a: false, why: 'Die Vergangenheit des Fonds ist kein Vertrag für die nächste Periode.', hint: 'Ist ein Ranglistenplatz ein Versprechen?' },
      { type: 'fill', q: 'Setze die Wörter ein.', text: 'Ein aktiver Fonds versucht, einen ___ zu schlagen. Die höhere ___ ist dabei eine Hürde.', bank: ['Vergleichsindex', 'Gebühr', 'Garantie'], answer: ['Vergleichsindex', 'Gebühr'], why: 'Das Ziel ist der Vergleich. Die Kosten müssen zuerst verdient werden.', hint: 'Wogegen wird gemessen, und was geht jedes Jahr ab?' },
    ],
    reward: 'Du fragst nach Index, Zeitraum und Kosten, bevor ein Rang etwas bedeutet.',
  },
  {
    id: 'aktienarten', title: 'Gattung und Split', icon: 'git-compare', min: 3, xp: 55, coins: 25,
    cards: [
      { e: 'people', t: 'Nicht jede Aktie stimmt mit', x: 'Dieselbe Firma kann Stammaktien und Vorzugsaktien haben. Vorzugsaktien haben oft ein Vorrecht auf die Dividende und oft kein Stimmrecht. „Oft“ reicht nicht zum Kauf: Die Satzung und die ISIN sagen, welche Rechte dieses Stück hat.', fact: 'Der Name Vorzug ersetzt nicht die Satzung.' },
      { e: 'cut', t: 'Ein Split teilt, er vermehrt nicht', x: 'Ein Beispiel: Du hast 1 Aktie zu 100 €, nach einem Split 2 zu 1 hast du 2 Aktien zu je 50 €. Dein Anteil an der Firma bleibt gleich, nur der Preis pro Stück ist kleiner. Mehr wert ist dadurch nichts geworden.', fact: 'Mehr Stücke, kleinerer Preis, gleicher Anteil.' },
      { e: 'git-merge', t: 'Der umgekehrte Weg', x: 'Bei einer Zusammenlegung werden mehrere Aktien zu weniger Stücken, der Preis je Stück steigt entsprechend. Auch hier ändert sich der Anteil an der Firma nicht von allein. Wer nur auf den höheren Stückpreis schaut, sieht eine Teuerung, die keine ist.', fact: 'Ein höherer Stückpreis nach einer Zusammenlegung ist kein Gewinn.' },
    ],
    quiz: [
      { q: 'Aus 1 Aktie zu 100 € werden bei einem 2-zu-1-Split 2 Aktien. Was ist dein Anteil an der Firma danach wert, bevor der Markt sich sonst bewegt?', o: ['Weiter 100 €', '200 €, weil du jetzt zwei Aktien hast', '50 €, weil der Stückpreis fällt'], a: 0, why: 'Zwei mal 50 € sind 100 €. Der Split verteilt denselben Anteil auf mehr Stücke.', hint: 'Rechne Stückzahl mal neuen Preis.' },
      { type: 'tf', q: 'Jede Vorzugsaktie hat gesetzlich dasselbe Stimmrecht wie die Stammaktie derselben Firma.', a: false, why: 'Häufig fehlt das Stimmrecht. Verbindlich ist die Satzung dieser Firma, nicht eine allgemeine Annahme.', hint: 'Wo stehen die Rechte dieses Stücks?' },
      { type: 'match', q: 'Ordne den Vorgang zu.', pairs: [['Split', 'Mehr Stücke, kleinerer Preis'], ['Zusammenlegung', 'Weniger Stücke, höherer Preis'], ['Vorzugsaktie', 'Andere Rechte als die Stammaktie']], why: 'Preis je Stück und Rechte sind zwei verschiedene Fragen.', hint: 'Teilen, bündeln oder andere Rechte?' },
    ],
    reward: 'Du lässt dich von einem niedrigeren Stückpreis nicht für reicher halten.',
  },
  {
    id: 'rueckkauf', title: 'Dividende oder Rückkauf', icon: 'refresh', min: 4, xp: 60, coins: 30,
    cards: [
      { e: 'gift', t: 'Geld aufs Konto', x: 'Eine Dividende ist eine Zahlung der Firma an ihre Aktionäre. Danach fällt der Kurs oft ungefähr um diesen Betrag. Die Firma kann die Dividende auch kürzen oder streichen.', fact: 'Dividende ist eine Zahlung, kein Gehalt.' },
      { e: 'repeat', t: 'Die Firma kauft sich selbst', x: 'Beim Aktienrückkauf kauft die Firma eigene Aktien zurück und zieht sie oft ein. Dann gibt es weniger Aktien, und jede übrige ist ein etwas größeres Stück der Firma. Auf dein Konto fließt dabei aber kein Geld.', fact: 'Rückkauf verkleinert die Stückzahl, er zahlt dir nichts aus.' },
      { e: 'pricetag', t: 'Der Preis des Rückkaufs zählt', x: 'Kauft die Firma ihre Aktien sehr teuer zurück, gibt sie viel Geld für wenig aus. Das kann für die übrigen Aktionäre schlechter sein als ein günstiger Rückkauf. Ein Rückkauf ist also nur so gut wie sein Preis.', fact: 'Ein Rückkauf ist nur so gut wie sein Preis.' },
    ],
    quiz: [
      { q: 'Die Firma zieht zurückgekaufte Aktien ein. Was ändert sich für dich, wenn du nicht verkauft hast?', o: ['Dein Anteil an der Firma wird größer, Geld fließt keines aufs Konto', 'Du bekommst dieselbe Zahlung wie bei einer Dividende', 'Deine Aktien werden gelöscht'], a: 0, why: 'Weniger Aktien tragen dieselbe Firma. Dein Konto sieht die Dividende, nicht den Rückkauf.', hint: 'Kommt Geld an, oder ändert sich die Stückzahl?' },
      { type: 'tf', q: 'Ein Aktienrückkauf ist für die übrigen Aktionäre immer vorteilhaft.', a: false, why: 'Kauft die Firma zu teuer, zahlt sie viel für wenig Anteil. Der Preis gehört zur Nachricht.', hint: 'Ist der Kaufpreis egal?' },
      { type: 'match', q: 'Was unterscheidet die beiden Wege?', pairs: [['Dividende', 'Zahlung auf dein Konto'], ['Rückkauf', 'Firma kauft eigene Aktien'], ['Einziehen', 'Weniger Aktien bleiben übrig']], why: 'Zahlung, Kauf und kleinere Stückzahl sind drei Schritte, nicht ein Wort.', hint: 'Konto, Kauf oder weniger Stücke?' },
    ],
    reward: 'Du unterscheidest Geld auf dem Konto von einem größeren Anteil.',
  },
  {
    id: 'wechselkurs', title: 'Wechselkurse lesen', icon: 'swap-horizontal', min: 3, xp: 55, coins: 25,
    cards: [
      { e: 'globe', t: 'Welche Währung vorn steht', x: 'Beim Paar EURUSD ist der Euro die Basis und der Dollar die Preiswährung. Ein Kurs von 1,10 heißt: 1 Euro ist 1,10 US-Dollar wert. Steigt der Kurs, bekommst du mehr Dollar für einen Euro.', fact: 'EURUSD 1,10 heißt: 1 Euro entspricht 1,10 Dollar.' },
      { e: 'swap-vertical', t: 'Steigen und fallen', x: 'Fällt EURUSD von 1,10 auf 1,00, bekommst du für 1 Euro nur noch 1 Dollar. Der Euro ist also schwächer geworden, der Dollar stärker. Achte deshalb immer darauf, welche Währung vorne steht.', fact: 'Ohne die Reihenfolge im Paar ist die Richtung unklar.' },
      { e: 'cash', t: 'Ein Beispiel, zwei Richtungen', x: 'Du tauschst 100 € bei einem Kurs von 1,10 in 110 $. Später steht der Kurs bei 1,00, und du tauschst zurück: Aus 110 $ werden 110 €. In Dollar hat sich nichts getan, in Euro hast du 10 € mehr, noch ohne Gebühren.', fact: 'Derselbe Fremdwährungsbetrag kann in Euro mehr oder weniger sein.' },
    ],
    quiz: [
      { q: 'EURUSD steht bei 1,10. Was bedeutet das in dieser Schreibweise?', o: ['1 Euro entspricht 1,10 US-Dollar', '1 Dollar entspricht 1,10 Euro', 'Der Kurs ist eine Gebühr von 1,10 €'], a: 0, why: 'Die erste Währung ist die Basis. Der Kurs sagt, wie viele Einheiten der zweiten Währung sie kostet.', hint: 'Welche Währung steht im Namen vorn?' },
      { type: 'tf', q: '„Der Euro ist gestiegen“ ist eindeutig, auch wenn niemand das Währungspaar nennt.', a: false, why: 'Gestiegen gegen welche Währung, und in welcher Schreibweise? Ohne Paar fehlt die Richtung.', hint: 'Gegen den Dollar oder gegen den Yen?' },
      { type: 'fill', q: 'Setze die Wörter ein.', text: 'Im Paar EURUSD ist der Euro die ___ und der Dollar die ___.', bank: ['Basis', 'Preiswährung', 'Dividende'], answer: ['Basis', 'Preiswährung'], why: 'Die erste Währung wird bepreist, die zweite ist der Preis.', hint: 'Was steht vorn, was ist der Preis?' },
    ],
    reward: 'Du liest zuerst die Reihenfolge der Währungen, dann die Zahl.',
  },
  {
    id: 'waehrungsrisiko', title: 'Währungsrisiko', icon: 'earth', min: 4, xp: 60, coins: 30,
    cards: [
      { e: 'trending-up', t: 'Zwei Bewegungen zugleich', x: 'Kaufst du eine Aktie in Dollar, hängt dein Ergebnis in Euro von zwei Dingen ab: vom Preis in Dollar und vom Wechselkurs. Der Preis kann steigen, und du hast in Euro trotzdem weniger, wenn der Dollar stärker fällt.', fact: 'Preis in Fremdwährung und Wechselkurs rechnen beide mit.' },
      { e: 'calculator', t: 'Ein sauberes Beispiel', x: 'Eine Aktie bleibt bei 100 Dollar, aber für 100 Dollar bekommst du jetzt 10 % weniger Euro. Dein Wert in Euro sinkt dann um etwa 10 %, obwohl sich an der Firma nichts geändert hat. Umgekehrt kann ein schwacher Euro dein Dollar-Investment in Euro mehr wert machen.', fact: 'Ein stiller Dollar-Kurs kann in Euro ein Minus sein.' },
      { e: 'shield-checkmark', t: 'Absichern ist eine eigene Entscheidung', x: 'Man kann Währungsschwankungen mit Zusatzverträgen abfedern, das kostet aber Geld. Ein Welt-ETF, den du in Euro kaufst, steckt trotzdem in Firmen aus vielen Währungen. Welche das sind, zeigt die Zusammensetzung des Fonds, nicht der Handelsplatz.', fact: 'Ein Euro-Handelsplatz löscht die Fremdwährungen im Fonds nicht.' },
    ],
    quiz: [
      { q: 'Die Aktie bleibt bei 100 Dollar, der Dollar kauft 10 % weniger Euro. Was gilt für deinen Euro-Wert ungefähr?', o: ['Er sinkt um etwa 10 %', 'Er bleibt gleich, weil die Aktie nicht gefallen ist', 'Er steigt um 10 %, weil Dollar und Euro sich ausgleichen'], a: 0, why: 'Der Dollar-Preis ist still. Die Umrechnung in Euro ist schlechter geworden.', hint: 'Was kaufen die 100 Dollar noch in Euro?' },
      { type: 'tf', q: 'Ein Fonds, den du in Euro an der Börse kaufst, enthält deshalb nur Euro-Werte.', a: false, why: 'Die Handelswährung ist der Preis des Anteils. Die Werte im Fonds können in anderen Währungen notieren.', hint: 'Ist der Handelsplatz dasselbe wie der Inhalt?' },
      { type: 'match', q: 'Welche Bewegung wirkt worauf?', pairs: [['Dollar-Kurs der Aktie', 'Preis in der Fremdwährung'], ['Wechselkurs', 'Umrechnung in Euro'], ['Handelswährung', 'Währung, in der der Anteil gehandelt wird']], why: 'Drei Ebenen: der Wert, die Umrechnung und der Preis des Fondsanteils.', hint: 'Firma, Umrechnung oder Börsenzeile?' },
    ],
    reward: 'Du rechnest den Fremdwährungspreis und den Wechselkurs getrennt.',
  },
  {
    id: 'fomo', title: 'Die Angst, zu spät zu sein', icon: 'flash', min: 3, xp: 55, coins: 25,
    cards: [
      { e: 'megaphone', t: 'Alle reden davon', x: 'FOMO ist die Angst, einen Anstieg zu verpassen. Freunde posten Gewinne, und der Kauf fühlt sich plötzlich dringend an. Aber der bisherige Anstieg steckt schon im Preis, den du heute zahlst.', fact: 'Ein schon geschehener Anstieg ist kein Beweis für den nächsten.' },
      { e: 'hourglass', t: 'Wer früh verkauft, postet selten', x: 'Gewinne sind lauter als Verluste. Du siehst die Leute, die verkauft haben, während es hochging, und nicht alle, die danach gekauft haben. Eine Auswahl an Erzählungen ist keine Rendite-Statistik.', fact: 'Laute Gewinne sind eine Auswahl, keine Statistik.' },
      { e: 'calendar', t: 'Ein Satz vor dem Kauf', x: 'Schreib dir vor jedem Kauf einen Satz auf: warum, wie lange, und wann du verkaufen würdest. „Weil es gerade alle kaufen“ erfüllt keinen der drei Teile. Das gilt beim Spielgeld genauso wie bei echtem Geld.', fact: 'Ohne Grund, Frist und Ausstieg ist es ein Impuls.' },
    ],
    quiz: [
      { q: 'Ein Kurs hat sich verdoppelt und alle reden davon. Was folgt daraus für den nächsten Kauf?', o: ['Nichts automatisch: Der Anstieg kann schon im Preis stecken', 'Der Kurs muss weiter steigen', 'Du bist zu spät, also ist der Kauf besonders sicher'], a: 0, why: 'Du zahlst den Preis von heute. Die Verdopplung davor gehört dem, der vorher gekauft hat.', hint: 'Wem gehört der Anstieg, der schon passiert ist?' },
      { type: 'tf', q: 'Wenn viele Leute Gewinne zeigen, ist das eine vollständige Statistik.', a: false, why: 'Verluste werden seltener gezeigt. Eine laute Auswahl ist keine ganze Reihe.', hint: 'Wer postet ein Minus?' },
      { type: 'fill', q: 'Setze die Wörter ein.', text: 'Vor dem Kauf brauchst du einen ___, eine ___ und einen Grund für den Verkauf.', bank: ['Grund', 'Frist', 'Tipp'], answer: ['Grund', 'Frist'], why: 'Grund und Frist machen aus einem Impuls eine Regel. Ein Tipp ersetzt sie nicht.', hint: 'Warum und wie lange?' },
    ],
    reward: 'Du kaufst nicht, nur weil andere schon Gewinn zeigen.',
  },
  {
    id: 'verzerrung', title: 'Denkfehler beim Geld', icon: 'eye', min: 4, xp: 60, coins: 30,
    cards: [
      { e: 'search', t: 'Nur die passende Quelle', x: 'Der Bestätigungsfehler sucht Artikel, die die eigene Meinung stützen, und übergeht den Rest. Die Aktie wird dadurch nicht besser. Eine Quelle, die widerspricht, gehört in dieselbe Liste wie das Lob.', fact: 'Zustimmung ist kein Beleg.' },
      { e: 'pricetag', t: 'Der erste Preis klebt', x: 'Der Anker ist die erste Zahl, die du siehst. Stand eine Aktie früher bei 200 € und heute bei 80 €, wirken 80 € billig. Aber der alte Kurs ist nur eine Erinnerung und sagt nichts darüber, was die Firma heute wert ist.', fact: 'Ein früherer Kurs ist kein fairer Preis.' },
      { e: 'refresh', t: 'Neu anfangen ist erlaubt', x: '„Ich habe schon so viel verloren, jetzt muss ich bleiben“ hält an einem Beschluss fest, nur weil er alt ist. Die Frage von heute ist, ob du dieses Geld zu diesem Preis noch anlegen würdest. Der bereits entstandene Verlust kommt durch Abwarten nicht zurück.', fact: 'Ein alter Verlust ist kein Grund, die Frage von heute zu überspringen.' },
    ],
    quiz: [
      { q: 'Eine Aktie stand bei 200 € und kostet jetzt 80 €. Was sagt der alte Kurs allein über den Preis von heute?', o: ['Nichts über den Wert des Geschäfts heute', 'Dass 80 € billig sind', 'Dass sie wieder 200 € erreichen muss'], a: 0, why: '200 € ist ein Anker. Gewinn, Schulden und Aussichten von heute stehen woanders.', hint: 'Ist die Erinnerung eine Bewertung?' },
      { type: 'tf', q: 'Nur Artikel zu lesen, die die eigene Meinung loben, macht die Entscheidung solider.', a: false, why: 'Das ist der Bestätigungsfehler. Widerspruch wegzulassen streicht Informationen, es prüft sie nicht.', hint: 'Was fehlt auf der Liste?' },
      { type: 'match', q: 'Benenne den Denkfehler.', pairs: [['Bestätigungsfehler', 'Nur passende Quellen zählen'], ['Anker', 'Die erste Zahl bestimmt das Gefühl'], ['Alter Beschluss', 'Bleiben, nur weil schon verloren wurde']], why: 'Drei Muster, drei verschiedene Fragen, die du trotzdem neu stellen kannst.', hint: 'Quelle, erste Zahl oder alter Verlust?' },
    ],
    reward: 'Du erkennst, wenn eine Zahl nur deshalb überzeugt, weil sie zuerst da war.',
  },
  {
    id: 'betrug', title: 'Angebote, die zu glatt sind', icon: 'warning', min: 4, xp: 60, coins: 30,
    cards: [
      { e: 'ban', t: 'Garantierter Gewinn', x: 'Eine Zusage von festem, hohem Gewinn ohne Verlustchance passt nicht zu Aktien, Fonds oder Krypto. Wer das verspricht und gleichzeitig zur Eile drängt, will die Prüfung abkürzen. Seriöse Risiken stehen im Dokument, nicht nur im Chat.', fact: 'Garantiert und hoch und eilig ist ein Warnmuster.' },
      { e: 'person', t: 'Falsche Absender', x: 'Ein bekannter Name auf einer Website beweist nicht, dass die Firma dahintersteckt. Die Adresse, die Lizenz und das Zahlungsziel müssen zur echten Firma gehören. Ein Zeichen Unterschied in der Domain oder in einer Wallet-Adresse führt woanders hin.', fact: 'Der bekannte Name ist kein Ausweis.' },
      { e: 'lock-closed', t: 'Druck und Vorauskasse', x: 'Sätze wie „Nur heute“, „Schick erst Krypto, dann schalten wir dein Konto frei“ oder „Sag niemandem Bescheid“ sind typische Betrugsmuster. Geld, das an eine fremde Wallet geht, holt meist niemand zurück. Diese App nimmt nie echtes Geld an.', fact: 'Vorauskasse an eine fremde Wallet ist meist weg.' },
    ],
    quiz: [
      { q: 'Jemand verspricht 5 % Gewinn pro Woche, garantiert, und will heute Krypto von dir. Was ist der vorsichtige Schluss?', o: ['Das Muster passt zu Betrug, nicht zu einem normalen Investment', 'Eine Garantie macht das Angebot sicher', 'Prominente Namen auf der Seite beweisen die Firma'], a: 0, why: 'Hoher fester Gewinn, Eile und eine Zahlung an eine fremde Adresse sind Warnzeichen. Eine Garantie ersetzt sie nicht.', hint: 'Was wird versprochen, und wohin soll das Geld?' },
      { type: 'tf', q: 'Eine bestätigte Krypto-Zahlung an die falsche Adresse holt der Support der Blockchain später zurück.', a: false, why: 'Eine bestätigte Transaktion hat keinen Kundendienst, der sie storniert.', hint: 'Wer würde die Münzen zurückbuchen?' },
      { type: 'match', q: 'Welches Muster warnt worüber?', pairs: [['Garantierter Hochgewinn', 'Risiko wird wegerzählt'], ['Falsche Domain', 'Der Name ist nur ähnlich'], ['Vorauskasse in Krypto', 'Das Geld ist danach weg']], why: 'Versprechen, Identität und Zahlungsweg prüfst du getrennt.', hint: 'Zusage, Name oder Adresse?' },
    ],
    reward: 'Du behandelst Eile und eine Garantie als Grund zum Stoppen, nicht zum Klicken.',
  },
  {
    id: 'einlage', title: 'Was die Sicherung nicht zahlt', icon: 'shield-checkmark', min: 4, xp: 60, coins: 30,
    cards: [
      { e: 'business', t: 'Einlagen sind Guthaben', x: 'Die gesetzliche Einlagensicherung in der EU schützt berechtigte Einlagen in der Regel bis 100.000 € pro Person und Bank. Das betrifft zum Beispiel Guthaben auf Giro- und Sparkonten, die unter die Regeln fallen. Ein höherer Betrag bei derselben Bank ist über dieser Grenze nicht durch diese gesetzliche Sicherung gedeckt.', fact: 'Gesetzlich in der Regel bis 100.000 € pro Person und Bank.' },
      { e: 'trending-down', t: 'Kurse sind keine Einlagen', x: 'Aktien, ETF-Anteile und Krypto sind keine Bankeinlage. Fällt der Kurs um 30 %, ersetzt die Einlagensicherung diese 30 % nicht. Sie ist ein Schutz für den Ausfall der Bank bei Einlagen, kein Schutz vor dem Markt.', fact: 'Kursverlust zahlt die Einlagensicherung nicht.' },
      { e: 'file-tray', t: 'Depot und Bank', x: 'Deine Wertpapiere im Depot gehören in Deutschland grundsätzlich dir, nicht der Bank. Geht die Bank pleite, sind sie also nicht einfach weg, aber die Abwicklung kann dauern. Vor fallenden Kursen schützt dich das trotzdem nicht.', fact: 'Dein Papier zu besitzen heißt nicht, dass der Kurs hält.' },
    ],
    quiz: [
      { q: 'Du hast 40.000 € auf dem Konto und einen ETF, der um 10.000 € im Minus liegt. Was kann die gesetzliche Einlagensicherung höchstens betreffen?', o: ['Das Kontoguthaben, nicht den Kursverlust des ETF', 'Beides, Konto und ETF-Minus', 'Nur den ETF, weil er größer schwankt'], a: 0, why: 'Die Sicherung gilt für berechtigte Einlagen. Der gefallene Fonds ist kein Guthaben, das sie auffüllt.', hint: 'Was ist eine Einlage, was ist ein Kurs?' },
      { type: 'tf', q: 'Liegen 150.000 € als Einlage bei einer Bank, sind gesetzlich in der Regel die gesamten 150.000 € bis zur EU-Grenze abgesichert.', a: false, why: 'Die gesetzliche Grenze liegt in der Regel bei 100.000 € pro Person und Bank. Der Betrag darüber ist nicht durch diese Sicherung gedeckt.', hint: 'Wo liegt die Grenze?' },
      { type: 'match', q: 'Was schützt was?', pairs: [['Einlagensicherung', 'Berechtigte Einlagen bis zur Grenze'], ['Depot', 'Die Papiere gehören grundsätzlich dir'], ['Markt', 'Der Kurs kann trotzdem fallen']], why: 'Bankausfall, Eigentum am Papier und Kurs sind drei Risiken.', hint: 'Guthaben, Eigentum oder Preis?' },
    ],
    reward: 'Du erwartest von der Einlagensicherung keinen Ersatz für einen gefallenen Kurs.',
  },
  {
    id: 'renditerechnen', title: 'Rendite ausrechnen', icon: 'calculator', min: 3, xp: 55, coins: 25,
    cards: [
      { e: 'division', t: 'Ende gegen Anfang', x: 'Die Rendite ist die Veränderung geteilt durch den Startwert. Aus 100 € werden 110 €: 10 geteilt durch 100 sind 10 %. Aus 100 € werden 80 €: minus 20 geteilt durch 100 sind −20 %.', fact: 'Rendite = (Ende − Start) / Start.' },
      { e: 'gift', t: 'Mit oder ohne Zahlung', x: 'Zahlt eine Aktie 5 € Dividende und der Kurs bleibt bei 100 €, ist die Kursrendite 0 %. Mit der Zahlung sind es 5 %, noch ohne Kosten und Steuern. Sag also immer dazu, was in deiner Zahl steckt.', fact: 'Kursrendite und Rendite mit Zahlung sind zwei Zahlen.' },
      { e: 'calendar', t: 'Ein Monat ist kein Jahr', x: '10 % Plus in einem Monat sind erst einmal nur 10 % in diesem Monat. Mal zwölf wären es 120 %, aber nur, wenn jeder Monat genau so läuft. Das ist eine Annahme, keine echte Messung.', fact: 'Einen Monat nicht still zum Jahr multiplizieren.' },
    ],
    quiz: [
      { q: 'Start 100 €, Ende 80 €, keine Zahlung. Wie hoch ist die Rendite?', o: ['−20 %', '−80 %', '20 %'], a: 0, why: '(80 − 100) / 100 = −0,20. Das sind −20 %.', hint: 'Ziehe den Start vom Ende ab und teile durch den Start.' },
      { type: 'tf', q: '10 % Plus in einem Monat sind gemessen 120 % im Jahr.', a: false, why: 'Gemessen sind 10 % in einem Monat. Mal zwölf ist eine Annahme, dass elf weitere Monate dasselbe tun.', hint: 'Ist der Rest des Jahres schon passiert?' },
      { type: 'fill', q: 'Setze die Wörter ein.', text: 'Die einfache Rendite teilt die ___ durch den ___.', bank: ['Veränderung', 'Startwert', 'Spread'], answer: ['Veränderung', 'Startwert'], why: 'Erst die Differenz, dann der Einsatz, mit dem du angefangen hast.', hint: 'Was ist passiert, und wovon aus?' },
    ],
    reward: 'Du rechnest die Rendite vom Startwert und nennst den Zeitraum dazu.',
  },
  {
    id: 'reihenfolge', title: 'Die Reihenfolge der Jahre', icon: 'hourglass', min: 4, xp: 65, coins: 30,
    cards: [
      { e: 'analytics', t: 'Derselbe Schnitt, anderer Weg', x: 'Zwei Depots können im Schnitt gleich gut laufen und trotzdem verschieden enden, wenn du zwischendurch Geld herausnimmst. Ein frühes Minus trifft den großen Betrag, ein spätes Minus nur den Rest. Der Durchschnitt versteckt diese Reihenfolge.', fact: 'Der Durchschnitt sagt nicht, in welchem Jahr das Minus kam.' },
      { e: 'wallet', t: 'Ein Zahlenbeispiel', x: 'Du startest mit 100 € und nimmst nach jedem Jahr 10 € heraus. Pfad A: erst −50 %, dann +50 %, am Ende bleiben 50 €. Pfad B: erst +50 %, dann −50 %, am Ende bleiben 60 €.', fact: 'Erst das Minus, dann die Entnahme, trifft härter.' },
      { e: 'hand-left', t: 'Was daraus folgt', x: 'Wer in den nächsten Jahren Geld aus dem Depot braucht, plant die Entnahme ein und nicht nur die durchschnittliche Rendite. Wer nichts entnimmt, spürt dieselbe Reihenfolge weniger, weil kein Geld im schlechten Jahr fehlt. Das Beispiel ist keine Prognose und keine Produktwahl.', fact: 'Entnahmen machen die Reihenfolge wichtig.' },
    ],
    quiz: [
      { q: 'Im Beispiel entnimmst du jedes Jahr 10 €. Welcher Pfad endet niedriger?', o: ['Zuerst −50 %, dann +50 %', 'Zuerst +50 %, dann −50 %', 'Beide enden gleich, weil der Schnitt gleich ist'], a: 0, why: 'Das frühe Minus verkleinert den Betrag, von dem du danach entnimmst. Am Ende bleiben 50 € gegen 60 €.', hint: 'Welches Minus trifft die vollen 100 €?' },
      { type: 'tf', q: 'Zwei gleiche Durchschnittsrenditen führen bei Entnahmen immer zum selben Endbetrag.', a: false, why: 'Die Reihenfolge ändert, auf welchen Betrag das schlechte Jahr trifft.', hint: 'Ist 50 gegen 60 derselbe Endbetrag?' },
      { type: 'match', q: 'Was wirkt wann?', pairs: [['Durchschnitt', 'Versteckt die Reihenfolge'], ['Frühes Minus', 'Trifft den noch großen Betrag'], ['Entnahme', 'Macht die Reihenfolge wichtig']], why: 'Ohne Entnahme bleibt das Geld im Depot. Mit Entnahme zählt, wann das Minus kam.', hint: 'Kennzahl, Zeitpunkt oder Abfluss?' },
    ],
    reward: 'Du fragst nicht nur nach dem Schnitt, sondern danach, wann Geld abfließt.',
  },
  {
    id: 'handelszeiten', title: 'Wann eine Börse offen ist', icon: 'time', min: 3, xp: 55, coins: 25,
    cards: [
      { e: 'time', t: 'Nicht jede Börse, nicht jeder Tag', x: 'Aktienbörsen haben Handelszeiten und Feiertage. Xetra und die New York Stock Exchange sind nicht rund um die Uhr offen, und sie liegen in verschiedenen Zeitzonen. Die Uhrzeit von heute steht im Börsenkalender, nicht in einer Lektion, die auch nächstes Jahr gelten soll.', fact: 'Die heutigen Uhrzeiten stehen im Börsenkalender.' },
      { e: 'moon', t: 'Krypto ist oft durchgehend', x: 'Viele Kryptowährungen werden auch am Wochenende gehandelt, Aktien meist nicht. Eine Aktie kann deshalb am Montag mit einem ganz anderen Preis starten als am Freitag. Diesen Preissprung nennt man Gap.', fact: 'Ein Gap ist ein Preisprung über die geschlossene Zeit.' },
      { e: 'list', t: 'Orders warten oder gelten woanders', x: 'Schickst du eine Order, wenn die Börse zu ist, wartet sie meist, bis der Handel wieder startet, oder läuft an einem anderen Handelsplatz. Abgeschickt heißt also noch nicht ausgeführt. Ob es geklappt hat, zeigt dir der Orderstatus.', fact: 'Abgeschickt heißt nicht ausgeführt.' },
    ],
    quiz: [
      { q: 'Eine Aktie schließt am Freitag bei 40 € und macht am Montag bei 36 € auf, ohne Handel dazwischen an dieser Börse. Wie heißt so ein Sprung?', o: ['Gap', 'Spread', 'Split'], a: 0, why: 'Der Kurs springt über die Zeit, in der diese Börse zu war. Der Freitagskurs war nicht der Einstieg am Montag.', hint: 'Was passiert, während die Börse zu ist?' },
      { type: 'tf', q: 'Diese Lektion nennt die heutigen Öffnungszeiten von Xetra, gültig für jedes Jahr.', a: false, why: 'Zeiten und Feiertage ändern sich. Dafür gibt es den Börsenkalender, nicht eine feste Uhrzeit im Lerntext.', hint: 'Wo stehen die Zeiten von heute?' },
      { type: 'match', q: 'Was gilt worüber?', pairs: [['Börsenkalender', 'Heutige Handelszeiten'], ['Gap', 'Preisprung über eine Schließung'], ['Orderstatus', 'Ob wirklich ausgeführt wurde']], why: 'Uhrzeit, Sprung und Ausführung sind drei verschiedene Auskünfte.', hint: 'Wann, Sprung oder Quittung?' },
    ],
    reward: 'Du nimmst den letzten Kurs nicht als den Preis, den du nach einer Pause bekommst.',
  },
  {
    id: 'liquiditaet', title: 'Liquidität und Spread', icon: 'water', min: 4, xp: 60, coins: 30,
    cards: [
      { e: 'swap-horizontal', t: 'Zwei Preise, nicht einer', x: 'Der Geldkurs ist, was Käufer gerade bieten, der Briefkurs ist, was Verkäufer verlangen. Die Lücke dazwischen heißt Spread. Bei Geld 10,00 € und Brief 10,20 € zahlst du beim sofortigen Kauf 10,20 € und bekommst beim sofortigen Verkauf 10,00 €.', fact: 'Sofort kaufen und sofort verkaufen sind zwei Preise.' },
      { e: 'rainy', t: 'Wenig Handel, weiter Spread', x: 'Wird ein Wertpapier selten gehandelt, ist der Spread oft groß, und schon ein Kauf kann den Kurs stark bewegen. Hohe Liquidität heißt: Es gibt viele Käufer und Verkäufer mit Preisen nah beieinander. Bei großen, bekannten Firmen ist das meist so, aber nicht immer.', fact: 'Weniger Handel heißt oft ein teurerer sofortiger Ein- und Ausstieg.' },
      { e: 'alert', t: 'Der letzte Kurs ist eine Geschichte', x: 'Ein Kurs von vor drei Tagen sagt, was damals gezahlt wurde. Er sagt nicht, dass jetzt jemand denselben Preis bietet. Bevor du eine Stückzahl als verkauft rechnest, brauchst du eine Ausführung, nicht die letzte Zeile im Chart.', fact: 'Der letzte Kurs ist kein Angebot an dich.' },
    ],
    quiz: [
      { q: 'Geld 10,00 €, Brief 10,20 €. Du kaufst sofort. Welchen Preis zahlst du in diesem Beispiel?', o: ['10,20 €', '10,00 €', '10,10 €, weil der Mittelwert gilt'], a: 0, why: 'Der Briefkurs ist die Verkaufsseite. Sofort kaufen heißt, den geforderten Preis zu zahlen.', hint: 'Welche Seite verkauft an dich?' },
      { type: 'tf', q: 'Der zuletzt gehandelte Kurs ist ein verbindliches Angebot, dich jetzt zu diesem Preis zu bedienen.', a: false, why: 'Es ist ein vergangener Trade. Dein Preis steht in der Ausführung, nicht in der letzten Zeile.', hint: 'Wann hat dieser Trade stattgefunden?' },
      { type: 'fill', q: 'Setze die Wörter ein.', text: 'Der ___ ist der Abstand zwischen Geld- und Briefkurs. Hohe ___ heißt, nahe an diesem Preis handeln zu können.', bank: ['Spread', 'Liquidität', 'Dividende'], answer: ['Spread', 'Liquidität'], why: 'Der Abstand ist der Spread. Ob du ihn eng vorfindest, ist die Liquidität.', hint: 'Lücke oder viele Orders?' },
    ],
    reward: 'Du rechnest einen Verkauf zum Geldkurs, nicht automatisch zum letzten Kurs.',
  },
  {
    id: 'immobilie', title: 'Eine Wohnung ist kein ETF', icon: 'home', min: 4, xp: 60, coins: 30,
    cards: [
      { e: 'home', t: 'Ein Objekt, ein Ort', x: 'Eine Wohnung ist ein einzelnes Objekt an einem einzigen Ort. Ärger mit Mietern, Reparaturen oder Leerstand treffen genau dieses eine Haus. Ein Fonds verteilt dein Geld dagegen auf viele Firmen oder viele Häuser.', fact: 'Eine Wohnung streut nicht über Länder und Firmen.' },
      { e: 'receipt', t: 'Kosten, die der Kaufpreis nicht zeigt', x: 'Grunderwerbsteuer, Notar, Instandhaltung und Monate ohne Miete gehen vom Ergebnis ab. Sie stehen nicht im Inseratspreis. Eine Wertsteigerung auf dem Papier zahlt die neue Heizung nicht, solange du nicht verkaufst oder anders finanzierst.', fact: 'Der Inseratspreis ist nicht das Ergebnis.' },
      { e: 'hourglass', t: 'Verkaufen dauert', x: 'Eine Aktie kannst du an einem normalen Börsentag oft in Sekunden verkaufen. Für eine Wohnung brauchst du einen Käufer, einen Vertrag und oft Wochen oder Monate. Das nennt man geringe Liquidität.', fact: 'Eine Wohnung ist langsamer zu verkaufen als eine liquide Aktie.' },
    ],
    quiz: [
      { q: 'Was unterscheidet eine einzelne Wohnung von einem Welt-ETF am deutlichsten?', o: ['Sie hängt an einem Objekt und ist langsamer zu verkaufen', 'Sie streut automatisch über viele Länder', 'Ihr Inseratspreis enthält schon Steuer, Notar und Reparaturen'], a: 0, why: 'Ein Objekt, ein Ort, ein langsamer Verkauf. Der Inseratspreis lässt Kosten weg.', hint: 'Wie viele Häuser sind es, und wie schnell ist der Verkauf?' },
      { type: 'tf', q: 'Steigt der geschätzte Wohnungswert, ist das Geld damit schon auf dem Konto.', a: false, why: 'Der höhere Schätzwert ist ein Papierwert, bis verkauft oder beliehen wird. Die Rechnung kommt trotzdem.', hint: 'Wer überweist den Schätzwert?' },
      { type: 'match', q: 'Was gehört wozu?', pairs: [['Inseratspreis', 'Noch ohne Nebenkosten'], ['Leerstand', 'Miete bleibt aus'], ['Verkaufsdauer', 'Geringe Liquidität']], why: 'Preis, Ausfall der Miete und Tempo des Verkaufs sind drei eigene Posten.', hint: 'Anzeige, Mieter oder Zeit?' },
    ],
    reward: 'Du setzt eine Wohnung nicht mit einem gestreuten, täglich handelbaren Fonds gleich.',
  },
  {
    id: 'rohstoff', title: 'Rohstoffe zahlen keine Dividende', icon: 'cube', min: 4, xp: 60, coins: 30,
    cards: [
      { e: 'cube', t: 'Ein Preis, kein Unternehmen', x: 'Gold, Öl oder Weizen sind Güter, keine Firmen. Sie machen keinen Gewinn und zahlen keine Dividende. Du setzt darauf, dass jemand das Gut später teurer kauft, und das kann klappen oder nicht.', fact: 'Ein Rohstoff ist kein Firmenanteil.' },
      { e: 'document', t: 'Wie du ihn überhaupt hältst', x: 'Ein Goldbarren im Tresor, ein Future und ein Wertpapier, das den Preis nur abbildet, sind drei verschiedene Dinge. Ein Future ist ein Vertrag mit Enddatum, der oft gegen einen neuen Vertrag getauscht werden muss. Das kann Geld kosten oder bringen.', fact: 'Der Name auf dem Produkt ist nicht der Barren.' },
      { e: 'trending-down', t: 'Lager und Verfall', x: 'Weizen oder Öl zu lagern kostet Geld, zum Beispiel für Lager und Versicherung. Diese Haltekosten siehst du im Preis-Chart nicht. Ein Chart zeigt also nicht genau, was ein Anleger am Ende erlebt.', fact: 'Halten kostet, auch wenn der Chart das nicht zeichnet.' },
    ],
    quiz: [
      { q: 'Warum zahlt ein Goldbarren keine Dividende?', o: ['Weil er keine Firma mit Gewinn ist', 'Weil die Dividende im Kurs schon enthalten ist', 'Weil nur Staaten Dividenden zahlen dürfen'], a: 0, why: 'Eine Dividende kommt von einer Firma. Ein Rohstoff hat keinen Jahresabschluss und zahlt nichts aus.', hint: 'Wer schüttet eine Dividende aus?' },
      { type: 'tf', q: 'Ein Wertpapier mit dem Wort Öl im Namen ist dasselbe wie ein Fass Öl im Lager.', a: false, why: 'Es kann ein Future, ein Zertifikat oder ein Fonds sein. Der Name sagt nicht, was du besitzt und was das Rollen kostet.', hint: 'Steht der Vertrag oder das Fass bei dir?' },
      { type: 'match', q: 'Ordne die Form zu.', pairs: [['Barren', 'Das Gut selbst'], ['Future', 'Vertrag mit Enddatum'], ['Preis-Chart', 'Zeigt nicht die Haltekosten']], why: 'Besitz, Vertrag und Bild des Preises beantworten verschiedene Fragen.', hint: 'Metall, Termin oder Linie?' },
    ],
    reward: 'Du fragst, ob du den Rohstoff besitzt oder nur einen Vertrag auf seinen Preis.',
  },
];
