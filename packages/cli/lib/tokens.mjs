// Nibbo design-token core.
// Turns one registry style (palette + typography + hand-written tokens.css) into a normalized
// W3C Design Tokens (DTCG 2025.10) document that every exporter, theme and check reads from.
// Every style gets the same structure; gaps are derived by rule, style-specific extras are kept as "signature".
import {
  parseColor,
  toDtcgColor,
  fromDtcgColor,
  oklch,
  fromOklch,
  mix,
  contrast,
  toCss,
  toHex,
} from './color.mjs';
import { buildMobileTokens } from './mobile.mjs';

export const NS = 'org.jinglan.nibbo';
export const SCHEMA = 1;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const px = value => ({ value, unit: 'px' });
const ms = value => ({ value, unit: 'ms' });
const r2 = v => Math.round(v * 100) / 100;

// palette key → [token name, legacy CSS var, description]
export const PALETTE = [
  ['bg', 'bg', '--nb-bg', 'Page background.'],
  ['surface', 'surface', '--nb-surface', 'Cards, panels and inputs.'],
  ['ink', 'ink', '--nb-ink', 'Primary text and icons.'],
  ['muted', 'muted', '--nb-ink-muted', 'Secondary text, captions, placeholders.'],
  ['accent', 'accent', '--nb-accent', 'Brand accent for CTAs, links and focus. Keep it to a small share of the screen.'],
  ['accentInk', 'accent-ink', '--nb-accent-ink', 'Text and icons placed on the accent color.'],
  ['border', 'border', '--nb-border', 'Hairlines, dividers and input borders.'],
];

const STATUS_HUES = { success: 150, warning: 75, danger: 27, info: 245 };

const TYPE_RATIO = { utility: 1.2, developer: 1.2, editorial: 1.25, brand: 1.25, creative: 1.333 };
const TYPE_ROLES = ['display', 'h1', 'h2', 'h3', 'body', 'body-sm', 'caption', 'label', 'code'];
const LINE_HEIGHT = { display: 1.05, h1: 1.12, h2: 1.2, h3: 1.3, 'body-sm': 1.6, caption: 1.5, label: 1.3, code: 1.6 };
const MOBILE_FACTOR = { display: 0.62, h1: 0.8, h2: 0.86, h3: 0.92 };

const SPACE = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24];
const BREAKPOINTS = { sm: 640, md: 768, lg: 1024, xl: 1280 };
const DEFAULT_EASE = [0.2, 0.8, 0.2, 1];

/* ---------- helpers ---------- */
export function parseCssVars(css = '') {
  const out = {};
  for (const m of String(css).matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/gi)) out[m[1].toLowerCase()] = m[2].trim();
  return out;
}

export function parseFontStack(stack = '') {
  return String(stack)
    .split(',')
    .map(s => s.trim().replace(/^["']|["']$/g, ''))
    .filter(Boolean);
}

const uniq = arr => [...new Set(arr)];
const colorToken = (c, description) => ({ $type: 'color', $value: toDtcgColor(c), ...(description ? { $description: description } : {}) });
const isSerif = family => /serif/i.test(family) && !/sans/i.test(family);
const isMono = family => /mono|code|courier|consolas/i.test(family);

export function shiftL(c, dL) {
  const lch = oklch(c);
  return fromOklch({ ...lch, L: clamp(lch.L + dL, 0, 1) });
}

// Pick whichever of `options` reads best on `bg`.
export const bestOn = (bg, options) => options.reduce((a, b) => (contrast(b, bg) > contrast(a, bg) ? b : a));

function statusColor(hue, accent, bg, mode) {
  const C = clamp(oklch(accent).C, 0.09, 0.17);
  let L = mode === 'light' ? (hue === STATUS_HUES.warning ? 0.66 : 0.56) : 0.74;
  let c = snap(fromOklch({ L, C, h: hue }));
  // Status colors are used as text and icons on the page, so they need at least 3:1 against the background.
  for (let i = 0; i < 30 && contrast(c, bg) < 3; i++) {
    L = clamp(L + (mode === 'light' ? -0.025 : 0.025), 0, 1);
    c = snap(fromOklch({ L, C, h: hue }));
  }
  return c;
}

/* ---------- radius normalization ---------- */
function buildRadius(vars) {
  const named = {};
  const extras = {};
  for (const [k, v] of Object.entries(vars)) {
    if (!k.startsWith('nb-radius')) continue;
    const name = k.replace(/^nb-radius-?/, '') || 'base';
    const single = v.match(/^(-?\d+(?:\.\d+)?)px$/);
    if (!single) {
      extras[k] = v; // multi-value shapes (arch, fluid) stay as signature
      continue;
    }
    named[name] = parseFloat(single[1]);
  }
  const scale = { none: 0 };
  let pill = false;
  for (const [name, val] of Object.entries(named)) {
    if (val >= 999 || name === 'pill' || name === 'circle') {
      pill = true;
      continue;
    }
    if (name === 'none') {
      if (val > 0) scale.xs = val; // e.g. a "none" token that is actually 2px
      continue;
    }
    if (['xs', 'sm', 'md', 'lg'].includes(name)) scale[name] = val;
    else if (!scale.md) scale.md = val; // tile / base / card radius
  }
  // Fill the gaps from what the style defines.
  if (scale.md === undefined && scale.sm !== undefined) scale.md = scale.sm * 2;
  if (scale.md === undefined && scale.xs !== undefined) scale.md = scale.xs * 2;
  if (scale.md === undefined && scale.lg !== undefined) scale.md = Math.round(scale.lg / 1.5);
  if (scale.md === undefined) scale.md = 0; // sharp style
  if (scale.sm === undefined) scale.sm = scale.xs !== undefined ? Math.min(scale.xs * 2, scale.md) : Math.round(scale.md / 2);
  if (scale.xs === undefined) scale.xs = scale.sm <= 2 ? scale.sm : Math.round(scale.sm / 2);
  if (scale.lg === undefined) scale.lg = Math.round(scale.md * 1.5);
  if (pill || scale.md >= 12) scale.pill = 9999;
  return { scale, extras };
}

/* ---------- colors ---------- */
export const modeOf = bg => (oklch(bg).L > 0.6 ? 'light' : 'dark');

// Shift lightness until `c` reaches `ratio` against `bg` (keeps hue and chroma).
// Every step is snapped to a real #RRGGBB value, so the guarantee survives export.
const snap = c => ({ ...parseColor(toHex(c)), alpha: c.alpha ?? 1 });
export function ensureContrast(c, bg, ratio, mode) {
  let out = snap(c);
  for (let i = 0; i < 60 && contrast(out, bg) < ratio; i++) out = snap(shiftL(out, mode === 'light' ? -0.02 : 0.02));
  return out;
}

export function ensureContrastOn(c, backgrounds, ratio, mode) {
  const list = backgrounds.filter(Boolean);
  let out = snap(c);
  for (let i = 0; i < 60 && list.some(bg => contrast(out, bg) < ratio); i++) {
    out = snap(shiftL(out, mode === 'light' ? -0.02 : 0.02));
  }
  return out;
}

// The color group for one palette: 7 base colors + derived states + status colors, all contrast-checked.
// Used for a style's own palette and for every theme generated from it.
export function buildColorGroup(inputPal, { borderVar = '--nb-border' } = {}) {
  // Work on the exact #RRGGBB values that will be shipped, so contrast checks hold after export.
  const pal = Object.fromEntries(Object.entries(inputPal).map(([k, c]) => [k, c ? snap(c) : c]));
  const mode = modeOf(pal.bg);
  const dir = mode === 'light' ? -1 : 1;
  const white = parseColor('#FFFFFF');
  const cssVars = {};
  const color = { $type: 'color' };
  for (const [key, name, legacy, desc] of PALETTE) {
    color[name] = colorToken(pal[key], desc);
    cssVars[`color.${name}`] = name === 'border' ? borderVar : legacy;
  }
  const textSurfaces = pal.surface && modeOf(pal.surface) === mode ? [pal.bg, pal.surface] : [pal.bg];
  const derived = {
    'accent-text': [ensureContrastOn(pal.accent, textSurfaces, 4.5, mode), 'Accent hue for text and links on page and card surfaces (always ≥ 4.5:1, even when the accent itself is pale or dark).'],
    'accent-hover': [shiftL(pal.accent, dir * 0.05), 'Accent on hover.'],
    'accent-pressed': [shiftL(pal.accent, dir * 0.1), 'Accent while pressed.'],
    'accent-subtle': [mix(pal.bg, pal.accent, mode === 'light' ? 0.12 : 0.2), 'Tinted background for selected rows, badges and highlights.'],
    'focus-ring': [{ ...pal.accent, alpha: 0.45 }, 'Keyboard focus outline.'],
    disabled: [mix(pal.bg, pal.muted, 0.45), 'Disabled text and controls.'],
    overlay: [mode === 'light' ? { ...pal.ink, alpha: 0.48 } : { ...parseColor('#000000'), alpha: 0.62 }, 'Scrim behind dialogs and sheets.'],
  };
  for (const [name, hue] of Object.entries(STATUS_HUES)) {
    const c = statusColor(hue, pal.accent, pal.bg, mode);
    derived[name] = [c, `Status color (${name}) for text, icons and fills.`];
    derived[`on-${name}`] = [bestOn(c, [white, pal.ink, parseColor('#111111')]), `Text on a ${name} fill.`];
    derived[`${name}-subtle`] = [mix(pal.bg, c, mode === 'light' ? 0.14 : 0.22), `Tinted ${name} background for alerts and badges.`];
  }
  for (const [name, [c, desc]] of Object.entries(derived)) {
    color[name] = colorToken(c, desc);
    cssVars[`color.${name}`] = `--nb-${name}`;
  }
  const report = {
    'ink/bg': r2(contrast(pal.ink, pal.bg)),
    'muted/bg': r2(contrast(pal.muted, pal.bg)),
    'accent/bg': r2(contrast(pal.accent, pal.bg)),
    'accent-ink/accent': r2(contrast(pal.accentInk, pal.accent)),
  };
  return { color, cssVars, mode, contrast: report };
}

/* ---------- main builder ---------- */
export function buildTokens(style) {
  const vars = parseCssVars(style.tokensCss);
  const used = new Set();
  const use = k => {
    used.add(k);
    return vars[k];
  };

  /* colors */
  const pal = {};
  for (const [key] of PALETTE) pal[key] = parseColor(style.palette?.[key]);
  pal.bg ||= parseColor(use('nb-bg')) || parseColor('#FFFFFF');
  pal.ink ||= parseColor(use('nb-ink')) || parseColor('#111111');
  pal.surface ||= pal.bg;
  pal.muted ||= mix(pal.bg, pal.ink, 0.6);
  pal.accent ||= pal.ink;
  pal.accentInk ||= bestOn(pal.accent, [parseColor('#FFFFFF'), parseColor('#111111')]);
  pal.border ||= mix(pal.bg, pal.ink, 0.14);
  ['nb-bg', 'nb-surface', 'nb-ink', 'nb-ink-muted', 'nb-accent', 'nb-accent-ink', 'nb-border', 'nb-rule'].forEach(k => used.add(k));

  const borderVar = vars['nb-border'] !== undefined ? '--nb-border' : vars['nb-rule'] !== undefined ? '--nb-rule' : '--nb-border';
  const { color, cssVars: colorVars, mode, contrast: contrastReport } = buildColorGroup(pal, { borderVar });
  const cssVars = { ...colorVars };

  /* typography */
  const t = style.typography || {};
  const displayLatin = parseFontStack(t.display);
  const bodyLatin = parseFontStack(t.body);
  const family = {
    $type: 'fontFamily',
    display: { $value: uniq([...displayLatin.filter(f => !/^(sans-serif|serif|monospace)$/.test(f)), ...parseFontStack(t.cjkDisplay), ...displayLatin.slice(-1)]) },
    body: { $value: uniq([...bodyLatin.filter(f => !/^(sans-serif|serif|monospace)$/.test(f)), ...parseFontStack(t.cjkBody), ...bodyLatin.slice(-1)]) },
    mono: { $value: parseFontStack(t.mono || use('nb-font-mono') || 'ui-monospace, monospace') },
    'cjk-display': { $value: parseFontStack(t.cjkDisplay || t.cjkBody || '"Noto Sans SC", sans-serif') },
    'cjk-body': { $value: parseFontStack(t.cjkBody || '"Noto Sans SC", sans-serif') },
  };
  // Prefer the hand-tuned CSS stacks when the style defines them.
  if (vars['nb-font-display']) family.display.$value = parseFontStack(use('nb-font-display'));
  if (vars['nb-font-body']) family.body.$value = parseFontStack(use('nb-font-body'));
  if (vars['nb-font-mono']) family.mono.$value = parseFontStack(use('nb-font-mono'));
  for (const k of ['display', 'body', 'mono', 'cjk-display', 'cjk-body']) cssVars[`font.family.${k}`] = `--nb-font-${k}`;

  const firstDisplay = displayLatin[0] || '';
  const displayWeight = isSerif(firstDisplay) ? 400 : 700;
  const weight = {
    $type: 'fontWeight',
    regular: { $value: 400 },
    medium: { $value: 500 },
    semibold: { $value: 600 },
    bold: { $value: 700 },
    display: { $value: displayWeight, $description: isSerif(firstDisplay) ? 'This serif display face ships one weight; never fake bold.' : 'Display and h1/h2 weight.' },
  };
  for (const k of ['regular', 'medium', 'semibold', 'bold', 'display']) cssVars[`font.weight.${k}`] = `--nb-weight-${k}`;

  const ratio = TYPE_RATIO[style.category] || 1.25;
  const displaySteps = ratio >= 1.33 ? 6 : ratio >= 1.25 ? 6 : 7;
  const sizes = {
    display: Math.round(16 * ratio ** displaySteps),
    h1: Math.round(16 * ratio ** 4),
    h2: Math.round(16 * ratio ** 3),
    h3: Math.round(16 * ratio ** 2),
    body: 16,
    'body-sm': 14,
    caption: 12,
    label: 14,
    code: 14,
  };
  const mobileSizes = Object.fromEntries(Object.entries(sizes).map(([k, v]) => [k, Math.round(v * (MOBILE_FACTOR[k] || 1))]));
  const size = { $type: 'dimension' };
  const sizeMobile = { $type: 'dimension', $description: 'Font sizes for screens narrower than the sm breakpoint (phones).' };
  for (const k of TYPE_ROLES) {
    size[k] = { $value: px(sizes[k]) };
    sizeMobile[k] = { $value: px(mobileSizes[k]) };
    cssVars[`font.size.${k}`] = `--nb-text-${k}`;
  }

  const trackingEm = parseFloat(use('nb-tracking-display') || (isSerif(firstDisplay) ? '-0.01em' : '-0.025em'));
  const leadingCjk = parseFloat(use('nb-leading-cjk') || '1.7');
  const leadingLatin = parseFloat(use('nb-leading-latin') || '1.55');
  const lineHeight = {
    $type: 'number',
    cjk: { $value: leadingCjk, $description: 'Body line height for Chinese / Japanese text.' },
    latin: { $value: leadingLatin, $description: 'Body line height for Latin text.' },
  };
  cssVars['line-height.cjk'] = '--nb-leading-cjk';
  cssVars['line-height.latin'] = '--nb-leading-latin';

  const familyFor = { display: 'display', h1: 'display', h2: 'display', h3: 'display', code: 'mono' };
  // Single-weight serif display faces must not be bolded by the renderer, so h3 follows the display weight.
  const weightFor = { display: 'display', h1: 'display', h2: 'display', h3: isSerif(firstDisplay) ? 'display' : 'semibold', label: 'semibold', body: 'regular', 'body-sm': 'regular', caption: 'regular', code: 'regular' };
  const typo = (sizeMap, groupName) => {
    const g = { $type: 'typography' };
    for (const k of TYPE_ROLES) {
      const tracking = k === 'display' || k === 'h1' ? trackingEm : k === 'h2' ? trackingEm / 2 : 0;
      g[k] = {
        $value: {
          fontFamily: `{font.family.${familyFor[k] || 'body'}}`,
          fontSize: `{${groupName}.${k}}`,
          fontWeight: `{font.weight.${weightFor[k]}}`,
          letterSpacing: px(r2(tracking * sizeMap[k])),
          lineHeight: k === 'body' ? leadingCjk : LINE_HEIGHT[k],
        },
      };
    }
    return g;
  };

  /* space, radius, shadow, motion, size, breakpoint */
  const space = { $type: 'dimension' };
  for (const n of SPACE) {
    space[String(n)] = { $value: px(n * 4) };
    cssVars[`space.${n}`] = `--nb-space-${n}`;
  }

  const { scale: radiusScale, extras: radiusExtras } = buildRadius(vars);
  Object.keys(vars).filter(k => k.startsWith('nb-radius')).forEach(k => used.add(k));
  const radius = { $type: 'dimension' };
  for (const [k, v] of Object.entries(radiusScale)) {
    radius[k] = { $value: px(v) };
    cssVars[`radius.${k}`] = `--nb-radius-${k}`;
  }

  const shadowColor = mode === 'light' ? pal.ink : parseColor('#000000');
  const sh = (alpha, y, blur, spread) => ({
    color: toDtcgColor({ ...shadowColor, alpha }),
    offsetX: px(0),
    offsetY: px(y),
    blur: px(blur),
    spread: px(spread),
  });
  const k = mode === 'light' ? 1 : 3.5;
  const shadow = {
    $type: 'shadow',
    sm: { $value: sh(0.06 * k, 1, 2, 0) },
    md: { $value: sh(0.08 * k, 4, 12, -2) },
    lg: { $value: sh(0.12 * k, 12, 32, -6) },
  };
  for (const s of ['sm', 'md', 'lg']) cssVars[`shadow.${s}`] = `--nb-shadow-${s}`;

  const easeRaw = use('nb-ease');
  const easeMatch = easeRaw && easeRaw.match(/cubic-bezier\(([^)]+)\)/);
  const ease = easeMatch ? easeMatch[1].split(',').map(Number) : DEFAULT_EASE;
  const motion = {
    ease: { $type: 'cubicBezier', $value: ease },
    duration: {
      $type: 'duration',
      fast: { $value: ms(120) },
      base: { $value: ms(200) },
      slow: { $value: ms(320) },
    },
  };
  cssVars['motion.ease'] = '--nb-ease';
  for (const d of ['fast', 'base', 'slow']) cssVars[`motion.duration.${d}`] = `--nb-duration-${d}`;

  const sizeTokens = {
    $type: 'dimension',
    'touch-target': { $value: px(44), $description: 'Minimum tap target. Use 44px on web and iOS, 48dp on Android.' },
    'icon-sm': { $value: px(16) },
    'icon-md': { $value: px(20) },
    'icon-lg': { $value: px(24) },
  };
  for (const s of ['touch-target', 'icon-sm', 'icon-md', 'icon-lg']) cssVars[`size.${s}`] = `--nb-size-${s}`;
  const breakpoint = { $type: 'dimension' };
  for (const [bk, v] of Object.entries(BREAKPOINTS)) {
    breakpoint[bk] = { $value: px(v) };
    cssVars[`breakpoint.${bk}`] = `--nb-breakpoint-${bk}`;
  }

  const { group: mobileGroup, cssVars: mobileVars } = buildMobileTokens(style, radiusScale);
  Object.assign(cssVars, mobileVars);

  /* signature: everything else the style defines, kept verbatim */
  const signature = {};
  const signatureCss = {};
  for (const [name, raw] of Object.entries(vars)) {
    if (used.has(name)) continue;
    const key = name.replace(/^nb-/, '');
    const c = parseColor(raw);
    if (c) {
      signature[key] = colorToken(c);
    } else if (/^-?\d+(\.\d+)?(px|rem)$/.test(raw)) {
      const m = raw.match(/^(-?\d+(?:\.\d+)?)(px|rem)$/);
      signature[key] = { $type: 'dimension', $value: { value: parseFloat(m[1]), unit: m[2] } };
    } else if (/^-?\d+(\.\d+)?$/.test(raw)) {
      signature[key] = { $type: 'number', $value: parseFloat(raw) };
    } else {
      signatureCss[`--${name}`] = raw;
      continue;
    }
    cssVars[`signature.${key}`] = `--${name}`;
  }
  for (const [k, v] of Object.entries(radiusExtras)) signatureCss[`--${k}`] = v;

  return {
    $description: `Nibbo design tokens · ${style.name?.en || style.id}. Use these instead of inventing colors, fonts, radii or spacing.`,
    $extensions: {
      [NS]: {
        schema: SCHEMA,
        styleId: style.id,
        name: style.name,
        tier: style.tier,
        mode,
        cssVars,
        signatureCss,
        contrast: contrastReport,
      },
    },
    color,
    font: { family, weight, size, 'size-mobile': sizeMobile },
    'line-height': lineHeight,
    typography: typo(sizes, 'font.size'),
    'typography-mobile': typo(mobileSizes, 'font.size-mobile'),
    space,
    radius,
    shadow,
    motion,
    size: sizeTokens,
    mobile: mobileGroup,
    breakpoint,
    ...(Object.keys(signature).length ? { signature: { $description: 'Style-specific tokens. Prefer them when the taste contract mentions them.', ...signature } } : {}),
  };
}

/* ---------- reading tokens back ---------- */
// Walks a DTCG document and returns [{ path, type, value }] with group $type inheritance resolved.
export function flattenTokens(doc) {
  const out = [];
  const walk = (node, pathParts, inheritedType) => {
    if (!node || typeof node !== 'object') return;
    const type = node.$type || inheritedType;
    if ('$value' in node) {
      out.push({ path: pathParts.join('.'), type, value: node.$value, description: node.$description });
      return;
    }
    for (const [k, v] of Object.entries(node)) {
      if (k.startsWith('$')) continue;
      walk(v, [...pathParts, k], type);
    }
  };
  walk(doc, [], undefined);
  return out;
}

export function resolveRef(doc, value) {
  let v = value;
  for (let i = 0; i < 8 && typeof v === 'string' && /^\{[^}]+\}$/.test(v); i++) {
    const node = v
      .slice(1, -1)
      .split('.')
      .reduce((n, k) => (n ? n[k] : undefined), doc);
    v = node?.$value;
  }
  return v;
}

const dimToCss = d => (d && typeof d === 'object' ? `${d.value}${d.unit}` : String(d));
const quoteFamily = f => (/^[a-z-]+$/i.test(f) && !/\s/.test(f) ? f : `"${f}"`);

// CSS custom properties for every canonical token whose CSS name is not already in `existingCss`.
// Font sizes switch to the mobile scale below the sm breakpoint.
export function toCssVars(doc, existingCss = '') {
  const meta = doc.$extensions?.[NS] || {};
  const existing = parseCssVars(existingCss);
  const lines = [];
  const mobile = [];
  for (const tok of flattenTokens(doc)) {
    if (tok.type === 'typography') continue;
    const name = meta.cssVars?.[tok.path];
    if (!name || existing[name.slice(2)] !== undefined) continue;
    const v = resolveRef(doc, tok.value);
    let css;
    if (tok.type === 'color') css = toCss(fromDtcgColor(v));
    else if (tok.type === 'dimension' || tok.type === 'duration') css = dimToCss(v);
    else if (tok.type === 'fontFamily') css = (Array.isArray(v) ? v : [v]).map(quoteFamily).join(', ');
    else if (tok.type === 'cubicBezier') css = `cubic-bezier(${v.join(', ')})`;
    else if (tok.type === 'shadow') {
      const s = Array.isArray(v) ? v : [v];
      css = s.map(x => `${x.inset ? 'inset ' : ''}${dimToCss(x.offsetX)} ${dimToCss(x.offsetY)} ${dimToCss(x.blur)} ${dimToCss(x.spread)} ${toCss(fromDtcgColor(x.color))}`).join(', ');
    } else css = String(v);
    lines.push(`  ${name}: ${css};`);
  }
  for (const tok of flattenTokens(doc['font']?.['size-mobile'] ? { s: doc.font['size-mobile'] } : {})) {
    const role = tok.path.split('.').pop();
    mobile.push(`    --nb-text-${role}: ${dimToCss(tok.value)};`);
  }
  // per-role leading / tracking helpers for the web
  for (const [role, node] of Object.entries(doc.typography || {})) {
    if (role.startsWith('$')) continue;
    const v = node.$value;
    if (!existing[`nb-leading-${role}`]) lines.push(`  --nb-leading-${role}: ${v.lineHeight};`);
    if (!existing[`nb-tracking-${role}`] && v.letterSpacing?.value) lines.push(`  --nb-tracking-${role}: ${dimToCss(v.letterSpacing)};`);
  }
  const bp = doc.breakpoint?.sm?.$value?.value || 640;
  return [
    '/* Nibbo · generated scales (spacing, type, radius, status colors, motion). Do not edit; regenerate. */',
    ':root {',
    ...lines,
    '}',
    `@media (max-width: ${bp - 0.02}px) {`,
    '  :root {',
    ...mobile,
    '  }',
    '}',
  ].join('\n');
}

// Allowed values for `nibbo-cli check`, read from a tokens document.
export function allowedFromTokens(doc) {
  const meta = doc.$extensions?.[NS] || {};
  const colors = [];
  const fonts = new Set();
  const radii = new Set([0]);
  for (const tok of flattenTokens(doc)) {
    const v = resolveRef(doc, tok.value);
    if (tok.type === 'color') {
      const c = fromDtcgColor(v);
      if (c) colors.push({ path: tok.path, color: c, css: meta.cssVars?.[tok.path] });
    } else if (tok.type === 'fontFamily') {
      (Array.isArray(v) ? v : [v]).forEach(f => fonts.add(String(f).toLowerCase()));
    } else if (tok.type === 'dimension' && tok.path.startsWith('radius.')) {
      radii.add(v.value);
    }
  }
  for (const [name, raw] of Object.entries(meta.signatureCss || {})) {
    if (/radius/i.test(name)) for (const m of String(raw).matchAll(/(-?\d+(?:\.\d+)?)px/g)) radii.add(parseFloat(m[1]));
    for (const m of String(raw).matchAll(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/gi)) {
      const c = parseColor(m[0]);
      if (c) colors.push({ path: 'signature', color: c, css: null });
    }
  }
  return { colors, fonts, radii: [...radii], styleId: meta.styleId, mode: meta.mode };
}

/* ---------- server helpers ---------- */
// A style whose palette follows a (possibly customized) tokens.css, e.g. an AI Studio session.
export function styleWithCss(style, css) {
  if (!css || css === style.tokensCss) return style;
  const v = parseCssVars(css);
  const pick = names => names.map(n => v[n]).find(x => x && parseColor(x));
  const map = {
    bg: ['nb-bg'],
    surface: ['nb-surface'],
    ink: ['nb-ink'],
    muted: ['nb-ink-muted', 'nb-muted'],
    accent: ['nb-accent'],
    accentInk: ['nb-accent-ink'],
    border: ['nb-border', 'nb-rule'],
  };
  const palette = { ...style.palette };
  for (const [k, names] of Object.entries(map)) {
    const x = pick(names);
    if (x) palette[k] = x;
  }
  return { ...style, palette, tokensCss: css };
}

// The two token files every bundle ships: tokens.json (DTCG) and tokens.css (original + generated scales).
export function tokenFiles(style, css) {
  const s = styleWithCss(style, css);
  const doc = buildTokens(s);
  return {
    'tokens.json': JSON.stringify(doc, null, 2),
    'tokens.css': `${String(s.tokensCss || '').trimEnd()}\n\n${toCssVars(doc, s.tokensCss)}\n`,
  };
}
