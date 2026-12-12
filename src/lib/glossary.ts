// Glossar: Alle Begriffe der App. Neuer Begriff = einfach unten einen Block anhängen.
// n = Name im Glossar, full = ausgeschriebener Name (optional), cat = Kategorie (siehe CATS)
// aka = weitere Schreibweisen, die in Lektionen automatisch anklickbar werden.
//   Groß/klein ist egal, Endungen wie -n, -s oder -en werden erkannt (Dividende findet auch Dividenden).
// rel = verwandte Begriffe ("Siehe auch"), auto: false = nur im Glossar, nicht automatisch in Texten verlinken.
export type Term = { id: string; n: string; full?: string; cat: string; short: string; long: string; ex: string; rel: string[]; aka?: string[]; auto?: boolean };

export const CATS = ['Grundlagen', 'Aktien und Fonds', 'Risiko', 'Zahlen', 'Charts', 'Sparen', 'Anleihen', 'Krypto', 'Verhalten'];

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

  { id: 'realzins', n: 'Realzins', cat: 'Sparen',
    short: 'Was vom Zins übrig bleibt, nachdem die Preise gestiegen sind.',
    long: 'Der Realzins zieht die Inflation vom Zins ab. Die genaue Rechnung ist (1 + Zins) geteilt durch (1 + Inflation), minus 1. Liegt die Inflation über dem Zins, sinkt die Kaufkraft, auch wenn auf dem Konto mehr Euro stehen.',
    ex: '2 % Zins und 5 % Inflation: Aus 100 € werden 102 €, die Preise sind aber stärker gestiegen.', rel: ['inflation', 'zins', 'kaufkraft'] },
  { id: 'notgroschen', n: 'Notgroschen', cat: 'Sparen',
    short: 'Geld, das du schnell brauchst und nicht an der Börse liegen hast.',
    long: 'Ein Notgroschen ist eine Rücklage für Reparatur, Jobwechsel oder eine kaputte Waschmaschine. Er gehört auf ein Konto, das du kurzfristig nutzen kannst. Eine feste Monatszahl ist eine Faustregel, kein Gesetz für deinen Fall.',
    ex: 'Die Miete nächsten Monat ist kein Notgroschen für die Börse, sondern Alltag.', rel: ['sparbuch', 'risiko'] },
  { id: 'anleihe', n: 'Anleihe', cat: 'Anleihen', aka: ['Anleihen'],
    short: 'Ein Kredit, den du einem Staat oder einer Firma gibst.',
    long: 'Mit einer Anleihe leihst du Geld. Dafür bekommst du vereinbarte Zahlungen und am Ende in der Regel den Nennwert zurück, wenn der Herausgeber zahlt. Der Kurs der Anleihe kann vorher steigen oder fallen.',
    ex: 'Du kaufst eine Staatsanleihe. Du bist Gläubiger, nicht Miteigentümer wie bei einer Aktie.', rel: ['zins', 'kurs', 'risiko'] },
  { id: 'zinsrisiko', n: 'Zinsänderungsrisiko', cat: 'Anleihen',
    short: 'Steigen die Marktzinsen, fallen oft die Kurse schon laufender Anleihen.',
    long: 'Eine alte Anleihe mit niedrigem Zins wird unattraktiver, wenn neue Anleihen mehr zahlen. Ihr Kurs sinkt dann, damit die Rendite zum Markt passt. Wer bis zum Ende hält und der Herausgeber zahlt, bekommt trotzdem die vereinbarten Zahlungen.',
    ex: 'Der Kupon bleibt 1 %, neue Anleihen bieten 3 %. Die alte Anleihe wird am Markt billiger.', rel: ['anleihe', 'zins', 'kurs'] },
  { id: 'thesaurierend', n: 'Thesaurierend', cat: 'Aktien und Fonds', aka: ['thesaurierend'],
    short: 'Der Fonds behält Erträge und legt sie wieder an.',
    long: 'Ein thesaurierender Fonds schüttet Dividenden nicht auf dein Konto aus, sondern investiert sie im Fonds. Ein ausschüttender Fonds zahlt sie aus. Auch ohne Auszahlung kann in Deutschland Steuer anfallen. Diese App rechnet keine Steuer.',
    ex: 'Dieselbe Firma steckt im Fonds. Einmal bleibt die Dividende drin, einmal kommt sie als Zahlung.', rel: ['etf', 'dividende'] },
  { id: 'vorzugsaktie', n: 'Vorzugsaktie', cat: 'Aktien und Fonds', aka: ['Vorzugsaktien'],
    short: 'Oft Vorrang bei der Dividende, oft ohne Stimmrecht.',
    long: 'Eine Vorzugsaktie ist eine andere Gattung als die Stammaktie. Häufig gibt es einen Vorrang bei der Dividende und kein Stimmrecht. Was wirklich gilt, steht in der Satzung der Firma, nicht allein im Wort Vorzug.',
    ex: 'Zwei Zeilen derselben Firma können verschiedene Rechte haben. Die ISIN zeigt, welche du kaufst.', rel: ['aktie', 'dividende'] },
  { id: 'aktiensplit', n: 'Aktiensplit', cat: 'Aktien und Fonds', aka: ['Split'],
    short: 'Mehr Stücke, kleinerer Preis, derselbe Anteil an der Firma.',
    long: 'Bei einem Split wird eine Aktie in mehrere aufgeteilt. Der Preis je Stück sinkt entsprechend. Dein Anteil an der Firma bleibt gleich. Ein Split macht die Firma nicht von allein mehr wert.',
    ex: 'Aus einer Aktie zu 100 € werden zwei zu 50 €. Du besitzt danach denselben Anteil.', rel: ['aktie', 'kurs'] },
  { id: 'aktienrueckkauf', n: 'Aktienrückkauf', cat: 'Aktien und Fonds', aka: ['Rückkauf'],
    short: 'Die Firma kauft eigene Aktien zurück.',
    long: 'Beim Rückkauf nimmt die Firma Aktien vom Markt. Werden sie eingezogen, gehört den übrigen Aktionären ein größerer Anteil. Das ist nicht dasselbe wie eine Dividende. Kauft die Firma zu einem hohen Preis, kann das die übrigen Aktionäre schlechter stellen.',
    ex: 'Es sind 100 Aktien da, die Firma zieht 10 ein. Auf jede verbleibende Aktie entfällt mehr von der Firma.', rel: ['aktie', 'dividende'] },
  { id: 'wechselkurs', n: 'Wechselkurs', cat: 'Grundlagen', aka: ['Wechselkurse'],
    short: 'Wie viele Einheiten einer Währung eine andere kostet.',
    long: 'Beim Paar EURUSD steht, wie viele US-Dollar ein Euro kostet. Steigt der Kurs, bekommst du mehr Dollar für einen Euro. Fällt er, bekommst du weniger. Der Kurs ist ein Marktpreis, keine feste Umrechnung für immer.',
    ex: 'EURUSD bei 1,10 heißt in dieser Schreibweise: 1 Euro entspricht 1,10 US-Dollar.', rel: ['kurs', 'waehrungsrisiko'] },
  { id: 'waehrungsrisiko', n: 'Währungsrisiko', cat: 'Risiko',
    short: 'Der Wert in Euro ändert sich, weil die Fremdwährung sich ändert.',
    long: 'Eine Aktie kann in Dollar gleich teuer bleiben und in Euro trotzdem weniger wert sein, wenn der Dollar fällt. Umgekehrt kann ein fallender Dollar-Kurs in Euro steigen. Das Währungsrisiko kommt zum Kursrisiko dazu.',
    ex: 'Der Kurs in Dollar bleibt 100. Der Dollar fällt gegen den Euro. Dein Euro-Wert sinkt.', rel: ['wechselkurs', 'risiko', 'kurs'] },
  { id: 'fomo', n: 'FOMO', full: 'Fear of missing out', cat: 'Verhalten',
    short: 'Die Angst, einen Anstieg zu verpassen.',
    long: 'FOMO ist der Drang, zu kaufen, weil andere schon gekauft haben und der Kurs gestiegen ist. Der bisherige Anstieg ist kein Beweis für den nächsten. Ein Plan vor dem Kauf ist ruhiger als eine Schlagzeile.',
    ex: 'Ein Coin hat sich verdoppelt. Du kaufst nur, weil du Angst hast, zu spät zu sein.', rel: ['panikverkauf', 'risiko'] },
  { id: 'bestaetigung', n: 'Bestätigungsfehler', cat: 'Verhalten',
    short: 'Du suchst nur Infos, die deine Meinung stützen.',
    long: 'Beim Bestätigungsfehler liest du vor allem, was du schon glaubst, und übergehst Gegenargumente. Eine Entscheidung wird dadurch nicht richtiger. Eine Quelle, die widerspricht, gehört mit auf den Tisch.',
    ex: 'Du willst die Aktie kaufen und öffnest nur Artikel, die sie loben.', rel: ['fomo', 'risiko'] },
  { id: 'einlagensicherung', n: 'Einlagensicherung', cat: 'Risiko',
    short: 'Schutz für Bankeinlagen, nicht für Kursverluste.',
    long: 'Die gesetzliche Einlagensicherung in der EU schützt berechtigte Einlagen in der Regel bis 100.000 € pro Person und Bank. Aktien, ETFs und Krypto sind keine Einlagen. Fällt ihr Kurs, ersetzt die Einlagensicherung diesen Verlust nicht.',
    ex: '50.000 € auf dem Girokonto und ein ETF über 50.000 € sind nicht dasselbe Risiko.', rel: ['depot', 'risiko', 'broker'] },
  { id: 'liquiditaet', n: 'Liquidität', cat: 'Risiko',
    short: 'Wie leicht du etwas zum nahen Preis kaufen oder verkaufen kannst.',
    long: 'Hohe Liquidität heißt: viele Käufer und Verkäufer, enger Abstand zwischen Kauf- und Verkaufskurs. Bei einem selten gehandelten Papier kann der letzte Kurs weit von dem Preis entfernt sein, den du jetzt bekommst.',
    ex: 'Eine große Aktie mit vielen Trades ist meist liquider als ein kaum gehandeltes Papier.', rel: ['kurs', 'spread', 'gebuehren'] },
  { id: 'spread', n: 'Spread', cat: 'Zahlen',
    short: 'Der Abstand zwischen dem besten Kauf- und Verkaufskurs.',
    long: 'Der Spread ist kein extra Kontoauszug. Du kaufst zum höheren Briefkurs und verkaufst zum niedrigeren Geldkurs. Je weiter beide auseinanderliegen, desto mehr kostet ein sofortiger Hin- und Her-Handel.',
    ex: 'Geld 10,00 €, Brief 10,20 €. Der Spread ist 0,20 €.', rel: ['liquiditaet', 'kurs', 'gebuehren'] },

  // ---- Ergänzt: Begriffe, die in Lektionen vorkommen und vorher nicht erklärt wurden ----
  { id: 'angebot', n: 'Angebot und Nachfrage', cat: 'Grundlagen',
    short: 'Wie viele etwas verkaufen wollen und wie viele es kaufen wollen.',
    long: 'Wollen mehr Leute kaufen als verkaufen, steigt der Preis. Wollen mehr verkaufen als kaufen, fällt er. So entstehen auch die Kurse an der Börse.',
    ex: 'Ein neues Sammelkärtchen wollen alle haben, aber es gibt nur wenige. Darum ist es teuer.', rel: ['boerse', 'kurs'] },
  { id: 'order', n: 'Order', cat: 'Grundlagen', aka: ['Orders'],
    short: 'Dein Auftrag an den Broker, etwas zu kaufen oder zu verkaufen.',
    long: 'Mit einer Order sagst du deinem Broker, was du kaufen oder verkaufen willst und zu welchen Bedingungen. Erst wenn sie ausgeführt ist, hast du wirklich gekauft oder verkauft. Es gibt verschiedene Arten, zum Beispiel die Marktorder und die Limitorder.',
    ex: 'Du gibst eine Order auf: 2 Aktien von Pixelwerk kaufen.', rel: ['marktorder', 'limitorder', 'broker'] },
  { id: 'marktorder', n: 'Marktorder', cat: 'Grundlagen',
    short: 'Kauft oder verkauft sofort zum nächsten Kurs.',
    long: 'Eine Marktorder wird so schnell wie möglich zum nächsten verfügbaren Kurs ausgeführt. Den genauen Preis kennst du vorher nicht. Springt der Kurs gerade, kann er deutlich anders sein als angezeigt.',
    ex: 'Pixelwerk steht bei 44 €. Mit einer Marktorder kaufst du sofort, ungefähr zu diesem Preis.', rel: ['order', 'limitorder', 'kurs'] },
  { id: 'limitorder', n: 'Limitorder', cat: 'Grundlagen', aka: ['Limit'],
    short: 'Kauft nur bis zu einem Höchstpreis oder verkauft nur ab einem Mindestpreis.',
    long: 'Bei einer Limitorder legst du eine Preisgrenze fest. Beim Kauf zahlst du höchstens diesen Preis, beim Verkauf bekommst du mindestens ihn. Wird die Grenze nie erreicht, passiert gar nichts.',
    ex: 'Du willst höchstens 40 € zahlen und setzt ein Limit von 40 €.', rel: ['order', 'marktorder'] },
  { id: 'handelsplatz', n: 'Handelsplatz', cat: 'Grundlagen', aka: ['Handelsplätze', 'Handelsplätzen', 'Xetra'],
    short: 'Ein Ort, an dem Wertpapiere gehandelt werden, zum Beispiel eine Börse.',
    long: 'Dieselbe Aktie kann an mehreren Handelsplätzen gehandelt werden, etwa auf Xetra in Frankfurt oder an der Börse in New York. Jeder Handelsplatz hat eigene Öffnungszeiten.',
    ex: 'Am Wochenende sind die meisten Aktien-Handelsplätze geschlossen.', rel: ['boerse', 'order', 'gap'] },
  { id: 'geldbrief', n: 'Geld- und Briefkurs', cat: 'Zahlen', aka: ['Geldkurs', 'Briefkurs'],
    short: 'Der Preis, den Käufer bieten, und der Preis, den Verkäufer verlangen.',
    long: 'Der Geldkurs ist, was Käufer gerade zahlen wollen. Der Briefkurs ist, was Verkäufer verlangen, er liegt etwas höher. Kaufst du sofort, zahlst du den Briefkurs, verkaufst du sofort, bekommst du den Geldkurs.',
    ex: 'Geld 10,00 €, Brief 10,20 €: Sofort kaufen kostet 10,20 €.', rel: ['spread', 'liquiditaet'] },
  { id: 'fonds', n: 'Fonds', cat: 'Aktien und Fonds',
    short: 'Ein Topf, in den viele Leute Geld geben, das gemeinsam angelegt wird.',
    long: 'Ein Fonds sammelt Geld von vielen Anlegern und kauft damit zum Beispiel viele Aktien oder Anleihen. Dir gehört ein Anteil am ganzen Topf. Ein ETF ist eine besondere Art von Fonds, die an der Börse gehandelt wird und meist einem Index folgt.',
    ex: 'Mit einem einzigen Fondsanteil bist du bei vielen Firmen gleichzeitig dabei.', rel: ['etf', 'aktivfonds', 'factsheet'] },
  { id: 'aktivfonds', n: 'Aktiver Fonds', cat: 'Aktien und Fonds', aka: ['aktiver Fonds', 'aktive Fonds', 'aktiven Fonds'],
    short: 'Ein Fonds, bei dem ein Team die Aktien aussucht.',
    long: 'Bei einem aktiven Fonds wählt ein Team aus, was gekauft und verkauft wird, um besser als ein Vergleichsindex zu sein. Das kostet meist mehr als ein ETF, der einfach einem Index folgt. Ob sich das lohnt, zeigt sich erst nach Abzug der Kosten.',
    ex: 'Ein aktiver Fonds mit höheren Kosten muss diesen Abstand jedes Jahr erst aufholen.', rel: ['passiv', 'etf', 'gebuehren'] },
  { id: 'ausschuettend', n: 'Ausschüttend', cat: 'Aktien und Fonds', aka: ['Ausschüttung'],
    short: 'Der Fonds zahlt seine Erträge an dich aus.',
    long: 'Ein ausschüttender Fonds überweist Dividenden und Zinsen, die er einnimmt, regelmäßig auf dein Konto. Das Gegenteil ist ein thesaurierender Fonds, der die Erträge im Fonds wieder anlegt.',
    ex: 'Dein ausschüttender ETF zahlt dir zum Beispiel ein paar Mal im Jahr etwas aufs Konto.', rel: ['thesaurierend', 'dividende', 'fonds'] },
  { id: 'factsheet', n: 'Factsheet', cat: 'Aktien und Fonds',
    short: 'Eine kurze Übersicht über einen Fonds.',
    long: 'Das Factsheet ist ein Blatt vom Anbieter eines Fonds. Dort stehen zum Beispiel die ISIN, der Index, die Kosten und die größten Firmen im Fonds. Achte auf das Datum, denn die Zahlen ändern sich.',
    ex: 'Im Factsheet eines Welt-ETFs siehst du, welche Länder drinstecken.', rel: ['fonds', 'isin', 'prospekt'] },
  { id: 'isin', n: 'ISIN', cat: 'Aktien und Fonds',
    short: 'Die eindeutige Nummer eines Wertpapiers.',
    long: 'Die ISIN ist eine Kennung aus zwölf Zeichen, wie eine Ausweisnummer für ein Wertpapier. Zwei Fonds mit ähnlichem Namen können verschiedene ISINs haben und sind dann verschiedene Produkte.',
    ex: 'Mit der ISIN findest du beim Broker genau den Fonds, den du meinst.', rel: ['factsheet', 'fonds'] },
  { id: 'prospekt', n: 'Prospekt', cat: 'Aktien und Fonds',
    short: 'Das ausführliche Regelwerk eines Fonds.',
    long: 'Im Prospekt stehen alle Regeln eines Fonds: was er kaufen darf, welche Kosten anfallen und welche Risiken es gibt. Er ist viel länger als das Factsheet. Widersprechen sich die beiden, gilt der Prospekt.',
    ex: 'Willst du genau wissen, was ein Fonds darf, schaust du in den Prospekt.', rel: ['factsheet', 'fonds'] },
  { id: 'msciworld', n: 'MSCI World', cat: 'Aktien und Fonds',
    short: 'Ein bekannter Index mit großen Firmen aus vielen Industrieländern.',
    long: 'Der MSCI World enthält weit über tausend große und mittelgroße Firmen aus rund 23 Industrieländern. Schwellenländer wie China oder Indien sind nicht dabei. Viele Welt-ETFs folgen diesem Index.',
    ex: 'Ein ETF auf den MSCI World kauft dir mit einem Anteil Firmen aus vielen Ländern.', rel: ['index', 'etf', 'sp500'] },
  { id: 'sp500', n: 'S&P 500', cat: 'Aktien und Fonds',
    short: 'Ein Index mit rund 500 großen US-Firmen.',
    long: 'Der S&P 500 bildet etwa 500 der größten börsennotierten Firmen in den USA ab. Große Firmen zählen darin stärker als kleine. Er gilt als Messlatte für den US-Aktienmarkt.',
    ex: 'Steigt der S&P 500, ist es den großen US-Firmen im Schnitt gut gegangen.', rel: ['index', 'etf', 'msciworld'] },
  { id: 'stammaktie', n: 'Stammaktie', cat: 'Aktien und Fonds', aka: ['Stammaktien'],
    short: 'Die normale Aktie mit Stimmrecht.',
    long: 'Mit einer Stammaktie darfst du meist bei der Hauptversammlung der Firma mit abstimmen. Manche Firmen haben zusätzlich Vorzugsaktien, die oft kein Stimmrecht, dafür aber Vorteile bei der Dividende haben.',
    ex: 'Eine Firma kann Stamm- und Vorzugsaktien mit verschiedenen Kursen haben.', rel: ['vorzugsaktie', 'aktie', 'dividende'] },
  { id: 'kupon', n: 'Kupon', cat: 'Anleihen',
    short: 'Die festen Zinszahlungen einer Anleihe.',
    long: 'Der Kupon ist der Zins, den der Herausgeber einer Anleihe regelmäßig zahlt, zum Beispiel 3 % im Jahr. Er ist im Vertrag festgelegt. Sicher ist er aber nur, wenn der Herausgeber auch zahlen kann.',
    ex: 'Eine Anleihe über 1.000 € mit 3 % Kupon zahlt 30 € im Jahr.', rel: ['anleihe', 'emittent', 'nennwert'] },
  { id: 'emittent', n: 'Emittent', cat: 'Anleihen', aka: ['Emittenten'],
    short: 'Wer eine Anleihe oder Aktie herausgibt.',
    long: 'Der Emittent ist ein Staat oder eine Firma, die sich mit einer Anleihe Geld leiht oder Aktien ausgibt. Bei einer Anleihe muss er den Kupon und am Ende den Nennwert zahlen. Kann er das nicht, ist das Geld ganz oder teilweise weg.',
    ex: 'Bei einer Bundesanleihe ist Deutschland der Emittent.', rel: ['anleihe', 'kupon', 'insolvenz'] },
  { id: 'nennwert', n: 'Nennwert', cat: 'Anleihen',
    short: 'Der Betrag, den du am Ende einer Anleihe zurückbekommen sollst.',
    long: 'Der Nennwert ist der Betrag, den der Emittent am Ende der Laufzeit zurückzahlen soll, zum Beispiel 1.000 €. Bis dahin kann der Kurs der Anleihe darüber oder darunter liegen.',
    ex: 'Du hältst die Anleihe bis zum Ende und bekommst die 1.000 € Nennwert zurück.', rel: ['anleihe', 'kupon', 'emittent'] },
  { id: 'branche', n: 'Branche', cat: 'Risiko', aka: ['Branchen'],
    short: 'Eine Gruppe von Firmen, die Ähnliches machen.',
    long: 'Autobauer, Banken oder Spielefirmen sind jeweils eine Branche. Hat eine ganze Branche Probleme, fallen oft alle Firmen darin zusammen. Darum streut man auch über verschiedene Branchen.',
    ex: 'Zehn Autobauer im Depot sind viele Firmen, aber nur eine Branche.', rel: ['streuung', 'risiko'] },
  { id: 'korrelation', n: 'Korrelation', cat: 'Risiko',
    short: 'Wie ähnlich sich zwei Kurse bewegen.',
    long: 'Korrelation beschreibt, ob zwei Werte meistens zusammen steigen und fallen oder sich unterschiedlich bewegen. Sie wird aus der Vergangenheit berechnet und ist keine Garantie. In Krisen fallen oft auch Werte zusammen, die sonst verschieden laufen.',
    ex: 'Zwei Sportartikel-Firmen bewegen sich oft ähnlich, eine Getränkefirma eher anders.', rel: ['streuung', 'risiko', 'rebalancing'] },
  { id: 'rebalancing', n: 'Rebalancing', cat: 'Risiko',
    short: 'Die Mischung im Depot wieder auf deinen Plan zurückstellen.',
    long: 'Steigt ein Teil deines Depots stark, verschiebt sich die Mischung. Beim Rebalancing verkaufst du etwas vom gestiegenen Teil und kaufst vom anderen nach, bis die Mischung wieder stimmt. Jeder Verkauf kann Gebühren kosten.',
    ex: 'Aus 80 zu 20 machst du wieder 70 zu 30, so wie du es geplant hattest.', rel: ['streuung', 'korrelation', 'gebuehren'] },
  { id: 'crash', n: 'Crash', cat: 'Risiko',
    short: 'Ein plötzlicher, starker Kurssturz.',
    long: 'Bei einem Crash fallen die Kurse vieler Aktien in kurzer Zeit stark, zum Beispiel im Frühjahr 2020. Solche Stürze gehören zur Börse dazu. Wer dann in Panik verkauft, macht den Verlust echt.',
    ex: 'Im Crash fällt auch ein gut gestreutes Depot, nur meist weniger als eine einzelne Aktie.', rel: ['panikverkauf', 'risiko', 'buchverlust'] },
  { id: 'insolvenz', n: 'Insolvenz', cat: 'Risiko', aka: ['Pleite', 'insolvent'],
    short: 'Wenn eine Firma oder Bank ihre Rechnungen nicht mehr zahlen kann.',
    long: 'Ist eine Firma insolvent, kann sie ihre Schulden nicht mehr bezahlen. Aktien der Firma können dann fast nichts mehr wert sein. Wertpapiere in deinem Depot gehören aber dir, nicht der Bank, auch wenn die Bank pleite geht.',
    ex: 'Geht eine Firma pleite, verlieren ihre Aktionäre oft fast alles.', rel: ['risiko', 'einlagensicherung', 'emittent'] },
  { id: 'umsatz', n: 'Umsatz', cat: 'Zahlen',
    short: 'Alles Geld, das eine Firma mit dem Verkauf ihrer Sachen einnimmt.',
    long: 'Der Umsatz ist die Summe aller Verkäufe in einem Zeitraum, bevor Kosten abgezogen werden. Eine Firma kann viel Umsatz und trotzdem Verlust machen, wenn die Kosten höher sind.',
    ex: 'Ein Café verkauft im Monat Kuchen und Kaffee für 20.000 €. Das ist sein Umsatz.', rel: ['gewinn', 'geschaeftsbericht'] },
  { id: 'gewinn', n: 'Gewinn', cat: 'Zahlen', aka: ['Gewinne'],
    short: 'Was übrig bleibt, wenn alle Kosten vom Umsatz abgezogen sind.',
    long: 'Der Gewinn ist der Umsatz minus alle Kosten, zum Beispiel für Personal, Miete und Material. Macht eine Firma dauerhaft Gewinn, kann sie wachsen oder Dividende zahlen. Sind die Kosten höher als der Umsatz, ist es ein Verlust.',
    ex: 'Das Café nimmt 20.000 € ein und hat 17.000 € Kosten. Der Gewinn ist 3.000 €.', rel: ['umsatz', 'kgv', 'dividende'] },
  { id: 'geschaeftsbericht', n: 'Geschäftsbericht', cat: 'Zahlen', aka: ['Geschäftsberichte', 'Jahresabschluss'],
    short: 'Der Jahresbericht einer Firma mit allen wichtigen Zahlen.',
    long: 'Im Geschäftsbericht stehen Umsatz, Gewinn, Schulden und was die Firma vorhat. Große Firmen müssen ihn regelmäßig veröffentlichen, und Prüfer schauen sich die Zahlen an. Vorhersagen darin bleiben trotzdem nur Vorhersagen.',
    ex: 'Im Geschäftsbericht siehst du, ob eine Firma im letzten Jahr Gewinn gemacht hat.', rel: ['umsatz', 'gewinn', 'bilanz'] },
  { id: 'bilanz', n: 'Bilanz', cat: 'Zahlen',
    short: 'Übersicht über Vermögen und Schulden einer Firma an einem Stichtag.',
    long: 'Die Bilanz zeigt an einem bestimmten Tag, was einer Firma gehört und was sie schuldet. Sie sagt nicht, wie viel die Firma in einem Jahr verdient hat, das steht in der Gewinnrechnung.',
    ex: 'Die Bilanz zum 31. Dezember zeigt Gebäude, Geld und Kredite der Firma.', rel: ['geschaeftsbericht', 'gewinn'] },
  { id: 'gap', n: 'Gap', cat: 'Charts',
    short: 'Ein Preissprung, während die Börse geschlossen war.',
    long: 'Schließt eine Aktie am Freitag bei 50 € und startet am Montag bei 46 €, entsteht eine Lücke im Chart. Dazwischen konntest du an dieser Börse nicht handeln. Solche Lücken entstehen oft nach Nachrichten am Wochenende.',
    ex: 'Nach schlechten Nachrichten am Sonntag öffnet die Aktie am Montag mit einem Gap nach unten.', rel: ['chart', 'handelsplatz'] },
  { id: 'rohstoff', n: 'Rohstoff', cat: 'Grundlagen', aka: ['Rohstoffe'],
    short: 'Ein Gut wie Gold, Öl oder Weizen.',
    long: 'Rohstoffe sind Dinge, die man abbaut oder anbaut. Sie zahlen keine Dividende und machen keinen Gewinn. Ihr Preis hängt davon ab, wie viel davon gebraucht wird und wie viel es gibt.',
    ex: 'Wird es im Winter sehr kalt, steigt oft der Preis für Heizöl.', rel: ['future', 'angebot'] },
  { id: 'future', n: 'Future', cat: 'Grundlagen', aka: ['Futures'],
    short: 'Ein Vertrag, etwas an einem späteren Tag zu einem festen Preis zu kaufen oder zu verkaufen.',
    long: 'Ein Future hat ein festes Enddatum. Mit Futures wird zum Beispiel auf den Ölpreis gesetzt, ohne dass jemand Öl im Keller hat. Läuft ein Future aus, muss man ihn gegen einen neuen tauschen, wenn man dabeibleiben will.',
    ex: 'Ein Öl-Future gilt bis zu einem bestimmten Tag im nächsten Monat.', rel: ['rohstoff'] },
  { id: 'krypto', n: 'Kryptowährung', cat: 'Krypto', aka: ['Krypto', 'Kryptowährungen', 'Coin', 'Coins'],
    short: 'Digitales Geld, das auf einer Blockchain läuft.',
    long: 'Kryptowährungen wie Bitcoin gibt es nur digital. Keine Bank und kein Staat steht dahinter, die Regeln stehen im Programm des Netzwerks. Ihre Preise schwanken oft sehr stark.',
    ex: 'Bitcoin und Ethereum sind die bekanntesten Kryptowährungen.', rel: ['bitcoin', 'blockchain', 'wallet'] },
  { id: 'bitcoin', n: 'Bitcoin', cat: 'Krypto',
    short: 'Die erste und bekannteste Kryptowährung.',
    long: 'Bitcoin gibt es seit 2009. Es kann nie mehr als 21 Millionen Bitcoin geben. Der Preis schwankt sehr stark, und hinter Bitcoin steht keine Firma, die Gewinn macht.',
    ex: 'Du kannst auch nur einen winzigen Teil eines Bitcoins besitzen.', rel: ['krypto', 'blockchain', 'wallet'] },
  { id: 'blockchain', n: 'Blockchain', cat: 'Krypto',
    short: 'Eine Liste aller Transaktionen, die viele Computer gemeinsam speichern.',
    long: 'Bei einer Blockchain werden Transaktionen in Blöcken gesammelt, und jeder Block hängt am vorherigen. Weil viele Computer die Liste speichern, lässt sich ein alter Eintrag kaum heimlich ändern. Bitcoin und Ethereum laufen auf eigenen Blockchains.',
    ex: 'Schickst du Bitcoin, steht diese Überweisung danach für alle sichtbar in der Blockchain.', rel: ['krypto', 'token', 'wallet'] },
  { id: 'wallet', n: 'Wallet', cat: 'Krypto', aka: ['Wallets'],
    short: 'Die digitale Geldbörse für deine Krypto-Schlüssel.',
    long: 'Eine Wallet speichert die Schlüssel, mit denen du über deine Kryptowährung verfügst. Die Münzen selbst stehen im Netzwerk. Wer deinen Schlüssel oder deine Wiederherstellungswörter kennt, kann dein Guthaben wegschicken.',
    ex: 'Verlierst du den Schlüssel deiner Wallet ohne Sicherung, kommst du nicht mehr an dein Guthaben.', rel: ['krypto', 'blockchain'] },
  { id: 'token', n: 'Token', cat: 'Krypto',
    short: 'Eine digitale Einheit auf einer Blockchain.',
    long: 'Ein Token ist ein Eintrag auf einer Blockchain, zum Beispiel auf Ethereum, und folgt den Regeln dieses Netzwerks. Ein bekannter Name auf einem Token beweist nicht, dass es das echte Projekt ist.',
    ex: 'Ein Token mit dem Namen einer bekannten Firma kann eine Fälschung sein.', rel: ['blockchain', 'krypto', 'stablecoin'] },
  { id: 'stablecoin', n: 'Stablecoin', cat: 'Krypto', aka: ['Stablecoins'],
    short: 'Eine Kryptowährung, die einen festen Wert halten soll, oft 1 Dollar.',
    long: 'Ein Stablecoin soll immer ungefähr so viel wert sein wie zum Beispiel 1 US-Dollar. Das ist ein Ziel, keine Garantie. Ob genug Geld dahintersteht, zeigt nur ein aktueller, geprüfter Bericht.',
    ex: 'Fällt ein Stablecoin auf 0,90 Dollar, hat er sein Ziel verfehlt.', rel: ['krypto', 'token'] },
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
