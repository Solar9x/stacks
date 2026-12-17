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
    long: 'An der Börse treffen sich Käufer und Verkäufer. Der Preis entsteht aus Angebot und Nachfrage. Du gehst nicht selbst dorthin, sondern kaufst über ein Depot bei einer Bank oder App.',
    ex: 'Wollen viele Leute dieselbe Aktie haben, steigt ihr Preis an der Börse.', rel: ['kurs', 'depot', 'broker'] },
  { id: 'depot', n: 'Depot', cat: 'Grundlagen',
    short: 'Das Konto für deine Aktien.',
    long: 'Im Depot liegen deine Aktien und ETFs, so wie Geld auf einem Konto liegt. Ein echtes Depot bekommst du bei einer Bank oder App. In divito übst du mit Spielgeld.',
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
    short: 'Ein Teil vom Gewinn, den eine Firma an alle mit ihren Aktien auszahlt.',
    long: 'Manche Firmen verteilen einen Teil ihres Gewinns an alle, denen Aktien von ihnen gehören. Das ist die Dividende. Nicht jede Firma zahlt eine, und sie kann auch gekürzt werden.',
    ex: 'Coca-Cola zahlt regelmäßig Dividende. Spotify zahlt keine.', rel: ['aktie', 'kursgewinn', 'rendite'] },
  { id: 'etf', n: 'ETF', full: 'Exchange Traded Fund', cat: 'Aktien und Fonds',
    short: 'Ein Paket aus vielen Aktien, das du mit einem Kauf bekommst.',
    long: 'Ein ETF ist ein Paket aus vielen Aktien, das du mit einem einzigen Kauf bekommst. Meist stecken viele Firmen aus aller Welt darin. So verteilst du dein Geld ganz leicht auf viele Firmen.',
    ex: 'Ein Welt-ETF enthält Firmen aus vielen Ländern. Die Streuung ist schon eingebaut.', rel: ['streuung', 'index', 'sparplan'] },
  { id: 'index', n: 'Index', cat: 'Aktien und Fonds', aka: ['Indizes'],
    short: 'Eine Zahl, die zeigt, wie es vielen Firmen zusammen geht.',
    long: 'Ein Index fasst viele Aktien zu einer Zahl zusammen, wie ein Thermometer für die Börse. Große Firmen zählen darin meist mehr als kleine. Bekannt sind zum Beispiel der DAX für Deutschland und der S&P 500 für die USA.',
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
    long: 'Ein Kurs mit hoher Schwankung kann an einem Tag stark steigen oder fallen. Große, bekannte Firmen schwanken oft weniger als junge. Mehr Schwankung bedeutet mehr Chancen, aber auch mehr Risiko.',
    ex: 'Bitcoin schwankt meist viel stärker als die Aktie von Coca-Cola.', rel: ['risiko', 'chart'] },
  { id: 'panikverkauf', n: 'Panikverkauf', cat: 'Risiko', aka: ['Panikverkäufe'],
    short: 'Aus Angst verkaufen, wenn die Kurse fallen.',
    long: 'Wenn alle Angst haben, verkaufen viele gleichzeitig. Das drückt die Kurse weiter. Wer dabei verkauft, macht sein Minus endgültig und ist bei einer Erholung nicht mehr dabei.',
    ex: 'Dein Depot fällt um 20 % und du verkaufst alles. Danach erholt sich der Markt, doch du bist nicht mehr dabei.', rel: ['buchverlust', 'streuung'] },
  { id: 'buchverlust', n: 'Buchverlust', cat: 'Risiko', aka: ['Verlust auf dem Papier'],
    short: 'Ein Minus, das erst endgültig wird, wenn du verkaufst.',
    long: 'Fällt der Kurs, ist dein Depot weniger wert, aber du hast noch nichts verkauft. Erst beim Verkauf wird das Minus endgültig. Ob sich der Kurs wieder erholt, weiß niemand sicher.',
    ex: 'Du hast für 100 € gekauft und die Aktie steht bei 80 €. Solange du sie behältst, ist das ein Buchverlust.', rel: ['panikverkauf'] },

  // ---- Zahlen ----
  { id: 'kursgewinn', n: 'Kursgewinn', cat: 'Zahlen', aka: ['Kursverlust'],
    short: 'Das Plus, wenn du teurer verkaufst, als du gekauft hast.',
    long: 'Kaufst du eine Aktie für 50 € und verkaufst sie für 60 €, ist dein Kursgewinn 10 €. Er entsteht nur, wenn der Preis steigt. Verkaufst du günstiger, hast du einen Kursverlust.',
    ex: 'Kaufpreis 50 €, Verkaufspreis 60 €: Kursgewinn 10 €.', rel: ['dividende', 'rendite'] },
  { id: 'rendite', n: 'Rendite', cat: 'Zahlen', aka: ['Renditen'],
    short: 'Wie viel Plus oder Minus dein Geld gemacht hat, in Prozent.',
    long: 'Teile den Gewinn durch das Geld, mit dem du gestartet bist. Aus 100 € werden 110 €: Das sind 10 % Rendite. Kursgewinn und Dividende zählen beide dazu.',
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
    short: 'Zeigt, wie teuer eine Firma im Vergleich zu ihrem Gewinn ist.',
    long: 'Du teilst den Preis der ganzen Firma durch ihren Gewinn im Jahr. Die Zahl sagt dir, wie viele Jahresgewinne du bezahlst. Ein hohes KGV heißt oft: Viele erwarten, dass der Gewinn stark wächst. Es ist nur ein Hinweis, nie die ganze Wahrheit.',
    ex: 'Ein Limo-Stand kostet 200 € und macht 10 € Gewinn im Jahr: Das KGV ist 20.', rel: ['kurs', 'aktie'] },
  { id: 'gebuehren', n: 'Gebühren', cat: 'Zahlen', aka: ['Gebühr'],
    short: 'Was dich Kaufen, Verkaufen oder ein ETF kostet.',
    long: 'Broker und ETFs verlangen oft kleine Gebühren. Über viele Jahre können sie dein Ergebnis spürbar drücken. Darum lohnt sich ein Vergleich, bevor du startest.',
    ex: '2 € Gebühr bei jedem Sparplan-Kauf von 25 € sind fast 8 %. Das ist viel.', rel: ['broker', 'sparplan'] },

  // ---- Charts ----
  { id: 'chart', n: 'Chart', cat: 'Charts', aka: ['Charts'],
    short: 'Eine Grafik, die den Kurs im Zeitverlauf zeigt.',
    long: 'Unten läuft die Zeit, an der Seite steht der Preis. Steigt die Linie, wird die Aktie teurer. Mit Charts erkennst du Trends und Schwankungen. Sie zeigen aber nur die Vergangenheit, nicht die Zukunft.',
    ex: 'Im Tab Märkte siehst du echte Kurse als Linie. Das ist ein Chart.', rel: ['trend', 'kerzenchart', 'volatilitaet'] },
  { id: 'trend', n: 'Trend', cat: 'Charts', aka: ['Aufwärtstrend', 'Abwärtstrend'],
    short: 'Die Richtung, in die ein Kurs über längere Zeit läuft.',
    long: 'Geht der Kurs über Wochen oder Monate nach oben, ist das ein Aufwärtstrend. Geht er nach unten, ist es ein Abwärtstrend. Kleine Zacken dazwischen sind normal. Ein Trend kann jederzeit drehen.',
    ex: 'Ein Kurs, der seit Monaten klettert, hat einen Aufwärtstrend.', rel: ['chart', 'volatilitaet'] },
  { id: 'kerzenchart', n: 'Kerzen-Chart', cat: 'Charts', aka: ['Kerzenchart', 'Kerze'],
    short: 'Ein Chart, bei dem jede Kerze für einen Zeitraum steht, zum Beispiel einen Tag.',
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
    short: 'Zins minus Inflation: was dir wirklich bleibt.',
    long: 'Dein Geld wächst durch Zinsen, aber auch die Preise steigen. Zieh die Inflation vom Zins ab, dann siehst du ungefähr, ob du dir am Ende mehr oder weniger kaufen kannst.',
    ex: '2 % Zinsen minus 5 % Inflation: Der Realzins ist etwa −3 %.', rel: ['inflation', 'zins', 'kaufkraft'] },
  { id: 'notgroschen', n: 'Notgroschen', cat: 'Sparen',
    short: 'Geld für Überraschungen, an das du sofort rankommst.',
    long: 'Der Notgroschen ist deine Rücklage, falls plötzlich etwas kaputtgeht. Er liegt auf dem Konto und nicht an der Börse, denn dort könnte er gerade im Minus sein, wenn du ihn brauchst. Wie viel reicht, hängt von deinem Leben ab.',
    ex: 'Dein Handy-Display ist kaputt, die Reparatur kostet 90 €.', rel: ['sparbuch', 'risiko'] },
  { id: 'anleihe', n: 'Anleihe', cat: 'Anleihen', aka: ['Anleihen'],
    short: 'Du leihst einem Staat oder einer Firma Geld und bekommst Zinsen.',
    long: 'Bei einer Anleihe verleihst du dein Geld. Du bekommst jedes Jahr Zinsen und am Ende dein Geld zurück, wenn der Staat oder die Firma zahlen kann. Bis dahin kann der Kurs der Anleihe steigen oder fallen.',
    ex: 'Du leihst 1.000 € für 5 Jahre zu 3 % Zinsen und bekommst jedes Jahr 30 €.', rel: ['zins', 'kurs', 'risiko'] },
  { id: 'zinsrisiko', n: 'Zinsänderungsrisiko', cat: 'Anleihen',
    short: 'Steigen die Zinsen, fallen die Kurse alter Anleihen.',
    long: 'Gibt es neue Anleihen mit höheren Zinsen, will kaum noch jemand die alten zum vollen Preis. Ihr Kurs fällt. Wartest du bis zum Ende, bekommst du dein geliehenes Geld trotzdem zurück, wenn der Staat oder die Firma zahlen kann.',
    ex: 'Deine Anleihe zahlt 1 %, neue zahlen 3 %. Beim Verkauf bekommst du jetzt weniger.', rel: ['anleihe', 'zins', 'kurs'] },
  { id: 'thesaurierend', n: 'Thesaurierend', cat: 'Aktien und Fonds', aka: ['thesaurierend'],
    short: 'Der ETF behält die Dividenden und legt sie neu an.',
    long: 'Ein thesaurierender ETF zahlt dir nichts aufs Konto. Er kauft von den Dividenden neue Aktien, dadurch wird dein Anteil mehr wert. So arbeitet der Zinseszins von allein. Das Gegenteil heißt ausschüttend.',
    ex: 'Wie beim Apfelbaum: Die Äpfel werden nicht gegessen, daraus wachsen neue Bäume.', rel: ['etf', 'dividende'] },
  { id: 'vorzugsaktie', n: 'Vorzugsaktie', cat: 'Aktien und Fonds', aka: ['Vorzugsaktien'],
    short: 'Eine Aktie, meist ohne Stimme, dafür oft mit mehr Dividende.',
    long: 'Manche Firmen haben zwei Arten von Aktien. Mit der Vorzugsaktie darfst du meist nicht mitstimmen, bekommst dafür aber oft etwas mehr Dividende. Mit der Stammaktie darfst du mitstimmen.',
    ex: 'Eine Firma hat beide Arten, und jede hat ihren eigenen Kurs.', rel: ['aktie', 'dividende'] },
  { id: 'aktiensplit', n: 'Aktiensplit', cat: 'Aktien und Fonds', aka: ['Split'],
    short: 'Mehr Stücke, kleinerer Preis, derselbe Anteil an der Firma.',
    long: 'Bei einem Split wird eine Aktie in mehrere aufgeteilt. Der Preis je Stück sinkt entsprechend, dein Anteil an der Firma bleibt gleich. Das ist wie eine Pizza, die in mehr Stücke geschnitten wird.',
    ex: 'Aus 1 Aktie zu 100 € werden 2 zu je 50 €. Zusammen sind es wieder 100 €.', rel: ['aktie', 'kurs'] },
  { id: 'aktienrueckkauf', n: 'Aktienrückkauf', cat: 'Aktien und Fonds', aka: ['Rückkauf'],
    short: 'Die Firma kauft eigene Aktien zurück, danach gibt es weniger davon.',
    long: 'Eine Firma kann mit ihrem Gewinn eigene Aktien zurückkaufen und streichen. Danach gibt es weniger Stücke, und dein Anteil wird größer. Geld aufs Konto bekommst du dabei nicht. Kauft die Firma viel zu teuer, ist das schlecht für alle, die dabeibleiben.',
    ex: 'Dir gehören 10 von 100 Aktien. Die Firma streicht 50 andere, jetzt hast du 10 von 50.', rel: ['aktie', 'dividende'] },
  { id: 'wechselkurs', n: 'Wechselkurs', cat: 'Grundlagen', aka: ['Wechselkurse'],
    short: 'Wie viel eine Währung in einer anderen wert ist.',
    long: 'Steht der Euro bei 1,10, bekommst du für 1 € genau 1,10 Dollar. Steigt der Kurs, ist der Euro stärker und du bekommst mehr Dollar. Fällt er, bekommst du weniger.',
    ex: 'Bei 1,10 bekommst du für 100 € Urlaubsgeld 110 Dollar.', rel: ['kurs', 'waehrungsrisiko'] },
  { id: 'waehrungsrisiko', n: 'Währungsrisiko', cat: 'Risiko',
    short: 'Deine Aktie wird mehr oder weniger wert, nur weil sich der Wechselkurs ändert.',
    long: 'US-Aktien werden in Dollar gehandelt, du rechnest in Euro. Wird der Dollar schwächer, ist deine Aktie in Euro weniger wert, auch wenn ihr Kurs gleich bleibt. Wird der Dollar stärker, ist sie mehr wert.',
    ex: 'Eine Aktie kostet weiter 100 Dollar. Früher waren das 100 €, jetzt sind es nur noch 90 €.', rel: ['wechselkurs', 'risiko', 'kurs'] },
  { id: 'fomo', n: 'FOMO', full: 'Fear of missing out', cat: 'Verhalten',
    short: 'Die Angst, etwas zu verpassen.',
    long: 'Alle reden von einer Aktie, die stark gestiegen ist, und du willst sofort kaufen. Aber dieser Anstieg ist schon passiert. Ob es weitergeht, weiß niemand. Schreib dir vorher auf, warum du kaufen willst.',
    ex: 'Du kaufst nur, weil deine ganze Klasse davon redet.', rel: ['panikverkauf', 'risiko'] },
  { id: 'bestaetigung', n: 'Bestätigungsfehler', cat: 'Verhalten',
    short: 'Du hörst nur auf das, was zu deiner Meinung passt.',
    long: 'Du liest vor allem, was deine Meinung bestätigt, und überspringst die Kritik. Richtiger wird deine Meinung dadurch nicht. Such deshalb absichtlich auch nach Gründen dagegen.',
    ex: 'Du findest eine Aktie toll und öffnest nur Videos, die sie loben.', rel: ['fomo', 'risiko'] },
  { id: 'einlagensicherung', n: 'Einlagensicherung', cat: 'Risiko',
    short: 'Schützt dein Geld auf dem Konto, wenn eine Bank pleitegeht.',
    long: 'In der EU ist Geld auf dem Konto gesetzlich bis 100.000 € pro Person und Bank geschützt. Für Aktien, ETFs und Krypto gilt das nicht: Fällt ihr Kurs, ersetzt dir das niemand.',
    ex: 'Deine Bank geht pleite, auf dem Konto lagen 500 €. Die bekommst du ersetzt.', rel: ['depot', 'risiko', 'broker'] },
  { id: 'liquiditaet', n: 'Liquidität', cat: 'Risiko',
    short: 'Wie leicht du etwas kaufen oder wieder loswerden kannst.',
    long: 'Gibt es viele Käufer und Verkäufer, wirst du deine Aktie schnell wieder los. Handelt sie kaum jemand, musst du warten oder billiger verkaufen.',
    ex: 'Eine beliebte Sammelkarte wirst du sofort los, für eine unbekannte suchst du lange.', rel: ['kurs', 'spread', 'gebuehren'] },
  { id: 'spread', n: 'Spread', cat: 'Zahlen',
    short: 'Die Lücke zwischen Kaufpreis und Verkaufspreis.',
    long: 'Kaufst du eine Aktie sofort, zahlst du etwas mehr, als du beim sofortigen Verkaufen bekommst. Diese Lücke ist der Spread. Bei großen, bekannten Firmen ist er meist winzig, bei selten gehandelten Aktien oft groß.',
    ex: 'Kaufen kostet 10,20 €, Verkaufen bringt 10,00 €. Der Spread ist 0,20 €.', rel: ['liquiditaet', 'kurs', 'gebuehren'] },

  // ---- Ergänzt: Begriffe, die in Lektionen vorkommen und vorher nicht erklärt wurden ----
  { id: 'angebot', n: 'Angebot und Nachfrage', cat: 'Grundlagen',
    short: 'Wie viele etwas verkaufen wollen und wie viele es kaufen wollen.',
    long: 'Wollen mehr Leute kaufen als verkaufen, steigt der Preis. Wollen mehr verkaufen als kaufen, fällt er. So entstehen auch die Kurse an der Börse.',
    ex: 'Ein neues Sammelkärtchen wollen alle haben, aber es gibt nur wenige. Darum ist es teuer.', rel: ['boerse', 'kurs'] },
  { id: 'order', n: 'Order', cat: 'Grundlagen', aka: ['Orders'],
    short: 'Dein Auftrag, etwas zu kaufen oder zu verkaufen.',
    long: 'Mit einer Order sagst du deiner Bank oder App, was du kaufen oder verkaufen willst. Erst wenn sie ausgeführt ist, hast du wirklich gekauft oder verkauft. Es gibt verschiedene Arten, zum Beispiel die Marktorder und die Limitorder.',
    ex: 'Du gibst eine Order auf: 2 Aktien von Pixelwerk kaufen.', rel: ['marktorder', 'limitorder', 'broker'] },
  { id: 'marktorder', n: 'Marktorder', cat: 'Grundlagen',
    short: 'Kauft oder verkauft sofort zum nächsten Kurs.',
    long: 'Eine Marktorder wird so schnell wie möglich ausgeführt, zum nächsten Kurs, den es gibt. Den genauen Preis kennst du vorher nicht. Springt der Kurs gerade, kann er anders sein als angezeigt.',
    ex: 'Pixelwerk steht bei 44 €. Mit einer Marktorder kaufst du sofort, ungefähr zu diesem Preis.', rel: ['order', 'limitorder', 'kurs'] },
  { id: 'limitorder', n: 'Limitorder', cat: 'Grundlagen', aka: ['Limit'],
    short: 'Ein Auftrag mit Preisgrenze: nur zu deinem Preis oder besser.',
    long: 'Bei einer Limitorder legst du eine Preisgrenze fest. Beim Kauf zahlst du höchstens diesen Preis, beim Verkauf bekommst du mindestens ihn. Wird die Grenze nie erreicht, passiert gar nichts.',
    ex: 'Du willst höchstens 40 € zahlen und setzt ein Limit von 40 €.', rel: ['order', 'marktorder'] },
  { id: 'handelsplatz', n: 'Handelsplatz', cat: 'Grundlagen', aka: ['Handelsplätze', 'Handelsplätzen', 'Xetra'],
    short: 'Ein Ort, an dem Aktien gehandelt werden, zum Beispiel eine Börse.',
    long: 'Dieselbe Aktie kann an mehreren Handelsplätzen gehandelt werden, etwa auf Xetra in Frankfurt oder an der Börse in New York. Jeder Handelsplatz hat eigene Öffnungszeiten.',
    ex: 'Am Wochenende sind die meisten Handelsplätze für Aktien zu.', rel: ['boerse', 'order', 'gap'] },
  { id: 'geldbrief', n: 'Geld- und Briefkurs', cat: 'Zahlen', aka: ['Geldkurs', 'Briefkurs'],
    short: 'Geldkurs: was Käufer bieten. Briefkurs: was Verkäufer verlangen.',
    long: 'Das sind zwei Fachwörter für zwei Preise zur selben Zeit. Kaufst du sofort, zahlst du den höheren Briefkurs. Verkaufst du sofort, bekommst du den niedrigeren Geldkurs. Die Lücke dazwischen ist der Spread.',
    ex: 'Geld 10,00 €, Brief 10,20 €: Sofort kaufen kostet 10,20 €.', rel: ['spread', 'liquiditaet'] },
  { id: 'fonds', n: 'Fonds', cat: 'Aktien und Fonds',
    short: 'Ein Topf, in den viele Leute Geld geben, das gemeinsam angelegt wird.',
    long: 'Ein Fonds sammelt Geld von vielen Leuten und kauft damit zum Beispiel viele Aktien. Dir gehört ein Anteil am ganzen Topf. Auch ein ETF ist ein Fonds: Er wird an der Börse gehandelt und folgt meist einem Index.',
    ex: 'Mit einem einzigen Fondsanteil bist du bei vielen Firmen gleichzeitig dabei.', rel: ['etf', 'aktivfonds', 'factsheet'] },
  { id: 'aktivfonds', n: 'Aktiver Fonds', cat: 'Aktien und Fonds', aka: ['aktiver Fonds', 'aktive Fonds', 'aktiven Fonds'],
    short: 'Ein Fonds, bei dem ein Team die Aktien aussucht.',
    long: 'Ein Team wählt aus, was gekauft und verkauft wird, und will besser sein als der Markt. Das kostet meist mehr als ein ETF, der einfach einer Liste folgt. Viele aktive Fonds holen diese Kosten auf Dauer nicht wieder rein.',
    ex: 'Ein aktiver Fonds kostet 15 € im Jahr, ein ETF nur 2 €. Den Abstand muss das Team erst aufholen.', rel: ['passiv', 'etf', 'gebuehren'] },
  { id: 'ausschuettend', n: 'Ausschüttend', cat: 'Aktien und Fonds', aka: ['Ausschüttung'],
    short: 'Der ETF zahlt die Dividenden an dich aus.',
    long: 'Ein ausschüttender ETF überweist dir die Dividenden der Firmen aufs Konto. Du kannst das Geld ausgeben oder wieder anlegen. Das Gegenteil heißt thesaurierend: Da bleibt das Geld im ETF.',
    ex: 'Dein ausschüttender ETF zahlt dir zum Beispiel ein paar Mal im Jahr etwas aufs Konto.', rel: ['thesaurierend', 'dividende', 'fonds'] },
  { id: 'factsheet', n: 'Factsheet', cat: 'Aktien und Fonds',
    short: 'Der Steckbrief eines Fonds.',
    long: 'Auf diesem kurzen Blatt vom Anbieter steht, was im Fonds steckt, was er kostet und welche Firmen am größten sind. Achte auf das Datum, denn die Zahlen ändern sich.',
    ex: 'Im Factsheet eines Welt-ETFs siehst du, welche Länder drinstecken.', rel: ['fonds', 'isin', 'prospekt'] },
  { id: 'isin', n: 'ISIN', cat: 'Aktien und Fonds',
    short: 'Die Ausweisnummer einer Aktie oder eines Fonds.',
    long: 'Die ISIN hat zwölf Zeichen, und jede gibt es nur einmal. Viele Fonds heißen fast gleich. Mit der ISIN findest du trotzdem genau den richtigen.',
    ex: 'Du gibst die ISIN in die Suche ein und siehst genau den ETF, den du meinst.', rel: ['factsheet', 'fonds'] },
  { id: 'prospekt', n: 'Prospekt', cat: 'Aktien und Fonds',
    short: 'Das ausführliche Regelwerk eines Fonds.',
    long: 'Im Prospekt stehen alle Regeln eines Fonds: was er kaufen darf, welche Kosten anfallen und welche Risiken es gibt. Er ist viel länger als das Factsheet. Widersprechen sich die beiden, gilt der Prospekt.',
    ex: 'Willst du genau wissen, was ein Fonds darf, schaust du in den Prospekt.', rel: ['factsheet', 'fonds'] },
  { id: 'msciworld', n: 'MSCI World', cat: 'Aktien und Fonds',
    short: 'Ein Index mit großen Firmen aus vielen Industrieländern.',
    long: 'Der MSCI World enthält über tausend große Firmen aus rund 23 Industrieländern. Länder wie China oder Indien sind nicht dabei. Viele Welt-ETFs folgen diesem Index.',
    ex: 'Ein ETF auf den MSCI World kauft dir mit einem Anteil Firmen aus vielen Ländern.', rel: ['index', 'etf', 'sp500'] },
  { id: 'sp500', n: 'S&P 500', cat: 'Aktien und Fonds',
    short: 'Ein Index mit rund 500 großen US-Firmen.',
    long: 'Der S&P 500 zeigt, wie es rund 500 großen Firmen in den USA zusammen geht. Große Firmen zählen darin mehr als kleine. An ihm liest man oft ab, wie die Börse in den USA läuft.',
    ex: 'Steigt der S&P 500, ist es den großen US-Firmen zusammen gut gegangen.', rel: ['index', 'etf', 'msciworld'] },
  { id: 'stammaktie', n: 'Stammaktie', cat: 'Aktien und Fonds', aka: ['Stammaktien'],
    short: 'Die normale Aktie, mit der du mitstimmen darfst.',
    long: 'Mit einer Stammaktie darfst du bei Abstimmungen der Firma meist mitmachen. Manche Firmen haben zusätzlich Vorzugsaktien: meist ohne Stimme, dafür oft mit etwas mehr Dividende.',
    ex: 'Eine Firma kann Stamm- und Vorzugsaktien mit verschiedenen Kursen haben.', rel: ['vorzugsaktie', 'aktie', 'dividende'] },
  { id: 'kupon', n: 'Kupon', cat: 'Anleihen',
    short: 'Das Fachwort für die Zinsen einer Anleihe.',
    long: 'Kupon heißen die Zinsen, die du mit einer Anleihe regelmäßig bekommst, zum Beispiel 3 % im Jahr. Die Höhe steht von Anfang an fest. Sicher ist das Geld aber nur, wenn der Staat oder die Firma auch zahlen kann.',
    ex: 'Eine Anleihe über 1.000 € mit 3 % Kupon zahlt 30 € im Jahr.', rel: ['anleihe', 'emittent', 'nennwert'] },
  { id: 'emittent', n: 'Emittent', cat: 'Anleihen', aka: ['Emittenten'],
    short: 'Der Staat oder die Firma, die sich mit einer Anleihe Geld leiht.',
    long: 'Emittent heißt, wer eine Anleihe oder Aktie herausgibt. Bei einer Anleihe muss er die Zinsen zahlen und am Ende das Geld zurückgeben. Kann er das nicht, ist dein Geld ganz oder teilweise weg.',
    ex: 'Bei einer Bundesanleihe ist Deutschland der Emittent.', rel: ['anleihe', 'kupon', 'insolvenz'] },
  { id: 'nennwert', n: 'Nennwert', cat: 'Anleihen',
    short: 'Der Betrag, den du am Ende einer Anleihe zurückbekommen sollst.',
    long: 'Hast du 1.000 € verliehen, ist der Nennwert 1.000 €. So viel soll am Ende zurückkommen. Bis dahin kann der Kurs der Anleihe höher oder niedriger sein.',
    ex: 'Du wartest bis zum Ende und bekommst die 1.000 € Nennwert zurück.', rel: ['anleihe', 'kupon', 'emittent'] },
  { id: 'branche', n: 'Branche', cat: 'Risiko', aka: ['Branchen'],
    short: 'Eine Gruppe von Firmen, die Ähnliches machen.',
    long: 'Autobauer, Banken oder Spielefirmen sind jeweils eine Branche. Hat eine ganze Branche Probleme, fallen oft alle Firmen darin zusammen. Darum streut man auch über verschiedene Branchen.',
    ex: 'Zehn Autobauer im Depot sind viele Firmen, aber nur eine Branche.', rel: ['streuung', 'risiko'] },
  { id: 'korrelation', n: 'Korrelation', cat: 'Risiko',
    short: 'Wie ähnlich sich zwei Kurse bewegen.',
    long: 'Manche Kurse steigen und fallen fast immer zusammen, andere laufen verschieden. Genau das beschreibt die Korrelation. Sie wird aus der Vergangenheit berechnet und ist keine Garantie. In Krisen fallen oft auch Aktien zusammen, die sonst verschieden laufen.',
    ex: 'Zwei Autofirmen bewegen sich oft ähnlich, eine Getränkefirma eher anders.', rel: ['streuung', 'risiko', 'rebalancing'] },
  { id: 'rebalancing', n: 'Rebalancing', cat: 'Risiko',
    short: 'Die Mischung im Depot wieder auf deinen Plan zurückstellen.',
    long: 'Steigt ein Teil deines Depots stark, verschiebt sich die Mischung. Beim Rebalancing verkaufst du etwas vom gestiegenen Teil und kaufst vom anderen nach, bis die Mischung wieder stimmt. Jeder Verkauf kann Gebühren kosten.',
    ex: 'Aus 80 zu 20 machst du wieder 70 zu 30, so wie du es geplant hattest.', rel: ['streuung', 'korrelation', 'gebuehren'] },
  { id: 'crash', n: 'Crash', cat: 'Risiko',
    short: 'Ein plötzlicher, starker Kurssturz.',
    long: 'Bei einem Crash fallen die Kurse vieler Aktien in kurzer Zeit stark, zum Beispiel im Frühjahr 2020. Solche Stürze gehören zur Börse dazu. Wer dann in Panik verkauft, macht sein Minus endgültig.',
    ex: 'Im Crash fällt auch ein gut gestreutes Depot, nur meist weniger als eine einzelne Aktie.', rel: ['panikverkauf', 'risiko', 'buchverlust'] },
  { id: 'insolvenz', n: 'Insolvenz', cat: 'Risiko', aka: ['Pleite', 'insolvent'],
    short: 'Fachwort für pleite: Eine Firma oder Bank kann nicht mehr zahlen.',
    long: 'Ist eine Firma insolvent, kann sie ihre Schulden nicht mehr bezahlen. Ihre Aktien sind dann oft fast nichts mehr wert. Geht deine Bank pleite, gehören die Aktien in deinem Depot trotzdem dir.',
    ex: 'Geht eine Firma pleite, verlieren alle mit ihren Aktien oft fast alles.', rel: ['risiko', 'einlagensicherung', 'emittent'] },
  { id: 'umsatz', n: 'Umsatz', cat: 'Zahlen',
    short: 'Alles Geld, das eine Firma mit dem Verkaufen einnimmt.',
    long: 'Der Umsatz ist die Summe aller Verkäufe in einem Zeitraum, bevor Kosten abgezogen werden. Eine Firma kann viel Umsatz und trotzdem Verlust machen, wenn die Kosten höher sind.',
    ex: 'Ein Café verkauft im Monat Kuchen und Kaffee für 20.000 €. Das ist sein Umsatz.', rel: ['gewinn', 'geschaeftsbericht'] },
  { id: 'gewinn', n: 'Gewinn', cat: 'Zahlen', aka: ['Gewinne'],
    short: 'Was übrig bleibt, wenn alle Kosten vom Umsatz abgezogen sind.',
    long: 'Der Gewinn ist der Umsatz minus alle Kosten, zum Beispiel für Personal, Miete und Material. Macht eine Firma dauerhaft Gewinn, kann sie wachsen oder Dividende zahlen. Sind die Kosten höher als der Umsatz, ist es ein Verlust.',
    ex: 'Das Café nimmt 20.000 € ein und hat 17.000 € Kosten. Der Gewinn ist 3.000 €.', rel: ['umsatz', 'kgv', 'dividende'] },
  { id: 'geschaeftsbericht', n: 'Geschäftsbericht', cat: 'Zahlen', aka: ['Geschäftsberichte', 'Jahresabschluss'],
    short: 'Das Zeugnis einer Firma über das ganze Jahr.',
    long: 'Darin stehen Umsatz, Gewinn, Schulden und was die Firma vorhat. Große Firmen an der Börse müssen ihn jedes Jahr zeigen, und Prüfer schauen sich die Zahlen an. Pläne für die Zukunft bleiben trotzdem nur Pläne.',
    ex: 'Im Geschäftsbericht siehst du, ob eine Firma im letzten Jahr Gewinn gemacht hat.', rel: ['umsatz', 'gewinn', 'bilanz'] },
  { id: 'bilanz', n: 'Bilanz', cat: 'Zahlen',
    short: 'Was einer Firma an einem Tag gehört und was sie schuldet.',
    long: 'Die Bilanz ist wie ein Foto: Sie zeigt Besitz und Schulden einer Firma an einem einzigen Tag. Wie viel die Firma im ganzen Jahr verdient hat, siehst du am Gewinn.',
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
    short: 'Ein Vertrag, etwas später zu einem festen Preis zu kaufen oder zu verkaufen.',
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
    short: 'Ein Kassenbuch, das viele Computer gemeinsam führen.',
    long: 'In der Blockchain steht jede Zahlung. Neue Zahlungen kommen in einen Block, und jeder Block hängt am vorherigen. Weil viele Computer dieselbe Liste haben, lässt sich ein alter Eintrag kaum heimlich ändern.',
    ex: 'Schickst du Bitcoin, steht diese Zahlung danach für alle sichtbar in der Blockchain.', rel: ['krypto', 'token', 'wallet'] },
  { id: 'wallet', n: 'Wallet', cat: 'Krypto', aka: ['Wallets'],
    short: 'Eine App oder ein Gerät für deinen geheimen Krypto-Schlüssel.',
    long: 'Die Coins selbst stehen in der Blockchain. In der Wallet liegt der geheime Schlüssel, mit dem du sie verschicken kannst. Wer ihn kennt, kann alles wegschicken. Gib ihn darum nie weiter.',
    ex: 'Verlierst du den Schlüssel und hast keine Sicherung, kommst du nie wieder an deine Coins.', rel: ['krypto', 'blockchain'] },
  { id: 'token', n: 'Token', cat: 'Krypto',
    short: 'Ein Coin, den jemand auf einer Blockchain erstellt hat, die es schon gibt.',
    long: 'Ein Token nutzt eine vorhandene Blockchain, zum Beispiel die von Ethereum. Jeder kann einen erstellen und ihm einen bekannten Namen geben. Der Name allein beweist also nichts.',
    ex: 'Ein Token mit dem Namen einer bekannten Firma kann eine Fälschung sein.', rel: ['blockchain', 'krypto', 'stablecoin'] },
  { id: 'stablecoin', n: 'Stablecoin', cat: 'Krypto', aka: ['Stablecoins'],
    short: 'Ein Coin, der immer gleich viel wert sein soll, meist 1 Dollar.',
    long: 'Ein Stablecoin soll immer ungefähr so viel wert sein wie zum Beispiel 1 Dollar. Das ist ein Ziel, keine Garantie. Ob genug echtes Geld dahinterliegt, zeigt nur ein aktueller, geprüfter Bericht.',
    ex: 'Fällt ein Stablecoin auf 0,90 Dollar, hat er sein Ziel verfehlt.', rel: ['krypto', 'token'] },
  // ---- Ergänzt: Wörter aus den Kapiteln 5, 6 und 9 ----
  { id: 'dax', n: 'DAX', cat: 'Aktien und Fonds',
    short: 'Ein Index mit 40 großen Firmen aus Deutschland.',
    long: 'Der DAX zeigt, wie es 40 großen deutschen Firmen zusammen geht. In den Nachrichten hörst du ihn fast jeden Tag. Kaufen kannst du ihn nicht direkt, aber es gibt ETFs, die ihm folgen.',
    ex: 'Steigt der DAX, sind die großen deutschen Firmen zusammen mehr wert.', rel: ['index', 'etf', 'msciworld'] },
  { id: 'boersenwert', n: 'Börsenwert', cat: 'Zahlen', aka: ['Marktkapitalisierung'],
    short: 'Was alle Aktien einer Firma zusammen kosten.',
    long: 'Nimm den Kurs mal die Anzahl aller Aktien, dann hast du den Börsenwert. So siehst du, wie groß eine Firma an der Börse ist. Der Kurs einer einzelnen Aktie verrät dir das nicht.',
    ex: '1.000 Aktien zu je 5 €: Der Börsenwert ist 5.000 €.', rel: ['kurs', 'aktie', 'kgv'] },
  { id: 'tagesgeld', n: 'Tagesgeld', cat: 'Sparen', aka: ['Tagesgeldkonto'],
    short: 'Ein Konto mit Zinsen, von dem du jederzeit Geld holen kannst.',
    long: 'Auf dem Tagesgeldkonto schwankt dein Geld nicht, und du kommst schnell ran. Die Zinsen können sich aber jederzeit ändern und liegen oft unter der Inflation. Es passt gut für den Notgroschen.',
    ex: 'Dein Notgroschen liegt auf dem Tagesgeld: Er bringt ein paar Zinsen und ist sofort da.', rel: ['zins', 'notgroschen', 'sparbuch'] },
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
