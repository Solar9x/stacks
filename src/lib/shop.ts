// Shop items (bought with learning coins, never with real money). Shared by the app and the server.
// k = which profile slot the item fills, e = artwork id, c = price in coins.
// lvl = not for sale: the reward for reaching that level (lib/levels.ts). The shop shows the level instead of a price.
export type ShopItem = { id: string; k: 'freeze' | 'heart' | 'avatar' | 'theme' | 'badge'; e: string; n: string; d: string; c: number; lvl?: number };

export const ITEMS: ShopItem[] = [
  { id: 'freeze', k: 'freeze', e: 'freeze', n: 'Streak-Freeze', d: 'Rettet deine Serie 1 Tag', c: 50 },
  { id: 'herzen', k: 'heart', e: 'heart', n: 'Leben auffüllen', d: 'Alle Leben sofort wieder voll', c: 25 },
  // Avatare: Die IDs sind noch die alten (fox, panda, ...), damit gekaufte Avatare erhalten bleiben. Aussehen: components/AvatarArt.tsx.
  { id: 'robot', k: 'avatar', e: 'robot', n: 'Cyborg', d: 'Avatar · Neon-Visier', c: 0 },
  { id: 'fox', k: 'avatar', e: 'fox', n: 'Ninja', d: 'Avatar · Lautlos und schnell', c: 30 }, { id: 'panda', k: 'avatar', e: 'panda', n: 'DJ', d: 'Avatar · Immer im Takt', c: 30 },
  { id: 'bear', k: 'avatar', e: 'bear', n: 'Börsen-Bär', d: 'Avatar · Wenn die Kurse fallen', c: 40 }, { id: 'cat', k: 'avatar', e: 'cat', n: 'Börsen-Bulle', d: 'Avatar · Wenn die Kurse steigen', c: 40 },
  { id: 'lion', k: 'avatar', e: 'lion', n: 'Samurai', d: 'Avatar · Mit Ehre und Plan', c: 40 }, { id: 'frog', k: 'avatar', e: 'frog', n: 'Alien', d: 'Avatar · Von weit her', c: 50 },
  { id: 'rocket', k: 'avatar', e: 'rocket', n: 'Astronaut', d: 'Avatar · Ab in den Orbit', c: 60 },
  // Themes: Farben in lib/themes.ts, Bilder in components/ThemeArt.tsx. „Divito“ ist das Original und immer frei, damit man jederzeit zurückwechseln kann.
  { id: 'wald', k: 'theme', e: 'wald', n: 'Divito', d: 'Das Original', c: 0 },
  { id: 'nacht', k: 'theme', e: 'nacht', n: 'Nacht', d: 'Mond über Bergen', c: 60 }, { id: 'sunset', k: 'theme', e: 'sunset', n: 'Sunset', d: 'Abendrot am Meer', c: 60 },
  { id: 'neon', k: 'theme', e: 'neon', n: 'Neon Mint', d: 'Leuchtspuren', c: 70 }, { id: 'cyber', k: 'theme', e: 'cyber', n: 'Cyberpunk', d: 'Neonstadt', c: 90 },
  { id: 'ocean', k: 'theme', e: 'ocean', n: 'Ocean Blue', d: 'Wellen und Licht', c: 70 },
  { id: 'berry', k: 'theme', e: 'berry', n: 'Beere', d: 'Violett und Himbeere', c: 60 }, { id: 'candy', k: 'theme', e: 'candy', n: 'Candy', d: 'Wie Zuckerwatte', c: 60 },
  { id: 'mint', k: 'theme', e: 'mint', n: 'Minze', d: 'Blätter im Licht', c: 70 }, { id: 'sky', k: 'theme', e: 'sky', n: 'Himmel', d: 'Über den Wolken', c: 70 },
  { id: 'lava', k: 'theme', e: 'lava', n: 'Lava', d: 'Glut im Gestein', c: 80 }, { id: 'gold', k: 'theme', e: 'gold', n: 'Gold', d: 'Feine Goldlinien', c: 100 },
  { id: 'star', k: 'badge', e: 'star', n: 'Star', d: 'Profil-Badge', c: 80 }, { id: 'bolt', k: 'badge', e: 'bolt', n: 'Blitz', d: 'Profil-Badge', c: 100 },
  { id: 'flame', k: 'badge', e: 'flame', n: 'Flamme', d: 'Profil-Badge', c: 180 }, { id: 'trophy', k: 'badge', e: 'trophy', n: 'Pokal', d: 'Profil-Badge', c: 600 },
  { id: 'crown', k: 'badge', e: 'crown', n: 'Krone', d: 'Profil-Badge', c: 700 }, { id: 'diamond', k: 'badge', e: 'diamond', n: 'Diamant', d: 'Profil-Badge', c: 1200 },
  { id: 'shield', k: 'badge', e: 'shield', n: 'Schild', d: 'Profil-Badge', c: 180 }, { id: 'leaf', k: 'badge', e: 'leaf', n: 'Blatt', d: 'Profil-Badge', c: 200 },
  { id: 'sparkle', k: 'badge', e: 'sparkle', n: 'Funke', d: 'Profil-Badge', c: 220 }, { id: 'bulb', k: 'badge', e: 'bulb', n: 'Idee', d: 'Profil-Badge', c: 240 },
  { id: 'medal', k: 'badge', e: 'medal', n: 'Medaille', d: 'Profil-Badge', c: 650 }, { id: 'planet', k: 'badge', e: 'planet', n: 'Planet', d: 'Profil-Badge', c: 1000 },
  { id: 'laurel', k: 'badge', e: 'laurel', n: 'Lorbeer', d: 'Profil-Badge', c: 0, lvl: 12 },
];

// Value stored in the profile slot when the item is equipped (themes store their id, the rest their artwork).
export const slotValue = (it: ShopItem) => (it.k === 'theme' ? it.id : it.e);
// Always available without buying: the default avatar and theme.
export const FREE = new Set(['robot', 'wald']);

// Rarity of a profile badge (0 = plain, 3 = legendary), by price: below 150 coins plain, below 400 rare, below 900 epic, from 900 legendary.
// Badges you can only earn with a level are always legendary.
// The shop shows no label for it: rarer badges simply get more shine (components/BadgeArt.tsx). Unknown badges count as plain.
// Prices follow the coins you earn by learning: after chapter 1 a plain badge is in reach, legendary ones take about half the path.
// server/test/badges.test.ts checks this against the real rewards of lessons, chests, levels, missions and achievements.
export const badgeTier = (id: string) => {
  const it = ITEMS.find((x) => x.k === 'badge' && x.e === id), c = it?.c ?? 0;
  return it?.lvl || c >= 900 ? 3 : c >= 400 ? 2 : c >= 150 ? 1 : 0;
};
