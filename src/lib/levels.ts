// Alle Level und ihre Belohnungen. "at" = so viele XP braucht man für dieses Level.
// Neue Level: einfach unten einen Block anhängen.
export type Lvl = { n: string; at: number; icon: string; color: string; coins: number; item?: string; itemName?: string };

export const LEVELS: Lvl[] = [
  { n: 'Börsen-Azubi', at: 0, icon: 'leaf', color: '#1F9D6B', coins: 0 },
  { n: 'Aktien-Entdecker', at: 25, icon: 'search', color: '#2F80ED', coins: 15 },
  { n: 'Depot-Profi', at: 60, icon: 'briefcase', color: '#E8A100', coins: 25, item: 'panda', itemName: 'Avatar Panda' },
  { n: 'Börsen-Meister', at: 100, icon: 'rocket', color: '#EF5A45', coins: 40, item: 'nacht', itemName: 'Theme Nacht' },
  { n: 'Investment-Held', at: 160, icon: 'shield-checkmark', color: '#8B5CF6', coins: 60, item: 'rocket', itemName: 'Avatar Rakete' },
  { n: 'Börsen-Legende', at: 250, icon: 'trophy', color: '#D4A017', coins: 100, item: 'crown', itemName: 'Profil-Badge Krone' },
];

// Welches Level gehört zu diesen XP? (100 XP ergibt zum Beispiel Level 4)
export const levelOf = (xp: number) => {
  let l = 1;
  LEVELS.forEach((x, i) => { if (xp >= x.at) l = i + 1; });
  return l;
};
