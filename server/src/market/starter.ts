// Die feste Liste für die App ohne Konto (Lokal-Modus). Nur diese Werte gibt der Server ohne Anmeldung heraus.
// Alle liegen an US-Börsen oder sind Krypto, weil der jetzige Datentarif nur diese mit Charts liefert.
// Dieselbe Liste steht in der App unter src/lib/realMarket.ts.
export const STARTER_KEYS = [
  'AAPL:NASDAQ',
  'SONY:NYSE',
  'NKE:NYSE',
  'SPOT:NYSE',
  'KO:NYSE',
  'MCD:NYSE',
  'DIS:NYSE',
  'NFLX:NASDAQ',
  'NVDA:NASDAQ',
  'TSLA:NASDAQ',
  'GOOGL:NASDAQ',
  'SAP:NYSE',
  'VOO:NYSE ARCA',
  'URTH:NYSE ARCA',
  'BTC:CRYPTO',
] as const;

const SET = new Set<string>(STARTER_KEYS);
export const isStarter = (key: string) => SET.has(key);

// Für diese Werte hat die Logo-Datenbank kein geprüftes Logo. Der Server holt dann das Icon
// von LogoAPI (dieselbe Quelle wie im Logo-Abgleich), prüft es und gibt nur die Bytes weiter.
export const STARTER_LOGO_FALLBACK: Record<string, string> = {
  'SONY:NYSE': 'https://logoapi.sh/icon/sony.com.svg',
  'NKE:NYSE': 'https://logoapi.sh/icon/nike.com.svg',
  'SPOT:NYSE': 'https://logoapi.sh/icon/spotify.com.svg',
};

// Ohne Anmeldung nur diese Zeiträume, damit der Zwischenspeicher wenige Einträge hat.
export const STARTER_RANGES = ['1M', '6M', '1Y'] as const;
