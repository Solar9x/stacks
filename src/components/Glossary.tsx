'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text, glue } from './Extras';
import { SpringPressable as Tap } from './Spring';
import { C, feedback, onStyles } from '../lib/feedback';
import { CATS, GLOSSARY, byId, linkify, searchTerms } from '../lib/glossary';
import type { Term } from '../lib/glossary';

// Symbol pro Kategorie (Ionicons)
const CAT_ICON: Record<string, string> = { Grundlagen: 'school', 'Aktien und Fonds': 'pie-chart', Risiko: 'shield-checkmark', Zahlen: 'calculator', Charts: 'stats-chart', Sparen: 'wallet', Anleihen: 'document-text', Krypto: 'logo-bitcoin', Verhalten: 'eye' };

// ---------- Erklär-Fenster von überall öffnen ----------
// openTerm('etf') öffnet das Fenster. Dafür muss einmal <TermSheetHost /> in MainApp stehen.
const hosts: Array<(id: string) => void> = [];
export const openTerm = (id: string) => {
  const h = hosts[hosts.length - 1];
  if (h) { feedback.tap(); h(id); }
};

// ---------- Text mit anklickbaren Begriffen ----------
// Wie <Text>, aber bekannte Begriffe (Dividende, ETF, Inflation ...) sind unterstrichen und antippbar.
export function GText({ children, style, skip, ...rest }: any) {
  const parts = (Array.isArray(children) ? children : [children]).filter((p: any) => p !== null && p !== undefined && p !== false);
  if (!parts.every((p: any) => typeof p === 'string' || typeof p === 'number')) return <Text style={style} {...rest}>{children}</Text>;
  const segs = linkify(glue(parts.join('')), skip);
  return (
    <Text style={style} {...rest}>
      {segs.map((s, i) => (s.id ? <Text key={i} onPress={() => openTerm(s.id as string)} style={G.link}>{s.t}</Text> : s.t))}
    </Text>
  );
}

// Wie GText, aber bestimmte Begriffe bleiben normaler Text (block). Für den Boss-Fight:
// Begriffe, nach denen gefragt wird oder die in den Antworten stehen, würden sonst die Lösung verraten.
export function TermText({ text, block, style, linkStyle }: { text: string; block?: Set<string>; style?: any; linkStyle?: any }) {
  const segs = linkify(glue(text));
  return (
    <Text style={style}>
      {segs.map((s, i) => (s.id && !block?.has(s.id) ? <Text key={i} onPress={() => openTerm(s.id as string)} style={[G.link, linkStyle]}>{s.t}</Text> : s.t))}
    </Text>
  );
}

// Inhalt der Erklärung (im Fenster und in der Ebene im Boss-Fight)
function TermBody({ t, onClose, onRel }: { t: Term; onClose: () => void; onRel: (id: string) => void }) {
  return (
    <>
      <View style={G.head}>
        <View style={G.ic}><Ionicons name={(CAT_ICON[t.cat] || 'book') as any} size={26} color={C.onAccent} /></View>
        <View style={{ flex: 1 }}>
          <Text style={G.k}>{t.cat.toUpperCase()}</Text>
          <Text style={G.h}>{t.n}</Text>
          {t.full ? <Text style={G.full}>{t.full}</Text> : null}
        </View>
        <Pressable onPress={onClose} hitSlop={12} style={G.close} accessibilityLabel="Schließen"><Ionicons name="close" size={20} color={C.ink} /></Pressable>
      </View>
      <View style={G.short}><Text style={G.shortT}>{t.short}</Text></View>
      <GText skip={t.id} style={G.long}>{t.long}</GText>
      <View style={G.ex}>
        <Ionicons name="bulb" size={22} color={C.green} />
        <View style={{ flex: 1 }}>
          <Text style={G.exL}>BEISPIEL</Text>
          <Text style={G.exT}>{t.ex}</Text>
        </View>
      </View>
      {t.rel.length > 0 && (
        <>
          <Text style={G.sec}>Siehe auch</Text>
          <View style={G.chips}>
            {t.rel.map((r) => (byId(r) ? <Tap key={r} onPress={() => onRel(r)} style={G.chip}><Text style={G.chipT}>{byId(r)?.n}</Text></Tap> : null))}
          </View>
        </>
      )}
      <View style={{ height: 24 }} />
    </>
  );
}

// Erklärung als Ebene im selben Fenster (kein zweites Fenster, sonst kann das iPhone einfrieren).
// Solange sie im Bild ist, landen Klicks auf Begriffe hier statt im großen Erklärfenster. onOpen meldet auf/zu (Boss: Zeit anhalten).
export function TermInline({ onOpen, onSeen }: { onOpen?: (open: boolean) => void; onSeen?: (id: string) => void }) {
  const [id, setId] = useState<string | null>(null);
  const cb = useRef({ onOpen, onSeen });
  cb.current = { onOpen, onSeen };
  useEffect(() => {
    hosts.push(setId);
    return () => { const k = hosts.indexOf(setId); if (k >= 0) hosts.splice(k, 1); };
  }, []);
  useEffect(() => { cb.current.onOpen?.(!!id); if (id) cb.current.onSeen?.(id); }, [id]);
  const t = id ? byId(id) : undefined;
  if (!t) return null;
  return (
    <View style={G.inline}>
      <Pressable style={{ flex: 1 }} onPress={() => setId(null)} accessibilityLabel="Schließen" />
      <View style={[G.sheet, { maxHeight: '75%' }]}>
        <ScrollView showsVerticalScrollIndicator={false}><TermBody t={t} onClose={() => setId(null)} onRel={setId} /></ScrollView>
      </View>
    </View>
  );
}

// ---------- Das Fenster mit der Erklärung ----------
// onOpen meldet MainApp, ob das Fenster offen ist: Dann legt sie kein zweites Fenster darüber (Einfrieren auf dem iPhone)
export function TermSheetHost({ onSeen, onOpen }: { onSeen?: (id: string) => void; onOpen?: (open: boolean) => void }) {
  const [id, setId] = useState<string | null>(null);
  const cb = useRef({ onSeen, onOpen });
  cb.current = { onSeen, onOpen };
  const last = useRef<Term | undefined>(undefined);

  useEffect(() => {
    hosts.push(setId);
    return () => { const k = hosts.indexOf(setId); if (k >= 0) hosts.splice(k, 1); };
  }, []);
  useEffect(() => { cb.current.onOpen?.(!!id); if (id) cb.current.onSeen?.(id); }, [id]);

  const cur = id ? byId(id) : undefined;
  if (cur) last.current = cur;
  const t = cur || last.current; // beim Schließen bleibt der Inhalt sichtbar, bis das Fenster unten ist
  const close = () => setId(null);

  return (
    <Modal visible={!!cur} animationType="slide" transparent onRequestClose={close}>
      <View style={G.back}>
        <Pressable style={{ flex: 1 }} onPress={close} />
        <View style={G.sheet}>
          {t && (
            <ScrollView showsVerticalScrollIndicator={false}>
              <TermBody t={t} onClose={close} onRel={setId} />
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

// ---------- Die Glossar-Seite (steht in MainApp wie eine Lektion im Scroll-Bereich) ----------
export function GlossaryScreen({ onBack, seen = [] }: { onBack: () => void; seen?: string[] }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('Alle');
  const list = useMemo(() => searchTerms(q, cat), [q, cat]);
  let letter = '';

  return (
    <View>
      <View style={G.top}>
        <Tap onPress={onBack} style={G.bk}><Ionicons name="chevron-back" size={22} color={C.ink} /></Tap>
        <View style={{ flex: 1 }}>
          <Text style={G.title}>Glossar</Text>
          <Text style={G.sub}>{GLOSSARY.length} Begriffe · {seen.length} nachgeschlagen</Text>
        </View>
      </View>

      <View style={G.search}>
        <Ionicons name="search" size={20} color={C.mute} />
        <TextInput value={q} onChangeText={setQ} placeholder="Begriff suchen" placeholderTextColor={C.mute} style={G.input} autoCorrect={false} autoCapitalize="none" returnKeyType="search" />
        {q ? <Pressable onPress={() => setQ('')} hitSlop={10}><Ionicons name="close-circle" size={20} color={C.mute} /></Pressable> : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8, paddingVertical: 12 }}>
        {['Alle', ...CATS].map((c) => (
          <Tap key={c} onPress={() => setCat(c)} style={[G.fchip, cat === c && G.fchipOn]}>
            <Text style={[G.fchipT, cat === c && { color: C.onAccent }]}>{c}</Text>
          </Tap>
        ))}
      </ScrollView>

      {list.length === 0 ? (
        <View style={G.empty}>
          <Ionicons name="search" size={36} color={C.mute} />
          <Text style={G.emptyT}>Nichts gefunden. Probier ein anderes Wort.</Text>
        </View>
      ) : list.map((t) => {
        const first = t.n[0].toUpperCase();
        const head = first !== letter ? first : '';
        letter = first;
        return (
          <View key={t.id}>
            {head ? <Text style={G.letter}>{head}</Text> : null}
            <Tap onPress={() => { Keyboard.dismiss(); openTerm(t.id); }} haptic={false} style={G.row}>
              <View style={G.rowIc}><Ionicons name={(CAT_ICON[t.cat] || 'book') as any} size={20} color={C.green} /></View>
              <View style={{ flex: 1 }}>
                <Text style={G.rowT}>{t.n}</Text>
                <Text style={G.rowS} numberOfLines={2}>{t.short}</Text>
              </View>
              {seen.includes(t.id) ? <Ionicons name="checkmark-circle" size={20} color={C.mint} /> : <Ionicons name="chevron-forward" size={18} color={C.mute} />}
            </Tap>
          </View>
        );
      })}
      <Text style={G.note}>In den Lektionen sind diese Wörter unterstrichen. Tippe sie an, um sie direkt nachzuschlagen.</Text>
    </View>
  );
}

const mkG = () => StyleSheet.create({
  // Erklär-Fenster
  back: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  inline: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.55)', zIndex: 50 },
  sheet: { maxHeight: '88%', backgroundColor: C.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ic: { width: 52, height: 52, borderRadius: 17, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  k: { color: C.green, fontSize: 12, fontWeight: '800', letterSpacing: 1.2 },
  h: { color: C.ink, fontSize: 26, fontWeight: '900', letterSpacing: -0.6 },
  full: { color: C.mute, fontSize: 13.5, fontWeight: '600', marginTop: 1 },
  close: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' },
  short: { backgroundColor: C.deep, borderRadius: 22, padding: 16, marginTop: 16 },
  shortT: { color: '#fff', fontSize: 18, fontWeight: '800', lineHeight: 25 },
  long: { color: C.ink, fontSize: 16.5, lineHeight: 24, marginTop: 16, opacity: 0.85 },
  ex: { flexDirection: 'row', gap: 10, backgroundColor: C.tint, borderRadius: 18, padding: 14, marginTop: 16 },
  exL: { color: C.green, fontSize: 11.5, fontWeight: '800', letterSpacing: 1.2 },
  exT: { color: C.ink, fontSize: 15.5, fontWeight: '700', lineHeight: 21, marginTop: 2 },
  sec: { color: C.ink, fontSize: 18, fontWeight: '900', letterSpacing: -0.3, marginTop: 20 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 99, paddingVertical: 8, paddingHorizontal: 14 },
  chipT: { color: C.ink, fontWeight: '800', fontSize: 14 },
  link: { color: C.green, fontWeight: '800', textDecorationLine: 'underline' },
  // Glossar-Seite
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  bk: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 32, fontWeight: '900', letterSpacing: -1, color: C.ink },
  sub: { fontSize: 14, color: C.mute, fontWeight: '500', marginTop: 2 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14 },
  input: { flex: 1, fontSize: 17, color: C.ink, paddingVertical: 12, fontFamily: 'Nunito_600SemiBold' },
  fchip: { backgroundColor: C.tile, borderRadius: 99, paddingVertical: 8, paddingHorizontal: 14 },
  fchipOn: { backgroundColor: C.accent },
  fchipT: { color: C.ink, fontWeight: '800', fontSize: 14 },
  letter: { color: C.green, fontSize: 13, fontWeight: '900', letterSpacing: 1.2, marginTop: 14, marginBottom: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 12, marginTop: 10 },
  rowIc: { width: 42, height: 42, borderRadius: 14, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' },
  rowT: { color: C.ink, fontSize: 16.5, fontWeight: '800' },
  rowS: { color: C.mute, fontSize: 13.5, fontWeight: '500', marginTop: 1 },
  empty: { alignItems: 'center', paddingVertical: 40, gap: 8 },
  emptyT: { color: C.mute, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  note: { textAlign: 'center', color: C.mute, fontSize: 12.5, marginTop: 20 },
});
let G: any;
onStyles(() => { G = mkG(); });
