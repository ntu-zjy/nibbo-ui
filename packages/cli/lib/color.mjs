// Nibbo color math — zero dependencies.
// Parses CSS / native color literals, converts sRGB <-> OKLab / OKLCH, measures perceptual distance
// (ΔE in OKLab, ×100 so ~2 is "the same color to the eye") and WCAG 2.x contrast.

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const round = (v, d = 4) => Math.round(v * 10 ** d) / 10 ** d;

/* ---------- sRGB <-> linear <-> OKLab ---------- */
const toLinear = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const fromLinear = c => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

export function rgbToOklab({ r, g, b }) {
  const lr = toLinear(r), lg = toLinear(g), lb = toLinear(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

export function oklabToRgb({ L, a, b }) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return {
    r: fromLinear(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    g: fromLinear(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    b: fromLinear(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  };
}

export const oklabToOklch = ({ L, a, b }) => {
  const C = Math.hypot(a, b);
  let h = (Math.atan2(b, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return { L, C, h };
};
export const oklchToOklab = ({ L, C, h }) => ({ L, a: C * Math.cos((h * Math.PI) / 180), b: C * Math.sin((h * Math.PI) / 180) });

const inGamut = ({ r, g, b }, eps = 1e-4) => [r, g, b].every(v => v >= -eps && v <= 1 + eps);

// OKLCH -> sRGB; if out of gamut, keep L and h and reduce chroma until it fits (CSS Color 4 style mapping).
export function oklchToRgb(lch) {
  let rgb = oklabToRgb(oklchToOklab(lch));
  if (!inGamut(rgb)) {
    let lo = 0, hi = lch.C;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(oklabToRgb(oklchToOklab({ ...lch, C: mid })))) lo = mid;
      else hi = mid;
    }
    rgb = oklabToRgb(oklchToOklab({ ...lch, C: lo }));
  }
  return { r: clamp(rgb.r, 0, 1), g: clamp(rgb.g, 0, 1), b: clamp(rgb.b, 0, 1) };
}

/* ---------- Color objects ---------- */
// A color is { r, g, b, alpha } with channels in 0..1.
const hex2 = v => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0').toUpperCase();
export const toHex = (c, withAlpha = false) =>
  `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}${withAlpha && c.alpha < 1 ? hex2(c.alpha) : ''}`;

export function toCss(c) {
  if (c.alpha === undefined || c.alpha >= 1) return toHex(c);
  const to255 = v => Math.round(clamp(v, 0, 1) * 255);
  return `rgba(${to255(c.r)}, ${to255(c.g)}, ${to255(c.b)}, ${round(c.alpha, 3)})`;
}

// Design Tokens (DTCG 2025.10) color value
export function toDtcgColor(c) {
  const out = { colorSpace: 'srgb', components: [round(c.r), round(c.g), round(c.b)] };
  if (c.alpha !== undefined && c.alpha < 1) out.alpha = round(c.alpha, 3);
  out.hex = toHex(c);
  return out;
}

export function fromDtcgColor(v) {
  if (typeof v === 'string') return parseColor(v);
  if (!v || !Array.isArray(v.components)) return null;
  if (v.hex && (!v.colorSpace || v.colorSpace === 'srgb')) {
    const c = parseColor(v.hex);
    if (c) return { ...c, alpha: v.alpha ?? 1 };
  }
  const [r, g, b] = v.components;
  return { r, g, b, alpha: v.alpha ?? 1 };
}

export const oklch = c => oklabToOklch(rgbToOklab(c));
export const fromOklch = (lch, alpha = 1) => ({ ...oklchToRgb(lch), alpha });

/* ---------- Measurements ---------- */
// Perceptual distance in OKLab, scaled ×100 (≈2 is barely noticeable).
export function deltaE(c1, c2) {
  const a = rgbToOklab(c1), b = rgbToOklab(c2);
  return Math.hypot(a.L - b.L, a.a - b.a, a.b - b.b) * 100;
}

export function luminance(c) {
  return 0.2126 * toLinear(c.r) + 0.7152 * toLinear(c.g) + 0.0722 * toLinear(c.b);
}

export function contrast(c1, c2) {
  const l1 = luminance(c1), l2 = luminance(c2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

// Mix in OKLab (t = share of `b`)
export function mix(a, b, t) {
  const A = rgbToOklab(a), B = rgbToOklab(b);
  const m = { L: A.L + (B.L - A.L) * t, a: A.a + (B.a - A.a) * t, b: A.b + (B.b - A.b) * t };
  return { ...oklabToRgb(m), alpha: 1 };
}

/* ---------- Parsing ---------- */
export const NAMED_COLORS = {
  white: '#FFFFFF', black: '#000000', red: '#FF0000', green: '#008000', blue: '#0000FF', pink: '#FFC0CB',
  hotpink: '#FF69B4', deeppink: '#FF1493', lightpink: '#FFB6C1', palevioletred: '#DB7093', mediumvioletred: '#C71585',
  purple: '#800080', violet: '#EE82EE', orchid: '#DA70D6', plum: '#DDA0DD', magenta: '#FF00FF', fuchsia: '#FF00FF',
  indigo: '#4B0082', navy: '#000080', teal: '#008080', aqua: '#00FFFF', cyan: '#00FFFF', skyblue: '#87CEEB',
  orange: '#FFA500', coral: '#FF7F50', tomato: '#FF6347', salmon: '#FA8072', crimson: '#DC143C', maroon: '#800000',
  yellow: '#FFFF00', gold: '#FFD700', khaki: '#F0E68C', olive: '#808000', lime: '#00FF00', gray: '#808080',
  grey: '#808080', silver: '#C0C0C0', beige: '#F5F5DC', ivory: '#FFFFF0', lavender: '#E6E6FA', mistyrose: '#FFE4E1',
  tan: '#D2B48C', chocolate: '#D2691E', brown: '#A52A2A', rosybrown: '#BC8F8F',
};

const num = s => {
  const t = String(s).trim();
  if (t.endsWith('%')) return parseFloat(t) / 100;
  return parseFloat(t);
};

function parseHex(h) {
  let s = h.replace('#', '');
  if (![3, 4, 6, 8].includes(s.length) || /[^0-9a-f]/i.test(s)) return null;
  if (s.length <= 4) s = [...s].map(ch => ch + ch).join('');
  const v = i => parseInt(s.slice(i, i + 2), 16) / 255;
  return { r: v(0), g: v(2), b: v(4), alpha: s.length === 8 ? v(6) : 1 };
}

function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360;
  const k = n => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return { r: f(0), g: f(8), b: f(4) };
}

// Parses: #rgb #rgba #rrggbb #rrggbbaa, rgb()/rgba(), hsl()/hsla(), oklch(), oklab(), named colors.
export function parseColor(input) {
  if (!input) return null;
  const s = String(input).trim().toLowerCase();
  if (s.startsWith('#')) return parseHex(s);
  if (NAMED_COLORS[s]) return parseHex(NAMED_COLORS[s]);
  const fn = s.match(/^(rgba?|hsla?|oklch|oklab)\(\s*([^)]*)\)$/);
  if (!fn) return null;
  const parts = fn[2].replace(/\s*\/\s*/, ' / ').split(/[\s,]+/).filter(Boolean);
  const slash = parts.indexOf('/');
  let alpha = 1;
  let ch = parts;
  if (slash >= 0) {
    alpha = num(parts[slash + 1]);
    ch = parts.slice(0, slash);
  } else if (parts.length === 4) {
    alpha = num(parts[3]);
    ch = parts.slice(0, 3);
  }
  if (ch.length < 3 || ch.some(p => Number.isNaN(parseFloat(p)))) return null;
  alpha = clamp(Number.isFinite(alpha) ? alpha : 1, 0, 1);
  const kind = fn[1];
  if (kind.startsWith('rgb')) {
    const c = p => (String(p).endsWith('%') ? num(p) : parseFloat(p) / 255);
    return { r: clamp(c(ch[0]), 0, 1), g: clamp(c(ch[1]), 0, 1), b: clamp(c(ch[2]), 0, 1), alpha };
  }
  if (kind.startsWith('hsl')) {
    const rgb = hslToRgb(parseFloat(ch[0]), clamp(num(ch[1]), 0, 1), clamp(num(ch[2]), 0, 1));
    return { ...rgb, alpha };
  }
  if (kind === 'oklch') {
    const L = String(ch[0]).endsWith('%') ? num(ch[0]) : parseFloat(ch[0]);
    return fromOklch({ L, C: parseFloat(ch[1]), h: parseFloat(ch[2]) || 0 }, alpha);
  }
  const L = String(ch[0]).endsWith('%') ? num(ch[0]) : parseFloat(ch[0]);
  return { ...oklabToRgb({ L, a: parseFloat(ch[1]), b: parseFloat(ch[2]) }), alpha };
}
