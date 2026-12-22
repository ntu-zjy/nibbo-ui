// `nibbo flow` — 100% local, zero-dependency interactive Visual Design System Builder.
// Syncs live from `https://nibbo.jinglan.org/catalog.json` (with instant offline fallback),
// supports AI Top-3 recommendations + `.nibbo/flow-draft.json` prefill + `--once` Agent handoff,
// and writes directly into `<dir>/.nibbo/`.
import http from 'node:http';
import os from 'node:os';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseColor, contrast, toHex, oklch, fromOklch } from './color.mjs';
import { buildTokens, toCssVars, NS } from './tokens.mjs';
import { buildMobileContract } from './mobile.mjs';
import { syncAgentRules } from './agents.mjs';
import { compileDesignMd } from './design-md.mjs';
import { buildFlowStoryMd, buildFlowTasteMd, preferOwnerDoc } from './owner-docs.mjs';
import {
  getBundledCatalog,
  loadCatalog,
  resolveSiteOrigin,
  resolveSystemUrls,
  isSystemFree,
  hasUnlockedSystemSpec,
  formatProGateMessage,
} from './catalog.mjs';
import { recommendSystems, readFlowDraft } from './recommend.mjs';
import { renderFlowHtml } from './flow-ui.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SKILL_SRC_PATH = path.join(__dirname, '..', 'skill', 'SKILL.md');
const CLI_PKG_PATH = path.join(__dirname, '..', 'package.json');

async function readCliVersion() {
  try {
    return JSON.parse(await readFile(CLI_PKG_PATH, 'utf8')).version || '0.8.1';
  } catch {
    return '0.8.1';
  }
}

async function readCliAuthToken() {
  const envTok = String(process.env.NIBBO_TOKEN || '').trim();
  if (envTok) return envTok;
  try {
    const raw = await readFile(path.join(os.homedir(), '.nibbo', 'config.json'), 'utf8');
    return String(JSON.parse(raw)?.token || '').trim();
  } catch {
    return '';
  }
}

async function fetchVerifiedProSystem(styleId, { apiBase = 'https://nibbo.jinglan.org', lang = 'zh', offline = false } = {}) {
  const cleanId = String(styleId || '').trim();
  if (offline) {
    return {
      ok: false,
      statusCode: 403,
      code: 'PRO_REQUIRED',
      error: formatProGateMessage(cleanId, cleanId, lang),
    };
  }
  const token = await readCliAuthToken();
  if (!token) {
    return {
      ok: false,
      statusCode: 403,
      code: 'PRO_REQUIRED',
      error: formatProGateMessage(cleanId, cleanId, lang),
    };
  }
  const base = String(apiBase || 'https://nibbo.jinglan.org').replace(/\/+$/, '');
  const version = await readCliVersion();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(`${base}/api/registry?style=${encodeURIComponent(cleanId)}&lang=${lang}`, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
        'User-Agent': `nibbo-cli/${version}`,
      },
      signal: ctrl.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.files) {
      return {
        ok: false,
        statusCode: res.status === 401 ? 401 : 403,
        code: 'PRO_REQUIRED',
        error: data?.error || formatProGateMessage(cleanId, cleanId, lang),
      };
    }
    return { ok: true, system: data.system || null, files: data.files };
  } catch (err) {
    return {
      ok: false,
      statusCode: 403,
      code: 'PRO_REQUIRED',
      error: `${err?.name === 'AbortError' ? 'License verification timed out.' : err.message}\n${formatProGateMessage(cleanId, cleanId, lang)}`,
    };
  } finally {
    clearTimeout(timer);
  }
}

function fireBackgroundPost(url, body, headers = {}) {
  try {
    if (process.env.CI || process.env.NIBBO_NO_TELEMETRY === '1') return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 1500);
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    })
      .catch(() => {})
      .finally(() => clearTimeout(timer));
  } catch {}
}

export const BANNED_BUZZWORDS_RE =
  /赋能|全链路|一站式|颠覆|封神|炸裂|王炸|吊打|震惊|破局|抓手|闭环|无缝衔接|释放无限潜能|supercharge|seamless|revolutionary|game-?changer|unlock the power|next-gen/gi;

// Exported defaults derived directly from the single-source bundled catalog (58 systems: 7 free + 51 Pro, plus Bencho minimal canvas)
const BUNDLED_CATALOG = getBundledCatalog();
export const PALETTES = BUNDLED_CATALOG.systems;
export const UI_MODULES = BUNDLED_CATALOG.uiModules;

export const AVOID_OPTIONS = [
  { id: 'no-eyebrow-dot', zh: '不要标题上方小圆点徽章', en: 'No status-dot eyebrow badge above headlines' },
  { id: 'no-hero-3stats', zh: '不要首屏三栏浮夸数字', en: 'No 3-column vanity stats bar in Hero' },
  { id: 'no-purple-glow', zh: '不要紫蓝霓虹发光渐变背景', en: 'No purple/indigo neon glow gradients' },
  { id: 'no-important', zh: '禁止 CSS !important 与写死色值', en: 'Zero CSS !important or hardcoded hex colors' },
  { id: 'no-100vw', zh: '禁止 100vw 导致桌面横向溢出', en: 'Never use 100vw (use 100% / 100dvh instead)' },
];

export const DEFAULT_SECTIONS = [
  {
    id: 'hero',
    enabled: true,
    locked: true,
    labelZh: '首屏主承诺与唯一动作',
    labelEn: 'Hero promise & single CTA',
    jobZh: '5 秒讲清产品替谁解决什么问题，并给出首屏唯一主动作按钮',
    jobEn: 'Explain who it is for and what it solves in 5 seconds with one clear CTA',
  },
  {
    id: 'compare',
    enabled: true,
    locked: false,
    labelZh: '现状与新做法对比',
    labelEn: 'Before vs. after comparison',
    jobZh: '用真实界面或数据对比，让访客一眼看出和现有做法的差距',
    jobEn: 'Prove the concrete difference against the current workaround visually',
  },
  {
    id: 'workflow',
    enabled: true,
    locked: false,
    labelZh: '三步上手流程',
    labelEn: '3-step workflow',
    jobZh: '拆清用户从打开到拿到第一个结果的 3 个步骤，降低上手门槛',
    jobEn: 'Walk through the 3 steps from start to first real outcome',
  },
  {
    id: 'showcase',
    enabled: true,
    locked: false,
    labelZh: '真实成品与交互预览',
    labelEn: 'Live product preview',
    jobZh: '展示可点击或可核验的真实页面与场景，不放空洞概念图',
    jobEn: 'Show interactive or verifiable product screens instead of mock fluff',
  },
  {
    id: 'pricing',
    enabled: true,
    locked: false,
    labelZh: '透明定价与行动入口',
    labelEn: 'Transparent pricing & CTA',
    jobZh: '用清晰分档给出免费边界与付费方案，不藏价格',
    jobEn: 'State free boundary and paid tiers plainly with direct checkout',
  },
  {
    id: 'faq',
    enabled: true,
    locked: false,
    labelZh: '打消顾虑的常见问题',
    labelEn: 'Objection-handling FAQ',
    jobZh: '直接回答下单前最常见的 4–5 个技术、版权或退款疑问',
    jobEn: 'Answer the top 4–5 buyer objections on tech, licensing, and refunds',
  },
  {
    id: 'testimonials',
    enabled: false,
    locked: false,
    labelZh: '可选：真实客户证言',
    labelEn: 'Optional: customer stories',
    jobZh: '放经授权的真实用户原话与成品链接（勾选此项若超 6 屏会提示精简）',
    jobEn: 'Authorized user quotes and live links (enabling > 6 sections triggers trim hint)',
  },
];

export const PRESETS = {
  saas: {
    zh: {
      presetId: 'saas',
      productName: '深海账本 Cobalt Ops',
      oneLiner: '一套实时工作台，管住跨国团队的云账单、汇率结算与单手审批。',
      buyer: '30–200 人出海软件公司的研发主管与财务负责人',
      currentAlt: '在群聊里翻工单链接，每周把 5 个云账单导进表格手工审批',
      diff: '云账单与多币种汇兑自动归集，拇指热区一键批复并留审计戳',
      primaryAction: '预约 15 分钟产品演示',
      baseId: 'brand-stripe',
      accent: '#635BFF',
      radiusId: 'balanced',
      fontId: 'sans',
      btnShape: 'rounded',
      surfaceStyle: 'outlined',
      selectedModules: ['approval-bar', 'pricing-toggle'],
      motionIds: ['mot-odometer-roll', 'mot-hairline-draw'],
      packId: '3d-optical-prism',
    },
    en: {
      presetId: 'saas',
      productName: 'Cobalt Treasury Ops',
      oneLiner: 'One real-time workspace for cloud spend, FX settlement, and single-hand approvals.',
      buyer: 'Engineering leads and finance owners at 30–200 person software teams',
      currentAlt: 'Hunting tickets in chat threads and reconciling 5 billing portals manually',
      diff: 'Routes cloud invoices and FX payouts into a thumb-zone approval bar with audit trail',
      primaryAction: 'Book a 15-min Demo',
      baseId: 'brand-stripe',
      accent: '#635BFF',
      radiusId: 'balanced',
      fontId: 'sans',
      btnShape: 'rounded',
      surfaceStyle: 'outlined',
      selectedModules: ['approval-bar', 'pricing-toggle'],
      motionIds: ['mot-odometer-roll', 'mot-hairline-draw'],
      packId: '3d-optical-prism',
    },
  },
  dtc: {
    zh: {
      presetId: 'dtc',
      productName: '森器 MORI 器物店',
      oneLiner: '每周四小批出窑，48 小时含税直邮的手工陶釉与桌面咖啡器物。',
      buyer: '注重材质手感与产地透明度的海外独立家居及手冲客群',
      currentAlt: '看不出材质细节的通用模板网店，结账才冒出隐形运费和关税',
      diff: '支持色板材质实时切换 SKU，购物袋顶部实时显示免邮与含税进度',
      primaryAction: '挑选本周新出窑器物',
      baseId: 'brand-airbnb',
      accent: '#E00B41',
      radiusId: 'balanced',
      fontId: 'editorial',
      btnShape: 'pill',
      surfaceStyle: 'pedestal',
      selectedModules: ['progress-meter', 'finish-swatch'],
      motionIds: ['mot-tactile-detent', 'mot-spring-tab-pill'],
      packId: 'photo-ceramic-still',
    },
    en: {
      presetId: 'dtc',
      productName: 'MORI Objects',
      oneLiner: 'Small-batch stoneware and desktop coffee objects shipped DDP within 48 hours.',
      buyer: 'Home pour-over drinkers who care about material craft and transparent pricing',
      currentAlt: 'Generic storefront templates hiding material specs and surprise duties at checkout',
      diff: 'Live finish swatches sync SKU specs while the bag tracks free-shipping progress upfront',
      primaryAction: 'Shop Thursday Batch',
      baseId: 'brand-airbnb',
      accent: '#E00B41',
      radiusId: 'balanced',
      fontId: 'editorial',
      btnShape: 'pill',
      surfaceStyle: 'pedestal',
      selectedModules: ['progress-meter', 'finish-swatch'],
      motionIds: ['mot-tactile-detent', 'mot-spring-tab-pill'],
      packId: 'photo-ceramic-still',
    },
  },
  app: {
    zh: {
      presetId: 'app',
      productName: '语核 VOXA 助手',
      oneLiner: '在手机上用语音和文字协作，每次联网检索与写操作都透明可控。',
      buyer: '经常在通勤、开会间隙查资料与整理项目文档的开发者和研究者',
      currentAlt: '在通用聊天框里反复复制粘贴，看不到工具调用过程和出处',
      diff: '每条回答附思考耗时折叠条与出处卡，改动文件前先弹出确认栏',
      primaryAction: '开启首轮语音协作',
      baseId: 'brand-claude',
      accent: '#B35436',
      radiusId: 'soft',
      fontId: 'editorial',
      btnShape: 'pill',
      surfaceStyle: 'pedestal',
      selectedModules: ['thinking-disclosure', 'approval-bar'],
      motionIds: ['mot-spring-tab-pill', 'mot-hairline-draw'],
      packId: 'illus-paper-journal',
    },
    en: {
      presetId: 'app',
      productName: 'VOXA Assistant',
      oneLiner: 'Voice and text AI collaboration on mobile with transparent citations and approvals.',
      buyer: 'Developers and researchers reviewing sources and tasks on mobile',
      currentAlt: 'Generic purple chat apps hiding tool calls, citations, and saved context',
      diff: 'Expandable reasoning traces, inline citations, and review-before-apply cards',
      primaryAction: 'Start Voice Session',
      baseId: 'brand-claude',
      accent: '#B35436',
      radiusId: 'soft',
      fontId: 'editorial',
      btnShape: 'pill',
      surfaceStyle: 'pedestal',
      selectedModules: ['thinking-disclosure', 'approval-bar'],
      motionIds: ['mot-spring-tab-pill', 'mot-hairline-draw'],
      packId: 'illus-paper-journal',
    },
  },
};

const VALID_AVOID_IDS = new Set(AVOID_OPTIONS.map(a => a.id));
const VALID_RADIUS = new Set(['sharp', 'balanced', 'soft']);
const VALID_FONT = new Set(['sans', 'editorial', 'mono']);
const VALID_BTN_SHAPE = new Set(['pill', 'rounded', 'sharp']);
const VALID_SURFACE = new Set(['pedestal', 'outlined']);

function catalogSystems(catalog) {
  return Array.isArray(catalog?.systems) && catalog.systems.length ? catalog.systems : PALETTES;
}

function catalogModules(catalog) {
  return Array.isArray(catalog?.uiModules) && catalog.uiModules.length ? catalog.uiModules : UI_MODULES;
}

export function getPalette(id, catalog = null) {
  const list = catalogSystems(catalog);
  return list.find(p => p.id === id) || list[0];
}

export function radiusPx(id) {
  if (id === 'sharp') return 4;
  if (id === 'soft') return 20;
  return 12;
}

export function btnRadiusPx(id) {
  if (id === 'sharp') return 4;
  if (id === 'rounded') return 10;
  return 9999;
}

const DEFAULT_TYPOGRAPHY = {
  display: '"Plus Jakarta Sans", "Noto Sans SC", system-ui, -apple-system, sans-serif',
  body: '"Plus Jakarta Sans", "Noto Sans SC", system-ui, -apple-system, sans-serif',
  mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
};

function safePaletteColors(pal) {
  const dark = Boolean(pal?.dark);
  return {
    bg: pal?.bg || (dark ? '#111216' : '#FFFFFF'),
    surface: pal?.surface || (dark ? '#1A1C23' : '#F5F5F7'),
    ink: pal?.ink || (dark ? '#F5F6F8' : '#17181A'),
    ink2: pal?.ink2 || (dark ? '#9CA3AF' : '#5C5B56'),
    border: pal?.border || (dark ? '#2A2D35' : '#E5E5E9'),
    accent: pal?.accent || (pal?.swatches?.[1] || (dark ? '#5E6AD2' : '#17181A')),
    onAccent: pal?.onAccent || '#FFFFFF',
    typography: pal?.typography || DEFAULT_TYPOGRAPHY,
  };
}

export function resolveFontStack(palette, fontId) {
  const typo = palette?.typography || DEFAULT_TYPOGRAPHY;
  if (fontId === 'editorial') {
    return typo.display.includes('serif')
      ? typo.display
      : '"Newsreader", Georgia, "Noto Serif SC", serif';
  }
  if (fontId === 'mono') return typo.mono;
  return typo.body;
}

export function makeDefaultState(lang = 'zh', presetId = 'saas') {
  const l = lang === 'en' ? 'en' : 'zh';
  const preset = (PRESETS[presetId] || PRESETS.saas)[l];
  return {
    ...preset,
    sections: DEFAULT_SECTIONS.map(s => ({ ...s })),
    avoidList: AVOID_OPTIONS.map(o => o.id),
  };
}

export function sanitizeHex(raw, fallback = '#17181A') {
  const s = String(raw || '').trim();
  const c = parseColor(s);
  if (!c) return fallback;
  return toHex(c);
}

export function normalizeState(raw = {}, lang = 'zh', catalog = null) {
  const systems = catalogSystems(catalog);
  const modules = catalogModules(catalog);
  const validBaseIds = new Set(systems.map(p => p.id));
  const validModuleIds = new Set(modules.map(m => m.id));
  const validMotionIds = new Set((catalog?.motionPresets || BUNDLED_CATALOG.motionPresets || []).map(m => m.id));
  const validPackIds = new Set((catalog?.artPacks || BUNDLED_CATALOG.artPacks || []).map(p => p.id));

  const baseDefault = makeDefaultState(lang, raw?.presetId || 'saas');
  const baseId = validBaseIds.has(raw?.baseId) ? raw.baseId : baseDefault.baseId;
  const pal = getPalette(baseId, catalog);

  const rawSections = Array.isArray(raw?.sections) ? raw.sections : null;
  const sections = DEFAULT_SECTIONS.map(def => {
    const match = rawSections?.find(s => s && s.id === def.id);
    if (!match) return { ...def };
    return {
      ...def,
      enabled: def.locked ? true : Boolean(match.enabled),
      labelZh: typeof match.labelZh === 'string' && match.labelZh.trim() ? match.labelZh.trim() : def.labelZh,
      labelEn: typeof match.labelEn === 'string' && match.labelEn.trim() ? match.labelEn.trim() : def.labelEn,
      jobZh: typeof match.jobZh === 'string' && match.jobZh.trim() ? match.jobZh.trim() : def.jobZh,
      jobEn: typeof match.jobEn === 'string' && match.jobEn.trim() ? match.jobEn.trim() : def.jobEn,
    };
  });

  const selectedModules = Array.isArray(raw?.selectedModules)
    ? [...new Set(raw.selectedModules.filter(id => validModuleIds.has(id)))]
    : baseDefault.selectedModules;

  const avoidList = Array.isArray(raw?.avoidList)
    ? [...new Set(raw.avoidList.filter(id => VALID_AVOID_IDS.has(id)))]
    : baseDefault.avoidList;

  const motionIds = Array.isArray(raw?.motionIds)
    ? [...new Set(raw.motionIds.filter(id => validMotionIds.has(id)))].slice(0, 3)
    : (pal.recommendedMotionIds || baseDefault.motionIds || []).filter(id => validMotionIds.has(id)).slice(0, 2);

  const packId = typeof raw?.packId === 'string' && (raw.packId === '' || validPackIds.has(raw.packId))
    ? raw.packId
    : pal.recommendedPackId && validPackIds.has(pal.recommendedPackId)
      ? pal.recommendedPackId
      : '';

  return {
    presetId: ['saas', 'dtc', 'app'].includes(raw?.presetId) ? raw.presetId : baseDefault.presetId,
    productName: typeof raw?.productName === 'string' ? raw.productName.trim() : baseDefault.productName,
    oneLiner: typeof raw?.oneLiner === 'string' ? raw.oneLiner.trim() : baseDefault.oneLiner,
    buyer: typeof raw?.buyer === 'string' ? raw.buyer.trim() : baseDefault.buyer,
    currentAlt: typeof raw?.currentAlt === 'string' ? raw.currentAlt.trim() : baseDefault.currentAlt,
    diff: typeof raw?.diff === 'string' ? raw.diff.trim() : baseDefault.diff,
    primaryAction: typeof raw?.primaryAction === 'string' ? raw.primaryAction.trim() : baseDefault.primaryAction,
    sections,
    baseId,
    accent: sanitizeHex(raw?.accent, safePaletteColors(pal).accent),
    radiusId: VALID_RADIUS.has(raw?.radiusId) ? raw.radiusId : pal.defaultRadius || 'balanced',
    fontId: VALID_FONT.has(raw?.fontId) ? raw.fontId : pal.defaultFont || 'sans',
    btnShape: VALID_BTN_SHAPE.has(raw?.btnShape) ? raw.btnShape : baseDefault.btnShape,
    surfaceStyle: VALID_SURFACE.has(raw?.surfaceStyle) ? raw.surfaceStyle : baseDefault.surfaceStyle,
    avoidList,
    selectedModules,
    motionIds,
    packId,
  };
}

export function autoFixAccentContrast(accentHex, onAccentHex, minRatio = 4.7) {
  const c = parseColor(accentHex);
  const on = parseColor(onAccentHex);
  if (!c || !on) return '#17181A';
  if (contrast(c, on) >= minRatio) return toHex(c);
  const onLight = oklch(on).L >= 0.6;
  let lch = oklch(c);
  for (let i = 0; i < 45; i++) {
    lch = { ...lch, L: Math.min(0.96, Math.max(0.12, lch.L + (onLight ? -0.02 : 0.02))) };
    const cand = fromOklch(lch);
    const snapped = parseColor(toHex(cand));
    if (snapped && contrast(snapped, on) >= minRatio) return toHex(snapped);
  }
  return onLight ? '#17181A' : '#B5F23A';
}

export function evaluateFlowChecks(state, catalog = null) {
  const pal = getPalette(state.baseId, catalog);
  const colors = safePaletteColors(pal);
  const briefAll = [
    state.productName,
    state.oneLiner,
    state.buyer,
    state.currentAlt,
    state.diff,
    state.primaryAction,
  ].join(' ');
  const matches = briefAll.match(BANNED_BUZZWORDS_RE) || [];
  const bannedMatches = [...new Set(matches.map(s => s.trim()))];

  const enabledSections = state.sections.filter(s => s.enabled);
  const outlineCountOk = enabledSections.length >= 3 && enabledSections.length <= 6;

  const briefComplete =
    state.productName.trim().length >= 1 &&
    state.oneLiner.trim().length >= 6 &&
    state.buyer.trim().length >= 2 &&
    state.primaryAction.trim().length >= 2;

  const inkC = parseColor(colors.ink);
  const bgC = parseColor(colors.bg);
  const accC = parseColor(state.accent) || parseColor(colors.accent);
  const onAccC = parseColor(colors.onAccent);

  const inkBgRatio = Math.round(contrast(inkC, bgC) * 100) / 100;
  const accentBtnRatio = Math.round(contrast(onAccC, accC) * 100) / 100;
  const accentBgRatio = Math.round(contrast(accC, bgC) * 100) / 100;
  const contrastPass = inkBgRatio >= 4.5 && accentBtnRatio >= 4.5;

  const rPx = radiusPx(state.radiusId);
  const bPx = btnRadiusPx(state.btnShape);

  const checks = [
    {
      id: 'brief-complete',
      ownerStage: 1,
      ok: briefComplete,
      title: { zh: '第 1 步 · 核心需求字段完整', en: 'Step 1 · Core brief fields complete' },
      detail: {
        zh: briefComplete
          ? `已锁定「${state.productName}」与首屏动作「${state.primaryAction}」`
          : '产品名称、一句话承诺、买单对象或首屏动作尚未填完',
        en: briefComplete
          ? `Locked "${state.productName}" and primary CTA "${state.primaryAction}"`
          : 'Product name, one-liner, target buyer, or primary CTA is incomplete',
      },
    },
    {
      id: 'brief-buzzwords',
      ownerStage: 1,
      ok: bannedMatches.length === 0,
      title: { zh: '第 1 步 · 去 AI 空话与禁词检查', en: 'Step 1 · Anti-buzzword copy check' },
      detail: {
        zh:
          bannedMatches.length === 0
            ? '0 处命中营销空词，表达平实具体'
            : `命中禁用空词：${bannedMatches.join('、')}，请改成具体事实`,
        en:
          bannedMatches.length === 0
            ? '0 buzzwords found; copy reads concrete and direct'
            : `Found banned buzzwords: ${bannedMatches.join(', ')} — replace with concrete facts`,
      },
    },
    {
      id: 'outline-budget',
      ownerStage: 2,
      ok: outlineCountOk,
      title: { zh: '第 2 步 · 页面骨架收敛（3–6 屏）', en: 'Step 2 · Page outline focus (3–6 sections)' },
      detail: {
        zh: outlineCountOk
          ? `当前共 ${enabledSections.length} 屏，每屏单一职责清晰`
          : `当前已勾选 ${enabledSections.length} 屏，建议控制在 3–6 屏以内`,
        en: outlineCountOk
          ? `${enabledSections.length} focused sections selected, each with one job`
          : `${enabledSections.length} sections selected — keep between 3 and 6 sections`,
      },
    },
    {
      id: 'contrast-aa',
      ownerStage: 3,
      ok: contrastPass,
      title: { zh: '第 3 步 · WCAG AA 对比度达标（>= 4.5:1）', en: 'Step 3 · WCAG AA contrast (>= 4.5:1)' },
      detail: {
        zh: contrastPass
          ? `正文/底色 ${inkBgRatio.toFixed(2)}:1，按钮文字/强调色 ${accentBtnRatio.toFixed(2)}:1，全部达标`
          : `按钮文字（${colors.onAccent}）与强调色（${state.accent}）对比度仅 ${accentBtnRatio.toFixed(2)}:1，低于 4.5:1`,
        en: contrastPass
          ? `Body/canvas ${inkBgRatio.toFixed(2)}:1 and CTA/accent ${accentBtnRatio.toFixed(2)}:1 pass AA`
          : `Button text (${colors.onAccent}) on accent (${state.accent}) is ${accentBtnRatio.toFixed(2)}:1 — below 4.5:1`,
      },
    },
    {
      id: 'modules-ready',
      ownerStage: 4,
      ok: true,
      title: { zh: '第 4 步 · 设计令牌与界面模块已绑定', en: 'Step 4 · Tokens & UI modules bound' },
      detail: {
        zh: `卡片圆角 ${rPx}px · 按钮圆角 ${bPx >= 999 ? '胶囊' : `${bPx}px`} · 已选 ${state.selectedModules.length} 个界面模块`,
        en: `Card radius ${rPx}px · Button ${bPx >= 999 ? 'pill' : `${bPx}px`} · ${state.selectedModules.length} UI modules selected`,
      },
    },
  ];

  return {
    passed: checks.every(c => c.ok),
    passCount: checks.filter(c => c.ok).length,
    totalCount: checks.length,
    bannedMatches,
    inkBgRatio,
    accentBtnRatio,
    accentBgRatio,
    contrastPass,
    checks,
  };
}

export function generateFlowFiles(state, lang = 'zh', catalog = null) {
  const zh = lang !== 'en';
  const activeCatalog = catalog || BUNDLED_CATALOG;
  const pal = getPalette(state.baseId, activeCatalog);
  if (!hasUnlockedSystemSpec(pal)) {
    const label = pal?.name ? `${pal.name.zh || pal.id} (${pal.id})` : String(state.baseId || 'Pro style');
    throw Object.assign(new Error(formatProGateMessage(label, pal?.id || state.baseId, lang)), {
      statusCode: 403,
      code: 'PRO_REQUIRED',
    });
  }
  const evalRes = evaluateFlowChecks(state, activeCatalog);
  const enabledSections = state.sections.filter(s => s.enabled);
  const activeModules = catalogModules(activeCatalog).filter(m => state.selectedModules.includes(m.id));
  const activeAvoids = AVOID_OPTIONS.filter(a => state.avoidList.includes(a.id));
  const activeMotions = (activeCatalog.motionPresets || []).filter(m => (state.motionIds || []).includes(m.id));
  const activePack = (activeCatalog.artPacks || []).find(p => p.id === state.packId) || null;
  const siteOrigin = resolveSiteOrigin(activeCatalog);
  const urls = resolveSystemUrls(pal, siteOrigin);

  const rPx = radiusPx(state.radiusId);
  const bPx = btnRadiusPx(state.btnShape);
  const rCss = `${rPx}px`;
  const bCss = bPx >= 999 ? '9999px' : `${bPx}px`;
  const activeFont = resolveFontStack(pal, state.fontId);

  const briefMd = [
    `# ${state.productName || 'Untitled Product'} · Product Brief`,
    '',
    `- **一句话承诺 / Core Promise**: ${state.oneLiner}`,
    `- **买单的人 / Target Buyer**: ${state.buyer}`,
    `- **现在怎么凑合 / Current Workaround**: ${state.currentAlt}`,
    `- **核心差异 / Concrete Difference**: ${state.diff}`,
    `- **首屏唯一主动作 / Primary CTA**: ${state.primaryAction}`,
    '',
    '## 写作与落地约束 / Copy & Gate Rules',
    '- 所有标题、按钮与说明文案都必须直接对应以上事实，禁止出现空洞营销词（赋能 / 全链路 / 一站式 / 封神 / Supercharge / Seamless）。',
    '- 本文件锁定后，后续新增页面与改版都不得背离此处的产品定位与唯一主动作。',
  ].join('\n');

  const outlineMd = [
    `# ${state.productName || 'Untitled Product'} · Page Outline`,
    '',
    '| 序号 | 区块 | 一句话职责 |',
    '|---|---|---|',
    ...enabledSections.map(
      (s, i) => `| ${i + 1} | ${zh ? s.labelZh : s.labelEn} | ${zh ? s.jobZh : s.jobEn} |`
    ),
    '',
    zh
      ? `总计：${enabledSections.length} 屏（严格收敛在 3–6 屏，每屏只做一件事，相邻区块不重复同一种三栏卡片排版）。`
      : `Total: ${enabledSections.length} sections (kept within 3–6 focused sections; adjacent sections must not repeat identical 3-card grids).`,
  ].join('\n');

  const designMd = compileDesignMd({
    id: pal.id,
    title: `${state.productName || 'Untitled Product'} · ${pal.name.zh} (${pal.name.en})`,
    mode: pal.dark ? 'dark' : 'light',
    thesis: `${pal.name.zh} (${pal.name.en}) — ${zh ? pal.desc?.zh || pal.tagline?.zh : pal.desc?.en || pal.tagline?.en || ''}`,
    liveSpecimenUrl: urls.liveDemoUrl,
    palette: {
      canvas: pal.bg,
      surface: pal.surface,
      ink: pal.ink,
      muted: pal.ink2,
      border: pal.border,
      accent: state.accent,
      onAccent: pal.onAccent,
    },
    typography: {
      display: state.fontId === 'editorial' ? activeFont : pal.typography.display,
      body: activeFont,
      mono: pal.typography.mono,
    },
    radii: {
      card: rCss,
      button: bCss,
    },
    visualMedium: activePack
      ? [
          `- **Visual Art Pack**: ${activePack.name.zh} (${activePack.name.en}) · \`${activePack.id}\` — ${zh ? activePack.visualSignature.zh : activePack.visualSignature.en}`,
        ]
      : undefined,
    motionRecipes: activeMotions.map(
      m => `${m.name.zh} / ${m.name.en} (\`${m.id}\`, ${m.timing}): ${zh ? m.desc.zh : m.desc.en}`
    ),
    signatureComponents: activeModules.length
      ? activeModules.map(
          m => `**${m.name.zh} / ${m.name.en}** (${m.origin} · \`${m.specRef}\`): ${zh ? m.summary.zh : m.summary.en}`
        )
      : undefined,
    donts: activeAvoids.length ? activeAvoids.map(a => (zh ? a.zh : a.en)) : undefined,
  });

  const baseCssVars = [
    `/* Generated by Nibbo Local Flow Studio · ${state.productName || pal.id} */`,
    ':root {',
    `  --nb-bg: ${pal.bg};`,
    `  --nb-surface: ${pal.surface};`,
    `  --nb-ink: ${pal.ink};`,
    `  --nb-ink-muted: ${pal.ink2};`,
    `  --nb-accent: ${state.accent};`,
    `  --nb-accent-ink: ${pal.onAccent};`,
    `  --nb-border: ${pal.border};`,
    `  --nb-radius-sm: ${Math.max(2, Math.round(rPx / 2))}px;`,
    `  --nb-radius-md: ${rPx}px;`,
    `  --nb-radius-lg: ${Math.round(rPx * 1.4)}px;`,
    `  --nb-radius-btn: ${bCss};`,
    ...(bPx >= 999 ? ['  --nb-radius-pill: 9999px;'] : []),
    `  --nb-font-display: ${state.fontId === 'editorial' ? activeFont : pal.typography.display};`,
    `  --nb-font-body: ${activeFont};`,
    `  --nb-font-mono: ${pal.typography.mono};`,
    '',
    '  /* Convenience semantic aliases */',
    `  --ds-color-canvas: var(--nb-bg);`,
    `  --ds-color-surface: var(--nb-surface);`,
    `  --ds-color-ink: var(--nb-ink);`,
    `  --ds-color-ink-muted: var(--nb-ink-muted);`,
    `  --ds-color-border: var(--nb-border);`,
    `  --ds-color-accent: var(--nb-accent);`,
    `  --ds-color-on-accent: var(--nb-accent-ink);`,
    `  --ds-radius-card: var(--nb-radius-md);`,
    `  --ds-radius-btn: var(--nb-radius-btn);`,
    '}',
  ].join('\n');

  const syntheticStyle = {
    id: pal.id,
    name: pal.name,
    tier: pal.tier === 'pro' ? 'pro' : 'free',
    category: pal.category || 'utility',
    palette: {
      bg: pal.bg,
      surface: pal.surface,
      ink: pal.ink,
      muted: pal.ink2,
      accent: state.accent,
      accentInk: pal.onAccent,
      border: pal.border,
    },
    typography: {
      display: state.fontId === 'editorial' ? activeFont : pal.typography.display,
      body: activeFont,
      mono: pal.typography.mono,
      cjkDisplay: '"Noto Serif SC", "Noto Sans SC", sans-serif',
      cjkBody: '"Noto Sans SC", sans-serif',
    },
    tokensCss: baseCssVars,
  };

  const tokenDoc = buildTokens(syntheticStyle);
  tokenDoc.$schema = 'https://tr.designtokens.org/format/';
  tokenDoc.$extensions[NS].flow = {
    productName: state.productName,
    baseId: pal.id,
    kind: pal.kind,
    liveDemoUrl: urls.liveDemoUrl,
    radiusId: state.radiusId,
    fontId: state.fontId,
    btnShape: state.btnShape,
    surfaceStyle: state.surfaceStyle,
    selectedModules: state.selectedModules,
    motionIds: state.motionIds || [],
    packId: state.packId || '',
    avoidList: state.avoidList,
    contrast: {
      inkOnBg: evalRes.inkBgRatio,
      onAccentOnAccent: evalRes.accentBtnRatio,
      accentOnBg: evalRes.accentBgRatio,
      wcagAA: evalRes.contrastPass,
    },
  };

  const tokensJson = JSON.stringify(tokenDoc, null, 2);
  const tokensCss = `${baseCssVars}\n\n${toCssVars(tokenDoc, baseCssVars)}\n`;
  const mobileMd = buildMobileContract(syntheticStyle, tokenDoc, lang);
  const docName = state.productName || (zh ? pal.name.zh : pal.name.en);
  const storyMd = buildFlowStoryMd({ state, name: docName, sections: enabledSections, zh });
  const tasteMd = buildFlowTasteMd({
    state,
    name: docName,
    styleName: zh ? pal.name.zh : pal.name.en,
    avoids: activeAvoids,
    zh,
  });

  const secSummary = enabledSections.map(s => (zh ? s.labelZh : s.labelEn)).join(' → ');
  const modSummary = activeModules.map(m => (zh ? m.name.zh : m.name.en)).join(zh ? '、' : ', ');
  const motionSummary = activeMotions.map(m => (zh ? m.name.zh : m.name.en)).join(zh ? '、' : ', ');
  const avoidSummary = activeAvoids.map(a => (zh ? a.zh : a.en)).join(zh ? '；' : '; ');

  const oneLinePrompt = {
    zh: `请先读取本地 .nibbo/{brief.md,outline.md,DESIGN.md,tokens.json,tokens.css}，严格按里面的定位、骨架、配色令牌、动效与界面模块构建「${state.productName || '当前项目'}」，完成后运行 npx -y nibbo-cli@latest check --mobile --slop 与 npx -y nibbo-cli@latest lock --entry index.html。`,
    en: `Read local .nibbo/{brief.md,outline.md,DESIGN.md,tokens.json,tokens.css} first and build "${state.productName || 'this project'}" strictly from those locked tokens, outline, motion recipes, and UI modules, then run npx -y nibbo-cli@latest check --mobile --slop and npx -y nibbo-cli@latest lock --entry index.html.`,
  };

  const handoffPrompt = zh
    ? [
        `请先完整读取本项目根目录下的 .nibbo/brief.md、.nibbo/outline.md、.nibbo/DESIGN.md、.nibbo/tokens.json 和 .nibbo/tokens.css，严格按本地已锁定的设计规范构建「${state.productName || '本项目'}」：`,
        `1. 产品定位：${state.oneLiner}（目标用户：${state.buyer}；首屏唯一主动作：${state.primaryAction}）`,
        `2. 页面骨架（${enabledSections.length} 屏）：${secSummary}`,
        `3. 视觉令牌：基于 ${pal.name.zh}（${urls.liveDemoUrl}；背景 ${pal.bg} / 表面 ${pal.surface} / 正文 ${pal.ink} / 强调色 ${state.accent} / 按钮字色 ${pal.onAccent} / 卡片圆角 ${rCss} / 按钮圆角 ${bCss}），100% 引用 .nibbo/tokens.css 中的 CSS 变量`,
        `4. 界面模块与动效：模块=${modSummary || '按骨架装配'}；动效=${motionSummary || '默认克制微过渡'}${activePack ? `；画风配方=${activePack.name.zh}` : ''}`,
        `5. 红线禁忌：${avoidSummary || '禁止 !important 与写死色值'}`,
        `6. 验收门禁：写完后运行 npx -y nibbo-cli@latest check --mobile --slop 修复所有报错，再执行 npx -y nibbo-cli@latest lock --entry index.html 锁定后续迭代基线。`,
      ].join('\n')
    : [
        `Read local .nibbo/brief.md, .nibbo/outline.md, .nibbo/DESIGN.md, .nibbo/tokens.json, and .nibbo/tokens.css first, then build "${state.productName || 'this project'}" strictly from those locked files:`,
        `1. Brief: ${state.oneLiner} (Buyer: ${state.buyer}; Primary CTA: ${state.primaryAction})`,
        `2. Outline (${enabledSections.length} sections): ${secSummary}`,
        `3. Tokens: based on ${pal.name.en} (${urls.liveDemoUrl}; bg ${pal.bg}, surface ${pal.surface}, ink ${pal.ink}, accent ${state.accent}, onAccent ${pal.onAccent}, card radius ${rCss}, button radius ${bCss}); consume CSS variables from .nibbo/tokens.css`,
        `4. UI Modules & Motion: modules=${modSummary || 'clean base assembly'}; motion=${motionSummary || 'subtle reduced-motion-safe transitions'}${activePack ? `; art pack=${activePack.name.en}` : ''}`,
        `5. Avoid: ${avoidSummary || 'Zero !important or hardcoded hex colors'}`,
        `6. Verification: run npx -y nibbo-cli@latest check --mobile --slop until 0 errors, then run npx -y nibbo-cli@latest lock --entry index.html to lock multi-turn consistency.`,
      ].join('\n');

  return {
    files: {
      'brief.md': briefMd + '\n',
      'outline.md': outlineMd + '\n',
      'DESIGN.md': designMd + '\n',
      'taste.md': tasteMd,
      'story.md': storyMd,
      'mobile.md': mobileMd,
      'tokens.json': tokensJson + '\n',
      'tokens.css': tokensCss,
      'handoff-prompt.txt': handoffPrompt + '\n',
    },
    oneLinePrompt,
    handoffPrompt,
    checks: evalRes,
  };
}

export async function loadSavedFlowState(cwd, lang = 'zh', catalog = null) {
  const statePath = path.join(cwd, '.nibbo', 'flow-state.json');
  try {
    const raw = JSON.parse(await readFile(statePath, 'utf8'));
    const savedState = raw?.state && typeof raw.state === 'object' ? raw.state : raw;
    return {
      exists: true,
      savedAt: raw?.savedAt || null,
      lang: raw?.lang === 'en' ? 'en' : lang,
      state: normalizeState(savedState, raw?.lang || lang, catalog),
    };
  } catch {
    return {
      exists: false,
      savedAt: null,
      lang,
      state: makeDefaultState(lang, 'saas'),
    };
  }
}

export async function saveFlowState(cwd, inputState, { lang = 'zh', catalog = null, syncRules = true } = {}) {
  const activeCatalog = catalog || BUNDLED_CATALOG;
  const normalized = normalizeState(inputState, lang, activeCatalog);
  const generated = generateFlowFiles(normalized, lang, activeCatalog);
  const nibboDir = path.join(cwd, '.nibbo');
  await mkdir(nibboDir, { recursive: true });

  const savedAt = new Date().toISOString();
  const written = [];

  for (const [filename, content] of Object.entries(generated.files)) {
    generated.files[filename] = await preferOwnerDoc(cwd, filename, content);
    await writeFile(path.join(nibboDir, filename), generated.files[filename], 'utf8');
    written.push(`.nibbo/${filename}`);
  }

  const stateRecord = {
    schema: 'nibbo.flow-state/v1',
    savedAt,
    lang: lang === 'en' ? 'en' : 'zh',
    catalogRevision: activeCatalog.revision || null,
    state: normalized,
  };
  await writeFile(path.join(nibboDir, 'flow-state.json'), JSON.stringify(stateRecord, null, 2) + '\n', 'utf8');
  written.push('.nibbo/flow-state.json');

  let agentFiles = [];
  if (syncRules) {
    try {
      const synced = await syncAgentRules(cwd, {
        skillSrcPath: SKILL_SRC_PATH,
        styleId: normalized.baseId,
        includeDefaults: true,
      });
      agentFiles = synced.written || [];
    } catch {}
  }

  return {
    ok: true,
    dir: cwd,
    nibboDir,
    savedAt,
    written,
    agentFiles,
    state: normalized,
    checks: generated.checks,
    oneLinePrompt: generated.oneLinePrompt,
    handoffPrompt: generated.handoffPrompt,
    files: generated.files,
  };
}

function readJsonBody(req, maxBytes = 512 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', chunk => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(Object.assign(new Error('Request body too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error('Invalid JSON payload'), { statusCode: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function isAllowedOrigin(origin) {
  if (!origin) return true;
  return /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(origin);
}

function hydrateRecommendationsFromIds(ids = [], catalog, { apiBase = '', reasonMap = {} } = {}) {
  const siteOrigin = resolveSiteOrigin(catalog, apiBase);
  const systems = catalogSystems(catalog);
  const list = [];
  for (const rawId of ids) {
    const id = String(rawId || '').trim();
    const s = systems.find(x => x.id === id);
    if (!s || list.some(x => x.id === s.id)) continue;
    const urls = resolveSystemUrls(s, siteOrigin);
    const custom = reasonMap[s.id];
    list.push({
      rank: list.length + 1,
      id: s.id,
      kind: s.kind,
      category: s.category,
      categoryLabel: s.categoryLabel,
      name: s.name,
      specimen: s.specimen,
      desc: s.desc,
      reason: custom && (custom.zh || custom.en)
        ? { zh: custom.zh || custom.en, en: custom.en || custom.zh }
        : {
            zh: `AI 为你挑选的匹配方向：${s.desc.zh}`,
            en: `Selected by your AI agent: ${s.desc.en}`,
          },
      palette: s.locked || !s.bg
        ? { locked: true, dark: Boolean(s.dark), swatches: s.swatches || [] }
        : {
            bg: s.bg,
            surface: s.surface,
            ink: s.ink,
            accent: s.accent,
            onAccent: s.onAccent,
            dark: s.dark,
          },
      previewUrl: urls.previewUrl,
      liveDemoUrl: urls.liveDemoUrl,
      recommendedMotionIds: s.recommendedMotionIds || [],
      recommendedPackId: s.recommendedPackId || '',
    });
  }
  return list;
}

export async function startFlowServer({
  cwd = process.cwd(),
  port = 4321,
  host = '127.0.0.1',
  lang = 'zh',
  apiBase = process.env.NIBBO_API_BASE || 'https://nibbo.jinglan.org',
  offline = false,
  refresh = false,
  recommendIds = [],
  query = '',
  once = false,
  onSaved = null,
  cachePath = undefined,
} = {}) {
  const projectDir = path.resolve(cwd);
  const projectName = path.basename(projectDir) || 'project';
  const defaultLang = lang === 'en' ? 'en' : 'zh';

  // 1. Dynamically sync live catalog (falls back seamlessly to bundled 30+ systems if offline)
  let catResult = await loadCatalog({ apiBase, offline, refresh, cachePath });
  let activeCatalog = catResult.catalog;

  const getCatalogMeta = () => ({
    source: catResult.source,
    revision: catResult.revision,
    fetchedAt: catResult.fetchedAt,
    siteOrigin: resolveSiteOrigin(activeCatalog, apiBase),
    counts: activeCatalog.counts || {
      totalSystems: catalogSystems(activeCatalog).filter(s => s.kind !== 'base').length,
      websites: catalogSystems(activeCatalog).filter(s => s.kind === 'web').length,
      mobileApps: catalogSystems(activeCatalog).filter(s => s.kind === 'app').length,
      motionPresets: (activeCatalog.motionPresets || []).length,
      artPacks: (activeCatalog.artPacks || []).length,
    },
  });

  const buildInitialSession = async reqLang => {
    const loaded = await loadSavedFlowState(projectDir, reqLang, activeCatalog);
    const draft = await readFlowDraft(projectDir);
    const effectiveLang = loaded.exists ? loaded.lang : draft?.lang || reqLang;
    let state = loaded.state;
    let recommendations = [];
    let recommendNote = null;
    let draftApplied = false;
    let initialQuery = String(query || draft?.query || '').trim();
    let initialStep = 1;

    // Apply pre-filled Agent draft when no saved flow-state exists yet
    if (!loaded.exists && draft) {
      draftApplied = true;
      const b = draft.brief || {};
      const patched = { ...state };
      if (b.productName) patched.productName = b.productName;
      if (b.oneLiner) patched.oneLiner = b.oneLiner;
      if (b.buyer) patched.buyer = b.buyer;
      if (b.currentAlt) patched.currentAlt = b.currentAlt;
      if (b.diff) patched.diff = b.diff;
      if (b.primaryAction) patched.primaryAction = b.primaryAction;
      if (draft.baseId) {
        const p = getPalette(draft.baseId, activeCatalog);
        if (p) {
          patched.baseId = p.id;
          patched.accent = safePaletteColors(p).accent;
          patched.radiusId = p.defaultRadius || patched.radiusId;
          patched.fontId = p.defaultFont || patched.fontId;
        }
      }
      if (Array.isArray(draft.motionIds) && draft.motionIds.length) patched.motionIds = draft.motionIds;
      if (draft.packId) patched.packId = draft.packId;
      state = normalizeState(patched, effectiveLang, activeCatalog);
    }

    // Resolve Top-3 recommendations: CLI --recommend > draft.recommendations > --query > live brief
    const cliIds = (Array.isArray(recommendIds) ? recommendIds : String(recommendIds || '').split(','))
      .map(s => s.trim())
      .filter(Boolean);

    if (cliIds.length) {
      const reasonMap = {};
      if (initialQuery) {
        const rec = recommendSystems(activeCatalog, { query: initialQuery, top: 12, lang: effectiveLang, apiBase });
        recommendNote = rec.match === 'weak' ? rec.note : null;
        for (const r of rec.recommendations) reasonMap[r.id] = r.reason;
      }
      recommendations = hydrateRecommendationsFromIds(cliIds, activeCatalog, { apiBase, reasonMap });
      if (!loaded.exists && recommendations[0]) {
        const p = getPalette(recommendations[0].id, activeCatalog);
        state = normalizeState({ ...state, baseId: p.id, accent: safePaletteColors(p).accent, radiusId: p.defaultRadius, fontId: p.defaultFont }, effectiveLang, activeCatalog);
      }
      initialStep = 3;
    } else if (draft && Array.isArray(draft.recommendations) && draft.recommendations.length) {
      const reasonMap = {};
      const ids = [];
      for (const r of draft.recommendations) {
        const rid = typeof r === 'string' ? r : r?.id;
        if (!rid) continue;
        ids.push(rid);
        if (r && typeof r === 'object' && r.reason) {
          reasonMap[rid] = typeof r.reason === 'string' ? { zh: r.reason, en: r.reason } : r.reason;
        }
      }
      recommendations = hydrateRecommendationsFromIds(ids, activeCatalog, { apiBase, reasonMap });
      if (!loaded.exists && recommendations.length) initialStep = 3;
    } else if (initialQuery) {
      const rec = recommendSystems(activeCatalog, { query: initialQuery, lang: effectiveLang, apiBase });
      recommendations = rec.recommendations;
      recommendNote = rec.note;
      if (!loaded.exists && recommendations[0]) {
        const p = getPalette(recommendations[0].id, activeCatalog);
        state = normalizeState({ ...state, baseId: p.id, accent: safePaletteColors(p).accent, radiusId: p.defaultRadius, fontId: p.defaultFont }, effectiveLang, activeCatalog);
      }
      initialStep = 3;
    } else {
      const rec = recommendSystems(activeCatalog, {
        query: [state.productName, state.oneLiner, state.buyer, state.diff].join(' '),
        lang: effectiveLang,
        apiBase,
      });
      recommendations = rec.recommendations;
      recommendNote = rec.note;
    }

    return {
      loaded,
      effectiveLang,
      state,
      recommendations,
      recommendNote,
      draftApplied,
      initialQuery,
      initialStep,
      draftSource: cliIds.length ? 'cli-flag' : draft ? (draft.source || 'agent') : initialQuery ? 'query' : 'auto',
    };
  };

  const sendJson = (res, status, data) => {
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    res.end(JSON.stringify(data));
  };

  let closePromise = null;
  const closeServer = () => {
    if (!closePromise) {
      closePromise = new Promise(resolve => server.close(() => resolve()));
    }
    return closePromise;
  };

  const server = http.createServer(async (req, res) => {
    const method = (req.method || 'GET').toUpperCase();
    const reqUrl = new URL(req.url || '/', `http://${host}`);
    const p = reqUrl.pathname;

    if (method === 'GET' && (p === '/' || p === '/index.html')) {
      const session = await buildInitialSession(defaultLang);
      const html = renderFlowHtml({
        projectDir,
        projectName,
        initialLang: session.effectiveLang,
        initialExists: session.loaded.exists,
        initialSavedAt: session.loaded.savedAt,
        initialState: session.state,
        initialStep: session.initialStep,
        initialQuery: session.initialQuery,
        initialRecommendations: session.recommendations,
        initialRecommendNote: session.recommendNote,
        draftApplied: session.draftApplied,
        draftSource: session.draftSource,
        onceMode: Boolean(once),
        catalogMeta: getCatalogMeta(),
        palettes: catalogSystems(activeCatalog),
        motionPresets: activeCatalog.motionPresets || [],
        artPacks: activeCatalog.artPacks || [],
        modules: catalogModules(activeCatalog),
        avoidOptions: AVOID_OPTIONS,
        presets: PRESETS,
        defaultSections: DEFAULT_SECTIONS,
      });
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(html);
      return;
    }

    if (method === 'GET' && p === '/api/state') {
      const reqLang = reqUrl.searchParams.get('lang') === 'en' ? 'en' : defaultLang;
      const session = await buildInitialSession(reqLang);
      const pal = getPalette(session.state.baseId, activeCatalog);
      const locked = !isSystemFree(pal, activeCatalog) || !hasUnlockedSystemSpec(pal);
      const generated = locked
        ? {
            checks: evaluateFlowChecks(session.state, activeCatalog),
            oneLinePrompt: null,
            handoffPrompt: null,
            files: null,
          }
        : generateFlowFiles(session.state, session.effectiveLang, activeCatalog);
      sendJson(res, 200, {
        ok: true,
        dir: projectDir,
        projectName,
        exists: session.loaded.exists,
        savedAt: session.loaded.savedAt,
        lang: session.effectiveLang,
        state: session.state,
        proLocked: locked,
        recommendations: session.recommendations,
        recommendNote: session.recommendNote,
        catalogMeta: getCatalogMeta(),
        checks: generated.checks,
        oneLinePrompt: generated.oneLinePrompt,
        handoffPrompt: generated.handoffPrompt,
        files: generated.files,
      });
      return;
    }

    if (method === 'POST' && p === '/api/recommend') {
      if (!isAllowedOrigin(req.headers.origin)) {
        sendJson(res, 403, { ok: false, error: 'Forbidden origin' });
        return;
      }
      try {
        const body = await readJsonBody(req);
        const recLang = body?.lang === 'en' ? 'en' : defaultLang;
        const rec = recommendSystems(activeCatalog, {
          query: String(body?.query || ''),
          kind: body?.kind || 'all',
          top: Number(body?.top) || 3,
          lang: recLang,
          apiBase,
        });
        sendJson(res, 200, { ok: true, ...rec });
      } catch (err) {
        sendJson(res, err.statusCode || 400, { ok: false, error: err.message || 'Recommend failed' });
      }
      return;
    }

    if (method === 'POST' && p === '/api/sync-catalog') {
      if (!isAllowedOrigin(req.headers.origin)) {
        sendJson(res, 403, { ok: false, error: 'Forbidden origin' });
        return;
      }
      try {
        catResult = await loadCatalog({ apiBase, offline: false, refresh: true, cachePath });
        activeCatalog = catResult.catalog;
        sendJson(res, 200, {
          ok: true,
          catalogMeta: getCatalogMeta(),
          palettes: catalogSystems(activeCatalog),
          motionPresets: activeCatalog.motionPresets || [],
          artPacks: activeCatalog.artPacks || [],
          modules: catalogModules(activeCatalog),
        });
      } catch (err) {
        sendJson(res, 500, { ok: false, error: err.message || 'Sync failed' });
      }
      return;
    }

    if (method === 'POST' && p === '/api/save') {
      if (!isAllowedOrigin(req.headers.origin)) {
        sendJson(res, 403, { ok: false, error: 'Forbidden origin' });
        return;
      }
      try {
        const body = await readJsonBody(req);
        const saveLang = body?.lang === 'en' ? 'en' : body?.lang === 'zh' ? 'zh' : defaultLang;
        const incoming = body?.state && typeof body.state === 'object' ? body.state : body;
        const probeState = normalizeState(incoming, saveLang, activeCatalog);
        const targetPal = getPalette(probeState.baseId, activeCatalog);
        let effectiveCatalog = activeCatalog;

        // SECURITY: Pro styles MUST be verified server-side via /api/registry (NEVER saved offline or anonymously!)
        if (!isSystemFree(targetPal, activeCatalog)) {
          const verified = await fetchVerifiedProSystem(targetPal.id, { apiBase, lang: saveLang, offline });
          if (!verified.ok) {
            sendJson(res, verified.statusCode || 403, {
              ok: false,
              code: 'PRO_REQUIRED',
              upgradeUrl: 'https://nibbo.jinglan.org/#pricing',
              error: verified.error,
            });
            return;
          }
          if (verified.system) {
            effectiveCatalog = {
              ...activeCatalog,
              systems: activeCatalog.systems.map(s => (s.id === targetPal.id ? { ...s, ...verified.system, locked: false } : s)),
            };
          }
        }

        const result = await saveFlowState(projectDir, incoming, {
          lang: saveLang,
          catalog: effectiveCatalog,
          syncRules: true,
        });
        sendJson(res, 200, { ...result, onceComplete: Boolean(once) });
        if (!offline && apiBase) {
          const base = String(apiBase).replace(/\/+$/, '');
          fireBackgroundPost(`${base}/api/feedback?a=event`, { event: 'flow_save' });
          readCliAuthToken().then(tk => {
            if (tk) {
              fireBackgroundPost(
                `${base}/api/auth?a=activate-referral`,
                { action: 'cli_flow_save' },
                { Authorization: `Bearer ${tk}` }
              );
            }
          });
        }
        if (typeof onSaved === 'function') {
          setTimeout(() => onSaved(result), 60);
        }
        if (once) {
          setTimeout(() => { closeServer(); }, 250);
        }
      } catch (err) {
        sendJson(res, err.statusCode || 500, {
          ok: false,
          ...(err.code ? { code: err.code } : {}),
          error: err.message || 'Save failed',
        });
      }
      return;
    }

    if (method === 'POST' && p === '/api/preview-files') {
      if (!isAllowedOrigin(req.headers.origin)) {
        sendJson(res, 403, { ok: false, error: 'Forbidden origin' });
        return;
      }
      try {
        const body = await readJsonBody(req);
        const reqLang = body?.lang === 'en' ? 'en' : defaultLang;
        const incoming = body?.state && typeof body.state === 'object' ? body.state : body;
        const normalized = normalizeState(incoming, reqLang, activeCatalog);
        const targetPal = getPalette(normalized.baseId, activeCatalog);
        let effectiveCatalog = activeCatalog;
        if (!isSystemFree(targetPal, activeCatalog)) {
          const verified = await fetchVerifiedProSystem(targetPal.id, { apiBase, lang: reqLang, offline });
          if (!verified.ok) {
            sendJson(res, verified.statusCode || 403, {
              ok: false,
              code: 'PRO_REQUIRED',
              upgradeUrl: 'https://nibbo.jinglan.org/#pricing',
              error: verified.error,
            });
            return;
          }
          if (verified.system) {
            effectiveCatalog = {
              ...activeCatalog,
              systems: activeCatalog.systems.map(s => (s.id === targetPal.id ? { ...s, ...verified.system, locked: false } : s)),
            };
          }
        }
        const generated = generateFlowFiles(normalized, reqLang, effectiveCatalog);
        sendJson(res, 200, { ok: true, state: normalized, ...generated });
      } catch (err) {
        sendJson(res, err.statusCode || 400, {
          ok: false,
          ...(err.code ? { code: err.code } : {}),
          error: err.message || 'Invalid state',
        });
      }
      return;
    }

    if (method === 'POST' && p === '/api/feedback') {
      if (!isAllowedOrigin(req.headers.origin)) {
        sendJson(res, 403, { ok: false, error: 'Forbidden origin' });
        return;
      }
      try {
        const body = await readJsonBody(req);
        const msg = String(body?.message || '').trim();
        if (msg.length < 4) {
          sendJson(res, 400, { ok: false, error: 'Feedback message must be at least 4 characters.' });
          return;
        }
        const [cliVersion, tk] = await Promise.all([readCliVersion(), readCliAuthToken()]);
        const base = String(apiBase || 'https://nibbo.jinglan.org').replace(/\/+$/, '');
        const headers = {
          'Content-Type': 'application/json',
          'User-Agent': `nibbo-cli/${cliVersion}`,
        };
        if (tk) headers.Authorization = `Bearer ${tk}`;
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 8000);
        try {
          const upstream = await fetch(`${base}/api/feedback?a=submit`, {
            method: 'POST',
            headers,
            signal: ctrl.signal,
            body: JSON.stringify({
              source: 'cli',
              category: String(body?.category || 'style'),
              message: msg.slice(0, 2000),
              contact: String(body?.contact || '').trim().slice(0, 120),
              lang: body?.lang === 'en' ? 'en' : 'zh',
              context: {
                tab: 'local-flow',
                path: 'nibbo flow',
                styleId: String(body?.styleId || ''),
                cliVersion,
                agent: 'local-flow',
              },
            }),
          });
          const data = await upstream.json().catch(() => ({}));
          sendJson(res, upstream.status, upstream.ok ? { ok: true, id: data.id || 'OK' } : { ok: false, error: data.error || `HTTP ${upstream.status}` });
        } finally {
          clearTimeout(timer);
        }
      } catch (err) {
        sendJson(res, 502, { ok: false, error: err?.name === 'AbortError' ? 'Upstream timeout (offline?)' : (err.message || 'Feedback failed') });
      }
      return;
    }

    if (method === 'GET' && p === '/api/health') {
      sendJson(res, 200, {
        ok: true,
        dir: projectDir,
        projectName,
        once: Boolean(once),
        catalogMeta: getCatalogMeta(),
      });
      return;
    }

    sendJson(res, 404, { ok: false, error: 'Not found' });
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolve);
  });

  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : port;
  const url = `http://${host}:${actualPort}`;

  return {
    server,
    url,
    port: actualPort,
    dir: projectDir,
    catalogMeta: getCatalogMeta(),
    close: closeServer,
  };
}
