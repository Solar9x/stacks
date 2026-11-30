import type { LiveQuote } from './chartSeries';

export function readFrame(raw: string): LiveQuote | null {
  let body: any;
  try { body = JSON.parse(raw); } catch { return null; }
  const data = body?.data ?? body;
  const kline = data?.k;
  if (kline && typeof kline.c === 'string' && Number(kline.t) > 0) {
    return { price: kline.c, asOf: Number(data.E) || Number(kline.T) || Date.now(), bucket: Number(kline.t), open: kline.o, high: kline.h, low: kline.l, volume: kline.v ?? null };
  }
  if (data?.e === '24hrMiniTicker' && typeof data.c === 'string') {
    return { price: data.c, asOf: Number(data.E) || Date.now() };
  }
  return null;
}
