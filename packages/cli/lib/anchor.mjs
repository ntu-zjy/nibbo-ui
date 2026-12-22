// Nibbo Engine v4 — Anchor-Vision Engine (`packages/cli/lib/anchor.mjs`)
// Zero external dependencies (Node >= 18 ESM).
// Clean division of labor:
//   - Multimodal LLM owns ALL visual perception, taste, divergence, spatial composition,
//     component metaphor invention, and vision-to-vision critique.
//   - This module owns ONLY what deterministic code does best:
//     1) Schema validation of `.nibbo/anchor-dna.json` (supporting 1-3 visual anchors with
//        roles `evoke` | `translate` | `feature` — an anchor NEVER has to appear inside the page!)
//     2) OKLCH WCAG AA/AAA mathematical palette calibration (`color.mjs` + `tokens.mjs`)
//     3) Multi-page token compilation (`.nibbo/tokens.json`, `.nibbo/tokens.css`, `.nibbo/lock.json`, `DESIGN.md`)
//     4) Real headless Chrome side-by-side contact sheet (`.nibbo/anchor-compare.jpg`) so the
//        multimodal LLM visually inspects its built page directly alongside the original 1-3 anchors.

import http from 'node:http';
import fs from 'node:fs';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { parseColor, contrast, toHex, mix } from './color.mjs';
import { compileDesignMd } from './design-md.mjs';
import { preferOwnerDoc } from './owner-docs.mjs';
import { buildTokens, ensureContrast, bestOn, modeOf, toCssVars } from './tokens.mjs';
import { findChromeBinary, MinimalWebSocket } from './gate.mjs';

export const ANCHOR_DNA_REL = path.join('.nibbo', 'anchor-dna.json');
export const ANCHOR_COMPARE_REL = path.join('.nibbo', 'anchor-compare.jpg');
export const WISH_FILE_REL = path.join('.nibbo', 'wish.json');

export const WORLD_CLASS_CONTRACT = Object.freeze({
  tier: 'awwwards-world-class',
  principle: 'Wish-to-World-Class: never micro-patch a mediocre layout; build an experience a visitor cannot copy by screenshotting the anchor.',
  screenshotProofPillars: [
    'livingPhysicsMechanic: at least 1 genuinely interactive centerpiece driven by real physics, drag, torque, scroll, or tactile feedback (never static text swaps on a flat JPEG)',
    'separatedLayers: multi-layer visual depth (foreground/midground/stage separated so elements actually move, cast shadows, or shift in depth)',
    'lowerBandMetamorphosis: Sections 2-4 sustain and evolve the same physical world without collapsing into generic equal white cards',
    'multiStateProof: expose a [data-nibbo-demo-trigger] control so `nibbo anchor compare` proves visible visual transformation between Resting State and Live Interactive State',
  ],
});

/**
 * Three equal-status ways a Brand Visual Anchor can drive a product's design world:
 * - evoke:     Anchor NEVER has to appear in HTML; it defines the world, mood, craft & mental association.
 * - translate: Tactile materials, markings, framing, or graphic motifs from the anchor are translated into UI atoms.
 * - feature:   Anchor itself (or same-world artwork) directly takes the stage inside the page.
 */
export const ANCHOR_ROLES = Object.freeze(['evoke', 'translate', 'feature']);

const ROLE_LABELS = {
  evoke: { zh: '意象联想 · 不入页面', en: 'EVOKE · Mood & Association' },
  translate: { zh: '元素转译 · 融入组件', en: 'TRANSLATE · Craft & Motif' },
  feature: { zh: '主角登场 · 画面核心', en: 'FEATURE · On-Stage Subject' },
};

const MIME_MAP = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
};

async function fileExists(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function slugifyBrand(name) {
  const s = String(name || 'custom-anchor')
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return s || 'custom-anchor';
}

/* ==========================================================================
   1. Starter Template & Validation
   ========================================================================== */

export function createStarterAnchorDna({
  brandName = 'Untitled Brand',
  brief = 'One-sentence concrete promise for the visitor',
  audience = 'Who this product serves and what they care about',
  anchors = [],
} = {}) {
  const normalizedAnchors =
    Array.isArray(anchors) && anchors.length > 0
      ? anchors.slice(0, 3).map((a, idx) =>
          typeof a === 'string'
            ? {
                path: a,
                role: idx === 0 ? 'evoke' : 'translate',
                source: 'local',
                whatItEvokes: 'Describe the exact world, feeling, or association this image triggers',
                visualNotes: 'Describe light direction, surface finish, contrast, and craft details you SEE in this image',
              }
            : a
        )
      : [
          {
            path: 'assets/anchors/anchor-1.jpg',
            role: 'evoke',
            source: 'met-museum | nibbo-media | user-upload | generated',
            whatItEvokes:
              'A stranger opening the site should immediately feel this exact craft, restraint, or playfulness—even if this image never appears in the HTML',
            visualNotes:
              'Look at the image directly: note its lighting temperature, matte vs glossy surfaces, rhythm of whitespace, and tactile details',
          },
        ];

  return {
    schema: 'nibbo.anchor-dna/v1',
    brand: {
      name: brandName,
      brief,
      audience,
      banCliches: [
        'Generic purple-blue neon AI gradient',
        'Default left-text right-rectangle 50/50 template',
        'Decorative pill badge floating above H1',
      ],
    },
    anchors: normalizedAnchors,
    palette: {
      bg: '#F7F4EC',
      surface: '#EFE9DC',
      ink: '#1A1C19',
      muted: '#535A52',
      accent: '#B83A26',
      onAccent: '#FFFFFF',
      border: '#D5CCBC',
      contrastBandBg: '#16241D',
      contrastBandInk: '#F7F4EC',
    },
    typography: {
      display: ['"Cormorant Garamond"', '"Noto Serif SC"', 'Georgia', 'serif'],
      body: ['"Plus Jakarta Sans"', '"Noto Sans SC"', 'system-ui', 'sans-serif'],
      mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
    },
    spatialStage: {
      heroConcept:
        'Describe the bespoke first-screen choreography grown from these anchors (zero rigid layout enum)',
      sectionContinuity:
        'Describe how Sections 2-4 sustain the same tactile world without collapsing back into generic white cards',
    },
    derivedAtoms: {
      surfacePhysics:
        'Physical material feel (e.g. matte cotton stock + crisp hairline ink rules + tactile enamel accents)',
      radius: { sm: 4, md: 10, lg: 18, pill: 999 },
      livingPhysicsMechanic:
        'Describe the 1 unforgettable live interactive mechanic (drag, spring-damper physics, live stamp/sound, scroll morph) that a static screenshot can NEVER replicate',
      separatedLayers:
        'Describe the separated visual depth planes (backdrop stage + movable transparent/foreground elements + live shadow/lighting response)',
      signatureProps: [
        {
          name: 'Signature Interactive Element',
          inspiredBy: 'Specific detail observed in Anchor 1 or 2',
          interaction: 'How it physically responds to drag, click, or scroll in a way unique to this brand world',
        },
      ],
      motionFeel: {
        character:
          'Physical movement personality born from the anchor materials (e.g. spring-damper equilibrium, damped brass click, floating sway)',
        durationMs: 280,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  };
}

/**
 * xQc-inspired zero-jargon Wishful entry point (`nibbo wish "<raw human wish>"`).
 * Captures an uncompromising World-Class wish and pre-arms `.nibbo/wish.json` + `.nibbo/anchor-dna.json`
 * with the 4 deep-craft pillars.
 */
export async function createWishBrief(
  cwd = process.cwd(),
  {
    wish = '',
    brandName = '',
    anchors = [],
    lang = 'zh',
  } = {}
) {
  const cleanWish = String(wish || '').trim();
  if (!cleanWish) {
    throw new Error(
      lang === 'zh'
        ? '请写一句你的原始愿望，例如：npx nibbo-cli wish "做个给工程师用的专注平衡工具，做成世界级，不要紫蓝套壳"'
        : 'Provide a plain-language wish, e.g. npx nibbo-cli wish "Build a world-class focus tool with museum hardware craft"'
    );
  }

  const inferredBrand =
    String(brandName || '').trim() ||
    cleanWish.replace(/[^\w\u4e00-\u9fff ]+/g, ' ').trim().split(/\s+/).slice(0, 3).join(' ').slice(0, 28) ||
    'World-Class Studio';

  const wishPayload = {
    schema: 'nibbo.wish/v1',
    createdAt: new Date().toISOString(),
    rawWish: cleanWish,
    brand: inferredBrand,
    anchors: anchors.slice(0, 3),
    contract: WORLD_CLASS_CONTRACT,
    adversarialBar: [
      'Would a stranger stop scrolling on Dribbble/Awwwards and ask "how did an AI build this?"',
      'If someone screenshots the anchor image (or hero) and drops it into vanilla AI, will their clone completely miss the live physics, separated layers, and lower-band craft?',
      'If the answer to either question is NO -> tear down and rebuild from first principles; never micro-patch.',
    ],
  };

  const nibboDir = path.join(cwd, '.nibbo');
  await mkdir(nibboDir, { recursive: true });
  const wishPath = path.join(nibboDir, 'wish.json');
  await writeFile(wishPath, JSON.stringify(wishPayload, null, 2) + '\n', 'utf8');

  const dnaPath = path.join(cwd, ANCHOR_DNA_REL);
  let dnaCreated = false;
  if (!(await fileExists(dnaPath))) {
    const starter = createStarterAnchorDna({
      brandName: inferredBrand,
      brief: cleanWish,
      anchors,
    });
    starter.worldClass = {
      rawWish: cleanWish,
      tier: WORLD_CLASS_CONTRACT.tier,
      screenshotProof: true,
    };
    await writeFile(dnaPath, JSON.stringify(starter, null, 2) + '\n', 'utf8');
    dnaCreated = true;
  }

  return {
    ok: true,
    wishPath: WISH_FILE_REL,
    dnaPath: ANCHOR_DNA_REL,
    dnaCreated,
    wish: wishPayload,
  };
}

export async function initAnchorDna(cwd = process.cwd(), opts = {}) {
  const dnaPath = path.join(cwd, ANCHOR_DNA_REL);
  await mkdir(path.dirname(dnaPath), { recursive: true });
  const dna = createStarterAnchorDna(opts);
  await writeFile(dnaPath, JSON.stringify(dna, null, 2) + '\n', 'utf8');
  return { path: dnaPath, dna };
}

export function validateAnchorDna(dna) {
  const errors = [];
  const warnings = [];
  if (!dna || typeof dna !== 'object') {
    return { ok: false, errors: ['anchor-dna.json must be a JSON object'], warnings };
  }

  if (!dna.brand?.name || !String(dna.brand.name).trim()) {
    errors.push('brand.name is required');
  }
  const bans = dna.brand?.banCliches || dna.brand?.banClichés;
  if (!Array.isArray(bans) || bans.length < 2) {
    errors.push('brand.banCliches must list at least 2 industry cliches to avoid');
  }

  if (!Array.isArray(dna.anchors) || dna.anchors.length < 1 || dna.anchors.length > 3) {
    errors.push('anchors must contain 1 to 3 visual anchor images');
  } else {
    dna.anchors.forEach((a, i) => {
      if (!a || typeof a !== 'object') {
        errors.push(`anchors[${i}] must be an object`);
        return;
      }
      if (!a.path || !String(a.path).trim()) errors.push(`anchors[${i}].path is required`);
      if (!ANCHOR_ROLES.includes(String(a.role || '').toLowerCase())) {
        errors.push(`anchors[${i}].role must be one of: ${ANCHOR_ROLES.join(', ')}`);
      }
      if (!a.whatItEvokes || String(a.whatItEvokes).trim().length < 6) {
        errors.push(`anchors[${i}].whatItEvokes must explain what mood/association this anchor creates`);
      }
      if (!a.visualNotes || String(a.visualNotes).trim().length < 6) {
        warnings.push(`anchors[${i}].visualNotes is short; describe lighting, surface, and craft you see`);
      }
    });
  }

  const pal = dna.palette || {};
  for (const key of ['bg', 'ink', 'accent']) {
    if (!pal[key] || !parseColor(pal[key])) {
      errors.push(`palette.${key} must be a valid CSS color`);
    }
  }
  for (const optKey of ['surface', 'muted', 'onAccent', 'border', 'contrastBandBg', 'contrastBandInk']) {
    if (pal[optKey] && !parseColor(pal[optKey])) {
      errors.push(`palette.${optKey} is not a valid CSS color`);
    }
  }

  const props = dna.derivedAtoms?.signatureProps;
  if (!Array.isArray(props) || props.length < 1) {
    errors.push('derivedAtoms.signatureProps must define at least 1 bespoke UI prop/component born from the anchors');
  }

  if (!dna.spatialStage?.heroConcept || String(dna.spatialStage.heroConcept).trim().length < 8) {
    warnings.push('spatialStage.heroConcept should explain how the first screen grows from the anchors');
  }

  return { ok: errors.length === 0, errors, warnings };
}

/* ==========================================================================
   2. OKLCH Mathematical Palette Calibration & Compilation
   ========================================================================== */

function roundRatio(r) {
  return Math.round(r * 100) / 100;
}

export function calibrateAnchorPalette(rawPal) {
  const bg = parseColor(rawPal.bg) || parseColor('#F7F4EC');
  const mode = rawPal.mode === 'dark' || rawPal.mode === 'light' ? rawPal.mode : modeOf(bg);
  const rawInk = parseColor(rawPal.ink) || parseColor(mode === 'dark' ? '#F7F4EC' : '#181A18');
  const rawSurface =
    parseColor(rawPal.surface) ||
    mix(bg, rawInk, mode === 'dark' ? 0.08 : 0.05);
  const rawMuted = parseColor(rawPal.muted) || mix(bg, rawInk, 0.62);
  const rawAccent = parseColor(rawPal.accent) || rawInk;
  const rawBorder = parseColor(rawPal.border) || mix(bg, rawInk, 0.16);

  const notes = [];

  // Ensure primary ink reads >= 7.0 (AAA target) or at least 4.5 (AA) on bg & surface
  let ink = rawInk;
  if (contrast(ink, bg) < 4.5) {
    ink = ensureContrast(ink, bg, 7.0, mode);
    notes.push(`Adjusted ink ${toHex(rawInk)} -> ${toHex(ink)} for WCAG AA/AAA readability on bg ${toHex(bg)}`);
  }

  let muted = rawMuted;
  if (contrast(muted, bg) < 4.5) {
    muted = ensureContrast(muted, bg, 4.7, mode);
    notes.push(`Adjusted muted ${toHex(rawMuted)} -> ${toHex(muted)} to reach >= 4.5:1 on bg`);
  }

  // Keep user's accent hue/chroma intact as much as possible; calibrate onAccent & accentText
  const accent = rawAccent;
  let onAccent = parseColor(rawPal.onAccent) || bestOn(accent, [parseColor('#FFFFFF'), parseColor('#111111')]);
  if (contrast(onAccent, accent) < 4.5) {
    const candidate = bestOn(accent, [parseColor('#FFFFFF'), parseColor('#111111')]);
    if (contrast(candidate, accent) >= 4.5) {
      notes.push(`Switched onAccent ${toHex(onAccent)} -> ${toHex(candidate)} for crisp contrast on accent ${toHex(accent)}`);
      onAccent = candidate;
    } else {
      const shiftedAccent = ensureContrast(accent, candidate, 4.6, modeOf(candidate));
      notes.push(`Nudged accent ${toHex(accent)} -> ${toHex(shiftedAccent)} so ${toHex(candidate)} text passes WCAG AA`);
      onAccent = candidate;
      Object.assign(accent, shiftedAccent);
    }
  }

  const contrastBandBg =
    parseColor(rawPal.contrastBandBg) ||
    parseColor(mode === 'dark' ? '#FAF6EE' : '#121916');
  const contrastBandMode = modeOf(contrastBandBg);
  let contrastBandInk =
    parseColor(rawPal.contrastBandInk) ||
    parseColor(contrastBandMode === 'dark' ? '#FAF6EE' : '#141715');
  if (contrast(contrastBandInk, contrastBandBg) < 4.5) {
    const before = toHex(contrastBandInk);
    contrastBandInk = ensureContrast(contrastBandInk, contrastBandBg, 7.0, contrastBandMode);
    notes.push(`Adjusted contrastBandInk ${before} -> ${toHex(contrastBandInk)} on ${toHex(contrastBandBg)}`);
  }

  const palette = {
    bg: toHex(bg),
    surface: toHex(rawSurface),
    ink: toHex(ink),
    muted: toHex(muted),
    accent: toHex(accent),
    accentInk: toHex(onAccent),
    border: toHex(rawBorder),
    contrastBandBg: toHex(contrastBandBg),
    contrastBandInk: toHex(contrastBandInk),
    mode,
  };

  const ratios = {
    'ink/bg': roundRatio(contrast(ink, bg)),
    'muted/bg': roundRatio(contrast(muted, bg)),
    'onAccent/accent': roundRatio(contrast(onAccent, accent)),
    'contrastBandInk/contrastBandBg': roundRatio(contrast(contrastBandInk, contrastBandBg)),
  };

  return { palette, ratios, notes };
}

function fontStackToCss(stack, fallback) {
  if (Array.isArray(stack) && stack.length > 0) return stack.join(', ');
  if (typeof stack === 'string' && stack.trim()) return stack.trim();
  return fallback;
}

export function buildAnchorDesignMd(dna, calibrated) {
  const pal = calibrated.palette;
  const ratios = calibrated.ratios;
  const bans = dna.brand?.banCliches || dna.brand?.banClichés || [];
  const props = dna.derivedAtoms?.signatureProps || [];
  const motion = dna.derivedAtoms?.motionFeel || {};
  const displayFont = fontStackToCss(dna.typography?.display, '"Cormorant Garamond", "Noto Serif SC", Georgia, serif');
  const bodyFont = fontStackToCss(dna.typography?.body, '"Plus Jakarta Sans", "Noto Sans SC", system-ui, sans-serif');
  const monoFont = fontStackToCss(dna.typography?.mono, '"JetBrains Mono", ui-monospace, monospace');
  const rad = dna.derivedAtoms?.radius || {};
  const rawPigments = dna.palette?.pigments && typeof dna.palette.pigments === 'object' ? dna.palette.pigments : {};

  return compileDesignMd({
    id: `anchor-${slugifyBrand(dna.brand.name)}`,
    title: dna.brand.name,
    mode: pal.mode || 'light',
    thesis: dna.brand.brief || `Anchor-derived ${pal.mode || 'light'} design system for ${dna.brand.name}.`,
    audience: dna.brand.audience || undefined,
    sourceBanner: [
      `> Generated by **Nibbo Anchor-Vision Engine** (\`nibbo anchor lock\`, DESIGN.md v2 Compiler) from ${dna.anchors.length} Brand Visual Anchor(s).`,
      `> Portable across Claude Code, Cursor, Codex, Antigravity, Stitch & any DESIGN.md-aware agent.`,
    ],
    anchors: dna.anchors.map(a => ({
      path: a.path,
      role: a.role,
      roleLabel: ROLE_LABELS[a.role]?.en || a.role,
      whatItEvokes: a.whatItEvokes,
      visualNotes: a.visualNotes,
    })),
    bans,
    palette: {
      canvas: pal.bg,
      surface: pal.surface,
      ink: pal.ink,
      muted: pal.muted,
      border: pal.border,
      accent: pal.accent,
      onAccent: pal.accentInk,
      contrastBg: pal.contrastBandBg,
      onContrast: pal.contrastBandInk,
    },
    pigments: rawPigments,
    typography: {
      display: displayFont,
      body: bodyFont,
      mono: monoFont,
    },
    radii: {
      card: rad.card ?? 12,
      button: rad.button ?? 8,
    },
    bandRhythm: [
      `Hero Stage: ${dna.spatialStage?.heroConcept || 'Grown organically from the brand visual anchors'}`,
      `Lower-Band Continuity (Sections 2–4): ${dna.spatialStage?.sectionContinuity || 'Maintain the exact physical world and surface language across every band'}`,
      `Contrast Chapter: Flips to \`{colors.surface-contrast}\` (${pal.contrastBandBg}) with \`{colors.on-contrast}\` (${pal.contrastBandInk}) for focal interactive proof and footer.`,
    ],
    visualMedium: [
      `- **Surface Physics**: ${dna.derivedAtoms?.surfacePhysics || 'Derived directly from anchor materials'}`,
      ...(dna.derivedAtoms?.separatedLayers
        ? [`- **Separated Visual Depth Layers**: ${dna.derivedAtoms.separatedLayers}`]
        : []),
    ],
    livingMechanics: [
      ...(dna.derivedAtoms?.livingPhysicsMechanic
        ? [`**Uncopyable Living Physics Mechanic**: ${dna.derivedAtoms.livingPhysicsMechanic}`]
        : []),
      ...props.map(p => `**${p.name}** *(inspired by ${p.inspiredBy || 'anchors'})*: ${p.interaction || ''}`),
    ],
    motion: {
      character: motion.character || 'Physically motivated by the anchor materials',
      durationMs: motion.durationMs || 280,
      easing: motion.easing || 'cubic-bezier(0.22, 1, 0.36, 1)',
    },
    extraGuardrails: [
      'Run `npx -y nibbo-cli@latest anchor compare index.html` to produce `.nibbo/anchor-compare.jpg` (Anchors vs. Built Desktop & Mobile) and inspect visual fidelity before shipping.',
    ],
  });
}

export async function lockAnchorDna(
  cwd = process.cwd(),
  { dnaFile = ANCHOR_DNA_REL, writeRootDesignMd = true } = {}
) {
  const dnaPath = path.isAbsolute(dnaFile) ? dnaFile : path.join(cwd, dnaFile);
  if (!(await fileExists(dnaPath))) {
    throw new Error(`Missing ${ANCHOR_DNA_REL}. Run \`nibbo anchor init\` or write ${ANCHOR_DNA_REL} first.`);
  }
  const dna = JSON.parse(await readFile(dnaPath, 'utf8'));
  const check = validateAnchorDna(dna);
  if (!check.ok) {
    throw new Error(`Invalid anchor-dna.json:\n  - ${check.errors.join('\n  - ')}`);
  }

  const missingAnchorFiles = [];
  for (const a of dna.anchors) {
    if (/^https?:\/\//i.test(a.path)) continue;
    const abs = path.isAbsolute(a.path) ? a.path : path.join(cwd, a.path);
    if (!(await fileExists(abs))) {
      missingAnchorFiles.push(a.path);
    }
  }

  const calibrated = calibrateAnchorPalette(dna.palette);
  const pal = calibrated.palette;
  const styleId = `anchor-${slugifyBrand(dna.brand.name)}`;
  const displayFont = fontStackToCss(dna.typography?.display, '"Cormorant Garamond", "Noto Serif SC", Georgia, serif');
  const bodyFont = fontStackToCss(dna.typography?.body, '"Plus Jakarta Sans", "Noto Sans SC", system-ui, sans-serif');
  const monoFont = fontStackToCss(dna.typography?.mono, '"JetBrains Mono", ui-monospace, monospace');

  const motionDuration = Number(dna.derivedAtoms?.motionFeel?.durationMs) || 280;
  const motionEasing = String(dna.derivedAtoms?.motionFeel?.easing || 'cubic-bezier(0.22, 1, 0.36, 1)');
  const rad = dna.derivedAtoms?.radius || {};
  const rawPigments = dna.palette?.pigments && typeof dna.palette.pigments === 'object' ? dna.palette.pigments : {};
  const pigments = {};
  for (const [k, val] of Object.entries(rawPigments)) {
    const parsed = parseColor(val);
    if (parsed) {
      const cleanKey = String(k).replace(/[^a-zA-Z0-9-]/g, '-').replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
      if (cleanKey) pigments[cleanKey] = toHex(parsed);
    }
  }

  const pigmentCssLines = Object.entries(pigments).map(([k, hex]) => `  --nb-pigment-${k}: ${hex};`);

  const extraCss = [
    ':root {',
    `  --nb-band-bg: ${pal.contrastBandBg};`,
    `  --nb-band-ink: ${pal.contrastBandInk};`,
    `  --nb-motion-duration: ${motionDuration}ms;`,
    `  --nb-motion-ease: ${motionEasing};`,
    ...pigmentCssLines,
    rad.sm !== undefined ? `  --nb-radius-sm: ${Number(rad.sm)}px;` : null,
    rad.md !== undefined ? `  --nb-radius-md: ${Number(rad.md)}px;` : null,
    rad.lg !== undefined ? `  --nb-radius-lg: ${Number(rad.lg)}px;` : null,
    '}',
  ]
    .filter(Boolean)
    .join('\n');

  const tokenDoc = buildTokens({
    id: styleId,
    category: 'editorial',
    palette: {
      bg: pal.bg,
      surface: pal.surface,
      ink: pal.ink,
      muted: pal.muted,
      accent: pal.accent,
      accentInk: pal.accentInk,
      border: pal.border,
    },
    typography: {
      display: displayFont,
      body: bodyFont,
      mono: monoFont,
    },
    tokensCss: extraCss,
  });

  const tokensCss = [
    `/* Nibbo Anchor-Vision Tokens · ${dna.brand.name} (${styleId}) */`,
    `/* Calibrated from .nibbo/anchor-dna.json via OKLCH WCAG math. */`,
    toCssVars(tokenDoc, ''),
    '',
    ':root {',
    `  --nb-band-bg: ${pal.contrastBandBg};`,
    `  --nb-band-ink: ${pal.contrastBandInk};`,
    ...pigmentCssLines,
    `  --nb-motion-duration: ${motionDuration}ms;`,
    `  --nb-motion-ease: ${motionEasing};`,
    '}',
    '',
  ].join('\n');

  const designMd = buildAnchorDesignMd(dna, calibrated);

  const lockPayload = {
    schema: 'nibbo.lock/v2',
    mode: 'anchor-vision',
    lockedAt: new Date().toISOString(),
    brand: dna.brand.name,
    styleId,
    anchors: dna.anchors.map(a => ({ path: a.path, role: a.role, whatItEvokes: a.whatItEvokes })),
    tokenVars: {
      '--nb-bg': pal.bg,
      '--nb-surface': pal.surface,
      '--nb-ink': pal.ink,
      '--nb-ink-muted': pal.muted,
      '--nb-accent': pal.accent,
      '--nb-accent-ink': pal.accentInk,
      '--nb-border': pal.border,
      '--nb-band-bg': pal.contrastBandBg,
      '--nb-band-ink': pal.contrastBandInk,
      ...Object.fromEntries(Object.entries(pigments).map(([k, hex]) => [`--nb-pigment-${k}`, hex])),
    },
    approvedHexes: [
      ...new Set(
        [
          pal.bg,
          pal.surface,
          pal.ink,
          pal.muted,
          pal.accent,
          pal.accentInk,
          pal.border,
          pal.contrastBandBg,
          pal.contrastBandInk,
          ...Object.values(pigments),
          '#ffffff',
          '#000000',
        ].map(h => h.toLowerCase())
      ),
    ],
    approvedFonts: [displayFont, bodyFont, monoFont]
      .flatMap(s => s.split(',').map(p => p.replace(/["']/g, '').trim()))
      .filter(Boolean),
    primitiveClasses: [],
    contrast: calibrated.ratios,
  };

  const nibboDir = path.join(cwd, '.nibbo');
  await mkdir(nibboDir, { recursive: true });
  await writeFile(path.join(nibboDir, 'tokens.json'), JSON.stringify(tokenDoc, null, 2) + '\n', 'utf8');
  await writeFile(path.join(nibboDir, 'tokens.css'), tokensCss, 'utf8');
  await writeFile(path.join(nibboDir, 'DESIGN.md'), designMd, 'utf8');
  await writeFile(path.join(nibboDir, 'taste.md'), await preferOwnerDoc(cwd, 'taste.md', designMd), 'utf8');
  await writeFile(path.join(nibboDir, 'lock.json'), JSON.stringify(lockPayload, null, 2) + '\n', 'utf8');

  const written = [
    '.nibbo/tokens.json',
    '.nibbo/tokens.css',
    '.nibbo/DESIGN.md',
    '.nibbo/taste.md',
    '.nibbo/lock.json',
  ];
  if (writeRootDesignMd) {
    await writeFile(path.join(cwd, 'DESIGN.md'), designMd, 'utf8');
    written.push('DESIGN.md');
  }

  return {
    ok: true,
    brand: dna.brand.name,
    styleId,
    palette: pal,
    ratios: calibrated.ratios,
    calibrationNotes: calibrated.notes,
    warnings: [
      ...check.warnings,
      ...(missingAnchorFiles.length
        ? [`Anchor file(s) not found on disk yet: ${missingAnchorFiles.join(', ')}`]
        : []),
    ],
    written,
    anchorRoles: dna.anchors.map(a => ({ path: a.path, role: a.role })),
  };
}

/* ==========================================================================
   3. Vision-to-Vision Side-by-Side Contact Sheet (`.nibbo/anchor-compare.jpg`)
   ========================================================================== */

function startLocalStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const u = new URL(req.url || '/', 'http://127.0.0.1');
        let rel = decodeURIComponent(u.pathname);
        if (rel.endsWith('/')) rel += 'index.html';
        const full = path.resolve(rootDir, '.' + rel);
        if (!full.startsWith(path.resolve(rootDir))) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }
        if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) {
          res.writeHead(404);
          res.end('Not Found');
          return;
        }
        const ext = path.extname(full).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME_MAP[ext] || 'application/octet-stream' });
        fs.createReadStream(full).pipe(res);
      } catch (e) {
        res.writeHead(500);
        res.end(String(e?.message || e));
      }
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port, close: () => new Promise(r => server.close(r)) });
    });
  });
}

async function launchChromeCdp(chromePath) {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nibbo-anchor-'));
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--hide-scrollbars',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    'about:blank',
  ];
  const proc = spawn(chromePath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
  let stderrBuf = '';
  const wsUrl = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Chrome CDP launch timeout')), 15000);
    const onData = chunk => {
      stderrBuf += chunk.toString('utf8');
      const m = stderrBuf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    };
    proc.stderr.on('data', onData);
    proc.stdout.on('data', onData);
    proc.on('exit', code => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited early (${code}): ${stderrBuf.slice(0, 300)}`));
    });
  });

  const port = Number(new URL(wsUrl).port);
  const targetsRes = await fetch(`http://127.0.0.1:${port}/json/list`);
  const targets = await targetsRes.json();
  const pageTarget = targets.find(t => t.type === 'page' && t.webSocketDebuggerUrl) || targets[0];
  if (!pageTarget?.webSocketDebuggerUrl) throw new Error('No Chrome page target found');

  const ws = new MinimalWebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.once('open', resolve);
    ws.once('error', reject);
  });

  let nextId = 1;
  const pending = new Map();
  ws.on('message', raw => {
    try {
      const msg = JSON.parse(raw);
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || 'CDP error'));
        else resolve(msg.result || {});
      }
    } catch {}
  });

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });

  const close = async () => {
    try { ws.close(); } catch {}
    try { proc.kill('SIGKILL'); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  };

  return { send, close };
}

async function fileToDataUri(filePath) {
  const buf = await readFile(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME_MAP[ext] || 'image/jpeg';
  return `data:${mime};base64,${buf.toString('base64')}`;
}

async function waitPageReady(send, waitMs = 1100) {
  await send('Runtime.evaluate', {
    expression: `(async () => {
      try { await document.fonts.ready; } catch {}
      const imgs = [...document.images];
      await Promise.all(imgs.map(i => i.complete ? null : new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 2500); })));
      return true;
    })()`,
    awaitPromise: true,
  });
  await new Promise(r => setTimeout(r, waitMs));
}

export async function buildAnchorCompareSheet(
  cwd = process.cwd(),
  {
    entry = 'index.html',
    url = '',
    dnaFile = ANCHOR_DNA_REL,
    outFile = ANCHOR_COMPARE_REL,
    interactSelector = '',
    chromePath = '',
  } = {}
) {
  const dnaPath = path.isAbsolute(dnaFile) ? dnaFile : path.join(cwd, dnaFile);
  if (!(await fileExists(dnaPath))) {
    throw new Error(`Missing ${ANCHOR_DNA_REL}. Create and lock .nibbo/anchor-dna.json first.`);
  }
  const dna = JSON.parse(await readFile(dnaPath, 'utf8'));
  const chrome = findChromeBinary(chromePath || undefined);
  if (!chrome) {
    throw new Error('No headless Chrome/Chromium binary found (set CHROME_PATH to enable anchor compare).');
  }

  let serverHandle = null;
  let targetUrl = url;
  if (!targetUrl) {
    const entryAbs = path.isAbsolute(entry) ? entry : path.join(cwd, entry);
    if (!(await fileExists(entryAbs))) {
      throw new Error(`Entry HTML not found: ${entry}`);
    }
    const relFromCwd = path.relative(cwd, entryAbs).split(path.sep).join('/');
    serverHandle = await startLocalStaticServer(cwd);
    targetUrl = `http://127.0.0.1:${serverHandle.port}/${relFromCwd}`;
  }

  // Load 1-3 anchor images as base64 data URIs (or keep https URL)
  const anchorCards = [];
  for (const a of (dna.anchors || []).slice(0, 3)) {
    let imgSrc = a.path;
    if (!/^https?:\/\//i.test(a.path)) {
      const abs = path.isAbsolute(a.path) ? a.path : path.join(cwd, a.path);
      if (await fileExists(abs)) {
        imgSrc = await fileToDataUri(abs);
      } else {
        imgSrc = '';
      }
    }
    anchorCards.push({ ...a, imgSrc });
  }

  const cdp = await launchChromeCdp(chrome);
  try {
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');

    // 1. Desktop Hero Resting State (1440x900)
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await cdp.send('Page.navigate', { url: targetUrl });
    await waitPageReady(cdp.send, 1200);

    const heroShot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 90 });

    // 1B. Live Interactive State Proof (trigger [data-nibbo-demo-trigger] or custom selector!)
    const selExpr = JSON.stringify(interactSelector || '[data-nibbo-demo-trigger]');
    const triggerRes = await cdp.send('Runtime.evaluate', {
      expression: `(() => {
        const el = document.querySelector(${selExpr});
        if (!el) return { found: false };
        el.click();
        return { found: true, label: (el.textContent || el.getAttribute('aria-label') || 'trigger').trim().slice(0, 40) };
      })()`,
      returnByValue: true,
    });
    let activeShot = null;
    let interactionLabel = '';
    let interactionMoved = false;
    if (triggerRes.result?.value?.found) {
      interactionLabel = triggerRes.result.value.label;
      await new Promise(r => setTimeout(r, 850));
      activeShot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
      interactionMoved = activeShot.data !== heroShot.data;
    }

    // 2. Desktop Mid-Page (scroll to ~42% to audit lower-band continuity!)
    const scrollInfo = await cdp.send('Runtime.evaluate', {
      expression: `(() => {
        const h = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
        const y = Math.max(0, Math.min(h - 900, Math.round(h * 0.44)));
        window.scrollTo(0, y);
        return { scrollHeight: h, scrolledTo: y, desktopOverflow: document.documentElement.scrollWidth > window.innerWidth + 1 };
      })()`,
      returnByValue: true,
    });
    await new Promise(r => setTimeout(r, 450));
    const lowerShot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 90 });

    // 3. True 390x844 Mobile (CDP Emulation bypasses macOS 500px window min width!)
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await cdp.send('Page.navigate', { url: targetUrl });
    await waitPageReady(cdp.send, 900);
    const mobileMetrics = await cdp.send('Runtime.evaluate', {
      expression: `(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        overflow: document.documentElement.scrollWidth > window.innerWidth + 1
      }))()`,
      returnByValue: true,
    });
    const mobileShot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 90 });

    // 4. Render side-by-side Contact Sheet (1920x1140) inside the same Chrome tab
    const calibrated = calibrateAnchorPalette(dna.palette || {});
    const pal = calibrated.palette;
    const swatches = [pal.bg, pal.surface, pal.ink, pal.accent, pal.contrastBandBg]
      .map(hex => `<span class="sw"><i style="background:${hex}"></i>${hex}</span>`)
      .join('');

    const anchorsHtml = anchorCards
      .map(
        (a, i) => `
      <div class="acard">
        <div class="ahead">
          <span class="arole arole--${escapeHtml(a.role)}">${escapeHtml(ROLE_LABELS[a.role]?.en || a.role)}</span>
          <span class="anum">ANCHOR 0${i + 1}</span>
        </div>
        <div class="aimg">${a.imgSrc ? `<img src="${a.imgSrc}" alt="">` : '<div class="amiss">Missing file</div>'}</div>
        <p class="aevoke">${escapeHtml(a.whatItEvokes || '')}</p>
      </div>`
      )
      .join('');

    const topRowHtml = activeShot
      ? `<div class="top-pair">
          <div class="shot">
            <div class="shead"><span>HERO · RESTING (1440×900)</span><span class="${scrollInfo.result?.value?.desktopOverflow ? 'bad' : 'ok'}">${scrollInfo.result?.value?.desktopOverflow ? 'OVERFLOW' : '0 OVERFLOW'}</span></div>
            <div class="sframe"><img src="data:image/jpeg;base64,${heroShot.data}" alt=""></div>
          </div>
          <div class="shot">
            <div class="shead"><span>HERO · LIVE INTERACTION (${escapeHtml(interactionLabel)})</span><span class="${interactionMoved ? 'ok' : 'bad'}">${interactionMoved ? 'ALIVE ✓' : 'STATIC!'}</span></div>
            <div class="sframe"><img src="data:image/jpeg;base64,${activeShot.data}" alt=""></div>
          </div>
        </div>`
      : `<div class="shot">
          <div class="shead"><span>DESKTOP HERO · 1440×900</span><span class="${scrollInfo.result?.value?.desktopOverflow ? 'bad' : 'ok'}">${scrollInfo.result?.value?.desktopOverflow ? 'OVERFLOW' : '0 OVERFLOW'}</span></div>
          <div class="sframe"><img src="data:image/jpeg;base64,${heroShot.data}" alt=""></div>
        </div>`;

    const sheetHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
      *{box-sizing:border-box}
      body{margin:0;width:1920px;height:1140px;background:#111315;color:#F3F1EB;font-family:-apple-system,BlinkMacSystemFont,"Plus Jakarta Sans","Noto Sans SC",sans-serif;padding:26px 30px;display:flex;flex-direction:column;gap:18px;overflow:hidden}
      .top{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(255,255,255,.12);padding-bottom:12px}
      .title{display:flex;align-items:baseline;gap:14px}
      .title h1{margin:0;font-size:21px;font-weight:700;letter-spacing:-.01em}
      .title span{font-size:12.5px;color:#A1A6AE}
      .swatches{display:flex;gap:10px;align-items:center}
      .sw{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-family:ui-monospace,monospace;background:rgba(255,255,255,.06);padding:4px 9px;border-radius:999px}
      .sw i{width:12px;height:12px;border-radius:999px;border:1px solid rgba(255,255,255,.35);display:inline-block}
      .grid{flex:1;display:grid;grid-template-columns:460px 1fr;gap:22px;min-height:0}
      .col{display:flex;flex-direction:column;gap:12px;min-height:0}
      .clabel{font-size:11.5px;letter-spacing:.1em;text-transform:uppercase;color:#9CA3AF;font-weight:700;display:flex;justify-content:space-between}
      .anchors{flex:1;display:flex;flex-direction:column;gap:12px;min-height:0}
      .acard{flex:1;min-height:0;background:#1A1D21;border:1px solid rgba(255,255,255,.1);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:8px}
      .ahead{display:flex;justify-content:space-between;align-items:center;font-size:11px;font-family:ui-monospace,monospace}
      .arole{padding:3px 8px;border-radius:999px;font-weight:700}
      .arole--evoke{background:#2A213F;color:#E9D5FF}
      .arole--translate{background:#1B342E;color:#A7F3D0}
      .arole--feature{background:#3F221C;color:#FED7AA}
      .anum{color:#8A919C}
      .aimg{flex:1;min-height:0;background:repeating-conic-gradient(#23272D 0% 25%,#1B1E23 0% 50%) 50%/16px 16px;border-radius:10px;overflow:hidden;display:flex;align-items:center;justify-content:center}
      .aimg img{max-width:100%;max-height:100%;object-fit:contain}
      .amiss{font-size:12px;color:#F87171}
      .aevoke{margin:0;font-size:12px;line-height:1.45;color:#D6D8DD;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
      .builds{flex:1;display:grid;grid-template-columns:1fr 296px;gap:16px;min-height:0}
      .deskcol{display:grid;grid-template-rows:1fr 1fr;gap:14px;min-height:0}
      .top-pair{display:grid;grid-template-columns:1fr 1fr;gap:12px;min-height:0}
      .shot{background:#1A1D21;border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:6px;min-height:0}
      .shead{font-size:10.5px;font-family:ui-monospace,monospace;color:#A1A6AE;display:flex;justify-content:space-between;gap:8px}
      .sframe{flex:1;min-height:0;border-radius:8px;overflow:hidden;background:#0B0D0F;display:flex;align-items:center;justify-content:center}
      .sframe img{width:100%;height:100%;object-fit:contain;object-position:center}
      .sframe--mob img{object-fit:contain;background:#0B0D0F}
      .ok{color:#86EFAC;font-weight:700}.bad{color:#FCA5A5;font-weight:700}
    </style></head><body>
      <div class="top">
        <div class="title">
          <h1>ANCHOR vs. BUILD · ${escapeHtml(dna.brand?.name || 'Nibbo')}</h1>
          <span>World-Class Adversarial Sheet · Can a stranger copy this from a screenshot? If YES → tear down &amp; rebuild!</span>
        </div>
        <div class="swatches">${swatches}</div>
      </div>
      <div class="grid">
        <div class="col">
          <div class="clabel"><span>LEFT · BRAND VISUAL ANCHORS (${anchorCards.length})</span><span>NORTH STAR</span></div>
          <div class="anchors">${anchorsHtml}</div>
        </div>
        <div class="col">
          <div class="clabel">
            <span>RIGHT · REAL CHROME MULTI-STATE RENDER</span>
            <span>${activeShot ? 'Resting vs. Live Physics · Lower Band · Mobile 390×844' : 'Desktop 1440×900 · Lower Band · Mobile 390×844'}</span>
          </div>
          <div class="builds">
            <div class="deskcol">
              ${topRowHtml}
              <div class="shot">
                <div class="shead"><span>DESKTOP LOWER BAND (y=${scrollInfo.result?.value?.scrolledTo || 0}px) · CHECK ANTI-COLLAPSE</span><span>CONTINUITY</span></div>
                <div class="sframe"><img src="data:image/jpeg;base64,${lowerShot.data}" alt=""></div>
              </div>
            </div>
            <div class="shot">
              <div class="shead"><span>MOBILE · 390×844</span><span class="${mobileMetrics.result?.value?.overflow ? 'bad' : 'ok'}">${mobileMetrics.result?.value?.overflow ? 'OVERFLOW' : '0 OVERFLOW'}</span></div>
              <div class="sframe sframe--mob"><img src="data:image/jpeg;base64,${mobileShot.data}" alt=""></div>
            </div>
          </div>
        </div>
      </div>
    </body></html>`;

    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1920,
      height: 1140,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await cdp.send('Page.setDocumentContent', {
      frameId: (await cdp.send('Page.getFrameTree')).frameTree.frame.id,
      html: sheetHtml,
    });
    await waitPageReady(cdp.send, 450);
    const compareShot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });

    const outAbs = path.isAbsolute(outFile) ? outFile : path.join(cwd, outFile);
    await mkdir(path.dirname(outAbs), { recursive: true });
    await writeFile(outAbs, Buffer.from(compareShot.data, 'base64'));

    return {
      ok: true,
      comparePath: path.relative(cwd, outAbs) || outAbs,
      compareAbsPath: outAbs,
      desktopOverflow: Boolean(scrollInfo.result?.value?.desktopOverflow),
      mobileOverflow: Boolean(mobileMetrics.result?.value?.overflow),
      interactionTested: Boolean(activeShot),
      interactionMoved,
      interactionLabel: interactionLabel || null,
      anchorCount: anchorCards.length,
      anchorRoles: anchorCards.map(a => a.role),
      critiqueQuestions: [
        'World-Class Bar: Would a designer on Dribbble/Awwwards stop scrolling and ask "how did an AI build this?"',
        'Story First: Do the headline, first screen and button alone give the reader, the claim and the action from story.md, with nothing from the Refuse list in taste.md?',
        'World Fidelity & Continuity: Even for `evoke` anchors never pasted into HTML, does the whole page (including Sections 2-4) belong to that exact world?',
        'Zero Pixel Defects: Any headline clipping, awkward overlap, weak contrast, or mobile breakage?',
      ],
    };
  } finally {
    await cdp.close();
    if (serverHandle) await serverHandle.close();
  }
}

export function formatAnchorLockReport(res, { lang = 'zh' } = {}) {
  const lines = [];
  if (lang === 'zh') {
    lines.push(`\n✓ 已从视觉锚点 DNA 完成数学锁色与规范编译：${res.brand}（${res.styleId}）`);
    lines.push(
      `  锚点角色：${res.anchorRoles.map(a => `${a.path} [${ROLE_LABELS[a.role]?.zh || a.role}]`).join(' · ')}`
    );
    lines.push(
      `  色板：bg ${res.palette.bg} · surface ${res.palette.surface} · ink ${res.palette.ink} · accent ${res.palette.accent} · contrastBand ${res.palette.contrastBandBg}`
    );
    lines.push(
      `  对比度：正文 ${res.ratios['ink/bg']}:1 · 辅助字 ${res.ratios['muted/bg']}:1 · 按钮字 ${res.ratios['onAccent/accent']}:1 · 对比带 ${res.ratios['contrastBandInk/contrastBandBg']}:1`
    );
    for (const n of res.calibrationNotes) lines.push(`  • 校准：${n}`);
    for (const w of res.warnings) lines.push(`  ! 提醒：${w}`);
    lines.push(`  已写入：${res.written.join(', ')}`);
    lines.push('  下一步：按 DESIGN.md 写完页面后，运行 `npx nibbo-cli anchor compare index.html` 生成左右对照图并亲自看图验收。\n');
  } else {
    lines.push(`\n✓ Compiled Anchor-Vision DNA: ${res.brand} (${res.styleId})`);
    lines.push(
      `  Anchors: ${res.anchorRoles.map(a => `${a.path} [${a.role}]`).join(' · ')}`
    );
    lines.push(
      `  Palette: bg ${res.palette.bg} · surface ${res.palette.surface} · ink ${res.palette.ink} · accent ${res.palette.accent}`
    );
    lines.push(
      `  Contrast: ink/bg ${res.ratios['ink/bg']}:1 · muted/bg ${res.ratios['muted/bg']}:1 · onAccent/accent ${res.ratios['onAccent/accent']}:1`
    );
    for (const n of res.calibrationNotes) lines.push(`  • Calibrated: ${n}`);
    for (const w of res.warnings) lines.push(`  ! Warning: ${w}`);
    lines.push(`  Wrote: ${res.written.join(', ')}`);
    lines.push('  Next: Build your page from DESIGN.md, then run `npx nibbo-cli anchor compare index.html` and inspect `.nibbo/anchor-compare.jpg`.\n');
  }
  return lines.join('\n');
}
