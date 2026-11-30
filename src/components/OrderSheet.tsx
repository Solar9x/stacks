'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Extras';
import { Btn, AssetLogo, Notice, Segmented } from './ui';
import { useLogos } from '../lib/logos';
import { C, feedback, onStyles } from '../lib/feedback';
import { api, ApiError, type LearnResult, type Order, type QuoteResult, type ServerConfig } from '../lib/api';
import { money, qty as fq, stamp, uuid } from '../lib/format';

export type OrderTarget = { key: string; name: string; currency: string; type: string | null; quote: QuoteResult; fx: string | null };
type Side = 'buy' | 'sell';
type Kind = 'market' | 'limit';

const parse = (s: string) => {
  const t = s.trim().replace(/\s/g, '').replace(',', '.');
  return /^\d+(\.\d+)?$/.test(t) ? t : null;
};
const dp = (s: string) => (s.includes('.') ? s.split('.')[1].length : 0);

// Order-Ticket: eingeben, prüfen, bestätigen. Alle Werte hier sind Schätzungen; der Server rechnet verbindlich.
export function OrderSheet({ t, side: side0, cfg, available, held, onClose, onDone }: {
  t: OrderTarget; side: Side; cfg: ServerConfig['trading']; available: string; held: string;
  onClose: () => void; onDone: (r: LearnResult & { order: Order; duplicate: boolean }) => void;
}) {
  const [side, setSide] = useState<Side>(side0);
  const [kind, setKind] = useState<Kind>('market');
  const [unit, setUnit] = useState<'eur' | 'qty'>(side0 === 'buy' ? 'eur' : 'qty');
  const [amt, setAmt] = useState(side0 === 'buy' ? '100' : '');
  const [lim, setLim] = useState(t.quote.ok ? (+t.quote.quote.price).toFixed(2).replace('.', ',') : '');
  const [step, setStep] = useState<'edit' | 'confirm' | 'done'>('edit');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const logos = useLogos([t.key]);
  const [res, setRes] = useState<Order | null>(null);
  const cid = useRef(uuid()); // gleiche ID bei Wiederholung: der Server führt die Order nie doppelt aus

  const q = t.quote.ok ? t.quote : null;
  const px = q ? +q.quote.price : NaN, fx = t.fx ? +t.fx : NaN, fee = +cfg.fee;
  const eurUnit = unit === 'eur' && side === 'buy' && kind === 'market';
  const a = parse(amt), l = parse(lim);
  const refPx = kind === 'limit' && l ? +l : px;
  const shares = a ? (eurUnit ? Math.floor((+a / (px * fx)) * 1e6) / 1e6 : +a) : 0;
  const gross = a ? (eurUnit ? +a : shares * refPx * fx) : 0;
  const total = side === 'buy' ? gross + fee : gross - fee;
  const closed = q ? q.freshness === 'closed' || q.quote.isMarketOpen === false : false;
  const foreign = t.currency !== 'EUR';
  const heldN = +held;

  let problem: string | null = null;
  if (!q) problem = 'Für dieses Wertpapier gibt es gerade keinen Kurs. Ohne Kurs kann nicht gehandelt werden.';
  else if (!Number.isFinite(fx)) problem = 'Der Wechselkurs ist gerade nicht verfügbar.';
  else if (!a) problem = amt ? 'Bitte eine gültige Zahl eingeben.' : null;
  else if (!eurUnit && dp(a) > 6) problem = 'Höchstens 6 Nachkommastellen bei der Stückzahl.';
  else if (eurUnit && dp(a) > 2) problem = 'Höchstens 2 Nachkommastellen beim Betrag.';
  else if (kind === 'limit' && !l) problem = 'Bitte einen gültigen Limitpreis eingeben.';
  else if (kind === 'limit' && l && dp(l) > 4) problem = 'Höchstens 4 Nachkommastellen beim Limit.';
  else if (shares <= 0) problem = 'Der Betrag reicht nicht für einen Bruchteil einer Aktie.';
  else if (gross < +cfg.minOrderValue) problem = 'Der Mindestwert einer Order ist ' + money(cfg.minOrderValue) + '.';
  else if (side === 'buy' && total > +available) problem = 'Nicht genug virtuelles Guthaben. Verfügbar: ' + money(available) + '.';
  else if (side === 'sell' && shares > heldN + 1e-9) problem = heldN > 0 ? 'Du hast nur ' + fq(held) + ' Anteile.' : 'Du besitzt keine Anteile, die du verkaufen kannst.';
  else if (side === 'sell' && gross < fee) problem = 'Der Verkaufswert ist kleiner als die Ordergebühr.';

  const switchSide = (s: Side) => { setSide(s); setErr(null); if (s === 'sell') { setUnit('qty'); setAmt(heldN > 0 ? String(heldN).replace('.', ',') : ''); } };
  const switchKind = (k: Kind) => { setKind(k); setErr(null); if (k === 'limit' && unit === 'eur') { setUnit('qty'); setAmt(Number.isFinite(shares) && shares > 0 ? String(Math.floor(shares * 1000) / 1000).replace('.', ',') : '1'); } };

  const submit = async () => {
    setBusy(true); setErr(null);
    try {
      const body: any = { clientOrderId: cid.current, key: t.key, side, type: kind };
      if (eurUnit) body.notional = (+a!).toFixed(2); else body.quantity = a;
      if (kind === 'limit') body.limitPrice = l;
      const r = await api<LearnResult & { order: Order; duplicate: boolean }>('POST', '/api/orders', body);
      setRes(r.order); setStep('done');
      if (r.order.status === 'filled') feedback.levelUp(); else feedback.ok();
      onDone(r);
    } catch (e) {
      feedback.bad();
      setErr(e instanceof ApiError ? e.message : String(e));
      // Netzwerkfehler: gleiche ID behalten, damit ein erneuter Versuch keine zweite Order erzeugt
      if (e instanceof ApiError && e.status !== 0) cid.current = uuid();
    } finally {
      setBusy(false);
    }
  };

  const Row = ({ l: label, v, strong, hint }: { l: string; v: string; strong?: boolean; hint?: string }) => (
    <View style={o.row}>
      <View style={{ flex: 1 }}><Text style={[o.rowL, strong && { color: C.ink, fontWeight: '900' }]}>{label}</Text>{hint ? <Text style={o.rowH}>{hint}</Text> : null}</View>
      <Text style={[o.rowV, strong && { fontSize: 18 }]}>{v}</Text>
    </View>
  );

  const preview = q && a && !problem ? (
    <View style={o.box}>
      <Row l={q.quote.basis === 'close' ? 'Letzter Schluss' : 'Aktueller Kurs'} v={money(px, t.currency)} hint={'Stand ' + stamp(q.quote.asOf)} />
      {kind === 'limit' && <Row l={side === 'buy' ? 'Höchstens zahlen' : 'Mindestens bekommen'} v={money(l, t.currency) + ' je Anteil'} />}
      {foreign && <Row l="Wechselkurs" v={'1 € = ' + (1 / fx).toFixed(4).replace('.', ',') + ' ' + t.currency} hint="Wird beim Ausführen live umgerechnet" />}
      <Row l={eurUnit ? 'Anteile (ca.)' : 'Anteile'} v={fq(shares)} />
      <Row l="Ordervolumen (ca.)" v={money(gross)} />
      <Row l="Ordergebühr" v={money(fee)} hint="Im Spiel gibt es eine feste Gebühr, damit du lernst, dass Handeln Geld kostet." />
      <Row l={side === 'buy' ? 'Gesamt (ca.)' : 'Du bekommst (ca.)'} v={money(total)} strong />
      {side === 'buy' && <Row l="Danach verfügbar (ca.)" v={money(+available - total)} />}
    </View>
  ) : null;

  const notes = (
    <>
      {q && closed && kind === 'market' && <Notice icon="moon" tone="warn" title="Börse geschlossen">Die Market-Order wird zum nächsten Kurs nach Börsenöffnung ausgeführt. Der Preis kann dann anders sein als jetzt. Bis dahin wird Guthaben mit Puffer reserviert.</Notice>}
      {q && kind === 'limit' && <Notice icon="flag">{side === 'buy' ? 'Gekauft wird erst, wenn der Kurs auf oder unter dein Limit fällt.' : 'Verkauft wird erst, wenn der Kurs auf oder über dein Limit steigt.'} Die Order bleibt bis zu {cfg.orderExpiryDays} Tage offen und wird regelmäßig geprüft.</Notice>}
      {q && q.quote.basis === 'close' && !closed && kind === 'market' && <Notice icon="time">Die Order wird zum letzten Tagesschluss ausgeführt. Einen Kurs aus dem laufenden Handel liefert dieser Tarif nicht.</Notice>}
      {q && q.quote.basis !== 'close' && q.freshness === 'stale' && kind === 'market' && <Notice icon="time" tone="warn">Der letzte Kurs ist älter als üblich. Der Server prüft beim Absenden, ob er frisch genug ist.</Notice>}
    </>
  );

  return (
    <Modal visible animationType="fade" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={o.back}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Schließen" />
        <View style={o.sheet}>
          <View style={o.handle} />
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <AssetLogo logo={logos[t.key]} symbol={t.key.split(':')[0]} category={t.type === 'ETF' ? 'fund' : t.type === 'Crypto' ? 'crypto' : undefined} size={42} />
              <View style={{ flex: 1 }}>
                <Text style={o.h} numberOfLines={1}>{t.name}</Text>
                <Text style={o.sub}>{t.key.replace(':', ' · ')} · {t.currency}</Text>
              </View>
              <Pressable onPress={onClose} hitSlop={12} style={o.close} accessibilityLabel="Schließen"><Ionicons name="close" size={20} color={C.ink} /></Pressable>
            </View>
            <View style={o.sim}><Ionicons name="shield-checkmark" size={16} color={C.green} /><Text style={o.simT}>Übungsorder mit virtuellem Geld</Text></View>

            {step === 'edit' && (
              <>
                <View style={{ marginTop: 14 }}><Segmented items={[['buy', 'Kaufen'], ['sell', 'Verkaufen']]} value={side} onChange={switchSide} /></View>
                <Text style={o.lab}>ORDERART</Text>
                <Segmented small items={[['market', 'Market (sofort)'], ['limit', 'Limit (Wunschpreis)']]} value={kind} onChange={switchKind} />
                {side === 'buy' && kind === 'market' && (
                  <>
                    <Text style={o.lab}>EINGABE</Text>
                    <Segmented small items={[['eur', 'Betrag in €'], ['qty', 'Stückzahl']]} value={unit} onChange={(v) => { setUnit(v); setErr(null); setAmt(v === 'eur' ? '100' : '1'); }} />
                  </>
                )}
                <Text style={o.lab}>{eurUnit ? 'BETRAG' : 'ANTEILE'}</Text>
                <View style={o.inputRow}>
                  <TextInput value={amt} onChangeText={(v) => { setAmt(v); setErr(null); }} keyboardType="decimal-pad" style={o.input} placeholder="0" placeholderTextColor={C.mute} accessibilityLabel={eurUnit ? 'Betrag in Euro' : 'Anzahl Anteile'} />
                  <Text style={o.inputU}>{eurUnit ? '€' : 'Stk.'}</Text>
                </View>
                <View style={o.chips}>
                  {eurUnit ? [25, 50, 100, 250].map((x) => (
                    <Pressable key={x} onPress={() => setAmt(String(x))} style={[o.chip, a === String(x) && o.chipOn]}><Text style={[o.chipT, a === String(x) && { color: C.onAccent }]}>{x} €</Text></Pressable>
                  )) : side === 'sell' && heldN > 0 ? [0.25, 0.5, 1].map((f) => {
                    const v = String(Math.floor(heldN * f * 1e6) / 1e6);
                    return <Pressable key={f} onPress={() => setAmt(v.replace('.', ','))} style={o.chip}><Text style={o.chipT}>{f === 1 ? 'Alles' : f * 100 + ' %'}</Text></Pressable>;
                  }) : [1, 2, 5, 10].map((x) => (
                    <Pressable key={x} onPress={() => setAmt(String(x))} style={[o.chip, a === String(x) && o.chipOn]}><Text style={[o.chipT, a === String(x) && { color: C.onAccent }]}>{x} Stk.</Text></Pressable>
                  ))}
                </View>
                {kind === 'limit' && (
                  <>
                    <Text style={o.lab}>LIMITPREIS JE ANTEIL</Text>
                    <View style={o.inputRow}>
                      <TextInput value={lim} onChangeText={(v) => { setLim(v); setErr(null); }} keyboardType="decimal-pad" style={o.input} accessibilityLabel="Limitpreis" />
                      <Text style={o.inputU}>{t.currency}</Text>
                    </View>
                  </>
                )}
                <Text style={o.avail}>{side === 'buy' ? 'Verfügbar: ' + money(available) : 'Im Depot: ' + fq(held) + ' Anteile'}</Text>
                {preview}
                {notes}
                {problem && !!amt && <Notice icon="alert-circle" tone="bad">{problem}</Notice>}
                <Btn t="Order prüfen" icon="eye" off={!!problem || !a} go={() => { setErr(null); setStep('confirm'); }} />
              </>
            )}

            {step === 'confirm' && (
              <>
                <Text style={[o.h, { marginTop: 18, fontSize: 22 }]}>
                  {side === 'buy' ? 'Kaufen' : 'Verkaufen'}: {eurUnit ? money(a) : fq(a) + ' Anteile'}
                </Text>
                <Text style={o.sub}>{kind === 'market' ? (closed ? 'Market-Order · wird zur Börsenöffnung ausgeführt' : q?.quote.basis === 'close' ? 'Market-Order · wird zum letzten Tagesschluss ausgeführt' : 'Market-Order · wird sofort zum aktuellen Kurs ausgeführt') : 'Limit-Order zu ' + money(l, t.currency)}</Text>
                {preview}
                {err && <Notice icon="alert-circle" tone="bad" title="Order nicht ausgeführt">{err}</Notice>}
                <Btn t={side === 'buy' ? 'Kauf bestätigen' : 'Verkauf bestätigen'} icon="checkmark-circle" busy={busy} go={submit} />
                <Btn t="Zurück" alt off={busy} go={() => setStep('edit')} />
                <Text style={o.fine}>{q?.quote.basis === 'close' ? 'Der Server rechnet mit dem letzten Tagesschluss. Es wird kein echtes Geld bewegt.' : 'Der endgültige Preis wird vom Server mit dem aktuellen Kurs berechnet und kann leicht abweichen. Es wird kein echtes Geld bewegt.'}</Text>
              </>
            )}

            {step === 'done' && res && (
              <View style={{ alignItems: 'center', paddingTop: 10 }}>
                <View style={[o.doneIc, { backgroundColor: res.status === 'filled' ? C.mint : res.status === 'pending' ? C.sun : C.coral }]}>
                  <Ionicons name={res.status === 'filled' ? 'checkmark' : res.status === 'pending' ? 'time' : 'close'} size={42} color="#fff" />
                </View>
                <Text style={[o.h, { fontSize: 24, textAlign: 'center' }]}>
                  {res.status === 'filled' ? (res.side === 'buy' ? 'Gekauft!' : 'Verkauft!') : res.status === 'pending' ? 'Order ist offen' : 'Order abgelehnt'}
                </Text>
                {res.status === 'filled' ? (
                  <View style={[o.box, { alignSelf: 'stretch' }]}>
                    <Row l="Anteile" v={fq(res.filledQuantity)} />
                    <Row l="Ausführungskurs" v={money(res.fillPrice, res.currency)} hint={res.quoteTime ? 'Kurs von ' + stamp(res.quoteTime, true) : undefined} />
                    <Row l="Ordervolumen" v={money(res.grossAmount)} />
                    <Row l="Gebühr" v={money(res.fee)} />
                    <Row l={res.side === 'buy' ? 'Bezahlt' : 'Gutgeschrieben'} v={money(res.total)} strong />
                    {res.side === 'sell' && res.realizedPnl !== null && <Row l="Gewinn/Verlust" v={money(res.realizedPnl, 'EUR', { sign: true })} />}
                  </View>
                ) : res.status === 'pending' ? (
                  <Text style={[o.sub, { textAlign: 'center', marginTop: 6 }]}>
                    {res.type === 'limit' ? 'Sie wird ausgeführt, sobald der Kurs dein Limit erreicht.' : 'Sie wird ausgeführt, sobald die Börse öffnet.'} Du findest sie im Depot unter {'„Offene Orders“'} und kannst sie dort jederzeit stornieren.
                  </Text>
                ) : (
                  <Text style={[o.sub, { textAlign: 'center' }]}>{res.rejectReason}</Text>
                )}
                <View style={{ alignSelf: 'stretch' }}><Btn t="Fertig" go={onClose} /></View>
              </View>
            )}
            <View style={{ height: 24 }} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const mkO = () => StyleSheet.create({
  back: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { maxHeight: '92%', width: '100%', maxWidth: 480, alignSelf: 'center', backgroundColor: C.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: 8, shadowColor: '#10201A', shadowOpacity: 0.18, shadowRadius: 24, shadowOffset: { width: 0, height: -8 }, elevation: 12 },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 99, backgroundColor: C.line, marginBottom: 14 },
  h: { fontSize: 19, fontWeight: '900', color: C.ink, letterSpacing: -0.4 },
  sub: { fontSize: 13.5, color: C.mute, fontWeight: '600', marginTop: 2, lineHeight: 19 },
  close: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' },
  sim: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: C.okBg, borderRadius: 99, paddingVertical: 5, paddingHorizontal: 10, marginTop: 12 },
  simT: { color: C.green, fontWeight: '800', fontSize: 12.5 },
  lab: { color: C.mute, fontSize: 11.5, fontWeight: '800', letterSpacing: 1, marginTop: 16, marginBottom: 6 },
  inputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14 },
  input: { flex: 1, fontSize: 24, fontWeight: '900', color: C.ink, paddingVertical: 12, fontFamily: 'Nunito_800ExtraBold' },
  inputU: { fontSize: 18, fontWeight: '900', color: C.mute },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: { paddingVertical: 8, paddingHorizontal: 13, borderRadius: 99, backgroundColor: C.tile },
  chipOn: { backgroundColor: C.accent },
  chipT: { color: C.ink, fontWeight: '800', fontSize: 14 },
  avail: { color: C.mute, fontWeight: '700', fontSize: 13.5, marginTop: 10 },
  box: { backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, paddingVertical: 6, marginTop: 14 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 10 },
  rowL: { color: C.mute, fontWeight: '700', fontSize: 14 },
  rowH: { color: C.mute, fontSize: 11.5, fontWeight: '600', marginTop: 1, lineHeight: 15 },
  rowV: { color: C.ink, fontWeight: '800', fontSize: 15, fontVariant: ['tabular-nums'] },
  fine: { color: C.mute, fontSize: 12, textAlign: 'center', marginTop: 12, lineHeight: 17 },
  doneIc: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
});
let o: any;
onStyles(() => { o = mkO(); });
