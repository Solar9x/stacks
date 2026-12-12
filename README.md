# Divito

Divito ist eine Lern-App für Jugendliche: kurze Lektionen zu Geld und Börse, und danach ein Depot mit Spielgeld. Es wird kein echtes Geld bewegt. Kurse kommen von echten Marktdaten. Die App ist kein Anlageberater.

Eine Codebasis für Web, iOS und Android (Expo). Die Website läuft als statischer Export auf Vercel, die API als Vercel Function.

## Lokal starten

Node.js 22.

```bash
npm install
npm --prefix server install
copy .env.example .env
```

In `.env` die Werte eintragen. Die Datei bleibt lokal und wird nicht committed.

Zwei Prozesse:

```bash
npm run server
npm run web
```

Die API liest `PORT` (Standard 8787). Die App liest `EXPO_PUBLIC_API_URL` und muss auf dieselbe Adresse zeigen.

Tests:

```bash
npm test
```

## Umgebungsvariablen

Alle Namen stehen in `.env.example`. Auf Vercel dieselben Variablen im Projekt setzen, nicht in den Code schreiben.

Öffentlich im App-Bundle, weil der Browser sie braucht:

- `EXPO_PUBLIC_API_URL`
- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `EXPO_PUBLIC_DEV_MODE` (nur `1`, wenn der Entwicklerbereich ohne die versteckte Tippfolge sichtbar sein soll)

Nur auf dem Server. Nie mit `EXPO_PUBLIC_` beginnen:

- `SUPABASE_SERVICE_ROLE_KEY`
- `RESEND_API_KEY`
- `MASSIVE_API_KEY`, `TWELVE_DATA_API_KEY`, `FINNHUB_API_KEY`
- `SESSION_SECRET`
- `DEV_PASSWORD`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`

`DEV_PASSWORD` schaltet `POST /api/dev/unlock` frei. Ohne gesetzten Wert bleibt der Entwicklermodus zu.
