'use no memo';
// Echte Kurse ohne Konto: 15 bekannte Werte, eine einfache Aktienseite und ein Spielgeld-Depot auf dem Gerät.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Image, Platform, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SvgXml } from 'react-native-svg';
import { Text } from './Extras';
import { GText } from './Glossary';
import { FadeUp, PopIn, SpringPressable as Tap } from './Spring';
import { Btn, Change, Disclaimer, Notice, Segmented } from './ui';
import { PriceChart } from './PriceChart';
import { DayCard, HowTo, MoodCard, TaskCard } from './MarketLearn';
import { TradeSheet, type TradeAsk } from './TradeSheet';
import { C, onStyles, sound } from '../lib/feedback';
import { CHAPTERS } from '../lib/chapters';
import { date, money, pct, stamp } from '../lib/format';
import { LESSONS } from './Lessons';
import * as R from '../lib/realMarket';
import * as L from '../lib/marketLearn';

type LessonState = 'done' | 'open' | 'locked';
type Props = {
  unlocked: boolean;
  onLesson: (id: string) => void;
  onPath: () => void;
  onTravel: () => void; // zur Zeitreise
  lessonState: (id: string) => LessonState;
  toast: (msg: string) => void;
  onProgress: () => void; // nach einem Kauf oder einer geschafften Aufgabe: Abzeichen prüfen
  req?: { n: number; key: string | null } | null; // von außen geöffnet, zum Beispiel nach einer Lektion
  onReqDone?: () => void;
  scroll: { y: () => number; to: (y: number) => void }; // die Seite scrollt in MainApp
  onSheet?: (open: boolean) => void; // Kauf-Fenster offen: Abzeichen-Fenster warten so lange
};

const lessonTitle = (id: string) => LESSONS.find((l) => l.id === id)?.title ?? 'Lektion';
const chapterNo = (id: string) => CHAPTERS.findIndex((c) => c.lessons.includes(id)) + 1;
const AMOUNTS = [50, 100, 250, 500];
// Eigener Betrag: nur Ziffern und ein Komma (oder Punkt), höchstens zwei Stellen dahinter
const cleanAmt = (t: string) => { const m = t.replace(/[^0-9.,]/g, '').match(/^(\d{0,6})([.,]\d{0,2})?/); return m ? m[1] + (m[2] ?? '') : ''; };
const amtOf = (t: string) => { const v = Number(t.replace(',', '.')); return t && Number.isFinite(v) ? Math.round(v * 100) / 100 : null; };
const deAmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(2)).replace('.', ',');
const KINDS: [R.Starter['kind'], string, string][] = [
  ['stock', 'Aktien', 'Jede ist ein Stück von einer einzelnen Firma.'],
  ['etf', 'ETFs', 'Jeder ist ein Paket aus vielen Firmen.'],
  ['crypto', 'Krypto', 'Hier steht keine Firma dahinter.'],
];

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

export function RealMarkets({ unlocked, onLesson, onPath, onTravel, lessonState, toast, onProgress, req, onReqDone, scroll, onSheet }: Props) {
  const [q, setQ] = useState<R.Loaded<R.Quotes> | null>(null);
  const [dep, setDep] = useState<R.RealDepot | null>(null);
  const [lrn, setLrn] = useState<L.LearnState | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [help, setHelp] = useState(false);
  const [gift, setGift] = useState<R.BudgetNews | null>(null); // neues Spielgeld, das die Seite kurz zeigt
  const bud = R.playBudget((id) => lessonState(id) === 'done'); // Spielgeld wächst mit den geschafften Kapiteln
  const listY = useRef(0); // Stelle in der Liste, zu der man von einer Firma zurückkommt

  const reload = useCallback(() => { R.loadQuotes().then(setQ); }, []);
  useEffect(() => {
    if (!unlocked) return;
    reload();
    Promise.all([R.loadDepot(), R.loadLearn()]).then(([d0, l]) => {
      // Neues Kapitel geschafft? Dann kommt jetzt das Spielgeld dafür dazu.
      const { d, news } = R.syncBudget(d0, bud.target);
      if (d !== d0) R.saveDepot(d);
      if (news) { setGift(news); if (news.added > 0) sound('coin'); }
      setDep(d); track(l, {}, d);
    });
  }, [unlocked, reload]);

  // Merkt sich, was man schon angeschaut und geschafft hat. Neue Aufgaben werden kurz gefeiert.
  const track = (old: L.LearnState, patch: Partial<L.LearnState>, d: R.RealDepot) => {
    const next = { ...old, ...patch };
    next.done = L.tasksDone(next, d);
    const fresh = next.done.length > old.done.length;
    setLrn(next);
    R.saveLearn(next).then(() => { if (fresh) onProgress(); });
    const left = L.TASKS.length - next.done.length;
    if (fresh && old.intro) toast('Aufgabe geschafft! ' + (left ? 'Noch ' + left + '.' : 'Das waren alle.'));
  };
  const show = (k: string) => {
    if (!lrn || !dep) return;
    listY.current = open ? listY.current : scroll.y();
    setOpen(k);
    scroll.to(0);
    if (!lrn.seen.includes(k)) track(lrn, { seen: [...lrn.seen, k] }, dep);
  };
  const back = () => { setOpen(null); setTimeout(() => scroll.to(listY.current), 30); };

  // Nach einer Lektion oder Mission direkt beim passenden Wert landen
  const ready = !!q && !!dep && !!lrn;
  useEffect(() => {
    if (!req || !ready) return;
    if (req.key) show(req.key);
    onReqDone?.();
  }, [req?.n, ready]);
  // Android: Die Zurück-Taste führt von einer Firma zur Liste
  useEffect(() => {
    if (!open) return;
    const h = BackHandler.addEventListener('hardwareBackPress', () => { back(); return true; });
    return () => h.remove();
  }, [open]);

  if (!unlocked) return <Locked onLesson={() => onLesson(R.UNLOCK_LESSON)} onPath={onPath} />;
  if (!q || !dep || !lrn) return <View style={{ paddingTop: 60 }}><ActivityIndicator color={C.lime} /></View>;

  const rate = q.data?.usdToEur ?? null;
  const pxOf = (k: string) => R.priceEur(q.data?.quotes[k], rate);
  const canTrade = q.source === 'live' || (!!q.data && Date.now() - q.data.savedAt < R.TRADE_MAX_AGE_MS);
  const put = (d: R.RealDepot) => { setDep(d); R.saveDepot(d).then(onProgress); track(lrn, {}, d); };

  if (open) {
    return (
      <FadeUp key={open}>
        <Detail k={open} quotes={q} dep={dep} canTrade={canTrade} pxOf={pxOf} lesson={lessonState(R.starter(open)!.lesson)}
          onBack={back} onLesson={onLesson} onDepot={put} onYear={() => { if (!lrn.year) track(lrn, { year: true }, dep); }} onSheet={onSheet} />
      </FadeUp>
    );
  }

  const v = R.depotValue(dep, pxOf);
  const mood = q.data ? L.marketMood(q.data.quotes) : null;
  const tip = L.depotTip(dep, pxOf);
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Text style={[s.h1, { flex: 1 }]}>Echte Märkte</Text>
        {lrn.intro ? <Tap onPress={() => setHelp((x) => !x)} style={s.help} accessibilityLabel="So liest du diese Seite"><Ionicons name="help" size={20} color={C.ink} /></Tap> : null}
      </View>
      <Text style={s.sub}>Echte Kurse, aber nur Spielgeld.</Text>
      {!lrn.intro || help ? <FadeUp><HowTo onClose={() => { setHelp(false); if (!lrn.intro) track(lrn, { intro: true }, dep); }} /></FadeUp> : null}
      {gift ? <BudgetGift news={gift} onClose={() => setGift(null)} /> : null}

      <FadeUp i={0} style={s.total}>
        <Text style={s.totalL}>DEIN SPIELGELD-DEPOT</Text>
        <Text style={s.totalN}>{money(v.total)}</Text>
        <View style={s.two}>
          <View style={s.tile}><Text style={s.tileL}>FREI</Text><Text style={s.tileN}>{money(dep.cash)}</Text></View>
          <View style={s.tile}><Text style={s.tileL}>{v.gain <= -0.005 ? 'MINUS' : 'PLUS'}</Text><Text style={[s.tileN, { color: v.gain >= 0.005 ? C.mint : v.gain <= -0.005 ? C.coral : '#fff' }]}>{money(v.gain, 'EUR', { sign: true })}</Text></View>
        </View>
        <View style={s.tip}>
          <Ionicons name="school" size={17} color={C.lime} style={{ marginTop: 1 }} />
          <Text style={s.tipT}>{bud.next ? 'Kapitel „' + bud.next.n + '“ schaffen: +' + money(R.BUDGET_STEP) + ' Spielgeld' : 'Du hast dir alles Spielgeld erlernt: ' + money(bud.target)}</Text>
        </View>
        {tip ? <View style={s.tip}><Ionicons name="bulb" size={17} color={C.lime} style={{ marginTop: 1 }} /><Text style={s.tipT}>{tip}</Text></View> : null}
      </FadeUp>

      {lrn.intro && !lrn.hidden ? <FadeUp i={1}><TaskCard done={lrn.done} onHide={() => track(lrn, { hidden: true }, dep)} /></FadeUp> : null}
      {mood ? <FadeUp i={2}><MoodCard mood={mood} hint={q.source === 'live' ? L.openHint(q.data!.quotes) : null} /></FadeUp> : null}
      <Status q={q} onRetry={reload} />

      {KINDS.map(([kind, label, sub]) => (
        <View key={kind}>
          <Text style={s.sec}>{label}</Text>
          <Text style={s.secS}>{sub}</Text>
          {R.STARTERS.filter((x) => x.kind === kind).map((x) => {
            const r = q.data?.quotes[x.key];
            const px = pxOf(x.key);
            const own = dep.pos[x.key];
            return (
              <FadeUp key={x.key} i={1 + R.STARTERS.indexOf(x)}>
              <Tap onPress={() => show(x.key)} style={s.row} accessibilityLabel={x.name}>
                <Logo x={x} path={q.data?.logos?.[x.key]} />
                <View style={{ flex: 1 }}>
                  <Text style={s.name}>{x.name}</Text>
                  <Text style={[s.meta, own && { color: C.green, fontWeight: '800' }]}>{own ? 'Im Depot: ' + money(px === null ? own.cost : own.sh * px) : x.tag}</Text>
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

      <Tap onPress={onTravel} style={[s.row, { marginTop: 14 }]} accessibilityLabel="Zur Zeitreise">
        <View style={s.ico}><Ionicons name="hourglass" size={22} color={C.green} /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.name}>Hier passiert dir zu wenig?</Text>
          <Text style={s.meta}>In der Zeitreise erlebst du Monate in einer Minute.</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={C.mute} />
      </Tap>
      <Disclaimer extra="Kurse können verzögert sein. Die Umrechnung in Euro ist vereinfacht." />
    </View>
  );
}

// Neues Spielgeld: kurz zeigen, woher es kommt. Es gibt nur Spielgeld, nie echtes Geld.
function BudgetGift({ news, onClose }: { news: R.BudgetNews; onClose: () => void }) {
  const title = news.kind === 'first' ? 'Dein Startgeld: ' + money(news.total) : news.kind === 'more' ? '+' + money(news.added) + ' Spielgeld' : 'Neu: Spielgeld fürs Lernen';
  const text = news.kind === 'first' ? 'So bekommst du Spielgeld: ' + money(R.BUDGET_START) + ' zum Start und ' + money(R.BUDGET_STEP) + ' für jedes geschaffte Kapitel.'
    : news.kind === 'more' ? 'Für dein geschafftes Kapitel. Je mehr du lernst, desto mehr kannst du hier üben.'
    : 'Statt 10.000 € auf einmal wächst dein Spielgeld jetzt mit jedem Kapitel. Deine Käufe bleiben, wie sie sind.';
  return (
    <PopIn style={s.gift}>
      <View style={s.giftIc}><Ionicons name={news.kind === 'rule' ? 'school' : 'gift'} size={22} color="#3A2600" /></View>
      <View style={{ flex: 1 }}><Text style={s.giftH}>{title}</Text><Text style={s.giftT}>{text}</Text></View>
      <Tap onPress={onClose} style={s.giftX} accessibilityLabel="Hinweis schließen"><Ionicons name="close" size={18} color={C.mute} /></Tap>
    </PopIn>
  );
}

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
      <Tap onPress={onRetry} accessibilityLabel="Kurse neu laden"><Ionicons name="refresh" size={20} color={C.ink} /></Tap>
    </View>
  );
}

function Detail({ k, quotes, dep, canTrade, pxOf, lesson, onBack, onLesson, onDepot, onYear, onSheet }: {
  k: string; quotes: R.Loaded<R.Quotes>; dep: R.RealDepot; canTrade: boolean; pxOf: (key: string) => number | null; lesson: LessonState;
  onBack: () => void; onLesson: (id: string) => void; onDepot: (d: R.RealDepot) => void; onYear: () => void; onSheet?: (open: boolean) => void;
}) {
  const x = R.starter(k)!;
  const r = quotes.data?.quotes[k];
  const px = pxOf(k);
  const [range, setRange] = useState<L.Range>('1M');
  const [candles, setCandles] = useState(false); // Linie oder Kerzen
  const [h, setH] = useState<R.Loaded<R.Hist> | null>(null);
  const [tries, setTries] = useState(0);
  const [msg, setMsg] = useState<{ title: string; text: string; bad?: boolean } | null>(null);
  const [ask, setAsk] = useState<TradeAsk | null>(null); // offenes Kauf- oder Verkaufs-Fenster
  const [amt, setAmt] = useState(''); // eigener Betrag, so wie getippt
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    let on = true;
    setH(null);
    R.loadHistory(k).then((y) => { if (on) setH(y); });
    return () => { on = false; };
  }, [k, tries]);
  // Der Datenanbieter erlaubt nur wenige Abrufe pro Minute: einmal von selbst nochmal versuchen
  useEffect(() => {
    if (!h || h.data || tries > 0) return;
    const id = setTimeout(() => setTries(1), 20_000);
    return () => clearTimeout(id);
  }, [h, tries]);

  const weekly = range !== '1M'; // bei langen Zeiträumen steht eine Kerze für eine Woche
  const year = useMemo(() => (h?.data ? R.anchorToQuote(h.data, r) : null), [h, r]); // der Verlauf endet genau beim Kurs oben
  const part = useMemo(() => (year ? L.cut(year, range) : null), [year, range]);
  const shown = useMemo(() => (part && candles && weekly ? L.toWeeks(part) : part), [part, candles, weekly]);
  const note = L.explainDay(x, r, year ? L.typicalMove(year) : null, quotes.data?.quotes[R.WORLD]);

  const own = dep.pos[k];
  const worth = own && px !== null ? own.sh * px : null;
  const gain = own && worth !== null ? worth - own.cost : 0;
  const tradeOk = canTrade && px !== null;
  const isOpen = r?.ok ? r.quote.isMarketOpen : null;
  // Kaufen und Verkaufen laufen über das Fenster unten (TradeSheet): erst erklären, dann bestätigen
  const doBuy = (eur: number) => { if (!tradeOk) return; setMsg(null); setAsk({ side: 'buy', x, eur, sh: eur / px!, px: px!, have: own?.sh || 0 }); };
  const typed = amtOf(amt);
  const typedErr = typed === null ? null : typed < R.MIN_ORDER ? 'Mindestens 1 €.' : typed > dep.cash + 0.001 ? 'So viel Spielgeld hast du nicht frei.' : null;
  const typedOk = typed !== null && !typedErr;
  const maxEur = Math.floor(dep.cash * 100 + 1e-6) / 100; // alles Freie, auf den Cent abgerundet
  const buyTyped = () => { if (typedOk) doBuy(typed); };
  const doSell = () => { if (!tradeOk || !own || worth === null) return; setMsg(null); setAsk({ side: 'sell', x, eur: worth, sh: own.sh, px: px!, cost: own.cost }); };
  const confirmTrade = (a: TradeAsk): string | null => {
    const res = a.side === 'buy' ? R.buy(dep, k, a.eur, a.px) : R.sell(dep, k, 'all', a.px);
    if (!res.ok) return res.err;
    onDepot(res.d);
    if (a.side === 'buy') setAmt('');
    setMsg(a.side === 'buy' ? L.buyNote(x, a.eur, a.eur / a.px, isOpen) : L.sellNote(x, a.cost ?? a.eur, a.eur));
    return null;
  };

  return (
    <View>
      <Tap onPress={onBack} style={s.back} accessibilityLabel="Zurück"><Ionicons name="chevron-back" size={22} color={C.ink} /><Text style={s.backT}>Märkte</Text></Tap>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10 }}>
        <Logo x={x} path={quotes.data?.logos?.[k]} size={52} />
        <View style={{ flex: 1 }}>
          <Text style={s.h1}>{x.name}</Text>
          <Text style={s.meta}>{x.kind === 'stock' ? 'Aktie · ' + x.tag : x.tag}</Text>
        </View>
      </View>
      <GText style={[s.body, { marginTop: 10 }]}>{x.about}</GText>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, marginTop: 12 }}>
        <Text style={s.big}>{px === null ? '–' : money(px)}</Text>
        <View style={{ paddingBottom: 6 }}><Change v={r && r.ok ? r.quote.changePercent : null} /></View>
      </View>
      {r && r.ok ? <Text style={s.meta}>{money(r.quote.price, r.quote.currency)} an der Börse · Stand {stamp(r.quote.asOf)}{r.quote.basis === 'close' ? ', neu einmal am Tag' : ''}</Text> : null}

      {!h ? <View style={s.wait}><ActivityIndicator color={C.lime} /></View> : note ? <DayCard note={note} /> : null}

      <View style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1 }}><Segmented small items={[['1M', '1 Monat'], ['6M', '6 Monate'], ['1Y', '1 Jahr']]} value={range} onChange={(v) => { setRange(v); if (v === '1Y') onYear(); }} /></View>
        <Tap onPress={() => setCandles((v) => !v)} style={[s.kind, candles && s.kindOn]} accessibilityLabel={candles ? 'Kerzen ausschalten' : 'Kerzen einschalten'}>
          <Ionicons name="stats-chart" size={14} color={candles ? C.onAccent : C.mute} />
          <Text style={[s.kindT, candles && { color: C.onAccent }]}>Kerzen</Text>
        </Tap>
      </View>
      <View style={s.chart}>
        {!h ? <ActivityIndicator color={C.lime} /> : h.data && shown ? (
          <>
            <PriceChart candles={shown} currency={h.data.currency} height={200} mode={candles ? 'candles' : 'line'} fmtTime={(t) => date(t)} sticky />
            <Text style={s.cap}>{candles ? L.candleText(shown, weekly) : L.rangeText(shown, range, h.data.currency)}</Text>
            {h.source === 'saved' ? <Text style={s.meta}>Gerade keine Verbindung. Verlauf vom {date(h.data.savedAt)}.</Text> : null}
            <View style={s.look}>
              <Ionicons name="eye" size={18} color={C.green} style={{ marginTop: 1 }} />
              <Text style={s.lookT}><Text style={{ fontWeight: '900', color: C.ink }}>Schau genau hin: </Text>{x.look}</Text>
            </View>
          </>
        ) : (
          <View style={{ alignItems: 'center', padding: 12 }}>
            <Text style={[s.meta, { textAlign: 'center', lineHeight: 19 }]}>Den Verlauf gibt es gerade nicht. Oft klappt es nach einer Minute wieder.</Text>
            <Btn t="Nochmal versuchen" alt icon="refresh" go={() => setTries((n) => n + 1)} />
          </View>
        )}
      </View>

      <LessonCard x={x} state={lesson} onPress={() => onLesson(x.lesson)} />

      <Text style={s.sec}>Mit Spielgeld üben</Text>
      {own ? (
        <View style={[s.total, { marginTop: 0, marginBottom: 12, padding: 14 }]}>
          <View style={[s.two, { marginTop: 0 }]}>
            <View style={s.tile}><Text style={s.tileL}>BEZAHLT</Text><Text style={s.tileN}>{money(own.cost)}</Text></View>
            <View style={s.tile}><Text style={s.tileL}>JETZT WERT</Text><Text style={s.tileN}>{money(worth ?? own.cost)}</Text></View>
          </View>
          <Text style={s.gain}>
            {Math.abs(gain) < 0.005 ? 'Noch kein Plus und kein Minus.' : (
              <><Text style={{ fontWeight: '900', color: gain > 0 ? C.mint : C.coral }}>{gain > 0 ? 'Plus' : 'Minus'} {money(Math.abs(gain))} ({pct(gain / own.cost)})</Text>{' Endgültig wird es erst, wenn du verkaufst.'}</>
            )}
          </Text>
        </View>
      ) : null}
      {!tradeOk ? (
        <Text style={[s.body, { color: C.coral }]}>Kaufen und verkaufen geht nur mit einem aktuellen Kurs. Versuch es gleich nochmal.</Text>
      ) : (
        <>
          <Text style={s.body}>Für wie viel willst du {own ? 'nachkaufen' : 'kaufen'}? Du hast noch {money(dep.cash)} frei.</Text>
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
          {/* Eigener Betrag, z. B. der Rest von 76,94 €. Max trägt alles Freie ein, Kaufen öffnet dasselbe Fenster wie die Knöpfe oben. */}
          <View style={s.ownRow}>
            <View style={[s.field, typing && { borderColor: C.accent }, !!typedErr && { borderColor: C.coral }]}>
              <TextInput value={amt} onChangeText={(t) => setAmt(cleanAmt(t))} onFocus={() => setTyping(true)} onBlur={() => setTyping(false)} onSubmitEditing={buyTyped}
                placeholder="Eigener Betrag" placeholderTextColor={C.mute} keyboardType="decimal-pad" inputMode="decimal" returnKeyType="done" maxLength={9}
                style={s.input} accessibilityLabel="Eigener Betrag in Euro" />
              <Text style={s.eur}>€</Text>
            </View>
            <View style={maxEur < R.MIN_ORDER ? { opacity: 0.4 } : undefined}>
              <Tap onPress={() => setAmt(deAmt(maxEur))} disabled={maxEur < R.MIN_ORDER} style={s.chip} accessibilityLabel={'Alles Freie eintragen: ' + money(maxEur)}><Text style={s.chipT}>Max</Text></Tap>
            </View>
            <View style={typedOk ? undefined : { opacity: 0.4 }}>
              <Tap onPress={buyTyped} disabled={!typedOk} style={[s.chip, s.buyChip]} accessibilityLabel={typedOk ? 'Für ' + money(typed) + ' kaufen' : 'Kaufen, erst einen Betrag eintragen'}><Text style={[s.chipT, { color: C.onAccent }]}>Kaufen</Text></Tap>
            </View>
          </View>
          {typedErr ? <Text style={s.fieldErr}>{typedErr}</Text> : null}
          {own ? <Btn t="Alles verkaufen" alt go={doSell} /> : null}
        </>
      )}
      {msg ? <FadeUp key={msg.title + dep.tx.length}><Notice icon={msg.bad ? 'alert-circle' : 'checkmark-circle'} tone={msg.bad ? 'bad' : 'ok'} title={msg.title}>{msg.text}</Notice></FadeUp> : null}
      <View style={{ height: 8 }} />
      <Disclaimer extra="Keine Empfehlung zum Kauf oder Verkauf." />
      <TradeSheet ask={ask} onConfirm={confirmTrade} onClose={() => setAsk(null)} onOpen={onSheet} />
    </View>
  );
}

// Die passende Lektion. Ist sie noch nicht dran, steht nur da, wann sie kommt. Man wird nicht weggeschickt.
function LessonCard({ x, state, onPress }: { x: R.Starter; state: LessonState; onPress: () => void }) {
  const off = state === 'locked', fg = off ? C.ink : C.onAccent;
  const body = (
    <>
      <Ionicons name={off ? 'lock-closed' : 'school'} size={22} color={off ? C.mute : fg} />
      <View style={{ flex: 1 }}>
        <Text style={[s.lessonL, { color: off ? C.mute : fg }]}>{off ? 'DIE LEKTION DAZU KOMMT IN KAPITEL ' + chapterNo(x.lesson) : state === 'done' ? 'LEKTION GESCHAFFT' : 'PASST ZUR LEKTION'}</Text>
        <Text style={[s.lessonT, { color: fg }]}>{lessonTitle(x.lesson)}</Text>
        <Text style={[s.lessonX, { color: fg }]}>{x.link}</Text>
      </View>
      {off ? null : <Ionicons name={state === 'done' ? 'refresh' : 'chevron-forward'} size={20} color={fg} />}
    </>
  );
  if (off) return <View style={[s.lesson, s.lessonOff]}>{body}</View>;
  return <Tap onPress={onPress} style={s.lesson} accessibilityLabel={'Lektion ' + lessonTitle(x.lesson)}>{body}</Tap>;
}

const mk = () => StyleSheet.create({
  h1: { fontSize: 26, fontWeight: '900', color: C.ink, letterSpacing: -0.6 },
  sub: { fontSize: 14.5, color: C.mute, marginTop: 4, lineHeight: 20 },
  sec: { fontSize: 19, fontWeight: '900', color: C.ink, marginTop: 22, marginBottom: 8, letterSpacing: -0.3 },
  secS: { fontSize: 13.5, color: C.mute, marginTop: -6, marginBottom: 10 },
  body: { fontSize: 15, color: C.ink, lineHeight: 21 },
  meta: { fontSize: 13, color: C.mute, marginTop: 2 },
  total: { backgroundColor: C.deep, borderRadius: 24, padding: 18, marginTop: 16 },
  totalL: { color: C.lime, fontSize: 12, fontWeight: '800', letterSpacing: 1.2 },
  totalN: { color: '#fff', fontSize: 34, fontWeight: '900', letterSpacing: -1, marginVertical: 2 },
  two: { flexDirection: 'row', gap: 10, marginTop: 12 },
  tile: { flex: 1, backgroundColor: 'rgba(255,255,255,0.10)', borderRadius: 16, padding: 12 },
  tileL: { color: C.lime, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  tileN: { color: '#fff', fontSize: 17, fontWeight: '900', marginTop: 2 },
  tip: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 12 },
  gift: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 20, padding: 14, marginTop: 14, borderWidth: 1.5, borderColor: '#FFC94A' },
  giftIc: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#FFC94A', alignItems: 'center', justifyContent: 'center' },
  giftH: { color: C.ink, fontSize: 16.5, fontWeight: '900' },
  giftT: { color: C.mute, fontSize: 13.5, lineHeight: 19, fontWeight: '600', marginTop: 2 },
  giftX: { padding: 6, alignSelf: 'flex-start' },
  tipT: { flex: 1, color: 'rgba(255,255,255,0.88)', fontSize: 13.5, lineHeight: 19, fontWeight: '600' },
  gain: { color: 'rgba(255,255,255,0.88)', fontSize: 13.5, lineHeight: 19, fontWeight: '600', marginTop: 10 },
  help: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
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
  wait: { minHeight: 132, marginTop: 12, borderRadius: 20, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: C.tile, borderRadius: 12, paddingVertical: 9, paddingHorizontal: 11 },
  kindOn: { backgroundColor: C.accent },
  kindT: { color: C.mute, fontSize: 13, fontWeight: '700' },
  cap: { color: C.ink, fontSize: 14, lineHeight: 20, fontWeight: '600', marginTop: 10, opacity: 0.85 },
  look: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderTopWidth: 1, borderTopColor: C.line, marginTop: 10, paddingTop: 10 },
  lookT: { flex: 1, color: C.ink, fontSize: 14, lineHeight: 20, fontWeight: '600' },
  lesson: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.accent, borderRadius: 18, padding: 14, marginTop: 16 },
  lessonL: { fontSize: 11, fontWeight: '800', letterSpacing: 1, color: C.onAccent, opacity: 0.75 },
  lessonT: { fontSize: 16, fontWeight: '900', color: C.onAccent, marginTop: 1 },
  lessonX: { fontSize: 13.5, color: C.onAccent, marginTop: 3, lineHeight: 18 },
  lessonOff: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: { backgroundColor: C.tile, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 10, minWidth: 68, alignItems: 'center', borderWidth: 1, borderColor: C.line }, // vier passen auch auf schmale Handys in eine Zeile
  chipT: { fontSize: 16, fontWeight: '800', color: C.ink },
  ownRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  field: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: C.tile, borderRadius: 14, borderWidth: 1, borderColor: C.line, paddingHorizontal: 12 },
  input: { flex: 1, minWidth: 0, paddingVertical: 10, fontSize: 16, fontFamily: 'Nunito_800ExtraBold', color: C.ink, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null) }, // Fokus zeigt der Rand des Felds
  eur: { fontSize: 16, fontWeight: '800', color: C.mute, marginLeft: 4 },
  buyChip: { backgroundColor: C.accent, borderColor: C.accent },
  fieldErr: { color: C.coral, fontSize: 13, fontWeight: '700', marginTop: 6 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 2, alignSelf: 'flex-start', paddingVertical: 6 },
  backT: { fontSize: 15, fontWeight: '700', color: C.ink },
  lock: { width: 84, height: 84, borderRadius: 28, backgroundColor: C.deep, alignItems: 'center', justifyContent: 'center' },
});
let s: ReturnType<typeof mk>;
onStyles(() => { s = mk(); });
