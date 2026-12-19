'use no memo'; // Damit sich der Dark Mode sofort überall ändert
// Level: die Karte oben auf der Übersicht, das Fenster mit allen Leveln und der Glückwunsch nach einem Level-up.
// Regeln, Texte und Belohnungen stehen in lib/levels.ts, die Embleme zeichnet Icon.tsx (LevelEmblem).
import { useEffect, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { BadgeEmblem } from './BadgeArt';
import { Avatar, Text, XPBar } from './Extras';
import { GlassTile, Icon, LevelEmblem } from './Icon';
import { Sheet, SheetClose } from './Sheet';
import { FadeUp, PopIn, SpringPressable as Tap } from './Spring';
import { SceneFill } from './ThemeArt';
import { C, onStyles } from '../lib/feedback';
import { LEVELS, levelPct, MAX_LEVEL, missing, needText, nf, progressText, rewardItem, stepsTo, type LevelP } from '../lib/levels';
import { ITEMS } from '../lib/shop';
import { themeOf } from '../lib/themes';

// Die Landschaft des Themes mit Level, Überschrift und Balken: oben ist das Bild frei, unten liegt die Schrift auf ruhigem, dunklem Grund.
// Benutzt von der Level-Karte und vom Level-Fenster. chip und right = was oben links und rechts steht, label und foot = was unter dem Balken steht.
function Stage({ lvl, P, chip, title, right, label, foot }: { lvl: number; P: LevelP; chip: any; title: string; right?: any; label: string; foot?: any }) {
  return (
    <>
      <View style={L.lcBg}><SceneFill id={C.theme} shade glow /></View>
      <View style={L.lcRow}>
        {chip}
        {right}
      </View>
      <Text style={L.lcT} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{title}</Text>
      <XPBar value={levelPct(P.xp, lvl)} dark big />
      <View style={[L.lcRow, { marginTop: 2 }]}>
        <Text style={L.lcXp}>{label}</Text>
        {foot}
      </View>
    </>
  );
}

// Die Level-Karte oben auf der Übersicht
export function LevelCard({ lvl, P, hearts, onPress }: { lvl: number; P: LevelP; hearts: number; onPress: () => void }) {
  const cur = LEVELS[lvl - 1];
  return (
    <Tap onPress={onPress} style={L.lc} accessibilityLabel={'Level ' + lvl + ', ' + cur.n + ', ' + progressText(P, lvl) + ', ' + hearts + ' Leben. Alle Level zeigen'}>
      <Stage
        lvl={lvl} P={P} title={cur.n} label={progressText(P, lvl)}
        chip={<View style={[L.lcPill, L.lcPillLv]}><LevelEmblem lv={lvl} size={26} /><Text style={L.lcPillT} numberOfLines={1}>Level {lvl}</Text></View>}
        right={<View style={L.lcPill}><Icon name="heart" size={15} color="#FF9A8F" /><Text style={L.lcPillT}>{hearts}</Text></View>}
        foot={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><Text style={L.lcOf}>Alle Level</Text><Icon name="chevron-forward" size={16} color="#fff" /></View>}
      />
    </Tap>
  );
}

// Was es zu einem Level dazugibt, als kleines Bild: Avatar, Theme oder Badge
function RewardArt({ id, size = 38 }: { id: string; size?: number }) {
  const it = ITEMS.find((x) => x.id === id);
  if (!it) return null;
  if (it.k === 'avatar') return <Avatar id={it.e} size={size} />;
  if (it.k === 'badge') return <BadgeEmblem id={it.e} size={size + 4} />;
  return <GlassTile icon={themeOf(it.id).icon} tone={themeOf(it.id).lime} size={size} />;
}

const STEP_ICON = { xp: 'flash', ch: 'book', mi: 'hourglass', st: 'star-outline' };
const STEP_NAME = { xp: 'XP', ch: 'Kapitel abgeschlossen', mi: 'Zeitreise-Missionen', st: 'Sterne in der Zeitreise' };

// Der Weg zum nächsten Level: was es dafür braucht und wie weit man damit ist, darunter die Belohnung
function Way({ P, lv }: { P: LevelP; lv: number }) {
  const l = LEVELS[lv - 1], it = rewardItem(l);
  return (
    <View style={L.way}>
      <Text style={L.wayH}>Dein Weg zu Level {lv}</Text>
      {stepsTo(P, lv).map((s) => (
        <View key={s.k} style={L.step}>
          <Icon name={s.ok ? 'checkmark-circle' : STEP_ICON[s.k]} size={20} color={s.ok ? C.green : C.mute} />
          <Text style={L.stepT}>{STEP_NAME[s.k]}</Text>
          <Text style={L.stepN}>{nf(Math.min(s.have, s.want))}<Text style={L.stepOf}> von {nf(s.want)}</Text></Text>
        </View>
      ))}
      <View style={L.gain}>
        {l.item ? <RewardArt id={l.item} size={34} /> : <GlassTile icon="coins" tone="gold" size={34} />}
        <View style={{ flex: 1 }}>
          <Text style={L.stepOf}>Deine Belohnung</Text>
          <Text style={L.gainT}>+{l.coins} Münzen{it ? ' und ' + it.n : ''}</Text>
        </View>
      </View>
    </View>
  );
}

// Umbrechen nur an den Punkten: „3 Missionen“ und „Theme Cyberpunk“ bleiben zusammen
const glue = (t: string) => t.split(' · ').map((x) => x.replace(/ /g, '\u00A0')).join(' · ');

// Fenster, das beim Antippen der Level-Karte aufgeht
export function LevelSheet({ show, onClose, P, lvl }: { show: boolean; onClose: () => void; P: LevelP; lvl: number }) {
  const cur = LEVELS[lvl - 1], next = LEVELS[lvl];
  return (
    <Sheet open={show} onClose={onClose} head={(
      <View style={L.head}>
        <LevelEmblem lv={lvl} size={56} />
        <View style={{ flex: 1 }}>
          <Text style={L.k}>LEVEL {lvl} VON {MAX_LEVEL}</Text>
          <Text style={L.h} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{cur.n}</Text>
        </View>
        <SheetClose onPress={onClose} />
      </View>
    )}>
      <View style={L.lc}>
        <Stage
          lvl={lvl} P={P} title={next ? missing(P, lvl + 1) : nf(P.xp) + ' XP gesammelt'} label={'Level ' + lvl}
          chip={<View style={L.lcPill}><Text style={L.lcPillT} numberOfLines={1}>{next ? 'Nächstes Level: ' + next.n : 'Du hast alle Level geschafft!'}</Text></View>}
          foot={next ? <Text style={L.lcXp}>Level {lvl + 1}</Text> : null}
        />
      </View>
      {next ? <Way P={P} lv={lvl + 1} /> : null}

      <Text style={L.sec}>Alle Level</Text>
      {LEVELS.map((l, k) => {
        const lv = k + 1, done = lv <= lvl, now = lv === lvl, it = rewardItem(l);
        return (
          <View key={l.n} style={[L.row, now && L.rowNow]}>
            <LevelEmblem lv={lv} size={46} off={!done} />
            <View style={{ flex: 1 }}>
              <Text style={L.rt}>Level {lv} · {l.n}</Text>
              <Text style={L.rs}>{glue(needText(lv))}</Text>
              <Text style={[L.rw, !done && { color: C.ink }]}>{glue(l.coins ? '+' + l.coins + ' Münzen' + (it ? ' · ' + it.n : '') : 'Hier fängst du an')}</Text>
            </View>
            {now ? <View style={L.chip}><Text style={L.chipT}>Aktuell</Text></View>
              : done ? <Icon name="checkmark-circle" size={22} color={C.green} />
                : l.item ? <View style={{ opacity: 0.9 }}><RewardArt id={l.item} size={34} /></View> : null}
          </View>
        );
      })}
      <Text style={L.note}>Level, die du erreicht hast, bleiben dir immer. Belohnungen kommen automatisch.</Text>
      <View style={{ height: 20 }} />
    </Sheet>
  );
}

// Zu einer Zeile wie „+40 Münzen und Theme Cyberpunk“ das Bild der Belohnung, sonst Münzen
function GiftArt({ line }: { line: string }) {
  const it = LEVELS.map(rewardItem).find((r) => r && line.endsWith(' und ' + r.n));
  return it ? <RewardArt id={it.id} size={34} /> : <GlassTile icon="coins" tone="gold" size={34} />;
}

// Glückwunsch-Fenster nach einem Level-up. Kurz nach dem Aufgehen läuft einmal ein Lichtschimmer über das Emblem.
export function LevelUp({ info, onClose }: { info: { lv: number; lines: string[] } | null; onClose: () => void }) {
  const [shine, setShine] = useState(0);
  useEffect(() => {
    if (!info) return;
    const t = setTimeout(() => setShine((n) => n + 1), 420);
    return () => clearTimeout(t);
  }, [info]);
  if (!info) return null;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={L.center}>
        <PopIn style={L.pop}>
          <LevelEmblem lv={info.lv} size={112} shine={shine} />
          <Text style={L.up}>LEVEL UP!</Text>
          <Text style={L.upH}>Level {info.lv}: {LEVELS[info.lv - 1].n}</Text>
          {info.lines.map((t, i) => (
            <FadeUp key={t} i={i} style={L.gift}>
              <GiftArt line={t} />
              <Text style={L.giftT}>{t}</Text>
            </FadeUp>
          ))}
          <Tap onPress={onClose} style={L.btn}><Text style={L.btnT}>Super!</Text></Tap>
        </PopIn>
      </View>
    </Modal>
  );
}

const onPic = { textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } }; // Schrift auf einem Bild
const mkL = () => StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  k: { color: C.green, fontSize: 12, fontWeight: '800', letterSpacing: 1.2 },
  h: { color: C.ink, fontSize: 26, fontWeight: '900', letterSpacing: -0.6 },
  // Level-Karte: Pillen auf dem Bild, darunter Schrift und Balken. Die Schrift ist in beiden Modi hell, weil der Grund immer dunkel ist.
  lc: { borderRadius: 26, paddingHorizontal: 18, paddingTop: 14, paddingBottom: 15, backgroundColor: C.dark, shadowColor: C.glow || '#000', shadowOpacity: C.glow ? 0.22 : 0.28, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 4 },
  lcBg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 26, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  lcRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  lcPill: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.58)', borderRadius: 99, paddingVertical: 5, paddingLeft: 10, paddingRight: 11, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
  lcPillLv: { gap: 8, paddingVertical: 4, paddingLeft: 5, paddingRight: 13 },
  lcPillT: { flexShrink: 1, color: '#fff', fontSize: 14.5, fontWeight: '800' },
  lcT: { color: '#fff', fontSize: 26, fontWeight: '900', letterSpacing: -0.6, lineHeight: 31, marginTop: 48, marginBottom: 9, ...onPic },
  lcXp: { color: '#fff', fontSize: 15, fontWeight: '900' },
  lcOf: { color: 'rgba(255,255,255,0.9)', fontSize: 14, fontWeight: '800' },
  // Weg zum nächsten Level
  way: { backgroundColor: C.card, borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 16, marginTop: 12 },
  wayH: { color: C.ink, fontSize: 17, fontWeight: '900', letterSpacing: -0.3, marginBottom: 2 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14 },
  stepT: { flex: 1, color: C.ink, fontSize: 15, fontWeight: '700' },
  stepN: { color: C.ink, fontSize: 15, fontWeight: '900' },
  stepOf: { color: C.mute, fontSize: 13, fontWeight: '700' },
  gain: { flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: C.line, marginTop: 16, paddingTop: 14 },
  gainT: { color: C.ink, fontSize: 15.5, fontWeight: '900', marginTop: 1 },
  // Liste
  sec: { color: C.ink, fontSize: 20, fontWeight: '900', letterSpacing: -0.4, marginTop: 24, marginBottom: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.card, borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 12, marginTop: 10 },
  rowNow: { borderColor: C.accent },
  rt: { color: C.ink, fontSize: 16, fontWeight: '800' },
  rs: { color: C.mute, fontSize: 13, fontWeight: '600', marginTop: 1 },
  rw: { color: C.green, fontSize: 13.5, fontWeight: '800', marginTop: 3 },
  chip: { paddingVertical: 5, paddingHorizontal: 10, borderRadius: 99, backgroundColor: C.accent },
  chipT: { color: C.onAccent, fontSize: 12, fontWeight: '800' },
  note: { textAlign: 'center', color: C.mute, fontSize: 12.5, lineHeight: 18, marginTop: 16 },
  // Glückwunsch
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.6)', padding: 24 },
  pop: { width: '100%', maxWidth: 420, backgroundColor: C.card, borderRadius: 32, borderWidth: 1, borderColor: C.line, padding: 24, paddingTop: 30, alignItems: 'center' },
  up: { color: C.green, fontSize: 14, fontWeight: '900', letterSpacing: 2, marginTop: 18 },
  upH: { color: C.ink, fontSize: 28, fontWeight: '900', letterSpacing: -0.8, textAlign: 'center', marginTop: 4, marginBottom: 12 },
  gift: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.tile, borderRadius: 16, paddingVertical: 9, paddingHorizontal: 12, marginTop: 8, alignSelf: 'stretch' },
  giftT: { flex: 1, color: C.ink, fontWeight: '800', fontSize: 15, lineHeight: 20 },
  btn: { backgroundColor: C.accent, borderRadius: 18, paddingVertical: 15, alignItems: 'center', marginTop: 20, alignSelf: 'stretch' },
  btnT: { color: C.onAccent, fontSize: 16.5, fontWeight: '900' },
});
let L: any;
onStyles(() => { L = mkL(); });
