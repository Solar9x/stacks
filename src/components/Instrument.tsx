'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Extras';
import { SpringPressable as Tap } from './Spring';
import { MarketChart } from './MarketChart';
import { OrderSheet } from './OrderSheet';
import { AssetLogo, Btn, Change, FreshBadge, Loading, Notice, Section, Segmented, Disclaimer } from './ui';
import { LESSONS } from './Lessons';
import { C, feedback, onStyles } from '../lib/feedback';
import { lift } from '../lib/surface';
import { api, ApiError, enc, type History, type Instrument as Inst, type KnowledgeView, type LearnResult, type NewsItem, type Order, type OrderHistory, type Portfolio, type QuoteResult, type ServerConfig } from '../lib/api';
import { ago, compact, date, FRESH, money, pct, qty as fq, TYPE_DE } from '../lib/format';
import { openMarketStream, type StreamStatus } from '../lib/marketStream';
import type { LiveQuote } from '../lib/chartSeries';

type Interval = '1m' | '5m' | '15m' | '1h' | '4h' | '1D' | '1W';
const INTERVALS: [Interval, string][] = [['1m', '1m'], ['5m', '5m'], ['15m', '15m'], ['1h', '1h'], ['4h', '4h'], ['1D', '1D'], ['1W', '1W']];
const INTERVAL_DE: Record<Interval, string> = { '1m': '1-Minuten-Kerzen', '5m': '5-Minuten-Kerzen', '15m': '15-Minuten-Kerzen', '1h': 'Stundenkerzen', '4h': '4-Stunden-Kerzen', '1D': 'Tageskerzen', '1W': 'Wochenkerzen' };
const two = (x: number) => String(x).padStart(2, '0');
const timeFmt = (r: Interval) => (t: number) => {
  const d = new Date(t);
  if (r === '1D' || r === '1W') return two(d.getDate()) + '.' + two(d.getMonth() + 1) + '.' + String(d.getFullYear()).slice(2);
  if (r === '1m' || r === '5m' || r === '15m') return two(d.getHours()) + ':' + two(d.getMinutes());
  return two(d.getDate()) + '.' + two(d.getMonth() + 1) + '. ' + two(d.getHours()) + ':' + two(d.getMinutes());
};

// Auf ein Wertpapier passende Lektionen: verbindet echtes Handeln mit dem Lernpfad
const lessonsFor = (type: string | null) => (type === 'Crypto' ? ['blockchain', 'kryptorisiko', 'quellen'] : type === 'ETF' ? ['factsheet', 'etf', 'index'] : ['aktie', 'chart', 'risiko']).map((id) => LESSONS.find((l) => l.id === id)).filter(Boolean) as typeof LESSONS;

export function InstrumentScreen({ k, cfg, portfolio, onBack, onTraded, onLearn, onEvents, onReload }: {
  k: string; cfg: ServerConfig; portfolio: Portfolio | null; onBack: () => void;
  onTraded: (r: LearnResult) => void; onLearn: (lessonId: string) => void; onEvents: (r: LearnResult) => void; onReload: () => void;
}) {
  const [inst, setInst] = useState<(Inst & { fx: { rate: string } | null }) | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [interval, setCandleInterval] = useState<Interval>('1D');
  const [mode, setMode] = useState<'line' | 'candles'>('candles');
  const [hist, setHist] = useState<{ r: Interval; h: History | null; err: string | null } | null>(null);
  const [tick, setTick] = useState<LiveQuote | null>(null);
  const [stream, setStream] = useState<StreamStatus>('off');
  const [retry, setRetry] = useState(0);
  const [scrub, setScrub] = useState<{ t: number; c: number } | null>(null);
  const [news, setNews] = useState<{ available: boolean; items: NewsItem[] } | null>(null);
  const [know, setKnow] = useState<KnowledgeView | null>(null);
  const [knowErr, setKnowErr] = useState(false);
  const [ticket, setTicket] = useState<'buy' | 'sell' | null>(null);
  const [watched, setWatched] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [levels, setLevels] = useState<{ takeProfit: string | null; stopLoss: string | null } | null>(null);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const r = await api<Inst & { fx: { rate: string } | null }>('GET', '/api/market/instrument/' + enc(k));
      setInst(r); setWatched(r.watched);
      api<KnowledgeView>('GET', '/api/knowledge/' + enc(k)).then((view) => { setKnow(view); setKnowErr(false); }).catch(() => setKnowErr(true));
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  }, [k]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setLevels(null); }, [k]);
  useEffect(() => {
    let live = true;
    api<OrderHistory>('GET', '/api/orders?key=' + enc(k)).then((r) => { if (live) setOrders(r.orders); }).catch(() => { if (live) setOrders([]); });
    return () => { live = false; };
  }, [k, portfolio?.asOf]);
  useEffect(() => {
    let live = true;
    setHist((h) => (h && h.r === interval ? h : null));
    api<History>('GET', '/api/market/history/' + enc(k) + '?interval=' + interval)
      .then((h) => live && setHist({ r: interval, h, err: null }))
      .catch((e) => live && setHist({ r: interval, h: null, err: e instanceof ApiError ? e.message : String(e) }));
    return () => { live = false; };
  }, [k, interval, retry]);
  useEffect(() => {
    let live = true;
    const pull = () => {
      api<{ quotes: Record<string, QuoteResult> }>('GET', '/api/market/quotes?keys=' + enc(k))
        .then((r) => {
          const next = r.quotes?.[k];
          if (!live || !next?.ok) return;
          setTick((prev) => (prev && prev.asOf > next.quote.asOf ? prev : { price: next.quote.price, asOf: next.quote.asOf, bucket: prev?.bucket, open: prev?.open, high: prev?.high, low: prev?.low, volume: prev?.volume }));
        })
        .catch(() => {});
    };
    const id = setInterval(pull, 20_000);
    return () => { live = false; clearInterval(id); };
  }, [k]);
  useEffect(() => openMarketStream(k, interval, (next) => {
    setTick((prev) => {
      if (next.bucket) return next;
      if (!prev) return next;
      const price = Number(next.price);
      const prevHigh = Number(prev.high);
      const prevLow = Number(prev.low);
      const high = Math.max(Number.isFinite(prevHigh) ? prevHigh : price, price);
      const low = Math.min(Number.isFinite(prevLow) ? prevLow : price, price);
      return { ...prev, price: next.price, asOf: next.asOf, high: String(high), low: String(low) };
    });
  }, setStream), [k, interval]);
  useEffect(() => {
    api<{ available: boolean; items: NewsItem[] }>('GET', '/api/market/news/' + enc(k)).then(setNews).catch(() => setNews({ available: false, items: [] }));
  }, [k]);

  const toggleWatch = async () => {
    feedback.tap();
    const next = !watched;
    setWatched(next);
    try {
      if (next) onEvents(await api<LearnResult>('PUT', '/api/watchlist/' + enc(k), { name: inst?.name ?? inst?.profile?.name ?? undefined }));
      else await api('DELETE', '/api/watchlist/' + enc(k));
    } catch {
      setWatched(!next);
    }
  };

  const [sym, venue] = k.split(':');
  const q = inst?.quote.ok ? inst.quote : null;
  const cur = q?.quote.currency ?? 'USD';
  const name = inst?.name || q?.quote.name || inst?.profile?.name || sym;
  const type = q?.quote.type ?? inst?.catalog?.instrumentType ?? inst?.universe?.type ?? null;
  const holding = portfolio?.holdings.find((h) => h.key === k) ?? null;
  const takeProfit = levels?.takeProfit ?? holding?.takeProfit ?? null;
  const stopLoss = levels?.stopLoss ?? holding?.stopLoss ?? null;
  const trades = orders.filter((o) => o.status === 'filled' && o.filledAt && o.fillPrice).map((o) => ({ id: o.id, side: o.side, time: o.filledAt as number, price: o.fillPrice as string }));
  const chartLevels = holding ? { avg: holding.avgPrice, takeProfit, stopLoss, quantity: holding.quantity } : null;
  const candles = hist?.r === interval ? hist.h?.candles ?? [] : [];
  const firstC = candles[0] ? +candles[0].c : null, lastC = candles.length ? +candles[candles.length - 1].c : null;
  const periodPct = firstC && lastC ? String(((lastC - firstC) / firstC) * 100) : null;
  const periodAbs = firstC !== null && lastC !== null ? lastC - firstC : null;
  const live = tick && q && tick.asOf >= q.quote.asOf ? tick : q ? { price: q.quote.price, asOf: q.quote.asOf } : null;
  const fxRate = inst?.fx ? +inst.fx.rate : null;
  const shownTopics = (inst?.catalog?.topics ?? []).filter((topic) => !((topic.id === 'index' && inst?.catalog?.identity.some((row) => row.label === 'Vergleichsindex')) || (topic.id === 'domicile' && inst?.catalog?.identity.some((row) => row.label === 'Domizil'))));

  return (
    <>
      <View style={i.top}>
        <Tap onPress={onBack} style={i.back} accessibilityLabel="Zurück"><Ionicons name="chevron-back" size={26} color={C.ink} /></Tap>
        <View style={{ flex: 1 }} />
        <Tap onPress={toggleWatch} style={i.back} accessibilityLabel={watched ? 'Von Merkliste entfernen' : 'Auf Merkliste setzen'}>
          <Ionicons name={watched ? 'bookmark' : 'bookmark-outline'} size={22} color={watched ? C.green : C.ink} />
        </Tap>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14 }}>
        <AssetLogo logo={inst?.logo} symbol={sym} category={type === 'ETF' ? 'fund' : type === 'Crypto' ? 'crypto' : undefined} size={50} />
        <View style={{ flex: 1 }}>
          <Text style={i.name} numberOfLines={2}>{name}</Text>
          <Text style={i.sub}>{[sym, q?.quote.exchange ?? venue, (type && TYPE_DE[type]) || type].filter((part, idx, all) => part && all.indexOf(part) === idx).join(' · ')}</Text>
        </View>
      </View>

      {err && <Notice tone="bad" icon="cloud-offline" title="Konnte nicht geladen werden" action={{ t: 'Nochmal versuchen', go: load }}>{err}</Notice>}
      {!inst && !err && <Loading h={260} />}

      {inst && !inst.quote.ok && (
        <Notice tone={inst.quote.code === 'plan_restricted' ? 'warn' : 'bad'} icon="pulse" title={inst.quote.code === 'plan_restricted' ? 'Kurs für diese Börse nicht verfügbar' : inst.quote.code === 'not_configured' ? 'Kursdaten nicht eingerichtet' : 'Kein aktueller Kurs'}>
          {inst.quote.code === 'plan_restricted' ? 'Der aktuelle Datentarif umfasst diese Börse nicht. Ohne echten Kurs kann hier nicht gehandelt werden.' : inst.quote.message}
        </Notice>
      )}

      {q && (
        <View style={i.card}>
          <Text style={i.price}>{money(scrub ? scrub.c : live?.price ?? q.quote.price, cur)}</Text>
          {scrub ? (
            <Text style={i.sub}>{timeFmt(interval)(scrub.t)}</Text>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <Change v={periodPct} abs={periodAbs !== null ? money(Math.abs(periodAbs), cur) : undefined} />
              <Text style={i.sub}>{INTERVAL_DE[interval]}</Text>
            </View>
          )}
          {cur !== 'EUR' && fxRate ? <Text style={i.eur}>≈ {money(+(scrub ? scrub.c : live?.price ?? q.quote.price) * fxRate)} · umgerechnet zum aktuellen Kurs</Text> : null}
          <View style={{ marginTop: 8 }}><FreshBadge q={inst!.quote} long /></View>

          <View style={{ marginTop: 14, marginHorizontal: -4 }}>
            {!hist ? <Loading h={200} /> : hist.err ? (
              <View style={{ height: 200, justifyContent: 'center', alignItems: 'center', gap: 12 }}>
                <Text style={[i.sub, { textAlign: 'center' }]}>{hist.err}</Text>
                <Tap onPress={() => { setHist(null); setRetry((n) => n + 1); }} style={i.retryBtn}><Text style={i.retry}>Nochmal laden</Text></Tap>
              </View>
            ) : candles.length === 0 ? (
              <View style={{ height: 220, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16 }}>
                <Text style={[i.sub, { textAlign: 'center' }]}>Für dieses Intervall liegen keine Kerzen vor.</Text>
              </View>
            ) : (
              <MarketChart candles={candles} currency={cur} mode={mode} interval={interval} live={live} trades={trades} levels={chartLevels} onCrosshair={(p) => setScrub(p)} />
            )}
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, alignItems: 'center' }}>
            <View style={{ flex: 1 }}><Segmented small items={INTERVALS} value={interval} onChange={(r) => { feedback.tap(); setCandleInterval(r); }} /></View>
            <Pressable onPress={() => setMode(mode === 'line' ? 'candles' : 'line')} style={i.modeBtn} accessibilityLabel={mode === 'line' ? 'Kerzen-Chart' : 'Linien-Chart'}>
              <Ionicons name={mode === 'line' ? 'stats-chart' : 'analytics'} size={18} color={C.ink} />
            </Pressable>
          </View>
          {hist?.h?.fallback ? <Text style={[i.fine, { color: C.coral }]}>Anbieter gerade nicht erreichbar: zuletzt geladene Daten.</Text> : null}
          {stream === 'reconnecting' || stream === 'offline' ? <Text style={i.fine}>{stream === 'offline' ? 'Die Live-Verbindung ist unterbrochen. Der Kurs kommt weiter über die regelmäßige Abfrage.' : 'Die Live-Verbindung wird wiederhergestellt.'}</Text> : null}
          <Text style={i.fine}>Tippe und ziehe über den Chart, um Kurse zu jedem Zeitpunkt zu sehen. {mode === 'candles' ? 'Grüne Kerze: Kurs gestiegen, rote: gefallen.' : ''}{trades.length ? ' Grüne Pfeile sind Käufe, rote Pfeile Verkäufe aus deinem Depot.' : ''}</Text>
        </View>
      )}

      {q && (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Btn t="Kaufen" icon="add-circle" go={() => setTicket('buy')} /></View>
          <View style={{ flex: 1 }}><Btn t="Verkaufen" alt icon="remove-circle" off={!holding} go={() => setTicket('sell')} /></View>
        </View>
      )}

      {holding && (
        <>
          <Section t="Deine Position" />
          <View style={i.grid}>
            <Stat l="ANTEILE" v={fq(holding.quantity)} />
            <Stat l="WERT" v={money(holding.value)} />
            <Stat l="EINSTAND" v={money(holding.costBasis)} h="Was du bezahlt hast, inklusive Gebühren" />
            <Stat l="GEWINN / VERLUST" v={money(holding.unrealizedPnl, 'EUR', { sign: true }) + ' · ' + pct(holding.unrealizedPct)} c={+holding.unrealizedPnl >= 0 ? C.mint : C.coral} />
          </View>
          <ExitLevels
            currency={cur}
            takeProfit={takeProfit}
            stopLoss={stopLoss}
            onSave={async (next) => {
              const saved = await api<{ takeProfit: string | null; stopLoss: string | null }>('PATCH', '/api/positions/' + enc(k), next);
              setLevels(saved);
              onReload();
            }}
          />
        </>
      )}

      {q && (
        <>
          <Section t="Kennzahlen" />
          <View style={i.grid}>
            <Stat l="ERÖFFNUNG" v={money(q.quote.open, cur)} h="Erster Kurs des Handelstags" />
            <Stat l="VORTAG" v={money(q.quote.previousClose, cur)} h="Schlusskurs am letzten Handelstag" />
            <Stat l="TAGESHOCH" v={money(q.quote.high, cur)} />
            <Stat l="TAGESTIEF" v={money(q.quote.low, cur)} />
            <Stat l="52-WOCHEN-HOCH" v={money(q.quote.fiftyTwoWeekHigh, cur)} h="Höchster Kurs im letzten Jahr" />
            <Stat l="52-WOCHEN-TIEF" v={money(q.quote.fiftyTwoWeekLow, cur)} h="Tiefster Kurs im letzten Jahr" />
            <Stat l="VOLUMEN" v={compact(q.quote.volume)} h="Volumen des letzten Tagesbalkens" />
            <Stat l="Ø VOLUMEN" v={compact(q.quote.averageVolume)} h="Durchschnitt pro Tag" />
          </View>
          <Text style={i.fine}>Kurse in {cur} von {q.quote.source} · {FRESH[q.freshness].hint}</Text>
        </>
      )}

      {inst?.catalog && (
        <>
          <Section t="Steckbrief" />
          <View style={i.box}>
            {inst.catalog.isin ? <Text style={i.p}>ISIN {inst.catalog.isin}</Text> : null}
            {inst.catalog.network ? <Text style={i.p}>Netzwerk: {inst.catalog.network}</Text> : null}
            {inst.catalog.shareClass ? <Text style={i.p}>Anteilsklasse: {inst.catalog.shareClass}</Text> : null}
            {inst.catalog.identity.map((row) => <Text key={row.label} style={i.p}>{row.label}: {row.value}</Text>)}
            {inst.catalog.sourceUrl ? <Text style={i.link} onPress={() => Linking.openURL(inst.catalog!.sourceUrl!)}>Anbieterseite</Text> : null}
            <Text style={i.fine}>Identität und die Zeilen mit Quellenangabe stammen aus dem verlinkten Dokument oder der Notierung. Kosten, Bestände, Gewinne und Tokenmengen stehen hier nicht, solange sie nicht geprüft sind.</Text>
            {shownTopics.map((topic) => <Text key={topic.id} style={i.fine}>{topic.label}: derzeit keine geprüfte Angabe.</Text>)}
          </View>
        </>
      )}

      <Section t="Belegte Angaben" />
      <View style={i.box}>
        {knowErr ? <Text style={i.p}>Die Angaben konnten nicht geladen werden.</Text> : !know ? <Text style={i.sub}>Angaben werden geladen.</Text> : (
          <>
            <Text style={i.p}>{know.headline}</Text>
            {know.statements.map((statement) => (
              <View key={statement.id} style={{ marginTop: 12 }}>
                <Text style={i.p}>{statement.text}</Text>
                {statement.period ? <Text style={i.fine}>Zeitraum: {statement.period}</Text> : null}
                {statement.method ? <Text style={i.fine}>{statement.method}</Text> : null}
                {statement.facts.map((fact) => <Text key={fact.id} style={i.fine}>{fact.label}: {fact.value}{fact.currency ? ' ' + fact.currency : ''}{fact.period ? ' · ' + fact.period : ''}</Text>)}
                {statement.sources.map((source) => (
                  <Text key={source.url} style={i.link} onPress={() => Linking.openURL(source.url)}>{source.sourceLabel}{source.publishedOn ? ' · ' + source.publishedOn : ''}</Text>
                ))}
                <Text style={i.fine}>Beleg {statement.factIds.join(', ')}{know.updatedAt ? ' · Stand ' + date(know.updatedAt) : ''}</Text>
              </View>
            ))}
            {know.pendingReview ? <Text style={i.fine}>Weitere Angaben werden geprüft und stehen nicht als belegt.</Text> : null}
            {know.unavailable.map((gap) => <Text key={gap.field} style={i.fine}>{gap.label}: derzeit keine geprüfte Angabe.</Text>)}
            {know.expired.map((gap) => <Text key={gap.field} style={i.fine}>{gap.label}: die vorhandene Angabe ist nicht mehr aktuell.</Text>)}
            {know.disagreements.map((row) => (
              <Text key={row.field + row.resolution} style={i.fine}>
                {row.resolution === 'unresolved' ? row.label + ': Quellen widersprechen sich. Die Angabe wird nicht angezeigt.' : row.label + ': Eine andere Quelle weicht ab. Es gilt die vorrangige Quelle.'}
              </Text>
            ))}
            {know.disagreements.flatMap((row) => row.urls.filter((url) => url.startsWith('https://')).map((url) => (
              <Text key={url} style={i.link} onPress={() => Linking.openURL(url)}>{url.replace(/^https:\/\//, '')}</Text>
            )))}
            <Text style={i.fine}>{know.notice}</Text>
          </>
        )}
      </View>

      <Section t="Dazu lernen" />
      {lessonsFor(type).map((l) => (
        <Tap key={l.id} onPress={() => onLearn(l.id)} style={i.learn}>
          <View style={i.learnIc}><Ionicons name={l.icon as any} size={20} color={C.green} /></View>
          <View style={{ flex: 1 }}><Text style={i.learnT}>{l.title}</Text><Text style={i.sub}>{l.min} Min · Lektion</Text></View>
          <Ionicons name="chevron-forward" size={18} color={C.mute} />
        </Tap>
      ))}

      {news && news.items.length > 0 && (
        <>
          <Section t="Nachrichten" />
          {news.items.slice(0, 5).map((n) => (
            <Pressable key={n.id} onPress={() => { if (/^https:\/\//.test(n.url)) Linking.openURL(n.url); }} style={i.news}>
              <Text style={i.newsT} numberOfLines={3}>{n.headline}</Text>
              <Text style={i.sub}>{n.source} · {ago(n.datetime)}</Text>
            </Pressable>
          ))}
          <Text style={i.fine}>Nachrichten von Finnhub, auf Englisch. Nachrichten sind keine Kauf- oder Verkaufsempfehlung.</Text>
        </>
      )}

      <Disclaimer />

      {ticket && q && (
        <OrderSheet
          t={{ key: k, name, currency: cur, type, quote: inst!.quote, fx: inst!.fx?.rate ?? null }}
          side={ticket} cfg={cfg.trading} available={portfolio?.availableCash ?? '0'} held={holding?.quantity ?? '0'}
          onClose={() => { setTicket(null); load(); }}
          onDone={(r) => onTraded(r)}
        />
      )}
    </>
  );
}

function priceText(v: string | null) {
  if (!v) return '';
  const n = Number(v);
  return Number.isFinite(n) ? String(n).replace('.', ',') : '';
}
function parseLevel(raw: string) {
  const t = raw.trim().replace(/\s/g, '').replace(',', '.');
  if (!t) return null;
  const dp = t.includes('.') ? t.split('.')[1].length : 0;
  if (!/^\d+(\.\d+)?$/.test(t) || !(Number(t) > 0) || dp > 8) return undefined;
  return t;
}
function ExitLevels({ currency, takeProfit, stopLoss, onSave }: {
  currency: string; takeProfit: string | null; stopLoss: string | null;
  onSave: (next: { takeProfit: string | null; stopLoss: string | null }) => Promise<void>;
}) {
  const [tp, setTp] = useState(priceText(takeProfit));
  const [sl, setSl] = useState(priceText(stopLoss));
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setTp(priceText(takeProfit)); setSl(priceText(stopLoss)); }, [takeProfit, stopLoss]);
  const save = async () => {
    const nextTp = parseLevel(tp);
    const nextSl = parseLevel(sl);
    if (nextTp === undefined || nextSl === undefined) { setErr('Bitte einen gültigen Preis eingeben oder das Feld leer lassen.'); return; }
    setBusy(true); setErr(null);
    try { await onSave({ takeProfit: nextTp, stopLoss: nextSl }); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  };
  return (
    <View style={i.box}>
      <Text style={i.statL}>LINIEN IM CHART</Text>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
        <LevelField label="Gewinnmitnahme" value={tp} onChange={setTp} />
        <LevelField label="Stop-Loss" value={sl} onChange={setSl} />
      </View>
      <Text style={i.fine}>Nur Markierungen in {currency}. Es wird keine Order ausgelöst.</Text>
      {err ? <Text style={[i.fine, { color: C.coral }]}>{err}</Text> : null}
      <Tap onPress={save} disabled={busy} style={[i.retryBtn, { marginTop: 10, alignSelf: 'flex-start', opacity: busy ? 0.6 : 1 }]}><Text style={i.retry}>{busy ? 'Speichert…' : 'Übernehmen'}</Text></Tap>
    </View>
  );
}
function LevelField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={i.statL}>{label}</Text>
      <TextInput value={value} onChangeText={onChange} keyboardType="decimal-pad" placeholder="—" placeholderTextColor={C.mute} style={i.field} />
    </View>
  );
}
function Stat({ l, v, h, c }: { l: string; v: string; h?: string; c?: string }) {
  return (
    <View style={i.stat}>
      <Text style={i.statL}>{l}</Text>
      <Text style={[i.statV, c ? { color: c } : null]} numberOfLines={2}>{v}</Text>
      {h ? <Text style={i.statH}>{h}</Text> : null}
    </View>
  );
}
const mkI = () => StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center' },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 24, fontWeight: '900', color: C.ink, letterSpacing: -0.6 },
  sub: { fontSize: 13.5, color: C.mute, fontWeight: '600', marginTop: 2 },
  card: { backgroundColor: C.card, borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 16, marginTop: 16, ...lift },
  price: { fontSize: 34, fontWeight: '900', color: C.ink, letterSpacing: -1, fontVariant: ['tabular-nums'] },
  eur: { fontSize: 13, color: C.mute, fontWeight: '700', marginTop: 4 },
  modeBtn: { width: 40, height: 38, borderRadius: 12, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' },
  fine: { color: C.mute, fontSize: 12, marginTop: 10, lineHeight: 17 },
  retryBtn: { paddingHorizontal: 16, height: 38, borderRadius: 12, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' },
  retry: { color: C.ink, fontWeight: '800', fontSize: 14 },
  field: { marginTop: 6, height: 42, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.tile, color: C.ink, fontWeight: '800', fontSize: 16, paddingHorizontal: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 },
  stat: { flexBasis: '47%', flexGrow: 1, backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 12, ...lift },
  statL: { color: C.mute, fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  statV: { color: C.ink, fontSize: 16.5, fontWeight: '900', marginTop: 3, fontVariant: ['tabular-nums'] },
  statH: { color: C.mute, fontSize: 11.5, fontWeight: '600', marginTop: 3, lineHeight: 15 },
  box: { backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.line, padding: 14, marginTop: 10 },
  p: { color: C.ink, fontSize: 15.5, lineHeight: 22, fontWeight: '600' },
  link: { color: C.green, fontWeight: '800', marginTop: 8 },
  learn: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 12, marginTop: 10, ...lift },
  learnIc: { width: 40, height: 40, borderRadius: 13, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' },
  learnT: { color: C.ink, fontSize: 15.5, fontWeight: '800' },
  news: { backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 12, marginTop: 10 },
  newsT: { color: C.ink, fontWeight: '800', fontSize: 15, lineHeight: 20 },
});
let i: any;
onStyles(() => { i = mkI(); });
