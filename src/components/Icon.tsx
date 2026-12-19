'use no memo'; // liest C: Symbole und Kacheln passen sich beim Wechsel von Theme, Hell und Dunkel sofort an
// Alle Symbole der App an einer Stelle, im Stil der Profil-Badges (BadgeArt.tsx): feine Linien, dunkles Glas,
// Licht von oben links und genau ein Farbton pro Karte.
//   Icon        = ein Symbol als feine Linie, für Zeilen, Knöpfe und Chips
//   GlassTile   = ein Symbol auf einer dunklen Glaskachel. Überall dieselbe Rundung (30 % der Größe), round = als Kreis
//   GoBadge     = ruhiger runder Knopf rechts auf einer Karte: Abspielen oder Weiter
//   Emblem      = eine Auszeichnung mit Metallfassung, zum Beispiel ein Rang (Ranks.tsx)
//   GoldMedal   = goldene Medaille mit ruhigem Schein, wenn etwas geschafft ist (Boss, Story)
//   LevelEmblem = die Kachel eines Levels. Mit jedem Level kommen etwas mehr Licht und Tiefe dazu, ab Level 10 ist sie aus Gold
//   Dot         = kleine Marke unten rechts auf einer Kachel, zum Beispiel ein Schloss
// Kreis heißt: hier kann man drücken, oder es ist eine Medaille. Alles andere ist eine Kachel.
// Die Namen in den Daten (Lektionen, Missionen, Abzeichen, …) sind Ionicons-Namen. Gezeichnet wird das passende Lucide-Symbol aus LINE.
// Neuer Name: in LINE ergänzen. server/test/icons.test.ts meldet jeden Namen, der hier fehlt.
// Diese Datei darf Extras.tsx nicht importieren, denn Extras nutzt sie.
import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import type { LucideIcon } from 'lucide-react-native';
import Activity from 'lucide-react-native/icons/activity';
import AlarmClock from 'lucide-react-native/icons/alarm-clock';
import Apple from 'lucide-react-native/icons/apple';
import ArchiveIcon from 'lucide-react-native/icons/archive';
import ArrowDown from 'lucide-react-native/icons/arrow-down';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import ArrowLeftRight from 'lucide-react-native/icons/arrow-left-right';
import ArrowRight from 'lucide-react-native/icons/arrow-right';
import ArrowUpDown from 'lucide-react-native/icons/arrow-up-down';
import Award from 'lucide-react-native/icons/award';
import Banknote from 'lucide-react-native/icons/banknote';
import Bed from 'lucide-react-native/icons/bed';
import Bell from 'lucide-react-native/icons/bell';
import Bike from 'lucide-react-native/icons/bike';
import Binoculars from 'lucide-react-native/icons/binoculars';
import Bitcoin from 'lucide-react-native/icons/bitcoin';
import BookOpen from 'lucide-react-native/icons/book-open';
import Bookmark from 'lucide-react-native/icons/bookmark';
import Box from 'lucide-react-native/icons/box';
import Brain from 'lucide-react-native/icons/brain';
import Briefcase from 'lucide-react-native/icons/briefcase';
import Building from 'lucide-react-native/icons/building';
import Calculator from 'lucide-react-native/icons/calculator';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import Camera from 'lucide-react-native/icons/camera';
import Car from 'lucide-react-native/icons/car';
import ChartNoAxesColumn from 'lucide-react-native/icons/chart-no-axes-column';
import ChartPie from 'lucide-react-native/icons/chart-pie';
import ChartSpline from 'lucide-react-native/icons/chart-spline';
import Check from 'lucide-react-native/icons/check';
import CheckCheck from 'lucide-react-native/icons/check-check';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import CircleIcon from 'lucide-react-native/icons/circle';
import CircleAlert from 'lucide-react-native/icons/circle-alert';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import CircleDot from 'lucide-react-native/icons/circle-dot';
import CircleMinus from 'lucide-react-native/icons/circle-minus';
import CirclePause from 'lucide-react-native/icons/circle-pause';
import CirclePlay from 'lucide-react-native/icons/circle-play';
import CirclePlus from 'lucide-react-native/icons/circle-plus';
import CircleQuestionMark from 'lucide-react-native/icons/circle-question-mark';
import CircleUserRound from 'lucide-react-native/icons/circle-user-round';
import CircleX from 'lucide-react-native/icons/circle-x';
import Clock from 'lucide-react-native/icons/clock';
import Cloud from 'lucide-react-native/icons/cloud';
import CloudLightning from 'lucide-react-native/icons/cloud-lightning';
import CloudOff from 'lucide-react-native/icons/cloud-off';
import CloudRain from 'lucide-react-native/icons/cloud-rain';
import CloudSun from 'lucide-react-native/icons/cloud-sun';
import Coffee from 'lucide-react-native/icons/coffee';
import Coins from 'lucide-react-native/icons/coins';
import Compass from 'lucide-react-native/icons/compass';
import Copy from 'lucide-react-native/icons/copy';
import Cpu from 'lucide-react-native/icons/cpu';
import CreditCard from 'lucide-react-native/icons/credit-card';
import Crown from 'lucide-react-native/icons/crown';
import CupSoda from 'lucide-react-native/icons/cup-soda';
import Download from 'lucide-react-native/icons/download';
import Droplet from 'lucide-react-native/icons/droplet';
import Dumbbell from 'lucide-react-native/icons/dumbbell';
import Earth from 'lucide-react-native/icons/earth';
import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import FaceSlightlySmiling from 'lucide-react-native/icons/face-slightly-smiling';
import FastForward from 'lucide-react-native/icons/fast-forward';
import FileIcon from 'lucide-react-native/icons/file';
import FileText from 'lucide-react-native/icons/file-text';
import Files from 'lucide-react-native/icons/files';
import Film from 'lucide-react-native/icons/film';
import FingerprintPattern from 'lucide-react-native/icons/fingerprint-pattern';
import Flag from 'lucide-react-native/icons/flag';
import Flame from 'lucide-react-native/icons/flame';
import FlaskConical from 'lucide-react-native/icons/flask-conical';
import Footprints from 'lucide-react-native/icons/footprints';
import GalleryVerticalEnd from 'lucide-react-native/icons/gallery-vertical-end';
import Gamepad2 from 'lucide-react-native/icons/gamepad-2';
import Gem from 'lucide-react-native/icons/gem';
import Gift from 'lucide-react-native/icons/gift';
import GitBranch from 'lucide-react-native/icons/git-branch';
import GitCompare from 'lucide-react-native/icons/git-compare';
import Globe from 'lucide-react-native/icons/globe';
import GraduationCap from 'lucide-react-native/icons/graduation-cap';
import Grid2x2 from 'lucide-react-native/icons/grid-2x2';
import Hamburger from 'lucide-react-native/icons/hamburger';
import Hand from 'lucide-react-native/icons/hand';
import Headphones from 'lucide-react-native/icons/headphones';
import Heart from 'lucide-react-native/icons/heart';
import HeartCrack from 'lucide-react-native/icons/heart-crack';
import HeartPulse from 'lucide-react-native/icons/heart-pulse';
import Hourglass from 'lucide-react-native/icons/hourglass';
import House from 'lucide-react-native/icons/house';
import IceCreamCone from 'lucide-react-native/icons/ice-cream-cone';
import InfinityIcon from 'lucide-react-native/icons/infinity';
import Info from 'lucide-react-native/icons/info';
import KeyRound from 'lucide-react-native/icons/key-round';
import Layers from 'lucide-react-native/icons/layers';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import Leaf from 'lucide-react-native/icons/leaf';
import Library from 'lucide-react-native/icons/library';
import LifeBuoy from 'lucide-react-native/icons/life-buoy';
import Lightbulb from 'lucide-react-native/icons/lightbulb';
import LinkIcon from 'lucide-react-native/icons/link';
import Lock from 'lucide-react-native/icons/lock';
import LockOpen from 'lucide-react-native/icons/lock-open';
import LogOut from 'lucide-react-native/icons/log-out';
import Mail from 'lucide-react-native/icons/mail';
import Maximize2 from 'lucide-react-native/icons/maximize-2';
import Medal from 'lucide-react-native/icons/medal';
import Megaphone from 'lucide-react-native/icons/megaphone';
import MessageCircleMore from 'lucide-react-native/icons/message-circle-more';
import MessagesSquare from 'lucide-react-native/icons/messages-square';
import Minus from 'lucide-react-native/icons/minus';
import Moon from 'lucide-react-native/icons/moon';
import Network from 'lucide-react-native/icons/network';
import Newspaper from 'lucide-react-native/icons/newspaper';
import Orbit from 'lucide-react-native/icons/orbit';
import Pause from 'lucide-react-native/icons/pause';
import PawPrint from 'lucide-react-native/icons/paw-print';
import Pizza from 'lucide-react-native/icons/pizza';
import Plane from 'lucide-react-native/icons/plane';
import Play from 'lucide-react-native/icons/play';
import Plus from 'lucide-react-native/icons/plus';
import Podium from 'lucide-react-native/icons/podium';
import ReceiptText from 'lucide-react-native/icons/receipt-text';
import RectangleEllipsis from 'lucide-react-native/icons/rectangle-ellipsis';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import Repeat from 'lucide-react-native/icons/repeat';
import Rocket from 'lucide-react-native/icons/rocket';
import RotateCw from 'lucide-react-native/icons/rotate-cw';
import Scale from 'lucide-react-native/icons/scale';
import Search from 'lucide-react-native/icons/search';
import Send from 'lucide-react-native/icons/send';
import Settings from 'lucide-react-native/icons/settings';
import Shield from 'lucide-react-native/icons/shield';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import Shirt from 'lucide-react-native/icons/shirt';
import ShoppingBag from 'lucide-react-native/icons/shopping-bag';
import ShoppingBasket from 'lucide-react-native/icons/shopping-basket';
import ShoppingCart from 'lucide-react-native/icons/shopping-cart';
import Skull from 'lucide-react-native/icons/skull';
import SlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal';
import Smartphone from 'lucide-react-native/icons/smartphone';
import Snowflake from 'lucide-react-native/icons/snowflake';
import Sparkles from 'lucide-react-native/icons/sparkles';
import SportShoe from 'lucide-react-native/icons/sport-shoe';
import Sprout from 'lucide-react-native/icons/sprout';
import SquarePen from 'lucide-react-native/icons/square-pen';
import Star from 'lucide-react-native/icons/star';
import Store from 'lucide-react-native/icons/store';
import Sun from 'lucide-react-native/icons/sun';
import Tag from 'lucide-react-native/icons/tag';
import Tags from 'lucide-react-native/icons/tags';
import Telescope from 'lucide-react-native/icons/telescope';
import Thermometer from 'lucide-react-native/icons/thermometer';
import Trash from 'lucide-react-native/icons/trash';
import TrendingDown from 'lucide-react-native/icons/trending-down';
import TrendingUp from 'lucide-react-native/icons/trending-up';
import Triangle from 'lucide-react-native/icons/triangle';
import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import Trophy from 'lucide-react-native/icons/trophy';
import Tv from 'lucide-react-native/icons/tv';
import Umbrella from 'lucide-react-native/icons/umbrella';
import User from 'lucide-react-native/icons/user';
import Users from 'lucide-react-native/icons/users';
import Video from 'lucide-react-native/icons/video';
import Volume2 from 'lucide-react-native/icons/volume-2';
import VolumeX from 'lucide-react-native/icons/volume-x';
import Wallet from 'lucide-react-native/icons/wallet';
import Wrench from 'lucide-react-native/icons/wrench';
import X from 'lucide-react-native/icons/x';
import Zap from 'lucide-react-native/icons/zap';
import { Shine } from './Shine';
import { C } from '../lib/feedback';
import { LEVELS } from '../lib/levels';
import { alpha, legible, mix } from '../lib/themes';

const LINE: Record<string, LucideIcon> = {
  'add': Plus, 'add-circle': CirclePlus, 'airplane': Plane, 'alarm': AlarmClock, 'albums': GalleryVerticalEnd, 'alert-circle': CircleAlert, 'analytics': ChartSpline, 'apps': LayoutGrid,
  'arrow-back': ArrowLeft, 'arrow-down': ArrowDown, 'arrow-forward': ArrowRight, 'bag-handle': ShoppingBag, 'barbell': Dumbbell, 'basket': ShoppingBasket, 'bed': Bed, 'bicycle': Bike,
  'binoculars': Binoculars, 'book': BookOpen, 'bookmark': Bookmark, 'bookmark-outline': Bookmark, 'brain': Brain, 'briefcase': Briefcase, 'bulb': Lightbulb, 'business': Building,
  'cafe': Coffee, 'calculator': Calculator, 'calendar': CalendarDays, 'camera': Camera, 'car-sport': Car, 'card': CreditCard, 'caret-down': Triangle, 'caret-up': Triangle,
  'cart': ShoppingCart, 'cash': Banknote, 'chatbubble-ellipses': MessageCircleMore, 'chatbubbles': MessagesSquare, 'checkmark': Check, 'checkmark-sharp': Check,
  'checkmark-circle': CircleCheck, 'checkmark-done-circle': CircleCheck, 'checkmark-done': CheckCheck, 'chevron-back': ChevronLeft, 'chevron-down': ChevronDown,
  'chevron-forward': ChevronRight, 'chevron-up': ChevronUp, 'close': X, 'close-sharp': X, 'close-circle': CircleX, 'cloud': Cloud, 'cloud-offline': CloudOff, 'coins': Coins,
  'compass': Compass, 'construct': Wrench, 'copy': Copy, 'create': SquarePen, 'crown': Crown, 'cube': Box, 'diamond': Gem, 'document': FileIcon, 'document-text': FileText,
  'documents': Files, 'download': Download, 'earth': Earth, 'ellipse': CircleIcon, 'ellipse-outline': CircleIcon, 'exit': LogOut, 'eye': Eye, 'eye-off': EyeOff, 'fast-food': Hamburger,
  'file-tray-full': ArchiveIcon, 'film': Film, 'finger-print': FingerprintPattern, 'flag': Flag, 'flame': Flame, 'flame-outline': Flame, 'flash': Zap, 'flask': FlaskConical,
  'football': SportShoe, 'game-controller': Gamepad2, 'gift': Gift, 'git-branch': GitBranch, 'git-compare': GitCompare, 'git-network': Network, 'globe': Globe, 'grid': Grid2x2,
  'hand-left': Hand, 'happy': FaceSlightlySmiling, 'hardware-chip': Cpu, 'heart': Heart, 'heart-outline': Heart, 'heart-circle': HeartPulse, 'heart-dislike': HeartCrack,
  'help': CircleQuestionMark, 'help-buoy': LifeBuoy, 'help-circle': CircleQuestionMark, 'home': House, 'hourglass': Hourglass, 'ice-cream': IceCreamCone, 'infinite': InfinityIcon,
  'information-circle': Info, 'key': KeyRound, 'keypad': RectangleEllipsis, 'layers': Layers, 'leaf': Leaf, 'library': Library, 'link': LinkIcon, 'lock-closed': Lock, 'lock-open': LockOpen,
  'log-out': LogOut, 'logo-apple': Apple, 'logo-bitcoin': Bitcoin, 'mail': Mail, 'medal': Medal, 'megaphone': Megaphone, 'moon': Moon, 'musical-notes': Headphones, 'newspaper': Newspaper,
  'notifications': Bell, 'options': SlidersHorizontal, 'paper-plane': Send, 'partly-sunny': CloudSun, 'pause': Pause, 'pause-circle': CirclePause, 'paw': PawPrint, 'people': Users,
  'person': User, 'person-circle': CircleUserRound, 'phone-portrait': Smartphone, 'pie-chart': ChartPie, 'pizza': Pizza, 'planet': Orbit, 'play': Play, 'play-circle': CirclePlay,
  'play-forward': FastForward, 'podium': Podium, 'pricetag': Tag, 'pricetags': Tags, 'pulse': Activity, 'radio-button-on': CircleDot, 'rainy': CloudRain, 'receipt': ReceiptText,
  'refresh': RotateCw, 'remove': Minus, 'remove-circle': CircleMinus, 'repeat': Repeat, 'resize': Maximize2, 'ribbon': Award, 'rocket': Rocket, 'scale': Scale, 'school': GraduationCap,
  'search': Search, 'settings': Settings, 'shield': Shield, 'shield-checkmark': ShieldCheck, 'shield-checkmark-outline': ShieldCheck, 'shirt': Shirt, 'skull': Skull, 'snow': Snowflake,
  'sparkles': Sparkles, 'sprout': Sprout, 'star': Star, 'star-outline': Star, 'stats-chart': ChartNoAxesColumn, 'storefront': Store, 'sunny': Sun, 'swap-horizontal': ArrowLeftRight,
  'swap-vertical': ArrowUpDown, 'sync': RefreshCw, 'telescope': Telescope, 'thermometer': Thermometer, 'thunderstorm': CloudLightning, 'time': Clock, 'time-outline': Clock, 'trash': Trash,
  'trending-down': TrendingDown, 'trending-up': TrendingUp, 'trophy': Trophy, 'tv': Tv, 'umbrella': Umbrella, 'videocam': Video, 'volume-high': Volume2, 'volume-mute': VolumeX,
  'walk': Footprints, 'wallet': Wallet, 'warning': TriangleAlert, 'water': Droplet, 'wine': CupSoda,
};
// Diese Namen stehen für etwas Volles (ein Leben, ein verdienter Stern) und sind darum ausgefüllt. Das Gegenstück endet auf -outline.
// 1 = ganz gefüllt, die Flamme nur mit einem Hauch Farbe zwischen den Linien. Alle anderen Symbole sind reine Linien.
const FILL: Record<string, number> = { heart: 1, star: 1, bookmark: 1, ellipse: 1, play: 1, pause: 1, 'play-forward': 1, 'caret-up': 1, 'caret-down': 1, flame: 0.24 };

// Strichstärke: auf jeder Größe gleich fein. Kleine Symbole brauchen im Verhältnis etwas mehr, sonst verschwinden sie.
const stroke = (size: number) => ((1.1 + size * 0.03) * 24) / size;
const hex = (c: string) => /^#[0-9a-f]{6}$/i.test(c);

// w = eigene Strichstärke (im Feld 24 × 24), soft = ausgefüllte Symbole nur zart füllen
export function Icon({ name, size = 22, color = C.ink, w, soft, style }: { name: string; size?: number; color?: string; w?: number; soft?: boolean; style?: StyleProp<ViewStyle> }) {
  const I = LINE[name];
  if (!I) return <Ionicons name={name as any} size={size} color={color} style={style as any} />; // Marken wie Google haben kein Linien-Symbol
  const k = FILL[name], fill = !k ? 'none' : k === 1 && !soft ? color : hex(color) ? alpha(color, 0.24) : 'none';
  return <I size={size} color={color} strokeWidth={w ?? stroke(size)} fill={fill} style={[name === 'caret-down' && { transform: [{ rotate: '180deg' }] }, style] as any} />;
}

// ---------- Farbtöne ----------
// Auf dem dunklen Glas, in beiden Designs gleich. accent = die helle Farbe des Themes, off = noch nicht frei
export const TONES = { gold: '#F2CB6C', coral: '#FF9A8F', ice: '#97CEFF', ember: '#FFAE78', mint: '#86E3B8', violet: '#BDAEFF', off: '#8A949C' };
export type Tone = keyof typeof TONES | 'accent' | (string & {});
export const toneOf = (t: Tone): string => (t === 'accent' ? C.lime : (TONES as any)[t] || t);
// Derselbe Farbton für Symbole und Schrift direkt auf einer Karte, ohne Glas darunter: im hellen Design kräftiger
export const toneInk = (t: Tone): string => (t === 'accent' ? C.green : t === 'gold' ? C.sun : t === 'coral' ? C.coral : t === 'mint' ? C.mint : t === 'off' ? C.mute : legible(t === 'ember' ? '#FF8A3D' : toneOf(t), C.card, 2.8));

// Eine kräftige Farbe (Kapitel, Story, Firma) so weit aufhellen, dass sie auf dem dunklen Glas gut leuchtet
export const onGlass = (color: string) => legible(color, '#0B0F13', 6);

let seq = 0;
const useIds = () => { const [u] = useState(() => 'ic' + ++seq + '-'); return u; }; // Namen der Verläufe gelten im Browser für die ganze Seite
const url = (id: string) => `url(#${id})`;

// Das Symbol auf dem Glas: oben heller, unten in der vollen Farbe, so wie Metall im Licht.
// Die View drumherum braucht der Browser: Ohne sie läge der Glas-Hintergrund über dem Symbol.
function Lit({ name, size, top, color, u, w }: { name: string; size: number; top: string; color: string; u: string; w?: number }) {
  const I = LINE[name];
  if (!I) return <View><Icon name={name} size={size} color={color} /></View>;
  return (
    <View pointerEvents="none">
      <I size={size} color={url(u + 'l')} strokeWidth={w ?? stroke(size)} fill={FILL[name] ? alpha(color, 0.24) : 'none'}>
        <Defs><LinearGradient id={u + 'l'} gradientUnits="userSpaceOnUse" x1="8" y1="1" x2="14" y2="23"><Stop offset="0" stopColor={top} /><Stop offset="0.75" stopColor={color} /></LinearGradient></Defs>
      </I>
    </View>
  );
}

// ---------- Glaskachel ----------
// lock = noch nicht frei: graues Symbol und ein kleines Schloss
// lite = dieselbe Kachel ohne Verläufe, für lange Listen (Glossar): sieht fast gleich aus und ist viel schneller gezeichnet
export function GlassTile({ icon, size = 44, tone = 'accent', round, lock, lite, iconSize, style, children }: {
  icon?: string; size?: number; tone?: Tone; round?: boolean; lock?: boolean; lite?: boolean; iconSize?: number; style?: StyleProp<ViewStyle>; children?: ReactNode;
}) {
  const u = useIds(), t = toneOf(lock ? 'off' : tone), r = round ? size / 2 : size * 0.3, px = iconSize ?? Math.round(size * (size < 36 ? 0.56 : 0.5));
  if (lite && icon) return <View style={[{ width: size, height: size, borderRadius: r, alignItems: 'center', justifyContent: 'center', backgroundColor: mix(t, '#0C1014', 0.89), borderWidth: 1, borderColor: alpha(t, 0.36) }, style]}><Icon name={icon} size={px} color={mix(t, '#FFFFFF', 0.12)} soft /></View>;
  return (
    <View style={[{ width: size, height: size, borderRadius: r, alignItems: 'center', justifyContent: 'center' }, style]}>{/* borderRadius: Ein Schatten aus style folgt sonst im Browser dem Quadrat statt der Kachel */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width={size} height={size}>
          <Defs>
            {/* Glas: oben eine Spur vom Farbton, unten fast schwarz */}
            <LinearGradient id={u + 'g'} x1="0.25" y1="0" x2="0.75" y2="1"><Stop offset="0" stopColor={mix(t, '#10151B', 0.83)} /><Stop offset="1" stopColor={mix(t, '#07090C', 0.95)} /></LinearGradient>
            {/* Lichtkante: oben links hell, dann ruhig */}
            <LinearGradient id={u + 'k'} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={mix(t, '#FFFFFF', 0.45)} stopOpacity={0.8} /><Stop offset="0.42" stopColor={t} stopOpacity={0.24} /><Stop offset="1" stopColor={t} stopOpacity={0.34} /></LinearGradient>
            <LinearGradient id={u + 's'} x1="0.3" y1="0" x2="0.5" y2="1"><Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.13} /><Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.02} /><Stop offset="0.52" stopColor="#FFFFFF" stopOpacity={0} /></LinearGradient>
          </Defs>
          <Rect x={0.5} y={0.5} width={size - 1} height={size - 1} rx={r} fill={url(u + 'g')} />
          <Rect x={0.5} y={0.5} width={size - 1} height={size - 1} rx={r} fill={url(u + 's')} />
          <Rect x={0.5} y={0.5} width={size - 1} height={size - 1} rx={r} fill="none" stroke={url(u + 'k')} strokeWidth={1} />
        </Svg>
      </View>
      {children ?? (icon ? <Lit name={icon} size={px} top={mix(t, '#FFFFFF', 0.55)} color={t} u={u} /> : null)}
      {lock ? <Dot size={size} /> : null}
    </View>
  );
}

// ---------- Weiter und Abspielen ----------
export function GoBadge({ icon = 'chevron-forward', size = 36, quiet, style }: { icon?: string; size?: number; quiet?: boolean; style?: StyleProp<ViewStyle> }) {
  const play = icon === 'play';
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: C.tile, borderWidth: 1, borderColor: C.line }, style]}>
      <Icon name={icon} size={Math.round(size * (play ? 0.4 : 0.54))} color={quiet ? C.mute : C.ink} style={play ? { marginLeft: size * 0.06 } : undefined} />
    </View>
  );
}

// ---------- Embleme ----------
export type Mat = { hi: string; light: string; base: string; deep: string };
export const matOf = (c: string): Mat => ({ hi: mix(c, '#FFFFFF', 0.72), light: mix(c, '#FFFFFF', 0.28), base: c, deep: mix(c, '#05070A', 0.66) });
const OFF: Mat = { hi: '#79828A', light: '#5F6870', base: '#4B535A', deep: '#23282D' }; // gesperrt: matt, aber deckend, damit es auch auf hellem Grund sauber aussieht
const spark = (x: number, y: number, r: number) => `M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z`;

// Fassung, dunkler Kern und Symbol, gezeichnet im Feld 100 × 100. m = Material, d = Wertigkeit von 0 bis 1 (mehr Licht und Tiefe),
// metal = Fassung aus Metall (sonst nur eine feine Lichtkante), fw = Breite der Fassung, round = Medaille statt Kachel,
// glints = Glanzpunkte als [x, y, Größe], off = noch nicht erreicht (grau, mit kleinem Schloss), shine = Zähler für den Lichtschimmer
export function Emblem({ icon, size = 46, m: own, d = 0.5, metal = true, fw = 4, round, glints, off, shine = 0 }: {
  icon: string; size?: number; m: Mat; d?: number; metal?: boolean; fw?: number; round?: boolean; glints?: [number, number, number][]; off?: boolean; shine?: number;
}) {
  const u = useIds(), m = off ? OFF : own, g = (k: string) => url(u + k);
  const r = round ? 50 : 30, ri = r - fw;
  const box = (k: number, rx: number) => ({ x: k, y: k, width: 100 - 2 * k, height: 100 - 2 * k, rx });
  // Fassung von oben links nach unten rechts: [Stelle, Farbe, Deckkraft]
  const rim: [number, string, number][] = metal
    ? [[0, m.hi, 1], [0.3, m.light, 1], [0.56, m.base, 1], [0.84, m.deep, 1], [1, mix(m.deep, m.base, 0.6), 1]]
    : [[0, m.hi, 0.5 + d], [0.45, m.base, 0.28 + d * 0.5], [1, m.base, 0.3 + d * 0.5]];
  return (
    <Shine size={size} shine={shine} light={m.light} inset={0} radius={(size * r) / 100}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width={size} height={size} viewBox="0 0 100 100">
            <Defs>
              <LinearGradient id={u + 'm'} x1="0.1" y1="0" x2="0.9" y2="1">
                {rim.map(([o, c, a]) => <Stop key={o} offset={String(o)} stopColor={c} stopOpacity={a} />)}
              </LinearGradient>
              <RadialGradient id={u + 'c'} cx="0.5" cy="0.2" r="0.95">
                <Stop offset="0" stopColor={mix(m.base, '#0D1217', 0.84 - d * 0.2)} /><Stop offset="0.65" stopColor={mix(m.base, '#080A0D', 0.95 - d * 0.04)} /><Stop offset="1" stopColor="#040506" />
              </RadialGradient>
              <RadialGradient id={u + 'i'} cx="0.5" cy="0.5" r="0.5">
                <Stop offset="0" stopColor={m.light} stopOpacity={0.05 + d * 0.34} /><Stop offset="0.6" stopColor={m.light} stopOpacity={d * 0.1} /><Stop offset="1" stopColor={m.light} stopOpacity={0} />
              </RadialGradient>
              <LinearGradient id={u + 's'} x1="0.3" y1="0" x2="0.5" y2="1"><Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.1 + d * 0.16} /><Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.02} /><Stop offset="0.52" stopColor="#FFFFFF" stopOpacity={0} /></LinearGradient>
              <LinearGradient id={u + 'e'} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.9} /><Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.1} /><Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} /></LinearGradient>
            </Defs>
            {metal ? <Rect {...box(0, r)} fill={g('m')} /> : null}
            {metal && !off ? <Rect {...box(1.6, r - 1.6)} fill="none" stroke={g('e')} strokeWidth={1.3} /> : null}
            {metal ? <Rect {...box(0.5, r - 0.5)} fill="none" stroke={m.deep} strokeOpacity={0.7} strokeWidth={1} /> : null}
            <Rect {...box(fw, ri)} fill={g('c')} />
            {off ? null : <Circle cx={50} cy={53} r={42} fill={g('i')} />}
            <Rect {...box(fw, ri)} fill={g('s')} />
            {metal ? (
              <>
                <Rect {...box(fw, ri)} fill="none" stroke={m.deep} strokeWidth={1.2} />
                <Rect {...box(fw + 1.6, ri - 1.6)} fill="none" stroke={m.light} strokeOpacity={0.12 + d * 0.6} strokeWidth={1} />
              </>
            ) : <Rect {...box(fw / 2, r)} fill="none" stroke={g('m')} strokeWidth={fw} />}
            {off || round ? null : <Path d="M13 37 V31 A18 18 0 0 1 31 13 H37" fill="none" stroke="#FFFFFF" strokeOpacity={0.1 + d * 0.34} strokeWidth={1.5} strokeLinecap="round" />}
            {off ? null : glints?.map(([x, y, k]) => <Path key={x + ',' + y} d={spark(x, y, k)} fill="#FFFFFF" fillOpacity={0.94} />)}
          </Svg>
        </View>
        <Lit name={icon} size={Math.round(size * 0.48)} top={off ? '#8E979F' : m.hi} color={off ? '#68717A' : mix(m.base, m.light, d)} u={u} />
      </View>
      {off ? <Dot size={size} /> : null}
    </Shine>
  );
}

// Level: Die ersten sind ruhig wie mattes Metall und haben nur eine feine Lichtkante. Dann kommt die Farbe des Themes dazu,
// ab Level 5 die Metallfassung, ab Level 6 ein Glanzpunkt, und ab Level 10 ist alles aus Gold.
const GOLD: Mat = { hi: '#FFF6CF', light: '#FFE08A', base: '#EDBB40', deep: '#80560A' };
export function LevelEmblem({ lv, size = 46, off, shine }: { lv: number; size?: number; off?: boolean; shine?: number }) {
  const d = (lv - 1) / (LEVELS.length - 1); // 0 = Level 1, 1 = höchstes Level
  const glints: [number, number, number][] = [];
  if (lv >= 6) glints.push([86, 14, 5 + d * 4]);
  if (lv >= 9) glints.push([15, 85, 5.5]);
  if (lv >= 11) glints.push([79, 76, 4]);
  return <Emblem icon={LEVELS[lv - 1].icon} size={size} off={off} shine={shine} d={d} metal={lv >= 5} fw={lv >= 5 ? 2.6 + (lv - 5) * 0.42 : 1 + lv * 0.18} glints={glints}
    m={lv >= 10 ? GOLD : matOf(mix(C.lime, '#929DA8', Math.max(0, 0.72 - (lv - 1) * 0.24)))} />;
}

// Ruhiger Schein hinter einer Medaille
export function Halo({ color, size }: { color: string; size: number }) {
  const u = useIds();
  return (
    <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
      <Defs><RadialGradient id={u + 'h'} cx="0.5" cy="0.5" r="0.5"><Stop offset="0.3" stopColor={color} stopOpacity={0.42} /><Stop offset="1" stopColor={color} stopOpacity={0} /></RadialGradient></Defs>
      <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={url(u + 'h')} />
    </Svg>
  );
}

// Geschafft! Goldene Medaille. Kurz nach dem Erscheinen läuft einmal ein Lichtstreif darüber.
export function GoldMedal({ icon = 'trophy', size = 116 }: { icon?: string; size?: number }) {
  const [shine, setShine] = useState(0), box = Math.round(size * 1.7);
  useEffect(() => { const t = setTimeout(() => setShine(1), 450); return () => clearTimeout(t); }, []);
  return (
    <View style={{ width: box, height: box, alignItems: 'center', justifyContent: 'center' }}>
      <Halo color={GOLD.base} size={box} />
      <Emblem icon={icon} size={size} m={GOLD} d={0.9} fw={5} round glints={[[83, 17, 8]]} shine={shine} />
    </View>
  );
}

// Kleine Marke unten rechts auf einer Kachel, zum Beispiel ein Schloss oder ein Haken
export function Dot({ size, icon = 'lock-closed', color = C.mute }: { size: number; icon?: string; color?: string }) {
  const s = Math.max(16, Math.round(size * 0.38));
  return (
    <View style={{ position: 'absolute', right: -s * 0.2, bottom: -s * 0.2, width: s, height: s, borderRadius: s / 2, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={Math.round(s * 0.56)} color={color} />
    </View>
  );
}
