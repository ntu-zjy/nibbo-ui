// Smart Bilingual Style Recommendation Engine + Flow Draft Handoff (`packages/cli/lib/recommend.mjs`)
// Works 100% locally on the live-synced `catalog.json` (zero LLM API dependency, zero cloud cost)
// AND lets external AI Agents (Claude Code / Cursor / Codex) write tailored `.nibbo/flow-draft.json` pre-fills!
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { resolveSiteOrigin, resolveSystemUrls } from './catalog.mjs';

const DRAFT_REL = path.join('.nibbo', 'flow-draft.json');

// Bilingual semantic clusters: if the query mentions any term in `triggers`, boost matching tags/slugs.
const SEMANTIC_CLUSTERS = [
  {
    triggers: ['咖啡', '手冲', '烘焙', '豆单', '茶饮', '饮品', '咖啡馆', 'coffee', 'cafe', 'roastery', 'espresso', 'pourover', 'tea', 'brew'],
    boostIds: { 'velvet-cafe': 18, 'botanical-atelier': 9, 'mori-shop': 8, 'travertine-stay': 6 },
    tagZh: '精品咖啡与风味体验',
    tagEn: 'specialty coffee & tasting craft',
  },
  {
    triggers: ['金融', '财资', '支付', '跨境', '汇率', '账本', '银行', '财务', '记账', '清结算', 'fintech', 'treasury', 'payment', 'fx', 'bank', 'ledger', 'finance', 'billing'],
    boostIds: { 'cobalt-fintech': 18, 'kinetix-pay': 16, 'forma-saas': 8, 'mint-crypto': 6 },
    tagZh: '金融账本与多币种精度',
    tagEn: 'financial precision & multi-currency clarity',
  },
  {
    triggers: ['saas', 'b2b', '云平台', '企业软件', '开发者', 'api', '监控', '工作台', '协同', '中台', 'cloud', 'platform', 'devtools', 'enterprise', 'dashboard', 'workspace'],
    boostIds: { 'forma-saas': 18, 'cobalt-fintech': 11, 'forge-dev': 12, 'voxa-ai': 7 },
    tagZh: '企业级信息秩序与实时台面',
    tagEn: 'enterprise grid order & live telemetry',
  },
  {
    triggers: ['运维', '告警', '灰度', '日志', '服务器', 'sre', 'devops', '终端', '部署', 'ops', 'alerts', 'canary', 'logs', 'infra', 'terminal'],
    boostIds: { 'forge-dev': 20, 'forma-saas': 11, 'mint-crypto': 7 },
    tagZh: '高密度实时告警与终端操控',
    tagEn: 'high-density live alerts & ops control',
  },
  {
    triggers: ['加密', '区块链', 'web3', '冷钱包', '多签', '数字资产', '比特币', '安全钱包', 'crypto', 'wallet', 'vault', 'multisig', 'blockchain', 'defi'],
    boostIds: { 'mint-crypto': 20, 'kinetix-pay': 11, 'cobalt-fintech': 8 },
    tagZh: '硬核单色安全感与多签校验',
    tagEn: 'monochrome security & multisig trust',
  },
  {
    triggers: ['硬件', '相机', '光学', '镜头', '音箱', '耳机', '键盘', '工业设计', '3c', '智能设备', 'hardware', 'camera', 'optics', 'industrial', 'audio', 'gadget', 'device'],
    boostIds: { 'koma-optics': 18, 'luma-cam': 15, 'atelier-home': 10, 'nori-sound': 9 },
    tagZh: '精密工业质感与实体操控感',
    tagEn: 'precision hardware craft & tactile controls',
  },
  {
    triggers: ['智能家居', 'iot', '物联网', '灯光', '温控', '能耗', '全屋', 'smart home', 'homekit', 'dimmer', 'lighting', 'thermostat'],
    boostIds: { 'atelier-home': 20, 'koma-optics': 10, 'nordic-studio': 7 },
    tagZh: '空间光影调控与极简硬件界面',
    tagEn: 'architectural light control & calm home UI',
  },
  {
    triggers: ['香氛', '香水', '护肤', '美妆', '植物', '精油', '有机', '个护', '独立电商', '出海独立站', 'fragrance', 'perfume', 'skincare', 'botanical', 'beauty', 'apothecary', 'dtc'],
    boostIds: { 'botanical-atelier': 18, 'mori-shop': 14, 'travertine-stay': 8, 'musee-verre': 7 },
    tagZh: '原料档案感与高溢价独立站气质',
    tagEn: 'botanical dossier & tactile DTC storytelling',
  },
  {
    triggers: ['电商', '商城', '器物', '买手店', '陶瓷', '家具', '家居', '零售', '独立站', 'shop', 'store', 'ecommerce', 'retail', 'boutique', 'catalog', 'goods'],
    boostIds: { 'mori-shop': 17, 'botanical-atelier': 12, 'koma-optics': 9, 'travertine-stay': 7 },
    tagZh: '画册级静物陈列与顺畅下单体验',
    tagEn: 'editorial product catalog & clean checkout',
  },
  {
    triggers: ['酒店', '民宿', '度假', '旅宿', '庄园', '预订', '旅行', '旅游', 'hotel', 'resort', 'villa', 'stay', 'hospitality', 'booking', 'vacation'],
    boostIds: { 'travertine-stay': 20, 'alpin-trail': 12, 'nordic-studio': 8, 'savor-table': 6 },
    tagZh: '日光建筑画报与直订日历体验',
    tagEn: 'sunlit architectural editorial & direct booking',
  },
  {
    triggers: ['交通', '铁路', '高铁', '地铁', '航班', '通勤', '出行', '时刻表', '户外', '徒步', '登山', 'transit', 'rail', 'train', 'flight', 'commute', 'hiking', 'trail', 'outdoor'],
    boostIds: { 'atlas-transit': 17, 'alpin-trail': 16, 'travertine-stay': 6 },
    tagZh: '零歧义时刻票根与地形行程指引',
    tagEn: 'unmistakable transit passes & route clarity',
  },
  {
    triggers: ['建筑', '室内', '空间', '设计事务所', '作品集', '极简', '北欧', '混凝土', 'architecture', 'interior', 'monograph', 'concrete', 'nordic', 'portfolio', 'minimal'],
    boostIds: { 'nordic-studio': 19, 'musee-verre': 10, 'atelier-home': 8, 'riso-studio': 7 },
    tagZh: '建筑留白比例与作品档案结构',
    tagEn: 'architectural restraint & monograph grid',
  },
  {
    triggers: ['美术馆', '展览', '艺术', '画廊', '文化', '奢侈', '珠宝', '时尚', '策展', 'museum', 'gallery', 'art', 'exhibition', 'luxury', 'fashion', 'culture'],
    boostIds: { 'musee-verre': 20, 'loom-social': 12, 'muse-ticket': 11, 'nordic-studio': 7 },
    tagZh: '展馆级海报景深与零圆角画册张力',
    tagEn: 'museum poster depth & sharp editorial tension',
  },
  {
    triggers: ['峰会', '大会', '发布会', '活动', '演出', '音乐会', '戏剧', '票务', '选座', '黑客松', 'summit', 'conference', 'event', 'concert', 'theater', 'tickets', 'festival', 'launch'],
    boostIds: { 'neo-summit': 18, 'muse-ticket': 17, 'riso-studio': 9 },
    tagZh: '强冲击海报节奏与议程票务闭环',
    tagEn: 'high-impact poster energy & ticketing flow',
  },
  {
    triggers: ['摄影', '胶片', '社区', '社交', '灵感板', '拍立得', '画报', '视觉', 'photo', 'photography', 'film', 'social', 'community', 'moodboard', 'visual', 'polaroid'],
    boostIds: { 'loom-social': 19, 'luma-cam': 15, 'musee-verre': 9, 'riso-studio': 7 },
    tagZh: '无干扰画廊影像流与胶片策展感',
    tagEn: 'gallery-first photo stream & film curation',
  },
  {
    triggers: ['音乐', '黑胶', '播客', '音频', '阅读', '专栏', '杂志', '出版', '印刷', '字体', 'music', 'vinyl', 'podcast', 'audio', 'reading', 'newsletter', 'print', 'publishing', 'riso'],
    boostIds: { 'nori-sound': 15, 'folio-cast': 16, 'riso-studio': 15, 'muse-ticket': 6 },
    tagZh: '沉浸声学媒体与编辑出版物秩序',
    tagEn: 'tactile audio playback & editorial publishing',
  },
  {
    triggers: ['健康', '医疗', '睡眠', '体检', '化验', '生物', '营养', '长寿', '补剂', '运动', '习惯', '打卡', '冥想', '情绪', 'health', 'medical', 'sleep', 'biotech', 'wellness', 'clinical', 'habit', 'mindfulness'],
    boostIds: { 'pulse-health': 18, 'solace-bio': 16, 'bloom-habit': 15, 'tempo-day': 7 },
    tagZh: '清晰生命体征可视化与温和节律感',
    tagEn: 'clinical telemetry clarity & calm daily rhythm',
  },
  {
    triggers: ['ai', '助手', '对话', '聊天', '语音', 'agent', '知识库', '效率', '笔记', '待办', '日程', '专注', '手账', '教育', '工具', 'assistant', 'chat', 'llm', 'productivity', 'notes', 'todo', 'calendar', 'focus', 'journal', 'tool'],
    boostIds: { 'voxa-ai': 16, 'clay-craft': 14, 'tempo-day': 13, 'forma-saas': 9, 'bloom-habit': 7 },
    tagZh: '低焦虑暖纸交互与清晰透明反馈',
    tagEn: 'calm warm-paper interaction & clear tool feedback',
  },
  {
    triggers: ['美食', '餐厅', '食谱', '烘焙', '料理', '订座', '本地生活', '环保', '能源', '热泵', '清洁', 'food', 'restaurant', 'recipe', 'dining', 'cleantech', 'energy', 'home service'],
    boostIds: { 'savor-table': 17, 'manatee-grid': 16, 'velvet-cafe': 10, 'travertine-stay': 7 },
    tagZh: '明快生活气息与直观交互引导',
    tagEn: 'warm editorial hospitality & approachable clarity',
  },
];

const DARK_HINTS = ['深色', '暗黑', '暗房', '夜', '黑金', '硬核', '科技感', '工业', '电影感', 'dark', 'noir', 'obsidian', 'night', 'cinema', 'cyber', 'neon'];
const LIGHT_HINTS = ['浅色', '白底', '极简', '清爽', '暖白', '纸感', '明亮', '日光', '温柔', 'light', 'white', 'bright', 'minimal', 'warm', 'paper', 'sunlit', 'clean'];
const WEB_HINTS = ['官网', '网站', '独立站', '落地页', '主页', '品牌站', '宣传页', 'web', 'website', 'landing', 'homepage', 'site', 'saas'];
const APP_HINTS = ['app', '手机', '移动端', '小程序', 'ios', 'android', '客户端', 'mobile', 'phone', 'native'];

function normalizeQuery(q = '') {
  return String(q || '').trim().toLowerCase();
}

export function inferPreferredKind(query = '', explicitKind = 'all') {
  if (explicitKind === 'web' || explicitKind === 'app') return explicitKind;
  const q = normalizeQuery(query);
  if (!q) return 'all';
  const hasWeb = WEB_HINTS.some(w => q.includes(w));
  const hasApp = APP_HINTS.some(w => q.includes(w));
  if (hasWeb && !hasApp) return 'web';
  if (hasApp && !hasWeb) return 'app';
  return 'all';
}

export function recommendSystems(
  catalog,
  {
    query = '',
    kind = 'all',
    top = 3,
    lang = 'zh',
    apiBase = '',
  } = {}
) {
  const q = normalizeQuery(query);
  const effectiveKind = kind === 'web' || kind === 'app' ? kind : 'all';
  const inferredKind = inferPreferredKind(q, effectiveKind);
  const siteOrigin = resolveSiteOrigin(catalog, apiBase);

  const candidates = (catalog?.systems || []).filter(s => {
    if (s.kind === 'base') return false;
    if (effectiveKind === 'web') return s.kind === 'web';
    if (effectiveKind === 'app') return s.kind === 'app';
    return true;
  });

  const wantsDark = DARK_HINTS.some(w => q.includes(w));
  const wantsLight = LIGHT_HINTS.some(w => q.includes(w));
  const englishTokens = q.split(/[^a-z0-9-]+/).filter(t => t.length >= 2);

  const scored = candidates.map((sys, idx) => {
    let score = 0;
    const matchedKeywords = [];
    const matchedThemesZh = [];
    const matchedThemesEn = [];

    // 1. Direct slug / specimen / title / keyword hits
    const hay = [
      sys.id,
      sys.specimen || '',
      sys.name?.zh || '',
      sys.name?.en || '',
      sys.desc?.zh || '',
      sys.desc?.en || '',
      sys.tagline?.zh || '',
      sys.tagline?.en || '',
      ...(sys.keywords || []),
    ]
      .join(' ')
      .toLowerCase();

    if (q) {
      if (q.includes(sys.id.toLowerCase())) {
        score += 30;
        matchedKeywords.push(sys.id);
      }
      for (const kw of sys.keywords || []) {
        const k = String(kw).toLowerCase();
        if (k.length >= 2 && q.includes(k)) {
          score += k.length >= 4 ? 7 : 5;
          if (!matchedKeywords.includes(kw)) matchedKeywords.push(kw);
        }
      }
      for (const tok of englishTokens) {
        if (hay.includes(tok)) {
          score += 3;
          if (!matchedKeywords.includes(tok)) matchedKeywords.push(tok);
        }
      }
    }

    // 2. Semantic domain cluster scoring
    for (const cluster of SEMANTIC_CLUSTERS) {
      const hitTrigger = cluster.triggers.find(tr => q.includes(tr));
      if (!hitTrigger) continue;
      const boost = cluster.boostIds[sys.id] || 0;
      if (boost > 0) {
        score += boost;
        if (!matchedKeywords.includes(hitTrigger)) matchedKeywords.push(hitTrigger);
        if (!matchedThemesZh.includes(cluster.tagZh)) matchedThemesZh.push(cluster.tagZh);
        if (!matchedThemesEn.includes(cluster.tagEn)) matchedThemesEn.push(cluster.tagEn);
      }
    }

    // 3. Soft platform alignment when query hints web vs app
    if (effectiveKind === 'all' && inferredKind !== 'all') {
      if (sys.kind === inferredKind) score += 6;
    }

    // 4. Explicit light/dark preference
    if (wantsDark && !wantsLight && sys.dark) score += 6;
    if (wantsLight && !wantsDark && !sys.dark) score += 5;

    // 5. Curated flagship tie-breaker when query is blank/generic
    const flagshipBoost = {
      'forma-saas': 3.5,
      'travertine-stay': 3.4,
      'koma-optics': 3.3,
      'cobalt-fintech': 3.2,
      'loom-social': 3.1,
      'voxa-ai': 3.0,
      'velvet-cafe': 2.9,
      'musee-verre': 2.8,
    }[sys.id] || (1.5 - idx * 0.02);

    score += flagshipBoost;

    return {
      sys,
      score,
      matchedKeywords: matchedKeywords.slice(0, 5),
      matchedThemesZh,
      matchedThemesEn,
    };
  });

  scored.sort((a, b) => b.score - a.score);

  // Pick diverse Top N: keep #1 unconditionally; for #2/#3 slightly prefer contrasting dark/light or category if close
  const limit = Math.max(1, Math.min(Number(top) || 3, scored.length));
  const picked = [];
  const pool = [...scored];

  while (picked.length < limit && pool.length > 0) {
    if (picked.length === 0) {
      picked.push(pool.shift());
      continue;
    }
    const topRemainingScore = pool[0].score;
    let bestIdx = 0;
    let bestAdjusted = -Infinity;
    for (let i = 0; i < Math.min(pool.length, 8); i++) {
      const cand = pool[i];
      // Never sacrifice a huge relevance lead just for diversity
      if (topRemainingScore - cand.score > 10) break;
      let adj = cand.score;
      const sameCategoryCount = picked.filter(p => p.sys.category === cand.sys.category).length;
      const sameDarkCount = picked.filter(p => p.sys.dark === cand.sys.dark).length;
      if (sameCategoryCount > 0) adj -= 2.5 * sameCategoryCount;
      if (!wantsDark && !wantsLight && sameDarkCount >= 2) adj -= 2.0;
      if (adj > bestAdjusted) {
        bestAdjusted = adj;
        bestIdx = i;
      }
    }
    picked.push(pool.splice(bestIdx, 1)[0]);
  }

  const recommendations = picked.map((item, rank) => {
    const s = item.sys;
    const urls = resolveSystemUrls(s, siteOrigin);
    const kindLabelZh = s.kind === 'web' ? '商业网站' : '移动 App';
    const kindLabelEn = s.kind === 'web' ? 'Website' : 'Mobile App';
    const themeZh = item.matchedThemesZh[0];
    const themeEn = item.matchedThemesEn[0];

    const reasonZh = themeZh
      ? `匹配你的「${themeZh}」诉求：${s.desc.zh}`
      : item.matchedKeywords.length
        ? `命中关键词（${item.matchedKeywords.slice(0, 3).join(' / ')}），${kindLabelZh}骨架与色板开箱可用`
        : `${kindLabelZh}代表风格：${s.desc.zh}`;

    const reasonEn = themeEn
      ? `Matches your ${themeEn} direction: ${s.desc.en}`
      : item.matchedKeywords.length
        ? `Matched (${item.matchedKeywords.slice(0, 3).join(', ')}); ready-to-build ${kindLabelEn.toLowerCase()} layout & AA palette`
        : `Signature ${kindLabelEn.toLowerCase()} system: ${s.desc.en}`;

    return {
      rank: rank + 1,
      id: s.id,
      kind: s.kind,
      tier: s.tier || 'pro',
      locked: Boolean(s.locked),
      category: s.category,
      categoryLabel: s.categoryLabel,
      name: s.name,
      specimen: s.specimen,
      desc: s.desc,
      score: Math.round(item.score * 10) / 10,
      matchedKeywords: item.matchedKeywords,
      reason: { zh: reasonZh, en: reasonEn },
      palette: s.locked || !s.bg
        ? {
            locked: true,
            dark: Boolean(s.dark),
            swatches: s.swatches || [],
          }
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
    };
  });

  const recIds = recommendations.map(r => r.id).join(',');
  const flowCommand = q
    ? `npx -y nibbo-cli@latest flow --recommend "${recIds}" --query "${q.replace(/"/g, "'")}" --once`
    : `npx -y nibbo-cli@latest flow --recommend "${recIds}" --once`;

  return {
    query: String(query || '').trim(),
    kind: effectiveKind,
    inferredKind,
    lang: lang === 'en' ? 'en' : 'zh',
    totalEvaluated: candidates.length,
    catalogRevision: catalog?.revision || null,
    recommendations,
    flowCommand,
  };
}

export async function writeFlowDraft(cwd, draft = {}) {
  const dir = path.join(path.resolve(cwd), '.nibbo');
  await mkdir(dir, { recursive: true });
  const record = {
    schema: 'nibbo.flow-draft/v1',
    createdAt: new Date().toISOString(),
    source: draft.source || 'agent',
    query: String(draft.query || '').trim(),
    kind: draft.kind || 'all',
    lang: draft.lang === 'en' ? 'en' : 'zh',
    recommendations: Array.isArray(draft.recommendations) ? draft.recommendations : [],
    brief: draft.brief && typeof draft.brief === 'object' ? draft.brief : {},
    baseId: draft.baseId || draft.recommendations?.[0]?.id || '',
    motionIds: Array.isArray(draft.motionIds) ? draft.motionIds : [],
    packId: draft.packId || '',
  };
  const outPath = path.join(path.resolve(cwd), DRAFT_REL);
  await writeFile(outPath, JSON.stringify(record, null, 2) + '\n', 'utf8');
  return { path: outPath, relPath: DRAFT_REL, draft: record };
}

export async function readFlowDraft(cwd) {
  try {
    const raw = JSON.parse(await readFile(path.join(path.resolve(cwd), DRAFT_REL), 'utf8'));
    if (raw && typeof raw === 'object') return raw;
  } catch {}
  return null;
}
