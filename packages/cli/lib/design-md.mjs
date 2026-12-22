/**
 * Nibbo Unified DESIGN.md v2 Compiler (Single Source of Truth)
 *
 * Powers EVERY DESIGN.md emitted across the Nibbo ecosystem:
 *   1. 6 Free Classic Brand Benchmarks (`scripts/build-brands-pages.mjs`)
 *   2. `npx nibbo-cli init --style <id>` (`packages/cli/lib/catalog.mjs`)
 *   3. `npx nibbo-cli anchor lock` (`packages/cli/lib/anchor.mjs`)
 *   4. `npx nibbo-cli export --to design-md` (`packages/cli/lib/export.mjs`)
 *   5. `npx nibbo-cli flow` (`packages/cli/lib/flow.mjs`)
 *
 * Architecture goals:
 *   - Machine-parseable YAML token + 22-component stateful frontmatter (matching & exceeding
 *     static DESIGN.md directories on token/component granularity).
 *   - Mathematically computed WCAG 2.1 contrast ratios on every color pair (preventing low-contrast
 *     white-on-pastel / white-on-coral button failures automatically).
 *   - First-class bilingual Latin + CJK open-source typography fallbacks.
 *   - Visual Anchor DNA, spot illustration / photography craft grammar, alternating band rhythm,
 *     living interactive mechanics, motion choreography, 4-breakpoint collapse matrix,
 *     multi-turn iteration protocol, and real Chrome `nibbo gate` verification contract.
 */

import { contrast, mix, oklch, fromOklch, parseColor, toHex } from './color.mjs';

const WHITE = parseColor('#FFFFFF');
const BLACK = parseColor('#000000');

function safeColor(raw, fallbackHex) {
  return parseColor(raw) || parseColor(fallbackHex);
}

function fmtRatio(fg, bg) {
  const r = contrast(fg, bg);
  const grade = r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : r >= 3 ? 'AA-Large' : 'FAIL';
  return `${r.toFixed(2)}:1 (${grade})`;
}

/** Adjust lightness in OKLCH until target WCAG contrast ratio is met against `bg`. */
function ensureContrast(fg, bg, minRatio = 4.5) {
  if (contrast(fg, bg) >= minRatio) return fg;
  const bgL = oklch(bg).L;
  const goDarker = bgL > 0.5;
  const base = oklch(fg);
  let best = fg;
  for (let i = 1; i <= 28; i++) {
    const step = i / 28;
    const L = goDarker
      ? Math.max(0.06, base.L * (1 - step * 0.92))
      : Math.min(0.97, base.L + (0.97 - base.L) * step);
    const cand = fromOklch({ L, C: base.C * (1 - step * 0.12), h: base.h });
    best = cand;
    if (contrast(cand, bg) >= minRatio) return cand;
  }
  return contrast(WHITE, bg) >= contrast(BLACK, bg) ? WHITE : BLACK;
}

function bestTextOn(bg, preferredFg, darkInk, lightInk, minRatio = 4.5) {
  if (preferredFg && contrast(preferredFg, bg) >= minRatio) return preferredFg;
  const cDark = contrast(darkInk, bg);
  const cLight = contrast(lightInk, bg);
  if (Math.max(cDark, cLight) >= minRatio) {
    return cLight >= cDark ? lightInk : darkInk;
  }
  return contrast(WHITE, bg) >= contrast(BLACK, bg) ? WHITE : BLACK;
}

function parseRadiusPx(val, fallback) {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const m = val.match(/(\d+(?:\.\d+)?)/);
    if (m) return Number(m[1]);
  }
  return fallback;
}

function deriveRadiusScale(radii = {}) {
  const cardPx = parseRadiusPx(radii.card ?? radii.md, 12);
  const btnPx = parseRadiusPx(radii.button ?? radii.btn, cardPx >= 16 ? 10 : Math.min(cardPx, 8));
  const sharp = cardPx <= 4;
  const largePx = radii.large == null ? null : parseRadiusPx(radii.large, cardPx);
  if (cardPx === 0 && btnPx === 0) {
    return { xs: '0px', sm: '0px', md: '0px', lg: '0px', xl: '0px', button: '0px', pill: radii.pill || '9999px', full: '9999px' };
  }
  return {
    xs: sharp ? '2px' : '4px',
    sm: sharp ? '4px' : '6px',
    md: `${btnPx >= 900 ? Math.min(cardPx, 10) : btnPx}px`,
    lg: `${cardPx}px`,
    xl: `${largePx ?? (sharp ? Math.max(cardPx, 6) : Math.min(cardPx + 8, 28))}px`,
    button: btnPx >= 900 ? '9999px' : `${btnPx}px`,
    pill: radii.pill || '9999px',
    full: '9999px',
  };
}

const FLUID_MIN = 390;
const FLUID_MAX = 1440;
const rem = (px) => `${+(px / 16).toFixed(4)}rem`;

/** `clamp()` that lands exactly on the measured 390px and 1440px sizes. */
export function fluidSize(mobilePx, desktopPx) {
  if (!(desktopPx > mobilePx)) return rem(desktopPx);
  const slope = (desktopPx - mobilePx) / (FLUID_MAX - FLUID_MIN);
  const base = mobilePx - slope * FLUID_MIN;
  return `clamp(${rem(mobilePx)}, ${rem(base)} + ${+(slope * 100).toFixed(3)}vw, ${rem(desktopPx)})`;
}

const TYPE_USAGE = {
  'display-xl': 'Hero H1 (1 per page)',
  'display-lg': 'Oversized statements between hero and section level',
  'display-md': 'Section H2 headers',
  'title-lg': 'Card and panel titles',
  'body-md': 'Reading text (max `65ch`)',
  'caption-uppercase': 'Dates, codes, units, form labels (no kicker above headings)',
};

/** Expand measured heading/body rows into the roles the component contracts reference. */
function resolveMeasuredScale(scale) {
  if (!scale?.['display-xl']) return null;
  const xl = scale['display-xl'];
  const md = scale['display-md'] || { ...xl, desktop: Math.round(xl.desktop * 0.7), mobile: Math.round(xl.mobile * 0.8) };
  const mean = (a, b) => Math.round(Math.sqrt(a * b) * 2) / 2;
  const lg = { ...md, desktop: mean(xl.desktop, md.desktop), mobile: Math.max(md.mobile, mean(xl.mobile, md.mobile)), lineHeight: +((xl.lineHeight + md.lineHeight) / 2).toFixed(2) };
  return { ...scale, 'display-lg': lg, 'display-md': md };
}

function ensureCjkStack(stack, isSerif = false) {
  const s = String(stack || '').trim();
  if (!s) {
    return isSerif
      ? '"Newsreader", "Noto Serif SC", "Source Han Serif SC", Georgia, serif'
      : '"Plus Jakarta Sans", "Noto Sans SC", "PingFang SC", -apple-system, BlinkMacSystemFont, sans-serif';
  }
  if (/Noto\s+(Serif|Sans)\s+SC|PingFang|Source Han|Hiragino/i.test(s)) return s;
  const parts = s.split(',').map(x => x.trim()).filter(Boolean);
  const genericIdx = parts.findIndex(p => /^(serif|sans-serif|monospace|system-ui)$/i.test(p));
  const cjk = isSerif ? '"Noto Serif SC", "Songti SC"' : '"Noto Sans SC", "PingFang SC"';
  if (genericIdx >= 0) {
    parts.splice(genericIdx, 0, cjk);
    return parts.join(', ');
  }
  return `${s}, ${cjk}`;
}

function yamlStr(v) {
  const s = String(v ?? '').replace(/\s+/g, ' ').trim();
  return JSON.stringify(s);
}

/**
 * Compile a complete, high-resolution, WCAG-verified DESIGN.md v2 document.
 *
 * @param {object} spec Normalized design system input from any Nibbo generator.
 * @returns {string} Full DESIGN.md v2 markdown string (with YAML frontmatter).
 */
function buildPageImages(spec) {
  const images = Array.isArray(spec.pageImages) ? spec.pageImages : [];
  const rule =
    'Give each page one image people remember, and give it the most space. Describe it in `taste.md`: subject, material, light, crop. Every other image stays quieter.';
  if (!images.length || !spec.liveSpecimenUrl) return ['### The One Image', '', rule, ''];
  const origin = new URL(spec.liveSpecimenUrl).origin;
  const [lead, ...rest] = images.map((img) => ({ ...img, file: img.path.split('/').pop(), url: `${origin}${img.path}` }));
  return [
    '### The One Image',
    '',
    rule,
    '',
    `The live page leans on \`${lead.file}\`${lead.alt ? ` (${lead.alt})` : ''}. Leave it out and the first screen loses its subject.`,
    '',
    '```bash',
    'mkdir -p assets/img && cd assets/img',
    ...[lead, ...rest].map((img) => `curl -fsSLO ${img.url}`),
    '```',
    '',
    ...(rest.some((img) => img.alt) ? [...rest.filter((img) => img.alt).map((img) => `- \`${img.file}\`: ${img.alt}`), ''] : []),
    'Download them, do not hotlink. They are stand-ins: they show sample subjects, and other Nibbo users have the same files. Before launch, replace the lead image with one of the owner\'s own product that keeps the same crop, light and position. If a download fails, say so instead of shipping an empty hero.',
    '',
  ];
}

export function compileDesignMd(spec = {}) {
  const title = spec.title || spec.name || spec.id || 'Untitled System';
  const slug = spec.id || spec.slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const mode = spec.mode === 'dark' ? 'dark' : 'light';
  const isDark = mode === 'dark';

  // 1. Core colors & mathematically verified extended palette (22+ tokens)
  const p = spec.palette || {};
  const canvasC = safeColor(p.canvas || p.bg, isDark ? '#0B0C0F' : '#FFFFFF');
  const surfaceC = safeColor(p.surface, isDark ? toHex(mix(canvasC, WHITE, 0.06)) : toHex(mix(canvasC, BLACK, 0.04)));
  const inkC = safeColor(p.ink, isDark ? '#F5F6F8' : '#141413');
  const mutedRaw = safeColor(p.muted || p.ink2, isDark ? toHex(mix(inkC, canvasC, 0.42)) : toHex(mix(inkC, canvasC, 0.45)));
  const mutedC = ensureContrast(mutedRaw, canvasC, 4.5);
  const borderC = safeColor(p.border, isDark ? toHex(mix(canvasC, WHITE, 0.14)) : toHex(mix(canvasC, BLACK, 0.12)));
  const accentC = safeColor(p.accent || p.primary, '#0071E3');

  const darkInkAnchor = isDark ? canvasC : inkC;
  const lightInkAnchor = isDark ? inkC : WHITE;

  const preferredOnAccent = p.onAccent ? parseColor(p.onAccent) : null;
  const onAccentC = bestTextOn(accentC, preferredOnAccent, darkInkAnchor, lightInkAnchor, 4.5);
  const linkAccessibleC = ensureContrast(
    p.linkAccessible ? safeColor(p.linkAccessible, toHex(accentC)) : accentC,
    canvasC,
    4.5
  );

  // Extended surfaces & states derived in OKLab
  const surfaceSoftC = p.surfaceSoft
    ? safeColor(p.surfaceSoft, toHex(surfaceC))
    : mix(canvasC, surfaceC, 0.55);
  const surfaceElevatedC = p.surfaceElevated
    ? safeColor(p.surfaceElevated, toHex(canvasC))
    : isDark
      ? mix(surfaceC, WHITE, 0.06)
      : WHITE;
  const surfaceStrongC = isDark
    ? mix(surfaceC, WHITE, 0.1)
    : mix(surfaceC, inkC, 0.06);

  // Contrast chapter band (e.g. dark code/showcase chapter on light sites; deep ink/slate flip on dark sites)
  const contrastBgC = p.contrastBg
    ? safeColor(p.contrastBg, isDark ? '#16181F' : '#141413')
    : isDark
      ? mix(canvasC, WHITE, 0.09)
      : mix(inkC, BLACK, 0.18);
  const contrastElevatedC = p.contrastElevated
    ? safeColor(p.contrastElevated, toHex(mix(contrastBgC, WHITE, 0.08)))
    : mix(contrastBgC, WHITE, 0.08);
  const onContrastC = p.onContrast
    ? safeColor(p.onContrast, '#FAF9F5')
    : ensureContrast(isDark ? WHITE : canvasC, contrastBgC, 7.0);
  const onContrastMutedC = ensureContrast(
    p.onContrastMuted ? safeColor(p.onContrastMuted, toHex(onContrastC)) : mix(onContrastC, contrastBgC, 0.35),
    contrastBgC,
    4.5
  );

  const primaryHoverC = p.accentHover
    ? safeColor(p.accentHover, toHex(accentC))
    : isDark
      ? mix(accentC, WHITE, 0.12)
      : mix(accentC, BLACK, 0.12);
  const primaryActiveC = isDark
    ? mix(accentC, WHITE, 0.2)
    : mix(accentC, BLACK, 0.22);
  const primaryDisabledC = mix(canvasC, borderC, 0.8);
  const hairlineStrongC = mix(borderC, inkC, 0.22);
  const bodyC = mix(inkC, mutedC, 0.18);

  const statusSuccessC = ensureContrast(safeColor(p.success, isDark ? '#34D399' : '#15803D'), canvasC, 4.5);
  const statusWarningC = ensureContrast(safeColor(p.warning, isDark ? '#FBBF24' : '#B45309'), canvasC, 4.5);
  const statusDangerC = ensureContrast(safeColor(p.danger, isDark ? '#F87171' : '#B91C1C'), canvasC, 4.5);

  // Optional brand/anchor pigments
  const pigments = {};
  if (spec.pigments && typeof spec.pigments === 'object') {
    for (const [k, v] of Object.entries(spec.pigments)) {
      const parsed = parseColor(v);
      if (parsed) {
        const clean = String(k).replace(/[^a-zA-Z0-9-]/g, '-').toLowerCase();
        if (clean) pigments[clean] = toHex(parsed);
      }
    }
  }

  const colors = {
    canvas: toHex(canvasC),
    'surface-soft': toHex(surfaceSoftC),
    'surface-card': toHex(surfaceC),
    'surface-elevated': toHex(surfaceElevatedC),
    'surface-strong': toHex(surfaceStrongC),
    'surface-contrast': toHex(contrastBgC),
    'surface-contrast-elevated': toHex(contrastElevatedC),
    ink: toHex(inkC),
    body: toHex(bodyC),
    muted: toHex(mutedC),
    hairline: toHex(borderC),
    'hairline-strong': toHex(hairlineStrongC),
    primary: toHex(accentC),
    'primary-hover': toHex(primaryHoverC),
    'primary-active': toHex(primaryActiveC),
    'primary-disabled': toHex(primaryDisabledC),
    'on-primary': toHex(onAccentC),
    'link-accessible': toHex(linkAccessibleC),
    'on-contrast': toHex(onContrastC),
    'on-contrast-muted': toHex(onContrastMutedC),
    success: toHex(statusSuccessC),
    warning: toHex(statusWarningC),
    danger: toHex(statusDangerC),
    ...Object.fromEntries(Object.entries(pigments).map(([k, v]) => [`pigment-${k}`, v])),
  };

  // 2. Bilingual Typography Stack & 14-Role Scale
  const typo = spec.typography || {};
  const displayIsSerif = /serif|garamond|newsreader|playfair|fraunces|copernicus|tiempos|georgia|songti/i.test(
    String(typo.display || '')
  );
  const displayFont = ensureCjkStack(typo.display, displayIsSerif);
  const bodyFont = ensureCjkStack(typo.body, false);
  const monoFont = String(typo.mono || '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace').trim();
  const displayWeight = Number(typo.displayWeight) || (displayIsSerif ? 400 : 600);
  const headingWeight = Number(typo.headingWeight) || (displayIsSerif ? 500 : 600);
  const bodySizePx = Number(typo.bodySizePx) || 16;
  const bodyLeading = Number(typo.bodyLeading) || 1.6;

  const typographyScale = {
    'display-xl': { fontFamily: displayFont, fontSize: '64px', fontWeight: displayWeight, lineHeight: 1.05, letterSpacing: '-0.025em' },
    'display-lg': { fontFamily: displayFont, fontSize: '48px', fontWeight: displayWeight, lineHeight: 1.1, letterSpacing: '-0.02em' },
    'display-md': { fontFamily: displayFont, fontSize: '36px', fontWeight: headingWeight, lineHeight: 1.15, letterSpacing: '-0.018em' },
    'display-sm': { fontFamily: displayFont, fontSize: '28px', fontWeight: headingWeight, lineHeight: 1.2, letterSpacing: '-0.012em' },
    'title-lg': { fontFamily: bodyFont, fontSize: '22px', fontWeight: 600, lineHeight: 1.3, letterSpacing: '-0.01em' },
    'title-md': { fontFamily: bodyFont, fontSize: '18px', fontWeight: 600, lineHeight: 1.38, letterSpacing: '-0.005em' },
    'title-sm': { fontFamily: bodyFont, fontSize: '16px', fontWeight: 600, lineHeight: 1.4, letterSpacing: '0em' },
    'body-lg': { fontFamily: bodyFont, fontSize: '18px', fontWeight: 400, lineHeight: bodyLeading, letterSpacing: '0em' },
    'body-md': { fontFamily: bodyFont, fontSize: `${bodySizePx}px`, fontWeight: 400, lineHeight: bodyLeading, letterSpacing: '0em' },
    'body-sm': { fontFamily: bodyFont, fontSize: '14px', fontWeight: 400, lineHeight: 1.55, letterSpacing: '0em' },
    caption: { fontFamily: bodyFont, fontSize: '13px', fontWeight: 500, lineHeight: 1.4, letterSpacing: '0em' },
    'caption-uppercase': { fontFamily: monoFont, fontSize: '12px', fontWeight: 500, lineHeight: 1.35, letterSpacing: '0.08em' },
    code: { fontFamily: monoFont, fontSize: '13.5px', fontWeight: 400, lineHeight: 1.6, letterSpacing: '0em' },
    button: { fontFamily: bodyFont, fontSize: '14px', fontWeight: 500, lineHeight: 1.1, letterSpacing: '0em' },
    'nav-link': { fontFamily: bodyFont, fontSize: '14px', fontWeight: 500, lineHeight: 1.4, letterSpacing: '0em' },
  };

  const measured = resolveMeasuredScale(spec.typeScale);
  if (measured) {
    for (const [role, t] of Object.entries(measured)) {
      typographyScale[role] = {
        fontFamily: role === 'caption-uppercase' ? monoFont : role === 'body-md' || t.family === 'body' ? bodyFont : displayFont,
        fontSize: `${t.desktop}px`,
        fontWeight: t.weight,
        lineHeight: t.lineHeight,
        letterSpacing: `${t.tracking || 0}em`,
        ...(t.transform ? { textTransform: t.transform } : {}),
      };
    }
    if (measured['title-lg']) typographyScale['display-sm'] = { ...typographyScale['title-lg'] };
  }
  const btnSpec = spec.button || {};
  if (spec.button) Object.assign(typographyScale.button, { fontSize: `${btnSpec.size}px`, fontWeight: btnSpec.weight });

  // 3. Radii & Spacing
  const radii = deriveRadiusScale(spec.radii || {});
  const spacing = {
    xxs: '4px',
    xs: '8px',
    sm: '12px',
    md: '16px',
    lg: '24px',
    xl: '32px',
    xxl: '48px',
    section: `${spec.layout?.section || 96}px`,
    ...(spec.layout?.sectionMobile ? { 'section-mobile': `${spec.layout.sectionMobile}px` } : {}),
  };
  const containerWidth = spec.layout?.container ? `${spec.layout.container}px` : '1200–1280px';
  const outline = `${spec.borderWidth || '1px'} solid {colors.hairline}`;
  const btnPadding = spec.button ? `0 ${btnSpec.padX}px` : '12px 22px';
  const btnHeight = `${Math.max(44, btnSpec.height || 44)}px`;

  // 4. 22 Stateful Component Contracts (all referencing {colors.*}, {typography.*}, {rounded.*})
  const navHeight = spec.navHeight || '64px';
  const components = {
    'top-nav': {
      backgroundColor: '{colors.canvas}',
      textColor: '{colors.ink}',
      borderBottom: outline,
      typography: '{typography.nav-link}',
      height: navHeight,
    },
    'hero-band': {
      backgroundColor: '{colors.canvas}',
      textColor: '{colors.ink}',
      typography: '{typography.display-xl}',
      padding: '88px 0 72px',
    },
    'hero-visual-stage': {
      backgroundColor: '{colors.surface-card}',
      textColor: '{colors.ink}',
      border: outline,
      rounded: '{rounded.xl}',
    },
    'button-primary': {
      backgroundColor: '{colors.primary}',
      textColor: '{colors.on-primary}',
      typography: '{typography.button}',
      rounded: '{rounded.button}',
      padding: btnPadding,
      minHeight: btnHeight,
    },
    'button-primary-hover': {
      backgroundColor: '{colors.primary-hover}',
      textColor: '{colors.on-primary}',
      rounded: '{rounded.button}',
    },
    'button-primary-active': {
      backgroundColor: '{colors.primary-active}',
      textColor: '{colors.on-primary}',
      rounded: '{rounded.button}',
    },
    'button-primary-disabled': {
      backgroundColor: '{colors.primary-disabled}',
      textColor: '{colors.muted}',
      rounded: '{rounded.button}',
    },
    'button-secondary': {
      backgroundColor: '{colors.surface-elevated}',
      textColor: '{colors.ink}',
      border: '1px solid {colors.hairline-strong}',
      typography: '{typography.button}',
      rounded: '{rounded.button}',
      padding: '12px 20px',
      minHeight: '44px',
    },
    'button-secondary-on-contrast': {
      backgroundColor: '{colors.surface-contrast-elevated}',
      textColor: '{colors.on-contrast}',
      border: '1px solid rgba(255,255,255,0.16)',
      typography: '{typography.button}',
      rounded: '{rounded.button}',
      padding: '12px 20px',
      minHeight: '44px',
    },
    'button-icon-circular': {
      backgroundColor: '{colors.surface-elevated}',
      textColor: '{colors.ink}',
      border: outline,
      rounded: '{rounded.full}',
      size: '44px',
    },
    'text-link': {
      backgroundColor: 'transparent',
      textColor: '{colors.link-accessible}',
      typography: '{typography.body-md}',
    },
    'feature-card': {
      backgroundColor: '{colors.surface-card}',
      textColor: '{colors.ink}',
      border: outline,
      typography: '{typography.title-md}',
      rounded: '{rounded.lg}',
      padding: '28px',
    },
    'editorial-article-card': {
      backgroundColor: '{colors.surface-soft}',
      textColor: '{colors.ink}',
      border: outline,
      typography: '{typography.display-sm}',
      rounded: '{rounded.lg}',
      padding: '32px',
    },
    'contrast-workbench-card': {
      backgroundColor: '{colors.surface-contrast}',
      textColor: '{colors.on-contrast}',
      typography: '{typography.title-md}',
      rounded: '{rounded.xl}',
      padding: '32px',
    },
    'code-or-spec-window': {
      backgroundColor: '{colors.surface-contrast}',
      textColor: '{colors.on-contrast}',
      innerSurface: '{colors.surface-contrast-elevated}',
      typography: '{typography.code}',
      rounded: '{rounded.lg}',
      padding: '24px',
    },
    'pricing-tier-card': {
      backgroundColor: '{colors.surface-elevated}',
      textColor: '{colors.ink}',
      border: outline,
      typography: '{typography.title-lg}',
      rounded: '{rounded.lg}',
      padding: '32px',
    },
    'pricing-tier-card-featured': {
      backgroundColor: '{colors.surface-contrast}',
      textColor: '{colors.on-contrast}',
      typography: '{typography.title-lg}',
      rounded: '{rounded.lg}',
      padding: '32px',
    },
    'callout-band-accent': {
      backgroundColor: '{colors.primary}',
      textColor: '{colors.on-primary}',
      typography: '{typography.display-sm}',
      rounded: '{rounded.xl}',
      padding: '56px 48px',
    },
    'text-input': {
      backgroundColor: '{colors.surface-elevated}',
      textColor: '{colors.ink}',
      border: '1px solid {colors.hairline-strong}',
      typography: '{typography.body-md}',
      rounded: '{rounded.md}',
      padding: '10px 14px',
      minHeight: '44px',
    },
    'text-input-focused': {
      backgroundColor: '{colors.surface-elevated}',
      textColor: '{colors.ink}',
      border: '1px solid {colors.primary}',
      focusRing: '0 0 0 3px color-mix(in srgb, {colors.primary} 22%, transparent)',
      rounded: '{rounded.md}',
    },
    'category-tab': {
      backgroundColor: 'transparent',
      textColor: '{colors.muted}',
      typography: '{typography.nav-link}',
      rounded: '{rounded.md}',
      padding: '8px 14px',
      minHeight: '40px',
    },
    'category-tab-active': {
      backgroundColor: '{colors.surface-card}',
      textColor: '{colors.ink}',
      typography: '{typography.nav-link}',
      rounded: '{rounded.md}',
    },
    'badge-pill': {
      backgroundColor: '{colors.surface-card}',
      textColor: '{colors.ink}',
      typography: '{typography.caption}',
      rounded: '{rounded.pill}',
      padding: '4px 12px',
    },
    'badge-accent': {
      backgroundColor: '{colors.primary}',
      textColor: '{colors.on-primary}',
      typography: '{typography.caption-uppercase}',
      rounded: '{rounded.pill}',
      padding: '4px 12px',
    },
    footer: {
      backgroundColor: '{colors.surface-contrast}',
      textColor: '{colors.on-contrast-muted}',
      headingColor: '{colors.on-contrast}',
      padding: '64px 0 48px',
    },
  };

  // Merge optional system-specific extra components into frontmatter
  if (spec.extraComponents && typeof spec.extraComponents === 'object') {
    Object.assign(components, spec.extraComponents);
  }

  // 5. Render YAML Frontmatter
  const yamlLines = [
    '---',
    'version: nibbo-design-md/v2',
    `id: ${yamlStr(slug)}`,
    `name: ${yamlStr(title)}`,
    `mode: ${mode}`,
    `description: ${yamlStr(spec.thesis || spec.summary || `WCAG-verified ${mode}-mode bilingual design system for ${title}.`)}`,
    '',
    'colors:',
    ...Object.entries(colors).map(([k, v]) => `  ${k}: ${yamlStr(v)}`),
    '',
    'typography:',
    ...Object.entries(typographyScale).flatMap(([role, t]) => [
      `  ${role}:`,
      `    fontFamily: ${yamlStr(t.fontFamily)}`,
      `    fontSize: ${t.fontSize}`,
      `    fontWeight: ${t.fontWeight}`,
      `    lineHeight: ${t.lineHeight}`,
      `    letterSpacing: ${yamlStr(t.letterSpacing)}`,
      ...(t.textTransform ? [`    textTransform: ${t.textTransform}`] : []),
    ]),
    '',
    'rounded:',
    ...Object.entries(radii).map(([k, v]) => `  ${k}: ${v}`),
    '',
    'spacing:',
    ...Object.entries(spacing).map(([k, v]) => `  ${k}: ${v}`),
    '',
    'components:',
    ...Object.entries(components).flatMap(([name, def]) => [
      `  ${name}:`,
      ...Object.entries(def).map(([k, v]) => `    ${k}: ${yamlStr(v)}`),
    ]),
    '---',
  ];

  // 6. Rich narrative & engineering sections
  const sourceBanner = spec.sourceBanner || [
    `> Generated by **Nibbo UI DESIGN.md v2 Compiler** (\`https://nibbo.jinglan.org\`).`,
    `> Portable across Claude Code, Cursor, Codex, Antigravity, Windsurf, Trae & any DESIGN.md-aware AI coding agent.`,
  ];

  const anchors = Array.isArray(spec.anchors) ? spec.anchors : [];
  const bandRhythm = Array.isArray(spec.bandRhythm) && spec.bandRhythm.length
    ? spec.bandRhythm
    : [
        `Band 1 (Hero): \`{colors.canvas}\` (${colors.canvas}) — primary headline, concise value thesis, paired primary/secondary CTAs, and signature visual stage.`,
        `Band 2 (Interactive Proof / Product Stage): \`{colors.surface-contrast}\` (${colors['surface-contrast']}) — tonal flip showcasing real product chrome, interactive calculator/workbench, or live code/spec panel.`,
        `Band 3 (Editorial / Capability Grid): \`{colors.surface-soft}\` (${colors['surface-soft']}) — asymmetric 2-up or editorial cards with bespoke spot illustrations or studio photography (never 3 identical icon boxes).`,
        `Band 4 (Comparison / Pricing Tiers): \`{colors.canvas}\` (${colors.canvas}) — clean pricing or spec table where the featured tier flips to \`{colors.surface-contrast}\` (${colors['surface-contrast']}).`,
        `Band 5 (Pre-Footer Callout): \`{colors.primary}\` (${colors.primary}) with verified \`{colors.on-primary}\` (${colors['on-primary']}) ink — focused closing CTA.`,
        `Band 6 (Footer): \`{colors.surface-contrast}\` (${colors['surface-contrast']}) — 4-column link architecture with \`{colors.on-contrast-muted}\` secondary labels.`,
      ];

  const motion = spec.motion || {};
  const motionEasing = motion.easing || 'cubic-bezier(0.22, 1, 0.36, 1)';
  const motionDuration = motion.durationMs || 240;
  const motionCharacter = motion.character || 'Crisp, physically grounded deceleration with zero rubbery overshoot.';
  const motionRecipes = Array.isArray(spec.motionRecipes) ? spec.motionRecipes : [];

  const shadows = Array.isArray(spec.shadows) ? spec.shadows : [];
  const screens = Array.isArray(spec.screens) ? spec.screens : [];
  const signatureComponents = Array.isArray(spec.signatureComponents) ? spec.signatureComponents : [];
  const dos = Array.isArray(spec.dos) && spec.dos.length
    ? spec.dos
    : [
        `Anchor every primary page surface on \`{colors.canvas}\` (${colors.canvas}) and separate modules through tonal stepping and \`${spec.borderWidth || '1px'} solid {colors.hairline}\` lines.`,
        `Use \`{colors.on-primary}\` (${colors['on-primary']}) on \`{colors.primary}\` (${colors.primary}) — mathematically verified at ${fmtRatio(onAccentC, accentC)}.`,
        `Alternate band surfaces (\`canvas\` -> \`surface-contrast\` -> \`surface-soft\` -> \`canvas\`) so two identical surfaces never stack consecutively.`,
        `Keep body prose constrained to \`62–68ch\` with \`font-variant-numeric: tabular-nums\` on every price, counter, and metric.`,
      ];
  const donts = Array.isArray(spec.donts) && spec.donts.length
    ? spec.donts
    : [
        `Never hardcode off-palette hex colors or substitute generic purple-indigo neon glows.`,
        `Never pair small white text on medium-light pastel/coral fills without verifying WCAG AA (>= 4.5:1).`,
        `Never drop generic 3-column equal icon-box SaaS templates or emoji bullets into headings.`,
        `Never ship \`100vw\` horizontal overflow, sub-44px mobile touch targets, or unguarded animations without \`prefers-reduced-motion\`.`,
      ];

  const bans = Array.isArray(spec.bans) && spec.bans.length
    ? spec.bans
    : ['generic purple-indigo neon gradients', 'emoji bullets in headings', 'unrequested status pills above H1', 'identical 3-column icon-card SaaS rows'];

  const mediumGrammar = spec.visualMedium || [
    `- **Primary Visual Language**: Maintain cohesive art direction derived directly from the visual anchor — never mix generic corporate stock photos with flat UI chrome.`,
    `- **SVG & Illustration Craft**: Any inline graphic or spot illustration must use intentional proportions, disciplined stroke weight, and strictly reference \`{colors.*}\` / \`{colors.pigment-*}\` tokens.`,
    `- **Photography Hygiene**: Real imagery must lock explicit aspect ratios, set \`display: block; object-fit: cover;\`, and use \`fetchpriority="high"\` (never \`loading="lazy"\`) on the above-the-fold hero.`,
  ];

  const livingMechanics = Array.isArray(spec.livingMechanics) && spec.livingMechanics.length
    ? spec.livingMechanics
    : [
        `Interactive real-state controls (tabs, calculators, live preview switchers, or command palettes) that respond immediately to pointer & keyboard input without page reload.`,
        `Accessible keyboard navigation (\`:focus-visible\` ring using \`{colors.primary}\`, semantic \`<button>\` / \`<dialog>\`, bilingual ZH/EN switcher when applicable).`,
      ];

  const sections = [
    ...yamlLines,
    '',
    `# DESIGN.md — ${title}`,
    '',
    ...sourceBanner,
    spec.liveSpecimenUrl ? `> Live Interactive Specimen: ${spec.liveSpecimenUrl}` : null,
    '',
    '## 1. Visual Thesis, Brand World & Visual Anchor DNA',
    '',
    spec.thesis || spec.summary || `A disciplined, WCAG-verified ${mode}-mode bilingual design system for **${title}**.`,
    '',
    `- **System ID**: \`${slug}\``,
    `- **Primary Mode**: \`${mode}\`${spec.modeNote ? ` — ${spec.modeNote}` : ''}`,
    spec.audience ? `- **Target Audience**: ${spec.audience}` : null,
    spec.temperature ? `- **Visual Temperature**: ${spec.temperature}` : null,
    spec.density ? `- **Density & Reading Measure**: ${spec.density}` : `- **Density & Reading Measure**: Editorial \`62–68ch\` prose measure; structured 12-column desktop grid capped at \`${containerWidth}\`.`,
    spec.signatureCue ? `- **Signature Visual Cue**: ${spec.signatureCue}` : null,
    `- **Banned Clichés (DO NOT USE)**: ${bans.join(' · ')}`,
    ...(anchors.length
      ? [
          '',
          '### Brand Visual Anchors (The North Star)',
          ...anchors.flatMap((a, idx) => [
            `${idx + 1}. **\`${a.path}\`** — Role: **\`${a.role || 'evoke'}\`**${a.roleLabel ? ` (${a.roleLabel})` : ''}`,
            a.whatItEvokes ? `   - **What it evokes**: ${a.whatItEvokes}` : null,
            a.visualNotes ? `   - **Observed visual craft**: ${a.visualNotes}` : null,
            a.role === 'evoke'
              ? '   - **Usage note**: Do NOT paste this image literally into the page unless intentionally wanted; translate its surfaces, stroke grammar, spacing, and typography into living UI.'
              : null,
          ]),
        ]
      : []),
    '',
    '## 2. WCAG 2.1 Calibrated Color Palette & `:root` Contract',
    '',
    'Every foreground/background pair below is mathematically computed via WCAG 2.1 relative luminance (never guessed):',
    '',
    '| Role | YAML Token | CSS Variable | Hex | Verified Contrast & Usage |',
    '| :--- | :--- | :--- | :--- | :--- |',
    `| Canvas | \`colors.canvas\` | \`--nb-bg\` | \`${colors.canvas}\` | Primary page canvas (${mode} base) |`,
    `| Soft Surface | \`colors.surface-soft\` | \`--nb-surface-soft\` | \`${colors['surface-soft']}\` | Editorial cards & warm/tinted panels |`,
    `| Card Surface | \`colors.surface-card\` | \`--nb-surface\` | \`${colors['surface-card']}\` | Sidebars, feature cards, pills (Ink: ${fmtRatio(inkC, surfaceC)}) |`,
    `| Elevated Surface | \`colors.surface-elevated\` | \`--nb-surface-elevated\` | \`${colors['surface-elevated']}\` | Floating composers, inputs, pricing cards |`,
    `| Contrast Band | \`colors.surface-contrast\` | \`--nb-band-bg\` | \`${colors['surface-contrast']}\` | Alternating dark/contrast showcase & footer chapter |`,
    `| Contrast Elevated | \`colors.surface-contrast-elevated\` | \`--nb-band-surface\` | \`${colors['surface-contrast-elevated']}\` | Nested code wells & elevated cards on contrast band |`,
    `| Primary Ink | \`colors.ink\` | \`--nb-ink\` | \`${colors.ink}\` | On Canvas: **${fmtRatio(inkC, canvasC)}** |`,
    `| Body Ink | \`colors.body\` | \`--nb-ink-body\` | \`${colors.body}\` | Long-form prose (On Canvas: ${fmtRatio(bodyC, canvasC)}) |`,
    `| Muted Ink | \`colors.muted\` | \`--nb-ink-muted\` | \`${colors.muted}\` | Metadata & captions (On Canvas: **${fmtRatio(mutedC, canvasC)}**) |`,
    `| Hairline Border | \`colors.hairline\` | \`--nb-border\` | \`${colors.hairline}\` | ${spec.borderWidth || '1px'} structural dividers & card outlines |`,
    `| Brand Accent | \`colors.primary\` | \`--nb-accent\` | \`${colors.primary}\` | Primary CTA fills & focal highlights |`,
    `| On Accent Ink | \`colors.on-primary\` | \`--nb-accent-ink\` | \`${colors['on-primary']}\` | On Accent: **${fmtRatio(onAccentC, accentC)}** (strict WCAG AA) |`,
    `| Accessible Link | \`colors.link-accessible\` | \`--nb-link\` | \`${colors['link-accessible']}\` | Inline text links on canvas (**${fmtRatio(linkAccessibleC, canvasC)}**) |`,
    `| On Contrast Ink | \`colors.on-contrast\` | \`--nb-band-ink\` | \`${colors['on-contrast']}\` | On Contrast Band: **${fmtRatio(onContrastC, contrastBgC)}** |`,
    `| On Contrast Muted | \`colors.on-contrast-muted\` | \`--nb-band-muted\` | \`${colors['on-contrast-muted']}\` | Secondary copy on contrast band (**${fmtRatio(onContrastMutedC, contrastBgC)}**) |`,
    ...Object.entries(pigments).map(
      ([k, hex]) => `| Spot Pigment (${k}) | \`colors.pigment-${k}\` | \`--nb-pigment-${k}\` | \`${hex}\` | Anchor spot illustration / decorative fill only (not small body text) |`
    ),
    '',
    spec.inkCta
      ? `**Accent usage**: filled primary buttons use ink (\`${colors.ink}\`) with canvas text. \`{colors.primary}\` only marks state, active icons and highlights.\n`
      : null,
    '```css',
    ':root {',
    `  --nb-bg: ${colors.canvas};`,
    `  --nb-surface-soft: ${colors['surface-soft']};`,
    `  --nb-surface: ${colors['surface-card']};`,
    `  --nb-surface-elevated: ${colors['surface-elevated']};`,
    `  --nb-band-bg: ${colors['surface-contrast']};`,
    `  --nb-band-surface: ${colors['surface-contrast-elevated']};`,
    `  --nb-ink: ${colors.ink};`,
    `  --nb-ink-body: ${colors.body};`,
    `  --nb-ink-muted: ${colors.muted};`,
    `  --nb-border: ${colors.hairline};`,
    `  --nb-border-strong: ${colors['hairline-strong']};`,
    `  --nb-accent: ${colors.primary};`,
    `  --nb-accent-hover: ${colors['primary-hover']};`,
    `  --nb-accent-active: ${colors['primary-active']};`,
    `  --nb-accent-ink: ${colors['on-primary']};`,
    `  --nb-link: ${colors['link-accessible']};`,
    `  --nb-band-ink: ${colors['on-contrast']};`,
    `  --nb-band-muted: ${colors['on-contrast-muted']};`,
    `  --nb-success: ${colors.success};`,
    `  --nb-warning: ${colors.warning};`,
    `  --nb-danger: ${colors.danger};`,
    ...Object.entries(pigments).map(([k, hex]) => `  --nb-pigment-${k}: ${hex};`),
    `  --nb-radius-xs: ${radii.xs};`,
    `  --nb-radius-sm: ${radii.sm};`,
    `  --nb-radius-md: ${radii.md};`,
    `  --nb-radius-lg: ${radii.lg};`,
    `  --nb-radius-xl: ${radii.xl};`,
    `  --nb-radius-btn: ${radii.button};`,
    `  --nb-radius-pill: ${radii.pill};`,
    `  --nb-font-display: ${displayFont};`,
    `  --nb-font-body: ${bodyFont};`,
    `  --nb-font-mono: ${monoFont};`,
    `  --nb-ease: ${motionEasing};`,
    `  --nb-duration: ${motionDuration}ms;`,
    ...(measured
      ? Object.keys(TYPE_USAGE)
          .filter((role) => measured[role])
          .map((role) => `  --nb-text-${role.replace('caption-uppercase', 'caption')}: ${fluidSize(measured[role].mobile, measured[role].desktop)};`)
      : []),
    ...(spec.layout?.container ? [`  --nb-container: ${containerWidth};`] : []),
    ...(spec.layout?.section ? [`  --nb-section: ${fluidSize(spec.layout.sectionMobile || Math.min(spec.layout.section, 64), spec.layout.section)};`] : []),
    ...(spec.borderWidth ? [`  --nb-border-width: ${spec.borderWidth};`] : []),
    ...shadows.map((v, i) => `  --nb-shadow-${i + 1}: ${v};`),
    '}',
    '```',
    '',
    '## 3. Bilingual Typography & Optical Hierarchy',
    '',
    `- **Display Stack (Latin + CJK)**: \`${displayFont}\``,
    `- **Body & UI Stack (Latin + CJK)**: \`${bodyFont}\``,
    `- **Monospace / Code / Data**: \`${monoFont}\` (always enable \`font-variant-numeric: tabular-nums;\` on numbers, metrics, prices, and timestamps)`,
    typo.scaleNote
      ? `- **Scale Discipline**: ${typo.scaleNote}`
      : measured
        ? `- **Scale Discipline**: \`display-xl\` runs at weight ${measured['display-xl'].weight}, line-height ${measured['display-xl'].lineHeight} and ${measured['display-xl'].tracking || 0}em tracking. Keep those numbers for Latin headlines; for Chinese headlines use line-height ≥ 1.08 and 0em tracking so strokes never touch.`
        : `- **Scale Discipline**: Keep hero H1 to crisp display scale with tight optical tracking; never force heavy 800 faux-bold on editorial serifs or CJK strokes.`,
    '',
    ...(measured ? ['Sizes below were read from the live exhibit in Chrome at 1440px and 390px:', ''] : []),
    '| Role | Fluid CSS `clamp()` | Weight | Line-Height | Tracking | Usage |',
    '| :--- | :--- | :---: | :---: | :---: | :--- |',
    ...(measured
      ? Object.keys(TYPE_USAGE)
          .filter((role) => measured[role])
          .map((role) => {
            const t = measured[role];
            const size = t.desktop > t.mobile ? `\`${fluidSize(t.mobile, t.desktop)}\` (${t.mobile} → ${t.desktop}px)` : `\`${rem(t.desktop)}\` (${t.desktop}px)`;
            const extra = [t.transform, t.style].filter(Boolean).join(', ');
            return `| \`${role}\` | ${size} | ${t.weight} | ${t.lineHeight} | ${t.tracking || 0}em | ${TYPE_USAGE[role]}${extra ? ` — ${extra}` : ''} |`;
          })
      : [
    `| \`display-xl\` | \`clamp(2.25rem, 4.8vw, 4rem)\` | ${displayWeight} | 1.05 | -0.025em | Hero H1 (1 per page) |`,
    `| \`display-lg\` | \`clamp(1.85rem, 3.4vw, 3rem)\` | ${displayWeight} | 1.10 | -0.02em | Major section statements |`,
    `| \`display-md\` | \`clamp(1.5rem, 2.4vw, 2.25rem)\` | ${headingWeight} | 1.15 | -0.018em | Section H2 headers |`,
    `| \`display-sm\` | \`clamp(1.25rem, 1.8vw, 1.75rem)\` | ${headingWeight} | 1.22 | -0.012em | Editorial article card titles & pricing figures |`,
    `| \`title-md\` | \`1.125rem (18px)\` | 600 | 1.38 | -0.005em | Card titles, workbench headers |`,
    `| \`body-md\` | \`${bodySizePx}px\` | 400 | ${bodyLeading} | 0 | Primary reading prose (max \`65ch\`) |`,
    `| \`body-sm\` | \`14px\` | 400 | 1.55 | 0 | Form help, errors, legal notes (not a line under every title) |`,
    `| \`caption-uppercase\` | \`12px\` | 500 | 1.35 | 0.08em | Dates, codes, units (no kicker above headings) |`,
        ]),
    '',
    screens.length ? '## 4. Screen Architecture & Surface Elevation' : '## 4. Alternating Page-Band Rhythm & Surface Elevation',
    '',
    spec.elevationNote ||
      (spec.typeScale && !shadows.length ? `No shadows anywhere. Depth comes from tonal surfaces and \`${spec.borderWidth || '1px'}\` outlines only.` : null) ||
      (shadows.length ? `Depth uses \`${spec.borderWidth || '1px'}\` outlines plus ${shadows.length === 1 ? 'one shadow' : 'two shadows'}, nothing else: ${shadows.map((v) => `\`${v}\``).join(' and ')}.` : null) || `Depth is carried by **tonal surface stepping and 1px hairlines first, shadows rare**. Never stack two consecutive full-width bands with the exact same surface color.`,
    '',
    ...(screens.length
      ? screens.map((s, i) => `${i + 1}. **${s.tab}** tab${s.title ? ` — screen title “${s.title}” at ${s.titleSize}px` : ''}.`)
      : bandRhythm.map((line, i) => `${i + 1}. ${line}`)),
    '',
    '## 5. Visual Medium, Illustration Craft & Living Mechanics',
    '',
    ...(Array.isArray(mediumGrammar) ? mediumGrammar : [mediumGrammar]),
    '',
    ...buildPageImages(spec),
    '### Living Interactive Mechanics',
    ...livingMechanics.map(m => `- ${m}`),
    '',
    '## 6. Component Anatomy & Reference CSS (22+ Stateful Components)',
    '',
    'All component tokens are defined in the YAML frontmatter above (`components.*`). Key structural rules:',
    '',
    ...(signatureComponents.length && spec.typeScale ? ['### Signature Components', '', ...signatureComponents.map(c => `- ${c}`), '', '### Shared Page Components', ''] : []),
    ...(signatureComponents.length && !spec.typeScale
      ? signatureComponents.map((c, i) => `${i + 1}. ${c}`)
      : [
          `1. **Sticky Top Navigation (\`top-nav\`)**: \`${navHeight}\` tall on \`{colors.canvas}\` with \`${spec.borderWidth || '1px'} solid {colors.hairline}\`, brand mark left, concise links center, primary CTA + optional ZH/EN toggle right.`,
          `2. **Primary & Secondary Buttons (\`button-primary\`, \`button-secondary\`, \`button-secondary-on-contrast\`)**: Minimum \`44px\` height, \`{rounded.button}\` radius, verified \`{colors.on-primary}\` contrast, crisp pressed darkening (\`{colors.primary-active}\`), and zero uninverted light buttons on contrast bands.`,
          `3. **Editorial & Feature Cards (\`editorial-article-card\`, \`feature-card\`)**: Tonal surface fill (\`{colors.surface-soft}\` / \`{colors.surface-card}\`), \`${spec.borderWidth || '1px'} solid {colors.hairline}\`, generous \`28–32px\` padding, bespoke visual or live widget inside.`,
          `4. **Contrast Showcase / Code Window (\`contrast-workbench-card\`, \`code-or-spec-window\`)**: Flips to \`{colors.surface-contrast}\` with nested \`{colors.surface-contrast-elevated}\` panels and tabular-nums monospace output.`,
          `5. **Pricing Tier Pair (\`pricing-tier-card\` + \`pricing-tier-card-featured\`)**: Standard tiers sit on \`{colors.surface-elevated}\` with hairline border; the featured tier flips cleanly to \`{colors.surface-contrast}\` as its unmistakable visual anchor.`,
          `6. **Inputs & Category Tabs (\`text-input\`, \`text-input-focused\`, \`category-tab-active\`)**: Minimum \`16px\` font size on mobile (prevents iOS auto-zoom), \`44px\` height, \`{colors.primary}\` focus ring.`,
          `7. **Full-Bleed Accent Callout & Contrast Footer (\`callout-band-accent\`, \`footer\`)**: Pre-footer voltage band followed by a structured 4-column contrast footer.`,
        ]),
    '',
    '```css',
    `.nb-btn-primary {`,
    `  display: inline-flex; align-items: center; justify-content: center; gap: 8px;`,
    `  min-height: ${btnHeight}; padding: ${spec.button ? btnPadding : '11px 22px'}; border: 0; border-radius: var(--nb-radius-btn);`,
    spec.inkCta
      ? `  background: var(--nb-ink); color: var(--nb-bg);`
      : `  background: var(--nb-accent); color: var(--nb-accent-ink);`,
    `  font: ${btnSpec.weight || 500} ${btnSpec.size || 14}px/1.1 var(--nb-font-body); cursor: pointer;`,
    `  transition: background var(--nb-duration) var(--nb-ease), transform 140ms var(--nb-ease);`,
    `}`,
    ...(spec.inkCta
      ? [`.nb-btn-primary:hover { background: color-mix(in oklab, var(--nb-ink) 88%, var(--nb-bg)); }`, `.nb-btn-primary:active { transform: translateY(1px); }`]
      : [`.nb-btn-primary:hover { background: var(--nb-accent-hover); }`, `.nb-btn-primary:active { background: var(--nb-accent-active); transform: translateY(1px); }`]),
    `.nb-btn-primary:focus-visible { outline: 2px solid var(--nb-accent); outline-offset: 2px; }`,
    `.nb-card {`,
    `  background: var(--nb-surface); color: var(--nb-ink);`,
    `  border: ${spec.borderWidth || '1px'} solid var(--nb-border); border-radius: var(--nb-radius-lg); padding: 28px;`,
    `}`,
    `.nb-contrast-panel {`,
    `  background: var(--nb-band-bg); color: var(--nb-band-ink);`,
    `  border-radius: var(--nb-radius-xl); padding: 32px;`,
    `}`,
    ...(spec.extraCss ? ['', spec.extraCss.trim()] : []),
    '```',
    '',
    '## 7. Motion Choreography & Micro-interactions',
    '',
    `- **Movement Character**: ${motionCharacter}`,
    `- **Signature Curve & Duration**: \`${motionDuration}ms ${motionEasing}\``,
    `- **Interaction Timings**: Button/tab state \`150ms ease\`, panel/drawer switch \`${motionDuration}ms ${motionEasing}\`, subtle scroll entrance \`420ms ${motionEasing}\` (translateY \`12px -> 0\`, opacity \`0 -> 1\`).`,
    ...motionRecipes.map(m => `- **Motion Recipe**: ${m}`),
    '- **Reduced Motion Mandate**: Wrap all non-essential transitions and entrance animations in `@media (prefers-reduced-motion: reduce)` so motion degrades cleanly to instant state swaps.',
    '',
    '## 8. Responsive 4-Breakpoint Behavior & Touch Targets',
    '',
    '| Breakpoint | Viewport | Layout & Collapsing Contract |',
    '| :--- | :--- | :--- |',
    '| Mobile | `< 768px` (verified at `390×844`) | Single-column stack; compact nav (drawer or clean 2-action bar); hero H1 scales smoothly via `clamp()`; multi-column grids collapse to 1-up; code/tables scroll horizontally inside their container (`0px` page overflow). |',
    '| Tablet | `768px – 1024px` (verified at `768×1024`) | Horizontal nav tightens gap; 3–4 column grids step down to 2-up; split workbenches stack vertically when pane width `< 340px`. |',
    '| Desktop | `1024px – 1440px` (verified at `1440×900`) | Full asymmetric hero + 2/3-column editorial grids + 3-column pricing tiers + 4-column footer. |',
    `| Wide | \`> 1440px\` | Content container caps cleanly at \`${containerWidth}\` with balanced outer breathing room; full-bleed contrast bands span \`100%\` (never \`100vw\`). |`,
    '',
    '- **Touch Targets & Form Hygiene**: Every tappable button, tab, and close icon is `>= 44×44px` on mobile; every `<input>` / `<textarea>` uses `>= 16px` font size; root sets `overflow-x: clip`.',
    '',
    '## 9. Agent Do / Don\'t Guardrails & Multi-Turn Iteration Protocol',
    '',
    '### Do',
    ...dos.map(d => `- ${d}`),
    '',
    '### Don\'t',
    ...donts.map(d => `- ${d}`),
    '',
    '### Let the Layout Explain',
    'Avoid unnecessary secondary labels and descriptions. Let the layout do the explaining.',
    '1. A heading stands alone: no small label above it, no sentence below it that says the same thing again.',
    '2. When something is unclear, change the order, size, grouping, picture or control first. Add words only if it is still unclear.',
    '3. No slogans, mood lines or notes about the design itself. Every sentence gives the reader a fact or an instruction they need.',
    '4. Keep what people need: form labels, alt text, prices, units, errors, legal notes and placeholders for missing facts.',
    '5. Before finishing, cover each small line of text in turn. If the page is still clear without it, delete it.',
    '',
    '### Demo Content Is Not Yours',
    'This file hands over a look, not facts. The live demo is filled with sample content.',
    '1. Never carry over ratings, review counts, testimonials, customer names, awards, prices, dates, stock or claims such as "photographed on site". Changing the number is still inventing it.',
    '2. If the owner has not supplied a fact, leave a visible `[your price]`-style placeholder, or drop the block. After building, list every placeholder and ask for the real value.',
    '3. Section names, options and data shapes follow the product. A stargazing lodge needs hourly aurora odds, not the weekly weather card the demo happened to have.',
    '4. Everything that looks clickable works: a date field picks dates and updates the total, a tab switches content. If it cannot work yet, render it as plain text.',
    '',
    '### Multi-Turn Iteration Rules (Page 2 -> Page 20 Zero Drift)',
    '1. Reference `--nb-*` CSS variables (or YAML `{colors.*}` tokens) verbatim — never eyeball or invent new hex codes when adding Pricing, Sign-in, Docs, or Dashboard pages.',
    '2. Preserve the exact `top-nav` height, brand lockup, button radii (`--nb-radius-btn`), and contrast-band polarity from Page 1.',
    '3. Keep the surface trinity fixed (`canvas` + `surface-card`/`surface-soft` + `surface-contrast`). Never introduce a 4th unrelated background color.',
    '4. When emphasizing a headline or price, scale up typography and whitespace before reaching for extra borders, drop shadows, or extra accent colors.',
    ...(spec.extraGuardrails ? spec.extraGuardrails.map(g => `- ${g}`) : []),
    '',
    '## 10. Verification Loop (`nibbo-cli`) & Licensing',
    '',
    'Run the real headless Chrome gate before considering any page finished, then lock the approved baseline so future AI turns cannot drift:',
    '',
    '```bash',
    'npx -y nibbo-cli@latest gate index.html --shoot',
    'npx -y nibbo-cli@latest lock --entry index.html',
    '# When adding page 2+ (e.g. pricing.html):',
    'npx -y nibbo-cli@latest drift-check pricing.html',
    '```',
    ...(spec.legalNotice ? ['', '### Legal Notice & Commercial Alternative', ...spec.legalNotice] : []),
    '',
  ].filter(v => v !== null);

  return sections.join('\n');
}
