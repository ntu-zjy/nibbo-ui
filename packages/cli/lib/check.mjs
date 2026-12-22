// `nibbo-cli check` — finds colors, fonts and corner radii in the project that are not in the Nibbo tokens.
// Runs locally, framework-agnostic: CSS/SCSS/Less, HTML, JSX/TSX, Vue, Svelte, Astro, mini-programs (wxss/wxml),
// uni-app (uvue/nvue), Flutter (Dart), SwiftUI/UIKit (Swift), Jetpack Compose (Kotlin), Android XML.
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { parseColor, deltaE, toHex, oklch, NAMED_COLORS } from './color.mjs';
import { allowedFromTokens, parseCssVars, parseFontStack } from './tokens.mjs';
import { scanMobileLine } from './mobile.mjs';
import { scanSlopLine } from './slop.mjs';

export const SAME = 2.5; // ΔE at or below: same color
export const NEAR = 6; // ΔE at or below: a nudged token color (warning)

const EXTS = new Set([
  '.css', '.scss', '.sass', '.less', '.styl', '.html', '.htm', '.vue', '.svelte', '.astro',
  '.jsx', '.tsx', '.js', '.ts', '.mjs', '.cjs', '.wxss', '.wxml', '.acss', '.axml', '.uvue', '.nvue',
  '.dart', '.swift', '.kt', '.kts', '.xml',
]);
const SKIP_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', 'out', '.next', '.nuxt', '.output', '.svelte-kit', '.turbo', '.vercel',
  '.cache', 'coverage', '.nibbo', 'vendor', 'Pods', '.dart_tool', '.gradle', 'DerivedData', 'unpackage', '.expo',
  '.idea', '.vscode', '.agents', '.cursor', '.claude', 'target', '.venv', 'venv', '__pycache__',
]);
const MAX_FILE_BYTES = 400 * 1024;
const MAX_FILES = 8000;

const GENERIC_FONTS = new Set([
  'serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-sans-serif', 'ui-serif', 'ui-monospace',
  'ui-rounded', '-apple-system', 'blinkmacsystemfont', 'inherit', 'initial', 'unset', 'revert', 'emoji', 'math',
]);
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9一-鿿]/g, '');

const TAILWIND_PALETTE =
  /(?<![\w-])(?:[a-z0-9-]+:)*(?:bg|text|border(?:-[trblxyse])?|ring|ring-offset|fill|stroke|from|via|to|outline|decoration|divide|placeholder|caret|accent|shadow)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(50|100|200|300|400|500|600|700|800|900|950)(?:\/\d+)?(?![\w-])/g;
const FLUTTER_PALETTE =
  /\bColors\.(red|pink|purple|deepPurple|indigo|blue|lightBlue|cyan|teal|green|lightGreen|lime|yellow|amber|orange|deepOrange|brown|grey|blueGrey)(Accent)?(?:\[\d+\]|\.shade\d+)?\b/g;
const SWIFT_PALETTE =
  /(?:\bColor\.|\b(?:foregroundColor|foregroundStyle|background|tint|fill|stroke|accentColor)\(\s*\.)(red|orange|yellow|green|mint|teal|cyan|blue|indigo|purple|pink|brown)\b|\bUIColor\.system(Red|Orange|Yellow|Green|Mint|Teal|Cyan|Blue|Indigo|Purple|Pink|Brown)\b/g;
const COMPOSE_PALETTE = /\bColor\.(Red|Green|Blue|Yellow|Cyan|Magenta)\b/g;

/* ---------- token loading ---------- */
export async function loadProjectTokens(dir) {
  const jsonPath = path.join(dir, '.nibbo', 'tokens.json');
  try {
    const doc = JSON.parse(await readFile(jsonPath, 'utf8'));
    const allowed = { source: '.nibbo/tokens.json', ...allowedFromTokens(doc) };
    // colors from every generated theme are part of the system too
    try {
      for (const f of (await readdir(path.join(dir, '.nibbo', 'themes'))).filter(x => x.endsWith('.tokens.json'))) {
        const theme = JSON.parse(await readFile(path.join(dir, '.nibbo', 'themes', f), 'utf8'));
        const name = theme.$extensions?.['org.jinglan.nibbo']?.theme || f;
        for (const c of allowedFromTokens({ color: theme.color, $extensions: theme.$extensions }).colors) allowed.colors.push({ ...c, path: `${c.path} (${name})` });
      }
    } catch {}
    return allowed;
  } catch {}
  try {
    const css = await readFile(path.join(dir, '.nibbo', 'tokens.css'), 'utf8');
    const vars = parseCssVars(css);
    const colors = [];
    const fonts = new Set();
    const radii = new Set([0]);
    for (const [name, raw] of Object.entries(vars)) {
      const c = parseColor(raw);
      if (c) colors.push({ path: name, color: c, css: `--${name}` });
      if (name.includes('font')) parseFontStack(raw).forEach(f => fonts.add(f.toLowerCase()));
      if (name.includes('radius')) for (const m of raw.matchAll(/(-?\d+(?:\.\d+)?)px/g)) radii.add(parseFloat(m[1]));
    }
    return { source: '.nibbo/tokens.css', colors, fonts, radii: [...radii], styleId: null };
  } catch {}
  return null;
}

/* ---------- file walking ---------- */
async function walk(dir, root, out) {
  if (out.length >= MAX_FILES) return;
  let entries = [];
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    if (out.length >= MAX_FILES) return;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name) || (e.name.startsWith('.') && e.name !== '.')) continue;
      await walk(full, root, out);
    } else if (e.isFile()) {
      const ext = path.extname(e.name).toLowerCase();
      if (!EXTS.has(ext)) continue;
      if (/\.min\.|\.d\.ts$|\.tokens\.json$|tailwind\.config\.|tokens\.css$/i.test(e.name)) continue;
      out.push(full);
    }
  }
}

/* ---------- matching ---------- */
const BASE = new Set(['color.bg', 'color.surface', 'color.ink', 'color.muted', 'color.accent', 'color.accent-ink', 'color.border']);

function nearestColor(c, allowed) {
  let best = null;
  for (const a of allowed.colors) {
    const d = deltaE(c, a.color);
    if (!best || d < best.d) best = { ...a, d };
  }
  return best;
}

// What to change an off-token color to. Agents drift in lightness and saturation but keep the hue
// (asked for sakura pink, wrote rose pink), so a colorful value maps to the base color of the same hue family;
// a near-neutral value maps to the nearest neutral base color.
function suggestColor(c, allowed) {
  const lch = oklch(c);
  const base = allowed.colors.filter(a => BASE.has(a.path)).map(a => ({ ...a, lch: oklch(a.color), d: deltaE(c, a.color) }));
  if (!base.length) return nearestColor(c, allowed);
  const hueGap = (h1, h2) => Math.min(Math.abs(h1 - h2), 360 - Math.abs(h1 - h2));
  if (lch.C >= 0.04) {
    const chromatic = base.filter(b => b.lch.C >= 0.04).sort((a, b) => hueGap(lch.h, a.lch.h) - hueGap(lch.h, b.lch.h) || a.d - b.d);
    if (chromatic.length && hueGap(lch.h, chromatic[0].lch.h) <= 45) return { ...chromatic[0], sameHue: true };
  }
  const neutral = base.filter(b => b.lch.C < 0.04).sort((a, b) => a.d - b.d);
  const pick = neutral[0] || base.sort((a, b) => a.d - b.d)[0];
  return { ...pick, sameHue: lch.C < 0.04 };
}

const WEB_EXTS = new Set(['.css', '.scss', '.sass', '.less', '.styl', '.html', '.htm', '.vue', '.svelte', '.astro', '.jsx', '.tsx', '.js', '.ts', '.mjs', '.cjs', '.wxss', '.wxml', '.acss', '.axml', '.uvue', '.nvue']);
const tokenName = t => t.path.replace(/^color\./, '');
const tokenLabel = (t, ext) => (t ? `${tokenName(t)}${t.css && WEB_EXTS.has(ext) ? `（var(${t.css})）` : ''}` : '');
const suggestFor = (t, ext) => (!t ? '' : t.css && WEB_EXTS.has(ext) ? `var(${t.css})` : `${tokenName(t)} ${toHex(t.color)}`);

function judgeColor(c, allowed, raw, ext = '.css') {
  const near = nearestColor(c, allowed);
  if (c.alpha !== undefined && c.alpha < 1) {
    const isBW = (c.r === c.g && c.g === c.b && (c.r === 0 || c.r === 1));
    if (isBW) return null; // translucent black / white: shadows and overlays
  }
  if (near && near.d <= SAME) return null;
  if (near && near.d <= NEAR) {
    return {
      severity: 'warning',
      kind: 'color',
      value: raw,
      message: { zh: `接近规范色 ${tokenLabel(near, ext)} 但不完全一致（色差 ${near.d.toFixed(1)}）`, en: `close to ${tokenLabel(near, ext)} but not equal (ΔE ${near.d.toFixed(1)})` },
      suggestion: suggestFor(near, ext),
    };
  }
  const sug = suggestColor(c, allowed);
  return {
    severity: 'error',
    kind: 'color',
    value: raw,
    message: sug
      ? sug.sameHue
        ? { zh: `不在规范色里，同色系的规范色是 ${tokenLabel(sug, ext)} ${toHex(sug.color)}（色差 ${sug.d.toFixed(1)}）`, en: `not a Nibbo color; the matching token is ${tokenLabel(sug, ext)} ${toHex(sug.color)} (ΔE ${sug.d.toFixed(1)})` }
        : { zh: `规范里没有这个色系，建议改用 ${tokenLabel(sug, ext)} ${toHex(sug.color)}`, en: `this hue is not in the palette; use ${tokenLabel(sug, ext)} ${toHex(sug.color)} instead` }
      : { zh: '不在规范色里', en: 'not a Nibbo color' },
    suggestion: suggestFor(sug, ext),
  };
}

const PREV_SKIP = /(href|xlink:href|to|for|id|path|src)\s*=\s*["'][^"']*$|url\(\s*["']?$|&$/i;

function stripComments(line, ext) {
  let s = line.replace(/<!--.*?-->/g, m => ' '.repeat(m.length)).replace(/\/\*.*?\*\//g, m => ' '.repeat(m.length));
  if (!['.css', '.wxss', '.acss', '.html', '.htm', '.wxml', '.axml', '.xml'].includes(ext)) {
    s = s.replace(/(^|[\s;{}(),])\/\/.*$/, (m, p) => p + ' '.repeat(m.length - p.length));
  }
  return s;
}

const swiftComp = s => {
  const m = String(s).trim().match(/^(\d+(?:\.\d+)?)(?:\s*\/\s*255(?:\.0+)?)?$/);
  if (!m) return null;
  const v = parseFloat(m[1]);
  return /\/\s*255/.test(s) ? v / 255 : v;
};

const zh_native_hint = 'accent / ink / muted 等规范色';

export function scanLine(line, ext, allowed) {
  const found = [];
  const s = stripComments(line, ext);
  const push = (col, f) => f && found.push({ col: col + 1, ...f });
  const isStyleFile = ['.css', '.scss', '.sass', '.less', '.styl', '.wxss', '.acss'].includes(ext);

  // 1) hex literals
  for (const m of s.matchAll(/(?<![\w&#])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})(?![\w-])/g)) {
    const before = s.slice(0, m.index);
    if (PREV_SKIP.test(before)) continue;
    // short forms (#abc, #abcd) also look like order numbers in text ("#4092"): require a color-like context
    if (m[0].length <= 5 && !/(?:[:(\[,=]|["'`]|\b(?:solid|dashed|dotted|double)|\d(?:px|rem|em|%)?)\s*$/.test(before)) continue;
    // digits-only short forms ("#094", "#042") are usually ticket numbers unless they are grays or sit next to a color property
    if (m[0].length <= 5 && /^#\d+$/.test(m[0]) && !/^#(\d)\1+$/.test(m[0]) && !/(color|background|\bbg|fill|stroke|border|shadow|tint|gradient|outline)/i.test(before)) continue;
    // a bare "#abc {" at the start of a style rule is an id selector, not a color
    if (!/[:=(\[,'"`]/.test(before) && /^\s*[{,.:>+~\s]/.test(s.slice(m.index + m[0].length) || ' ') && isStyleFile) continue;
    let raw = m[0];
    let c = parseColor(raw);
    if (ext === '.xml' && raw.length === 9) {
      // Android: #AARRGGBB
      c = parseColor(`#${raw.slice(3)}${raw.slice(1, 3)}`);
    }
    if (c) push(m.index, judgeColor(c, allowed, raw, ext));
  }
  // 2) functional notations
  for (const m of s.matchAll(/\b(?:rgba?|hsla?|oklch|oklab)\([^()]*\)/gi)) {
    if (m[0].includes('var(')) continue;
    const c = parseColor(m[0]);
    if (c) push(m.index, judgeColor(c, allowed, m[0], ext));
  }
  // 3) named CSS colors in declarations / style objects
  const decl = /(?:^|[\s;{"'`(,])(?:color|background(?:-color)?|border(?:-(?:top|right|bottom|left))?(?:-color)?|outline(?:-color)?|fill|stroke|caret-color|accent-color|text-decoration-color|backgroundColor|borderColor|shadowColor|tintColor)\s*:\s*["'`]?([a-z]+)\b/gi;
  for (const m of s.matchAll(decl)) {
    const name = m[1].toLowerCase();
    if (!NAMED_COLORS[name]) continue;
    const c = parseColor(name);
    push(m.index + m[0].length - m[1].length, judgeColor(c, allowed, m[1], ext));
  }
  // 4) native color constructors
  for (const m of s.matchAll(/\bColor\(\s*0x([0-9a-fA-F]{8}|[0-9a-fA-F]{6})\s*\)/g)) {
    const h = m[1];
    const c = h.length === 8 ? parseColor(`#${h.slice(2)}${h.slice(0, 2)}`) : parseColor(`#${h}`);
    if (c) push(m.index, judgeColor(c, allowed, m[0], ext));
  }
  for (const m of s.matchAll(/\bColor\.fromARGB\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/g)) {
    const [a, r, g, b] = m.slice(1).map(Number);
    push(m.index, judgeColor({ r: r / 255, g: g / 255, b: b / 255, alpha: a / 255 }, allowed, m[0], ext));
  }
  for (const m of s.matchAll(/\bColor\.fromRGBO\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)/g)) {
    const [r, g, b, o] = m.slice(1).map(Number);
    push(m.index, judgeColor({ r: r / 255, g: g / 255, b: b / 255, alpha: o }, allowed, m[0], ext));
  }
  for (const m of s.matchAll(/\b(?:UI|NS)?Color\(\s*(?:\.sRGB\s*,\s*)?red:\s*([^,]+),\s*green:\s*([^,]+),\s*blue:\s*([^,)]+)/g)) {
    const comps = m.slice(1, 4).map(swiftComp);
    if (comps.some(v => v === null)) continue;
    push(m.index, judgeColor({ r: comps[0], g: comps[1], b: comps[2], alpha: 1 }, allowed, m[0] + ')', ext));
  }
  for (const m of s.matchAll(/hex:\s*"#?([0-9a-fA-F]{6}|[0-9a-fA-F]{8})"/g)) {
    const c = parseColor(`#${m[1]}`);
    if (c) push(m.index, judgeColor(c, allowed, m[0], ext));
  }

  // 5) framework default palettes (off-brand by definition)
  const palettes = [];
  if (['.html', '.htm', '.jsx', '.tsx', '.js', '.ts', '.mjs', '.vue', '.svelte', '.astro', '.wxml', '.uvue', '.nvue'].includes(ext)) palettes.push([TAILWIND_PALETTE, 'Tailwind']);
  if (ext === '.dart') palettes.push([FLUTTER_PALETTE, 'Material']);
  if (ext === '.swift') palettes.push([SWIFT_PALETTE, 'SwiftUI']);
  if (ext === '.kt' || ext === '.kts') palettes.push([COMPOSE_PALETTE, 'Compose']);
  for (const [re, label] of palettes) {
    for (const m of s.matchAll(re)) {
      push(m.index, {
        severity: 'error',
        kind: 'palette',
        value: m[0],
        message: { zh: `用了 ${label} 默认色板，不在规范色里`, en: `uses the ${label} default palette, not a Nibbo color` },
        suggestion: label === 'Tailwind' ? 'bg-[var(--nb-accent)] / text-[var(--nb-ink)]' : zh_native_hint,
      });
    }
  }

  // 6) fonts: judge the primary family of each declaration
  const fontHits = [];
  for (const m of s.matchAll(/font-family\s*:\s*([^;}]+)/gi)) fontHits.push([m.index, m[1]]);
  for (const m of s.matchAll(/fontFamily\s*:\s*(['"`])((?:(?!\1).)+)\1/g)) fontHits.push([m.index, m[2]]);
  for (const m of s.matchAll(/(?<![\w-])font-\[(['"]?)([^\]\d][^\]]*?)\1\]/g)) fontHits.push([m.index, m[2].replace(/_/g, ' ')]);
  for (const m of s.matchAll(/GoogleFonts\.([a-z][A-Za-z0-9]*)\(/g)) fontHits.push([m.index, m[1].replace(/([A-Z])/g, ' $1')]);
  for (const m of s.matchAll(/\.custom\(\s*"([^"]+)"/g)) fontHits.push([m.index, m[1].replace(/-(Regular|Bold|Medium|Light|SemiBold|Semibold|Black|Thin|ExtraBold|Italic)$/i, '')]);
  for (const m of s.matchAll(/fonts\.googleapis\.com\/css2?\?([^"')\s]+)/g)) {
    for (const f of m[1].matchAll(/family=([^&:]+)/g)) fontHits.push([m.index, decodeURIComponent(f[1]).replace(/\+/g, ' ')]);
  }
  const allowedNorm = new Set([...allowed.fonts].map(norm));
  for (const [col, value] of fontHits) {
    if (/var\(|\$\{|\{\{/.test(value)) continue;
    const primary = parseFontStack(value).find(f => !GENERIC_FONTS.has(f.toLowerCase()));
    if (!primary || allowedNorm.has(norm(primary))) continue;
    push(col, {
      severity: 'error',
      kind: 'font',
      value: primary,
      message: { zh: `字体「${primary}」不在规范字体里`, en: `font "${primary}" is not in the Nibbo type tokens` },
      suggestion: 'var(--nb-font-display) / var(--nb-font-body)',
    });
  }

  // 7) corner radii (warning)
  const radiusHits = [];
  for (const m of s.matchAll(/border(?:-(?:top|bottom)-(?:left|right))?-radius\s*:\s*([^;}]+)/gi)) {
    if (m[1].includes('var(')) continue;
    for (const v of m[1].matchAll(/(-?\d+(?:\.\d+)?)px/g)) radiusHits.push([m.index, parseFloat(v[1]), `${v[1]}px`]);
  }
  for (const m of s.matchAll(/(?<![\w-])rounded(?:-[trblse]{1,2})?-\[(\d+(?:\.\d+)?)px\]/g)) radiusHits.push([m.index, parseFloat(m[1]), m[0]]);
  for (const m of s.matchAll(/\b(?:BorderRadius|Radius)\.circular\(\s*(\d+(?:\.\d+)?)\s*\)/g)) radiusHits.push([m.index, parseFloat(m[1]), m[0]]);
  for (const m of s.matchAll(/cornerRadius(?::\s*|\(\s*)(\d+(?:\.\d+)?)/g)) radiusHits.push([m.index, parseFloat(m[1]), m[0]]);
  for (const m of s.matchAll(/RoundedCornerShape\(\s*(\d+(?:\.\d+)?)\.dp/g)) radiusHits.push([m.index, parseFloat(m[1]), m[0]]);
  for (const m of s.matchAll(/borderRadius\s*:\s*(\d+(?:\.\d+)?)\b(?!\s*%)/g)) radiusHits.push([m.index, parseFloat(m[1]), m[0]]);
  const scale = allowed.radii.filter(v => v < 999).sort((a, b) => a - b);
  const allowsPill = allowed.radii.some(r => r >= 999);
  for (const [col, v, raw] of radiusHits) {
    if (v === 0 || scale.some(r => Math.abs(r - v) <= 1)) continue;
    if (v >= 64) {
      // 99 / 100 / 999 / 9999 all mean "fully rounded"
      if (allowsPill) continue;
      push(col, {
        severity: 'warning',
        kind: 'radius',
        value: raw,
        message: { zh: '这套风格不用胶囊圆角', en: 'this style does not use pill shapes' },
        suggestion: 'var(--nb-radius-md)',
      });
      continue;
    }
    push(col, {
      severity: 'warning',
      kind: 'radius',
      value: raw,
      message: { zh: `圆角 ${v}px 不在规范刻度里（${scale.join(' / ')}px）`, en: `radius ${v}px is off the scale (${scale.join(' / ')}px)` },
      suggestion: 'var(--nb-radius-sm) / var(--nb-radius-md)',
    });
  }
  return found;
}

export async function checkProject(dir, { tokens, mobile = false, slop = false } = {}) {
  const allowed = tokens || (await loadProjectTokens(dir));
  if (!allowed) return { ok: false, missingTokens: true, findings: [], scanned: 0 };
  const files = [];
  await walk(dir, dir, files);
  const findings = [];
  let scanned = 0;
  for (const file of files) {
    let text;
    try {
      if ((await stat(file)).size > MAX_FILE_BYTES) continue;
      text = await readFile(file, 'utf8');
    } catch {
      continue;
    }
    scanned++;
    const ext = path.extname(file).toLowerCase();
    const lines = text.split(/\r?\n/);
    let skipNext = false;
    let inInputBlock = false;
    lines.forEach((line, i) => {
      if (skipNext) {
        skipNext = false;
        return;
      }
      if (line.includes('nibbo-ignore-next-line')) {
        skipNext = true;
        return;
      }
      if (line.includes('nibbo-ignore')) return;
      if (mobile) {
        if (/(?:^|[\s,>~+])(?:input|textarea|select)\b[^{]*\{/i.test(line)) inInputBlock = true;
      }
      for (const f of scanLine(line, ext, allowed)) findings.push({ file: path.relative(dir, file), line: i + 1, ...f });
      if (mobile) {
        for (const f of scanMobileLine(line, ext, { inInputRule: inInputBlock })) findings.push({ file: path.relative(dir, file), line: i + 1, ...f });
        if (inInputBlock && /\}/.test(line)) inInputBlock = false;
      }
      if (slop) {
        for (const f of scanSlopLine(line, ext)) findings.push({ file: path.relative(dir, file), line: i + 1, ...f });
      }
    });
  }
  const errors = findings.filter(f => f.severity === 'error').length;
  const warnings = findings.length - errors;
  return { ok: errors === 0, styleId: allowed.styleId, source: allowed.source, scanned, errors, warnings, findings };
}

export function formatReport(report, { lang = 'zh', strict = false, maxPerFile = 20 } = {}) {
  const zh = lang === 'zh';
  const out = [];
  if (report.missingTokens) {
    out.push(zh ? '✗ 没找到 .nibbo/tokens.json 或 tokens.css，先运行 npx nibbo-cli init' : '✗ No .nibbo/tokens.json or tokens.css found. Run npx nibbo-cli init first.');
    return out.join('\n');
  }
  out.push(zh ? `规范检查 · ${report.styleId || 'tokens.css'} · 扫描 ${report.scanned} 个文件` : `Nibbo check · ${report.styleId || 'tokens.css'} · ${report.scanned} files scanned`);
  const byFile = new Map();
  for (const f of report.findings) {
    if (!byFile.has(f.file)) byFile.set(f.file, []);
    byFile.get(f.file).push(f);
  }
  const kindLabel = { color: zh ? '颜色' : 'color', palette: zh ? '色板' : 'palette', font: zh ? '字体' : 'font', radius: zh ? '圆角' : 'radius', mobile: zh ? '手机端' : 'mobile', slop: zh ? 'AI味' : 'anti-slop' };
  for (const [file, list] of byFile) {
    const hasErr = list.some(f => f.severity === 'error');
    out.push('', `${hasErr ? '✗' : '!'} ${file}`);
    for (const f of list.slice(0, maxPerFile)) {
      const mark = f.severity === 'error' ? '✗' : '!';
      const fix = f.suggestion ? (zh ? ` → 改用 ${f.suggestion}` : ` → use ${f.suggestion}`) : '';
      out.push(`  ${mark} ${String(f.line).padStart(4)}:${String(f.col).padEnd(3)} ${kindLabel[f.kind]}  ${f.value}  ${f.message[zh ? 'zh' : 'en']}${fix}`);
    }
    if (list.length > maxPerFile) out.push(zh ? `    …还有 ${list.length - maxPerFile} 处` : `    …${list.length - maxPerFile} more`);
  }
  out.push('');
  const failing = report.errors > 0 || (strict && report.warnings > 0);
  if (!report.findings.length) out.push(zh ? '✓ 没发现规范外的颜色、字体和圆角。' : '✓ No off-token colors, fonts or radii found.');
  else
    out.push(
      zh
        ? `结果：${report.errors} 个错误（✗），${report.warnings} 个提醒（!）。${failing ? '把 ✗ 都改成规范里的值再交付。' : '提醒可以按需处理。'}`
        : `Result: ${report.errors} errors (✗), ${report.warnings} warnings (!). ${failing ? 'Replace every ✗ with a token before shipping.' : 'Warnings are optional.'}`
    );
  out.push(zh ? '（确实需要例外的那一行，加注释 nibbo-ignore 即可跳过）' : '(Add a nibbo-ignore comment on a line that is a deliberate exception.)');
  return out.join('\n');
}
