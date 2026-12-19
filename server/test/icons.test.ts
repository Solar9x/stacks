import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Alle Symbole der App kommen aus einer Datei: src/components/Icon.tsx. Nur so sehen sie überall gleich aus.
// Diese Tests lesen den Quelltext und melden, wenn irgendwo ein Symbol aus der Reihe tanzt.
const root = fileURLToPath(new URL('../../', import.meta.url));
const read = (p: string) => readFileSync(root + p, 'utf8');
const walk = (dir: string): string[] => readdirSync(root + dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(dir + '/' + e.name) : /\.tsx?$/.test(e.name) ? [dir + '/' + e.name] : []));
const files = walk('src');

const ICON = 'src/components/Icon.tsx', NAV = 'src/components/Nav.tsx';
const names = (block: RegExp, entry: RegExp) => new Set([...(read(ICON).match(block)?.[1] ?? '').matchAll(entry)].map((m) => m[1] ?? m[2]));
const LINE = names(/const LINE[^{]*\{([\s\S]*?)\n\};/, /'([a-z0-9-]+)':/g);
const FILL = names(/const FILL[^{]*\{([^}]*)\}/, /'([a-z0-9-]+)':|(\w+):/g);
const IONICONS = JSON.parse(read('node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/Ionicons.json')) as Record<string, number>;

// Wörter, die zufällig auch ein Ionicons-Name sind, im Code aber etwas anderes bedeuten
const WORDS = new Set(['at', 'checkbox', 'code', 'move', 'open', 'watch']);
const BRANDS = new Set(['logo-google']); // Marken haben kein Linien-Symbol, Icon.tsx zeichnet sie als Ionicon

describe('Symbole', () => {
  it('jeder Name, der im Code vorkommt, hat in Icon.tsx ein Linien-Symbol', () => {
    expect(LINE.size).toBeGreaterThan(150);
    const missing = files.filter((f) => f !== ICON).flatMap((f) => [...read(f).matchAll(/(['"])([a-z0-9-]+)\1/g)].map((m) => m[2])
      .filter((n) => n in IONICONS && !LINE.has(n) && !WORDS.has(n) && !BRANDS.has(n)).map((n) => f + ': ' + n));
    expect([...new Set(missing)]).toEqual([]);
  });

  it('gefüllte Symbole gibt es auch als Linie', () => {
    expect(FILL.size).toBeGreaterThan(5);
    for (const n of FILL) expect(LINE.has(n), n).toBe(true);
  });

  it('keine andere Datei holt sich Symbole an Icon.tsx vorbei', () => {
    const bad = files.filter((f) => f !== ICON && (/@expo\/vector-icons/.test(read(f)) || (f !== NAV && /from 'lucide-react-native/.test(read(f)))));
    expect(bad).toEqual([]);
  });

  it('in der App gibt es keine Emojis', () => {
    // Erlaubt sind nur die Schriftzeichen Copyright, Registriert, Marke und der Doppelpfeil
    const bad = files.filter((f) => /(?![\u00A9\u00AE\u2122\u2194])\p{Extended_Pictographic}/u.test(read(f)));
    expect(bad).toEqual([]);
  });
});
