// Avatare für Profil und Shop: selbst gezeichnet (keine Emojis, keine Bilder), im modernen Gaming-Look.
// Dunkler, leuchtender Hintergrund, klare Formen, Neon-Akzente. Zeichenfläche 100 × 100, wird rund zugeschnitten.
// Die IDs bleiben die alten (fox, panda, ...), damit gekaufte und gewählte Avatare im gespeicherten Stand erhalten bleiben.
import { Circle, Defs, Ellipse, LinearGradient, Path, Polygon, Polyline, RadialGradient, Rect, Stop } from 'react-native-svg';

// Name und Ringfarbe je Avatar (Shop, Profil)
export const AV_INFO: Record<string, { n: string; sub: string; ring: string }> = {
  robot: { n: 'Cyborg', sub: 'Neon-Visier', ring: '#38F2E0' },
  fox: { n: 'Ninja', sub: 'Lautlos und schnell', ring: '#E0262B' },
  panda: { n: 'DJ', sub: 'Immer im Takt', ring: '#B15CFF' },
  lion: { n: 'Samurai', sub: 'Mit Ehre und Plan', ring: '#E8B23A' },
  bear: { n: 'Börsen-Bär', sub: 'Wenn die Kurse fallen', ring: '#EF5A45' },
  cat: { n: 'Börsen-Bulle', sub: 'Wenn die Kurse steigen', ring: '#1F9D6B' },
  frog: { n: 'Alien', sub: 'Von weit her', ring: '#3FD46E' },
  rocket: { n: 'Astronaut', sub: 'Ab in den Orbit', ring: '#7A5CFF' },
};

const Bg = ({ id, a, b }: { id: string; a: string; b: string }) => (
  <>
    <Defs><RadialGradient id={'avbg' + id} cx="50%" cy="28%" r="80%"><Stop offset="0" stopColor={a} /><Stop offset="1" stopColor={b} /></RadialGradient></Defs>
    <Rect x="0" y="0" width="100" height="100" fill={`url(#avbg${id})`} />
  </>
);
const Lin = ({ id, a, b, x2 = '0', y2 = '1' }: { id: string; a: string; b: string; x2?: string; y2?: string }) => (
  <Defs><LinearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}><Stop offset="0" stopColor={a} /><Stop offset="1" stopColor={b} /></LinearGradient></Defs>
);
const Rim = () => <Circle cx="50" cy="50" r="48.5" fill="none" stroke="#fff" strokeOpacity={0.12} strokeWidth="3" />;
const Shoulders = ({ fill }: { fill: string }) => <Path d="M12 100 Q14 79 50 77 Q86 79 88 100 Z" fill={fill} />;

function Cyborg() {
  return (
    <>
      <Bg id="robot" a="#1E6A78" b="#05111A" />
      <Lin id="cyS" a="#2E3C4B" b="#121820" /><Lin id="cyH" a="#56708A" b="#1A2430" />
      <Shoulders fill="url(#cyS)" />
      <Rect x="42" y="66" width="16" height="12" fill="#151C25" />
      <Rect x="18" y="43" width="10" height="20" rx="3.5" fill="#22303D" stroke="#7FA3B8" strokeWidth="1" />
      <Rect x="72" y="43" width="10" height="20" rx="3.5" fill="#22303D" stroke="#7FA3B8" strokeWidth="1" />
      <Circle cx="23" cy="53" r="2.2" fill="#38F2E0" /><Circle cx="77" cy="53" r="2.2" fill="#38F2E0" />
      <Path d="M26 48 Q26 20 50 19 Q74 20 74 48 L74 60 Q74 76 50 78 Q26 76 26 60 Z" fill="url(#cyH)" stroke="#7FA3B8" strokeWidth="1.2" />
      <Path d="M27 44 Q50 37 73 44 L73 57 Q50 63 27 57 Z" fill="#04080C" />
      <Path d="M30 48.5 Q50 43 70 48.5 L70 53 Q50 58 30 53 Z" fill="#38F2E0" opacity={0.3} />
      <Path d="M32 49.6 Q50 45.4 68 49.6 L68 51.6 Q50 55.6 32 51.6 Z" fill="#A6FFF7" />
      <Rect x="41" y="66" width="18" height="2.2" rx="1.1" fill="#0B1117" /><Rect x="43" y="70" width="14" height="2.2" rx="1.1" fill="#0B1117" />
      <Path d="M34 27 Q44 21 57 22" stroke="#fff" strokeOpacity={0.35} strokeWidth="3" strokeLinecap="round" fill="none" />
      <Rim />
    </>
  );
}

function Astronaut() {
  return (
    <>
      <Bg id="rocket" a="#2E3F9A" b="#060820" />
      {[[16, 22, 1.4], [84, 30, 1.1], [12, 60, 1], [88, 64, 1.3], [74, 12, 0.9]].map(([x, y, r], i) => <Circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity={0.8} />)}
      <Lin id="asH" a="#FFFFFF" b="#AEBBD0" /><Lin id="asV" a="#FFA24A" b="#2A126E" x2="0.8" y2="1" />
      <Shoulders fill="#DCE3EE" />
      <Rect x="29" y="71" width="42" height="10" rx="5" fill="#A9B5C8" />
      <Circle cx="50" cy="45" r="29" fill="url(#asH)" stroke="#8E9BB0" strokeWidth="1.5" />
      <Rect x="18" y="40" width="5" height="12" rx="2" fill="#FF4F8B" />
      <Ellipse cx="50" cy="47" rx="21" ry="17" fill="url(#asV)" />
      <Ellipse cx="50" cy="47" rx="21" ry="17" fill="none" stroke="#1B1440" strokeWidth="2" />
      <Path d="M36 40 Q42 33 53 32" stroke="#fff" strokeOpacity={0.75} strokeWidth="3" strokeLinecap="round" fill="none" />
      <Circle cx="62" cy="55" r="2" fill="#fff" opacity={0.55} />
      <Rim />
    </>
  );
}

function Ninja() {
  return (
    <>
      <Bg id="fox" a="#6A141B" b="#090406" />
      <Lin id="njH" a="#2E2E3A" b="#0F0F14" /><Lin id="njM" a="#EEF2F6" b="#8E99A6" />
      <Shoulders fill="#141419" />
      <Path d="M76 41 Q88 36 97 27 L93 38 Q86 45 77 45 Z" fill="#B81E22" />
      <Path d="M76 44 Q88 49 95 58 L86 56 Q82 50 77 47 Z" fill="#E0262B" />
      <Path d="M24 52 Q24 22 50 21 Q76 22 76 52 Q76 80 50 82 Q24 80 24 52 Z" fill="url(#njH)" />
      <Path d="M23 39 Q50 30 77 39 L77 46 Q50 37 23 46 Z" fill="#E0262B" />
      <Rect x="43" y="32" width="14" height="8" rx="2" fill="url(#njM)" />
      <Path d="M46 36 L54 36" stroke="#5A6472" strokeWidth="1.2" />
      <Path d="M27 47 Q50 41 73 47 L73 58 Q50 62 27 58 Z" fill="#060608" />
      {/* Scharfe, leicht glühende Augen */}
      <Ellipse cx="39" cy="52" rx="9" ry="4" fill="#E0262B" opacity={0.28} /><Ellipse cx="61" cy="52" rx="9" ry="4" fill="#E0262B" opacity={0.28} />
      <Path d="M31 53.5 L47 48 L45 53.5 Q38 55.5 31 53.5 Z" fill="#FFF6F6" />
      <Path d="M69 53.5 L53 48 L55 53.5 Q62 55.5 69 53.5 Z" fill="#FFF6F6" />
      <Path d="M32 28 Q42 23 54 23" stroke="#fff" strokeOpacity={0.2} strokeWidth="3" strokeLinecap="round" fill="none" />
      <Rim />
    </>
  );
}

function DJ() {
  return (
    <>
      <Bg id="panda" a="#6B2FB8" b="#12061F" />
      <Lin id="djS" a="#2C1D42" b="#120C1C" /><Lin id="djH" a="#403A58" b="#1B1928" /><Lin id="djG" a="#FF4FD8" b="#4B5BFF" x2="1" y2="1" />
      <Shoulders fill="url(#djS)" />
      <Path d="M38 74 Q50 82 62 74" stroke="#D6F25A" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <Circle cx="50" cy="48" r="21" fill="url(#djH)" />
      <Path d="M25 50 Q25 19 50 19 Q75 19 75 50" stroke="#D6F25A" strokeWidth="5" fill="none" strokeLinecap="round" />
      <Rect x="18" y="41" width="13" height="21" rx="6.5" fill="#D6F25A" /><Rect x="21.5" y="44.5" width="6" height="14" rx="3" fill="#8FAE24" />
      <Rect x="69" y="41" width="13" height="21" rx="6.5" fill="#D6F25A" /><Rect x="72.5" y="44.5" width="6" height="14" rx="3" fill="#8FAE24" />
      <Path d="M30 44.5 L70 44.5" stroke="#0B0B12" strokeWidth="2.5" strokeLinecap="round" />
      <Path d="M31 45 L48 45 L47 52.5 Q40 56 33 52.5 Z" fill="url(#djG)" />
      <Path d="M52 45 L69 45 L67 52.5 Q60 56 53 52.5 Z" fill="url(#djG)" />
      <Path d="M34 47.5 L40 47.5" stroke="#fff" strokeOpacity={0.7} strokeWidth="1.6" strokeLinecap="round" />
      <Path d="M55 47.5 L61 47.5" stroke="#fff" strokeOpacity={0.7} strokeWidth="1.6" strokeLinecap="round" />
      <Path d="M44 61 Q50 64.5 56 61" stroke="#fff" strokeOpacity={0.35} strokeWidth="2" fill="none" strokeLinecap="round" />
      <Rim />
    </>
  );
}

function Samurai() {
  return (
    <>
      <Bg id="lion" a="#86202A" b="#130507" />
      <Lin id="smH" a="#34343F" b="#0C0C10" /><Lin id="smG" a="#FFE38A" b="#C38B1A" />
      <Shoulders fill="#121216" />
      <Path d="M24 84 L36 78 M76 84 L64 78" stroke="#E8B23A" strokeWidth="1.5" />
      <Path d="M22 51 L8 59 L12 65 L27 58 Z" fill="#17171D" stroke="#E8B23A" strokeWidth="1.2" />
      <Path d="M78 51 L92 59 L88 65 L73 58 Z" fill="#17171D" stroke="#E8B23A" strokeWidth="1.2" />
      <Path d="M22 53 Q22 24 50 22 Q78 24 78 53 Z" fill="url(#smH)" stroke="#E8B23A" strokeWidth="1.5" />
      <Path d="M50 27 C44 19 36 11 29 6 L34 5 C40 9 46 14 50 21 C54 14 60 9 66 5 L71 6 C64 11 56 19 50 27 Z" fill="url(#smG)" />
      <Circle cx="50" cy="31" r="4.2" fill="url(#smG)" />
      <Path d="M28 53 L72 53 L72 57 L28 57 Z" fill="#070304" />
      <Path d="M32 54.5 L44 54 L43 56.5 L33 56.5 Z" fill="#FFB547" /><Path d="M68 54.5 L56 54 L57 56.5 L67 56.5 Z" fill="#FFB547" />
      <Path d="M30 58 L70 58 L66 76 Q50 84 34 76 Z" fill="#0E0E12" stroke="#E8B23A" strokeWidth="1" />
      <Path d="M43 70 L57 70 M45 74 L55 74" stroke="#E8B23A" strokeWidth="1.4" strokeLinecap="round" />
      <Path d="M32 32 Q42 26 54 26" stroke="#fff" strokeOpacity={0.18} strokeWidth="3" strokeLinecap="round" fill="none" />
      <Rim />
    </>
  );
}

// Geometrischer Börsen-Bär mit Kurs-Pfeil nach unten
function Bear() {
  return (
    <>
      <Bg id="bear" a="#7A1A20" b="#120607" />
      <Polygon points="24,37 29,18 43,28" fill="#3B3F4A" /><Polygon points="28,32 31,23 37,28" fill="#6A3A40" />
      <Polygon points="76,37 71,18 57,28" fill="#353944" /><Polygon points="72,32 69,23 63,28" fill="#6A3A40" />
      <Polygon points="26,44 36,28 50,26 64,28 74,44 76,60 66,76 50,82 34,76 24,60" fill="#353A45" />
      <Polygon points="36,28 50,26 64,28 58,41 42,41" fill="#454B58" />
      <Polygon points="26,44 36,28 42,41 34,58 24,60" fill="#2E333D" />
      <Polygon points="74,44 64,28 58,41 66,58 76,60" fill="#2A2F38" />
      <Polygon points="34,58 24,60 34,76 44,68" fill="#30353F" /><Polygon points="66,58 76,60 66,76 56,68" fill="#2C313A" />
      <Polygon points="40,56 60,56 64,66 50,77 36,66" fill="#8A8F9C" /><Polygon points="40,56 60,56 50,62" fill="#A6ABB7" />
      <Polygon points="45,58 55,58 50,64" fill="#121419" />
      <Path d="M32 45 L46 49 M68 45 L54 49" stroke="#121419" strokeWidth="2.2" strokeLinecap="round" />
      <Polygon points="34,49 45,51.5 42,54.5 35,52.5" fill="#FF4A3D" /><Polygon points="66,49 55,51.5 58,54.5 65,52.5" fill="#FF4A3D" />
      <Circle cx="75" cy="75" r="10" fill="#EF5A45" stroke="#120607" strokeWidth="2" />
      <Polyline points="69,70 74,76 77,73 82,79" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <Polyline points="79,79 82,79 82,76" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <Rim />
    </>
  );
}

// Geometrischer Börsen-Bulle mit Kurs-Pfeil nach oben
function Bull() {
  return (
    <>
      <Bg id="cat" a="#137A45" b="#04140C" />
      <Lin id="buHo" a="#F6EBD3" b="#BBA06C" />
      <Path d="M35 38 C26 34 18 26 14 13 C22 22 31 26 39 30 Z" fill="url(#buHo)" />
      <Path d="M65 38 C74 34 82 26 86 13 C78 22 69 26 61 30 Z" fill="url(#buHo)" />
      <Polygon points="30,42 17,44 28,50" fill="#2B3A32" /><Polygon points="70,42 83,44 72,50" fill="#26342D" />
      <Polygon points="34,32 66,32 72,46 66,70 58,82 42,82 34,70 28,46" fill="#2F3D35" />
      <Polygon points="34,32 66,32 60,46 40,46" fill="#3D5045" />
      <Polygon points="28,46 34,32 40,46 38,62" fill="#283329" /><Polygon points="72,46 66,32 60,46 62,62" fill="#24302A" />
      <Polygon points="39,64 61,64 63,74 57,81 43,81 37,74" fill="#4E6A5A" /><Polygon points="39,64 61,64 50,69" fill="#5F7D6C" />
      <Ellipse cx="45" cy="73" rx="2.2" ry="3" fill="#0E1611" /><Ellipse cx="55" cy="73" rx="2.2" ry="3" fill="#0E1611" />
      <Circle cx="50" cy="80" r="4" fill="none" stroke="#FFC94A" strokeWidth="2" />
      <Path d="M33 47 L46 50 M67 47 L54 50" stroke="#0E1611" strokeWidth="2.2" strokeLinecap="round" />
      <Polygon points="35,51 45,53 43,56 36,55" fill="#5DFF9A" /><Polygon points="65,51 55,53 57,56 64,55" fill="#5DFF9A" />
      <Circle cx="75" cy="75" r="10" fill="#1F9D6B" stroke="#04140C" strokeWidth="2" />
      <Polyline points="69,80 74,74 77,77 82,71" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <Polyline points="79,71 82,71 82,74" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <Rim />
    </>
  );
}

function Alien() {
  return (
    <>
      <Bg id="frog" a="#1F8A45" b="#030D06" />
      <Lin id="alH" a="#9CF8B4" b="#2E9E55" /><Lin id="alE" a="#1A2420" b="#000000" />
      <Shoulders fill="#10161A" />
      <Path d="M40 80 Q50 86 60 80" stroke="#3FD46E" strokeWidth="2" fill="none" />
      <Rect x="45" y="68" width="10" height="12" fill="#3FBF6A" />
      <Path d="M50 15 C73 15 81 34 77 50 C73 66 61 78 50 80 C39 78 27 66 23 50 C19 34 27 15 50 15 Z" fill="url(#alH)" />
      <Path d="M26 46 C29 35 42 35 46 46 C44 55 31 57 26 46 Z" fill="url(#alE)" />
      <Path d="M74 46 C71 35 58 35 54 46 C56 55 69 57 74 46 Z" fill="url(#alE)" />
      <Ellipse cx="35" cy="42.5" rx="3.4" ry="1.9" fill="#fff" opacity={0.85} /><Ellipse cx="65" cy="42.5" rx="3.4" ry="1.9" fill="#fff" opacity={0.85} />
      <Path d="M46 66 Q50 68 54 66" stroke="#1E6B3A" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <Path d="M37 22 Q49 17 61 21" stroke="#fff" strokeOpacity={0.45} strokeWidth="3" strokeLinecap="round" fill="none" />
      <Rim />
    </>
  );
}

export function AvatarArt({ id }: { id: string }) {
  switch (id) {
    case 'rocket': return <Astronaut />;
    case 'fox': return <Ninja />;
    case 'panda': return <DJ />;
    case 'lion': return <Samurai />;
    case 'bear': return <Bear />;
    case 'cat': return <Bull />;
    case 'frog': return <Alien />;
    default: return <Cyborg />;
  }
}
