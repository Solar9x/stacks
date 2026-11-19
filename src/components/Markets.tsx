'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Extras';
import { SpringPressable as Tap } from './Spring';
import { AssetLogo, Change, Loading, Notice, Section } from './ui';
import { C, onStyles } from '../lib/feedback';
import { api, type QuoteResult, type SearchResult, type ServerConfig, type UniverseItem, type Venue } from '../lib/api';
import { useLogos } from '../lib/logos';
import { duration, FRESH, money, stamp, TYPE_DE } from '../lib/format';

type Group = 'popular' | 'equity' | 'fund' | 'crypto' | 'fx' | 'index';
type WatchItem = { key: string; name: string | null; exchange: string | null; quote: QuoteResult };
type BrowseItem = { key: string; name: string; ticker: string; market: string; type: string | null; exchange: string | null; currency: string | null; quote: QuoteResult | null };
const TABS: [Group, string][] = [['popular', 'Bekannt'], ['equity', 'Aktien'], ['fund', 'Fonds'], ['crypto', 'Krypto'], ['fx', 'Devisen'], ['index', 'Indizes']];

export function QuoteRow({ k, name, sub, q, logo, onPress }: { k: string; name: string; sub?: string; q?: QuoteResult | null; logo?: import('../lib/logos').LogoMapping | null; onPress: () => void }) {
  const sym = k.split(':')[0];
  const ok = q && q.ok ? q : null;
  return (
    <Tap onPress={onPress} style={m.row}>
      <AssetLogo logo={logo} symbol={sym} category={ok?.quote.type === 'ETF' ? 'fund' : undefined} />
      <View style={{ flex: 1 }}>
        <Text style={m.rowT} numberOfLines={1}>{name}</Text>
        <Text style={m.rowS} numberOfLines={1}>{sub ?? k.replace(':', ' · ')}</Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        {ok ? (
          <>
            <Text style={m.px}>{money(ok.quote.price, ok.quote.currency)}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              {ok.freshness !== 'realtime' && <View style={[m.fdot, { backgroundColor: ok.freshness === 'closed' ? C.mute : ok.freshness === 'stale' ? C.coral : '#E8A100' }]} />}
              <Change v={ok.quote.changePercent} size={13} />
            </View>
          </>
        ) : q && !q.ok ? (
          <Text style={m.na}>{q.code === 'rate_limited' ? 'gleich wieder' : q.code === 'plan_restricted' ? 'nicht im Tarif' : 'kein Kurs'}</Text>
        ) : null}
      </View>
    </Tap>
  );
}

export function Markets({ cfg, open, watchFirst }: { cfg: ServerConfig; open: (key: string) => void; watchFirst?: boolean }) {
  const [group, setGroup] = useState<Group>('popular');
  const [items, setItems] = useState<Record<string, UniverseItem[] | undefined>>({});
  const [watch, setWatch] = useState<WatchItem[] | null>(null);
  const [venues, setVenues] = useState<Venue[] | null>(null);
  const [qText, setQText] = useState('');
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [searchErr, setSearchErr] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loadedAt, setLoadedAt] = useState(0);
  const timer = useRef<any>(null);
  const [browse, setBrowse] = useState<Record<string, { items: BrowseItem[]; next: string | null } | undefined>>({});
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [synced, setSynced] = useState<boolean | null>(null);

  const fillQuotes = useCallback((keys: string[]) => {
    const pending = [...new Set(keys)];
    if (!pending.length) return;
    void (async () => {
      for (let i = 0; i < pending.length; i += 30) {
        const slice = pending.slice(i, i + 30);
        try {
          const r = await api<{ quotes: Record<string, QuoteResult> }>('GET', '/api/market/quotes?keys=' + slice.map(encodeURIComponent).join(','));
          setBrowse((o) => {
            let changed = false;
            const next = { ...o };
            for (const id of Object.keys(next)) {
              const page = next[id];
              if (!page) continue;
              const items = page.items.map((it) => (r.quotes[it.key] ? (changed = true, { ...it, quote: r.quotes[it.key] }) : it));
              if (items !== page.items) next[id] = { ...page, items };
            }
            return changed ? next : o;
          });
        } catch {
          // Names stay on screen. A missing price is shown as soon as this batch fails.
        }
      }
    })();
  }, []);
  const loadGroup = useCallback(async (g: Group, cursor?: string) => {
    try {
      if (g === 'popular') {
        const r = await api<{ items: UniverseItem[] }>('GET', '/api/market/universe?group=popular');
        setItems((o) => ({ ...o, popular: r.items }));
      } else {
        const r = await api<{ items: BrowseItem[]; next: string | null }>('GET', '/api/universe?class=' + g + '&limit=40' + (cursor ? '&cursor=' + encodeURIComponent(cursor) : ''));
        setBrowse((o) => ({ ...o, [g]: { items: cursor && o[g] ? [...o[g]!.items, ...r.items] : r.items, next: r.next } }));
        fillQuotes(r.items.map((i) => i.key));
      }
      setErr(null);
      setLoadedAt(Date.now());
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  }, [fillQuotes]);
  const loadWatch = useCallback(() => api<{ items: WatchItem[] }>('GET', '/api/watchlist').then((r) => setWatch(r.items)).catch(() => setWatch([])), []);

  useEffect(() => {
    api<{ venues: Venue[] }>('GET', '/api/market/status').then((r) => setVenues(r.venues)).catch(() => setVenues([]));
    api<{ classes: Record<string, number>; complete: boolean }>('GET', '/api/universe/counts').then((r) => { setCounts(r.classes); setSynced(r.complete); }).catch(() => setSynced(false));
    loadWatch();
  }, [loadWatch]);
  useEffect(() => { loadGroup(group); }, [group, loadGroup]);

  const onSearch = (t: string) => {
    setQText(t);
    clearTimeout(timer.current);
    if (t.trim().length < 1) { setResults(null); setSearchErr(null); return; }
    timer.current = setTimeout(async () => {
      try {
        const r = await api<{ results: SearchResult[] }>('GET', '/api/market/search?q=' + encodeURIComponent(t.trim()));
        setResults(r.results); setSearchErr(null);
      } catch (e) {
        setResults([]); setSearchErr(e instanceof Error ? e.message : String(e));
      }
    }, 400);
  };

  const list = group === 'popular' ? items.popular : browse[group]?.items;
  const logoKeys = [...(watch ?? []).map((w) => w.key), ...(results ?? []).map((r) => r.key), ...(list ?? []).map((x) => x.key)];
  const logos = useLogos(logoKeys);
  const venueName: Record<string, string> = { XNYS: 'New York (NYSE)', XNGS: 'NASDAQ', XETR: 'Xetra Frankfurt', XLON: 'London' };
  const throttled = list?.some((x) => x.quote && !x.quote.ok && x.quote.code === 'rate_limited');

  return (
    <>
      <Text style={m.hi}>Märkte</Text>
      <Text style={m.sub}>Echte Kurse von echten Börsen. Gehandelt wird mit virtuellem Geld.</Text>

      {!cfg.marketData.configured && (
        <Notice tone="warn" icon="construct" title="Kursdaten sind noch nicht eingerichtet">
          Ohne Datenanbieter zeigt die App bewusst keine Kurse an, statt welche zu erfinden. Wer den Server betreibt, trägt einen Massive-Schlüssel (MASSIVE_API_KEY) in die Server-Einstellungen ein.
        </Notice>
      )}

      <View style={m.search}>
        <Ionicons name="search" size={20} color={C.mute} />
        <TextInput value={qText} onChangeText={onSearch} placeholder="Firma, ETF, Krypto oder Kürzel" placeholderTextColor={C.mute} style={m.searchIn} autoCorrect={false} autoCapitalize="none" accessibilityLabel="Wertpapiere suchen" />
        {qText ? <Ionicons name="close-circle" size={20} color={C.mute} onPress={() => onSearch('')} /> : null}
      </View>

      {results !== null ? (
        <>
          <Section t="Suchergebnisse" />
          {searchErr ? <Notice tone="bad" icon="alert-circle">{searchErr}</Notice> : results.length === 0 ? <Text style={m.empty}>Nichts gefunden. Probiere den Firmennamen oder das Kürzel (z. B. AAPL).</Text> : results.map((r) => (
            <QuoteRow key={r.key} k={r.key} name={r.name} logo={logos[r.key]} sub={r.symbol + ' · ' + r.exchange + (r.currency ? ' · ' + r.currency : '') + (r.type ? ' · ' + (TYPE_DE[r.type] || r.type) : '')} onPress={() => open(r.key)} />
          ))}
          <Text style={m.fine}>Die Liste enthält den Katalog und Treffer der Börsensuche. Krypto und manche Auslandsbörsen haben hier keinen Kurs.</Text>
        </>
      ) : (
        <>
          {watch && (watch.length > 0 || watchFirst) && (
            <>
              <Section t="Deine Merkliste" />
              {watch.length === 0
                ? <Text style={m.empty}>Noch nichts gemerkt. Öffne eine Aktie und tippe auf den Stern.</Text>
                : watch.map((w) => <QuoteRow key={w.key} k={w.key} name={w.name || (w.quote.ok ? w.quote.quote.name : w.key)} q={w.quote} logo={logos[w.key]} onPress={() => open(w.key)} />)}
            </>
          )}

          {venues && venues.length > 0 && (
            <View style={m.venues}>
              {venues.map((v) => (
                <View key={v.code} style={m.venue}>
                  <View style={[m.vdot, { backgroundColor: v.isOpen ? C.mint : C.mute }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={m.vT} numberOfLines={1}>{venueName[v.code] || v.name}</Text>
                    <Text style={m.vS}>{v.isOpen ? 'offen' + (v.timeToClose ? ' · schließt in ' + duration(v.timeToClose) : '') : 'geschlossen' + (v.timeToOpen ? ' · öffnet in ' + duration(v.timeToOpen) : '')}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          <Section t="Entdecken" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ marginTop: 8 }}>
            {TABS.map(([id, label]) => (
              <Tap key={id} onPress={() => setGroup(id)} style={[m.chip, group === id && m.chipOn]}>
                <Text style={[m.chipT, group === id && { color: C.onAccent }]}>{label}{counts[id] ? ' ' + counts[id].toLocaleString('de-DE') : ''}</Text>
              </Tap>
            ))}
          </ScrollView>
          {group !== 'popular' && synced === false && !(list && list.length > 0) && <Notice icon="sync">Der Abgleich mit Massive läuft seitenweise. Die Liste wird voller, sobald weitere Seiten gespeichert sind.</Notice>}
          {(group === 'popular' || group === 'equity') && <Notice icon="time">Während die US-Börse offen ist, steht hier der letzte Tagesschluss. Der laufende Handel ist in diesem Tarif nicht enthalten.</Notice>}
          {group === 'fund' && <Notice icon="layers">Fonds und ETFs stehen mit dem Namen der Anteilsklasse. Ein Logo erscheint erst, wenn es zum Produkt geprüft wurde.</Notice>}
          {group === 'fx' && <Notice icon="swap-horizontal">Der Kurs ist der letzte Tagesschluss. Ein Logo gibt es nur, wenn Massive eines für genau dieses Paar liefert. Gehandelt wird hier nicht.</Notice>}
          {group === 'crypto' && <Notice icon="pulse">Der Kurs ist der letzte Tagesschluss von Massive. Das Logo kommt aus der geprüften Sammlung.</Notice>}
          {group === 'index' && <Notice icon="stats-chart">Der Stand ist der letzte Tagesschluss. Ein Index lässt sich nicht direkt kaufen.</Notice>}
          {err && <Notice tone="bad" icon="cloud-offline" action={{ t: 'Nochmal versuchen', go: () => loadGroup(group) }}>{err}</Notice>}
          {!list && !err ? <Loading /> : group === 'popular'
            ? (list as UniverseItem[] | undefined)?.map((x) => <QuoteRow key={x.key} k={x.key} name={x.name} q={x.quote} logo={logos[x.key]} onPress={() => open(x.key)} />)
            : (list as BrowseItem[] | undefined)?.map((x) => <QuoteRow key={x.key} k={x.key} name={x.name} q={x.quote} logo={logos[x.key]} sub={x.ticker + (x.exchange ? ' · ' + x.exchange : '') + (x.type ? ' · ' + (TYPE_DE[x.type] || x.type) : '')} onPress={() => open(x.key)} />)}
          {group !== 'popular' && browse[group]?.next ? <Tap onPress={() => loadGroup(group, browse[group]!.next!)} style={m.more}><Text style={m.moreT}>Weitere laden</Text></Tap> : null}
          {throttled && <Notice tone="warn" icon="hourglass" title="Kurz Pause">Der kostenlose Datentarif erlaubt nur wenige Kursabfragen pro Minute. Fehlende Kurse erscheinen gleich, wenn du die Liste erneut öffnest.</Notice>}
          {loadedAt > 0 && <Text style={m.fine}>Geladen {stamp(loadedAt)}. Punkt neben dem Kurs: gelb = verzögert, grau = Börse geschlossen, rot = veraltet. {FRESH.delayed.hint}</Text>}
        </>
      )}
    </>
  );
}

const mkM = () => StyleSheet.create({
  hi: { fontSize: 28, fontWeight: '700', letterSpacing: -0.6, color: C.ink },
  sub: { fontSize: 14.5, color: C.mute, fontWeight: '600', marginTop: 2, lineHeight: 20 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.card, borderRadius: 12, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, marginTop: 16 },
  searchIn: { flex: 1, fontSize: 16, color: C.ink, paddingVertical: 14, fontFamily: 'Outfit_500Medium' },
  venues: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  venue: { flexGrow: 1, flexBasis: '46%', minWidth: 240, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.card, borderRadius: 12, borderWidth: 1, borderColor: C.line, paddingVertical: 8, paddingHorizontal: 12 },
  vdot: { width: 9, height: 9, borderRadius: 5 },
  vT: { color: C.ink, fontWeight: '800', fontSize: 13.5 },
  vS: { color: C.mute, fontWeight: '600', fontSize: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 12, marginTop: 8 },
  rowT: { fontSize: 16, fontWeight: '800', color: C.ink, letterSpacing: -0.2 },
  rowS: { fontSize: 12.5, color: C.mute, fontWeight: '600', marginTop: 1 },
  px: { fontSize: 15.5, fontWeight: '900', color: C.ink, fontVariant: ['tabular-nums'] },
  fdot: { width: 7, height: 7, borderRadius: 4 },
  na: { fontSize: 12.5, color: C.mute, fontWeight: '700' },
  chip: { backgroundColor: C.card, borderRadius: 999, borderWidth: 1, borderColor: C.line, paddingVertical: 8, paddingHorizontal: 12 },
  chipOn: { backgroundColor: C.accent, borderColor: C.accent },
  chipT: { color: C.ink, fontWeight: '800', fontSize: 13.5 },
  more: { marginTop: 12, alignSelf: 'flex-start', backgroundColor: C.tile, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14 },
  moreT: { color: C.ink, fontWeight: '800' },
  fine: { color: C.mute, fontSize: 12, marginTop: 12, lineHeight: 17 },
});
let m: any;
onStyles(() => { m = mkM(); });
