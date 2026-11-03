// Structural image validation without a native decoder: magic bytes, header dimensions and a complete
// file structure (PNG IEND chunk, JPEG end marker). SVG must pass a strict allow-only-markup check.

export type ImageInfo = { ok: true; mime: string; width: number; height: number } | { ok: false; reason: string };

export const MAX_IMAGE_BYTES = 1_000_000;
const MIN_DIM = 16;
const MAX_DIM = 4096;

const be16 = (b: Uint8Array, i: number) => (b[i] << 8) | b[i + 1];
const be32 = (b: Uint8Array, i: number) => ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
const le16 = (b: Uint8Array, i: number) => b[i] | (b[i + 1] << 8);
const le24 = (b: Uint8Array, i: number) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);
const ascii = (b: Uint8Array, i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n));

function png(b: Uint8Array): ImageInfo {
  if (b.length < 45 || ascii(b, 12, 4) !== 'IHDR') return { ok: false, reason: 'PNG ohne IHDR' };
  let i = 8;
  let end = false;
  while (i + 8 <= b.length) {
    const len = be32(b, i);
    const type = ascii(b, i + 4, 4);
    if (type === 'IEND') { end = true; break; }
    i += 12 + len;
  }
  if (!end) return { ok: false, reason: 'PNG unvollständig (kein IEND)' };
  return { ok: true, mime: 'image/png', width: be32(b, 16), height: be32(b, 20) };
}

function jpeg(b: Uint8Array): ImageInfo {
  if (b[b.length - 2] !== 0xff || b[b.length - 1] !== 0xd9) return { ok: false, reason: 'JPEG unvollständig' };
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return { ok: false, reason: 'JPEG-Struktur ungültig' };
    const marker = b[i + 1];
    const len = be16(b, i + 2);
    if ((marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7) || (marker >= 0xc9 && marker <= 0xcb) || (marker >= 0xcd && marker <= 0xcf)) {
      return { ok: true, mime: 'image/jpeg', width: be16(b, i + 7), height: be16(b, i + 5) };
    }
    i += 2 + len;
  }
  return { ok: false, reason: 'JPEG ohne Bildgröße' };
}

function webp(b: Uint8Array): ImageInfo {
  if (b.length < 30 || (b[4] | (b[5] << 8) | (b[6] << 16) | (b[7] << 24)) + 8 > b.length) return { ok: false, reason: 'WebP unvollständig' };
  const chunk = ascii(b, 12, 4);
  if (chunk === 'VP8X') return { ok: true, mime: 'image/webp', width: le24(b, 24) + 1, height: le24(b, 27) + 1 };
  if (chunk === 'VP8L') {
    const bits = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24);
    return { ok: true, mime: 'image/webp', width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (chunk === 'VP8 ') return { ok: true, mime: 'image/webp', width: le16(b, 26) & 0x3fff, height: le16(b, 28) & 0x3fff };
  return { ok: false, reason: 'WebP-Format unbekannt' };
}

const SVG_FORBIDDEN: [RegExp, string][] = [
  [/<\s*script/i, 'Skript'],
  [/<\s*foreignObject/i, 'foreignObject'],
  [/<\s*(iframe|embed|object|audio|video|image)\b/i, 'eingebettetes Element'],
  [/<!DOCTYPE|<!ENTITY/i, 'DTD oder Entity'],
  [/\son[a-z]+\s*=/i, 'Event-Handler'],
  [/javascript\s*:/i, 'javascript:-Verweis'],
  [/(?:xlink:)?href\s*=\s*["'](?!#)/i, 'externer Verweis'],
  [/url\(\s*["']?(?!#)/i, 'externe CSS-Ressource'],
  [/@import/i, 'CSS-Import'],
];

function svgLength(v: string | undefined) {
  if (!v) return null;
  const m = /^\s*([\d.]+)\s*(px)?\s*$/.exec(v);
  return m ? Number(m[1]) : null;
}

export function checkSvg(textBody: string): ImageInfo {
  const head = textBody.trimStart().slice(0, 300);
  if (!/^(<\?xml[^>]*\?>\s*)?(<!--[\s\S]*?-->\s*)*<svg[\s>]/i.test(head)) return { ok: false, reason: 'kein SVG-Wurzelelement' };
  for (const [re, label] of SVG_FORBIDDEN) if (re.test(textBody)) return { ok: false, reason: 'SVG enthält ' + label };
  const tag = /<svg\b[^>]*>/i.exec(textBody)?.[0] ?? '';
  const attr = (name: string) => new RegExp('\\s' + name + '\\s*=\\s*["\']([^"\']*)["\']', 'i').exec(tag)?.[1];
  const vb = attr('viewBox')?.trim().split(/[\s,]+/).map(Number);
  let width = svgLength(attr('width'));
  let height = svgLength(attr('height'));
  if ((!width || !height) && vb && vb.length === 4 && vb.every(Number.isFinite)) { width = vb[2]; height = vb[3]; }
  if (!width || !height) return { ok: false, reason: 'SVG ohne Größe' };
  if (!/<\/svg>\s*$/i.test(textBody.trimEnd())) return { ok: false, reason: 'SVG unvollständig' };
  // Vector art can be tiny in user units, so only reject degenerate sizes.
  if (width <= 0 || height <= 0 || width > 100_000 || height > 100_000) return { ok: false, reason: 'SVG-Größe ungültig' };
  return { ok: true, mime: 'image/svg+xml', width: Math.round(width), height: Math.round(height) };
}

export function inspectImage(bytes: Uint8Array, declaredType: string | null): ImageInfo {
  if (bytes.length === 0) return { ok: false, reason: 'leere Antwort' };
  if (bytes.length > MAX_IMAGE_BYTES) return { ok: false, reason: 'Bild zu groß' };
  const declared = (declaredType ?? '').split(';')[0].trim().toLowerCase();
  let info: ImageInfo;
  if (bytes[0] === 0x89 && ascii(bytes, 1, 3) === 'PNG') info = png(bytes);
  else if (bytes[0] === 0xff && bytes[1] === 0xd8) info = jpeg(bytes);
  else if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP') info = webp(bytes);
  else if (ascii(bytes, 0, 4) === 'GIF8') info = { ok: true, mime: 'image/gif', width: le16(bytes, 6), height: le16(bytes, 8) };
  else info = checkSvg(new TextDecoder('utf-8', { fatal: false }).decode(bytes));
  if (!info.ok) return info;
  if (declared && declared !== info.mime) return { ok: false, reason: 'Content-Type ' + declared + ' passt nicht zu ' + info.mime };
  if (info.mime !== 'image/svg+xml' && (info.width < MIN_DIM || info.height < MIN_DIM || info.width > MAX_DIM || info.height > MAX_DIM)) {
    return { ok: false, reason: 'Bildgröße ' + info.width + '×' + info.height + ' außerhalb ' + MIN_DIM + '–' + MAX_DIM };
  }
  return info;
}
