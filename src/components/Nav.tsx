'use no memo';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
// Jedes Symbol einzeln, sonst landen alle Lucide-Symbole im Web-Paket
import type { LucideIcon } from 'lucide-react-native';
import Award from 'lucide-react-native/icons/award';
import Bookmark from 'lucide-react-native/icons/bookmark';
import LineChart from 'lucide-react-native/icons/chart-line';
import ChevronsLeft from 'lucide-react-native/icons/chevrons-left';
import ChevronsRight from 'lucide-react-native/icons/chevrons-right';
import Hourglass from 'lucide-react-native/icons/hourglass';
import LayoutDashboard from 'lucide-react-native/icons/layout-dashboard';
import MapIcon from 'lucide-react-native/icons/map';
import Menu from 'lucide-react-native/icons/menu';
import Receipt from 'lucide-react-native/icons/receipt';
import Route from 'lucide-react-native/icons/route';
import Settings from 'lucide-react-native/icons/settings';
import Smartphone from 'lucide-react-native/icons/smartphone';
import User from 'lucide-react-native/icons/user';
import Wallet from 'lucide-react-native/icons/wallet';
import X from 'lucide-react-native/icons/x';
import Reanimated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Avatar, BadgeMedal, Text } from './Extras';
import { Grad } from './ThemeArt';
import { C, feedback, onStyles } from '../lib/feedback';
import { LOCAL_MODE } from '../lib/localMode';

// Ohne Konto gibt es keine Merkliste und keinen Order-Verlauf. Echte Kurse zeigt „Märkte“ mit der festen Startliste.
const LOCAL_HIDE = new Set<string>(LOCAL_MODE ? ['watch', 'history'] : []);

export type NavId = 'home' | 'path' | 'story' | 'ach' | 'markets' | 'watch' | 'depot' | 'history' | 'profile' | 'settings';

const GROUPS: { label: string; items: { id: NavId; label: string; icon: LucideIcon }[] }[] = [
  { label: 'Überblick', items: [{ id: 'home', label: 'Übersicht', icon: LayoutDashboard }] },
  { label: 'Lernen', items: [
    { id: 'path', label: 'Lernpfad', icon: Route },
    { id: 'story', label: 'Daily Story', icon: Smartphone },
    { id: 'ach', label: 'Erfolge', icon: Award },
  ] },
  { label: 'Investieren', items: [
    { id: 'markets', label: 'Märkte', icon: LineChart },
    { id: 'watch', label: 'Merkliste', icon: Bookmark },
    // Ohne Konto ist hier die Zeitreise (geführte Missionen im Zeitraffer). Das Spielgeld-Depot mit echten Kursen liegt unter Märkte.
    { id: 'depot', label: LOCAL_MODE ? 'Zeitreise' : 'Depot', icon: LOCAL_MODE ? Hourglass : Wallet },
  ] },
  { label: 'Aktivität', items: [{ id: 'history', label: 'Verlauf', icon: Receipt }] },
  { label: 'Konto', items: [
    { id: 'profile', label: 'Profil', icon: User },
    { id: 'settings', label: 'Einstellungen', icon: Settings },
  ] },
];

export const NAV_LABEL: Record<NavId, string> = Object.fromEntries(GROUPS.flatMap((g) => g.items.map((i) => [i.id, i.label]))) as Record<NavId, string>;

export const EXPANDED = 248;
export const RAIL = 72;

function Mark() {
  return (
    <View style={n.mark}>
      <View style={[n.bar, { width: 14, backgroundColor: C.accent }]} />
      <View style={[n.bar, { width: 10, marginTop: 3, backgroundColor: C.accent2 }]} />
      <View style={[n.bar, { width: 6, marginTop: 3, opacity: 0.45 }]} />
    </View>
  );
}

function Item({ id, label, icon: Icon, active, collapsed, onSelect, onTip }: {
  id: NavId; label: string; icon: LucideIcon; active: boolean; collapsed: boolean;
  onSelect: (id: NavId) => void; onTip?: (label: string | null, pageY?: number) => void;
}) {
  return (
    <View style={n.itemWrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: active }}
        onPress={() => onSelect(id)}
        onHoverIn={(e) => onTip?.(label, (e.nativeEvent as any).pageY)}
        onHoverOut={() => onTip?.(null)}
        style={({ hovered, pressed }: any) => [n.item, n.point, collapsed && n.itemRail, active && n.itemOn, (hovered || pressed) && !active && n.itemHover]}
      >
        {active && <View style={n.pip} />}
        <Icon size={18} color={active ? C.accent : C.ink} strokeWidth={active ? 2 : 1.6} />
        {!collapsed && <Text style={[n.itemT, active && { color: C.ink }]} numberOfLines={1}>{label}</Text>}
      </Pressable>
    </View>
  );
}

function Groups({ collapsed, active, onSelect, onTip }: { collapsed: boolean; active: NavId | null; onSelect: (id: NavId) => void; onTip?: (label: string | null, pageY?: number) => void }) {
  return (
    <View>
      {GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => !LOCAL_HIDE.has(i.id)) })).filter((g) => g.items.length).map((g) => (
        <View key={g.label} style={n.group}>
          {!collapsed && <Text style={n.groupL}>{g.label}</Text>}
          {g.items.map((it) => (
            <Item key={it.id} {...it} active={active === it.id} collapsed={collapsed} onSelect={onSelect} onTip={onTip} />
          ))}
        </View>
      ))}
    </View>
  );
}

function Foot({ collapsed, name, avatar, badge, levelName, level, progress, xpLabel }: {
  collapsed: boolean; name: string; avatar: string; badge?: string; levelName: string; level: number; progress: number; xpLabel: string;
}) {
  return (
    <View style={[n.foot, collapsed && { alignItems: 'center', paddingHorizontal: 10 }]}>
      <Avatar id={avatar} size={collapsed ? 32 : 36} />
      {!collapsed && (
        <View style={{ flex: 1 }}>
          {/* Aktives Profil-Badge klein neben dem Namen, nicht auf dem Avatar */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={[n.footN, { flexShrink: 1 }]} numberOfLines={1}>{name}</Text>
            {badge ? <BadgeMedal id={badge} size={20} /> : null}
          </View>
          <Text style={n.footS} numberOfLines={1}>Level {level} · {levelName}</Text>
          <View style={n.track}><View style={[n.fill, { width: `${Math.max(4, Math.min(100, progress))}%` }]} /></View>
          <Text style={n.footX}>{xpLabel}</Text>
        </View>
      )}
    </View>
  );
}

export function Sidebar({ collapsed, onToggle, active, onSelect, name, avatar, badge, levelName, level, progress, xpLabel }: {
  collapsed: boolean; onToggle: () => void; active: NavId | null; onSelect: (id: NavId) => void;
  name: string; avatar: string; badge?: string; levelName: string; level: number; progress: number; xpLabel: string;
}) {
  const w = useRef(new Animated.Value(collapsed ? RAIL : EXPANDED)).current;
  const sideRef = useRef<any>(null);
  const [tip, setTip] = useState<{ label: string; top: number } | null>(null);
  useEffect(() => {
    Animated.timing(w, { toValue: collapsed ? RAIL : EXPANDED, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    if (!collapsed) setTip(null);
  }, [collapsed]);
  const onTip = (label: string | null, pageY?: number) => {
    if (!collapsed || !label || pageY == null) { setTip(null); return; }
    sideRef.current?.measureInWindow((_x: number, y: number) => setTip({ label, top: pageY - y - 14 }));
  };
  return (
    <Animated.View ref={sideRef} style={[n.side, { width: w }]}>
      <View style={[n.brand, collapsed && { justifyContent: 'center', paddingHorizontal: 0 }]}>
        <Mark />
        {!collapsed && <Text style={n.word}>Divito</Text>}
        {!collapsed && <View style={{ flex: 1 }} />}
        {!collapsed && (
          <Pressable onPress={onToggle} accessibilityLabel="Seitenleiste einklappen" style={n.iconBtn}>
            <ChevronsLeft size={16} color={C.mute} strokeWidth={1.75} />
          </Pressable>
        )}
      </View>
      {collapsed && (
        <Pressable onPress={onToggle} accessibilityLabel="Seitenleiste ausklappen" style={[n.iconBtn, { alignSelf: 'center', marginBottom: 8 }]}>
          <ChevronsRight size={16} color={C.mute} strokeWidth={1.75} />
        </Pressable>
      )}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 12 }} showsVerticalScrollIndicator={false}>
        <Groups collapsed={collapsed} active={active} onSelect={onSelect} onTip={onTip} />
      </ScrollView>
      <Foot collapsed={collapsed} name={name} avatar={avatar} badge={badge} levelName={levelName} level={level} progress={progress} xpLabel={xpLabel} />
      {collapsed && tip && (
        <View pointerEvents="none" style={[n.tip, { top: tip.top }]}><Text style={n.tipT}>{tip.label}</Text></View>
      )}
    </Animated.View>
  );
}

// Untere Leiste auf dem Handy: Lernen, Märkte und Zeitreise (mit Konto: Depot) (dunkle Pille, aktiver Reiter in den Farben des Themes).
// Die Markierung gleitet mit einer Feder zum gewählten Reiter, wie bei iOS.
const B_PAD = 8, B_GAP = 6;
export function BottomTabs({ active, onSelect }: { active: 'learn' | 'markets' | 'depot'; onSelect: (id: 'home' | 'markets' | 'depot') => void }) {
  const items = [
    { k: 'learn', id: 'home', label: 'Lernen', Icon: MapIcon },
    { k: 'markets', id: 'markets', label: 'Märkte', Icon: LineChart },
    { k: 'depot', id: 'depot', label: LOCAL_MODE ? 'Zeitreise' : 'Depot', Icon: LOCAL_MODE ? Hourglass : Wallet },
  ] as const;
  const idx = Math.max(0, items.findIndex((i) => i.k === active));
  const [w, setW] = useState(0);
  const x = useSharedValue(idx);
  useEffect(() => { x.value = withSpring(idx, { damping: 19, stiffness: 210, mass: 0.6 }); }, [idx]);
  const cw = Math.max(0, (w - B_PAD * 2 - B_GAP * (items.length - 1)) / items.length);
  const pill = useAnimatedStyle(() => ({ width: cw, transform: [{ translateX: x.value * (cw + B_GAP) }] }));
  return (
    <View style={n.bottomWrap}>
      <View style={n.bottom} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        {w > 0 && <Reanimated.View pointerEvents="none" style={[n.bPill, pill]}><Grad colors={C.cta} dir="xy" /></Reanimated.View>}
        {items.map(({ k, id, label, Icon }) => {
          const on = active === k;
          const col = on ? C.onLime : 'rgba(255,255,255,0.68)';
          return (
            <Pressable key={k} onPress={() => { if (!on) feedback.tap(); onSelect(id); }} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={label}
              style={({ pressed }) => [n.bTab, pressed && !on && { opacity: 0.6 }]}>
              <Icon size={21} color={col} strokeWidth={2.25} />
              <Text style={[n.bTxt, { color: col }]} numberOfLines={1}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// right = was rechts in der Leiste steht (auf der Übersicht: dein Rang)
export function MobileBar({ title, onOpen, right }: { title: string; onOpen: () => void; right?: ReactNode }) {
  return (
    <View style={n.mobile}>
      <Pressable onPress={onOpen} accessibilityLabel="Menü öffnen" style={n.iconBtn}>
        <Menu size={20} color={C.ink} strokeWidth={1.75} />
      </Pressable>
      <Text style={n.mobileT} numberOfLines={1}>{title}</Text>
      {right}
    </View>
  );
}

export function Drawer({ open, onClose, active, onSelect, name, avatar, badge, levelName, level, progress, xpLabel }: {
  open: boolean; onClose: () => void; active: NavId | null; onSelect: (id: NavId) => void;
  name: string; avatar: string; badge?: string; levelName: string; level: number; progress: number; xpLabel: string;
}) {
  const v = useRef(new Animated.Value(0)).current;
  const closeRef = useRef<any>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const [shown, setShown] = useState(open);
  const { width: winW } = useWindowDimensions();
  const width = Math.min(320, Math.max(260, Math.round(winW * 0.86)));
  useEffect(() => {
    if (open) setShown(true);
    Animated.timing(v, { toValue: open ? 1 : 0, duration: open ? 280 : 200, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(({ finished }) => {
      if (finished && !open) setShown(false);
    });
  }, [open]);
  useEffect(() => {
    if (!open || Platform.OS !== 'web') return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCloseRef.current(); };
    window.addEventListener('keydown', onKey);
    const t = setTimeout(() => closeRef.current?.focus?.(), 40);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
      clearTimeout(t);
    };
  }, [open]);
  if (!shown) return null;
  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      <Animated.View style={[n.overlay, { opacity: v }]}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Menü schließen" />
      </Animated.View>
      <Animated.View style={[n.drawer, { width, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-width, 0] }) }] }]}>
        <View style={n.brand}>
          <Mark />
          <Text style={n.word}>Divito</Text>
          <View style={{ flex: 1 }} />
          <Pressable ref={closeRef} onPress={onClose} accessibilityRole="button" accessibilityLabel="Menü schließen" style={n.iconBtn}>
            <X size={18} color={C.ink} strokeWidth={1.75} />
          </Pressable>
        </View>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 12 }} showsVerticalScrollIndicator={false}>
          <Groups collapsed={false} active={active} onSelect={onSelect} />
        </ScrollView>
        <Foot collapsed={false} name={name} avatar={avatar} badge={badge} levelName={levelName} level={level} progress={progress} xpLabel={xpLabel} />
      </Animated.View>
    </View>
  );
}

const mkN = () => StyleSheet.create({
  side: { backgroundColor: C.card, borderRightWidth: 1, borderRightColor: C.line, paddingTop: 8, overflow: 'visible', zIndex: 20 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, height: 56 },
  mark: { width: 28, height: 28, borderRadius: 8, backgroundColor: C.tile, alignItems: 'flex-start', justifyContent: 'center', paddingLeft: 6 },
  bar: { height: 3, borderRadius: 2, backgroundColor: C.ink },
  word: { color: C.ink, fontSize: 18, fontWeight: '700', letterSpacing: -0.4 },
  iconBtn: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center', cursor: 'pointer' } as any,
  group: { marginTop: 22, paddingHorizontal: 10 },
  groupL: { color: C.mute, fontSize: 11, fontWeight: '700', letterSpacing: 1.1, marginBottom: 6, marginLeft: 10 },
  itemWrap: { position: 'relative', zIndex: 2 },
  point: { cursor: 'pointer' } as any,
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 40, borderRadius: 10, paddingHorizontal: 10, marginBottom: 2 },
  itemRail: { justifyContent: 'center', paddingHorizontal: 0 },
  itemOn: { backgroundColor: C.bg },
  itemHover: { backgroundColor: C.tile },
  pip: { position: 'absolute', left: 0, top: 10, bottom: 10, width: 2, borderRadius: 2, backgroundColor: C.accent },
  itemT: { color: C.mute, fontSize: 14.5, fontWeight: '600', flex: 1 },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 10, margin: 10, padding: 10, borderRadius: 12, backgroundColor: C.bg, borderWidth: 1, borderColor: C.line },
  footN: { color: C.ink, fontSize: 14, fontWeight: '700' },
  footS: { color: C.mute, fontSize: 12, fontWeight: '600', marginTop: 1 },
  footX: { color: C.mute, fontSize: 11, fontWeight: '600', marginTop: 4 },
  track: { height: 4, borderRadius: 2, backgroundColor: C.tile2, marginTop: 8, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: C.accent, borderRadius: 2 },
  tip: { position: 'absolute', left: RAIL + 8, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 8, paddingVertical: 6, paddingHorizontal: 10, zIndex: 40 },
  tipT: { color: C.ink, fontSize: 13, fontWeight: '600' },
  mobile: { height: 56, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: C.line, backgroundColor: C.bg },
  bottomWrap: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 10, backgroundColor: C.bg },
  bottom: { flexDirection: 'row', backgroundColor: C.pill, borderRadius: 99, padding: B_PAD, gap: B_GAP },
  bPill: { position: 'absolute', top: B_PAD, bottom: B_PAD, left: B_PAD, borderRadius: 99, overflow: 'hidden', backgroundColor: C.lime },
  bTab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, height: 52, borderRadius: 99 },
  bTxt: { fontSize: 15.5, fontWeight: '800', letterSpacing: -0.2 },
  mobileT: { color: C.ink, fontSize: 16, fontWeight: '700', flex: 1 },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.55)' },
  drawer: { position: 'absolute', top: 0, bottom: 0, left: 0, backgroundColor: C.card, borderRightWidth: 1, borderRightColor: C.line, paddingTop: 8 },
});
let n: any;
onStyles(() => { n = mkN(); });
