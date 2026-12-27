// Brand colour maths. look.css and every part from the library go through this one file.
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const rgb = (h) => { const s = h.replace('#', ''); const f = s.length < 6 ? [...s].map((c) => c + c).join('') : s; return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255); };
const fromRgb = (v) => { const [r, g, b] = v.map(lin); const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b); return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; };
export const lab = (h) => fromRgb(rgb(h));
export const hex = ([L, a, b]) => { const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3; return '#' + [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((c) => Math.round(Math.min(1, Math.max(0, gam(c))) * 255).toString(16).padStart(2, '0')).join(''); };
const Y = (h) => { const [r, g, b] = rgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const ratio = (a, b) => { const [x, y] = [Y(a), Y(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const hue = ([, a, b]) => (Math.atan2(b, a) * 180) / Math.PI;
const chroma = ([, a, b]) => Math.hypot(a, b);
const apart = (x, y) => { const d = Math.abs(x - y) % 360; return Math.min(d, 360 - d); };

const GREY = { 50: 1, 100: 0.955, 200: 0.9, 300: 0.83, 400: 0.68, 500: 0.55, 600: 0.45, 700: 0.38, 800: 0.3, 900: 0.24, 950: 0.18 };
const TINT = { 50: [0.97, 0.12], 100: [0.94, 0.25], 200: [0.88, 0.45], 300: [0.81, 0.7], 400: [0.72, 0.9], 500: [0.64, 1], 600: [0.56, 1], 700: [0.48, 0.9], 800: [0.41, 0.75], 900: [0.36, 0.6], 950: [0.26, 0.45] };
const HUES = { orange: 47, amber: 70, yellow: 90, lime: 125, green: 149, emerald: 162, teal: 182, cyan: 210, sky: 237, blue: 259, indigo: 277, violet: 293, purple: 304, fuchsia: 322, pink: 354, rose: 16 };

export function palette(look) {
  const ramp = look.ramp.map((n) => lab(look.color[n] || look[n])).sort((x, y) => y[0] - x[0]);
  // 1 is a little lighter than the lightest colour, so cards stand off the background
  const at = (L) => { if (L >= 1) return hex(ramp[0].map((v, k) => v + ([1, 0, 0][k] - v) * 0.4)); let i = 0; while (i < ramp.length - 2 && ramp[i + 1][0] > L) i++; const [a, b] = [ramp[i], ramp[i + 1]]; const t = Math.min(1, Math.max(0, (a[0] - L) / (a[0] - b[0]))); return hex([0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t)); };
  const vivid = Object.values(look.color).map(lab).filter((c) => chroma(c) > 0.045);
  if (!vivid.length) vivid.push(lab(look.color[look.accent]));
  // Somebody else's blue, green or purple becomes the nearest brand hue, equally light or dark
  const near = (h) => vivid.reduce((p, c) => (apart(hue(c), h) < apart(hue(p), h) ? c : p));
  const shade = (c, L, k) => { const m = chroma(c); return hex([L, (c[1] / m) * m * k, (c[2] / m) * m * k]); };
  const tint = (h) => { const c = lab(h); if (chroma(c) < 0.035) return at(c[0] > 0.985 ? 1 : c[0]); const b = near(hue(c)); return shade(b, c[0], Math.min(1.1, chroma(c) / chroma(b))); };
  const families = Object.fromEntries(Object.entries(HUES).map(([n, h]) => [n, Object.fromEntries(Object.entries(TINT).map(([k, [L, m]]) => [k, shade(near(h), L, m)]))]));
  const greys = Object.fromEntries(Object.entries(GREY).map(([k, L]) => [k, at(L)]));
  return { at, tint, families, greys };
}

/** Repaint one part's source: fixed colours, corners, pictures loaded from elsewhere. Returns the code and how many of each changed. */
export function adapt(code, look, photos = []) {
  const n = { color: 0, corner: 0, picture: 0 };
  const p = look?.color && Object.keys(look.color).length ? palette(look) : null;
  if (p) {
    const masked = /<mask\b/.test(code);
    code = code.replace(/(["'`\s\[(,:])#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])/g, (all, lead, h) => {
      const full = h.length < 6 ? [...h].map((c) => c + c).join('') : h;
      if (masked && /^(ffffff|000000)/i.test(full)) return all;
      n.color++; return `${lead}${p.tint('#' + full.slice(0, 6))}${full.slice(6)}`;
    });
    code = code.replace(/rgba?\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*([,/][^)]*)?\)/g, (all, r, g, b, a) => { if ([r, g, b].some((v) => v > 255)) return all; n.color++; const t = p.tint('#' + [r, g, b].map((v) => Number(v).toString(16).padStart(2, '0')).join('')); return `rgba(${[1, 3, 5].map((i) => parseInt(t.slice(i, i + 2), 16)).join(',')}${a ? `,${a.replace(/^[,/]\s*/, '')}` : ',1'})`; });
  }
  code = code.replace(/\brounded(-[a-z]{1,2})?-\[(\d+(?:\.\d+)?)(px|rem)\]/g, (all, side = '', v, u) => { if (v * (u === 'rem' ? 16 : 1) < 3) return all; n.corner++; return `rounded${side}-lg`; });
  if (photos.length) { let i = 0; const seen = new Map(); code = code.replace(/(?:https?:)?\/\/(?:images\.unsplash\.com|plus\.unsplash\.com|images\.pexels\.com|picsum\.photos|[\w.-]*pravatar\.cc|randomuser\.me|api\.dicebear\.com|avatars\.githubusercontent\.com|avatar\.vercel\.sh)[^\s"'`)\\]*|https?:\/\/[^\s"'`)\\]+\.(?:png|jpe?g|webp|avif)(?:\?[^\s"'`)\\]*)?/g, (u) => { if (!seen.has(u)) seen.set(u, photos[i++ % photos.length]); n.picture++; return seen.get(u); }); }
  return { code, n };
}
