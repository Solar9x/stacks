# divito – Projektwissen für Claude

## Was ist divito?
Lern-App für Finanzbildung (Aktien und Börse) für Jugendliche von 12 bis 18 Jahren, wie Duolingo, nur für Geld.
Lernpfad mit 13 Kapiteln und 46 Lektionen plus Übungsdepot mit Spielgeld. Leitsatz: „Geld kann man lernen.“

## Technik
- React Native mit Expo und Expo Router. Versionen: siehe package.json.
- Starten: `npx expo start -c`. Test auf dem iPhone mit Expo Go, Web-Version auf Vercel (divito.vercel.app).
- Lokal-Modus: Die App läuft ohne Konto und Server (src/lib/localMode.ts, LOCAL_MODE). Der Lernstand liegt in AsyncStorage (src/lib/localApi.ts).
- Lektionen: src/components/Lessons.ts (Format steht oben in der Datei) und src/content/extraLessons.ts, src/content/moreLessons.ts.
- Kapitel, Schatztruhen, Boss-Fights und Freischalten: src/lib/chapters.ts.
- Depot (Szenarien, simulierte Kurse, vereinfachte Kursdarstellung): src/lib/market.ts, src/components/Depot.tsx.
- Weitere: src/lib/shop.ts (Shop), src/lib/hearts.ts (Leben), src/lib/feedback.ts (Farben, Töne), src/components/Extras.tsx (Mehr, Einstellungen, Entwickler-Modus).
- server/ ist für das spätere divito Plus (Konten, Echtzeit-Kurse) und im Lokal-Modus aus.

## Regeln
- Keine Emojis in der App. Nur Vektor-Icons (Ionicons oder Lucide).
- Schrift Nunito. Dunkles Design mit Lime-Akzent, der helle Modus muss immer mitlaufen.
- Einfache Sprache, du-Form. Keine Anlageberatung, keine Gewinnversprechen.
- Münzen gibt es nur durch Lernen, nie für echtes Geld.
- Der gespeicherte Lernstand der Nutzer darf durch Änderungen nicht verloren gehen.
- Lektion und Depot hängen zusammen: Wo es passt, verweist eine Lektion auf die passende Übung im Depot.
- Nach Änderungen: `npx tsc --noEmit` ausführen und nur neue Fehler beheben. Danach kurz auf Deutsch erklären, was sich geändert hat und wie man es testet.
