'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { Text } from './Extras';
import { SpringPressable as Tap } from './Spring';
import { AssetLogo, Disclaimer, Loading, Notice, Section } from './ui';
import { useLogos } from '../lib/logos';
import { C, feedback, onStyles } from '../lib/feedback';
import { lift } from '../lib/surface';
import { api, type Order, type Portfolio as P } from '../lib/api';
import type { PortfolioStore } from '../lib/portfolio';
import { confirm } from '../lib/confirm';
import { date, money, pct, qty as fq, sign, stamp } from '../lib/format';

const PAL = ['#0F5B43', '#2F80ED', '#E8A100', '#8B5CF6', '#EF5A45', '#1F9D6B', '#0B4F8A', '#B5461B'];

function Spark({ data, base, h = 96 }: { data: number[]; base: number; h?: number }) {
  const [w, setW] = useState(0);
  const n = data.length;
  const lo = Math.min(...data, base), hi = Math.max(...data, base), rg = hi - lo || 1;
  const P = data.map((v, i) => ({ x: n > 1 ? (i / (n - 1)) * (w - 12) + 6 : w / 2, y: h - 8 - ((v - lo) / rg) * (h - 16) }));
  const L = P[n - 1], by = h - 8 - ((base - lo) / rg) * (h - 16);
  const d = P.map((p, i) => (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(' ');
  return (
    <View style={{ height: h }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && (
        <Svg width={w} height={h}>
          <Defs><LinearGradient id="pf" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#D7F26B" stopOpacity="0.4" /><Stop offset="1" stopColor="#D7F26B" stopOpacity="0" /></LinearGradient></Defs>
          <Line x1="0" x2={w} y1={by} y2={by} stroke="rgba(255,255,255,0.28)" strokeDasharray="4 5" />
          {n > 1 && <Path d={d + ` L${L.x} ${h} L${P[0].x} ${h} Z`} fill="url(#pf)" />}
          <Path d={d} stroke="#D7F26B" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <Circle cx={L.x} cy={L.y} r={5.5} fill="#fff" stroke="#D7F26B" strokeWidth={3} />
        </Svg>
      )}
    </View>
  );
}

function coach(p: P): { text: string; lesson?: string; link?: string } {
  const n = p.holdings.length;
  if (n === 0) return { text: 'Noch nichts investiert. Unter „Märkte“ findest du Firmen und ETFs, die du vielleicht kennst. Starte ruhig mit einem kleinen Betrag.', lesson: 'aktie', link: 'Was ist eine Aktie?' };
  const top = [...p.holdings].sort((a, b) => +b.weight - +a.weight)[0];
  const etf = p.holdings.some((h) => h.instrumentType === 'ETF');
  if (+top.weight > 0.6 && !etf) return { text: pct(top.weight, { sign: false }) + ' deines investierten Geldes steckt in ' + (top.name || top.key) + '. Hat diese Firma Pech, trifft es fast alles. Mehr Streuung macht dein Depot ruhiger.', lesson: 'risiko', link: 'Lektion: Risiko und Streuung' };
  if (etf) return { text: 'Dein ETF verteilt das Geld schon automatisch auf viele Firmen. Das ist Streuung.', lesson: 'etf', link: 'Lektion: ETFs' };
  if (n >= 3) return { text: 'Gut verteilt: Mehrere Positionen verteilen das Risiko.' };
  if (n === 1) return { text: 'Eine Position ist ein Anfang. Ein ETF oder eine Firma aus einer anderen Branche streut noch besser.', lesson: 'etf', link: 'Lektion: ETFs' };
  return { text: 'Zwei Positionen sind ein Anfang. Ein ETF oder weitere Firmen aus anderen Branchen streuen noch besser.', lesson: 'etf', link: 'Lektion: ETFs' };
}

const STATUS: Record<Order['status'], [string, string]> = { pending: ['offen', '#E8A100'], filled: ['ausgeführt', '#1F9D6B'], cancelled: ['storniert', '#6F7A72'], rejected: ['abgelehnt', '#EF5A45'], expired: ['abgelaufen', '#6F7A72'] };

function OrderRow({ o, logo, onCancel }: { o: Order; logo?: import('../lib/logos').LogoMapping | null; onCancel?: () => void }) {
  const [label, col] = STATUS[o.status];
  const size = o.filledQuantity ? fq(o.filledQuantity) + ' Stk.' : o.quantity ? fq(o.quantity) + ' Stk.' : money(o.notional);
  const what = (o.side === 'buy' ? 'Kauf' : 'Verkauf') + (o.type === 'limit' ? ' (Limit)' : '');
  return (
    <View style={p.ord}>
      <AssetLogo logo={logo} symbol={o.key.split(':')[0]} size={36} />
      <View style={{ flex: 1 }}>
        <Text style={p.ordT} numberOfLines={1}>{what} · {o.name || o.key}</Text>
        <Text style={p.sub2} numberOfLines={2}>
          {size}{o.fillPrice ? ' à ' + money(o.fillPrice, o.currency) : o.limitPrice ? ' · Limit ' + money(o.limitPrice, o.currency) : ''} · {stamp(o.filledAt || o.createdAt)}
          {o.status === 'pending' && o.expiresAt ? ' · gültig bis ' + date(o.expiresAt) : ''}
        </Text>
        {o.rejectReason ? <Text style={[p.sub2, { color: C.coral }]}>{o.rejectReason}</Text> : null}
      </View>
      <View style={{ alignItems: 'flex-end', gap: 4 }}>
        {o.total ? <Text style={[p.ordV, { color: o.side === 'buy' ? C.ink : C.mint }]}>{o.side === 'buy' ? '−' : '+'}{money(o.total)}</Text> : null}
        <View style={[p.pill, { backgroundColor: col + '22' }]}><Text style={[p.pillT, { color: col }]}>{label}</Text></View>
        {onCancel && <Text style={p.cancel} onPress={onCancel}>Stornieren</Text>}
      </View>
    </View>
  );
}

export function PortfolioScreen({ store, onOpen, onLearn, onMarkets, onScenarios, expandHistory, onHistoryLayout }: {
  store: PortfolioStore; onOpen: (key: string) => void; onLearn: (id: string) => void; onMarkets: () => void; onScenarios: () => void;
  expandHistory?: boolean; onHistoryLayout?: (y: number) => void;
}) {
  const { p: pf, hist, err, reload, loading } = store;
  const [allTx, setAllTx] = useState(!!expandHistory);
  const [histTick, setHistTick] = useState(0);
  const historyRef = useRef<any>(null);
  useEffect(() => { if (expandHistory) setAllTx(true); }, [expandHistory]);
  useEffect(() => {
    if (!expandHistory || histTick === 0) return;
    const run = () => {
      const host = historyRef.current;
      const marked = Platform.OS === 'web' ? document.querySelector('[data-history="1"]') as HTMLElement | null : null;
      const el: HTMLElement | null = marked ?? (host?.getBoundingClientRect ? host : null);
      if (Platform.OS === 'web' && el?.parentElement) {
        let sc: HTMLElement | null = el.parentElement;
        while (sc) {
          const oy = getComputedStyle(sc).overflowY;
          if ((oy === 'auto' || oy === 'scroll') && sc.scrollHeight > sc.clientHeight + 16) break;
          sc = sc.parentElement;
        }
        if (sc) {
          const y = el.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - 12;
          if (Math.abs(y - sc.scrollTop) > 8) sc.scrollTop = Math.max(0, y);
          return;
        }
      }
      host?.measureInWindow?.((_x: number, y: number) => onHistoryLayout?.(y));
    };
    const t = setTimeout(run, 40);
    return () => clearTimeout(t);
  }, [expandHistory, histTick]);
  const [cancelErr, setCancelErr] = useState<string | null>(null);
  const logos = useLogos([...(pf?.holdings ?? []).map((h) => h.key), ...(hist?.orders ?? []).map((o) => o.key)]);

  if (!pf) return (
    <>
      <Text style={p0.hi}>Mein Depot</Text>
      {err ? <Notice tone="bad" icon="cloud-offline" title="Depot konnte nicht geladen werden" action={{ t: 'Nochmal versuchen', go: reload }}>{err}</Notice> : <Loading h={300} />}
    </>
  );

  const total = +pf.total, start = +pf.startingCash;
  const snaps = (hist?.snapshots ?? []).map((s) => +s.total);
  const series = [...(snaps.length ? snaps : [start]), total];
  const pending = (hist?.orders ?? []).filter((o) => o.status === 'pending');
  const done = (hist?.orders ?? []).filter((o) => o.status !== 'pending');
  const tip = coach(pf);
  const up = sign(pf.totalPnl) >= 0;
  const cancel = async (o: Order) => {
    if (!(await confirm('Order stornieren?', (o.side === 'buy' ? 'Kauf' : 'Verkauf') + ' von ' + (o.name || o.key) + ' wird gelöscht. Reserviertes Guthaben wird wieder frei.', 'Stornieren', true))) return;
    try {
      await api('DELETE', '/api/orders/' + o.id);
      setCancelErr(null);
      feedback.ok();
    } catch (e) {
      setCancelErr(e instanceof Error ? e.message : String(e));
    }
    reload();
  };

  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Text style={p0.hi}>Mein Depot</Text>
          <Text style={p0.sub}>Echte Kurse · virtuelles Geld · Stand {stamp(pf.asOf)}</Text>
        </View>
        <Tap onPress={reload} style={p.refresh} accessibilityLabel="Aktualisieren"><Ionicons name={loading ? 'hourglass' : 'refresh'} size={20} color={C.ink} /></Tap>
      </View>

      <View style={p.hero}>
        <Text style={p.totalL}>GESAMTWERT</Text>
        <Text style={p.totalN}>{money(pf.total)}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 2 }}>
          <Ionicons name={up ? 'caret-up' : 'caret-down'} size={18} color={up ? C.lime : '#FF9D8F'} />
          <Text style={{ color: up ? C.lime : '#FF9D8F', fontWeight: '800' }}> {money(pf.totalPnl, 'EUR', { sign: true })} ({pct(pf.totalPnlPct)}) seit Start</Text>
        </View>
        {pf.holdings.length > 0 && <Text style={p.day}>Heute {money(pf.dayChange, 'EUR', { sign: true })}</Text>}
        <View style={{ marginTop: 10 }}><Spark data={series} base={start} /></View>
        <View style={p.two}>
          <View style={p.tile}><Text style={p.tileL}>VERFÜGBAR</Text><Text style={p.tileN}>{money(pf.availableCash)}</Text></View>
          <View style={p.tile}><Text style={p.tileL}>INVESTIERT</Text><Text style={p.tileN}>{money(pf.invested)}</Text></View>
        </View>
        {+pf.reservedCash > 0 && <Text style={p.res}>{money(pf.reservedCash)} für offene Orders reserviert</Text>}
        <Text style={p.res}>Startguthaben {money(pf.startingCash)} · Spielgeld. Lernspiel, keine Anlageberatung.</Text>
      </View>

      {pf.incomplete && <Notice tone="warn" icon="pulse" title="Nicht alle Kurse aktuell">Für einige Positionen gibt es gerade keinen Live-Kurs. Sie werden mit dem letzten Handelspreis bewertet.</Notice>}
      {err && <Notice tone="bad" icon="cloud-offline">{err}</Notice>}

      {pf.holdings.length > 0 && (
        <>
          <Section t="Aufteilung" />
          <View style={p.box}>
            <View style={p.stack}>
              {pf.holdings.map((h, k) => <View key={h.key} style={{ flex: +h.value, backgroundColor: PAL[k % PAL.length] }} />)}
              {+pf.cash > 0 && <View style={{ flex: +pf.cash, backgroundColor: C.line }} />}
            </View>
            {pf.holdings.map((h, k) => (
              <View key={h.key} style={p.leg}>
                <View style={[p.dot, { backgroundColor: PAL[k % PAL.length] }]} />
                <Text style={p.legN} numberOfLines={1}>{h.name || h.key}</Text>
                <Text style={p.legV}>{pct(h.weight, { sign: false })}</Text>
              </View>
            ))}
            <Text style={p.hint}>Anteil am Gesamtwert. Grau im Balken: dein freies Guthaben.</Text>
          </View>
        </>
      )}
      <View style={p.coach}>
        <View style={p.coachIc}><Ionicons name="bulb" size={20} color={C.green} /></View>
        <View style={{ flex: 1 }}>
          <Text style={p.coachT}>{tip.text}</Text>
          {tip.lesson && <Text style={p.link} onPress={() => onLearn(tip.lesson!)}>{tip.link}</Text>}
        </View>
      </View>

      <Section t="Positionen" />
      {pf.holdings.length === 0 ? (
        <Tap onPress={onMarkets} style={p.empty}>
          <Ionicons name="search" size={22} color={C.green} />
          <Text style={[p.ordT, { flex: 1 }]}>Zu den Märkten und das erste Wertpapier aussuchen</Text>
          <Ionicons name="chevron-forward" size={18} color={C.mute} />
        </Tap>
      ) : pf.holdings.map((h) => (
        <Tap key={h.key} onPress={() => onOpen(h.key)} style={p.pos}>
          <AssetLogo logo={logos[h.key]} symbol={h.key.split(':')[0]} category={h.instrumentType === 'ETF' ? 'fund' : undefined} />
          <View style={{ flex: 1 }}>
            <Text style={p.posT} numberOfLines={1}>{h.name || h.key}</Text>
            <Text style={p.sub2} numberOfLines={1}>{fq(h.quantity)}{h.instrumentType === 'Crypto' ? '' : ' Stk.'} · Ø {money(+h.avgCost, 'EUR')}{h.priceSource === 'last_trade' ? ' · letzter Handelspreis' : ''}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={p.posV}>{money(h.value)}</Text>
            <Text style={[p.posP, { color: sign(h.unrealizedPnl) >= 0 ? C.mint : C.coral }]}>{money(h.unrealizedPnl, 'EUR', { sign: true })} · {pct(h.unrealizedPct)}</Text>
          </View>
        </Tap>
      ))}

      {pending.length > 0 && (
        <>
          <Section t="Offene Orders" />
          {cancelErr && <Notice tone="bad" icon="alert-circle">{cancelErr}</Notice>}
          {pending.map((o) => <OrderRow key={o.id} o={o} logo={logos[o.key]} onCancel={() => cancel(o)} />)}
        </>
      )}

      <Section t="Kennzahlen" />
      <View style={p.box}>
        <KV l="Gewinn/Verlust offener Positionen" v={money(pf.unrealizedPnl, 'EUR', { sign: true })} />
        <KV l="Realisierter Gewinn/Verlust" v={money(pf.realizedPnl, 'EUR', { sign: true })} h="Aus Verkäufen, nach Gebühren" />
        <KV l="Bezahlte Gebühren" v={money(pf.feesPaid)} h="Jeder Handel kostet. Wer oft handelt, zahlt oft." />
      </View>

      <View ref={historyRef} onLayout={(e: any) => { const t = e?.nativeEvent?.target; if (t?.setAttribute) t.setAttribute('data-history', '1'); setHistTick((n) => n + 1); }}>
      <Section t="Verlauf" />
      {done.length === 0 ? <Text style={p0.sub}>Noch keine Orders.</Text> : done.slice(0, allTx ? 200 : 5).map((o) => <OrderRow key={o.id} o={o} logo={logos[o.key]} />)}
      {done.length > 5 && <Text style={p.more} onPress={() => setAllTx(!allTx)}>{allTx ? 'Weniger anzeigen' : 'Alle ' + done.length + ' anzeigen'}</Text>}
      </View>

      <Tap onPress={onScenarios} style={p.sc}>
        <View style={p.scIc}><Ionicons name="play-forward" size={26} color={C.deep} /></View>
        <View style={{ flex: 1 }}>
          <Text style={p.scT}>Übungs-Szenarien</Text>
          <Text style={p.scS}>Spule ein ganzes Börsenjahr in Minuten vor. Mit simulierten Kursen, getrennt von deinem Depot.</Text>
        </View>
        <Ionicons name="chevron-forward" size={22} color={C.lime} />
      </Tap>

      <Disclaimer extra="Bewertung mit echten Kursen, teils verzögert. Fremdwährungen werden zum aktuellen Wechselkurs in Euro umgerechnet." />
    </>
  );
}

function KV({ l, v, h }: { l: string; v: string; h?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 10 }}>
      <View style={{ flex: 1 }}><Text style={p.kvL}>{l}</Text>{h ? <Text style={p.sub2}>{h}</Text> : null}</View>
      <Text style={p.kvV}>{v}</Text>
    </View>
  );
}

const mk0 = () => StyleSheet.create({
  hi: { fontSize: 28, fontWeight: '700', letterSpacing: -0.6, color: C.ink },
  sub: { fontSize: 14.5, color: C.mute, fontWeight: '600', marginTop: 2, lineHeight: 20 },
});
const mkP = () => StyleSheet.create({
  refresh: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  hero: { backgroundColor: C.deep, borderRadius: 16, padding: 20, marginTop: 16, borderWidth: 1, borderColor: C.line },
  totalL: { color: C.lime, fontSize: 11, fontWeight: '700', letterSpacing: 1.1 },
  totalN: { color: '#fff', fontSize: 34, fontWeight: '700', letterSpacing: -1, marginVertical: 2, fontVariant: ['tabular-nums'] },
  day: { color: 'rgba(255,255,255,0.8)', fontWeight: '700', fontSize: 13.5 },
  two: { flexDirection: 'row', gap: 10, marginTop: 14 },
  tile: { flex: 1, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 16, padding: 12 },
  tileL: { color: C.lime, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  tileN: { color: '#fff', fontSize: 18, fontWeight: '900', marginTop: 2, fontVariant: ['tabular-nums'] },
  res: { color: 'rgba(255,255,255,0.72)', fontSize: 12.5, fontWeight: '600', marginTop: 8 },
  box: { backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 14, marginTop: 10, ...lift },
  stack: { flexDirection: 'row', height: 16, borderRadius: 9, overflow: 'hidden', marginBottom: 12, backgroundColor: C.line },
  leg: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  legN: { flex: 1, color: C.ink, fontWeight: '700', fontSize: 15 },
  legV: { color: C.mute, fontWeight: '700', fontSize: 14 },
  hint: { color: C.mute, fontSize: 12.5, lineHeight: 18, marginTop: 8 },
  coach: { flexDirection: 'row', gap: 12, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 14, marginTop: 12, ...lift },
  coachIc: { width: 38, height: 38, borderRadius: 12, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' },
  coachT: { color: C.ink, fontSize: 14.5, lineHeight: 20, fontWeight: '700' },
  link: { color: C.green, fontWeight: '900', marginTop: 6, fontSize: 14.5 },
  pos: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 12, marginTop: 10, ...lift },
  posT: { fontSize: 16, fontWeight: '800', color: C.ink },
  posV: { fontSize: 15.5, fontWeight: '900', color: C.ink, fontVariant: ['tabular-nums'] },
  posP: { fontSize: 12.5, fontWeight: '800', marginTop: 1, fontVariant: ['tabular-nums'] },
  sub2: { fontSize: 12.5, color: C.mute, fontWeight: '600', marginTop: 1 },
  empty: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.line, borderStyle: 'dashed', padding: 16, marginTop: 10 },
  ord: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: C.line },
  ordIc: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  ordT: { color: C.ink, fontWeight: '800', fontSize: 15 },
  ordV: { fontWeight: '900', fontSize: 14.5, fontVariant: ['tabular-nums'] },
  pill: { paddingVertical: 2, paddingHorizontal: 8, borderRadius: 99 },
  pillT: { fontWeight: '800', fontSize: 11.5 },
  cancel: { color: C.coral, fontWeight: '900', fontSize: 13, paddingVertical: 2 },
  kvL: { color: C.ink, fontWeight: '700', fontSize: 14.5 },
  kvV: { color: C.ink, fontWeight: '900', fontSize: 15, fontVariant: ['tabular-nums'] },
  more: { textAlign: 'center', color: C.green, fontWeight: '800', fontSize: 15, marginTop: 14, padding: 6 },
  sc: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.deep, borderRadius: 16, padding: 16, marginTop: 26, borderWidth: 1, borderColor: C.line },
  scIc: { width: 52, height: 52, borderRadius: 26, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' },
  scT: { color: '#fff', fontSize: 18, fontWeight: '900', letterSpacing: -0.4 },
  scS: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '600', marginTop: 2, lineHeight: 18 },
});
let p: any, p0: any;
onStyles(() => { p = mkP(); p0 = mk0(); });
