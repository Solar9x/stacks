import type { Lesson } from '../components/Lessons';

// Neue Lektionen stehen hinter den ersten zehn. Die Reihenfolge der ersten drei Lektionen bleibt fest.
export const MORE_LESSONS: Lesson[] = [
  {
    id: 'orderarten', title: 'Orderarten', icon: 'swap-horizontal', min: 3, xp: 50, coins: 25,
    cards: [
      { e: 'list', t: 'Marktorder', x: 'Eine Marktorder heißt: Kaufe oder verkaufe sofort zum nächsten Kurs. Den genauen Preis kennst du vorher nicht. Meist liegt er nah am angezeigten Kurs, springt der Kurs gerade, kann er aber spürbar anders sein.', fact: 'Eine Marktorder nimmt den nächsten verfügbaren Kurs.' },
      { e: 'pricetag', t: 'Limitorder', x: 'Eine Limitorder nennt einen Höchstpreis beim Kauf oder einen Mindestpreis beim Verkauf. Wird der Kurs nicht erreicht, passiert nichts. Das schützt dich vor einem schlechten Preis, kann aber bedeuten, dass du gar nicht handelst.', fact: 'Ein Limit ist eine Preisgrenze, kein Versprechen.' },
      { e: 'time', t: 'Gültigkeit', x: 'Manche Orders gelten nur für den Tag, andere bis zu einem Datum. Eine vergessene Limitorder kann Tage später ausgeführt werden, wenn der Kurs deine Grenze berührt. Prüfe offene Orders, bevor du eine neue aufgibst.', fact: 'Eine offene Order kann später noch ausgeführt werden.' },
    ],
    quiz: [
      { q: 'Du willst eine Aktie kaufen, aber höchstens für 40 €. Welche Order passt?', o: ['Limitorder mit Limit 40 €', 'Marktorder', 'Eine Order ohne Preisgrenze'], a: 0, why: 'Das Limit setzt die Obergrenze. Eine Marktorder nimmt den nächsten Kurs, auch wenn er über 40 € liegt.', hint: 'Welche Order nennt eine Preisgrenze?', drill: 'limit' },
      { type: 'tf', q: 'Eine Limitorder wird immer sofort ausgeführt.', a: false, why: 'Nur wenn der Markt deine Grenze erreicht. Sonst bleibt die Order offen oder verfällt.', hint: 'Was passiert, wenn der Kurs dein Limit nicht berührt?' },
      { type: 'match', q: 'Ordne jede Order ihrer Folge zu.', pairs: [['Marktorder', 'Nächster verfügbarer Kurs'], ['Kauf-Limit', 'Nicht teurer als die Grenze'], ['Verkaufs-Limit', 'Nicht billiger als die Grenze']], why: 'Die Orderart entscheidet, ob der Preis oder die Ausführung Vorrang hat.', hint: 'Grenze oder nächster Kurs?' },
    ],
    reward: 'Du kannst Markt- und Limitorder auseinanderhalten.',
  },
  {
    id: 'gebuehren', title: 'Gebühren', icon: 'receipt', min: 3, xp: 50, coins: 25,
    cards: [
      { e: 'cash', t: 'Was eine Order kostet', x: 'Bei vielen Brokern kostet jede Order eine Gebühr. Dazu kommt oft der Spread, also der Abstand zwischen Kauf- und Verkaufskurs. Was dein Broker verlangt, steht in seinem Preisverzeichnis.', fact: 'Jede Order kann Geld kosten, auch eine kleine.' },
      { e: 'calculator', t: 'Kleiner Betrag, hohe Quote', x: 'Ein Rechenbeispiel: 1 € Gebühr auf 20 € sind 5 %, auf 200 € nur 0,5 %. Diese Gebühr muss der Kurs erst wieder aufholen. Darum sind viele winzige Orders oft teurer als eine größere.', fact: 'Dieselbe Gebühr wiegt bei kleinen Beträgen schwerer.' },
      { e: 'repeat', t: 'Laufende Kosten', x: 'Ein Fonds nimmt seine laufenden Kosten direkt aus dem Fondsgeld, du bekommst keine extra Rechnung. Dein Depot kann zusätzlich eine Jahresgebühr haben. Beides senkt, was am Ende bei dir ankommt.', fact: 'Fondskosten und Depotgebühr sind nicht dasselbe.' },
    ],
    quiz: [
      { q: 'In einem Rechenbeispiel kostet jede Order 1 €. Was ist teurer, gemessen am Einsatz?', o: ['Zwanzig Käufe zu 10 €', 'Ein Kauf zu 200 €', 'Beide gleich, weil die Gebühr 1 € ist'], a: 0, why: 'Zwanzigmal 1 € sind 20 € Gebühr auf 200 € Einsatz. Einmal 1 € auf 200 € ist deutlich weniger.', hint: 'Zähle die Gebühren, nicht nur eine einzelne.' },
      { type: 'tf', q: 'Ein ETF ohne separate Rechnung hat deshalb keine Kosten.', a: false, why: 'Die laufenden Kosten werden im Fondsvermögen verrechnet. Du siehst sie im Factsheet, nicht auf einer Monatsrechnung.', hint: 'Wo stehen die Fondskosten?' },
      { type: 'fill', q: 'Setze die Wörter ein.', text: 'Ein ___ ist der Abstand zwischen Kauf- und Verkaufskurs. Eine ___ fällt oft pro Order an.', bank: ['Dividende', 'Spread', 'Gebühr'], answer: ['Spread', 'Gebühr'], why: 'Der Spread ist ein Preisabstand. Die Gebühr ist ein Betrag, den der Broker für die Order nimmt.', hint: 'Abstand oder Betrag pro Order?' },
    ],
    reward: 'Du siehst, wie Gebühren einen kleinen Einsatz auffressen können.',
  },
  {
    id: 'factsheet', title: 'Ein Factsheet lesen', icon: 'document-text', min: 4, xp: 55, coins: 25,
    cards: [
      { e: 'document', t: 'Was das Blatt ist', x: 'Ein Factsheet ist eine kurze Übersicht des Anbieters über einen Fonds. Dort stehen zum Beispiel die ISIN, der Index, die Kosten und die größten Firmen im Fonds. Die genauen Regeln stehen im ausführlichen Prospekt.', fact: 'Das Factsheet fasst zusammen. Der Prospekt ist die Grundlage.' },
      { e: 'git-compare', t: 'Die richtige Zeile', x: 'Derselbe Fonds kann an mehreren Börsen stehen: einmal in Euro, einmal in Dollar, einmal thesaurierend, einmal ausschüttend. Die ISIN gehört zur Anteilsklasse. Ein ähnlicher Name mit anderer ISIN ist ein anderes Produkt.', fact: 'Gleiche Namen können verschiedene Anteilsklassen sein.' },
      { e: 'calendar', t: 'Das Datum', x: 'Zahlen im Factsheet haben immer ein Datum. Eine Liste von vor einem Jahr zeigt nicht, was heute im Fonds steckt. Hat die App keine geprüfte, aktuelle Angabe, zeigt sie lieber nichts als eine alte Zahl.', fact: 'Eine Angabe ohne Datum ist kein aktueller Stand.' },
    ],
    quiz: [
      { q: 'Zwei ETFs heißen ähnlich, die ISINs unterscheiden sich. Was folgt daraus?', o: ['Es können verschiedene Anteilsklassen oder Fonds sein', 'Es ist garantiert dasselbe Produkt', 'Die ISIN ist nur eine interne Nummer ohne Bedeutung'], a: 0, why: 'Die ISIN kennzeichnet die Anteilsklasse. Ein anderer Code ist nicht automatisch dasselbe Produkt.', hint: 'Wofür steht die ISIN?' },
      { type: 'tf', q: 'Die größten Positionen im Factsheet gelten für immer.', a: false, why: 'Der Korb ändert sich. Auf dem Blatt steht ein Stichtag. Danach kann die Liste anders aussehen.', hint: 'Steht auf dem Blatt ein Datum?' },
      { type: 'match', q: 'Ordne jedes Dokument seiner Rolle zu.', pairs: [['Factsheet', 'Kurze Übersicht des Anbieters'], ['ISIN', 'Kennung der Anteilsklasse'], ['Prospekt', 'Ausführliche Fondsregeln']], why: 'Übersicht, Kennung und Regelwerk beantworten verschiedene Fragen.', hint: 'Kurz, eindeutig oder ausführlich?' },
    ],
    reward: 'Du prüfst Anteilsklasse, ISIN und Datum, bevor du eine Zahl übernimmst.',
  },
  {
    id: 'index', title: 'Was ein Index misst', icon: 'podium', min: 3, xp: 55, coins: 25,
    cards: [
      { e: 'list', t: 'Eine Messlatte', x: 'Ein Index ist eine Rechenregel für eine Gruppe von Aktien, wie eine Messlatte. Der S&P 500 folgt rund 500 großen US-Firmen, der MSCI World großen und mittleren Firmen aus vielen Industrieländern. Keiner davon ist die ganze Weltwirtschaft.', fact: 'Ein Index ist eine Regel, kein Konto.' },
      { e: 'barbell', t: 'Gewichtung', x: 'Die meisten großen Aktienindizes gewichten nach Börsenwert. Eine sehr teure große Firma bewegt den Index stärker als eine kleine. Steigt nur die größte Position, kann der Index steigen, obwohl die meisten Firmen fallen.', fact: 'Große Firmen ziehen einen nach Börsenwert gewichteten Index stärker.' },
      { e: 'copy', t: 'Nachbilden ist nicht kopieren', x: 'Ein ETF kann die Titel im Index halten oder eine Auswahl treffen, die dem Index nahekommt. Der Fonds kann vom Index abweichen, etwa durch Kosten, Steuern oder weil eine Aktie schwer handelbar ist. Diese Abweichung heißt Tracking Difference.', fact: 'Der Fonds und sein Index entwickeln sich nicht zwingend gleich.' },
    ],
    quiz: [
      { q: 'Warum kann ein Index steigen, obwohl die meisten seiner Firmen fallen?', o: ['Weil große Positionen mehr Gewicht haben können', 'Weil ein Index jede Firma gleich zählt', 'Weil fallende Kurse den Index immer heben'], a: 0, why: 'Bei Gewichtung nach Börsenwert entscheiden die großen Positionen mehr als die Anzahl der Firmen.', hint: 'Zählt jede Firma gleich viel?' },
      { type: 'tf', q: 'Ein ETF liefert immer genau die Rendite seines Index.', a: false, why: 'Kosten, Steuern und die Art der Nachbildung können eine Differenz erzeugen.', hint: 'Was ist die Tracking Difference?' },
      { type: 'fill', q: 'Setze die Wörter ein.', text: 'Ein Index ist eine ___. Ein ETF versucht, diese Regel ___.', bank: ['Garantie', 'Rechenregel', 'nachzubilden'], answer: ['Rechenregel', 'nachzubilden'], why: 'Der Index rechnet. Der Fonds versucht, dem Ergebnis zu folgen.', hint: 'Regel oder Versprechen?' },
    ],
    reward: 'Du weißt, dass ein Index eine gewichtete Messlatte ist.',
  },
  {
    id: 'schlagzeile', title: 'Schlagzeilen einordnen', icon: 'newspaper', min: 3, xp: 50, coins: 25,
    cards: [
      { e: 'megaphone', t: 'Kurs und Geschichte', x: 'Eine Schlagzeile erklärt selten, warum sich ein Kurs bewegt, denn der Markt hat vorher schon etwas erwartet. Ist eine gute Nachricht schwächer als erwartet, kann der Kurs sogar fallen. Ist eine schlechte weniger schlimm als befürchtet, kann er steigen.', fact: 'Der Kurs reagiert auf den Unterschied zur Erwartung.' },
      { e: 'search', t: 'Quelle vor Zahl', x: '„Der Umsatz ist um 20 % gestiegen“ ist ohne Firma, Zeitraum und Quelle keine brauchbare Angabe. Ein Geschäftsbericht nennt den Zeitraum und die Einheit. Ein Forum oder ein kurzes Video tut das oft nicht.', fact: 'Eine Prozentzahl braucht Zeitraum, Einheit und Quelle.' },
      { e: 'hourglass', t: 'Tempo', x: 'Nachrichten sind schnell, Geschäftsberichte langsamer und geprüfter. Für eine Entscheidung, die Jahre halten soll, ist der Bericht die bessere Grundlage als der Kurs von heute Nachmittag.', fact: 'Schnell und geprüft ist nicht dasselbe.' },
    ],
    quiz: [
      { q: 'Eine Firma meldet mehr Gewinn, der Kurs fällt. Was kann das erklären?', o: ['Das Ergebnis lag unter dem, was viele erwartet hatten', 'Mehr Gewinn senkt den Kurs immer', 'Der Bericht ist deshalb gefälscht'], a: 0, why: 'Der Markt vergleicht die Meldung mit der Erwartung. Besser als zuvor kann trotzdem schlechter als erwartet sein.', hint: 'Womit wird die Meldung verglichen?' },
      { type: 'tf', q: 'Eine Prozentzahl aus einem Video reicht als Beleg für den Umsatz einer Firma.', a: false, why: 'Ohne Quelle, Zeitraum und Einheit lässt sich die Zahl nicht prüfen.', hint: 'Was fehlt der Zahl?' },
      { type: 'match', q: 'Ordne die Quelle ihrer Stärke zu.', pairs: [['Geschäftsbericht', 'Datierte Firmenangabe'], ['Schlagzeile', 'Kurz und oft ohne Rechenweg'], ['Forum', 'Meinung, keine Bilanz']], why: 'Nicht jede öffentliche Aussage ist ein Beleg.', hint: 'Bericht, Kurzmeldung oder Meinung?' },
    ],
    reward: 'Du fragst zuerst nach Quelle, Zeitraum und Erwartung.',
  },
  {
    id: 'streuung', title: 'Streuung mit Maß', icon: 'git-network', min: 4, xp: 55, coins: 25,
    cards: [
      { e: 'apps', t: 'Mehrere Körbe', x: 'Zehn Aktien aus derselben Branche streuen weniger, als die Zahl zehn vermuten lässt. Fallen die Kunden dieser Branche aus, fallen die zehn zusammen. Streuung meint verschiedene Firmen, Branchen und Länder, nicht nur viele Zeilen im Depot.', fact: 'Viele ähnliche Werte sind wenig Streuung.' },
      { e: 'layers', t: 'Überlappung', x: 'Zwei Welt-ETFs können dieselben großen US-Firmen an der Spitze haben. Wer beide kauft, besitzt diese Firmen doppelt und streut weniger, als zwei Produkte klingen. Die größten Positionen beider Factsheets zeigen die Überlappung.', fact: 'Zwei Produkte können denselben Kern besitzen.' },
      { e: 'pie-chart', t: 'Ein Beispiel', x: 'Angenommen, die Hälfte deines Depots steckt in einem US-Index und die andere Hälfte in einem Welt-Index. Der Welt-Index besteht selbst zu einem großen Teil aus US-Firmen. Dein USA-Anteil liegt dann also über 50 %.', fact: 'Anteile addieren sich, sie ersetzen sich nicht.' },
    ],
    quiz: [
      { q: 'Was streut ein Depot aus zehn Automobilherstellern schlecht?', o: ['Das Branchenrisiko', 'Die Anzahl der Zeilen im Depot', 'Den Namen der Bank'], a: 0, why: 'Alle zehn hängen an derselben Branche. Die Anzahl allein sagt wenig über das Risiko.', hint: 'Was haben die zehn gemeinsam?' },
      { type: 'tf', q: 'Zwei ETFs streuen automatisch doppelt so breit wie einer.', a: false, why: 'Wenn sie dieselben großen Positionen halten, überlappt das Depot.', hint: 'Können beide dieselben Firmen enthalten?' },
      { type: 'fill', q: 'Setze die Wörter ein.', text: 'Streuung heißt verschiedene ___, nicht nur viele ___.', bank: ['Risiken', 'Zeilen', 'Garantien'], answer: ['Risiken', 'Zeilen'], why: 'Zehn ähnliche Werte bleiben ein Klumpen. Verschiedene Risiken sind der Punkt.', hint: 'Was soll verschieden sein?' },
    ],
    reward: 'Du prüfst Überlappung, bevor du ein zweites Produkt kaufst.',
  },
  {
    id: 'blockchain', title: 'Eine Blockchain', icon: 'link', min: 4, xp: 55, coins: 25,
    cards: [
      { e: 'layers', t: 'Ein gemeinsames Kassenbuch', x: 'Eine Blockchain ist eine Liste von Transaktionen, die viele Computer speichern. Ein neuer Block verweist auf den vorherigen. Wer einen alten Eintrag ändern will, muss die folgenden Blöcke ebenfalls ändern und vom Netzwerk akzeptiert werden.', fact: 'Ein Block hängt am vorherigen.' },
      { e: 'people', t: 'Keine Bank als Schiedsrichter', x: 'Das Netzwerk einigt sich gemeinsam darauf, welche Transaktion gilt, ganz ohne Bank. Jedes Netzwerk, zum Beispiel Bitcoin oder Ethereum, hat dafür eigene Regeln. Ein Token auf Ethereum folgt den Regeln von Ethereum, nicht denen von Bitcoin.', fact: 'Jedes Netzwerk hat eigene Regeln.' },
      { e: 'key', t: 'Schlüssel statt Konto', x: 'Du weist dich mit einem privaten Schlüssel aus, nicht mit einem Benutzernamen bei einer Bank. Wer den Schlüssel hat, kann die zugehörigen Münzen bewegen. Verlierst du ihn und es gibt keine Sicherung, kommt niemand vom Netzwerk, um ihn zurückzusetzen.', fact: 'Der private Schlüssel ist die Verfügungsgewalt.' },
    ],
    quiz: [
      { q: 'Warum ist ein einzelner alter Eintrag schwer zu ändern?', o: ['Weil spätere Blöcke auf ihm aufbauen und das Netzwerk zustimmen müsste', 'Weil eine Bank jede Änderung ablehnt', 'Weil Blöcke nicht miteinander verbunden sind'], a: 0, why: 'Die Kette und die Zustimmung des Netzwerks machen eine stille Änderung auffällig.', hint: 'Worauf verweist ein neuer Block?' },
      { type: 'tf', q: 'Ein Token auf Ethereum folgt automatisch den Regeln von Bitcoin.', a: false, why: 'Jedes Netzwerk prüft Transaktionen nach seinen eigenen Regeln.', hint: 'Haben beide Netzwerke dieselbe Regel?' },
      { type: 'match', q: 'Ordne den Begriff zu.', pairs: [['Blockchain', 'Gemeinsame Transaktionsliste'], ['Privater Schlüssel', 'Verfügungsgewalt'], ['Netzwerkregeln', 'Welche Transaktion gilt']], why: 'Liste, Schlüssel und Regeln sind drei verschiedene Dinge.', hint: 'Buch, Zugriff oder Entscheidung?' },
    ],
    reward: 'Du kannst Kette, Schlüssel und Netzwerkregeln trennen.',
  },
  {
    id: 'wallet', title: 'Wallets und Börsen', icon: 'wallet', min: 3, xp: 50, coins: 25,
    cards: [
      { e: 'phone-portrait', t: 'Die Wallet verwahrt den Schlüssel', x: 'Eine Wallet speichert deine Schlüssel, nicht die Münzen selbst, denn die stehen im Netzwerk. Eine Software-Wallet ist eine App auf deinem Gerät. Eine Hardware-Wallet ist ein kleines Extra-Gerät, das den Schlüssel getrennt vom Computer aufbewahrt.', fact: 'Die Wallet hält den Schlüssel, das Netzwerk die Einträge.' },
      { e: 'business', t: 'Eine Krypto-Börse', x: 'Auf einer zentralen Börse liegt der Schlüssel oft bei der Börse. Du hast dann einen Anspruch gegen die Firma, ähnlich einem Konto. Ist die Firma pleite, gehackt oder gesperrt, kommst du nicht automatisch an die Münzen, nur weil die Blockchain weiterläuft.', fact: 'Auf einer Börse hält meist die Börse den Schlüssel.' },
      { e: 'create', t: 'Adresse prüfen', x: 'Eine Adresse ist eine lange Zeichenfolge. Ein Zeichen Unterschied schickt die Münzen an jemand anderen, und das Netzwerk holt sie nicht zurück. Kopieren und die ersten und letzten Zeichen vergleichen ist sicherer als Abtippen.', fact: 'Eine falsche Adresse ist im Netzwerk endgültig.' },
    ],
    quiz: [
      { q: 'Wo stehen die Münzen, wenn du eine eigene Wallet nutzt?', o: ['Als Eintrag im Netzwerk', 'Als Datei nur in der Wallet', 'Auf dem Konto deiner Bank'], a: 0, why: 'Die Wallet verwahrt den Schlüssel. Der Bestand ist der Eintrag, den das Netzwerk akzeptiert.', hint: 'Was speichert die Wallet wirklich?' },
      { type: 'tf', q: 'Münzen auf einer zentralen Börse sind automatisch in deiner eigenen Wallet.', a: false, why: 'Dort hält in der Regel die Börse den Schlüssel. Du hast einen Anspruch gegen die Firma.', hint: 'Wer kann die Münzen dort bewegen?' },
      { type: 'tf', q: 'Eine an die falsche Adresse geschickte Transaktion kann das Netzwerk später stornieren.', a: false, why: 'Eine bestätigte Transaktion wird nicht von einem Kundendienst zurückgeholt.', hint: 'Wer würde sie zurückholen?' },
    ],
    reward: 'Du unterscheidest eigene Schlüssel von einem Konto bei einer Börse.',
  },
  {
    id: 'kryptorisiko', title: 'Risiken von Krypto', icon: 'warning', min: 4, xp: 60, coins: 30,
    cards: [
      { e: 'trending-down', t: 'Starke Schwankung', x: 'Viele Kryptopreise springen in kurzer Zeit um zehn Prozent und mehr. Fallen deine 100 € um 50 %, bleiben 50 € übrig. Um wieder auf 100 € zu kommen, brauchst du danach 100 % Plus.', fact: 'Nach einem großen Minus braucht es ein noch größeres Plus.' },
      { e: 'code-slash', t: 'Technik und Regeln', x: 'Fehler im Programm, ein Ausfall des Netzwerks oder eine Regeländerung können den Token betreffen. Dazu kommen Betrug, gefälschte Projekte mit ähnlichem Namen und Börsen, die Auszahlungen stoppen. Der Name eines bekannten Coins auf einer fremden Website beweist nicht, dass es derselbe Coin ist.', fact: 'Ein ähnlicher Name ist kein Beleg für dasselbe Projekt.' },
      { e: 'document-text', t: 'Keine Geschäftsbilanz', x: 'Eine Aktie ist ein Anteil an einer Firma mit Bericht. Ein Coin ist ein Eintrag in einem Netzwerk. Manche Netzwerke haben eine Stiftung oder Firma drumherum, das Netzwerk selbst legt keinen Jahresabschluss wie eine Aktiengesellschaft vor.', fact: 'Ein Coin ist kein Anteil an einer Firma.' },
    ],
    quiz: [
      { q: 'Ein Beispielwert fällt von 100 € auf 50 €. Wie viel Prozent Plus braucht er danach für 100 €?', o: ['100 %', '50 %', '25 %'], a: 0, why: '50 € plus 100 % sind 100 €. Ein Minus von 50 % wird nicht durch ein Plus von 50 % ausgeglichen.', hint: '50 plus wie viel Prozent ergibt 100?' },
      { type: 'tf', q: 'Ein Coin ist rechtlich dasselbe wie eine Aktie der Firma, die das Netzwerk gegründet hat.', a: false, why: 'Die Aktie ist ein Firmenanteil. Der Coin ist ein Token des Netzwerks. Das sind verschiedene Ansprüche.', hint: 'Woran bist du bei einer Aktie beteiligt?' },
      { type: 'match', q: 'Ordne das Risiko zu.', pairs: [['Kursschwankung', 'Der Preis kann stark fallen'], ['Schlüsselverlust', 'Niemand setzt das Passwort zurück'], ['Namensvetter', 'Ein anderes Projekt mit ähnlichem Namen']], why: 'Preis, Zugriff und Identität sind getrennte Risiken.', hint: 'Preis, Schlüssel oder Name?' },
    ],
    reward: 'Du rechnest Verluste nicht als symmetrisch und verwechselst Coin und Aktie nicht.',
  },
  {
    id: 'stablecoin', title: 'Stablecoins', icon: 'link', min: 3, xp: 55, coins: 25,
    cards: [
      { e: 'cash', t: 'Das Versprechen', x: 'Ein Stablecoin soll im Preis nahe an einer Währung bleiben, oft dem US-Dollar. Das ist ein Ziel des Projekts, keine Garantie. Der Coin kann vom Dollar abweichen, wenn die Deckung fehlt, die Regeln sich ändern oder viele gleichzeitig verkaufen.', fact: 'Stabil im Namen heißt nicht stabil im Kurs.' },
      { e: 'file-tray', t: 'Verschiedene Konstruktionen', x: 'Manche Projekte sagen, sie halten Bankguthaben oder Staatsanleihen. Andere versuchen den Preis über Kredite und Regeln im Programm zu halten. Welche Deckung wirklich da ist, steht nur in einem aktuellen, prüfbaren Bericht, nicht im Namen.', fact: 'Die Deckung muss belegt sein, nicht behauptet.' },
      { e: 'alert', t: 'Ein Ausreißer', x: 'Wenn ein Coin, der 1 Dollar halten soll, bei 0,90 Dollar handelt, ist die Bindung gerade verfehlt. Ob er zurückkehrt, weiß der Markt nicht im Voraus. Für Lernzwecke reicht die Feststellung: der Abstand ist ein Risiko, kein Schnäppchen mit sicherem Rückweg.', fact: 'Ein Abstand zur Zielmarke ist ein Warnsignal.' },
    ],
    quiz: [
      { q: 'Was bedeutet der Name Stablecoin?', o: ['Das Projekt hat das Ziel, nahe an einer Währung zu bleiben', 'Der Kurs ist gesetzlich auf 1 Dollar festgeschrieben', 'Der Coin kann nicht fallen'], a: 0, why: 'Das Ziel steht im Konzept. Eine Garantie oder ein gesetzlicher Festpreis folgt daraus nicht.', hint: 'Ziel oder Gesetz?' },
      { type: 'tf', q: 'Wenn der Coin unter 1 Dollar fällt, kehrt er mit Sicherheit zurück.', a: false, why: 'Eine gebrochene Bindung kann andauern. Es gibt keinen automatischen Rückweg.', hint: 'Wer würde den Preis erzwingen?' },
      { type: 'fill', q: 'Setze die Wörter ein.', text: 'Die Deckung eines Stablecoins steht in einem ___, nicht im ___.', bank: ['Namen', 'Bericht', 'Chat'], answer: ['Bericht', 'Namen'], why: 'Nur ein prüfbarer Bericht zeigt, was hinter dem Coin steht.', hint: 'Wo lässt sich die Deckung nachlesen?' },
    ],
    reward: 'Du behandelst einen Stablecoin als Versprechen mit Ausfallrisiko.',
  },
  {
    id: 'kennzahlen', title: 'Kennzahlen lesen', icon: 'calculator', min: 4, xp: 70, coins: 30,
    cards: [
      { e: 'division', t: 'Kurs-Gewinn-Verhältnis', x: 'Das KGV ist der Börsenwert geteilt durch den Gewinn. Beispiel: 200 Mio. € Börsenwert durch 10 Mio. € Gewinn ergibt ein KGV von 20. Ohne Gewinn gibt es kein sinnvolles KGV, und ein hohes KGV heißt nicht automatisch teuer.', fact: 'Ohne Gewinn derselben Periode kein KGV.' },
      { e: 'swap-vertical', t: 'Wachstum', x: 'Für Wachstum brauchst du zwei Werte im selben Maßstab: Von 100 auf 110 sind 10 %. Wechselt dazwischen die Währung, darfst du nicht einfach so rechnen. Fehlt der Vorjahreswert, ist das kein Wachstum von 0 %, sondern eine Lücke.', fact: 'Wachstum braucht zwei vergleichbare Werte.' },
      { e: 'business', t: 'Marktkapitalisierung', x: 'Der Börsenwert ist Kurs mal Anzahl der Aktien. Beispiel: 50 € mal 4 Mio. Aktien sind 200 Mio. €. Kurs und Anzahl müssen dabei vom selben Tag sein.', fact: 'Börsenwert = Kurs × Aktienanzahl, gleicher Zeitpunkt.' },
    ],
    quiz: [
      { q: 'Börsenwert 200 Mio. €, Gewinn derselben Periode 10 Mio. €. Wie hoch ist das KGV?', o: ['20', '2', '190'], a: 0, why: '200 geteilt durch 10 ist 20. Die Einheit Mio. kürzt sich.', hint: 'Teile den Börsenwert durch den Gewinn.' },
      { type: 'tf', q: 'Fehlt der Vorjahresumsatz, beträgt das Umsatzwachstum 0 %.', a: false, why: 'Ein fehlender Wert ist keine Null. Die Wachstumsrate ist dann nicht verfügbar.', hint: 'Ist eine Lücke dasselbe wie null?' },
      { type: 'match', q: 'Ordne die Rechnung zu.', pairs: [['KGV', 'Börsenwert durch Gewinn'], ['Wachstum', 'Veränderung zwischen zwei Perioden'], ['Börsenwert', 'Kurs mal Aktienanzahl']], why: 'Jede Kennzahl hat eigene Eingaben. Fehlt eine, bleibt das Ergebnis leer.', hint: 'Teilen, vergleichen oder multiplizieren?' },
    ],
    reward: 'Du rechnest Kennzahlen nur aus vollständigen, vergleichbaren Angaben.',
  },
  {
    id: 'bericht', title: 'Ein Geschäftsbericht', icon: 'book', min: 4, xp: 70, coins: 30,
    cards: [
      { e: 'document', t: 'Drei Rechnungen', x: 'Die Gewinnrechnung zeigt Einnahmen und Ausgaben eines Zeitraums. Die Bilanz zeigt Vermögen und Schulden an einem Stichtag, die Kapitalflussrechnung, woher Geld kam und wohin es ging. Gewinn ist nicht dasselbe wie Geld auf dem Konto.', fact: 'Gewinn ist nicht der Kontostand.' },
      { e: 'calendar', t: 'Periode und Stichtag', x: '„Umsatz 2024“ kann etwas anderes meinen als das Kalenderjahr 2024, wenn das Geschäftsjahr der Firma anders läuft. Lies deshalb immer die Überschrift der Tabelle, nicht nur die Zahl. Ein Quartal und ein ganzes Jahr darfst du nicht direkt vergleichen.', fact: 'Die Überschrift sagt, welcher Zeitraum gemeint ist.' },
      { e: 'people', t: 'Wer schreibt', x: 'Der Lagebericht ist die Darstellung der Firma. Der Bestätigungsvermerk eines Abschlussprüfers sagt, welche Prüfung stattgefunden hat, nicht dass jede Zukunftsaussage sicher ist. Prognosen im Bericht bleiben Prognosen.', fact: 'Eine Prüfung ist keine Garantie für die Prognose.' },
    ],
    quiz: [
      { q: 'Eine Firma weist Gewinn aus, das Bankkonto sinkt. Ist das möglich?', o: ['Ja, Gewinn und Zahlungsmittel sind verschiedene Rechnungen', 'Nein, Gewinn liegt immer bar auf dem Konto', 'Nein, dann ist der Bericht ungültig'], a: 0, why: 'Forderungen, Vorräte oder Investitionen können den Gewinn und den Kontostand auseinanderlaufen lassen.', hint: 'Welche Rechnung zeigt den Kontostand?' },
      { type: 'tf', q: 'Ein Quartalsumsatz darf mit einem Jahresumsatz verglichen werden, als wären es dieselben zwölf Monate.', a: false, why: 'Die Zeiträume sind verschieden. Der Vergleich wäre irreführend.', hint: 'Wie lang ist ein Quartal?' },
      { type: 'match', q: 'Ordne den Berichtsteil zu.', pairs: [['Gewinnrechnung', 'Einnahmen und Ausgaben eines Zeitraums'], ['Bilanz', 'Vermögen und Schulden am Stichtag'], ['Kapitalfluss', 'Woher Geld kam und wohin es ging']], why: 'Drei Fragen, drei Rechnungen.', hint: 'Zeitraum, Stichtag oder Geldfluss?' },
    ],
    reward: 'Du liest Zeitraum und Rechnungsart, bevor du eine Zahl zitierst.',
  },
  {
    id: 'korrelation', title: 'Korrelation', icon: 'git-compare', min: 4, xp: 70, coins: 30,
    cards: [
      { e: 'analytics', t: 'Gleichlauf', x: 'Korrelation beschreibt, wie ähnlich sich zwei Reihen bewegen. Ein Wert nahe 1 heißt: sie liefen in der gemessenen Vergangenheit oft gemeinsam. Das ist eine Beschreibung dieser Vergangenheit, keine Vorschrift für das nächste Jahr.', fact: 'Korrelation beschreibt die Vergangenheit.' },
      { e: 'umbrella', t: 'Warum sie fürs Depot zählt', x: 'Zwei Werte, die immer zusammen fallen, helfen dir in einem Crash wenig. Bewegen sie sich oft unterschiedlich, schwankt dein Depot insgesamt weniger. Verluste verhindert das aber nicht.', fact: 'Unterschiedlicher Lauf dämpft, er schützt nicht vollständig.' },
      { e: 'warning', t: 'Wenn es stressig wird', x: 'In ruhigen Jahren niedrig korrelierte Märkte können in einer Krise zusammen fallen. Eine historische Korrelation von 0,2 ist deshalb kein Versprechen, dass einer steigt, während der andere fällt.', fact: 'Krisen können Gleichlauf erhöhen.' },
    ],
    quiz: [
      { q: 'Was sagt eine Korrelation von fast 1 über zwei Aktien?', o: ['In der gemessenen Zeit liefen sie oft gemeinsam', 'Eine steigt künftig immer, wenn die andere fällt', 'Beide sind deshalb sicher'], a: 0, why: 'Die Zahl beschreibt die beobachtete Reihe. Sie schreibt die Zukunft nicht fest.', hint: 'Vergangenheit oder Versprechen?' },
      { type: 'tf', q: 'Zwei wenig korrelierte Werte können in einer Krise trotzdem gemeinsam fallen.', a: true, why: 'Der Gleichlauf kann sich ändern. Eine alte Korrelation ist kein Schutzschild.', hint: 'Bleibt der Gleichlauf immer gleich?' },
      { type: 'fill', q: 'Setze die Wörter ein.', text: 'Korrelation misst den ___ in der Vergangenheit und ist keine ___.', bank: ['Gleichlauf', 'Garantie', 'Dividende'], answer: ['Gleichlauf', 'Garantie'], why: 'Sie beschreibt, sie verspricht nicht.', hint: 'Beschreibung oder Versprechen?' },
    ],
    reward: 'Du nutzt Korrelation als Beschreibung, nicht als Schutzversprechen.',
  },
  {
    id: 'rebalance', title: 'Rebalancing', icon: 'refresh', min: 4, xp: 70, coins: 30,
    cards: [
      { e: 'pie-chart', t: 'Die Mischung driftet', x: 'Du legst fest: 70 % Aktienfonds, 30 % Anleihenfonds. Steigen die Aktien stark, können daraus 80 % und 20 % werden, ohne dass du etwas kaufst. Das Depot ist dann riskanter als geplant.', fact: 'Kurse ändern die Mischung von allein.' },
      { e: 'swap-horizontal', t: 'Zurück zur Regel', x: 'Rebalancing stellt die alte Mischung wieder her, etwa indem du vom gestiegenen Teil etwas verkaufst und vom anderen nachkaufst. Beispiel: aus 80/20 wieder 70/30. Es ist eine Regel, kein Versuch, den nächsten Gewinner zu treffen.', fact: 'Rebalancing stellt eine festgelegte Mischung wieder her.' },
      { e: 'receipt', t: 'Kosten und Steuern', x: 'Jeder Verkauf kann Gebühren und, außerhalb dieses Lernspiels, Steuern auslösen. Wer zu oft umschichtet, zahlt mehr, als die Regel ihm nützt. Ein fester Rhythmus, zum Beispiel einmal im Jahr, oder eine Schwelle, zum Beispiel 5 Prozentpunkte Abweichung, begrenzt die Trades.', fact: 'Häufiges Umschichten kostet.' },
    ],
    quiz: [
      { q: 'Aus geplanten 70 % Aktien sind durch einen Anstieg 80 % geworden. Was tut ein Rebalancing auf 70 %?', o: ['Es verringert den Aktienanteil wieder auf die Regel', 'Es kauft noch mehr von dem, was gestiegen ist', 'Es lässt die Mischung, weil der Markt recht hat'], a: 0, why: 'Die Regel stellt den geplanten Anteil wieder her, statt den Anstieg automatisch zu verstärken.', hint: 'Wohin soll der Anteil zurück?', drill: 'rebalance' },
      { type: 'tf', q: 'Rebalancing ist kostenlos, egal wie oft du handelst.', a: false, why: 'Orders können Gebühren und Steuern auslösen. Der Rhythmus gehört zur Regel.', hint: 'Was kostet ein Verkauf?' },
      { type: 'match', q: 'Ordne den Schritt zu.', pairs: [['Drift', 'Die Kurse verschieben die Anteile'], ['Regel', 'Die Mischung, die du willst'], ['Rebalancing', 'Zurück zu dieser Mischung']], why: 'Erst siehst du die Verschiebung, dann stellst du die Regel wieder her.', hint: 'Verschiebung, Ziel oder Handlung?' },
    ],
    reward: 'Du kannst eine Zielmischung von einem Bauchgefühl unterscheiden.',
  },
  {
    id: 'quellen', title: 'Quellen gewichten', icon: 'library', min: 4, xp: 75, coins: 35,
    cards: [
      { e: 'ribbon', t: 'Nicht jede Quelle zählt gleich', x: 'Ein Jahresabschluss der Firma wiegt für Umsatz und Gewinn schwerer als ein Blog, der dieselbe Zahl wiederholt. Ein Factsheet des Fondsanbieters wiegt für die Fondsregeln schwerer als eine Vergleichsseite. Wiederholung macht eine Zahl nicht wahr.', fact: 'Die erste Quelle zählt, nicht wie oft sie kopiert wurde.' },
      { e: 'git-compare', t: 'Widerspruch', x: 'Nennt ein Bericht 10 Mrd. Umsatz und ein anderer Bericht derselben Periode 12 Mrd., darf man nicht still den Mittelwert nehmen. Solange unklar ist, welche Quelle für diese Frage gilt, bleibt die Zahl draußen.', fact: 'Zwei widersprüchliche Belege ergeben keinen Mittelwert.' },
      { e: 'eye-off', t: 'Was fehlt', x: 'Eine fehlende Angabe ist eine Lücke. Sie wird nicht zu null und nicht zu einer Schätzung, nur damit die Seite voll aussieht. In dieser App bleibt der Punkt dann „derzeit keine geprüfte Angabe“.', fact: 'Eine Lücke bleibt eine Lücke.' },
    ],
    quiz: [
      { q: 'Ein Blog und der Geschäftsbericht nennen verschiedene Umsätze. Was ist der vorsichtige Umgang?', o: ['Die Zahl nicht als belegt anzeigen, solange der Widerspruch offen ist', 'Den Mittelwert nehmen', 'Immer dem Blog folgen, weil er neuer ist'], a: 0, why: 'Ein offener Widerspruch zwischen Belegen ist kein Auftrag, eine Zahl zu erfinden.', hint: 'Darf man zwei Belege mitteln?' },
      { type: 'tf', q: 'Wenn fünf Websites dieselbe Zahl ohne Quelle wiederholen, ist sie fünfmal belegt.', a: false, why: 'Kopien einer unbelegten Zahl bleiben unbelegt.', hint: 'Entsteht ein Beleg durch Wiederholung?' },
      { type: 'fill', q: 'Setze die Wörter ein.', text: 'Fehlt eine Zahl, setzen wir keine ___. Widersprechen sich Belege, bilden wir keinen ___.', bank: ['Null', 'Mittelwert', 'Link'], answer: ['Null', 'Mittelwert'], why: 'Beides würde eine Sicherheit vortäuschen, die der Beleg nicht hergibt.', hint: 'Was darf aus einer Lücke nicht werden?' },
    ],
    reward: 'Du lässt Lücken und Widersprüche sichtbar, statt sie zu glätten.',
  },
  {
    id: 'betrag', title: 'Betrag und Zeithorizont', icon: 'hourglass', min: 4, xp: 75, coins: 35,
    cards: [
      { e: 'wallet', t: 'Geld mit Datum', x: 'Geld, das du bald brauchst, gehört nicht in ein schwankendes Depot. Teile dein Geld in drei Töpfe: Alltag aufs Konto, eine Rücklage für Reparaturen und nur der Rest für Ziele, die Jahre Zeit haben. Das gilt fürs Spielgeld genauso wie für echtes Geld.', fact: 'Kurzfristiges Geld gehört nicht in starke Schwankung.' },
      { e: 'calendar', t: 'Der Horizont ändert die Frage', x: 'Brauchst du das Geld in zwei Jahren, ist ein Minus von 30 % schwer auszuhalten. Mit fünfzehn Jahren Zeit ließen sich solche Rückgänge in der Vergangenheit oft aussitzen. Eine Garantie ist das nicht, aber der Zeitraum entscheidet, wie viel Schwankung du verkraftest.', fact: 'Der Zeitraum entscheidet, welche Schwankung tragbar ist.' },
      { e: 'hand-left', t: 'Kein Auftrag aus der App', x: 'Eine Lektion, ein Kurs oder eine Kennzahl ist keine Empfehlung, etwas zu kaufen. Wer unter 18 ist, braucht für ein echtes Depot die Eltern. Gebühren, Steuern und die eigene Rücklage kommen vor jedem noch so bekannten Namen.', fact: 'Bekannt ist keine Kaufempfehlung.' },
    ],
    quiz: [
      { q: 'Welches Geld passt am wenigsten in einen stark schwankenden Fonds?', o: ['Die Miete, die nächsten Monat fällig ist', 'Geld für ein Ziel in fünfzehn Jahren', 'Ein Betrag, den du laut Plan lange nicht brauchst'], a: 0, why: 'Die Miete hat ein nahes Datum. Ein Kursrückgang lässt sich bis dahin vielleicht nicht aussitzen.', hint: 'Welches Geld hat das nächste Datum?' },
      { type: 'tf', q: 'Ein bekannter Firmenname ist eine Empfehlung, die Aktie zu kaufen.', a: false, why: 'Der Name sagt nichts über deine Frist, deine Rücklage oder den Preis.', hint: 'Für wen wäre es eine Empfehlung?' },
      { type: 'match', q: 'Ordne den Topf zu.', pairs: [['Alltag', 'Konto, bald fällig'], ['Rücklage', 'Getrennt für Reparaturen'], ['Langfristziel', 'Nur Geld mit Jahren Zeit']], why: 'Drei Töpfe, drei Fristen.', hint: 'Bald, Puffer oder Jahre?' },
    ],
    reward: 'Du trennst Frist und bekannten Namen, bevor Geld den Topf wechselt.',
  },
];
