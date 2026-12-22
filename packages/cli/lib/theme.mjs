// Nibbo themes: any number of color themes generated from one base token document.
// Give an accent (and optionally a background or a mode); neutrals, states and status colors are derived,
// and every pairing that carries text is pushed to a readable contrast.
import { parseColor, oklch, fromOklch, mix, contrast, fromDtcgColor, toHex } from './color.mjs';
import { NS, PALETTE, buildColorGroup, modeOf, ensureContrast, ensureContrastOn, bestOn, flattenTokens, resolveRef } from './tokens.mjs';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// A few color names people type in Chinese. Approximate on purpose: give a hex for exact colors.
export const COLOR_NAMES = {
  白: '#FFFFFF', 白色: '#FFFFFF', 纯白: '#FFFFFF', 黑: '#0B0B0C', 黑色: '#0B0B0C', 纯黑: '#000000',
  樱花粉: '#FFB7C5', 薄荷绿: '#3EB489', 森林绿: '#228B22', 克莱因蓝: '#002FA7', 蒂芙尼蓝: '#81D8D0',
  普鲁士蓝: '#003153', 勃艮第红: '#800020', 马尔斯绿: '#01847F', 中国红: '#C8102E', 柠檬黄: '#FFF44F',
};

export function parseColorInput(v) {
  if (v === undefined || v === null || v === '') return null;
  const t = String(v).trim();
  return parseColor(COLOR_NAMES[t] || t);
}

export const THEME_NAME = /^[a-z][a-z0-9-]{0,31}$/;
// Names that would collide with generated code (base palette, Dart / Swift / Kotlin keywords).
const RESERVED = new Set('base all default new class enum static const final var val let fun func import return true false null nil this self super is in as if else for while switch case do try catch throw object data struct extension protocol interface package operator inline internal public private type'.split(' '));
export const validThemeName = name => THEME_NAME.test(name || '') && !RESERVED.has(name) && !RESERVED.has(name.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase()));

export function basePalette(doc) {
  const pal = {};
  for (const [key, name] of PALETTE) pal[key] = fromDtcgColor(resolveRef(doc, doc.color?.[name]?.$value));
  return pal;
}

// spec: { name, label?, accent?, bg?, ink?, mode? ('light' | 'dark') }
export function buildTheme(baseDoc, spec) {
  if (!validThemeName(spec.name)) {
    throw new Error(`主题名「${spec.name || ''}」不能用：请用小写英文或拼音（如 sakura、taro），不能是 base、default 这类保留词；中文名放在 --label / Theme name must be lowercase latin (e.g. sakura) and not a reserved word like base or default`);
  }
  const base = basePalette(baseDoc);
  const accent = spec.accent ? parseColorInput(spec.accent) : base.accent;
  if (!accent) throw new Error(`看不懂这个颜色：${spec.accent}（请用 #RRGGBB）/ Unknown color: ${spec.accent}`);
  let bg = spec.bg ? parseColorInput(spec.bg) : null;
  if (spec.bg && !bg) throw new Error(`看不懂这个背景色：${spec.bg} / Unknown color: ${spec.bg}`);
  const baseMode = modeOf(base.bg);
  const mode = spec.mode || (bg ? modeOf(bg) : baseMode);
  const notes = [];

  let pal;
  if (!bg && mode === baseMode) {
    // Same page: keep the style's own neutrals and swap the brand color.
    pal = { ...base, accent };
  } else {
    // New background or mode: rebuild neutrals for it, tinted slightly toward the accent hue.
    const hue = oklch(accent).h;
    if (!bg) bg = mode === 'dark' ? fromOklch({ L: 0.17, C: 0.012, h: hue }) : fromOklch({ L: 0.985, C: 0.006, h: hue });
    const light = modeOf(bg) === 'light';
    const b = oklch(bg);
    const tintHue = b.C > 0.015 ? b.h : hue;
    const ink = fromOklch({ L: light ? 0.2 : 0.95, C: Math.min(0.015, b.C + 0.01), h: tintHue });
    const surface = light
      ? fromOklch({ L: clamp(b.L - 0.022, 0, 1), C: b.C > 0.015 ? b.C : 0.007, h: tintHue })
      : fromOklch({ L: clamp(Math.max(b.L + 0.06, 0.19), 0, 1), C: b.C > 0.02 ? b.C : 0.012, h: tintHue });
    pal = {
      bg,
      surface,
      ink,
      muted: fromOklch({ L: light ? 0.48 : 0.74, C: 0.018, h: tintHue }),
      accent,
      border: light
        ? mix(bg, ink, 0.13)
        : fromOklch({ L: clamp(Math.max(b.L + 0.16, 0.28), 0, 1), C: Math.min(0.02, b.C + 0.01), h: tintHue }),
    };
  }
  if (spec.ink) {
    const ink = parseColorInput(spec.ink);
    if (!ink) throw new Error(`看不懂这个文字色：${spec.ink}`);
    pal.ink = ink;
  }

  pal.bg = { ...parseColor(toHex(pal.bg)), alpha: 1 };
  const m = modeOf(pal.bg);
  const textSurfaces = pal.surface && modeOf(pal.surface) === m ? [pal.bg, pal.surface] : [pal.bg];
  const fixedInk = ensureContrast(pal.ink, pal.bg, 7, m);
  if (toHex(fixedInk) !== toHex(pal.ink)) notes.push({ zh: `正文色调整为 ${toHex(fixedInk)}，保证在背景上清晰（≥ 7:1）`, en: `ink adjusted to ${toHex(fixedInk)} for ≥ 7:1 on the background` });
  pal.ink = fixedInk;
  pal.muted = ensureContrastOn(pal.muted, textSurfaces, 4.5, m);
  pal.accentInk = bestOn(accent, [parseColor('#FFFFFF'), parseColor('#111111'), pal.ink]);
  if (contrast(pal.accentInk, accent) < 4.5) notes.push({ zh: `主色 ${toHex(accent)} 上的文字对比度只有 ${contrast(pal.accentInk, accent).toFixed(1)}，按钮文字请加粗或用大字号`, en: 'text on this accent is below 4.5:1; use bold or large text on accent fills' });
  if (contrast(accent, pal.bg) < 3) notes.push({ zh: `主色在背景上偏淡（${contrast(accent, pal.bg).toFixed(1)}:1）：做按钮底色、色块没问题；做文字和链接时用自动生成的 accent-text`, en: 'accent is light on this background: fine for fills; use accent-text for text and links' });

  const borderVar = baseDoc.$extensions?.[NS]?.cssVars?.['color.border'] || '--nb-border';
  const group = buildColorGroup(pal, { borderVar });
  return {
    $description: `Nibbo theme "${spec.name}"${spec.label ? ` (${spec.label})` : ''} for ${baseDoc.$extensions?.[NS]?.styleId || 'this project'}. Overrides the color group only.`,
    $extensions: {
      [NS]: {
        schema: 1,
        theme: spec.name,
        label: spec.label || '',
        base: baseDoc.$extensions?.[NS]?.styleId || '',
        mode: group.mode,
        input: { accent: spec.accent || '', bg: spec.bg || '', ink: spec.ink || '', mode: spec.mode || '' },
        cssVars: group.cssVars,
        contrast: group.contrast,
        notes,
      },
    },
    color: group.color,
  };
}

// `[data-theme="name"] { … }` for the web; the same variables as tokens.css so switching is one attribute.
export function themeCss(themeDoc, { selector } = {}) {
  const meta = themeDoc.$extensions[NS];
  const sel = selector || `[data-theme="${meta.theme}"]`;
  const lines = [`${sel} {`, `  color-scheme: ${meta.mode};`];
  for (const tok of flattenTokens({ color: themeDoc.color })) {
    const name = meta.cssVars[tok.path];
    if (!name) continue;
    const c = fromDtcgColor(tok.value);
    const css = c.alpha < 1 ? `rgba(${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)}, ${Math.round(c.alpha * 1000) / 1000})` : toHex(c);
    lines.push(`  ${name}: ${css};`);
  }
  lines.push('}');
  return lines.join('\n');
}
