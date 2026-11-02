// Curated starter instruments shown on the markets screen. Only identity and a short description live here;
// every price, chart and statistic is fetched live from the data provider.
// Exchange names are exactly as Twelve Data lists them (verified with /symbol_search).
export type Curated = { key: string; name: string; group: 'popular' | 'etf' | 'germany'; about: string };

export const UNIVERSE: Curated[] = [
  { key: 'AAPL:NASDAQ', name: 'Apple', group: 'popular', about: 'Baut iPhones, Macs und iPads und verdient zusätzlich mit Diensten wie dem App Store und iCloud.' },
  { key: 'MSFT:NASDAQ', name: 'Microsoft', group: 'popular', about: 'Entwickelt Windows, Office und die Cloud Azure. Gehört auch die Xbox und Minecraft.' },
  { key: 'NVDA:NASDAQ', name: 'NVIDIA', group: 'popular', about: 'Entwickelt Grafikchips für Gaming-PCs und Rechenzentren, die für Künstliche Intelligenz genutzt werden.' },
  { key: 'AMZN:NASDAQ', name: 'Amazon', group: 'popular', about: 'Betreibt einen der größten Online-Shops der Welt und mit AWS einen großen Cloud-Anbieter.' },
  { key: 'GOOGL:NASDAQ', name: 'Alphabet (Google)', group: 'popular', about: 'Mutterkonzern von Google und YouTube. Verdient vor allem mit Werbung.' },
  { key: 'TSLA:NASDAQ', name: 'Tesla', group: 'popular', about: 'Baut Elektroautos und Batteriespeicher. Der Kurs schwankt oft stark.' },
  { key: 'NFLX:NASDAQ', name: 'Netflix', group: 'popular', about: 'Streaming-Dienst für Filme und Serien. Verdient mit monatlichen Abos.' },
  { key: 'DIS:NYSE', name: 'Disney', group: 'popular', about: 'Filme, Freizeitparks und Disney+. Dazu gehören Marvel, Pixar und Star Wars.' },
  { key: 'KO:NYSE', name: 'Coca-Cola', group: 'popular', about: 'Getränkekonzern mit Marken wie Coca-Cola, Fanta und Sprite. Zahlt seit Jahrzehnten Dividende.' },
  { key: 'NKE:NYSE', name: 'Nike', group: 'popular', about: 'Sportschuhe, Sportkleidung und Ausrüstung für Sportler weltweit.' },
  { key: 'MCD:NYSE', name: "McDonald's", group: 'popular', about: 'Die größte Fast-Food-Kette der Welt. Viele Restaurants gehören Franchise-Partnern.' },
  { key: 'SPOT:NYSE', name: 'Spotify', group: 'popular', about: 'Musik- und Podcast-Streaming. Verdient mit Abos und Werbung.' },
  { key: 'RBLX:NYSE', name: 'Roblox', group: 'popular', about: 'Online-Spieleplattform, auf der Nutzer eigene Spiele bauen und spielen.' },
  { key: 'SONY:NYSE', name: 'Sony', group: 'popular', about: 'Japanischer Konzern hinter PlayStation, Kameras, Musik und Filmen. Gehandelt als ADR in New York.' },
  { key: 'TTWO:NASDAQ', name: 'Take-Two', group: 'popular', about: 'Videospiel-Verlag hinter GTA und NBA 2K.' },

  { key: 'SPY:NYSE', name: 'S&P 500 ETF (SPDR)', group: 'etf', about: 'ETF auf den S&P 500: die 500 großen US-Firmen in einem Paket.' },
  { key: 'QQQ:NASDAQ', name: 'Nasdaq-100 ETF (Invesco)', group: 'etf', about: 'ETF auf die 100 größten Firmen der Technologiebörse Nasdaq (ohne Banken).' },
  { key: 'URTH:NYSE', name: 'MSCI World ETF (iShares)', group: 'etf', about: 'ETF auf rund 1.400 große Firmen aus 23 Industrieländern.' },
  { key: 'VT:NYSE', name: 'Total World ETF (Vanguard)', group: 'etf', about: 'ETF auf fast alle börsennotierten Firmen der Welt, auch aus Schwellenländern.' },

  { key: 'SAP:NYSE', name: 'SAP (ADR)', group: 'germany', about: 'Größter Softwarekonzern Europas aus Walldorf. Hier das in New York gehandelte ADR.' },
  { key: 'SAP:XETR', name: 'SAP', group: 'germany', about: 'Größter Softwarekonzern Europas aus Walldorf, gehandelt auf XETRA in Euro.' },
  { key: 'ADS:XETR', name: 'adidas', group: 'germany', about: 'Sportartikelhersteller aus Herzogenaurach, gehandelt auf XETRA.' },
  { key: 'BMW:XETR', name: 'BMW', group: 'germany', about: 'Autohersteller aus München mit den Marken BMW, MINI und Rolls-Royce.' },
  { key: 'SIE:XETR', name: 'Siemens', group: 'germany', about: 'Technologiekonzern für Industrie-Automatisierung, Züge und Gebäudetechnik.' },
  { key: 'EXS1:XETR', name: 'DAX ETF (iShares)', group: 'germany', about: 'ETF auf den DAX: die 40 größten börsennotierten Firmen Deutschlands.' },
  { key: 'EUNL:XETR', name: 'MSCI World ETF (iShares, Euro)', group: 'germany', about: 'In Deutschland sehr beliebter Welt-ETF, gehandelt auf XETRA in Euro.' },
];

export const curated = (key: string) => UNIVERSE.find((u) => u.key === key) ?? null;
