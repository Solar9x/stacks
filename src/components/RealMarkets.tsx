'use no memo';
// Echte Kurse ohne Konto: 15 bekannte Werte, eine einfache Aktienseite und ein Spielgeld-Depot auf dem Gerät.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Image, Platform, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SvgXml } from 'react-native-svg';
import { Text } from './Extras';
import { FadeUp, SpringPressable as Tap } from './Spring';
import { Btn, Change, Disclaimer, Segmented } from './ui';
import { PriceChart } from './PriceChart';
import { C, feedback, onStyles } from '../lib/feedback';
import { date, money, stamp } from '../lib/format';
import { LESSONS } from './Lessons';
import * as R from '../lib/realMarket';

type Props = {
  unlocked: boolean;
  onLesson: (id: string) => void;
  onPath: () => void;
};

const lessonTitle = (id: string) => LESSONS.find((l) => l.id === id)?.title ?? 'Lektion';
const AMOUNTS = [50, 100, 250, 500];
const confirm = (title: string, msg: string, ok: () => void) => {
  if (Platform.OS === 'web') { if (typeof window !== 'undefined' && window.confirm(title + '\n\n' + msg)) ok(); return; }
  Alert.alert(title, msg, [{ text: 'Abbrechen', style: 'cancel' }, { text: 'Ja', onPress: ok }]);
};

// Logos kommen geprüft vom Server, meist als SVG. Im Browser zeigt <Image> SVG direkt,
// auf dem Handy nicht: dort wird die Datei geladen und mit react-native-svg gezeichnet.
// Ohne Logo oder bei einem Fehler bleibt das Symbol aus der Startliste.
type Art = { kind: 'svg'; xml: string } | { kind: 'img' } | { kind: 'none' };
const artCache = new Map<string, Promise<Art>>();
function loadArt(url: string): Promise<Art> {
  let p = artCache.get(url);
  if (!p) {
    p = fetch(url)
      .then(async (r): Promise<Art> => {
        if (!r.ok) return { kind: 'none' };
        const type = r.headers.get('content-type') || '';
        if (type.includes('svg')) return { kind: 'svg', xml: await r.text() };
        return type.startsWith('image/') ? { kind: 'img' } : { kind: 'none' };
      })
      .catch((): Art => ({ kind: 'none' }));
    artCache.set(url, p);
  }
  return p;
}

function Logo({ x, path, size = 44 }: { x: R.Starter; path?: string | null; size?: number }) {
  const url = R.logoUrl(path);
  const web = Platform.OS === 'web';
  const [art, setArt] = useState<Art | null>(null);
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    setArt(null); setBroken(false);
    if (url && !web) loadArt(url).then(setArt);
  }, [url, web]);
  const inner = size - 12;
  const box = [s.ico, { width: size, height: size, borderRadius: size * 0.3 }];
  if (url && !broken && (web || art?.kind === 'img')) {
    return <View style={[box, s.logoBox]}><Image source={{ uri: url }} onError={() => setBroken(true)} resizeMode="contain" style={{ width: inner, height: inner }} accessibilityLabel={x.name} /></View>;
  }
  if (url && art?.kind === 'svg') {
    return <View style={[box, s.logoBox]}><SvgXml xml={art.xml} width={inner} height={inner} onError={() => setBroken(true)} /></View>;
  }
  return <View style={box}><Ionicons name={x.icon as any} size={Math.round(size / 2)} color={C.ink} /></View>;
}

export function RealMarkets({ unlocked, onLesson, onPath }: Props) {
  const [q, setQ] = useState<R.Loaded<R.Quotes> | null>(null);
  const [dep, setDep] = useState<R.RealDepot | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  const reload = useCallback(() => { R.loadQuotes().then(setQ); }, []);
  useEffect(() => {
    if (!unlocked) return;
    reload();
    R.loadDepot().then(setDep);
  }, [unlocked, reload]);

  if (!unlocked) return <Locked onLesson={() => onLesson(R.UNLOCK_LESSON)} onPath={onPath} />;
  if (!q || !dep) return <View style={{ paddingTop: 60 }}><ActivityIndicator color={C.lime} /></View>;

  const rate = q.data?.usdToEur ?? null;
  const pxOf = (k: string) => R.priceEur(q.data?.quotes[k], rate);
  const canTrade = q.source === 'live' || (!!q.data && Date.now() - q.data.savedAt < R.TRADE_MAX_AGE_MS);
  const put = (d: R.RealDepot) => { setDep(d); R.saveDepot(d); };

  if (open) {
    return <FadeUp key={open}><Detail k={open} quotes={q} dep={dep} canTrade={canTrade} onBack={() => setOpen(null)} onLesson={onLesson} onDepot={put} /></FadeUp>;
  }

  const v = R.depotValue(dep, pxOf);
  return (
    <View>
      <Text style={s.h1}>Echte Märkte</Text>
      <Text style={s.sub}>Echte Kurse, aber nur Spielgeld. Du kannst nichts verlieren.</Text>

      <FadeUp i={0} style={s.total}>
        <Text style={s.totalL}>DEIN SPIELGELD-DEPOT</Text>
        <Text style={s.totalN}>{money(v.total)}</Text>
        <View style={s.two}>
          <View style={s.tile}><Text style={s.tileL}>FREI</Text><Text style={s.tileN}>{money(dep.cash)}</Text></View>
          <View style={s.tile}><Text style={s.tileL}>GEWINN/VERLUST</Text><Text style={[s.tileN, { color: v.gain >= 0.005 ? C.mint : v.gain <= -0.005 ? C.coral : '#fff' }]}>{money(v.gain, 'EUR', { sign: true })}</Text></View>
        </View>
      </FadeUp>

      <Status q={q} onRetry={reload} />

      {STARTERS_BY_KIND.map(([kind, label]) => (
        <View key={kind}>
          <Text style={s.sec}>{label}</Text>
          {R.STARTERS.filter((x) => x.kind === kind).map((x) => {
            const r = q.data?.quotes[x.key];
            const px = pxOf(x.key);
            const own = dep.pos[x.key];
            return (
              <FadeUp key={x.key} i={1 + R.STARTERS.indexOf(x)}>
              <Tap onPress={() => setOpen(x.key)} style={s.row} accessibilityLabel={x.name}>
                <Logo x={x} path={q.data?.logos?.[x.key]} />
                <View style={{ flex: 1 }}>
                  <Text style={s.name}>{x.name}</Text>
                  <Text style={s.meta} numberOfLines={1}>{own ? 'Im Depot: ' + money(px === null ? own.cost : own.sh * px) : x.key.split(':')[0]}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={s.px}>{px === null ? '–' : money(px)}</Text>
                  <Change v={r && r.ok ? r.quote.changePercent : null} size={13} />
                </View>
              </Tap>
              </FadeUp>
            );
          })}
        </View>
      ))}
      <View style={{ height: 8 }} />
      <Disclaimer extra="Kurse können verzögert sein. Die Umrechnung in Euro ist vereinfacht." />
    </View>
  );
}

const STARTERS_BY_KIND: [R.Starter['kind'], string][] = [['stock', 'Aktien'], ['etf', 'ETFs'], ['crypto', 'Krypto']];

function Locked({ onLesson, onPath }: { onLesson: () => void; onPath: () => void }) {
  return (
    <View style={{ paddingTop: 40, alignItems: 'center' }}>
      <View style={s.lock}><Ionicons name="lock-closed" size={40} color={C.lime} /></View>
      <Text style={[s.h1, { textAlign: 'center', marginTop: 16 }]}>Echte Kurse</Text>
      <Text style={[s.sub, { textAlign: 'center', maxWidth: 420 }]}>
        Hier siehst du bald echte Kurse von Apple, Nike, Coca-Cola und mehr. Vorher lernst du, wie man einen Chart liest: mit der Lektion „{lessonTitle(R.UNLOCK_LESSON)}“.
      </Text>
      <View style={{ alignSelf: 'stretch', marginTop: 12 }}>
        <Btn t="Zur Lektion" icon="school" go={onLesson} />
        <Btn t="Zum Lernpfad" alt go={onPath} />
      </View>
    </View>
  );
}

function Status({ q, onRetry }: { q: R.Loaded<R.Quotes>; onRetry: () => void }) {
  const live = q.source === 'live';
  const col = live ? C.mint : q.source === 'saved' ? C.sun : C.coral;
  const text = live ? 'Echte Kurse · abgerufen ' + stamp(q.data!.savedAt) : q.source === 'saved' ? 'Gerade keine Verbindung. Du siehst die Kurse vom ' + date(q.data!.savedAt) + '.' : 'Gerade sind keine Kurse erreichbar.';
  return (
    <View style={s.status}>
      <View style={[s.dot, { backgroundColor: col }]} />
      <Text style={[s.statusT, { flex: 1 }]}>{text}</Text>
      {!live && <Tap onPress={onRetry} accessibilityLabel="Nochmal laden"><Ionicons name="refresh" size={20} color={C.ink} /></Tap>}
    </View>
  );
}

function Detail({ k, quotes, dep, canTrade, onBack, onLesson, onDepot }: {
  k: string; quotes: R.Loaded<R.Quotes>; dep: R.RealDepot; canTrade: boolean;
  onBack: () => void; onLesson: (id: string) => void; onDepot: (d: R.RealDepot) => void;
}) {
  const x = R.starter(k)!;
  const r = quotes.data?.quotes[k];
  const px = R.priceEur(r, quotes.data?.usdToEur ?? null);
  const [range, setRange] = useState<R.Range>('1M');
  const [h, setH] = useState<R.Loaded<R.Hist> | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => { setH(null); R.loadHistory(k, range).then(setH); }, [k, range]);
  // Der Verlauf endet genau beim Kurs oben
  const candles = useMemo(() => (h?.data ? R.anchorToQuote(h.data, r) : null), [h, r]);

  const own = dep.pos[k];
  const worth = own && px !== null ? own.sh * px : null;
  const tradeOk = canTrade && px !== null;
  const doBuy = (eur: number) => confirm(x.name + ' kaufen?', 'Für ' + money(eur) + ' Spielgeld zum Kurs von ' + money(px) + '.', () => {
    const res = R.buy(dep, k, eur, px!);
    if (!res.ok) { setMsg(res.err); feedback.bad(); return; }
    onDepot(res.d); setMsg('Gekauft: ' + x.name + ' für ' + money(eur) + '.'); feedback.ok();
  });
  const doSell = () => confirm(x.name + ' verkaufen?', 'Alles für etwa ' + money(worth) + ' Spielgeld.', () => {
    const res = R.sell(dep, k, 'all', px!);
    if (!res.ok) { setMsg(res.err); feedback.bad(); return; }
    onDepot(res.d); setMsg('Verkauft: ' + x.name + '.'); feedback.ok();
  });

  return (
    <View>
      <Tap onPress={onBack} style={s.back} accessibilityLabel="Zurück"><Ionicons name="chevron-back" size={22} color={C.ink} /><Text style={s.backT}>Märkte</Text></Tap>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10 }}>
        <Logo x={x} path={quotes.data?.logos?.[k]} size={52} />
        <View style={{ flex: 1 }}>
          <Text style={s.h1}>{x.name}</Text>
          <Text style={s.meta}>{x.key.split(':')[0]} · {x.kind === 'etf' ? 'ETF' : x.kind === 'crypto' ? 'Krypto' : 'Aktie'}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, marginTop: 12 }}>
        <Text style={s.big}>{px === null ? '–' : money(px)}</Text>
        <View style={{ paddingBottom: 6 }}><Change v={r && r.ok ? r.quote.changePercent : null} /></View>
      </View>
      {r && r.ok ? <Text style={s.meta}>{money(r.quote.price, r.quote.currency)} an der Börse · Stand {stamp(r.quote.asOf)}</Text> : null}

      <View style={{ marginTop: 14 }}>
        <Segmented small items={[['1M', '1 Monat'], ['6M', '6 Monate'], ['1Y', '1 Jahr']]} value={range} onChange={setRange} />
      </View>
      <View style={s.chart}>
        {!h ? <ActivityIndicator color={C.lime} /> : h.data ? (
          <>
            <PriceChart candles={candles ?? h.data.candles} currency={h.data.currency} height={200} fmtTime={(t) => date(t)} sticky />
            <Text style={[s.meta, { marginTop: 6 }]}>
              {h.data.currency === 'USD' ? 'Verlauf in US-Dollar, so wie an der Börse' : 'Verlauf in ' + h.data.currency}
              {h.source === 'saved' ? ' · gespeichert am ' + date(h.data.savedAt) : ''}
            </Text>
          </>
        ) : <Text style={[s.meta, { textAlign: 'center' }]}>Den Verlauf gibt es gerade nicht.</Text>}
      </View>

      <Text style={s.sec}>Darum geht's</Text>
      <Text style={s.body}>{x.about}</Text>

      <Tap onPress={() => onLesson(x.lesson)} style={s.lesson} accessibilityLabel={'Lektion ' + lessonTitle(x.lesson)}>
        <Ionicons name="school" size={22} color={C.onAccent} />
        <View style={{ flex: 1 }}>
          <Text style={s.lessonL}>PASST ZUR LEKTION</Text>
          <Text style={s.lessonT}>{lessonTitle(x.lesson)}</Text>
          <Text style={s.lessonX}>{x.link}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={C.onAccent} />
      </Tap>

      <Text style={s.sec}>Mit Spielgeld üben</Text>
      {own ? <Text style={s.body}>Im Depot: {money(worth ?? own.cost)} · gekauft für {money(own.cost)}</Text> : <Text style={s.body}>Frei: {money(dep.cash)}</Text>}
      {!tradeOk ? (
        <Text style={[s.body, { color: C.coral }]}>Handeln geht nur mit einem aktuellen Kurs. Versuch es gleich nochmal.</Text>
      ) : (
        <>
          <View style={s.chips}>
            {AMOUNTS.map((a) => (
              // Transparenz auf der Hülle: Tap setzt beim Antippen seine eigene Transparenz
              <View key={a} style={a > dep.cash ? { opacity: 0.4 } : undefined}>
                <Tap onPress={() => doBuy(a)} disabled={a > dep.cash} style={s.chip} accessibilityLabel={'Für ' + a + ' Euro kaufen'}>
                  <Text style={s.chipT}>{a} €</Text>
                </Tap>
              </View>
            ))}
          </View>
          {own ? <Btn t="Alles verkaufen" alt go={doSell} /> : null}
        </>
      )}
      {msg ? <Text style={[s.body, { marginTop: 8 }]}>{msg}</Text> : null}
      <View style={{ height: 8 }} />
      <Disclaimer extra="Keine Empfehlung zum Kauf oder Verkauf." />
    </View>
  );
}

const mk = () => StyleSheet.create({
  h1: { fontSize: 26, fontWeight: '900', color: C.ink, letterSpacing: -0.6 },
  sub: { fontSize: 14.5, color: C.mute, marginTop: 4, lineHeight: 20 },
  sec: { fontSize: 19, fontWeight: '900', color: C.ink, marginTop: 22, marginBottom: 8, letterSpacing: -0.3 },
  body: { fontSize: 15, color: C.ink, lineHeight: 21 },
  meta: { fontSize: 13, color: C.mute, marginTop: 2 },
  total: { backgroundColor: C.deep, borderRadius: 24, padding: 18, marginTop: 16 },
  totalL: { color: C.lime, fontSize: 12, fontWeight: '800', letterSpacing: 1.2 },
  totalN: { color: '#fff', fontSize: 34, fontWeight: '900', letterSpacing: -1, marginVertical: 2 },
  two: { flexDirection: 'row', gap: 10, marginTop: 12 },
  tile: { flex: 1, backgroundColor: 'rgba(255,255,255,0.10)', borderRadius: 16, padding: 12 },
  tileL: { color: C.lime, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  tileN: { color: '#fff', fontSize: 17, fontWeight: '900', marginTop: 2 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, backgroundColor: C.card, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12, borderWidth: 1, borderColor: C.line },
  statusT: { fontSize: 13, color: C.mute },
  dot: { width: 8, height: 8, borderRadius: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 18, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: C.line },
  ico: { width: 44, height: 44, borderRadius: 14, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' },
  logoBox: { backgroundColor: '#fff', overflow: 'hidden', borderWidth: 1, borderColor: C.line }, // weiß, damit dunkle Logos auch im Dark Mode lesbar sind
  name: { fontSize: 16, fontWeight: '800', color: C.ink },
  px: { fontSize: 16, fontWeight: '800', color: C.ink },
  big: { fontSize: 34, fontWeight: '900', color: C.ink, letterSpacing: -1 },
  chart: { marginTop: 10, minHeight: 200, justifyContent: 'center', backgroundColor: C.card, borderRadius: 18, padding: 10, borderWidth: 1, borderColor: C.line },
  lesson: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.accent, borderRadius: 18, padding: 14, marginTop: 16 },
  lessonL: { fontSize: 11, fontWeight: '800', letterSpacing: 1, color: C.onAccent, opacity: 0.75 },
  lessonT: { fontSize: 16, fontWeight: '900', color: C.onAccent, marginTop: 1 },
  lessonX: { fontSize: 13.5, color: C.onAccent, marginTop: 3, lineHeight: 18 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: { backgroundColor: C.tile, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 18, borderWidth: 1, borderColor: C.line },
  chipT: { fontSize: 16, fontWeight: '800', color: C.ink },
  back: { flexDirection: 'row', alignItems: 'center', gap: 2, alignSelf: 'flex-start', paddingVertical: 6 },
  backT: { fontSize: 15, fontWeight: '700', color: C.ink },
  lock: { width: 84, height: 84, borderRadius: 28, backgroundColor: C.deep, alignItems: 'center', justifyContent: 'center' },
});
let s: ReturnType<typeof mk>;
onStyles(() => { s = mk(); });
