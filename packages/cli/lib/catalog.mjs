// Dynamic Live Catalog Loader & Universal Style Bundle Builder for `nibbo-cli`.
// Zero external dependencies. Fetches `https://nibbo.jinglan.org/catalog.json` with ETag + TTL cache,
// and falls back seamlessly to the bundled offline snapshot (`catalog-fallback.json`).
// Adding new websites/apps to the website auto-syncs to every installed CLI with ZERO npm republish!
import { readFileSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildTokens, toCssVars, NS } from './tokens.mjs';
import { buildMobileContract } from './mobile.mjs';
import { compileDesignMd } from './design-md.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FALLBACK_PATH = path.join(__dirname, 'catalog-fallback.json');
const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

let cachedBundled = null;

export function getBundledCatalog() {
  if (!cachedBundled) {
    cachedBundled = JSON.parse(readFileSync(FALLBACK_PATH, 'utf8'));
  }
  return cachedBundled;
}

export function defaultCatalogCachePath() {
  if (process.env.NIBBO_CATALOG_CACHE) return path.resolve(process.env.NIBBO_CATALOG_CACHE);
  return path.join(os.homedir(), '.nibbo', 'catalog-cache.json');
}

export const FREE_UNIVERSAL_IDS = Object.freeze([
  'brand-apple',
  'brand-linear',
  'brand-stripe',
  'brand-airbnb',
  'brand-claude',
  'brand-vercel',
  'winter-holiday',
]);
const FREE_UNIVERSAL_SET = new Set([...FREE_UNIVERSAL_IDS, 'bencho']);

export function hasUnlockedSystemSpec(sys) {
  return Boolean(
    sys &&
      typeof sys === 'object' &&
      !sys.locked &&
      sys.bg &&
      sys.surface &&
      sys.ink &&
      sys.ink2 &&
      sys.border &&
      sys.accent &&
      sys.onAccent &&
      sys.typography?.display &&
      sys.typography?.body &&
      sys.typography?.mono
  );
}

export function isSystemFree(systemOrId, catalog = null) {
  if (!systemOrId) return false;
  if (typeof systemOrId === 'string') {
    const clean = systemOrId.trim().toLowerCase();
    if (FREE_UNIVERSAL_SET.has(clean)) return true;
    const found = findSystemInCatalog(catalog, clean);
    return Boolean(found && found.tier === 'free' && hasUnlockedSystemSpec(found));
  }
  const clean = String(systemOrId.id || '').trim().toLowerCase();
  if (FREE_UNIVERSAL_SET.has(clean)) return true;
  if (systemOrId.tier === 'pro' || systemOrId.locked === true) return false;
  return systemOrId.tier === 'free' && hasUnlockedSystemSpec(systemOrId);
}

export function formatProGateMessage(label, styleId = '', lang = 'zh') {
  const pricingUrl = 'https://nibbo.jinglan.org/#pricing';
  const freeList = FREE_UNIVERSAL_IDS.join(', ');
  if (lang === 'en') {
    return [
      `"${label}" is a Nibbo Pro original commercial design system (51 Pro systems = 31 commercial websites + 20 4-screen mobile apps).`,
      `Upgrade (Early-Bird Lifetime Pro: $19.9 / ¥99 one-time, regular $49 / ¥299, zero subscriptions): ${pricingUrl}`,
      `Already upgraded? Run \`npx nibbo-cli login\` (or set NIBBO_TOKEN) to authenticate with your verified Pro account.`,
      `Free without login (7 systems): ${freeList} — e.g. \`npx nibbo-cli init --style brand-apple\`.`,
    ].join('\n');
  }
  return [
    `「${label}」属于 Nibbo Pro 原创商用设计系统（共 51 套原创商用 Pro：31 套商业网站 + 20 套 4 屏移动 App）。`,
    `解锁方式：前往 ${pricingUrl} 早鸟一次买断终身 Pro（¥99 / $19.9，原价 ¥299 / $49，零订阅永久更新）。`,
    `已开通 Pro？请先运行 \`npx nibbo-cli login\`（或配置环境变量 NIBBO_TOKEN）完成服务端验证。`,
    `免登直接可用的 7 套免费风格：${freeList}（例如运行 \`npx nibbo-cli init --style brand-apple\`）。`,
  ].join('\n');
}

function isValidCatalog(data) {
  return Boolean(
    data &&
      typeof data === 'object' &&
      Array.isArray(data.systems) &&
      data.systems.length > 0 &&
      data.systems.every(s => {
        if (!s || typeof s.id !== 'string') return false;
        // Free unlocked systems must carry palette fields; locked Pro previews only need id & preview metadata
        if (s.tier === 'free' && !s.locked) return Boolean(s.bg && s.ink && s.accent);
        return true;
      })
  );
}

async function readDiskCache(cachePath) {
  try {
    const raw = JSON.parse(await readFile(cachePath, 'utf8'));
    if (raw && isValidCatalog(raw.catalog)) {
      return raw;
    }
  } catch {}
  return null;
}

async function writeDiskCache(cachePath, record) {
  try {
    await mkdir(path.dirname(cachePath), { recursive: true, mode: 0o700 });
    await writeFile(cachePath, JSON.stringify(record) + '\n', { mode: 0o600 });
  } catch {}
}

/**
 * Load the latest Nibbo design catalog with automatic live sync & offline resilience.
 * Priority: fresh disk cache (within TTL) -> live `catalog.json` (with ETag) -> stale disk cache -> bundled fallback.
 */
export async function loadCatalog({
  apiBase = process.env.NIBBO_API_BASE || 'https://nibbo.jinglan.org',
  cachePath = defaultCatalogCachePath(),
  offline = false,
  refresh = false,
  ttlMs = DEFAULT_CACHE_TTL_MS,
  timeoutMs = 3000,
  fetchImpl = globalThis.fetch,
} = {}) {
  const base = String(apiBase || 'https://nibbo.jinglan.org').replace(/\/+$/, '');
  const bundled = getBundledCatalog();
  const disk = await readDiskCache(cachePath);
  const now = Date.now();

  const diskNotBehindBundled = Boolean(
    disk &&
      disk.apiBase === base &&
      Array.isArray(disk.catalog?.systems) &&
      disk.catalog.systems.length >= bundled.systems.length
  );

  const diskFresh = Boolean(
    diskNotBehindBundled &&
      typeof disk.fetchedAtMs === 'number' &&
      now - disk.fetchedAtMs < ttlMs
  );

  if (offline) {
    if (diskNotBehindBundled) {
      return {
        catalog: disk.catalog,
        source: 'cache',
        revision: disk.catalog.revision || 'cached',
        fetchedAt: disk.fetchedAt || null,
        apiBase: base,
      };
    }
    return {
      catalog: bundled,
      source: 'bundled',
      revision: bundled.revision || 'bundled',
      fetchedAt: null,
      apiBase: base,
    };
  }

  if (!refresh && diskFresh) {
    return {
      catalog: disk.catalog,
      source: 'cache',
      revision: disk.catalog.revision || 'cached',
      fetchedAt: disk.fetchedAt || null,
      apiBase: base,
    };
  }

  // Attempt live sync from `${base}/catalog.json`
  if (typeof fetchImpl === 'function') {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const headers = {
        Accept: 'application/json',
        'User-Agent': 'nibbo-cli/catalog-sync',
      };
      if (!refresh && disk && disk.apiBase === base && disk.etag) {
        headers['If-None-Match'] = disk.etag;
      }
      const res = await fetchImpl(`${base}/catalog.json`, {
        headers,
        signal: controller.signal,
      });

      if (res.status === 304 && disk && isValidCatalog(disk.catalog)) {
        const updated = {
          ...disk,
          fetchedAtMs: now,
          fetchedAt: new Date(now).toISOString(),
        };
        await writeDiskCache(cachePath, updated);
        return {
          catalog: disk.catalog,
          source: 'live',
          notModified: true,
          revision: disk.catalog.revision || 'live',
          fetchedAt: updated.fetchedAt,
          apiBase: base,
        };
      }

      if (res.ok) {
        const data = await res.json();
        if (isValidCatalog(data)) {
          const record = {
            apiBase: base,
            etag: res.headers?.get?.('etag') || null,
            fetchedAtMs: now,
            fetchedAt: new Date(now).toISOString(),
            catalog: data,
          };
          await writeDiskCache(cachePath, record);
          return {
            catalog: data,
            source: 'live',
            revision: data.revision || 'live',
            fetchedAt: record.fetchedAt,
            apiBase: base,
          };
        }
      }
    } catch {
      // Network failure or timeout: fall through seamlessly to cache or bundled fallback
    } finally {
      clearTimeout(timer);
    }
  }

  if (diskNotBehindBundled) {
    return {
      catalog: disk.catalog,
      source: 'cache',
      stale: true,
      revision: disk.catalog.revision || 'cached',
      fetchedAt: disk.fetchedAt || null,
      apiBase: base,
    };
  }

  return {
    catalog: bundled,
    source: 'bundled',
    revision: bundled.revision || 'bundled',
    fetchedAt: null,
    apiBase: base,
  };
}

export function resolveSiteOrigin(catalog, apiBase = '') {
  const raw = apiBase || catalog?.siteOrigin || 'https://nibbo.jinglan.org';
  return String(raw).replace(/\/+$/, '');
}

export function resolveSystemUrls(system, siteOrigin = 'https://nibbo.jinglan.org') {
  const origin = String(siteOrigin || 'https://nibbo.jinglan.org').replace(/\/+$/, '');
  const toAbs = p => {
    if (!p) return '';
    if (/^https?:\/\//i.test(p)) return p;
    return `${origin}${p.startsWith('/') ? p : `/${p}`}`;
  };
  return {
    liveDemoUrl: toAbs(system.liveDemoPath || (system.kind === 'web' ? `/showcase/${system.id}/` : `/systems/${system.id}/app.html`)),
    previewUrl: {
      zh: toAbs(system.previewPath?.zh || ''),
      en: toAbs(system.previewPath?.en || system.previewPath?.zh || ''),
    },
  };
}

export function findSystemInCatalog(catalog, styleId) {
  const id = String(styleId || '').trim().toLowerCase();
  if (!id || !catalog?.systems) return null;
  return catalog.systems.find(s => s.id.toLowerCase() === id) || null;
}

/** tokens.css and DESIGN.md must declare the same `:root`, or `nibbo check` rejects pages built from the contract. */
function rootBlockOf(designMd) {
  return designMd.match(/```css\n(:root \{[\s\S]*?\n\})/)?.[1] || null;
}

/**
 * Generate a complete, ready-to-build `.nibbo/` contract bundle for ANY system in `catalog.json`.
 * Shared by `nibbo init`, `nibbo add`, `/api/registry`, and `/mcp` so every new template
 * added to `catalog.json` immediately works across all clients.
 */
export function buildUniversalStyleBundle(
  system,
  catalog,
  {
    lang = 'zh',
    productName = '',
    accent = '',
    motionIds = [],
    packId = '',
    siteOrigin = 'https://nibbo.jinglan.org',
  } = {}
) {
  if (!hasUnlockedSystemSpec(system)) {
    const label = system?.name ? `${system.name.zh || system.id} (${system.id})` : String(system?.id || 'Pro style');
    throw new Error(formatProGateMessage(label, system?.id || '', lang));
  }
  const zh = lang !== 'en';
  const origin = resolveSiteOrigin(catalog, siteOrigin);
  const urls = resolveSystemUrls(system, origin);
  const finalAccent = accent || system.accent;
  const ds = system.designSpec || null;
  const rPx = system.defaultRadius === 'sharp' ? 4 : system.defaultRadius === 'soft' ? 20 : 12;
  const bCss = system.defaultRadius === 'sharp' ? '6px' : system.defaultRadius === 'soft' ? '9999px' : '10px';
  const title = productName || (zh ? system.name.zh : system.name.en);

  const chosenMotionIds = motionIds.length ? motionIds : system.recommendedMotionIds || [];
  const chosenMotions = (catalog?.motionPresets || []).filter(m => chosenMotionIds.includes(m.id));
  const chosenPack = (catalog?.artPacks || []).find(p => p.id === (packId || system.recommendedPackId)) || null;

  const fallbackCssVars = [
    `/* Nibbo Universal Design System · ${system.name.zh} (${system.id}) */`,
    `:root {`,
    `  --nb-bg: ${system.bg};`,
    `  --nb-surface: ${system.surface};`,
    `  --nb-ink: ${system.ink};`,
    `  --nb-ink-muted: ${system.ink2};`,
    `  --nb-accent: ${finalAccent};`,
    `  --nb-accent-ink: ${system.onAccent};`,
    `  --nb-border: ${system.border};`,
    `  --nb-radius-sm: ${Math.max(2, Math.round(rPx / 2))}px;`,
    `  --nb-radius-md: ${rPx}px;`,
    `  --nb-radius-lg: ${Math.round(rPx * 1.4)}px;`,
    `  --nb-radius-btn: ${bCss};`,
    `  --nb-font-display: ${system.typography.display};`,
    `  --nb-font-body: ${system.typography.body};`,
    `  --nb-font-mono: ${system.typography.mono};`,
    `}`,
  ].join('\n');

  const designMd = compileDesignMd({
    id: system.id,
    title: ds?.title && !productName ? ds.title : [productName, `${system.name.zh} / ${system.name.en}`].filter(Boolean).join(' · '),
    mode: ds?.mode || (system.dark ? 'dark' : 'light'),
    modeNote: ds?.modeNote,
    thesis: ds?.thesis || `${system.name.zh} (${system.name.en}) — ${zh ? system.desc.zh : system.desc.en}`,
    temperature: ds?.temperature,
    density: ds?.density,
    signatureCue: ds?.signatureCue || (zh ? system.tagline.zh : system.tagline.en),
    navHeight: ds?.navHeight,
    liveSpecimenUrl: urls.liveDemoUrl,
    sourceBanner: ds?.sourceBanner,
    anchors: ds?.anchors,
    pageImages: ds?.pageImages,
    palette: {
      canvas: system.bg,
      surface: system.surface,
      ink: system.ink,
      muted: system.ink2,
      border: system.border,
      accent: finalAccent,
      onAccent: system.onAccent,
      contrastBg: ds?.contrastBg,
      contrastElevated: ds?.contrastElevated,
      onContrast: ds?.onContrast,
      onContrastMuted: ds?.onContrastMuted,
      accentHover: finalAccent === system.accent ? ds?.accentHover : undefined,
      linkAccessible: finalAccent === system.accent ? ds?.linkAccessible : undefined,
    },
    pigments: ds?.pigments,
    typography: {
      display: system.typography.display,
      body: system.typography.body,
      mono: system.typography.mono,
      scaleNote: ds?.scaleNote,
    },
    radii: ds?.radii || {
      card: `${rPx}px`,
      button: bCss,
    },
    typeScale: ds?.typeScale,
    layout: ds?.layout,
    button: ds?.button,
    borderWidth: ds?.borderWidth,
    shadows: ds?.shadows,
    screens: ds?.screens,
    inkCta: ds?.inkCta,
    elevationNote: ds?.elevationNote,
    bandRhythm: ds?.bandRhythm,
    visualMedium: ds?.visualMedium || (chosenPack
      ? [
          `- **Visual Art Direction Pack**: ${chosenPack.name.zh} / ${chosenPack.name.en} (\`${chosenPack.id}\`) — ${zh ? chosenPack.visualSignature.zh : chosenPack.visualSignature.en}`,
        ]
      : undefined),
    livingMechanics: ds?.livingMechanics,
    signatureComponents: ds?.signatureComponents,
    motion: ds?.motion,
    extraCss: ds?.extraCss,
    motionRecipes: chosenMotions.map(
      m => `${m.name.zh} / ${m.name.en} (\`${m.id}\`, ${m.timing}): ${zh ? m.desc.zh : m.desc.en}`
    ),
    dos: ds?.dos,
    donts: ds?.donts,
    legalNotice: ds?.legalNotice,
  });

  const rootBlock = ds ? rootBlockOf(designMd) : null;
  const baseCssVars = rootBlock
    ? `/* Nibbo Universal Design System · ${system.name.zh} (${system.id}) */\n${rootBlock}`
    : fallbackCssVars;

  const syntheticStyle = {
    id: system.id,
    name: system.name,
    tier: system.tier === 'pro' ? 'pro' : 'free',
    category: system.category || 'utility',
    palette: {
      bg: system.bg,
      surface: system.surface,
      ink: system.ink,
      muted: system.ink2,
      accent: finalAccent,
      accentInk: system.onAccent,
      border: system.border,
    },
    typography: {
      display: system.typography.display,
      body: system.typography.body,
      mono: system.typography.mono,
      cjkDisplay: '"Noto Serif SC", "Noto Sans SC", sans-serif',
      cjkBody: '"Noto Sans SC", sans-serif',
    },
    tokensCss: baseCssVars,
  };

  const tokenDoc = buildTokens(syntheticStyle);
  tokenDoc.$schema = 'https://tr.designtokens.org/format/';
  tokenDoc.$extensions[NS].universal = {
    id: system.id,
    kind: system.kind,
    specimen: system.specimen,
    liveDemoUrl: urls.liveDemoUrl,
    motionPresets: chosenMotions.map(m => m.id),
    artPack: chosenPack?.id || null,
  };

  const tokensJson = JSON.stringify(tokenDoc, null, 2) + '\n';
  const tokensCss = `${baseCssVars}\n\n${toCssVars(tokenDoc, baseCssVars)}\n`;

  const briefMd = zh
    ? [
        `# ${title} · 产品定位（Brief）`,
        '',
        `- **选定通用风格**：${system.name.zh}（\`${system.id}\`，实景参考：${urls.liveDemoUrl}）`,
        `- **风格定位**：${system.desc.zh}`,
        `- **首屏核心证明**：${system.tagline.zh}`,
        '- **写作红线**：说人话与具体事实，禁止出现「赋能 / 全链路 / 一站式 / 封神 / 炸裂 / 其实不是…而是…」等营销空词。',
        '',
        '> 提示：把你的业务目标用户、核心痛点与首屏主按钮补全在这里，或运行 `npx -y nibbo-cli@latest flow` 用可视化界面微调并一键落盘。',
      ].join('\n') + '\n'
    : [
        `# ${title} · Product Brief`,
        '',
        `- **Selected Universal System**: ${system.name.en} (\`${system.id}\`, live specimen: ${urls.liveDemoUrl})`,
        `- **Positioning**: ${system.desc.en}`,
        `- **Hero Visual Proof**: ${system.tagline.en}`,
        '- **Copy Redlines**: Concrete facts and plain language only; zero buzzwords ("Supercharge", "Revolutionize", "Seamless", "Game-changer").',
        '',
        '> Tip: Customize target buyer, core workaround, and single CTA here, or run `npx -y nibbo-cli@latest flow` for the local visual studio.',
      ].join('\n') + '\n';

  const storyMd = zh
    ? [
        `# ${title} · 语气与叙事边界`,
        '',
        `- **品牌声线**：贴合「${system.name.zh}」克制、具体、有质感的产品叙述，不喊口号、不堆形容词。`,
        '- **摘掉 Logo 检验**：把产品名换成竞品名后如果依然成立，说明这句话太空洞，必须改成具体场景、数字或可见证据。',
        '- **中英双语规范**：中文自然利落，英文地道简洁，所有界面交互在切语言时零刷新同步。',
      ].join('\n') + '\n'
    : [
        `# ${title} · Voice & Copy Guardrails`,
        '',
        `- **Brand Voice**: Matches "${system.name.en}" — direct, tactile, concrete, never hype-driven.`,
        '- **Logo-Swap Test**: If a headline works for any generic competitor, rewrite it around a concrete workflow, metric, or visual proof.',
        '- **Bilingual Parity**: Keep ZH and EN concise, idiomatic, and synced without layout breaks.',
      ].join('\n') + '\n';

  const mobileMd = buildMobileContract(syntheticStyle, tokenDoc, lang);

  const auditMd = zh
    ? [
        `# ${title} · 交付前验收清单`,
        '',
        '- [ ] 所有颜色、圆角与字体均引用 `.nibbo/tokens.css`（0 处 `!important`，0 处规范外色值）',
        '- [ ] 桌面 `1440px` 与手机 `390px` 均 `0px` 横向溢出、无破损图片、无 JS 报错',
        '- [ ] 正文/底色与按钮字色/强调色均满足 WCAG AA `>= 4.5:1`',
        '- [ ] 交互触控热区 `>= 44px`，输入框 `>= 16px`，动效包裹在 `@media (prefers-reduced-motion: no-preference)` 内',
        '- [ ] 已通过 `npx -y nibbo-cli@latest check --mobile --slop` 并执行 `npx -y nibbo-cli@latest lock --entry index.html`',
      ].join('\n') + '\n'
    : [
        `# ${title} · Pre-Ship Audit Checklist`,
        '',
        '- [ ] All colors, radii, and fonts reference `.nibbo/tokens.css` (0 `!important`, 0 off-palette hexes)',
        '- [ ] `1440px` desktop and `390px` mobile render with `0px` horizontal overflow, 0 broken images, 0 JS errors',
        '- [ ] Body/canvas and button/accent pass WCAG AA `>= 4.5:1`',
        '- [ ] Touch targets `>= 44px`, inputs `>= 16px`, animations gated by `@media (prefers-reduced-motion: no-preference)`',
        '- [ ] Passed `npx -y nibbo-cli@latest check --mobile --slop` and locked via `npx -y nibbo-cli@latest lock --entry index.html`',
      ].join('\n') + '\n';

  return {
    styleId: system.id,
    system,
    urls,
    files: {
      'brief.md': briefMd,
      'DESIGN.md': designMd,
      'taste.md': designMd,
      'story.md': storyMd,
      'mobile.md': mobileMd,
      'tokens.json': tokensJson,
      'tokens.css': tokensCss,
      'audit.md': auditMd,
    },
  };
}
