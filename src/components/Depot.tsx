'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useEffect, useState } from 'react';
import { Dimensions, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { Logo, Text } from './Extras';
import { C, feedback, onStyles, sound } from '../lib/feedback';
import { SpringPressable as Tap } from './Spring';
import { confirm } from '../lib/confirm';
import * as M from '../lib/market';

const W = Dimensions.get('window').width;
const fmt0 = (x: number) => M.fmt(x).replace(',00', '');

// Liniendiagramm mit gestrichelter Startlinie
function Spark({ data, base, w, h, id }: any) {
  const n = data.length;
  const lo = Math.min(...data, base), hi = Math.max(...data, base), rg = hi - lo || 1;
  const P = data.map((v: number, i: number) => ({ x: n > 1 ? (i / (n - 1)) * (w - 12) + 6 : w / 2, y: h - 8 - ((v - lo) / rg) * (h - 16) }));
  const L = P[P.length - 1], by = h - 8 - ((base - lo) / rg) * (h - 16);
  const d = P.map((p: any, i: number) => (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(' ');
  return (
    <Svg width={w} height={h}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={C.lime} stopOpacity="0.4" />
          <Stop offset="1" stopColor={C.lime} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Line x1="0" x2={w} y1={by} y2={by} stroke="rgba(255,255,255,0.28)" strokeDasharray="4 5" />
      {n > 1 && <Path d={d + ` L${L.x} ${h} L${P[0].x} ${h} Z`} fill={`url(#${id})`} />}
      <Path d={d} stroke={C.lime} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Circle cx={L.x} cy={L.y} r={6} fill="#fff" stroke={C.lime} strokeWidth={3} />
    </Svg>
  );
}

const Btn = ({ t, go, alt, off, icon }: any) => (
  <Tap onPress={go} disabled={off} style={[D.btn, alt && D.btnAlt, off && { opacity: 0.4 }]}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      {icon ? <Ionicons name={icon} size={20} color={alt ? C.green : C.onAccent} /> : null}
      <Text style={[D.btnT, { color: alt ? C.green : C.onAccent }]}>{t}</Text>
    </View>
  </Tap>
);

// ---------- Szenario wählen ----------
// Die Zeitreise ist bewusst etwas anderes als das Spielgeld-Depot unter „Märkte“:
// Hier sind die Kurse ausgedacht, und du spulst ein ganzes Börsenjahr in ein paar Minuten vor.
function Picker({ onPick, onMarkets }: any) {
  return (
    <>
      <Text style={D.hi}>Freies Börsenjahr</Text>
      <Text style={D.sub}>Ohne Mission: Du kaufst und verkaufst selbst und spulst ein ganzes Jahr vor.</Text>
      <View style={D.intro}>
        {[
          ['play-forward', 'Du spulst Woche für Woche vor und siehst, was mit deinem Geld passiert.'],
          ['newspaper', 'Nachrichten, Dividenden und manchmal sogar eine Krise kommen vor. Die Kurse sind ausgedacht.'],
          ['school', 'So übst du gefahrlos, was du in den Lektionen gelernt hast.'],
        ].map(([ic, t]) => (
          <View key={ic} style={D.introRow}><Ionicons name={ic as any} size={18} color={C.green} /><Text style={D.introT}>{t}</Text></View>
        ))}
        {onMarkets ? (
          <Tap onPress={onMarkets} style={D.introLink}>
            <Ionicons name="trending-up" size={16} color={C.green} />
            <Text style={D.introLinkT}>Echte Kurse und dein Spielgeld-Depot findest du unter Märkte</Text>
            <Ionicons name="chevron-forward" size={16} color={C.green} />
          </Tap>
        ) : null}
      </View>
      <Text style={D.sec}>Wähle dein Szenario</Text>
      {M.SC.map((x) => (
        <Tap key={x.id} onPress={() => onPick(x.id)} style={D.card}>
          <View style={[D.ic, { backgroundColor: x.riskC + '2E' }]}><Ionicons name={x.icon as any} size={26} color={x.riskC} /></View>
          <View style={{ flex: 1 }}>
            <Text style={D.cardT}>{x.name}</Text>
            <Text style={D.sub2}>{x.blurb}</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              <View style={[D.pill, { backgroundColor: x.riskC }]}><Text style={D.pillT}>{x.risk}</Text></View>
              <View style={D.pillAlt}><Text style={D.pillAltT}>{fmt0(x.capital)}</Text></View>
            </View>
          </View>
        </Tap>
      ))}
      <Text style={D.note}>Ausgedachte Kurse und Spielgeld. Keine Anlageberatung.</Text>
    </>
  );
}

// ---------- Einzelne Position: Details, Kaufen, Verkaufen ----------
function PositionSheet({ d, id, onClose, put }: any) {
  const s = M.STOCKS.find((x) => x.id === id)!;
  const [amt, setAmt] = useState('50');
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const px = d.px[id], v = M.val(d, id), g = M.gain(d, id), sh = d.pos[id] ? d.pos[id].sh : 0;
  const cost = d.pos[id] ? d.pos[id].cost : 0, wk = M.weekly(d, id);
  const over = d.w >= M.WEEKS; // Das Jahr ist vorbei, dann wird nichts mehr gekauft oder verkauft
  const n = Math.round(parseFloat(amt.replace(',', '.')) * 100) / 100 || 0;
  const buyErr = n < 1 ? 'Mindestens 1 €' : n > d.cash + 1e-9 ? 'So viel hast du nicht frei (' + M.fmt(d.cash) + ')' : '';
  const sellErr = sh === 0 ? 'Du besitzt noch keine Anteile' : n < 1 ? 'Mindestens 1 €' : n > v + 0.005 ? 'Mehr als du besitzt (' + M.fmt(v) + ')' : '';
  const go = (kind: 'buy' | 'sell') => {
    const r = kind === 'buy' ? M.buy(d, id, n) : M.sell(d, id, n);
    if (!r.ok) { feedback.bad(); setMsg({ ok: false, t: r.err }); return; }
    feedback.ok(); put(r.d);
    const g = Math.round((r.d.real - d.real) * 100) / 100; // Plus oder Minus aus diesem Verkauf
    setMsg({ ok: true, t: kind === 'buy' ? 'Gekauft für ' + M.fmt(n) + '. Ab jetzt geht dieses Geld mit dem Kurs mit, rauf und runter.'
      : 'Verkauft für ' + M.fmt(n) + '.' + (g === 0 ? '' : ' Das ' + (g > 0 ? 'Plus' : 'Minus') + ' von ' + M.fmt(Math.abs(g)) + ' ist jetzt endgültig.') });
  };
  const Stat = ({ l, v: val, c, h }: any) => (
    <View style={D.stat}><Text style={D.statL}>{l}</Text><Text style={[D.statV, c && { color: c }]}>{val}</Text>{h ? <Text style={D.statH}>{h}</Text> : null}</View>
  );
  const gc = g.eur >= 0 ? C.mint : C.coral;
  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={D.back}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <View style={D.sheet}>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Logo x={s} />
              <View style={{ flex: 1 }}>
                <Text style={D.cardT}>{s.n}</Text>
                <Text style={D.sub2}>{s.sector} · {s.about}</Text>
              </View>
              <Pressable onPress={onClose} hitSlop={12} style={D.close}><Ionicons name="close" size={20} color={C.ink} /></Pressable>
            </View>

            <View style={[D.total, { marginTop: 14 }]}>
              <Text style={D.totalL}>KURS HEUTE</Text>
              <Text style={[D.totalN, { fontSize: 34 }]}>{M.fmt(px)}</Text>
              {d.w > 0 ? <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}><Ionicons name={wk >= 0 ? 'caret-up' : 'caret-down'} size={16} color={wk >= 0 ? C.up : '#FF9D8F'} /><Text style={{ color: wk >= 0 ? C.lime : '#FF9D8F', fontWeight: '800' }}> {M.pc(Math.abs(wk), false)} zur Vorwoche</Text></View> : null}
              <Spark data={d.ph[id]} base={d.ph[id][0]} w={W - 40 - 36} h={90} id={'p' + id} />
            </View>

            <View style={D.grid}>
              <Stat l="ANTEILE" v={sh.toFixed(3).replace('.', ',')} h="So viele Stücke besitzt du" />
              <Stat l="GEKAUFT FÜR" v={M.fmt(cost)} h="So viel hast du dafür bezahlt" />
              <Stat l="AKTUELLER WERT" v={M.fmt(v)} h="So viel ist es heute wert" />
              <Stat l="PLUS ODER MINUS" v={(g.eur > 0 ? '+' : '') + M.fmt(g.eur)} c={sh > 0 ? gc : undefined} h="Erst beim Verkaufen endgültig" />
              <Stat l="RENDITE" v={M.pc(g.pct)} c={sh > 0 ? gc : undefined} h="Dasselbe in Prozent" />
              <Stat l="DIVIDENDE IM JAHR" v={s.div > 0 ? M.pc(s.div, false) : 'keine'} h="Dein Teil vom Gewinn der Firma" />
            </View>

            <Text style={D.sec}>Betrag</Text>
<View style={[D.avail, n > d.cash + 1e-9 && { borderColor: C.coral, backgroundColor: C.badBg }]}>
<View style={[D.availIc, n > d.cash + 1e-9 && { backgroundColor: C.coral }]}><Ionicons name="wallet" size={22} color="#fff" /></View>
<View style={{ flex: 1 }}>
<Text style={D.availL}>FREIES SPIELGELD</Text>
<Text style={D.availN}>{M.fmt(d.cash)}</Text>
</View>
{!buyErr && <View style={{ alignItems: 'flex-end' }}><Text style={D.availL}>NACH DEM KAUF</Text><Text style={D.availS}>{M.fmt(d.cash - n)}</Text></View>}
</View>
            <View style={D.inputRow}>
              <TextInput value={amt} onChangeText={(t) => { setAmt(t); setMsg(null); }} keyboardType="decimal-pad" style={D.input} placeholderTextColor={C.mute} />
              <Text style={D.inputU}>€</Text>
            </View>
            <View style={D.chips}>
              {[10, 50, 100, 250].map((x) => (
                <Pressable key={x} onPress={() => { setAmt(String(x)); setMsg(null); }} style={[D.chip, n === x && D.chipOn]}><Text style={[D.chipT, n === x && { color: C.onAccent }]}>{x} €</Text></Pressable>
              ))}
              <Pressable onPress={() => { setAmt(String(Math.floor(d.cash * 100) / 100)); setMsg(null); }} style={D.chip}><Text style={D.chipT}>Max. kaufen</Text></Pressable>
              {sh > 0 && <Pressable onPress={() => { setAmt(String(Math.round(v * 100) / 100)); setMsg(null); }} style={D.chip}><Text style={D.chipT}>Alles verkaufen</Text></Pressable>}
            </View>
                        {msg && <Text style={[D.msg, { color: msg.ok ? C.mint : C.coral }]}>{msg.t}</Text>}
            {over ? <Text style={[D.msg, { color: C.mute }]}>Dein Jahr ist vorbei. Wähle ein neues Szenario, um wieder zu kaufen.</Text>
              : !msg && n > 0 && !!buyErr ? <Text style={[D.msg, { color: C.coral }]}>Kaufen: {buyErr}</Text> : null}

            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}><Btn t="Kaufen" go={() => go('buy')} off={over || !!buyErr} /></View>
              <View style={{ flex: 1 }}><Btn t="Verkaufen" alt go={() => go('sell')} off={over || !!sellErr} /></View>
            </View>
            <View style={{ height: 24 }} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ---------- Hauptansicht ----------
export default function Depot({ dep, onLearn, onMarkets, onSheet }: any) {
  const { d, put } = dep;
  const [open, setOpen] = useState<string | null>(null);
  const [allTx, setAllTx] = useState(false);
  // MainApp wissen lassen, ob das Kauf-Fenster offen ist: Dann wartet ein neues Abzeichen, bis es zu ist (zwei Fenster übereinander frieren das iPhone ein)
  useEffect(() => { onSheet?.(!!open); }, [open]);
  useEffect(() => () => onSheet?.(false), []);
  if (d === undefined) return null;
  if (d === null) return <Picker onPick={(id: string) => put(M.newGame(id))} onMarkets={onMarkets} />;

  const sc = M.SC.find((x) => x.id === d.sc) || M.SC[0];
  const tot = M.total(d), inv = M.invested(d), diff = tot - d.start, pct = diff / d.start;
  const over = d.w >= M.WEEKS;
  const today = d.log.filter((l: any) => l.w === d.w);
  const sp = M.spread(d);
  // Firmen, die du im Jahr hattest: selbst gekauft oder vom Szenario mitgegeben
  const bought = new Set([...Object.keys(sc.preset || {}), ...d.tx.filter((t: any) => t.t === 'buy').map((t: any) => t.id)]).size;
  const al = M.alloc(d);

  const next = (untilNews: boolean) => {
    const r = M.advance(d, untilNews);
    put(r);
    if (r.divs > d.divs) sound('coin');
    else if (r.log.length > d.log.length) feedback.ok();
  };
  const restart = async () => { if (await confirm('Neues Szenario wählen?', 'Deine jetzige Zeitreise wird gelöscht.', 'Neu starten', true)) put(null); };
  // Eine Nachricht einordnen: Wen betrifft sie, und hilft Streuung dagegen?
  const about = (l: any) => {
    const e = d.ev.find((x: any) => x.w === l.w && x.text === l.text);
    if (!e) return '';
    if (e.sectors === 'ALL') return l.up ? 'Das hilft fast allen Firmen auf einmal.' : 'Das trifft alle Firmen auf einmal. Dagegen hilft auch Streuung kaum.';
    const hit = M.STOCKS.filter((s) => e.sectors.includes(s.sector));
    const mine = hit.some((s) => d.pos[s.id]);
    return (l.up ? 'Das hilft vor allem ' : 'Das trifft vor allem ') + hit.map((s) => s.n).join(' und ') + (!mine ? '. Davon hast du keine Aktien.' : l.up ? '. Die hast du im Depot.' : '. Wer gestreut hat, spürt es weniger.');
  };

  const tip = {
    leer: 'Gerade ist nichts angelegt. Tippe unten auf eine Firma, um zu kaufen.',
    eine: 'Alles steckt in einer Firma. Hat ' + sp.top + ' Pech, trifft es dein ganzes angelegtes Geld. Probier Streuung!',
    schief: 'Das meiste steckt in ' + sp.top + '. Hat die Firma Pech, trifft es dich trotz der anderen Werte hart.',
    zwei: 'Auf zwei Firmen verteilt: Hat eine Pech, trifft es etwa die Hälfte deines angelegten Geldes. Mit mehr Firmen schwankt es meist noch weniger.',
    etf: 'Der Welt-ETF verteilt dein Geld schon automatisch auf viele Firmen. Fällt der ganze Markt, fällt er aber mit.',
    gut: 'Gut verteilt: Hat eine Firma Pech, trifft es nur einen Teil deines Geldes.',
  }[sp.kind];
  const result = bought === 0 ? 'Du hast nichts gekauft, dein Geld lag nur da. Probier beim nächsten Mal einen kleinen Betrag aus, es ist ja Spielgeld.'
    : {
      leer: 'Am Ende hattest du alles verkauft. Ab da konnte dein Geld weder steigen noch fallen.',
      eine: 'Am Ende hing alles an einer Firma: ' + sp.top + '. Probier es auch mal mit mehreren Firmen oder dem Welt-ETF und vergleiche.',
      schief: 'Das meiste steckte am Ende in ' + sp.top + '. Probier es auch mal gleichmäßiger verteilt und vergleiche.',
      zwei: 'Am Ende steckte dein Geld in zwei Firmen. Das ist besser als alles auf eine Karte. Mit mehr Firmen schwankt es meist noch weniger.',
      etf: 'Dein Geld steckte vor allem im Welt-ETF, also in vielen Firmen auf einmal. Das ist Streuung in einem Paket.',
      gut: 'Stark! Du hast dein Geld auf mehrere Firmen verteilt. Das ist Streuung.',
    }[sp.kind] + ' In einem einzigen Jahr ist immer auch viel Zufall dabei.';

  return (
    <>
      <Text style={D.hi}>Freies Börsenjahr</Text>
      <Text style={D.sub}>Woche {d.w} von {M.WEEKS} · Szenario „{sc.name}“</Text>

      <View style={D.total}>
        <Text style={D.totalL}>GESAMTWERT</Text>
        <Text style={D.totalN}>{M.fmt(tot)}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}><Ionicons name={d.w === 0 ? 'remove' : diff >= 0 ? 'caret-up' : 'caret-down'} size={18} color={diff >= 0 ? C.up : '#FF9D8F'} /><Text style={{ color: diff >= 0 ? C.lime : '#FF9D8F', fontWeight: '800' }}> {diff >= 0 ? '+' : ''}{M.fmt(diff)} ({M.pc(pct)}) seit Start</Text></View>
        <Spark data={d.vh} base={d.start} w={W - 76} h={100} id="tot" />
        <View style={D.two}>
          <View style={D.tile}><Text style={D.tileL}>FREI</Text><Text style={D.tileN}>{M.fmt(d.cash)}</Text></View>
          <View style={D.tile}><Text style={D.tileL}>ANGELEGT</Text><Text style={D.tileN}>{M.fmt(inv)}</Text></View>
        </View>
      </View>

      {today.map((l: any, k: number) => (
        <View key={k} style={[D.news, { backgroundColor: l.up ? C.okBg : C.badBg }]}>
          <Ionicons name={l.icon} size={24} color={l.up ? C.mint : C.coral} />
          <View style={{ flex: 1 }}>
            <Text style={D.newsT}>Nachricht: {l.text}</Text>
            {about(l) ? <Text style={D.newsS}>{about(l)}</Text> : null}
          </View>
        </View>
      ))}

      {!over ? (
        <>
          <View style={D.time}>
            <View style={D.timeIc}><Ionicons name="play-forward" size={20} color={C.onLime} /></View>
            <View style={{ flex: 1 }}>
              <Text style={D.timeT}>Zeit vorspulen</Text>
              <Text style={D.timeS}>Die Zeit läuft nur, wenn du sie vorspulst. Jede Woche ändern sich die Kurse. So siehst du, wie sich dein Geld entwickelt.</Text>
            </View>
          </View>
          <Btn t="Eine Woche vorspulen" icon="play-forward" go={() => next(false)} />
          <Btn t="Bis zur nächsten Nachricht" icon="play-skip-forward" alt go={() => next(true)} />
        </>
      ) : (
        <View style={[D.total, { marginTop: 16 }]}>
          <Text style={D.totalL}>DEIN ERGEBNIS NACH EINEM JAHR</Text>
          <Text style={D.totalN}>{diff >= 0 ? '+' : ''}{M.fmt(diff)}</Text>
          <Text style={{ color: '#fff', fontWeight: '700' }}>Das sind {M.pc(pct)} · Dividenden {M.fmt(d.divs)} · aus Verkäufen {M.fmt(d.real)}</Text>
          <Text style={{ color: '#fff', marginTop: 8, lineHeight: 21 }}>
            {result}
          </Text>
          <Btn t="Neues Szenario wählen" go={() => put(null)} />
          <Btn t="Weiter lernen" alt go={onLearn} />
        </View>
      )}

      <Text style={D.sec}>Aufteilung</Text>
      <View style={D.box}>
        <View style={D.stack}>{al.map((a) => <View key={a.id} style={{ flex: a.v, backgroundColor: a.c }} />)}</View>
        {al.map((a) => (
          <View key={a.id} style={D.leg}>
            <View style={[D.dot, { backgroundColor: a.c }]} />
            <Text style={D.legN}>{a.n}</Text>
            <Text style={D.legV}>{M.fmt(a.v)} · {((a.v / tot) * 100).toFixed(0)} %</Text>
          </View>
        ))}
        <Text style={D.hint}>{tip}</Text>
      </View>

      {/* Nicht „Märkte“ nennen: So heißt der Reiter mit den echten Kursen */}
      <Text style={D.sec}>Das kannst du kaufen</Text>
      <Text style={D.sub2}>Ausgedachte Kurse. Tippe auf eine Firma oder den ETF, um zu kaufen oder zu verkaufen.</Text>
      {M.STOCKS.map((s) => {
        const v = M.val(d, s.id), g = M.gain(d, s.id), wk = M.weekly(d, s.id);
        return (
          <Tap key={s.id} onPress={() => setOpen(s.id)} style={[D.card, v > 0 && { borderColor: C.mint }]}>
            <Logo x={s} />
            <View style={{ flex: 1 }}>
              <Text style={D.cardT}>{s.n}</Text>
              <Text style={D.sub2} numberOfLines={1}>{v > 0 ? M.fmt(v) + ' · ' + M.pc(g.pct) : s.sector + ' · ' + M.fmt(d.px[s.id])}</Text>
            </View>
            {d.w > 0 ? <View style={{ flexDirection: 'row', alignItems: 'center' }}><Ionicons name={wk >= 0 ? 'caret-up' : 'caret-down'} size={16} color={wk >= 0 ? C.mint : C.coral} /><Text style={{ color: wk >= 0 ? C.mint : C.coral, fontWeight: '800' }}> {M.pc(Math.abs(wk), false)}</Text></View> : null}
            <Ionicons name="chevron-forward" size={18} color={C.mute} />
          </Tap>
        );
      })}

      <Text style={D.sec}>Verlauf</Text>
      {d.tx.length === 0 ? <Text style={D.sub}>Noch keine Käufe oder Verkäufe.</Text> : d.tx.slice().reverse().slice(0, allTx ? 200 : 5).map((t: any, k: number) => {
        const s = M.STOCKS.find((x) => x.id === t.id)!;
        const lab = t.t === 'buy' ? 'Kauf' : t.t === 'sell' ? 'Verkauf' : 'Dividende';
        return (
          <View key={k} style={D.txRow}>
            <Ionicons name={(t.t === 'buy' ? 'cart' : t.t === 'sell' ? 'cash' : 'gift') as any} size={24} color={t.t === 'buy' ? C.ink : C.mint} />
            <View style={{ flex: 1 }}>
              <Text style={D.txT}>{lab} · {s.n}</Text>
              <Text style={D.sub2}>Woche {t.w} · {t.sh.toFixed(3).replace('.', ',')} Anteile zu je {M.fmt(t.px)}</Text>
            </View>
            <Text style={[D.txV, { color: t.t === 'buy' ? C.ink : C.mint }]}>{t.t === 'buy' ? '-' : '+'}{M.fmt(t.eur)}</Text>
          </View>
        );
      })}
      {d.tx.length > 5 && <Text style={D.more} onPress={() => setAllTx(!allTx)}>{allTx ? 'Weniger anzeigen' : 'Alle ' + d.tx.length + ' anzeigen'}</Text>}

      <Tap onPress={restart} style={D.newCard}>
<View style={D.newIc}><Ionicons name="refresh" size={28} color={C.onLime} /></View>
<View style={{ flex: 1 }}>
<Text style={D.newT}>Neues Szenario wählen</Text>
<Text style={D.newS}>Starte eine neue Zeitreise mit einem anderen Szenario.</Text>
</View>
<Ionicons name="chevron-forward" size={22} color={C.lime} />
</Tap>
      <Text style={D.note}>Ausgedachte Kurse und Spielgeld. Keine Anlageberatung.</Text>

      {open && <PositionSheet d={d} id={open} onClose={() => setOpen(null)} put={put} />}
    </>
  );
}

const mkD = () => StyleSheet.create({
  hi: { fontSize: 32, fontWeight: '900', letterSpacing: -1, color: C.ink },
  sub: { fontSize: 14, color: C.mute, fontWeight: '500', marginTop: 2 },
  sub2: { fontSize: 13.5, color: C.mute, fontWeight: '500', marginTop: 2 },
  sec: { fontSize: 20, fontWeight: '900', color: C.ink, letterSpacing: -0.4, marginTop: 24, marginBottom: 2 },
  intro: { backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.line, padding: 14, marginTop: 14, gap: 10 },
  introRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  introT: { flex: 1, color: C.ink, fontSize: 15, lineHeight: 21, fontWeight: '600' },
  introLink: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.tint, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12, marginTop: 2 },
  introLinkT: { flex: 1, color: C.green, fontSize: 14, fontWeight: '800' },
  total: { backgroundColor: C.deep, borderRadius: 26, padding: 18, marginTop: 16 },
  totalL: { color: C.lime, fontSize: 12, fontWeight: '800', letterSpacing: 1.2 },
  totalN: { color: '#fff', fontSize: 40, fontWeight: '900', letterSpacing: -1.5, marginVertical: 2 },
  two: { flexDirection: 'row', gap: 10, marginTop: 14 },
  tile: { flex: 1, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 16, padding: 12 },
  tileL: { color: C.lime, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  tileN: { color: '#fff', fontSize: 19, fontWeight: '900', marginTop: 2 },
  news: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 18, padding: 14, marginTop: 14 },
  newsT: { color: C.ink, fontWeight: '800', fontSize: 15, lineHeight: 20 },
  newsS: { color: C.ink, fontWeight: '600', fontSize: 14, lineHeight: 19, marginTop: 2, opacity: 0.8 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 14, marginTop: 12 },
  cardT: { fontSize: 17, fontWeight: '800', color: C.ink, letterSpacing: -0.3 },
  ic: { width: 50, height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  pill: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 99 },
  pillT: { color: '#fff', fontWeight: '800', fontSize: 12 },
  pillAlt: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 99, backgroundColor: C.tile },
  pillAltT: { color: C.ink, fontWeight: '800', fontSize: 12 },
  box: { backgroundColor: C.card, borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 14, marginTop: 10 },
  stack: { flexDirection: 'row', height: 16, borderRadius: 9, overflow: 'hidden', marginBottom: 12, backgroundColor: C.line },
  leg: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  legN: { flex: 1, color: C.ink, fontWeight: '700', fontSize: 15 },
  legV: { color: C.mute, fontWeight: '700', fontSize: 14 },
  hint: { color: C.mute, fontSize: 13.5, lineHeight: 19, marginTop: 8 },
  txRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line },
  txT: { color: C.ink, fontWeight: '800', fontSize: 15 },
  txV: { fontWeight: '900', fontSize: 15 },
  newCard: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.deep, borderRadius: 26, padding: 18, marginTop: 26, borderBottomWidth: 5, borderBottomColor: C.dark },
  newIc: { width: 56, height: 56, borderRadius: 28, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' },
  newT: { color: '#fff', fontSize: 19, fontWeight: '900', letterSpacing: -0.4 },
  newS: { color: 'rgba(255,255,255,0.8)', fontSize: 13.5, fontWeight: '600', marginTop: 2 },
  more: { textAlign: 'center', color: C.green, fontWeight: '800', fontSize: 15, marginTop: 16, padding: 6 },
  btn: { backgroundColor: C.accent, borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginTop: 14, shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
  btnAlt: { backgroundColor: C.tile2, borderBottomColor: C.tile3 },
  btnT: { color: C.onAccent, fontSize: 16, fontWeight: '700' },
  note: { textAlign: 'center', color: C.mute, fontSize: 12.5, marginTop: 16 },
  back: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { maxHeight: '90%', backgroundColor: C.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: 8 },
  close: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  stat: { width: (W - 40 - 10) / 2, backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 12 },
  statL: { color: C.mute, fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  statV: { color: C.ink, fontSize: 17, fontWeight: '900', marginTop: 3 },
  statH: { color: C.mute, fontSize: 12, fontWeight: '600', marginTop: 4, lineHeight: 16 },
  time: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 12, marginTop: 14, marginBottom: 2 },
  timeIc: { width: 40, height: 40, borderRadius: 13, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' },
  timeT: { color: C.ink, fontSize: 16, fontWeight: '800' },
  timeS: { color: C.mute, fontSize: 13.5, fontWeight: '600', lineHeight: 19, marginTop: 1 },
  inputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, marginTop: 8 },
  input: { flex: 1, fontSize: 24, fontWeight: '600', color: C.ink, paddingVertical: 12, fontFamily: 'Nunito_600SemiBold' },
  inputU: { fontSize: 22, fontWeight: '900', color: C.mute },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: { paddingVertical: 8, paddingHorizontal: 13, borderRadius: 99, backgroundColor: C.tile },
  chipOn: { backgroundColor: C.accent },
  chipT: { color: C.ink, fontWeight: '800', fontSize: 14 },
  avail: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.okBg, borderRadius: 18, borderWidth: 1.5, borderColor: C.mint, padding: 12, marginTop: 8 },
  availIc: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' },
  availL: { color: C.mute, fontSize: 11, fontWeight: '800', letterSpacing: 0.9 },
  availN: { color: C.ink, fontSize: 22, fontWeight: '900', letterSpacing: -0.5 },
  availS: { color: C.ink, fontSize: 16, fontWeight: '900' },
  msg: { fontWeight: '800', fontSize: 14.5, marginTop: 8 },
});
let D: any;
onStyles(() => { D = mkD(); });
