import type { Freshness } from './api';

// Display formatting (German). Values arrive from the server as decimal strings; numbers here are for display only.
const n = (v: string | number | null | undefined) => (v === null || v === undefined || v === '' ? NaN : Number(v));
const nf = new Map<string, Intl.NumberFormat>();
const fmtr = (key: string, o: Intl.NumberFormatOptions) => {
  if (!nf.has(key)) nf.set(key, new Intl.NumberFormat('de-DE', o));
  return nf.get(key)!;
};

// sign = Gewinn oder Verlust: mit Plus und immer auf Cent genau. Ohne sign zeigen winzige Kurse (Krypto) mehr Stellen.
export function money(v: string | number | null | undefined, cur = 'EUR', o: { sign?: boolean; dp?: number } = {}) {
  const x = n(v);
  if (!Number.isFinite(x)) return '–';
  const abs = Math.abs(x);
  let dp = o.dp ?? (o.sign ? 2 : undefined);
  if (dp === undefined) {
    if (!(abs > 0)) dp = 2;
    else if (abs < 0.0001) dp = Math.min(8, Math.ceil(-Math.log10(abs)) + 2);
    else if (abs < 2 && cur !== 'EUR') dp = 4;
    else dp = 2;
  }
  const shown = abs < 0.005 && dp === 2 ? 0 : x;
  let s: string;
  try {
    s = fmtr('c' + cur + dp, { style: 'currency', currency: cur, minimumFractionDigits: dp, maximumFractionDigits: dp }).format(shown);
  } catch {
    s = fmtr('n' + dp, { minimumFractionDigits: dp, maximumFractionDigits: dp }).format(shown) + '\u00A0' + cur;
  }
  return o.sign && shown > 0 ? '+' + s : s;
}

// fraction (0.0123) -> "+1,23 %"
export function pct(v: string | number | null | undefined, o: { sign?: boolean; fromPercent?: boolean } = {}) {
  let x = n(v);
  if (!Number.isFinite(x)) return '–';
  if (!o.fromPercent) x *= 100;
  const s = fmtr('p', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(x) + '\u00A0%';
  return (o.sign ?? true) && x > 0.004 ? '+' + s : s;
}

export function num(v: string | number | null | undefined, maxDp = 2) {
  const x = n(v);
  if (!Number.isFinite(x)) return '–';
  return fmtr('n' + maxDp, { maximumFractionDigits: maxDp }).format(x);
}

// Shares: up to 6 decimals, no trailing zeros
export const qty = (v: string | number | null | undefined) => num(v, 6);

export function compact(v: string | number | null | undefined, cur?: string) {
  const x = n(v);
  if (!Number.isFinite(x)) return '–';
  const unit = (d: number, s: string) => fmtr('k', { maximumFractionDigits: 2 }).format(x / d) + '\u00A0' + s;
  const t = Math.abs(x) >= 1e12 ? unit(1e12, 'Bio.') : Math.abs(x) >= 1e9 ? unit(1e9, 'Mrd.') : Math.abs(x) >= 1e6 ? unit(1e6, 'Mio.') : num(x, 0);
  return cur ? t + ' ' + (cur === 'EUR' ? '€' : cur === 'USD' ? '$' : cur) : t;
}

const two = (x: number) => String(x).padStart(2, '0');
export function stamp(ms: number | null | undefined, withSeconds = false) {
  if (!ms) return '–';
  const d = new Date(ms), now = new Date();
  const time = two(d.getHours()) + ':' + two(d.getMinutes()) + (withSeconds ? ':' + two(d.getSeconds()) : '');
  const sameDay = d.toDateString() === now.toDateString();
  return sameDay ? 'heute ' + time : two(d.getDate()) + '.' + two(d.getMonth() + 1) + '.' + (d.getFullYear() !== now.getFullYear() ? d.getFullYear() : '') + ' ' + time;
}
export const date = (ms: number) => { const d = new Date(ms); return two(d.getDate()) + '.' + two(d.getMonth() + 1) + '.' + d.getFullYear(); };

export function ago(ms: number) {
  const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (s < 60) return 'vor ' + s + ' s';
  if (s < 3600) return 'vor ' + Math.round(s / 60) + ' Min.';
  if (s < 86400) return 'vor ' + Math.round(s / 3600) + ' Std.';
  return 'vor ' + Math.round(s / 86400) + ' Tagen';
}

// "47:30:00" -> "47 Std. 30 Min."
export function duration(hms: string | null) {
  if (!hms) return '';
  const [h, m] = hms.split(':').map(Number);
  if (h >= 48) return Math.round(h / 24) + ' Tagen';
  if (h > 0) return h + ' Std. ' + m + ' Min.';
  return m + ' Min.';
}

export const FRESH: Record<Freshness, { label: string; hint: string }> = {
  realtime: { label: 'Echtzeit', hint: 'Der Kurs ist höchstens 2 Minuten alt.' },
  delayed: { label: 'Verzögert', hint: 'Der Kurs ist einige Minuten alt. Viele kostenlose Datenquellen zeigen Kurse verzögert an.' },
  stale: { label: 'Veraltet', hint: 'Die Börse ist offen, aber der letzte Kurs ist älter als 20 Minuten.' },
  closed: { label: 'Börse zu', hint: 'Die Börse ist gerade geschlossen. Angezeigt wird der letzte Kurs.' },
};

export const TYPE_DE: Record<string, string> = {
  'Common Stock': 'Aktie', ETF: 'ETF', 'American Depositary Receipt': 'ADR', 'Depositary Receipt': 'Hinterlegungsschein', 'Preferred Stock': 'Vorzugsaktie', Crypto: 'Krypto',
  ETN: 'ETN', ETV: 'ETV', Fund: 'Fonds', Warrant: 'Optionsschein', Right: 'Bezugsrecht', Bond: 'Anleihe', Unit: 'Unit', 'Structured Product': 'Strukturiertes Produkt',
  Basket: 'Korb', 'Liquidating Trust': 'Abwicklungstrust', 'Agency Bond': 'Agency-Anleihe', 'Equity Linked Bond': 'Aktienanleihe', 'Currency Pair': 'Devisenpaar', Index: 'Index',
};

export const sign = (v: string | number | null | undefined) => (n(v) > 0 ? 1 : n(v) < 0 ? -1 : 0);

export function uuid() {
  const c: any = globalThis.crypto;
  if (c?.randomUUID) return c.randomUUID() as string;
  const h = '0123456789abcdef';
  let s = '';
  for (let i = 0; i < 32; i++) s += h[Math.floor(Math.random() * 16)];
  return s.slice(0, 8) + '-' + s.slice(8, 12) + '-4' + s.slice(13, 16) + '-a' + s.slice(17, 20) + '-' + s.slice(20, 32);
}
