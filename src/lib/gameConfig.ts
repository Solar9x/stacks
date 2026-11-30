// Alle Balancing-Werte der Spielmechanik. Komponenten und der Server lesen sie von hier.
// Boss-Kämpfe nur nach Kapitel 5, 10, 15, …
export const BOSS_EVERY_N_CHAPTERS = 5;

// Speicherversion des Lernprofils. loadRaw migriert ältere Stände auf diese Fassung.
export const PROFILE_VERSION = 3;

// Leben. Ein Fehler kostet ein Herz. Volle Herzen sind der Start. Nachfüllen kostet nie echtes Geld.
export const HEARTS_MAX = 5;
export const HEART_REGEN_MS = 30 * 60 * 1000;
export const HEART_PRICE = 40;

// Münzen sind Spielgeld. Startguthaben, Hinweis und die einmalige Vertiefung.
export const START_COINS = 20;
export const HINT_PRICE = 20;
export const DEEPDIVE_PRICE = 60;

// Lernen, Tagesziel, Boss-Belohnungen.
export const PRACTICE_XP = 5;
export const STORY_XP = 5;
export const STORY_COINS = 10;
export const GOAL_BONUS_COINS = 5;
export const BOSS_COOLDOWN_MS = 90_000;
export const BOSS_DAILY_REWARDS = 10;
export const BOSS_HP = 100;
export const BOSS_HEARTS = 3;
export const BASE_DMG = 10;
export const BOSS_POOL = 20;
export const BOSS_FILL_MS = 35_000;
export const BOSS_QUESTION_MS = 20_000;
export const BOSS_WIN_XP = 25;
export const BOSS_WIN_XP_PER_HEART = 5;
export const BOSS_WIN_COINS = 20;
export const BOSS_WIN_COINS_PER_HEART = 5;
export const BOSS_WIN_COINS_PER_COMBO = 3;
export const BOSS_COMBO_CAP = 6;
export const BOSS_LOSE_XP_PER_HIT = 2;
export const BOSS_LOSE_HITS_CAP = 7;
export const BOSS_LOSE_COINS_PER_HIT = 3;

// Münzen pro Level, in derselben Reihenfolge wie LEVELS.
export const LEVEL_COINS = [0, 15, 25, 40, 60, 100];

// Shop-Preise in Münzen. 0 = geschenkt.
export const SHOP_PRICE = {
  freeze: 50,
  robot: 0, bear: 40, cat: 40, frog: 50, fox: 30, panda: 30, lion: 40, rocket: 60,
  nacht: 60, sunset: 60, neon: 70, cyber: 90, ocean: 70,
  star: 40, bolt: 50, flame: 60, trophy: 80, crown: 100, diamond: 120,
  heart: HEART_PRICE, hint: HINT_PRICE, vertiefung: DEEPDIVE_PRICE,
} as const;

// Schatztruhen behalten ihre alten IDs und Beträge.
export const CHEST_COINS: Record<string, number> = {
  'k1-kiste': 15, 'b1-kiste': 20, 'k2-kiste': 20, 'k3-kiste': 25, 'm2-kiste': 20,
  'b9-kiste': 25, 'b3-kiste': 25, 'b5-kiste': 25, 'm4-kiste': 20, 'a2-kiste': 30, 'b7-kiste': 30,
};

// Münzen für bestehende Erfolge. Die IDs stehen auch in achievements.ts.
export const ACH_COINS: Record<string, number> = {
  streak3: 10, streak7: 25, streak30: 100,
  lesson1: 10, lesson5: 30, lessonAll: 80, perfect1: 15, perfect5: 40, xp100: 20, words5: 15,
  real1: 20, realspread: 30, realetf: 20, reallimit: 25, realprofit: 30, realwatch: 10,
  buy1: 15, spread3: 25, div1: 20, profit1: 20, year1: 40, plus1: 50, krise1: 60,
  savefox: 20, collect3: 20,
};
