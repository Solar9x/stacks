// Shop items (bought with learning coins, never with real money). Shared by the app and the server.
// k = which profile slot the item fills, e = artwork id, c = price in coins from gameConfig.
import { SHOP_PRICE } from './gameConfig';

export type ShopItem = { id: string; k: 'freeze' | 'heart' | 'hint' | 'extra' | 'avatar' | 'theme' | 'badge'; e: string; n: string; d: string; c: number };

export const ITEMS: ShopItem[] = [
  { id: 'heart', k: 'heart', e: 'heart', n: 'Herz', d: 'Ein Leben dazu. Nur Münzen, kein echtes Geld.', c: SHOP_PRICE.heart },
  { id: 'hint', k: 'hint', e: 'bulb', n: 'Quiz-Hinweis', d: 'Zeigt den Tipp, bevor du antwortest.', c: SHOP_PRICE.hint },
  { id: 'vertiefung', k: 'extra', e: 'book', n: 'Vertiefung', d: 'Die Merksätze der Lektionen noch einmal lesen.', c: SHOP_PRICE.vertiefung },
  { id: 'freeze', k: 'freeze', e: 'freeze', n: 'Streak-Freeze', d: 'Rettet deine Serie 1 Tag', c: SHOP_PRICE.freeze },
  { id: 'robot', k: 'avatar', e: 'robot', n: 'Robo', d: 'Avatar', c: SHOP_PRICE.robot }, { id: 'bear', k: 'avatar', e: 'bear', n: 'Bär', d: 'Avatar', c: SHOP_PRICE.bear },
  { id: 'cat', k: 'avatar', e: 'cat', n: 'Katze', d: 'Avatar', c: SHOP_PRICE.cat }, { id: 'frog', k: 'avatar', e: 'frog', n: 'Frosch', d: 'Avatar', c: SHOP_PRICE.frog },
  { id: 'fox', k: 'avatar', e: 'fox', n: 'Fuchs', d: 'Avatar', c: SHOP_PRICE.fox }, { id: 'panda', k: 'avatar', e: 'panda', n: 'Panda', d: 'Avatar', c: SHOP_PRICE.panda },
  { id: 'lion', k: 'avatar', e: 'lion', n: 'Löwe', d: 'Avatar', c: SHOP_PRICE.lion }, { id: 'rocket', k: 'avatar', e: 'rocket', n: 'Rakete', d: 'Avatar', c: SHOP_PRICE.rocket },
  { id: 'nacht', k: 'theme', e: 'nacht', n: 'Nacht', d: 'Theme', c: SHOP_PRICE.nacht }, { id: 'sunset', k: 'theme', e: 'sunset', n: 'Sunset', d: 'Theme', c: SHOP_PRICE.sunset },
  { id: 'neon', k: 'theme', e: 'neon', n: 'Neon Mint', d: 'Theme', c: SHOP_PRICE.neon }, { id: 'cyber', k: 'theme', e: 'cyber', n: 'Cyberpunk', d: 'Theme', c: SHOP_PRICE.cyber },
  { id: 'ocean', k: 'theme', e: 'ocean', n: 'Ocean Blue', d: 'Theme', c: SHOP_PRICE.ocean },
  { id: 'star', k: 'badge', e: 'star', n: 'Star', d: 'Profil-Badge', c: SHOP_PRICE.star }, { id: 'bolt', k: 'badge', e: 'bolt', n: 'Blitz', d: 'Profil-Badge', c: SHOP_PRICE.bolt },
  { id: 'flame', k: 'badge', e: 'flame', n: 'Flamme', d: 'Profil-Badge', c: SHOP_PRICE.flame }, { id: 'trophy', k: 'badge', e: 'trophy', n: 'Pokal', d: 'Profil-Badge', c: SHOP_PRICE.trophy },
  { id: 'crown', k: 'badge', e: 'crown', n: 'Krone', d: 'Profil-Badge', c: SHOP_PRICE.crown }, { id: 'diamond', k: 'badge', e: 'diamond', n: 'Diamant', d: 'Profil-Badge', c: SHOP_PRICE.diamond },
];

// Value stored in the profile slot when the item is equipped (themes store their id, the rest their artwork).
export const slotValue = (it: ShopItem) => (it.k === 'theme' ? it.id : it.e);
// Always available without buying: the default avatar and theme.
export const FREE = new Set(['robot', 'wald']);
