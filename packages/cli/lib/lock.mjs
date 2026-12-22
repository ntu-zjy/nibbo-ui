// Nibbo Engine v2 — Living Design DNA Lock & Multi-Turn Drift Gate (zero-dependency Node ESM)
// Powers `npx nibbo-cli lock` and `npx nibbo-cli drift-check` across HTML, CSS, React, Vue & Svelte projects.
import { mkdir, readFile, readdir, writeFile, access } from 'node:fs/promises';
import path from 'node:path';

const IGNORE_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.nuxt', '.vercel', '.turbo', 'coverage']);
const STYLE_EXTS = new Set(['.css', '.scss', '.sass']);
const PAGE_EXTS = new Set(['.html', '.htm', '.jsx', '.tsx', '.vue', '.svelte']);

const AI_CLICHE_PATTERNS = [
  /赋能/g,
  /全链路/g,
  /一站式/g,
  /释放无限潜能/g,
  /其实不是[^。！？\n]{1,24}而是/g,
  /与其说是[^。！？\n]{1,24}不如说是/g,
  /封神|炸裂|王炸|吊打/g,
  /Supercharge your/gi,
  /Revolutionize your/gi,
  /Unlock the power/gi,
];

async function exists(p) {
  try { await access(p); return true; } catch { return false; }
}

async function walkFiles(dir, exts, out = []) {
  let entries = [];
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    if (IGNORE_DIRS.has(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      await walkFiles(full, exts, out);
    } else if (exts.has(path.extname(e.name).toLowerCase())) {
      out.push(full);
    }
  }
  return out;
}

function normalizeHex(hex) {
  const h = hex.toLowerCase();
  if (h.length === 4) {
    return `#${h[1]}${h[1]}${h[2]}${h[2]}${h[3]}${h[3]}`;
  }
  return h;
}

function extractCssFacts(cssText) {
  const tokens = {};
  const hexes = new Set();
  const classes = new Set();
  const fonts = new Set();

  for (const m of cssText.matchAll(/(--nb-[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
    tokens[m[1]] = m[2].trim();
  }
  for (const m of cssText.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
    const raw = m[0].toLowerCase();
    if (raw.length === 4 || raw.length === 7 || raw.length === 9) {
      hexes.add(normalizeHex(raw));
    }
  }
  for (const m of cssText.matchAll(/\.([a-z][a-z0-9_-]{2,40})\b/g)) {
    const c = m[1];
    if (/^(btn|cta|card|nav|site-|nb-|section|shell|pill|tag|footer|header|panel|surface|brand-|display-|prose|mono-)/.test(c)) {
      classes.add(c);
    }
  }
  for (const m of cssText.matchAll(/font-family\s*:\s*([^;]+);/gi)) {
    const first = m[1].split(',')[0].replace(/["']/g, '').trim();
    if (first && !first.startsWith('var(')) fonts.add(first);
  }
  return { tokens, hexes, classes, fonts };
}

function extractInlineStyleHexes(src) {
  const hexes = new Set();
  const lines = src.split(/\r?\n/);
  const kept = lines.filter(l => !/nibbo-ignore/i.test(l)).join('\n');
  const chunks = [];
  for (const m of kept.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) chunks.push(m[1]);
  for (const m of kept.matchAll(/style="([^"]*)"/gi)) chunks.push(m[1]);
  for (const m of kept.matchAll(/#[0-9a-fA-F]{6}\b/g)) {
    // Only inspect hexes inside CSS/style blocks for HTML, or full file for CSS
    if (!/<html/i.test(src)) chunks.push(m[0]);
  }
  const combined = chunks.join('\n');
  for (const m of combined.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
    const raw = m[0].toLowerCase();
    if (raw.length === 4 || raw.length === 7 || raw.length === 9) {
      hexes.add(normalizeHex(raw));
    }
  }
  return [...hexes];
}

export async function lockProject(cwd, { entry = 'index.html', lang = 'zh' } = {}) {
  const cssFiles = await walkFiles(cwd, STYLE_EXTS);
  const entryPath = path.join(cwd, entry);
  const hasEntry = await exists(entryPath);
  if (!hasEntry && cssFiles.length === 0) {
    throw new Error(
      lang === 'en'
        ? `Nothing to lock in ${cwd}: missing "${entry}" and .nibbo/tokens.css. Initialize a Free style first (e.g. \`npx nibbo-cli init --style brand-apple\`) or pass an existing entry HTML.`
        : `当前目录无可锁定的页面或令牌（未找到 ${entry} 与 .nibbo/tokens.css）。请先初始化免费风格（如 \`npx nibbo-cli init --style brand-apple\`）或指定已有入口 HTML。`
    );
  }
  const nibboDir = path.join(cwd, '.nibbo');
  await mkdir(nibboDir, { recursive: true });

  const tokens = {};
  const approvedHexes = new Set();
  const primitiveClasses = new Set();
  const approvedFonts = new Set();
  const stylesheets = [];

  for (const file of cssFiles) {
    const rel = path.relative(cwd, file).replace(/\\/g, '/');
    stylesheets.push(rel);
    const src = await readFile(file, 'utf8');
    const facts = extractCssFacts(src);
    Object.assign(tokens, facts.tokens);
    facts.hexes.forEach(h => approvedHexes.add(h));
    facts.classes.forEach(c => primitiveClasses.add(c));
    facts.fonts.forEach(f => approvedFonts.add(f));
  }

  // Also parse entry HTML if present for stylesheet links & inline style tokens
  const linkedSheets = [];
  if (hasEntry) {
    const html = await readFile(entryPath, 'utf8');
    for (const m of html.matchAll(/<link[^>]+rel=["']stylesheet["'][^>]+href=["']([^"']+)["']/gi)) {
      if (!/^https?:/i.test(m[1])) linkedSheets.push(m[1]);
    }
    for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) {
      const facts = extractCssFacts(m[1]);
      Object.assign(tokens, facts.tokens);
      facts.hexes.forEach(h => approvedHexes.add(h));
      facts.classes.forEach(c => primitiveClasses.add(c));
      facts.fonts.forEach(f => approvedFonts.add(f));
    }
  }

  const lockData = {
    schema: 'nibbo.lock/v2',
    lockedAt: new Date().toISOString(),
    entry,
    stylesheets: linkedSheets.length ? linkedSheets : stylesheets.slice(0, 6),
    tokenVars: tokens,
    approvedHexes: [...approvedHexes].sort(),
    approvedFonts: [...approvedFonts].sort(),
    primitiveClasses: [...primitiveClasses].sort(),
  };

  await writeFile(path.join(nibboDir, 'lock.json'), JSON.stringify(lockData, null, 2) + '\n', 'utf8');

  const primitivesMd = lang === 'zh'
    ? `# 已锁定设计原语清单（新增任何页面前必读）

> 自动锁定自 \`${entry}\`（${lockData.lockedAt}）。
> 后续新增页面（定价页、详情页、团购页、手机端等）必须直接复用以下样式表、Token 与类名，禁止发明越界色值、新字体或不同风格的顶栏。

## 1. 必须引入的共享样式表
${(lockData.stylesheets.length ? lockData.stylesheets : ['.nibbo/tokens.css']).map(s => `- \`${s}\``).join('\n')}

## 2. 已锁定设计变量（\`--nb-*\`）
${Object.entries(tokens).map(([k, v]) => `- \`${k}: ${v}\``).join('\n') || '-（参见 .nibbo/tokens.css）'}

## 3. 已批准调色板（越界将触发 drift-check 报错）
${lockData.approvedHexes.length ? lockData.approvedHexes.map(h => `\`${h}\``).join(' · ') : '（待补充）'}

## 4. 已锁定可复用组件类名
${lockData.primitiveClasses.length ? lockData.primitiveClasses.map(c => `\`.${c}\``).join(', ') : '（复用主样式表既有类名）'}

## 5. 多轮迭代提交前门禁
写完新页面后运行：
\`\`\`bash
npx -y nibbo-cli@latest drift-check <新页面路径>
\`\`\`
`
    : `# Locked Design Primitives (Read Before Adding Any New Page)

> Auto-locked from \`${entry}\` at ${lockData.lockedAt}.
> Every subsequent page MUST reuse these stylesheets, tokens, and primitive classes. Never invent off-palette hexes, new font families, or a different header.

## 1. Required Stylesheets
${(lockData.stylesheets.length ? lockData.stylesheets : ['.nibbo/tokens.css']).map(s => `- \`${s}\``).join('\n')}

## 2. Locked Tokens (\`--nb-*\`)
${Object.entries(tokens).map(([k, v]) => `- \`${k}: ${v}\``).join('\n') || '- (See .nibbo/tokens.css)'}

## 3. Approved Palette Hexes
${lockData.approvedHexes.length ? lockData.approvedHexes.map(h => `\`${h}\``).join(' · ') : '(none)'}

## 4. Locked Reusable Classes
${lockData.primitiveClasses.length ? lockData.primitiveClasses.map(c => `\`.${c}\``).join(', ') : '(reuse shared stylesheet)'}

## 5. Pre-Ship Drift Gate
Run after every new page or edit:
\`\`\`bash
npx -y nibbo-cli@latest drift-check <new-page-path>
\`\`\`
`;

  await writeFile(path.join(nibboDir, 'primitives.md'), primitivesMd, 'utf8');
  return lockData;
}

export async function driftCheckProject(cwd, { target = '' } = {}) {
  const lockPath = path.join(cwd, '.nibbo', 'lock.json');
  if (!(await exists(lockPath))) {
    return {
      passed: false,
      missingLock: true,
      passes: [],
      issues: [{ severity: 'error', check: 'lock', detail: 'Missing .nibbo/lock.json. Run `npx nibbo-cli lock` after approving Round 1 first.' }],
    };
  }
  const lock = JSON.parse(await readFile(lockPath, 'utf8'));
  const approvedSet = new Set((lock.approvedHexes || []).map(normalizeHex));

  let filesToCheck = [];
  if (target) {
    const resolved = path.resolve(cwd, target);
    if (!(await exists(resolved))) {
      return {
        passed: false,
        passes: [],
        issues: [{ severity: 'error', check: 'target', detail: `Target file not found: ${target}` }],
      };
    }
    filesToCheck = [resolved];
  } else {
    filesToCheck = await walkFiles(cwd, PAGE_EXTS);
  }

  const passes = [];
  const issues = [];

  for (const file of filesToCheck) {
    const rel = path.relative(cwd, file).replace(/\\/g, '/');
    const src = await readFile(file, 'utf8');
    const isHtml = /\.html?$/i.test(file);

    // 1. Off-palette hex check
    if (approvedSet.size > 0) {
      const foundHexes = extractInlineStyleHexes(src);
      const rogue = foundHexes.filter(h => !approvedSet.has(h));
      if (rogue.length) {
        issues.push({ severity: 'error', file: rel, check: 'palette', detail: `Off-palette hex colors: ${rogue.join(', ')}` });
      } else {
        passes.push(`${rel}: palette 0 off-palette hexes`);
      }
    }

    // 2. Stylesheet reuse check (for full HTML pages)
    if (isHtml && /<html/i.test(src) && Array.isArray(lock.stylesheets) && lock.stylesheets.length) {
      const missingSheets = lock.stylesheets
        .filter(s => s && !/^https?:/i.test(s))
        .filter(s => !src.includes(path.basename(s)));
      if (missingSheets.length) {
        issues.push({ severity: 'error', file: rel, check: 'stylesheet', detail: `Missing locked stylesheet(s): ${missingSheets.join(', ')}` });
      } else {
        passes.push(`${rel}: reuses locked stylesheets`);
      }
    }

    // 3. Shared landmarks check on full HTML pages
    if (isHtml && /<body/i.test(src)) {
      const hasHeader = /<header\b/i.test(src);
      const hasFooter = /<footer\b/i.test(src);
      if (!hasHeader || !hasFooter) {
        issues.push({ severity: 'error', file: rel, check: 'landmarks', detail: `Missing shared <header> or <footer> (header=${hasHeader}, footer=${hasFooter})` });
      } else {
        passes.push(`${rel}: shared <header> & <footer> present`);
      }
    }

    // 4. 100vw overflow hazard check
    const lines = src.split(/\r?\n/);
    const has100vw = lines.some(l => !/nibbo-ignore/i.test(l) && /\b100vw\b/.test(l));
    if (has100vw) {
      issues.push({ severity: 'error', file: rel, check: 'layout-overflow', detail: 'Avoid `100vw` (causes horizontal scrollbar overflow); use `100%` or `100dvw`.' });
    }

    // 5. Anti-AI-cliché copy check
    const visibleText = src
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ');
    const foundCliches = [];
    for (const re of AI_CLICHE_PATTERNS) {
      const m = visibleText.match(re);
      if (m) foundCliches.push(...m.slice(0, 2));
    }
    if (foundCliches.length) {
      issues.push({ severity: 'error', file: rel, check: 'copy-cliche', detail: `Banned AI cliché phrase(s): ${[...new Set(foundCliches)].join(', ')}` });
    } else {
      passes.push(`${rel}: 0 banned AI clichés`);
    }
  }

  return {
    passed: issues.filter(i => i.severity === 'error').length === 0,
    filesChecked: filesToCheck.length,
    passes,
    issues,
  };
}
