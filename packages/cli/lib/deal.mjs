// Industry-Guarded Anti-Repeat Combinatorial Dealer (`packages/cli/lib/deal.mjs`)
// Zero external dependencies. Combines industry guardrails + anti-repeat history
// with Nibbo's 58 design systems (7 free + 51 original commercial Pro) + 6-layer 140-item visual/motion library
// and a 3-gear expressiveness dial (`calm` | `balanced` | `bold`).
import crypto from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  getBundledCatalog,
  resolveSiteOrigin,
  resolveSystemUrls,
} from './catalog.mjs';
import {
  parseColor,
  oklch,
  fromOklch,
  contrast,
  luminance,
  mix,
  toHex,
} from './color.mjs';

const DEAL_REL = path.join('.nibbo', 'deal.json');
const HISTORY_REL = path.join('.nibbo', 'history.json');
const MAX_HISTORY_ENTRIES = 8;

/* ==========================================================================
   1. 8 Page Kinds & 33 Bilingual Trade Aliases (ZH & EN)
   ========================================================================== */

export const SUPPORTED_KINDS = Object.freeze([
  'software',
  'fintech',
  'hardware',
  'gaming',
  'commerce',
  'place',
  'creative',
  'mobile',
]);

const TECH_KINDS = new Set(['software', 'fintech', 'hardware', 'gaming']);
const DARK_HEARTH_TRADES = new Set(['restaurant', 'steakhouse', 'bar', 'cinema']);
const STRICT_LIGHT_PLACE_TRADES = new Set(['cafe', 'bakery', 'hotel', 'clinic', 'florist', 'tea']);
const VALID_TONES = new Set(['calm', 'balanced', 'bold']);
const VALID_PLATFORMS = new Set(['web', 'mobile', 'all']);

const KIND_DEFAULT_TRADE = {
  software: 'saas',
  fintech: 'fintech',
  hardware: 'hardware',
  gaming: 'gaming',
  commerce: 'dtc',
  place: 'cafe',
  creative: 'agency',
  mobile: 'mobile',
};

const TRADE_DEFS = [
  // software (tech)
  {
    trade: 'ai',
    kind: 'software',
    aliases: [
      '向量数据库', '人工智能', '大模型', '智能体', 'ai助手', 'ai基础设施', '生成式ai', '知识库', '问答助手', 'ai',
      'vector database', 'vector db', 'vector-db', 'machine learning', 'embeddings', 'llm', 'agent', 'ai assistant', 'copilot', 'chatbot', 'rag', 'ml',
    ],
  },
  {
    trade: 'devtool',
    kind: 'software',
    aliases: [
      '开发工具', '开发者工具', '开发者', '数据库', '运维', '监控', '边缘计算', '服务器', '终端', '部署', '日志', '告警',
      'devtool', 'devtools', 'developer', 'developer tools', 'devops', 'sre', 'cli', 'sdk', 'api', 'database', 'infra', 'infrastructure', 'terminal', 'cdn', 'serverless', 'observability', 'ide',
    ],
  },
  {
    trade: 'logistics',
    kind: 'software',
    aliases: [
      '跨境物流', '供应链', '集装箱', '物流', '货运', '海运', '空运', '运单', '快递', '调度', '仓储',
      'logistics', 'freight', 'supply chain', 'shipping', 'cargo', 'fleet', 'dispatch', 'warehouse', 'courier', 'waybill',
    ],
  },
  {
    trade: 'saas',
    kind: 'software',
    aliases: [
      '企业软件', '云平台', '云原生', '工作台', '协同', '效率工具', '中台', '数据分析', '仪表盘', '清洁能源', '热泵', '太阳能', '软件',
      'saas', 'b2b', 'software', 'cloud', 'workspace', 'dashboard', 'analytics', 'productivity', 'enterprise', 'crm', 'erp', 'platform', 'cleantech', 'energy',
    ],
  },

  // fintech (tech)
  {
    trade: 'crypto',
    kind: 'fintech',
    aliases: [
      '区块链', '数字资产', '冷钱包', '多签', '质押', '加密货币', '加密', '去中心化', '比特币', '交易所',
      'crypto', 'web3', 'blockchain', 'defi', 'staking', 'multisig', 'wallet', 'vault', 'bitcoin', 'ethereum', 'token',
    ],
  },
  {
    trade: 'fintech',
    kind: 'fintech',
    aliases: [
      '金融科技', '跨境支付', '企业卡', '财务审批', '金融', '支付', '银行', '财资', '汇率', '记账', '报销', '费控', '理财', '账本', '证券', '保险',
      'fintech', 'banking', 'bank', 'payments', 'payment', 'treasury', 'corporate card', 'expense', 'billing', 'ledger', 'finance', 'accounting', 'wealth', 'fx', 'insurtech',
    ],
  },

  // hardware (tech)
  {
    trade: 'bike',
    kind: 'hardware',
    aliases: [
      '公路车', '自行车', '电助力', '电动车', '两轮车', '骑行', '碳纤维', '轮组', '单车', '换电',
      'road bike', 'ebike', 'e-bike', 'bike', 'bicycle', 'cycling', 'velo', 'mobility', 'scooter', 'motorcycle',
    ],
  },
  {
    trade: 'audio',
    kind: 'hardware',
    aliases: [
      '合成器', '音序器', '声学', '音频', '音箱', '耳机', '音响', '黑胶', '乐器', '模块化',
      'synthesizer', 'synth', 'audio', 'sound', 'headphones', 'speaker', 'speakers', 'hifi', 'hi-fi', 'vinyl', 'modular', 'sequencer', 'instrument',
    ],
  },
  {
    trade: 'optics',
    kind: 'hardware',
    aliases: [
      '摄影器材', '相机', '镜头', '光学', '望远镜', '显微镜', '投影仪', '影像设备',
      'camera', 'optics', 'lens', 'imaging', 'photography gear', 'projector', 'rangefinder',
    ],
  },
  {
    trade: 'hardware',
    kind: 'hardware',
    aliases: [
      '智能硬件', '智能家居', '工业设计', '物联网', '硬件', '机器人', '无人机', '键盘', '腕表', '手表', '穿戴设备', '3c',
      'hardware', 'smart home', 'iot', 'robotics', 'industrial', 'industrial design', 'device', 'gadget', 'keyboard', 'wearable', 'watch', 'electronics',
    ],
  },

  // gaming (tech)
  {
    trade: 'gaming',
    kind: 'gaming',
    aliases: [
      '独立游戏', '互动世界', '电子竞技', '游戏', '电竞', '元宇宙', '主机游戏', '手游',
      'gaming', 'game', 'games', 'esports', 'e-sports', 'indie game', 'interactive world', 'arcade', 'rpg', 'metaverse', 'steam',
    ],
  },

  // commerce (other)
  {
    trade: 'pet',
    kind: 'commerce',
    aliases: [
      '宠物鲜粮', '宠物店', '宠物商店', '宠物健康', '宠物', '萌宠', '鲜粮', '狗粮', '猫粮', '养宠', '猫猫', '狗狗',
      'pet food', 'pet store', 'pet care', 'pet', 'pets', 'dog', 'dogs', 'cat', 'cats', 'kibble', 'paws', 'vet', 'veterinary',
    ],
  },
  {
    trade: 'beauty',
    kind: 'commerce',
    aliases: [
      '美妆护肤', '美妆', '护肤', '彩妆', '香氛', '香水', '精油', '个护', '精华', '面膜', '化妆品',
      'beauty', 'skincare', 'cosmetics', 'makeup', 'fragrance', 'perfume', 'apothecary', 'serum', 'bodycare', 'personal care',
    ],
  },
  {
    trade: 'supplements',
    kind: 'commerce',
    aliases: [
      '功能食品', '运动营养', '保健品', '营养补剂', '补剂', '营养', '维生素', '益生菌', '蛋白粉', '长寿', '生物科技',
      'supplements', 'supplement', 'nutrition', 'vitamins', 'vitamin', 'probiotic', 'longevity', 'biotech', 'wellness brand', 'nootropics',
    ],
  },
  {
    trade: 'tea',
    kind: 'commerce',
    aliases: [
      '宇治抹茶', '抹茶', '茶馆', '茶室', '茶饮', '茶叶', '茶道', '茶器', '乌龙茶', '新茶饮', '茶',
      'matcha', 'ceremonial tea', 'teahouse', 'tea house', 'tea', 'oolong', 'uji', 'chawan', 'herbal tea',
    ],
  },
  {
    trade: 'dtc',
    kind: 'commerce',
    aliases: [
      '出海独立站', '独立电商', '独立站', '买手店', '电商', '商城', '零售', '品牌店', '陶瓷', '器物', '家具', '家居', '服饰', '服装', '珠宝', '皮具', '时尚',
      'dtc', 'e-commerce', 'ecommerce', 'shop', 'store', 'boutique', 'retail', 'brand', 'ceramics', 'homeware', 'furniture', 'fashion', 'apparel', 'jewelry', 'merch',
    ],
  },

  // place (other)
  {
    trade: 'cafe',
    kind: 'place',
    aliases: [
      '手冲咖啡', '精品咖啡', '咖啡馆', '咖啡店', '咖啡厅', '咖啡', '烘焙豆', '豆单',
      'coffee shop', 'coffeehouse', 'coffee', 'cafe', 'café', 'roastery', 'espresso', 'pourover', 'pour-over', 'barista',
    ],
  },
  {
    trade: 'bakery',
    kind: 'place',
    aliases: [
      '面包房', '面包店', '甜品店', '烘焙坊', '烘焙', '面包', '甜品', '糕点', '蛋糕', '法甜', '可颂',
      'bakery', 'patisserie', 'boulangerie', 'pastry', 'bread', 'sourdough', 'dessert', 'cake shop',
    ],
  },
  {
    trade: 'restaurant',
    kind: 'place',
    aliases: [
      '牛排馆', '熟成牛排', '私房菜', '小酒馆', '牛排', '餐厅', '餐饮', '餐馆', '烧烤', '炭火', '料理', '日料', '法餐', '主厨', '美食', '订座', '酒馆',
      'steakhouse', 'steak', 'restaurant', 'fine dining', 'dining', 'bistro', 'grill', 'hearth', 'culinary', 'chef', 'omakase', 'izakaya', 'eatery', 'brasserie',
    ],
  },
  {
    trade: 'bar',
    kind: 'place',
    aliases: [
      '鸡尾酒吧', '威士忌吧', '葡萄酒吧', '酒吧', '清吧', '酒窖', '酒庄',
      'cocktail bar', 'wine bar', 'speakeasy', 'bar', 'cocktail', 'winery', 'lounge', 'pub', 'taproom',
    ],
  },
  {
    trade: 'hotel',
    kind: 'place',
    aliases: [
      '精品酒店', '度假村', '温泉酒店', '酒店', '民宿', '度假', '旅宿', '庄园', '山庄', '客栈', '旅行', '旅游', '徒步', '户外',
      'boutique hotel', 'hotel', 'resort', 'villa', 'hospitality', 'stay', 'inn', 'lodge', 'retreat', 'ryokan', 'airbnb', 'travel', 'glamping',
    ],
  },
  {
    trade: 'clinic',
    kind: 'place',
    aliases: [
      '口腔诊所', '牙科诊所', '医美诊所', '心理咨询', '诊所', '医院', '医疗', '牙科', '口腔', '医美', '体检', '康复', '理疗', '健康管理', '健康', '睡眠', '疗愈',
      'clinic', 'dental', 'medical', 'healthcare', 'hospital', 'dermatology', 'therapy', 'physio', 'wellness clinic', 'health', 'medspa', 'chiropractic',
    ],
  },
  {
    trade: 'florist',
    kind: 'place',
    aliases: [
      '花艺工作室', '植物店', '花店', '花艺', '鲜花', '园艺', '盆栽', '绿植',
      'florist', 'flower shop', 'flowers', 'flower', 'floral', 'botanical shop', 'plant shop', 'greenhouse', 'bouquet',
    ],
  },
  {
    trade: 'fitness',
    kind: 'place',
    aliases: [
      '健身房', '普拉提工作室', '瑜伽馆', '健身工作室', '健身', '普拉提', '瑜伽', '体能', '运动馆', '拳击', '训练营',
      'fitness studio', 'yoga studio', 'pilates studio', 'fitness', 'gym', 'pilates', 'yoga', 'workout', 'athletic', 'crossfit', 'boxing', 'training',
    ],
  },

  // creative (other)
  {
    trade: 'museum',
    kind: 'creative',
    aliases: [
      '美术馆', '博物馆', '艺术馆', '当代艺术', '画廊', '展览', '艺术展', '画展', '策展', '雕塑', '艺术', '文化机构',
      'museum', 'gallery', 'exhibition', 'art', 'arts', 'curator', 'cultural', 'sculpture', 'biennale',
    ],
  },
  {
    trade: 'cinema',
    kind: 'creative',
    aliases: [
      '电影资料馆', '电影节', '电影院', '影院', '电影', '放映', '胶片', '纪录片', '剧院', '话剧', '戏剧', '音乐会', '演出', '票务',
      'cinema', 'film', 'film festival', 'movie', 'theater', 'theatre', 'screening', 'concert', 'stage', 'livehouse', 'tickets',
    ],
  },
  {
    trade: 'typography',
    kind: 'creative',
    aliases: [
      '铸字厂', '可变字体', '平面设计', '孔版印刷', '字体', '字库', '排版', '印刷', '字形', '版画',
      'type foundry', 'typography', 'foundry', 'typeface', 'font', 'fonts', 'print', 'risograph', 'riso', 'letterpress', 'graphic design',
    ],
  },
  {
    trade: 'education',
    kind: 'creative',
    aliases: [
      '设计课程', '在线教育', '工作坊', '教育', '课程', '学校', '学院', '培训', '知识付费', '学习', '大学',
      'education', 'edtech', 'workshop', 'course', 'courses', 'academy', 'school', 'learning', 'cohort', 'curriculum', 'university', 'bootcamp',
    ],
  },
  {
    trade: 'editorial',
    kind: 'creative',
    aliases: [
      '独立出版', '独立书店', '出版', '杂志', '报纸', '媒体', '专栏', '播客', '书店', '博客', '阅读', '期刊', '新闻',
      'editorial', 'publishing', 'publisher', 'magazine', 'newspaper', 'journal', 'newsletter', 'podcast', 'media', 'bookstore', 'press', 'blog', 'zine',
    ],
  },
  {
    trade: 'architecture',
    kind: 'creative',
    aliases: [
      '建筑事务所', '室内设计', '空间设计', '建筑设计', '景观设计', '建筑', '地产', '室内', '空间',
      'architecture', 'architect', 'interior design', 'interior', 'spatial', 'real estate', 'landscape',
    ],
  },
  {
    trade: 'events',
    kind: 'creative',
    aliases: [
      '发布会', '黑客松', '峰会', '大会', '活动', '论坛', '音乐节', '设计节',
      'summit', 'conference', 'event', 'events', 'festival', 'hackathon', 'launch', 'keynote', 'forum',
    ],
  },
  {
    trade: 'agency',
    kind: 'creative',
    aliases: [
      '设计工作室', '创意机构', '品牌代理', '广告公司', '设计公司', '作品集', '工作室', '摄影工作室', '创意',
      'design studio', 'creative agency', 'agency', 'studio', 'portfolio', 'branding', 'consultancy', 'creative', 'photography',
    ],
  },

  // mobile (other by default; paired with --platform mobile strictly deals platform === 'mobile')
  {
    trade: 'mobile',
    kind: 'mobile',
    aliases: [
      '手机app', '手机应用', '移动应用', '移动端', '小程序', '客户端', '原生应用', 'ios应用', '安卓应用',
      'mobile app', 'native app', 'mini-program', 'miniprogram', 'mobile', 'ios', 'android', 'iphone', 'app',
    ],
  },
];

export const SUPPORTED_TRADES = Object.freeze(TRADE_DEFS.map(d => d.trade));

const TRADE_BY_NAME = new Map(TRADE_DEFS.map(d => [d.trade, d]));

// Precompile flattened alias index ordered longest-first for unambiguous matching
const ALIAS_INDEX = [];
for (const def of TRADE_DEFS) {
  const seen = new Set([def.trade]);
  ALIAS_INDEX.push({ alias: def.trade, trade: def.trade, kind: def.kind, isAscii: /^[a-z0-9\s_-]+$/i.test(def.trade) });
  for (const rawAlias of def.aliases) {
    const a = String(rawAlias).trim().toLowerCase();
    if (!a || seen.has(a)) continue;
    seen.add(a);
    ALIAS_INDEX.push({
      alias: a,
      trade: def.trade,
      kind: def.kind,
      isAscii: /^[a-z0-9\s_-]+$/i.test(a),
    });
  }
}
// Sort specific non-mobile aliases before generic 'mobile'/'app' when same length, and always longest first
ALIAS_INDEX.sort((a, b) => {
  if (b.alias.length !== a.alias.length) return b.alias.length - a.alias.length;
  if (a.trade === 'mobile' && b.trade !== 'mobile') return 1;
  if (b.trade === 'mobile' && a.trade !== 'mobile') return -1;
  return 0;
});

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesAlias(normalized, entry) {
  if (entry.isAscii) {
    const re = new RegExp(`(^|[^a-z0-9])${escapeRegExp(entry.alias)}(s|es)?([^a-z0-9]|$)`, 'i');
    return re.test(normalized);
  }
  return normalized.includes(entry.alias);
}

const MOBILE_HINT_ENTRIES = ALIAS_INDEX.filter(e => e.trade === 'mobile');

/**
 * Classify a natural ZH/EN trade or page description into `{ kind, trade, siteKind }`.
 */
export function classifyTrade(input = '', { kind: explicitKind = '' } = {}) {
  const raw = String(input || '').trim();
  const normalized = raw.toLowerCase();
  const cleanExplicitKind = String(explicitKind || '').trim().toLowerCase();
  const hasValidExplicitKind = SUPPORTED_KINDS.includes(cleanExplicitKind);

  let matched = null;
  let hasMobileHint = false;

  if (normalized) {
    hasMobileHint = MOBILE_HINT_ENTRIES.some(e => matchesAlias(normalized, e));
    // Exact canonical trade name wins immediately
    if (TRADE_BY_NAME.has(normalized)) {
      const def = TRADE_BY_NAME.get(normalized);
      matched = { trade: def.trade, kind: def.kind, alias: normalized };
    } else if (SUPPORTED_KINDS.includes(normalized)) {
      const defTrade = KIND_DEFAULT_TRADE[normalized];
      matched = { trade: defTrade, kind: normalized, alias: normalized };
    } else {
      // Search specific domain aliases first, falling back to generic `mobile`
      for (const entry of ALIAS_INDEX) {
        if (entry.trade === 'mobile') continue;
        if (matchesAlias(normalized, entry)) {
          matched = entry;
          break;
        }
      }
      if (!matched && hasMobileHint) {
        const mEntry = MOBILE_HINT_ENTRIES.find(e => matchesAlias(normalized, e));
        matched = mEntry || { trade: 'mobile', kind: 'mobile', alias: 'mobile' };
      }
    }
  }

  let kind = matched?.kind || (hasValidExplicitKind ? cleanExplicitKind : 'software');
  let trade = matched?.trade || KIND_DEFAULT_TRADE[kind] || 'saas';

  if (hasValidExplicitKind) {
    kind = cleanExplicitKind;
    if (!matched) {
      trade = KIND_DEFAULT_TRADE[kind] || 'saas';
    }
  }

  const siteKind = TECH_KINDS.has(kind) ? 'tech' : 'other';
  const allowDarkHearth = DARK_HEARTH_TRADES.has(trade);
  const suggestedPlatform = kind === 'mobile' || hasMobileHint ? 'mobile' : null;

  return {
    kind,
    trade,
    siteKind,
    allowDarkHearth,
    suggestedPlatform,
    matchedAlias: matched?.alias || null,
    raw,
  };
}

/* ==========================================================================
   2. Deterministic PRNG & Weighted Anti-Repeat Sampler
   ========================================================================== */

function hashSeed(input) {
  if (typeof input === 'number' && Number.isFinite(input)) {
    return (Math.floor(Math.abs(input)) >>> 0) || 1;
  }
  const s = String(input ?? '').trim();
  if (/^\d+$/.test(s)) {
    return (Number(s) >>> 0) || 1;
  }
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 1;
}

function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normalizeSeed(seed) {
  if (seed !== undefined && seed !== null && seed !== '') {
    return hashSeed(seed);
  }
  return crypto.randomBytes(4).readUInt32BE(0) || 1;
}

/**
 * Pick an item using tiered anti-repeat filtering + affinity-weighted draw:
 * - Never repeats items already used in this batch (unless pool exhausted).
 * - Strongly prefers Tier 0 (unseen in recent 8 deals) -> Tier 1 (seen only as alternate)
 *   -> Tier 2 (oldest LRU primary).
 */
function weightedDraw(candidates, scoreFn, rng, { usedInBatch = new Set(), recentPrimary = [], recentAll = new Set(), exponent = 1.8 } = {}) {
  if (!candidates.length) return null;

  let eligible = candidates.filter(item => !usedInBatch.has(item.id));
  if (!eligible.length) eligible = candidates;

  const tier0 = eligible.filter(item => !recentAll.has(item.id));
  const primarySet = new Set(recentPrimary);
  const tier1 = eligible.filter(item => recentAll.has(item.id) && !primarySet.has(item.id));

  let activePool;
  let lruBoost = null;
  if (tier0.length > 0) {
    activePool = tier0;
  } else if (tier1.length > 0) {
    activePool = tier1;
  } else {
    activePool = eligible;
    // Build recency rank map (0 = oldest / least recently used, higher = more recent)
    const lastSeenIdx = new Map();
    recentPrimary.forEach((id, idx) => lastSeenIdx.set(id, idx));
    const maxIdx = Math.max(1, recentPrimary.length);
    lruBoost = id => {
      const idx = lastSeenIdx.get(id);
      if (idx === undefined) return 2.5;
      // Oldest gets higher multiplier, most recent gets strong penalty
      return 0.25 + 1.75 * (1 - (idx + 1) / maxIdx);
    };
  }

  const weighted = activePool.map(item => {
    const base = Math.max(1, Number(scoreFn(item)) || 1);
    const recencyMult = lruBoost ? lruBoost(item.id) : 1;
    // Higher exponent keeps top domain/tone matches dominant while preserving genuine variety
    const weight = Math.pow(base, exponent) * recencyMult;
    return { item, weight };
  });

  const total = weighted.reduce((acc, w) => acc + w.weight, 0);
  if (total <= 0) return activePool[Math.floor(rng() * activePool.length)];

  let r = rng() * total;
  for (const entry of weighted) {
    r -= entry.weight;
    if (r <= 0) return entry.item;
  }
  return weighted[weighted.length - 1].item;
}

/* ==========================================================================
   3. Industry Guardrails, Tone Tiers & Affinity Tables
   ========================================================================== */

// Systems strictly forbidden on place / hospitality / tea / florist / commerce non-tech trades
const HARD_TECH_TERMINAL_CRYPTO_SYSTEMS = new Set([
  'vector-db',
  'prism-stake',
  'cloud-mesh',
  'forge-dev',
  'mint-crypto',
]);

const PLACE_FORBIDDEN_SYSTEMS = new Set([
  ...HARD_TECH_TERMINAL_CRYPTO_SYSTEMS,
  'koma-optics',
  'apex-velo',
  'volt-ride',
  'synth-mono',
  'freight-os',
  'cargo-pulse',
  'cobalt-fintech',
  'ledger-card',
  'kinetix-pay',
  'neo-summit',
  'atlas-transit',
  'orbit-growth',
  'atelier-home',
  'luma-cam',
  'nori-sound',
  'muse-ticket',
  'vital-pack',
  'whisker-lab',
  'paws-club',
]);

const TECH_EXCLUDED_NONTECH_SYSTEMS = new Set([
  'musee-verre',
  'botanical-atelier',
  'travertine-stay',
  'savor-table',
  'velvet-cafe',
  'bloom-habit',
  'whisker-lab',
  'paws-club',
  'velour-skin',
  'ember-grill',
  'matcha-kyoto',
  'mori-shop',
  'atelier-edu',
]);

const COMMERCE_FORBIDDEN_SYSTEMS = new Set([
  ...HARD_TECH_TERMINAL_CRYPTO_SYSTEMS,
  'freight-os',
  'cargo-pulse',
  'neo-summit',
  'cobalt-fintech',
  'kinetix-pay',
  'atlas-transit',
]);

const PLACE_FORBIDDEN_ART_PACKS = new Set([
  'illus-axon-blueprint',
  'photo-darkroom-metal',
  '3d-liquid-chrome',
  '3d-anodized-hardware',
  '3d-iridescent-prism',
]);

const DARK_ART_PACKS = new Set([
  'illus-nocturne-ink',
  'photo-cinema-motion',
  'photo-darkroom-metal',
  'illus-axon-blueprint',
]);

const PLACE_FORBIDDEN_LAYOUTS = new Set([
  'darkroom-object-stage',
  'tactile-hardware-deck',
]);

const PLACE_FORBIDDEN_TYPE_PAIRINGS = new Set([
  'jetbrains-archive-ledger',
  'space-grotesk-blueprint',
  'manrope-hardware-deck',
  'unbounded-brutalist-signal',
]);

const DARK_HERO_COLOR_RHYTHMS = new Set([
  'cinema-emerald-white',
  'darkroom-basalt-copper',
  'blueprint-indigo-chalk',
  'nocturne-amber-ink',
]);

const TECH_ONLY_COLOR_RHYTHMS = new Set([
  'blueprint-indigo-chalk',
  'darkroom-basalt-copper',
  'chrome-studio-cobalt',
  'braun-warm-stone-orange',
]);

const PLACE_FORBIDDEN_MOTIFS = new Set([
  'overlay-drafting-grid',
  'glyph-slash-badge',
]);

const PLACE_FORBIDDEN_MOTIONS = new Set([
  'mot-spotlight-border',
  'mot-ambient-orb-drift',
  'mot-live-pulse-ring',
  'mot-glass-specular-tilt',
  'mot-odometer-number',
  'mot-audio-eq-wave',
]);

const CALM_AVOID_SYSTEMS = new Set([
  'neo-summit',
  'kinetic-fit',
  'prism-stake',
  'vector-db',
  'mint-crypto',
  'forge-dev',
  'vital-pack',
  'volt-ride',
  'apex-velo',
  'ember-grill',
]);

const SYSTEM_TONE_BUCKETS = {
  calm: new Set([
    'forma-saas', 'travertine-stay', 'nordic-studio', 'botanical-atelier', 'matcha-kyoto',
    'mori-shop', 'tempo-day', 'folio-cast', 'bloom-habit', 'pulse-health', 'solace-bio',
    'velvet-cafe', 'savor-table', 'clay-craft', 'atelier-edu', 'voxa-ai', 'alpin-trail',
    'cobalt-fintech',
  ]),
  balanced: new Set([
    'musee-verre', 'manatee-grid', 'orbit-growth', 'cloud-mesh', 'cobalt-fintech',
    'travertine-stay', 'botanical-atelier', 'clay-craft', 'atelier-edu', 'velour-skin',
    'solace-bio', 'ledger-card', 'synth-mono', 'freight-os', 'koma-optics', 'film-archive',
    'loom-social', 'atlas-transit', 'atelier-home', 'velvet-cafe', 'savor-table',
    'voxa-ai', 'mori-shop', 'alpin-trail', 'pulse-health', 'kinetix-pay', 'luma-cam', 'nori-sound',
  ]),
  bold: new Set([
    'whisker-lab', 'paws-club', 'ember-grill', 'velour-skin', 'vital-pack',
    'apex-velo', 'volt-ride', 'kinetic-fit', 'freight-os', 'synth-mono',
    'ledger-card', 'studio-type', 'cargo-pulse', 'neo-summit', 'riso-studio',
    'koma-optics', 'vector-db', 'prism-stake', 'film-archive', 'musee-verre',
    'cloud-mesh', 'kinetix-pay', 'luma-cam', 'nori-sound', 'mint-crypto',
    'muse-ticket', 'forge-dev', 'loom-social', 'atlas-transit',
  ]),
};

const TONE_LAYER_PREFS = {
  artPacks: {
    calm: new Set(['photo-limestone-sun', 'photo-nordic-concrete', 'illus-botanical-plate', 'illus-copperplate-etch', 'illus-editorial-line', '3d-travertine-monolith', 'photo-film-documentary', 'illus-gouache-courtyard', '3d-emerald-glass']),
    balanced: new Set(['photo-cutout-editorial', 'photo-film-documentary', 'illus-gouache-courtyard', 'illus-isometric-town', '3d-matte-clay', '3d-iridescent-prism', '3d-anodized-hardware', 'illus-chalk-storybook', 'photo-limestone-sun', '3d-emerald-glass']),
    bold: new Set(['illus-riso-duotone', 'illus-woodblock-poster', 'illus-cutpaper-collage', 'illus-stipple-mono', 'photo-cinema-motion', 'photo-darkroom-metal', '3d-liquid-chrome', 'illus-axon-blueprint', 'illus-nocturne-ink', 'photo-cutout-editorial']),
  },
  layouts: {
    calm: new Set(['asymmetric-gallery-index', 'sticky-chapter-essay', 'archival-catalogue-table', 'monolith-split-50-50', 'newspaper-broadsheet', 'architectural-dossier', 'swiss-brutalist-grid']),
    balanced: new Set(['editorial-head-overlap', 'poster-depth-layer', 'monolith-split-50-50', 'fullbleed-cinema-band', 'illustrated-world-wrap', 'floating-postcard-collage', 'asymmetric-gallery-index', 'architectural-dossier']),
    bold: new Set(['poster-depth-layer', 'kinetic-marquee-hero', 'glyph-inline-manifesto', 'fullbleed-cinema-band', 'darkroom-object-stage', 'tactile-hardware-deck', 'editorial-head-overlap', 'swiss-brutalist-grid', 'illustrated-world-wrap']),
  },
  typePairings: {
    calm: new Set(['cormorant-couture-house', 'playfair-monograph', 'newsreader-italic-essay', 'outfit-cinema-calm', 'zcool-song-poetry', 'noto-serif-sc-monolith', 'instrument-editorial-press', 'fraunces-artisan-press']),
    balanced: new Set(['jakarta-newsreader-mix', 'instrument-editorial-press', 'fraunces-artisan-press', 'playfair-monograph', 'dm-serif-broadsheet', 'bricolage-illustrated-world', 'space-grotesk-blueprint', 'manrope-hardware-deck', 'bodoni-museum-poster']),
    bold: new Set(['bodoni-museum-poster', 'syne-avant-studio', 'unbounded-brutalist-signal', 'archivo-swiss-poster', 'dm-serif-broadsheet', 'jetbrains-archive-ledger', 'bricolage-illustrated-world', 'space-grotesk-blueprint', 'manrope-hardware-deck']),
  },
  colorRhythms: {
    calm: new Set(['travertine-terracotta', 'nordic-mist-slate', 'botanical-vellum-moss', 'kyoto-washi-indigo', 'verdigris-bronze-chalk', 'atelier-sage-graphite', 'blunile-ivory-obsidian', 'sky-isometric-warm', 'ash-stipple-ink']),
    balanced: new Set(['plaster-scarlet-ticket', 'oxblood-archive-cream', 'chrome-studio-cobalt', 'braun-warm-stone-orange', 'prussian-woodblock', 'travertine-terracotta', 'kyoto-washi-indigo', 'verdigris-bronze-chalk', 'blunile-ivory-obsidian', 'sky-isometric-warm']),
    bold: new Set(['riso-cobalt-vermilion', 'swiss-broadsheet-red', 'plaster-scarlet-ticket', 'cinema-emerald-white', 'darkroom-basalt-copper', 'blueprint-indigo-chalk', 'nocturne-amber-ink', 'prussian-woodblock', 'oxblood-archive-cream', 'braun-warm-stone-orange']),
  },
  motions: {
    calm: new Set(['mot-mask-line-reveal', 'mot-image-curtain-wipe', 'mot-scroll-progress-rule', 'mot-ken-burns-breath', 'mot-panel-cross-dissolve', 'mot-drawer-accordion', 'mot-band-tone-shift', 'mot-dialog-spring-sheet', 'mot-mobile-bottom-sheet', 'mot-mobile-snap-deck']),
    balanced: new Set(['mot-sliding-tab-pill', 'mot-tactile-press-spring', 'mot-hover-image-peek', 'mot-stagger-bento', 'mot-double-arrow-swap', 'mot-svg-arrow-draw', 'mot-mask-line-reveal', 'mot-image-curtain-wipe', 'mot-sticky-stack-cards', 'mot-mobile-sticky-cta', 'mot-mobile-touch-ripple']),
    bold: new Set(['mot-split-char-wave', 'mot-3plane-parallax', 'mot-scroll-zoom-cinema', 'mot-magnetic-cta', 'mot-glass-specular-tilt', 'mot-spotlight-border', 'mot-marquee-kinetic', 'mot-odometer-number', 'mot-scroll-spin-glyph', 'mot-horizontal-film-scrub', 'mot-ambient-orb-drift', 'mot-audio-eq-wave', 'mot-live-pulse-ring', 'mot-mobile-snap-deck', 'mot-mobile-touch-ripple']),
  },
};

// Domain-priority system affinities per trade (ordered highest -> secondary)
const TRADE_SYSTEM_AFFINITY = {
  cafe: ['velvet-cafe', 'matcha-kyoto', 'travertine-stay', 'botanical-atelier', 'savor-table', 'clay-craft', 'nordic-studio', 'atelier-edu', 'mori-shop', 'folio-cast', 'bloom-habit', 'musee-verre'],
  bakery: ['savor-table', 'clay-craft', 'velvet-cafe', 'botanical-atelier', 'travertine-stay', 'matcha-kyoto', 'atelier-edu', 'mori-shop', 'whisker-lab', 'velour-skin', 'folio-cast'],
  restaurant: ['ember-grill', 'savor-table', 'travertine-stay', 'musee-verre', 'botanical-atelier', 'matcha-kyoto', 'velvet-cafe', 'atelier-edu', 'mori-shop', 'nordic-studio', 'clay-craft'],
  bar: ['ember-grill', 'film-archive', 'musee-verre', 'savor-table', 'travertine-stay', 'botanical-atelier', 'matcha-kyoto', 'atelier-edu'],
  hotel: ['travertine-stay', 'nordic-studio', 'alpin-trail', 'botanical-atelier', 'musee-verre', 'matcha-kyoto', 'savor-table', 'atelier-edu', 'mori-shop', 'loom-social', 'bloom-habit'],
  clinic: ['pulse-health', 'solace-bio', 'nordic-studio', 'travertine-stay', 'bloom-habit', 'botanical-atelier', 'tempo-day', 'matcha-kyoto', 'clay-craft', 'atelier-edu', 'mori-shop'],
  florist: ['botanical-atelier', 'bloom-habit', 'matcha-kyoto', 'travertine-stay', 'velour-skin', 'mori-shop', 'clay-craft', 'nordic-studio', 'musee-verre', 'atelier-edu', 'savor-table'],
  fitness: ['kinetic-fit', 'vital-pack', 'pulse-health', 'solace-bio', 'bloom-habit', 'alpin-trail', 'volt-ride', 'apex-velo', 'travertine-stay'],
  pet: ['whisker-lab', 'paws-club', 'clay-craft', 'mori-shop', 'botanical-atelier', 'bloom-habit', 'velour-skin', 'manatee-grid', 'savor-table', 'travertine-stay', 'velvet-cafe'],
  beauty: ['velour-skin', 'botanical-atelier', 'musee-verre', 'mori-shop', 'solace-bio', 'travertine-stay', 'matcha-kyoto', 'nordic-studio', 'loom-social', 'bloom-habit'],
  supplements: ['vital-pack', 'solace-bio', 'pulse-health', 'botanical-atelier', 'bloom-habit', 'matcha-kyoto', 'mori-shop', 'travertine-stay', 'velour-skin'],
  tea: ['matcha-kyoto', 'botanical-atelier', 'velvet-cafe', 'mori-shop', 'travertine-stay', 'nordic-studio', 'clay-craft', 'bloom-habit', 'atelier-edu', 'savor-table', 'folio-cast'],
  dtc: ['mori-shop', 'botanical-atelier', 'velour-skin', 'whisker-lab', 'vital-pack', 'matcha-kyoto', 'musee-verre', 'travertine-stay', 'nordic-studio', 'paws-club', 'clay-craft'],
  saas: ['forma-saas', 'cloud-mesh', 'orbit-growth', 'manatee-grid', 'cobalt-fintech', 'tempo-day', 'voxa-ai', 'freight-os', 'vector-db', 'ledger-card', 'studio-type'],
  devtool: ['vector-db', 'forge-dev', 'cloud-mesh', 'forma-saas', 'synth-mono', 'koma-optics', 'freight-os', 'cobalt-fintech', 'studio-type', 'orbit-growth', 'prism-stake'],
  ai: ['vector-db', 'voxa-ai', 'cloud-mesh', 'forma-saas', 'orbit-growth', 'koma-optics', 'synth-mono', 'neo-summit', 'prism-stake', 'forge-dev', 'tempo-day'],
  logistics: ['freight-os', 'cargo-pulse', 'atlas-transit', 'forma-saas', 'cobalt-fintech', 'cloud-mesh', 'manatee-grid', 'volt-ride', 'forge-dev', 'ledger-card'],
  fintech: ['cobalt-fintech', 'ledger-card', 'kinetix-pay', 'forma-saas', 'prism-stake', 'cloud-mesh', 'orbit-growth', 'mint-crypto', 'freight-os'],
  crypto: ['prism-stake', 'mint-crypto', 'kinetix-pay', 'vector-db', 'cobalt-fintech', 'neo-summit', 'cloud-mesh', 'ledger-card', 'forge-dev'],
  hardware: ['koma-optics', 'synth-mono', 'atelier-home', 'apex-velo', 'volt-ride', 'solace-bio', 'luma-cam', 'nori-sound', 'vital-pack', 'nordic-studio'],
  bike: ['apex-velo', 'volt-ride', 'koma-optics', 'kinetic-fit', 'alpin-trail', 'atlas-transit', 'synth-mono', 'freight-os'],
  audio: ['synth-mono', 'nori-sound', 'koma-optics', 'luma-cam', 'film-archive', 'folio-cast', 'muse-ticket', 'atelier-home'],
  optics: ['koma-optics', 'luma-cam', 'loom-social', 'nordic-studio', 'musee-verre', 'film-archive', 'synth-mono', 'atelier-home'],
  gaming: ['neo-summit', 'kinetic-fit', 'muse-ticket', 'apex-velo', 'vector-db', 'prism-stake', 'koma-optics', 'film-archive', 'nori-sound', 'luma-cam', 'studio-type'],
  agency: ['riso-studio', 'studio-type', 'nordic-studio', 'musee-verre', 'neo-summit', 'clay-craft', 'loom-social', 'atelier-edu', 'folio-cast'],
  museum: ['musee-verre', 'nordic-studio', 'film-archive', 'muse-ticket', 'botanical-atelier', 'riso-studio', 'loom-social', 'travertine-stay', 'folio-cast'],
  cinema: ['film-archive', 'muse-ticket', 'ember-grill', 'musee-verre', 'nori-sound', 'luma-cam', 'neo-summit', 'folio-cast'],
  typography: ['studio-type', 'riso-studio', 'musee-verre', 'nordic-studio', 'folio-cast', 'atelier-edu', 'clay-craft', 'loom-social'],
  education: ['atelier-edu', 'clay-craft', 'orbit-growth', 'folio-cast', 'tempo-day', 'manatee-grid', 'voxa-ai', 'bloom-habit', 'riso-studio', 'forma-saas'],
  editorial: ['folio-cast', 'riso-studio', 'musee-verre', 'studio-type', 'loom-social', 'botanical-atelier', 'nordic-studio', 'film-archive', 'atelier-edu'],
  architecture: ['nordic-studio', 'travertine-stay', 'musee-verre', 'atelier-home', 'alpin-trail', 'studio-type', 'botanical-atelier', 'matcha-kyoto'],
  events: ['neo-summit', 'muse-ticket', 'riso-studio', 'studio-type', 'film-archive', 'musee-verre', 'kinetic-fit'],
  mobile: ['velvet-cafe', 'paws-club', 'tempo-day', 'voxa-ai', 'mori-shop', 'kinetix-pay', 'savor-table', 'loom-social', 'pulse-health', 'bloom-habit', 'folio-cast', 'alpin-trail', 'cargo-pulse'],
};

// Map legacy system.recommendedPackId aliases to canonical 24 artPack IDs
const PACK_ALIAS_MAP = {
  'photo-darkroom-hardware': 'photo-darkroom-metal',
  '3d-optical-prism': '3d-iridescent-prism',
  '3d-frosted-bio-glass': '3d-emerald-glass',
  'photo-concrete-gallery': 'photo-nordic-concrete',
  'illus-gouache-botanical': 'illus-gouache-courtyard',
  'photo-ceramic-still': '3d-travertine-monolith',
  'photo-editorial-table': 'photo-film-documentary',
  'photo-vinyl-darkroom': 'illus-nocturne-ink',
  'illus-paper-journal': 'illus-chalk-storybook',
};

// Map legacy system.recommendedMotionIds aliases to canonical 32 motionPreset IDs
const MOTION_ALIAS_MAP = {
  'mot-hairline-draw': 'mot-scroll-progress-rule',
  'mot-spring-tab-pill': 'mot-sliding-tab-pill',
  'mot-tactile-detent': 'mot-tactile-press-spring',
  'mot-odometer-roll': 'mot-odometer-number',
  'mot-specular-tilt': 'mot-glass-specular-tilt',
  'mot-clip-curtain-wipe': 'mot-image-curtain-wipe',
  'mot-scroll-scrub-scale': 'mot-scroll-zoom-cinema',
  'mot-scroll-depth-parallax': 'mot-3plane-parallax',
  'mot-marquee-velocity': 'mot-marquee-kinetic',
  'mot-ambient-grain-drift': 'mot-ken-burns-breath',
  'mot-ambient-vinyl-spin': 'mot-audio-eq-wave',
};

function buildGuardrails(classification, effectivePlatform, tone) {
  const { kind, trade, siteKind, allowDarkHearth } = classification;
  const isTech = siteKind === 'tech';
  const isMobile = effectivePlatform === 'mobile' || kind === 'mobile';
  const allowWebGL = isTech && !isMobile;
  const maxWebGLContexts = allowWebGL ? 4 : 0;
  const maxMotions = 2;
  const isStrictLightPlace = STRICT_LIGHT_PLACE_TRADES.has(trade);
  const isFitnessBold = trade === 'fitness' && tone === 'bold';
  const allowDarkHero =
    (isTech && tone !== 'calm') ||
    allowDarkHearth ||
    isFitnessBold ||
    (kind === 'creative' && (trade === 'events' || trade === 'cinema') && tone !== 'calm');

  let forbiddenPatterns;
  let mediaStrategy;

  if (kind === 'place' || trade === 'tea') {
    forbiddenPatterns = [
      'terminal-ui',
      'phosphor-green-dark',
      'crypto-neon-glow',
      'webgl-shader-backdrop',
      'heavy-mono-telemetry',
      'lazy-inline-svg-hero',
      ...(allowDarkHero ? [] : ['pitch-black-darkroom-hero']),
    ];
    mediaStrategy = allowDarkHearth
      ? 'warm-editorial-food-and-hearth-photography (use nibbo media fetch; photo/type-led only; zero WebGL or terminal chrome)'
      : 'daylight-editorial-photography-first (use nibbo media fetch; warm paper/stone grounds; zero WebGL, terminal, or placeholder SVG scenes)';
  } else if (kind === 'commerce') {
    forbiddenPatterns = [
      'terminal-ui',
      'crypto-neon-glow',
      'webgl-shader-backdrop',
      'lazy-inline-svg-hero',
      'generic-3-icon-saas-cards',
    ];
    mediaStrategy = 'studio-product-photography-and-tactile-packaging (use nibbo media fetch; crisp studio lighting & tactile merchandising)';
  } else if (isMobile) {
    forbiddenPatterns = [
      'webgl-shader-backdrop',
      'desktop-multi-column-cram',
      'sub-44px-touch-targets',
      'sub-16px-form-inputs',
    ];
    mediaStrategy = 'mobile-4-screen-touch-flow (thumb-zone navigation, real thumbnails, native bottom sheets, zero WebGL)';
  } else if (isTech) {
    forbiddenPatterns = [
      'first-gen-purple-neon-slop',
      'emoji-headings',
      'unrequested-3-stat-vanity-bar',
      'hardcoded-off-palette-hex',
    ];
    mediaStrategy = 'product-ui-telemetry-and-interactive-configurator (real UI proof, precision diagrams, optional WebGL up to 4 contexts)';
  } else {
    // creative
    forbiddenPatterns = [
      'terminal-ui',
      'crypto-neon-glow',
      'webgl-shader-backdrop',
      'generic-saas-icon-grid',
    ];
    mediaStrategy = 'editorial-poster-typography-and-curated-photography (use nibbo media fetch; high-contrast gallery pacing)';
  }

  return {
    siteKind,
    allowWebGL,
    maxWebGLContexts,
    maxMotions,
    allowDarkHero,
    forbiddenPatterns,
    mediaStrategy,
  };
}

function filterSystems(allSystems, classification, effectivePlatform, { freeOnly = false, freeIds = new Set(), tone = 'balanced' } = {}) {
  const { kind, trade, allowDarkHearth } = classification;

  // Step 1: Universal systems only (exclude blank base 'bencho') + platform + free-only
  let pool = allSystems.filter(s => {
    if (!s || s.kind === 'base') return false;
    const plat = s.kind === 'app' ? 'mobile' : 'web';
    if (effectivePlatform === 'mobile' && plat !== 'mobile') return false;
    if (effectivePlatform === 'web' && plat !== 'web') return false;
    if (freeOnly && !(s.tier === 'free' || freeIds.has(s.id))) return false;
    return true;
  });

  if (freeOnly) {
    // Apply hard terminal/crypto block as belt-and-suspenders on free-tier fallback pool
    const safeFree = pool.filter(s => !HARD_TECH_TERMINAL_CRYPTO_SYSTEMS.has(s.id));
    return safeFree.length ? safeFree : pool;
  }

  // Step 2: Hard industry guardrails
  const isPlaceOrTea = kind === 'place' || trade === 'tea';
  const isStrictLightPlace = STRICT_LIGHT_PLACE_TRADES.has(trade);

  if (isPlaceOrTea) {
    pool = pool.filter(s => {
      if (HARD_TECH_TERMINAL_CRYPTO_SYSTEMS.has(s.id)) return false;
      if (trade === 'fitness' && s.id === 'kinetic-fit') return tone !== 'calm';
      if (trade === 'fitness' && s.id === 'vital-pack') return tone !== 'calm';
      if (trade === 'bar' && (s.id === 'ember-grill' || s.id === 'film-archive')) return true;
      if (trade === 'restaurant' && s.id === 'ember-grill') return true;
      if (PLACE_FORBIDDEN_SYSTEMS.has(s.id)) return false;
      if (isStrictLightPlace && s.dark) return false;
      if (!allowDarkHearth && trade !== 'fitness' && s.dark) return false;
      return true;
    });
  } else if (kind === 'commerce') {
    pool = pool.filter(s => {
      if (COMMERCE_FORBIDDEN_SYSTEMS.has(s.id)) return false;
      if (s.dark) return false;
      return true;
    });
  } else if (kind === 'creative') {
    pool = pool.filter(s => {
      if (HARD_TECH_TERMINAL_CRYPTO_SYSTEMS.has(s.id)) return false;
      if (trade !== 'cinema' && trade !== 'events' && s.id === 'neo-summit' && tone === 'calm') return false;
      return true;
    });
  } else if (kind === 'software' || kind === 'fintech' || kind === 'hardware' || kind === 'gaming') {
    // Tech kinds keep full access to darkroom/mono/telemetry systems while excluding clearly hospitality/floral/cafe/pet/beauty systems
    const techBiased = pool.filter(s => !TECH_EXCLUDED_NONTECH_SYSTEMS.has(s.id));
    if (techBiased.length >= 6) pool = techBiased;
  }

  // Calm tone guardrail: avoid high-flash neon/aggressive dark systems if enough calm/balanced remain
  if (tone === 'calm') {
    const calmSafe = pool.filter(s => !CALM_AVOID_SYSTEMS.has(s.id));
    if (calmSafe.length >= 3) pool = calmSafe;
  }

  return pool;
}

function scoreSystem(sys, classification, tone, effectivePlatform) {
  const { kind, trade, siteKind, allowDarkHearth } = classification;
  let score = 10;

  // 1. Direct trade affinity list
  const affinity = TRADE_SYSTEM_AFFINITY[trade] || [];
  const affIdx = affinity.indexOf(sys.id);
  if (affIdx >= 0) {
    score += Math.max(12, 48 - affIdx * 3.2);
  }

  // 2. Dynamic keyword match (ensures live-synced future systems score properly too!)
  const kws = (sys.keywords || []).map(k => String(k).toLowerCase());
  const hay = `${sys.id} ${sys.category || ''} ${sys.desc?.en || ''} ${sys.desc?.zh || ''} ${kws.join(' ')}`.toLowerCase();
  if (hay.includes(trade)) score += 14;
  if (classification.raw && classification.raw.length >= 2 && hay.includes(classification.raw.toLowerCase())) {
    score += 12;
  }

  // 3. Tone alignment (calm | balanced | bold)
  if (SYSTEM_TONE_BUCKETS[tone]?.has(sys.id)) {
    score += 20;
  } else if (tone === 'calm' && !sys.dark) {
    score += 5;
  } else if (tone === 'bold' && sys.dark && (siteKind === 'tech' || allowDarkHearth || trade === 'fitness')) {
    score += 10;
  }

  // 4. Category alignment
  if (kind === 'software' && sys.category === 'saas') score += 8;
  if (kind === 'fintech' && (sys.category === 'saas' || sys.category === 'finance')) score += 8;
  if (kind === 'hardware' && sys.category === 'hardware') score += 9;
  if (kind === 'creative' && (sys.category === 'creative' || sys.category === 'brand' || sys.category === 'media')) score += 7;
  if ((kind === 'place' || kind === 'commerce') && (sys.category === 'brand' || sys.category === 'life')) score += 7;

  // 5. Platform preference (subtle web affinity when platform === 'all' & kind !== 'mobile', except flagship app hits)
  if (effectivePlatform === 'all' && kind !== 'mobile' && sys.kind === 'web') {
    score += 5;
  }

  return Math.max(1, score);
}

function filterArtPacks(artPacks, classification, tone) {
  const { kind, trade, allowDarkHearth } = classification;
  const isPlaceOrTea = kind === 'place' || trade === 'tea';
  const isStrictLight = STRICT_LIGHT_PLACE_TRADES.has(trade);

  let pool = artPacks.filter(p => {
    if (isPlaceOrTea) {
      if (PLACE_FORBIDDEN_ART_PACKS.has(p.id)) return false;
      if (isStrictLight && DARK_ART_PACKS.has(p.id)) return false;
      if (!allowDarkHearth && p.id === 'illus-nocturne-ink') return false;
    } else if (kind === 'commerce') {
      if (p.id === 'illus-axon-blueprint' || p.id === 'photo-darkroom-metal' || p.id === 'illus-nocturne-ink') return false;
      if (trade === 'pet' && p.id === 'photo-cinema-motion') return false;
    }
    if (tone === 'calm' && p.id === 'illus-nocturne-ink' && !allowDarkHearth) return false;
    return true;
  });

  return pool.length ? pool : artPacks;
}

function scoreArtPack(pack, sys, classification, tone) {
  let score = 10;
  const mappedRec = PACK_ALIAS_MAP[sys.recommendedPackId] || sys.recommendedPackId;
  if (pack.id === mappedRec) score += 16;
  if (TONE_LAYER_PREFS.artPacks[tone]?.has(pack.id)) score += 12;

  const { kind, trade, siteKind } = classification;
  const bestForText = `${(pack.bestFor?.en || []).join(' ')} ${(pack.bestFor?.zh || []).join(' ')} ${(pack.mood || []).join(' ')}`.toLowerCase();
  if (bestForText.includes(trade)) score += 10;
  if (kind === 'place' && (pack.category === 'photography' || pack.category === 'illustration')) score += 8;
  if (kind === 'commerce' && (pack.category === 'photography' || pack.category === '3d-material' || pack.id === 'illus-botanical-plate')) score += 6;
  if (siteKind === 'tech' && (pack.category === '3d-material' || pack.id === 'illus-axon-blueprint' || pack.id === 'photo-darkroom-metal' || pack.id === 'illus-stipple-mono')) score += 8;
  if (kind === 'creative' && (pack.id === 'photo-cutout-editorial' || pack.id === 'illus-riso-duotone' || pack.id === 'illus-copperplate-etch' || pack.id === 'illus-woodblock-poster')) score += 8;
  return score;
}

function filterLayouts(layouts, classification, tone) {
  const { kind, trade } = classification;
  const isPlaceOrTea = kind === 'place' || trade === 'tea';
  const isStrictLight = STRICT_LIGHT_PLACE_TRADES.has(trade);

  let pool = layouts.filter(l => {
    if (isPlaceOrTea) {
      if (PLACE_FORBIDDEN_LAYOUTS.has(l.id)) return false;
      if (isStrictLight && l.id === 'kinetic-marquee-hero') return false;
      if ((trade === 'cafe' || trade === 'bakery' || trade === 'florist') && l.id === 'architectural-dossier') return false;
    } else if (kind === 'commerce') {
      if (PLACE_FORBIDDEN_LAYOUTS.has(l.id)) return false;
    }
    if (tone === 'calm' && (l.id === 'kinetic-marquee-hero' || l.id === 'darkroom-object-stage')) return false;
    return true;
  });

  return pool.length ? pool : layouts;
}

function scoreLayout(layout, sys, classification, tone) {
  let score = 10;
  if (TONE_LAYER_PREFS.layouts[tone]?.has(layout.id)) score += 13;
  const { kind, trade, siteKind } = classification;
  const hay = `${layout.id} ${(layout.bestFor?.en || []).join(' ')} ${(layout.bestFor?.zh || []).join(' ')}`.toLowerCase();
  if (hay.includes(trade)) score += 10;
  if (kind === 'place' && ['monolith-split-50-50', 'asymmetric-gallery-index', 'editorial-head-overlap', 'floating-postcard-collage', 'sticky-chapter-essay', 'fullbleed-cinema-band'].includes(layout.id)) score += 9;
  if (kind === 'commerce' && ['monolith-split-50-50', 'editorial-head-overlap', 'poster-depth-layer', 'asymmetric-gallery-index', 'fullbleed-cinema-band'].includes(layout.id)) score += 8;
  if (siteKind === 'tech' && ['swiss-brutalist-grid', 'architectural-dossier', 'darkroom-object-stage', 'tactile-hardware-deck', 'glyph-inline-manifesto', 'illustrated-world-wrap'].includes(layout.id)) score += 9;
  if (kind === 'creative' && ['poster-depth-layer', 'newspaper-broadsheet', 'archival-catalogue-table', 'glyph-inline-manifesto', 'kinetic-marquee-hero'].includes(layout.id)) score += 8;
  if (sys.dark && layout.id === 'darkroom-object-stage') score += 8;
  return score;
}

function filterTypePairings(pairings, classification, tone) {
  const { kind, trade } = classification;
  const isPlaceOrTea = kind === 'place' || trade === 'tea';
  let pool = pairings.filter(tp => {
    if (isPlaceOrTea && PLACE_FORBIDDEN_TYPE_PAIRINGS.has(tp.id)) return false;
    if (kind === 'commerce' && (tp.id === 'jetbrains-archive-ledger' || tp.id === 'space-grotesk-blueprint' || tp.id === 'manrope-hardware-deck')) return false;
    if (tone === 'calm' && (tp.id === 'unbounded-brutalist-signal' || tp.id === 'archivo-swiss-poster')) return false;
    return true;
  });
  return pool.length ? pool : pairings;
}

function scoreTypePairing(tp, sys, classification, tone) {
  let score = 10;
  if (TONE_LAYER_PREFS.typePairings[tone]?.has(tp.id)) score += 13;
  const { kind, trade, siteKind } = classification;
  if (sys.defaultFont === 'editorial' && tp.category === 'editorial-serif') score += 8;
  if (sys.defaultFont === 'mono' && (tp.id === 'jetbrains-archive-ledger' || tp.id === 'space-grotesk-blueprint' || tp.id === 'manrope-hardware-deck')) score += 9;
  if (sys.defaultFont === 'sans' && tp.category === 'architectural-sans') score += 6;
  if (kind === 'place' && (tp.category === 'editorial-serif' || tp.id === 'zcool-song-poetry' || tp.id === 'newsreader-italic-essay' || tp.id === 'outfit-cinema-calm')) score += 9;
  if (trade === 'tea' && (tp.id === 'zcool-song-poetry' || tp.id === 'noto-serif-sc-monolith' || tp.id === 'fraunces-artisan-press')) score += 14;
  if (siteKind === 'tech' && (tp.category === 'architectural-sans' || tp.id === 'jakarta-newsreader-mix' || tp.id === 'jetbrains-archive-ledger')) score += 8;
  if (kind === 'creative' && (tp.id === 'bodoni-museum-poster' || tp.id === 'syne-avant-studio' || tp.id === 'dm-serif-broadsheet' || tp.id === 'cormorant-couture-house')) score += 8;
  return score;
}

function filterColorRhythms(rhythms, classification, tone) {
  const { kind, trade, allowDarkHearth } = classification;
  const isPlaceOrTea = kind === 'place' || trade === 'tea';
  const isStrictLight = STRICT_LIGHT_PLACE_TRADES.has(trade);

  let pool = rhythms.filter(r => {
    if (isPlaceOrTea) {
      if (TECH_ONLY_COLOR_RHYTHMS.has(r.id)) return false;
      if (isStrictLight && DARK_HERO_COLOR_RHYTHMS.has(r.id)) return false;
      if (!allowDarkHearth && DARK_HERO_COLOR_RHYTHMS.has(r.id)) return false;
    } else if (kind === 'commerce') {
      if (TECH_ONLY_COLOR_RHYTHMS.has(r.id)) return false;
      if (trade === 'pet' && DARK_HERO_COLOR_RHYTHMS.has(r.id)) return false;
      if (tone === 'calm' && DARK_HERO_COLOR_RHYTHMS.has(r.id)) return false;
    }
    if (tone === 'calm' && DARK_HERO_COLOR_RHYTHMS.has(r.id)) return false;
    if (tone === 'calm' && isPlaceOrTea && (r.id === 'swiss-broadsheet-red' || r.id === 'riso-cobalt-vermilion')) return false;
    return true;
  });

  return pool.length ? pool : rhythms;
}

function scoreColorRhythm(rhythm, sys, classification, tone) {
  let score = 10;
  if (TONE_LAYER_PREFS.colorRhythms[tone]?.has(rhythm.id)) score += 13;
  const { kind, trade, siteKind } = classification;
  const heroBg = parseColor(rhythm.bands?.hero?.bg);
  const heroDark = heroBg ? luminance(heroBg) < 0.2 : false;
  if (sys.dark === heroDark) score += 9;
  const hay = `${rhythm.id} ${(rhythm.mood || []).join(' ')} ${(rhythm.bestFor?.en || []).join(' ')} ${(rhythm.bestFor?.zh || []).join(' ')}`.toLowerCase();
  if (hay.includes(trade)) score += 10;
  if (kind === 'place' && ['travertine-terracotta', 'botanical-vellum-moss', 'kyoto-washi-indigo', 'oxblood-archive-cream', 'atelier-sage-graphite', 'verdigris-bronze-chalk'].includes(rhythm.id)) score += 9;
  if (siteKind === 'tech' && ['chrome-studio-cobalt', 'blueprint-indigo-chalk', 'darkroom-basalt-copper', 'braun-warm-stone-orange', 'swiss-broadsheet-red', 'nordic-mist-slate', 'sky-isometric-warm'].includes(rhythm.id)) score += 8;
  return score;
}

function filterMotifs(motifs, classification, tone) {
  const { kind, trade, allowDarkHearth } = classification;
  const isPlaceOrTea = kind === 'place' || trade === 'tea';
  const isStrictLight = STRICT_LIGHT_PLACE_TRADES.has(trade);

  let pool = motifs.filter(m => {
    if (isPlaceOrTea) {
      if (PLACE_FORBIDDEN_MOTIFS.has(m.id)) return false;
      if (isStrictLight && m.id === 'overlay-cinema-grid') return false;
      if (!allowDarkHearth && m.id === 'overlay-cinema-grid') return false;
      if (trade !== 'hotel' && m.id === 'ornament-compass-rose') return false;
      if ((tone === 'calm' || trade === 'clinic') && m.id === 'meta-kinetic-marquee') return false;
    }
    if (tone === 'calm' && (m.id === 'meta-kinetic-marquee' || m.id === 'glyph-kinetic-sparkle')) return false;
    return true;
  });

  return pool.length ? pool : motifs;
}

function scoreMotif(motif, classification, tone) {
  let score = 10;
  const { kind, trade, siteKind } = classification;
  if (kind === 'place' && ['mask-arch-frame', 'mask-postage-stamp', 'mask-torn-paper-top', 'ornament-botanical-olive', 'ornament-copperplate-bird', 'ornament-laurel-stamp', 'overlay-paper-grain', 'overlay-plaster-vignette', 'meta-bilingual-stamp', 'glyph-hand-oval'].includes(motif.id)) score += 10;
  if (trade === 'tea' && ['meta-vertical-colophon', 'meta-bilingual-stamp', 'overlay-paper-grain', 'ornament-botanical-olive'].includes(motif.id)) score += 10;
  if (siteKind === 'tech' && ['glyph-slash-badge', 'meta-spec-ledger-row', 'meta-fraction-counter', 'overlay-drafting-grid', 'ornament-compass-rose', 'overlay-frosted-dock', 'ornament-crop-marks'].includes(motif.id)) score += 10;
  if (kind === 'creative' && ['mask-ticket-stub', 'mask-sharp-luxury-frame', 'mask-film-sprocket', 'glyph-curved-arrow', 'meta-bracket-label', 'overlay-duotone-wash'].includes(motif.id)) score += 9;
  if (tone === 'calm' && motif.tone === 'light') score += 6;
  if (tone === 'bold' && (motif.tone === 'vivid' || motif.tone === 'dark')) score += 6;
  return score;
}

function filterMotions(motions, classification, effectivePlatform, tone) {
  const { kind, trade, allowDarkHearth } = classification;
  const isPlaceOrTea = kind === 'place' || trade === 'tea';
  const isStrictLight = STRICT_LIGHT_PLACE_TRADES.has(trade);

  let pool = motions.filter(m => {
    if (isPlaceOrTea) {
      if (PLACE_FORBIDDEN_MOTIONS.has(m.id)) return false;
      if ((isStrictLight || tone === 'calm') && m.id === 'mot-marquee-kinetic') return false;
      if (isStrictLight && m.id === 'mot-3plane-parallax' && tone === 'calm') return false;
    } else if (kind === 'commerce') {
      if (m.id === 'mot-spotlight-border' || m.id === 'mot-live-pulse-ring') return false;
    }
    if (m.id === 'mot-audio-eq-wave' && !['audio', 'cinema', 'museum', 'editorial', 'gaming'].includes(trade)) {
      return false;
    }
    if (tone === 'calm' && ['mot-marquee-kinetic', 'mot-split-char-wave', 'mot-ambient-orb-drift', 'mot-spotlight-border', 'mot-magnetic-cta'].includes(m.id)) {
      return false;
    }
    // On desktop-only web, avoid mobile-specific bottom-sheet/snap-deck motions
    if (effectivePlatform === 'web' && m.group === 'mobile') return false;
    return true;
  });

  // For restaurant/bar dark hearth, still block spotlight/telemetry/shader motions (already in PLACE_FORBIDDEN_MOTIONS)
  void allowDarkHearth;
  return pool.length ? pool : motions;
}

function scoreMotion(motion, sys, classification, effectivePlatform, tone) {
  let score = 10;
  const mappedRecs = (sys.recommendedMotionIds || []).map(id => MOTION_ALIAS_MAP[id] || id);
  if (mappedRecs.includes(motion.id)) score += 14;
  if (TONE_LAYER_PREFS.motions[tone]?.has(motion.id)) score += 12;

  const isMobile = effectivePlatform === 'mobile' || classification.kind === 'mobile' || sys.kind === 'app';
  if (isMobile && motion.group === 'mobile') score += 18;
  if (!isMobile && motion.group === 'mobile') score -= 6;
  if (classification.kind === 'place' && ['mot-mask-line-reveal', 'mot-image-curtain-wipe', 'mot-ken-burns-breath', 'mot-scroll-progress-rule', 'mot-band-tone-shift', 'mot-dialog-spring-sheet'].includes(motion.id)) score += 9;
  if (classification.siteKind === 'tech' && ['mot-sliding-tab-pill', 'mot-tactile-press-spring', 'mot-odometer-number', 'mot-glass-specular-tilt', 'mot-spotlight-border', 'mot-stagger-bento'].includes(motion.id)) score += 8;
  return Math.max(1, score);
}

/* ==========================================================================
   4. WCAG AA Brand Color Rhythm Calibrator (uses `color.mjs`)
   ========================================================================== */

function ensureContrastAgainst(fgHex, bgHex, minRatio = 4.55) {
  const fg = parseColor(fgHex);
  const bg = parseColor(bgHex);
  if (!fg || !bg) return fgHex;
  if (contrast(fg, bg) >= minRatio) return toHex(fg);

  const bgLum = luminance(bg);
  const darken = bgLum >= 0.45;
  let lch = oklch(fg);
  for (let i = 0; i < 60; i++) {
    lch = { ...lch, L: Math.min(0.97, Math.max(0.10, lch.L + (darken ? -0.015 : 0.015))) };
    const cand = parseColor(toHex(fromOklch(lch)));
    if (cand && contrast(cand, bg) >= minRatio) return toHex(cand);
  }
  return darken ? '#111111' : '#FFFFFF';
}

function calibrateAccessibleAccentForBg(brandHex, bgHex, minRatio = 4.55) {
  const brand = parseColor(brandHex);
  const bg = parseColor(bgHex);
  const white = parseColor('#FFFFFF');
  const black = parseColor('#111111');
  if (!brand || !bg) {
    return { accent: brandHex, onAccent: '#FFFFFF', contrastOnBg: 7, contrastOnAccent: 7 };
  }

  const pickBestOn = c => {
    const cW = contrast(c, white);
    const cB = contrast(c, black);
    return cW >= cB ? { hex: '#FFFFFF', color: white, ratio: cW } : { hex: '#111111', color: black, ratio: cB };
  };

  // First check if exact brand hex ALREADY passes BOTH accent-on-bg >= minRatio AND onAccent-on-accent >= minRatio!
  const directOn = pickBestOn(brand);
  const directBgRatio = contrast(brand, bg);
  if (directBgRatio >= minRatio && directOn.ratio >= minRatio) {
    return {
      accent: toHex(brand),
      onAccent: directOn.hex,
      contrastOnBg: Math.round(directBgRatio * 100) / 100,
      contrastOnAccent: Math.round(directOn.ratio * 100) / 100,
    };
  }

  // Nudge OKLCH lightness along exact brand hue until BOTH bg contrast & button text contrast >= minRatio
  const bgDark = luminance(bg) < 0.35;
  const baseLch = oklch(brand);
  const targetOnHex = bgDark ? '#111111' : '#FFFFFF';
  const targetOn = bgDark ? black : white;

  let best = null;
  for (let step = 0; step <= 85; step++) {
    const L = bgDark
      ? Math.min(0.92, Math.max(0.55, baseLch.L + step * 0.008))
      : Math.max(0.18, Math.min(0.55, baseLch.L - step * 0.008));
    // Also scan full accessible sweep if starting on opposite side
    const sweepL = bgDark ? Math.min(0.92, 0.56 + step * 0.0042) : Math.max(0.16, 0.54 - step * 0.0045);
    for (const candL of [L, sweepL]) {
      const cand = parseColor(toHex(fromOklch({ L: candL, C: Math.max(0.06, baseLch.C), h: baseLch.h })));
      if (!cand) continue;
      const rBg = contrast(cand, bg);
      const rOn = contrast(cand, targetOn);
      if (rBg >= minRatio && rOn >= minRatio) {
        const dist = Math.abs(candL - baseLch.L);
        if (!best || dist < best.dist) {
          best = {
            dist,
            accent: toHex(cand),
            onAccent: targetOnHex,
            contrastOnBg: Math.round(rBg * 100) / 100,
            contrastOnAccent: Math.round(rOn * 100) / 100,
          };
        }
      }
    }
    if (best && step > 10) break;
  }

  if (best) {
    return {
      accent: best.accent,
      onAccent: best.onAccent,
      contrastOnBg: best.contrastOnBg,
      contrastOnAccent: best.contrastOnAccent,
    };
  }

  // Guaranteed fallback
  const fallbackAccent = bgDark ? '#E5E7EB' : '#1E3A8A';
  const fallbackOn = bgDark ? '#111111' : '#FFFFFF';
  return {
    accent: fallbackAccent,
    onAccent: fallbackOn,
    contrastOnBg: Math.round(contrast(parseColor(fallbackAccent), bg) * 100) / 100,
    contrastOnAccent: Math.round(contrast(parseColor(fallbackAccent), parseColor(fallbackOn)) * 100) / 100,
  };
}

/**
 * Calibrate a 4-band Color Rhythm around a custom `--brand "#HEX"` while preserving
 * WCAG AA (>= 4.5:1) across every band's ink/bg, inkMuted/bg, accent/bg, and onAccent/accent!
 */
export function calibrateBrandColorRhythm(brandInput, baseRhythm, { isDark = false } = {}) {
  const parsed = parseColor(brandInput);
  if (!parsed) {
    throw new Error(`Invalid --brand color "${brandInput}". Provide a valid CSS color such as "#2563EB".`);
  }
  const brandHex = toHex(parsed);
  const brandLch = oklch(parsed);
  const hue = Number.isFinite(brandLch.h) ? brandLch.h : 220;
  const softChroma = Math.min(0.022, Math.max(0.006, brandLch.C * 0.14));

  // Synthesize brand-harmonized light & dark grounds
  const lightHeroBg = toHex(fromOklch({ L: 0.975, C: softChroma, h: hue }));
  const lightHeroSurface = toHex(fromOklch({ L: 0.992, C: softChroma * 0.5, h: hue }));
  const lightBorder = toHex(fromOklch({ L: 0.87, C: softChroma * 1.4, h: hue }));

  const darkHeroBg = toHex(fromOklch({ L: 0.145, C: Math.min(0.025, softChroma * 1.4), h: hue }));
  const darkHeroSurface = toHex(fromOklch({ L: 0.205, C: Math.min(0.028, softChroma * 1.6), h: hue }));
  const darkBorder = toHex(fromOklch({ L: 0.31, C: Math.min(0.03, softChroma * 1.6), h: hue }));

  const closingBrandCal = calibrateAccessibleAccentForBg(brandHex, '#FFFFFF', 4.55);
  const closingBg = closingBrandCal.accent;
  const closingBgColor = parseColor(closingBg);
  const closingSurface = toHex(mix(closingBgColor, parseColor(luminance(closingBgColor) > 0.4 ? '#FFFFFF' : '#000000'), 0.14));
  const closingInk = closingBrandCal.onAccent;
  const closingMuted = ensureContrastAgainst(
    toHex(mix(parseColor(closingInk), closingBgColor, 0.16)),
    closingBg,
    4.55
  );
  const closingBorder = toHex(mix(closingBgColor, parseColor(closingInk), 0.28));
  const closingBtnAccent = closingInk;
  const closingBtnOn = closingBg;

  const makeLightBand = (role, bg, surface, border) => {
    const ink = ensureContrastAgainst(toHex(fromOklch({ L: 0.17, C: softChroma, h: hue })), bg, 10);
    const inkMuted = ensureContrastAgainst(toHex(fromOklch({ L: 0.40, C: softChroma * 1.2, h: hue })), bg, 4.65);
    const acc = calibrateAccessibleAccentForBg(brandHex, bg, 4.55);
    return {
      role,
      bg,
      surface,
      ink,
      inkMuted,
      accent: acc.accent,
      onAccent: acc.onAccent,
      border,
      wcag: {
        inkOnBg: Math.round(contrast(parseColor(ink), parseColor(bg)) * 100) / 100,
        inkMutedOnBg: Math.round(contrast(parseColor(inkMuted), parseColor(bg)) * 100) / 100,
        accentOnBg: acc.contrastOnBg,
        onAccentOnAccent: acc.contrastOnAccent,
      },
    };
  };

  const makeDarkBand = (role, bg, surface, border) => {
    const ink = ensureContrastAgainst(toHex(fromOklch({ L: 0.96, C: softChroma * 0.5, h: hue })), bg, 10);
    const inkMuted = ensureContrastAgainst(toHex(fromOklch({ L: 0.78, C: softChroma, h: hue })), bg, 4.65);
    const acc = calibrateAccessibleAccentForBg(brandHex, bg, 4.55);
    return {
      role,
      bg,
      surface,
      ink,
      inkMuted,
      accent: acc.accent,
      onAccent: acc.onAccent,
      border,
      wcag: {
        inkOnBg: Math.round(contrast(parseColor(ink), parseColor(bg)) * 100) / 100,
        inkMutedOnBg: Math.round(contrast(parseColor(inkMuted), parseColor(bg)) * 100) / 100,
        accentOnBg: acc.contrastOnBg,
        onAccentOnAccent: acc.contrastOnAccent,
      },
    };
  };

  const hero = isDark
    ? makeDarkBand(baseRhythm.bands?.hero?.role || { zh: '品牌暗调主屏', en: 'Brand dark hero band' }, darkHeroBg, darkHeroSurface, darkBorder)
    : makeLightBand(baseRhythm.bands?.hero?.role || { zh: '品牌浅调主屏', en: 'Brand light hero band' }, lightHeroBg, lightHeroSurface, lightBorder);

  const contrastBand = isDark
    ? makeLightBand(baseRhythm.bands?.contrastBand?.role || { zh: '浅色高对比翻转带', en: 'Light contrast flip band' }, lightHeroBg, '#FFFFFF', lightBorder)
    : makeDarkBand(baseRhythm.bands?.contrastBand?.role || { zh: '深色高对比翻转带', en: 'Dark contrast flip band' }, darkHeroBg, darkHeroSurface, darkBorder);

  const editorialBand = makeLightBand(
    baseRhythm.bands?.editorialBand?.role || { zh: '纯净规格与长文阅读带', en: 'Crisp editorial & spec band' },
    '#FFFFFF',
    lightHeroBg,
    lightBorder
  );

  const closingBand = {
    role: baseRhythm.bands?.closingBand?.role || { zh: '品牌主色收束尾屏', en: 'Signature brand closing band' },
    bg: closingBg,
    surface: closingSurface,
    ink: closingInk,
    inkMuted: closingMuted,
    accent: closingBtnAccent,
    onAccent: closingBtnOn,
    border: closingBorder,
    wcag: {
      inkOnBg: Math.round(contrast(parseColor(closingInk), parseColor(closingBg)) * 100) / 100,
      inkMutedOnBg: Math.round(contrast(parseColor(closingMuted), parseColor(closingBg)) * 100) / 100,
      accentOnBg: Math.round(contrast(parseColor(closingBtnAccent), parseColor(closingBg)) * 100) / 100,
      onAccentOnAccent: Math.round(contrast(parseColor(closingBtnOn), parseColor(closingBtnAccent)) * 100) / 100,
    },
  };

  const lightAcc = calibrateAccessibleAccentForBg(brandHex, '#FFFFFF', 4.55);
  const darkAcc = calibrateAccessibleAccentForBg(brandHex, darkHeroBg, 4.55);

  return {
    id: `custom-brand-${baseRhythm.id}`,
    baseId: baseRhythm.id,
    custom: true,
    name: {
      zh: `品牌校准（${brandHex}）· ${baseRhythm.name.zh}`,
      en: `Brand Calibrated (${brandHex}) · ${baseRhythm.name.en}`,
    },
    inspiredBy: `Custom brand ${brandHex} calibrated over ${baseRhythm.name.en} (WCAG AA >= 4.5:1)`,
    rhythmPattern: `${isDark ? 'Brand Dark Hero' : 'Brand Tinted Paper'} → Contrast Flip → Pure Spec White → ${brandHex} Closing`,
    mood: [...new Set(['custom-brand', 'wcag-aa', ...(baseRhythm.mood || [])])],
    bands: { hero, contrastBand, editorialBand, closingBand },
    customBrand: {
      input: String(brandInput).trim(),
      hex: brandHex,
      wcagAA: true,
      minContrast: 4.5,
      tokens: {
        brand: brandHex,
        accentLightSurface: lightAcc.accent,
        onAccentLightSurface: lightAcc.onAccent,
        accentDarkSurface: darkAcc.accent,
        onAccentDarkSurface: darkAcc.onAccent,
        heroBg: hero.bg,
        heroInk: hero.ink,
        heroAccent: hero.accent,
        heroOnAccent: hero.onAccent,
        closingBg: closingBand.bg,
        closingInk: closingBand.ink,
      },
      wcag: {
        heroInkOnBg: hero.wcag.inkOnBg,
        heroAccentOnBg: hero.wcag.accentOnBg,
        heroOnAccentOnAccent: hero.wcag.onAccentOnAccent,
        editorialAccentOnBg: editorialBand.wcag.accentOnBg,
        editorialOnAccentOnAccent: editorialBand.wcag.onAccentOnAccent,
        closingInkOnBg: closingBand.wcag.inkOnBg,
      },
    },
  };
}

/* ==========================================================================
   5. Anti-Repeat History Store (`.nibbo/history.json` + `NIBBO_RECENT_HISTORY`)
   ========================================================================== */

function getHistoryPaths(cwd) {
  const paths = [];
  if (cwd) {
    paths.push(path.join(path.resolve(cwd), HISTORY_REL));
  }
  const envPath = String(process.env.NIBBO_RECENT_HISTORY || '').trim();
  if (envPath) {
    const resolved = path.resolve(envPath);
    if (!paths.includes(resolved)) paths.push(resolved);
  }
  return paths;
}

async function readSingleHistoryFile(filePath) {
  try {
    const raw = JSON.parse(await readFile(filePath, 'utf8'));
    if (raw && typeof raw === 'object' && Array.isArray(raw.entries)) {
      return raw;
    }
  } catch {}
  return null;
}

function summarizeHistoryEntries(entries) {
  const trimmed = entries.slice(-MAX_HISTORY_ENTRIES);
  const uniqTail = arr => {
    const out = [];
    for (const v of arr) {
      if (!v) continue;
      const idx = out.indexOf(v);
      if (idx >= 0) out.splice(idx, 1);
      out.push(v);
    }
    return out;
  };
  return {
    schema: 'nibbo.history/v1',
    updatedAt: new Date().toISOString(),
    maxEntries: MAX_HISTORY_ENTRIES,
    entries: trimmed,
    systems: uniqTail(trimmed.map(e => e.system)),
    layouts: uniqTail(trimmed.map(e => e.layout)),
    typePairings: uniqTail(trimmed.map(e => e.typePairing)),
    colorRhythms: uniqTail(trimmed.map(e => e.colorRhythm)),
    artPacks: uniqTail(trimmed.map(e => e.artPack)),
  };
}

export async function readDealHistory({ cwd = '', noRecent = false } = {}) {
  if (noRecent) {
    return {
      enabled: false,
      paths: [],
      entries: [],
      primary: { systems: [], layouts: [], typePairings: [], colorRhythms: [], artPacks: [] },
      all: { systems: new Set(), layouts: new Set(), typePairings: new Set(), colorRhythms: new Set(), artPacks: new Set() },
    };
  }

  const paths = getHistoryPaths(cwd);
  const mergedByKey = new Map();

  for (const p of paths) {
    const doc = await readSingleHistoryFile(p);
    if (!doc) continue;
    for (const entry of doc.entries) {
      if (!entry || typeof entry !== 'object') continue;
      const key = entry.dealId || `${entry.dealtAt || ''}:${entry.system || ''}:${entry.layout || ''}`;
      mergedByKey.set(key, entry);
    }
  }

  const entries = [...mergedByKey.values()]
    .sort((a, b) => String(a.dealtAt || '').localeCompare(String(b.dealtAt || '')))
    .slice(-MAX_HISTORY_ENTRIES);

  const primary = {
    systems: entries.map(e => e.system).filter(Boolean),
    layouts: entries.map(e => e.layout).filter(Boolean),
    typePairings: entries.map(e => e.typePairing).filter(Boolean),
    colorRhythms: entries.map(e => e.colorRhythm).filter(Boolean),
    artPacks: entries.map(e => e.artPack).filter(Boolean),
  };

  const collectAll = (field, allField) => {
    const set = new Set();
    for (const e of entries) {
      if (e[field]) set.add(e[field]);
      if (Array.isArray(e[allField])) {
        for (const id of e[allField]) if (id) set.add(id);
      }
    }
    return set;
  };

  return {
    enabled: true,
    paths,
    entries,
    primary,
    all: {
      systems: collectAll('system', 'allSystems'),
      layouts: collectAll('layout', 'allLayouts'),
      typePairings: collectAll('typePairing', 'allTypePairings'),
      colorRhythms: collectAll('colorRhythm', 'allColorRhythms'),
      artPacks: collectAll('artPack', 'allArtPacks'),
    },
  };
}

async function upsertHistoryEntry(paths, newEntry) {
  for (const filePath of paths) {
    try {
      const existing = await readSingleHistoryFile(filePath);
      const entries = existing ? [...existing.entries] : [];
      const existingIdx = newEntry.dealId
        ? entries.findIndex(e => e && e.dealId === newEntry.dealId)
        : -1;
      if (existingIdx >= 0) {
        entries[existingIdx] = newEntry;
      } else {
        entries.push(newEntry);
      }
      const doc = summarizeHistoryEntries(entries);
      await mkdir(path.dirname(filePath), { recursive: true });
      await writeFile(filePath, JSON.stringify(doc, null, 2) + '\n', 'utf8');
    } catch {
      // Never crash a deal if cross-project history path is unwritable
    }
  }
}

function buildHistoryEntry(dealResult, pickIndex = 0) {
  const picked = dealResult.hands[pickIndex] || dealResult.hands[0];
  return {
    dealId: dealResult.dealId,
    dealtAt: dealResult.dealtAt,
    kind: dealResult.kind,
    trade: dealResult.trade,
    tone: dealResult.tone,
    platform: dealResult.platform,
    pickIndex,
    system: picked.system.id,
    artPack: picked.artPack.id,
    layout: picked.layout.id,
    typePairing: picked.typePairing.id,
    colorRhythm: picked.colorRhythm.baseId || picked.colorRhythm.id,
    allSystems: dealResult.hands.map(h => h.system.id),
    allArtPacks: dealResult.hands.map(h => h.artPack.id),
    allLayouts: dealResult.hands.map(h => h.layout.id),
    allTypePairings: dealResult.hands.map(h => h.typePairing.id),
    allColorRhythms: dealResult.hands.map(h => h.colorRhythm.baseId || h.colorRhythm.id),
  };
}

/* ==========================================================================
   6. Main Combinatorial Dealer (`dealDesign`, `writeDealToProject`, `formatDealReport`)
   ========================================================================== */

export async function dealDesign({
  trade = '',
  kind = '',
  tone = 'balanced',
  platform = '',
  brand = '',
  count = 3,
  freeOnly = false,
  noRecent = false,
  recordHistory = true,
  seed = undefined,
  cwd = '',
  catalog = null,
  apiBase = '',
  lang = 'zh',
} = {}) {
  const cleanTone = String(tone || 'balanced').trim().toLowerCase();
  if (!VALID_TONES.has(cleanTone)) {
    throw new Error(`Invalid --tone "${tone}". Expected one of: calm, balanced, bold.`);
  }

  const rawPlatform = String(platform || '').trim().toLowerCase();
  if (rawPlatform && !VALID_PLATFORMS.has(rawPlatform)) {
    throw new Error(`Invalid --platform "${platform}". Expected one of: web, mobile, all.`);
  }

  if (kind && !SUPPORTED_KINDS.includes(String(kind).trim().toLowerCase())) {
    throw new Error(`Invalid --kind "${kind}". Expected one of: ${SUPPORTED_KINDS.join(', ')}.`);
  }

  const brandStr = String(brand || '').trim();
  let parsedBrandHex = null;
  if (brandStr) {
    const parsed = parseColor(brandStr);
    if (!parsed) {
      throw new Error(`Invalid --brand color "${brandStr}". Provide a valid CSS color such as "#2563EB".`);
    }
    parsedBrandHex = toHex(parsed);
  }

  const classification = classifyTrade(trade, { kind });
  const effectivePlatform =
    rawPlatform ||
    (classification.kind === 'mobile' || classification.suggestedPlatform === 'mobile' ? 'mobile' : 'all');

  const effectiveCount = Math.max(1, Math.min(6, Math.floor(Number(count) || 3)));
  const activeCatalog = catalog || getBundledCatalog();
  const siteOrigin = resolveSiteOrigin(activeCatalog, apiBase);
  const freeIds = new Set(activeCatalog.freeTemplateIds || [
    'brand-apple', 'brand-linear', 'brand-stripe', 'brand-airbnb',
    'brand-claude', 'brand-vercel', 'winter-holiday',
  ]);

  const allSystems = activeCatalog.systems || [];
  const allArtPacks = activeCatalog.artPacks || [];
  const allLayouts = activeCatalog.layouts || [];
  const allTypePairings = activeCatalog.typePairings?.length ? activeCatalog.typePairings : DEFAULT_TYPE_PAIRINGS;
  const allColorRhythms = activeCatalog.colorRhythms?.length ? activeCatalog.colorRhythms : DEFAULT_COLOR_RHYTHMS;
  const allMotifs = activeCatalog.motifs?.length ? activeCatalog.motifs : DEFAULT_MOTIFS;
  const allMotions = activeCatalog.motionPresets || [];

  const guardrails = buildGuardrails(classification, effectivePlatform, cleanTone);

  const systemPool = filterSystems(allSystems, classification, effectivePlatform, {
    freeOnly: Boolean(freeOnly),
    freeIds,
    tone: cleanTone,
  });
  const artPackPool = filterArtPacks(allArtPacks, classification, cleanTone);
  const layoutPool = filterLayouts(allLayouts, classification, cleanTone);
  const typePairingPool = filterTypePairings(allTypePairings, classification, cleanTone);
  const colorRhythmPool = filterColorRhythms(allColorRhythms, classification, cleanTone);
  const motifPool = filterMotifs(allMotifs, classification, cleanTone);
  const motionPool = filterMotions(allMotions, classification, effectivePlatform, cleanTone);

  if (!systemPool.length) {
    throw new Error(`No eligible design systems found for trade="${classification.trade}", platform="${effectivePlatform}", freeOnly=${Boolean(freeOnly)}.`);
  }

  const history = await readDealHistory({ cwd, noRecent: Boolean(noRecent) });
  const usedSeed = normalizeSeed(seed);
  const rng = createRng(usedSeed);

  const usedSystems = new Set();
  const usedArtPacks = new Set();
  const usedLayouts = new Set();
  const usedTypePairings = new Set();
  const usedColorRhythms = new Set();
  const usedMotifs = new Set();
  const usedMotions = new Set();

  const hands = [];

  for (let i = 0; i < effectiveCount; i++) {
    const drawExp = i === 0 ? 2.5 : 1.85;
    const sys = weightedDraw(
      systemPool,
      s => scoreSystem(s, classification, cleanTone, effectivePlatform),
      rng,
      {
        usedInBatch: usedSystems,
        recentPrimary: history.primary.systems,
        recentAll: history.all.systems,
        exponent: drawExp,
      }
    );
    usedSystems.add(sys.id);

    const artPack = weightedDraw(
      artPackPool,
      p => scoreArtPack(p, sys, classification, cleanTone),
      rng,
      {
        usedInBatch: usedArtPacks,
        recentPrimary: history.primary.artPacks,
        recentAll: history.all.artPacks,
      }
    );
    usedArtPacks.add(artPack.id);

    const layout = weightedDraw(
      layoutPool,
      l => scoreLayout(l, sys, classification, cleanTone),
      rng,
      {
        usedInBatch: usedLayouts,
        recentPrimary: history.primary.layouts,
        recentAll: history.all.layouts,
      }
    );
    usedLayouts.add(layout.id);

    const typePairing = weightedDraw(
      typePairingPool,
      tp => scoreTypePairing(tp, sys, classification, cleanTone),
      rng,
      {
        usedInBatch: usedTypePairings,
        recentPrimary: history.primary.typePairings,
        recentAll: history.all.typePairings,
      }
    );
    usedTypePairings.add(typePairing.id);

    const baseColorRhythm = weightedDraw(
      colorRhythmPool,
      r => scoreColorRhythm(r, sys, classification, cleanTone),
      rng,
      {
        usedInBatch: usedColorRhythms,
        recentPrimary: history.primary.colorRhythms,
        recentAll: history.all.colorRhythms,
      }
    );
    usedColorRhythms.add(baseColorRhythm.id);

    const colorRhythm = parsedBrandHex
      ? calibrateBrandColorRhythm(brandStr, baseColorRhythm, { isDark: Boolean(sys.dark && guardrails.allowDarkHero) })
      : {
          ...baseColorRhythm,
          baseId: baseColorRhythm.id,
          custom: false,
        };

    // Draw 2 distinct industry-safe motifs (preferring 2 different motif groups)
    const motif1 = weightedDraw(
      motifPool,
      m => scoreMotif(m, classification, cleanTone),
      rng,
      { usedInBatch: usedMotifs }
    );
    const handMotifs = [];
    if (motif1) {
      handMotifs.push(motif1);
      usedMotifs.add(motif1.id);
      const diffGroupPool = motifPool.filter(m => m.id !== motif1.id && m.group !== motif1.group);
      const motif2 = weightedDraw(
        diffGroupPool.length ? diffGroupPool : motifPool.filter(m => m.id !== motif1.id),
        m => scoreMotif(m, classification, cleanTone),
        rng,
        { usedInBatch: new Set([...usedMotifs, motif1.id]) }
      );
      if (motif2) {
        handMotifs.push(motif2);
        usedMotifs.add(motif2.id);
      }
    }

    // Draw 2 distinct industry-safe motion presets (preferring 2 different motion groups)
    const motion1 = weightedDraw(
      motionPool,
      m => scoreMotion(m, sys, classification, effectivePlatform, cleanTone),
      rng,
      { usedInBatch: usedMotions }
    );
    const handMotions = [];
    if (motion1) {
      handMotions.push(motion1);
      usedMotions.add(motion1.id);
      const diffGroupPool = motionPool.filter(m => {
        if (m.id === motion1.id) return false;
        if (motion1.group === 'ambient' && m.group === 'ambient') return false;
        return m.group !== motion1.group;
      });
      const motion2 = weightedDraw(
        diffGroupPool.length ? diffGroupPool : motionPool.filter(m => m.id !== motion1.id),
        m => scoreMotion(m, sys, classification, effectivePlatform, cleanTone),
        rng,
        { usedInBatch: new Set([...usedMotions, motion1.id]) }
      );
      if (motion2) {
        handMotions.push(motion2);
        usedMotions.add(motion2.id);
      }
    }

    const urls = resolveSystemUrls(sys, siteOrigin);
    const sysPlatform = sys.kind === 'app' ? 'mobile' : 'web';
    const sysTier = sys.tier || (freeIds.has(sys.id) ? 'free' : 'pro');
    const isLocked = Boolean(sys.locked || !sys.bg);

    // SECURITY: Never fabricate or leak proprietary Pro system palettes when system is locked in public catalog.
    // If `--brand` is provided, calibrate the user's own brand color against neutral light/dark ground.
    let palette;
    if (isLocked) {
      if (parsedBrandHex) {
        const neutralBg = sys.dark ? '#0F1115' : '#FFFFFF';
        const sysAcc = calibrateAccessibleAccentForBg(parsedBrandHex, neutralBg, 4.55);
        palette = {
          locked: true,
          bg: neutralBg,
          accent: sysAcc.accent,
          onAccent: sysAcc.onAccent,
          dark: Boolean(sys.dark),
          brandSource: parsedBrandHex,
          wcagContrastOnBg: sysAcc.contrastOnBg,
          wcagContrastOnAccent: sysAcc.contrastOnAccent,
        };
      } else {
        palette = {
          locked: true,
          dark: Boolean(sys.dark),
          swatches: sys.swatches || [],
        };
      }
    } else {
      palette = {
        bg: sys.bg,
        surface: sys.surface,
        ink: sys.ink,
        ink2: sys.ink2,
        border: sys.border,
        accent: sys.accent,
        onAccent: sys.onAccent,
        dark: Boolean(sys.dark),
      };
      if (parsedBrandHex) {
        const sysAcc = calibrateAccessibleAccentForBg(parsedBrandHex, sys.bg, 4.55);
        palette = {
          ...palette,
          accent: sysAcc.accent,
          onAccent: sysAcc.onAccent,
          brandSource: parsedBrandHex,
          wcagContrastOnBg: sysAcc.contrastOnBg,
          wcagContrastOnAccent: sysAcc.contrastOnAccent,
        };
      }
    }

    const handGuardrails = {
      siteKind: guardrails.siteKind,
      allowWebGL: guardrails.allowWebGL && sysPlatform !== 'mobile',
      maxWebGLContexts: guardrails.allowWebGL && sysPlatform !== 'mobile' ? guardrails.maxWebGLContexts : 0,
      maxMotions: guardrails.maxMotions,
      allowDarkHero: guardrails.allowDarkHero,
      forbiddenPatterns: [...guardrails.forbiddenPatterns],
      mediaStrategy: guardrails.mediaStrategy,
    };

    const hand = {
      index: i,
      rank: i + 1,
      system: {
        id: sys.id,
        name: sys.name,
        specimen: sys.specimen || sys.short || sys.id,
        platform: sysPlatform,
        kind: sys.kind,
        tier: sysTier,
        locked: isLocked,
        category: sys.category,
        dark: Boolean(sys.dark),
        demoUrl: urls.liveDemoUrl,
        previewUrl: urls.previewUrl,
        palette,
      },
      artPack: {
        id: artPack.id,
        category: artPack.category,
        name: artPack.name,
        mood: artPack.mood || [],
        canvasHex: artPack.canvasHex || '',
        imagePath: artPack.imagePath || '',
        visualSignature: artPack.visualSignature || null,
      },
      layout: {
        id: layout.id,
        name: layout.name,
        scaleRatio: layout.scaleRatio || '',
        heroStructure: layout.heroStructure || null,
      },
      typePairing: {
        id: typePairing.id,
        category: typePairing.category,
        name: typePairing.name,
        display: typePairing.display,
        body: typePairing.body,
        mono: typePairing.mono,
        zhDisplay: typePairing.zhDisplay,
        zhBody: typePairing.zhBody,
        ...(typePairing.accentItalic ? { accentItalic: typePairing.accentItalic } : {}),
        googleFontsUrl: typePairing.googleFontsUrl,
        heroClamp: typePairing.heroClamp,
        tracking: typePairing.tracking,
        leading: typePairing.leading,
        bodyLeading: typePairing.bodyLeading,
        mood: typePairing.mood || [],
      },
      colorRhythm,
      motifs: handMotifs.map(m => ({
        id: m.id,
        group: m.group,
        cssClass: m.cssClass,
        tone: m.tone,
        colorFamily: m.colorFamily,
        palette: m.palette,
        name: m.name,
        usage: m.usage,
      })),
      motions: handMotions.map(m => ({
        id: m.id,
        group: m.group,
        name: m.name,
        trigger: m.trigger,
        timing: m.timing,
        easing: m.easing,
        desc: m.desc,
        cssRecipe: m.cssRecipe,
      })),
      guardrails: handGuardrails,
      signature: [sys.id, artPack.id, layout.id, typePairing.id, colorRhythm.baseId || colorRhythm.id].join('|'),
      rationale: {
        zh: `面向「${classification.trade}」（${cleanTone} 表达档）：以 ${sys.name.zh}（${sys.id}）为底座，叠加 ${layout.name.zh} 版式、${typePairing.name.zh} 字体与 ${colorRhythm.name.zh} 色彩节奏。`,
        en: `For ${classification.trade} (${cleanTone} tone): anchored on ${sys.name.en} (${sys.id}) with ${layout.name.en} layout, ${typePairing.name.en} type, and ${colorRhythm.name.en} color rhythm.`,
      },
    };

    hands.push(hand);
  }

  const dealtAt = new Date().toISOString();
  const dealId = `deal-${usedSeed.toString(36)}-${Date.now().toString(36)}`;

  const result = {
    ok: true,
    schema: 'nibbo.deal-batch/v1',
    dealId,
    dealtAt,
    seed: usedSeed,
    lang: lang === 'en' ? 'en' : 'zh',
    classification,
    kind: classification.kind,
    trade: classification.trade,
    siteKind: classification.siteKind,
    tone: cleanTone,
    platform: effectivePlatform,
    freeOnly: Boolean(freeOnly),
    noRecent: Boolean(noRecent),
    brand: parsedBrandHex ? { input: brandStr, hex: parsedBrandHex } : null,
    guardrails,
    poolStats: {
      systems: systemPool.length,
      artPacks: artPackPool.length,
      layouts: layoutPool.length,
      typePairings: typePairingPool.length,
      colorRhythms: colorRhythmPool.length,
      motifs: motifPool.length,
      motions: motionPool.length,
    },
    historyUsed: {
      enabled: history.enabled,
      recentEntries: history.entries.length,
      avoidedSystems: [...history.all.systems],
      paths: history.paths,
    },
    hands,
  };

  // Persist anti-repeat history automatically when cwd or NIBBO_RECENT_HISTORY is available
  if (!noRecent && recordHistory && history.paths.length > 0) {
    await upsertHistoryEntry(history.paths, buildHistoryEntry(result, 0));
  }

  return result;
}

/**
 * Write the picked hand to `<cwd>/.nibbo/deal.json` (arming `nibbo gate`!)
 * and update `.nibbo/history.json` (plus `NIBBO_RECENT_HISTORY` if configured).
 */
export async function writeDealToProject(cwd, dealResult, { pickIndex = 0, noRecent = false } = {}) {
  if (!cwd) throw new Error('writeDealToProject requires a target directory `cwd`.');
  if (!dealResult || !Array.isArray(dealResult.hands) || dealResult.hands.length === 0) {
    throw new Error('writeDealToProject requires a valid dealResult with non-empty `hands`.');
  }

  const idx = Number(pickIndex);
  if (!Number.isInteger(idx) || idx < 0 || idx >= dealResult.hands.length) {
    throw new Error(`Invalid pickIndex ${pickIndex}. Must be an integer between 0 and ${dealResult.hands.length - 1}.`);
  }

  const picked = dealResult.hands[idx];
  const resolvedCwd = path.resolve(cwd);
  const nibboDir = path.join(resolvedCwd, '.nibbo');
  await mkdir(nibboDir, { recursive: true });

  const dealRecord = {
    schema: 'nibbo.deal/v1',
    armed: true,
    dealId: dealResult.dealId,
    dealtAt: dealResult.dealtAt,
    writtenAt: new Date().toISOString(),
    seed: dealResult.seed,
    pickIndex: idx,
    kind: dealResult.kind,
    trade: dealResult.trade,
    siteKind: dealResult.siteKind,
    tone: dealResult.tone,
    platform: dealResult.platform,
    allowWebGL: picked.guardrails.allowWebGL,
    maxWebGLContexts: picked.guardrails.maxWebGLContexts,
    guardrails: picked.guardrails,
    brand: dealResult.brand || null,
    system: picked.system,
    artPack: picked.artPack,
    layout: picked.layout,
    typePairing: picked.typePairing,
    colorRhythm: picked.colorRhythm,
    motifs: picked.motifs,
    motions: picked.motions,
    hand: picked,
    alternatives: dealResult.hands
      .filter((_, i) => i !== idx)
      .map(h => ({
        index: h.index,
        systemId: h.system.id,
        artPackId: h.artPack.id,
        layoutId: h.layout.id,
        typePairingId: h.typePairing.id,
        colorRhythmId: h.colorRhythm.id,
      })),
  };

  const dealPath = path.join(resolvedCwd, DEAL_REL);
  await writeFile(dealPath, JSON.stringify(dealRecord, null, 2) + '\n', 'utf8');

  const historyPath = path.join(resolvedCwd, HISTORY_REL);
  if (!noRecent) {
    const historyPaths = getHistoryPaths(resolvedCwd);
    await upsertHistoryEntry(historyPaths, buildHistoryEntry(dealResult, idx));
  }

  return {
    ok: true,
    dealPath,
    dealRelPath: DEAL_REL,
    historyPath,
    historyRelPath: HISTORY_REL,
    pickIndex: idx,
    picked,
    deal: dealRecord,
    summary: {
      zh: `已将方案 #${idx + 1}（${picked.system.id} · ${picked.layout.id} · ${picked.typePairing.id}）写入 ${DEAL_REL}，nibbo gate 守门已就绪。`,
      en: `Wrote hand #${idx + 1} (${picked.system.id} · ${picked.layout.id} · ${picked.typePairing.id}) to ${DEAL_REL}; nibbo gate is now armed.`,
    },
  };
}

/**
 * Format a concise, scannable bilingual terminal report for `nibbo deal`.
 */
export function formatDealReport(dealResult, { lang = dealResult?.lang || 'zh', writeResult = null } = {}) {
  const zh = lang !== 'en';
  const lines = [];

  if (zh) {
    lines.push(
      `\nNibbo 发牌方案 · 行业「${dealResult.trade}」(${dealResult.kind}/${dealResult.siteKind}) · 表达档「${dealResult.tone}」· 平台「${dealResult.platform}」· seed=${dealResult.seed}`
    );
    lines.push(
      `护栏：WebGL=${dealResult.guardrails.allowWebGL ? `允许(<= ${dealResult.guardrails.maxWebGLContexts})` : '禁用'} · 动效上限=${dealResult.guardrails.maxMotions} · 历史避重=${dealResult.historyUsed.enabled ? `最近 ${dealResult.historyUsed.recentEntries} 轮` : '已关闭'}${dealResult.brand ? ` · 品牌校色=${dealResult.brand.hex} (WCAG AA)` : ''}`
    );
  } else {
    lines.push(
      `\nNibbo Deal · trade="${dealResult.trade}" (${dealResult.kind}/${dealResult.siteKind}) · tone=${dealResult.tone} · platform=${dealResult.platform} · seed=${dealResult.seed}`
    );
    lines.push(
      `Guardrails: WebGL=${dealResult.guardrails.allowWebGL ? `allowed (max ${dealResult.guardrails.maxWebGLContexts})` : 'disabled'} · maxMotions=${dealResult.guardrails.maxMotions} · anti-repeat=${dealResult.historyUsed.enabled ? `${dealResult.historyUsed.recentEntries} recent` : 'off'}${dealResult.brand ? ` · brand=${dealResult.brand.hex} (WCAG AA)` : ''}`
    );
  }
  lines.push('');

  for (const h of dealResult.hands) {
    const pickedTag = writeResult && writeResult.pickIndex === h.index ? (zh ? ' [已落盘]' : ' [WRITTEN]') : '';
    const tierTag = h.system.tier === 'free' ? 'FREE' : 'PRO';
    const platTag = h.system.platform === 'mobile' ? 'MOBILE' : 'WEB';
    const sysName = zh ? h.system.name.zh : h.system.name.en;
    lines.push(`  #${h.rank}${pickedTag}  [${platTag}/${tierTag}]  ${h.system.id} — ${sysName}`);
    lines.push(`      ${zh ? '画风包' : 'Art Pack'}:     ${h.artPack.id} (${zh ? h.artPack.name.zh : h.artPack.name.en})`);
    lines.push(`      ${zh ? '版式骨架' : 'Layout'}:       ${h.layout.id} (${zh ? h.layout.name.zh : h.layout.name.en})`);
    lines.push(`      ${zh ? '字体组合' : 'Typography'}:   ${h.typePairing.id} (${zh ? h.typePairing.name.zh : h.typePairing.name.en})`);
    lines.push(`      ${zh ? '色彩节奏' : 'Color Rhythm'}: ${h.colorRhythm.id} (${zh ? h.colorRhythm.name.zh : h.colorRhythm.name.en})`);
    lines.push(`      ${zh ? '装饰符号' : 'Motifs'}:       ${h.motifs.map(m => m.id).join(', ')}`);
    lines.push(`      ${zh ? '动效组合' : 'Motions'}:      ${h.motions.map(m => m.id).join(', ')}`);
    lines.push(`      ${zh ? '实景参考' : 'Live Demo'}:    ${h.system.demoUrl}`);
    lines.push('');
  }

  if (writeResult) {
    lines.push(`✓ ${zh ? writeResult.summary.zh : writeResult.summary.en}`);
    lines.push(`  - ${writeResult.dealRelPath}`);
    lines.push(`  - ${writeResult.historyRelPath}`);
  } else {
    const cmd = `npx -y nibbo-cli@latest deal --trade ${dealResult.trade} --tone ${dealResult.tone} --seed ${dealResult.seed} --pick 1 --write`;
    lines.push(zh ? `落盘并启用守门：\n  ${cmd}` : `Write & arm finish gate:\n  ${cmd}`);
  }

  return lines.join('\n') + '\n';
}

/* ==========================================================================
   7. Canonical Bundled 18 Type Pairings, 20 Color Rhythms & 30 Motifs
      (Synchronized 1:1 with `nibbo/art-library/`; automatically superseded
      if a future live `catalog.json` embeds these arrays directly.)
   ========================================================================== */

const DEFAULT_TYPE_PAIRINGS = [
  {"id":"bodoni-museum-poster","category":"editorial-serif","name":{"zh":"博东尼展馆海报衬线","en":"Bodoni Museum Poster"},"display":"'Bodoni Moda', 'Noto Serif SC', Georgia, serif","body":"'Plus Jakarta Sans', 'Noto Sans SC', system-ui, sans-serif","mono":"'JetBrains Mono', ui-monospace, monospace","zhDisplay":"'Noto Serif SC', 'Songti SC', serif","zhBody":"'Noto Sans SC', 'PingFang SC', sans-serif","googleFontsUrl":"https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400..900;1,6..96,400..900&family=Plus+Jakarta+Sans:wght@400..700&family=JetBrains+Mono:wght@400;500&family=Noto+Serif+SC:wght@500;700&display=swap","heroClamp":"clamp(4rem, 10.5vw, 10.5rem)","tracking":"-0.04em","leading":"0.88","bodyLeading":"1.65","mood":["museum","sculptural","high-contrast","exhibition"]},
  {"id":"cormorant-couture-house","category":"editorial-serif","name":{"zh":"高定画册纤细衬线","en":"Cormorant Couture House"},"display":"'Cormorant Garamond', 'Noto Serif SC', Georgia, serif","body":"'Manrope', 'Noto Sans SC', system-ui, sans-serif","mono":"'Space Mono', ui-monospace, monospace","zhDisplay":"'Noto Serif SC', 'Songti SC', serif","zhBody":"'Noto Sans SC', 'PingFang SC', sans-serif","googleFontsUrl":"https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&family=Manrope:wght@400..700&family=Space+Mono:wght@400;700&family=Noto+Serif+SC:wght@500;700&display=swap","heroClamp":"clamp(3.75rem, 9.5vw, 9.5rem)","tracking":"-0.03em","leading":"0.9","bodyLeading":"1.65","mood":["couture","refined","editorial","luxury"]},
  {"id":"instrument-editorial-press","category":"editorial-serif","name":{"zh":"修长凝练编辑衬线","en":"Instrument Editorial Press"},"display":"'Instrument Serif', 'Noto Serif SC', Georgia, serif","body":"'Inter', 'Noto Sans SC', system-ui, sans-serif","mono":"'JetBrains Mono', ui-monospace, monospace","zhDisplay":"'Noto Serif SC', 'Songti SC', serif","zhBody":"'Noto Sans SC', 'PingFang SC', sans-serif","googleFontsUrl":"https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Noto+Serif+SC:wght@500;700&display=swap","heroClamp":"clamp(4rem, 9.8vw, 9.75rem)","tracking":"-0.035em","leading":"0.92","bodyLeading":"1.62","mood":["crisp","condensed","contemporary","editorial"]},
  {"id":"playfair-monograph","category":"editorial-serif","name":{"zh":"建筑专著过渡衬线","en":"Playfair Architectural Monograph"},"display":"'Playfair Display', 'Noto Serif SC', Georgia, serif","body":"'DM Sans', 'Noto Sans SC', system-ui, sans-serif","mono":"'IBM Plex Mono', ui-monospace, monospace","zhDisplay":"'Noto Serif SC', 'Songti SC', serif","zhBody":"'Noto Sans SC', 'PingFang SC', sans-serif","googleFontsUrl":"https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400..800;1,400..700&family=DM+Sans:wght@400;500;700&family=IBM+Plex+Mono:wght@400;500&family=Noto+Serif+SC:wght@500;700&display=swap","heroClamp":"clamp(3.5rem, 8.2vw, 8.5rem)","tracking":"-0.03em","leading":"0.96","bodyLeading":"1.66","mood":["monograph","warm","gallery","classic"]},
  {"id":"dm-serif-broadsheet","category":"editorial-serif","name":{"zh":"大版报头墨感衬线","en":"DM Serif Print Broadsheet"},"display":"'DM Serif Display', 'ZCOOL XiaoWei', 'Noto Serif SC', serif","body":"'Work Sans', 'Noto Sans SC', system-ui, sans-serif","mono":"'Space Mono', ui-monospace, monospace","zhDisplay":"'ZCOOL XiaoWei', 'Noto Serif SC', serif","zhBody":"'Noto Sans SC', 'PingFang SC', sans-serif","googleFontsUrl":"https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=Work+Sans:wght@400;500;600&family=Space+Mono:wght@400;700&family=ZCOOL+XiaoWei&display=swap","heroClamp":"clamp(3.5rem, 8.5vw, 8.75rem)","tracking":"-0.025em","leading":"0.94","bodyLeading":"1.64","mood":["newspaper","inked","authoritative","print"]},
  {"id":"fraunces-artisan-press","category":"editorial-serif","name":{"zh":"柔润手工活字衬线","en":"Fraunces Artisan Press"},"display":"'Fraunces', 'Noto Serif SC', Georgia, serif","body":"'Outfit', 'Noto Sans SC', system-ui, sans-serif","mono":"'JetBrains Mono', ui-monospace, monospace","zhDisplay":"'Noto Serif SC', 'Songti SC', serif","zhBody":"'Noto Sans SC', 'PingFang SC', sans-serif","googleFontsUrl":"https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400..800;1,9..144,400..700&family=Outfit:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap","heroClamp":"clamp(3.4rem, 8vw, 8.25rem)","tracking":"-0.035em","leading":"0.95","bodyLeading":"1.65","mood":["tactile","craft","organic","warm"]},
  {"id":"syne-avant-studio","category":"architectural-sans","name":{"zh":"宽幅先锋数字工作室体","en":"Syne Avant-Garde Studio"},"display":"'Syne', 'Noto Sans SC', system-ui, sans-serif","body":"'Manrope', 'Noto Sans SC', system-ui, sans-serif","mono":"'Space Mono', ui-monospace, monospace","zhDisplay":"'Noto Sans SC', 'PingFang SC', sans-serif","zhBody":"'Noto Sans SC', 'PingFang SC', sans-serif","googleFontsUrl":"https://fonts.googleapis.com/css2?family=Syne:wght@500..800&family=Manrope:wght@400..700&family=Space+Mono:wght@400;700&display=swap","heroClamp":"clamp(3.5rem, 8.8vw, 9rem)","tracking":"-0.045em","leading":"0.9","bodyLeading":"1.62","mood":["avant-garde","wide","manifesto","digital-craft"]},
  {"id":"bricolage-illustrated-world","category":"architectural-sans","name":{"zh":"建筑叙事灵动无衬线","en":"Bricolage Illustrated World"},"display":"'Bricolage Grotesque', 'Noto Sans SC', system-ui, sans-serif","body":"'Plus Jakarta Sans', 'Noto Sans SC', system-ui, sans-serif","mono":"'JetBrains Mono', ui-monospace, monospace","zhDisplay":"'Noto Sans SC', 'PingFang SC', sans-serif","zhBody":"'Noto Sans SC', 'PingFang SC', sans-serif","googleFontsUrl":"https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Plus+Jakarta+Sans:wght@400..700&family=JetBrains+Mono:wght@400;500&display=swap","heroClamp":"clamp(3.25rem, 7.6vw, 7.75rem)","tracking":"-0.035em","leading":"0.98","bodyLeading":"1.64","mood":["playful","architectural","friendly","illustrated"]},
  {"id":"unbounded-brutalist-signal","category":"architectural-sans","name":{"zh":"超宽工业信号展示体","en":"Unbounded Industrial Signal"},"display":"'Unbounded', 'Noto Sans SC', system-ui, sans-serif","body":"'IBM Plex Sans', 'Noto Sans SC', system-ui, sans-serif","mono":"'JetBrains Mono', ui-monospace, monospace","zhDisplay":"'Noto Sans SC', 'PingFang SC', sans-serif","zhBody":"'Noto Sans SC', 'PingFang SC', sans-serif","googleFontsUrl":"https://fonts.googleapis.com/css2?family=Unbounded:wght@500..900&family=IBM+Plex+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap","heroClamp":"clamp(3rem, 7.4vw, 7.5rem)","tracking":"-0.03em","leading":"0.96","bodyLeading":"1.6","mood":["kinetic","festival","bold","industrial"]},
  {"id":"archivo-swiss-poster","category":"architectural-sans","name":{"zh":"瑞士重黑海报告示体","en":"Archivo Swiss Broadside"},"display":"'Archivo Black', 'Noto Sans SC', system-ui, sans-serif","body":"'Inter', 'Noto Sans SC', system-ui, sans-serif","mono":"'Space Mono', ui-monospace, monospace","zhDisplay":"'Noto Sans SC', 'PingFang SC', sans-serif","zhBody":"'Noto Sans SC', 'PingFang SC', sans-serif","googleFontsUrl":"https://fonts.googleapis.com/css2?family=Archivo+Black&family=Inter:wght@400;500;600&family=Space+Mono:wght@400;700&display=swap","heroClamp":"clamp(3.5rem, 9vw, 9.25rem)","tracking":"-0.04em","leading":"0.9","bodyLeading":"1.58","mood":["swiss","brutalist","poster","direct"]},
  {"id":"space-grotesk-blueprint","category":"architectural-sans","name":{"zh":"工程蓝图几何无衬线","en":"Space Grotesk Blueprint"},"display":"'Space Grotesk', 'Noto Sans SC', system-ui, sans-serif","body":"'DM Sans', 'Noto Sans SC', system-ui, sans-serif","mono":"'Space Mono', ui-monospace, monospace","zhDisplay":"'Noto Sans SC', 'PingFang SC', sans-serif","zhBody":"'Noto Sans SC', 'PingFang SC', sans-serif","googleFontsUrl":"https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500..700&family=DM+Sans:wght@400;500;600&family=Space+Mono:wght@400;700&display=swap","heroClamp":"clamp(3.25rem, 7.8vw, 8rem)","tracking":"-0.04em","leading":"0.96","bodyLeading":"1.62","mood":["blueprint","technical","architectural","precise"]},
  {"id":"outfit-cinema-calm","category":"architectural-sans","name":{"zh":"电影静帧清透几何体","en":"Outfit Cinema Calm"},"display":"'Outfit', 'Noto Sans SC', system-ui, sans-serif","body":"'Manrope', 'Noto Sans SC', system-ui, sans-serif","mono":"'IBM Plex Mono', ui-monospace, monospace","zhDisplay":"'Noto Sans SC', 'PingFang SC', sans-serif","zhBody":"'Noto Sans SC', 'PingFang SC', sans-serif","googleFontsUrl":"https://fonts.googleapis.com/css2?family=Outfit:wght@300..700&family=Manrope:wght@400..700&family=IBM+Plex+Mono:wght@400;500&display=swap","heroClamp":"clamp(3.25rem, 7.5vw, 7.5rem)","tracking":"-0.03em","leading":"1","bodyLeading":"1.65","mood":["cinematic","calm","atmospheric","minimal"]},
  {"id":"manrope-hardware-deck","category":"architectural-sans","name":{"zh":"精密仪器面板无衬线","en":"Manrope Hardware Deck"},"display":"'Manrope', 'Noto Sans SC', system-ui, sans-serif","body":"'Inter', 'Noto Sans SC', system-ui, sans-serif","mono":"'JetBrains Mono', ui-monospace, monospace","zhDisplay":"'Noto Sans SC', 'PingFang SC', sans-serif","zhBody":"'Noto Sans SC', 'PingFang SC', sans-serif","googleFontsUrl":"https://fonts.googleapis.com/css2?family=Manrope:wght@500..800&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600&display=swap","heroClamp":"clamp(3rem, 6.8vw, 6.75rem)","tracking":"-0.035em","leading":"1.02","bodyLeading":"1.6","mood":["hardware","industrial","utilitarian","braun"]},
  {"id":"newsreader-italic-essay","category":"expressive-hybrid","name":{"zh":"斜体衬线长文随笔体","en":"Newsreader Italic Essay"},"display":"'Newsreader', 'Noto Serif SC', Georgia, serif","body":"'Inter', 'Noto Sans SC', system-ui, sans-serif","mono":"'JetBrains Mono', ui-monospace, monospace","zhDisplay":"'Noto Serif SC', 'Songti SC', serif","zhBody":"'Noto Sans SC', 'PingFang SC', sans-serif","googleFontsUrl":"https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400..600;1,6..72,400..600&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Noto+Serif+SC:wght@500;700&display=swap","heroClamp":"clamp(3.4rem, 7.8vw, 8rem)","tracking":"-0.025em","leading":"0.98","bodyLeading":"1.7","mood":["literary","italic-accent","essay","thoughtful"]},
  {"id":"jakarta-newsreader-mix","category":"expressive-hybrid","name":{"zh":"现代黑体嵌斜衬混排","en":"Jakarta + Newsreader Italic Mix"},"display":"'Plus Jakarta Sans', 'Noto Sans SC', system-ui, sans-serif","body":"'Plus Jakarta Sans', 'Noto Sans SC', system-ui, sans-serif","mono":"'Space Mono', ui-monospace, monospace","zhDisplay":"'Noto Sans SC', 'PingFang SC', sans-serif","zhBody":"'Noto Sans SC', 'PingFang SC', sans-serif","accentItalic":"'Newsreader', 'Noto Serif SC', Georgia, serif","googleFontsUrl":"https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400..800&family=Newsreader:ital,opsz,wght@1,6..72,400..600&family=Space+Mono:wght@400;700&display=swap","heroClamp":"clamp(3.25rem, 7.4vw, 7.5rem)","tracking":"-0.035em","leading":"1","bodyLeading":"1.64","mood":["editorial-saas","hybrid","crisp","modern"]},
  {"id":"jetbrains-archive-ledger","category":"expressive-hybrid","name":{"zh":"等宽档案编目主标题","en":"JetBrains Archival Ledger"},"display":"'JetBrains Mono', 'Noto Sans SC', ui-monospace, monospace","body":"'IBM Plex Sans', 'Noto Sans SC', system-ui, sans-serif","mono":"'JetBrains Mono', ui-monospace, monospace","zhDisplay":"'Noto Sans SC', 'PingFang SC', sans-serif","zhBody":"'Noto Sans SC', 'PingFang SC', sans-serif","googleFontsUrl":"https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=IBM+Plex+Sans:wght@400;500;600&display=swap","heroClamp":"clamp(2.6rem, 6vw, 6rem)","tracking":"-0.04em","leading":"1.04","bodyLeading":"1.6","mood":["archival","developer","catalog","precise"]},
  {"id":"zcool-song-poetry","category":"expressive-hybrid","name":{"zh":"站酷小薇细宋诗意体","en":"ZCOOL XiaoWei Poetic Song"},"display":"'ZCOOL XiaoWei', 'Instrument Serif', 'Noto Serif SC', serif","body":"'Noto Sans SC', 'Manrope', system-ui, sans-serif","mono":"'Space Mono', ui-monospace, monospace","zhDisplay":"'ZCOOL XiaoWei', 'Noto Serif SC', serif","zhBody":"'Noto Sans SC', 'PingFang SC', sans-serif","googleFontsUrl":"https://fonts.googleapis.com/css2?family=ZCOOL+XiaoWei&family=Instrument+Serif:ital@0;1&family=Manrope:wght@400;500;600&family=Space+Mono:wght@400&family=Noto+Sans+SC:wght@400;500&display=swap","heroClamp":"clamp(3.25rem, 7.5vw, 7.75rem)","tracking":"0.02em","leading":"1.08","bodyLeading":"1.75","mood":["oriental","poetic","ceramic","quiet"]},
  {"id":"noto-serif-sc-monolith","category":"expressive-hybrid","name":{"zh":"思源宋体双语文化旗舰","en":"Noto Serif SC Bilingual Flagship"},"display":"'Noto Serif SC', 'Cormorant Garamond', Georgia, serif","body":"'Noto Sans SC', 'Manrope', system-ui, sans-serif","mono":"'JetBrains Mono', ui-monospace, monospace","zhDisplay":"'Noto Serif SC', 'Songti SC', serif","zhBody":"'Noto Sans SC', 'PingFang SC', sans-serif","googleFontsUrl":"https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@500;700;900&family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Manrope:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap","heroClamp":"clamp(3.4rem, 8vw, 8.25rem)","tracking":"-0.015em","leading":"1.04","bodyLeading":"1.72","mood":["bilingual","cultural","museum","authoritative"]}
];

const DEFAULT_COLOR_RHYTHMS = [
  {"id":"plaster-scarlet-ticket","name":{"zh":"石膏底与朱砂展票","en":"Plaster & Scarlet Ticket"},"inspiredBy":"Nixtio Museum · Warm Exhibition Poster","rhythmPattern":"Warm Plaster → Obsidian Gallery → Archival Paper → Museum Crimson","mood":["museum","warm","editorial","bold-accent"],"bestFor":{"zh":["文化展馆","艺术品牌","设计工作室","独立出版"],"en":["Museums","Art Houses","Design Studios","Independent Press"]},"bands":{"hero":{"role":{"zh":"哑光石膏海报主屏","en":"Matte plaster poster hero"},"bg":"#EDEAE2","surface":"#F6F3EC","ink":"#141413","inkMuted":"#524F48","accent":"#D9381E","onAccent":"#FFFFFF","border":"#CFC9BC"},"contrastBand":{"role":{"zh":"炭黑暗场展品过渡带","en":"Obsidian contrast showcase"},"bg":"#141413","surface":"#1F1E1C","ink":"#F4F1EA","inkMuted":"#BEB8AC","accent":"#F26449","onAccent":"#141413","border":"#33312D"},"editorialBand":{"role":{"zh":"暖白档案细线目录带","en":"Archival linen editorial band"},"bg":"#F7F5F0","surface":"#FFFFFF","ink":"#181715","inkMuted":"#56534C","accent":"#C82E16","onAccent":"#FFFFFF","border":"#DBD6C9"},"closingBand":{"role":{"zh":"朱砂红海报收束页脚","en":"Museum scarlet closing band"},"bg":"#B82812","surface":"#9E210E","ink":"#FFFFFF","inkMuted":"#FCEAE6","accent":"#141413","onAccent":"#FFFFFF","border":"#D95B45"}}},
  {"id":"cinema-emerald-white","name":{"zh":"暗绿影院与纯白翻页","en":"Cinema Emerald & Crisp White"},"inspiredBy":"One Week Wonders · Atmospheric Campaign Flip","rhythmPattern":"Deep Emerald Cinema → Pure White Flip → Sage Paper → Forest Closing","mood":["cinematic","botanical","high-contrast","luxury"],"bestFor":{"zh":["植物护肤与香氛","消费旗舰","精品旅宿","影视创意"],"en":["Botanical Skincare","Consumer Flagships","Boutique Hospitality","Motion Studios"]},"bands":{"hero":{"role":{"zh":"深绿满幅慢门电影主屏","en":"Deep emerald full-bleed cinema hero"},"bg":"#0A1F17","surface":"#122D22","ink":"#F2F7F4","inkMuted":"#B0C7BC","accent":"#4ADE9B","onAccent":"#071B12","border":"#214636"},"contrastBand":{"role":{"zh":"纯白画廊竖卡翻转带","en":"Pure gallery white vertical-card flip"},"bg":"#FFFFFF","surface":"#F3F6F4","ink":"#0E1D17","inkMuted":"#4B5D55","accent":"#0C4F35","onAccent":"#FFFFFF","border":"#DCE4DF"},"editorialBand":{"role":{"zh":"淡雾鼠尾草规格阅读带","en":"Pale sage-mist editorial notes"},"bg":"#EFF4F1","surface":"#FFFFFF","ink":"#0E1D17","inkMuted":"#465950","accent":"#0C4F35","onAccent":"#FFFFFF","border":"#CED9D2"},"closingBand":{"role":{"zh":"幽深森林绿收束带","en":"Deep botanical forest closing band"},"bg":"#0C2E20","surface":"#133C2B","ink":"#F4F8F5","inkMuted":"#B4CEC1","accent":"#E6F4EC","onAccent":"#0C2E20","border":"#245440"}}},
  {"id":"sky-isometric-warm","name":{"zh":"晴空画布与钴蓝建筑","en":"Unified Sky & Cobalt Architecture"},"inspiredBy":"tubik Manatee · Daylight Illustrated World","rhythmPattern":"Unified Sky Canvas → Crisp White → Warm Courtyard Paper → Cobalt Closing","mood":["daylight","illustrated","clear","architectural"],"bestFor":{"zh":["清洁能源","效率与消费工具","叙事 SaaS","城市出行"],"en":["CleanTech","Consumer Apps","Narrative SaaS","Urban Mobility"]},"bands":{"hero":{"role":{"zh":"晴空等距插画无缝主屏","en":"Unified sky canvas for edge-bleed illustration"},"bg":"#E8F1FA","surface":"#F5F9FD","ink":"#102138","inkMuted":"#3E5470","accent":"#1E6EE8","onAccent":"#FFFFFF","border":"#C5D9EE"},"contrastBand":{"role":{"zh":"明亮纯白产品能力带","en":"Crisp white product band"},"bg":"#FFFFFF","surface":"#F4F7FB","ink":"#102138","inkMuted":"#4A5B72","accent":"#175CD3","onAccent":"#FFFFFF","border":"#DCE5F0"},"editorialBand":{"role":{"zh":"暖米色庭院手记带","en":"Warm sunlit paper narrative band"},"bg":"#F6F2EB","surface":"#FFFFFF","ink":"#1C2430","inkMuted":"#525B66","accent":"#175CD3","onAccent":"#FFFFFF","border":"#DFD9CC"},"closingBand":{"role":{"zh":"晴朗钴蓝行动收尾带","en":"Architectural cobalt closing band"},"bg":"#1E6EE8","surface":"#165CC7","ink":"#FFFFFF","inkMuted":"#FAFCFF","accent":"#0B1D3A","onAccent":"#FFFFFF","border":"#5895F2"}}},
  {"id":"ash-stipple-ink","name":{"zh":"薰灰点画与炭黑版面","en":"Ash Stipple & Charcoal Ink"},"inspiredBy":"Zajno uwwa · Risograph Grain Digital Craft","rhythmPattern":"Chalk Studio → Lavender Ash Stipple → Crisp White → Ink Black Dock","mood":["editorial","monochrome","grain","avant-garde"],"bestFor":{"zh":["数字体验工作室","独立设计工具","创意编程","AI 创作平台"],"en":["Digital Craft Studios","Design Tools","Creative Tech","AI Authoring"]},"bands":{"hero":{"role":{"zh":"微灰粉笔宣言主屏","en":"Chalk studio manifesto hero"},"bg":"#F6F5F3","surface":"#FFFFFF","ink":"#141414","inkMuted":"#555255","accent":"#141414","onAccent":"#F6F5F3","border":"#D9D6D4"},"contrastBand":{"role":{"zh":"薰灰颗粒点画叙事带","en":"Muted lavender-ash stipple plate band"},"bg":"#C9C3C9","surface":"#D7D2D7","ink":"#141414","inkMuted":"#3B373B","accent":"#141414","onAccent":"#FFFFFF","border":"#A8A0A8"},"editorialBand":{"role":{"zh":"高反差白底规格与目录","en":"Crisp white specification ledger"},"bg":"#FFFFFF","surface":"#F6F5F3","ink":"#141414","inkMuted":"#545254","accent":"#C4361C","onAccent":"#FFFFFF","border":"#E2DFDC"},"closingBand":{"role":{"zh":"炭黑油墨浮坞页脚","en":"Charcoal ink closing dock band"},"bg":"#141414","surface":"#201F20","ink":"#F6F5F3","inkMuted":"#B8B4B8","accent":"#E8E2E8","onAccent":"#141414","border":"#323032"}}},
  {"id":"blunile-ivory-obsidian","name":{"zh":"象牙时装与锐利曜黑","en":"Couture Ivory & Sharp Obsidian"},"inspiredBy":"Nixtio Blu Nile · Luxury Editorial Lookbook","rhythmPattern":"Bone White Cutout → 0px Obsidian Lookbook → Pure Hairline Grid → Espresso Closing","mood":["couture","sharp","monochrome","luxury"],"bestFor":{"zh":["高定服装品牌","珠宝与香氛","摄影工作室","高端策展"],"en":["Fashion Houses","Jewelry & Fragrance","Photography Studios","Luxury Curation"]},"bands":{"hero":{"role":{"zh":"骨白高定人像压字主屏","en":"Bone-white cutout masthead hero"},"bg":"#F4F3F0","surface":"#FFFFFF","ink":"#111111","inkMuted":"#54524E","accent":"#111111","onAccent":"#FFFFFF","border":"#D4D1CA"},"contrastBand":{"role":{"zh":"0px 锐角曜黑画册带","en":"Zero-radius obsidian lookbook band"},"bg":"#111111","surface":"#1C1C1C","ink":"#F7F6F2","inkMuted":"#BAB7B0","accent":"#F4F3F0","onAccent":"#111111","border":"#30302E"},"editorialBand":{"role":{"zh":"纯白 1px 细线编目带","en":"Pure white 1px hairline index"},"bg":"#FFFFFF","surface":"#F7F6F3","ink":"#111111","inkMuted":"#575550","accent":"#6E4B2E","onAccent":"#FFFFFF","border":"#DCDAD3"},"closingBand":{"role":{"zh":"深焙浓缩咖啡尾页带","en":"Espresso stone closing band"},"bg":"#22201E","surface":"#2D2A27","ink":"#F5F3EE","inkMuted":"#C2BCB2","accent":"#E8DFD1","onAccent":"#22201E","border":"#403C38"}}},
  {"id":"travertine-terracotta","name":{"zh":"洞石午后与赤陶阴影","en":"Sunlit Travertine & Terracotta"},"inspiredBy":"Mediterranean Limestone & Gouache Courtyard","rhythmPattern":"Travertine Stone → Sunbaked Terracotta → Limewash Linen → Roasted Umber","mood":["warm","mediterranean","architectural","tactile"],"bestFor":{"zh":["精品酒店与度假","室内建筑设计","家居器物","天然个护"],"en":["Boutique Retreats","Interior Architecture","Homeware Objects","Natural Bodycare"]},"bands":{"hero":{"role":{"zh":"洞石午后阳光主屏","en":"Honed travertine sunlit hero"},"bg":"#EFE8DC","surface":"#F7F2E9","ink":"#211A15","inkMuted":"#594C42","accent":"#9E3E22","onAccent":"#FFFFFF","border":"#D6CAB8"},"contrastBand":{"role":{"zh":"暖赤陶陶土质感带","en":"Sunbaked terracotta contrast band"},"bg":"#8F361D","surface":"#7A2D17","ink":"#FFFBF7","inkMuted":"#F6DFD6","accent":"#F7F2E9","onAccent":"#211A15","border":"#B8593E"},"editorialBand":{"role":{"zh":"石灰亚麻浅底图文带","en":"Limewash linen editorial story"},"bg":"#FAF7F2","surface":"#FFFFFF","ink":"#211A15","inkMuted":"#5E5045","accent":"#8F361D","onAccent":"#FFFFFF","border":"#E3DACB"},"closingBand":{"role":{"zh":"烘焙深褐泥土尾屏","en":"Roasted umber closing band"},"bg":"#261E19","surface":"#332821","ink":"#F6EFE6","inkMuted":"#C8BAAF","accent":"#E69573","onAccent":"#261E19","border":"#483B32"}}},
  {"id":"darkroom-basalt-copper","name":{"zh":"暗房玄武岩与拉丝古铜","en":"Basalt Darkroom & Brushed Copper"},"inspiredBy":"Leica Darkroom & Precision Metal Macro","rhythmPattern":"Basalt Darkroom → Anodized Slate → Technical Whitepaper → Darkroom Colophon","mood":["hardware","darkroom","industrial","precision"],"bestFor":{"zh":["影像与声学硬件","精密机械腕表","工业设计团队","极客工具"],"en":["Camera & Audio Gear","Precision Timepieces","Industrial Design","Pro Instruments"]},"bands":{"hero":{"role":{"zh":"玄武岩单品硬光主屏","en":"Basalt rim-lit darkroom stage"},"bg":"#0E0E0F","surface":"#18181A","ink":"#F2F0EB","inkMuted":"#B0ADA6","accent":"#E08A48","onAccent":"#14100C","border":"#2C2B2D"},"contrastBand":{"role":{"zh":"阳极石板拆解详图带","en":"Anodized slate detail band"},"bg":"#1B1A18","surface":"#252421","ink":"#F4F2EC","inkMuted":"#B7B3AA","accent":"#E69A5E","onAccent":"#16120D","border":"#383530"},"editorialBand":{"role":{"zh":"工程纸白底公差规格表","en":"Technical paper spec sheet flip"},"bg":"#F3F1EC","surface":"#FFFFFF","ink":"#141413","inkMuted":"#52504A","accent":"#A64B17","onAccent":"#FFFFFF","border":"#D8D3C8"},"closingBand":{"role":{"zh":"暗房序号收束页脚","en":"Darkroom colophon closing"},"bg":"#121110","surface":"#1C1B19","ink":"#F2F0EB","inkMuted":"#B2AEA6","accent":"#F2F0EB","onAccent":"#121110","border":"#2F2D2A"}}},
  {"id":"prussian-woodblock","name":{"zh":"普鲁士蓝与赭橙木刻","en":"Prussian Woodblock Print"},"inspiredBy":"Contemporary Carved Woodblock Editorial Poster","rhythmPattern":"Cotton Rag Paper → Deep Prussian Ink → Clean Catalogue → Burnt Ochre Closing","mood":["printmaking","dramatic","editorial","bold"],"bestFor":{"zh":["独立出版与书店","文化评论杂志","艺术节官网","插画品牌"],"en":["Bookshops & Press","Cultural Magazines","Art Festivals","Illustrated Brands"]},"bands":{"hero":{"role":{"zh":"棉质版画纸主屏","en":"Warm cotton rag paper hero"},"bg":"#F4EFE6","surface":"#FBF8F2","ink":"#13294B","inkMuted":"#455874","accent":"#B64215","onAccent":"#FFFFFF","border":"#D6CEC0"},"contrastBand":{"role":{"zh":"普鲁士蓝满版木刻带","en":"Deep Prussian woodblock ink band"},"bg":"#13345C","surface":"#1A4273","ink":"#F8F4EC","inkMuted":"#C2D3E8","accent":"#F49D52","onAccent":"#13294B","border":"#2D5687"},"editorialBand":{"role":{"zh":"纯净白底编目与图文","en":"Clean white archival notes"},"bg":"#FFFFFF","surface":"#F6F3EC","ink":"#14243D","inkMuted":"#4D5B70","accent":"#13345C","onAccent":"#FFFFFF","border":"#DCE0E6"},"closingBand":{"role":{"zh":"烧赭橙印章收束带","en":"Burnt ochre print closing band"},"bg":"#A13810","surface":"#8A2E0C","ink":"#FFFFFF","inkMuted":"#FCE6DC","accent":"#13294B","onAccent":"#FFFFFF","border":"#C95E36"}}},
  {"id":"nordic-mist-slate","name":{"zh":"北欧雾灰与冷杉深岩","en":"Nordic Mist & Conifer Slate"},"inspiredBy":"Scandinavian Concrete & Overcast Glass Architecture","rhythmPattern":"Overcast Mist → Nordic Slate → Daylight Frost → Fjord Iron","mood":["nordic","calm","architectural","minimal"],"bestFor":{"zh":["建筑事务所","家具与灯具品牌","金融与企业服务","冷淡美学电商"],"en":["Architecture Studios","Furniture & Lighting","Advisory & FinTech","Minimalist Retail"]},"bands":{"hero":{"role":{"zh":"阴天雾灰清水混凝土主屏","en":"Overcast concrete mist hero"},"bg":"#E9ECEE","surface":"#F4F6F7","ink":"#162026","inkMuted":"#4A5861","accent":"#1F4E5F","onAccent":"#FFFFFF","border":"#CAD2D7"},"contrastBand":{"role":{"zh":"深岩板冷光展示带","en":"Nordic slate contrast band"},"bg":"#232B30","surface":"#2D373E","ink":"#F2F5F7","inkMuted":"#B8C4CC","accent":"#8FD0DC","onAccent":"#142026","border":"#3D4952"},"editorialBand":{"role":{"zh":"漫射日光浅灰阅读带","en":"Diffused frost editorial band"},"bg":"#F8F9FA","surface":"#FFFFFF","ink":"#162026","inkMuted":"#4D5B63","accent":"#1F4E5F","onAccent":"#FFFFFF","border":"#DDE3E6"},"closingBand":{"role":{"zh":"峡湾铁灰沉静尾屏","en":"Fjord iron closing band"},"bg":"#182126","surface":"#222E35","ink":"#F2F5F7","inkMuted":"#B4C2CA","accent":"#E9ECEE","onAccent":"#182126","border":"#32414A"}}},
  {"id":"blueprint-indigo-chalk","name":{"zh":"工程蓝图与纯白线稿","en":"Axonometric Blueprint & Chalk"},"inspiredBy":"Cyanotype Engineering & Technical Elevation Drawings","rhythmPattern":"Blueprint Indigo → Technical Paper → Drafting White → Deep Cyanotype","mood":["technical","blueprint","engineering","crisp"],"bestFor":{"zh":["工程与机器人","开发者工具","气候基础设施","工业架构文档"],"en":["Robotics & Engineering","Developer Tools","Infrastructure Tech","Technical Docs"]},"bands":{"hero":{"role":{"zh":"靛蓝轴测图纸主屏","en":"Blueprint indigo hero sheet"},"bg":"#102A5C","surface":"#173775","ink":"#F4F8FF","inkMuted":"#BDD0F2","accent":"#7CC0FF","onAccent":"#0B1D42","border":"#2C4E8F"},"contrastBand":{"role":{"zh":"淡蓝制图纸规格带","en":"Technical blueprint paper band"},"bg":"#F2F6FC","surface":"#FFFFFF","ink":"#0E2042","inkMuted":"#43567A","accent":"#144296","onAccent":"#FFFFFF","border":"#CEDAF0"},"editorialBand":{"role":{"zh":"纯白精密制图桌带","en":"Crisp drafting table editorial band"},"bg":"#FFFFFF","surface":"#F5F8FC","ink":"#0E2042","inkMuted":"#495B7A","accent":"#144296","onAccent":"#FFFFFF","border":"#D9E2F2"},"closingBand":{"role":{"zh":"深蓝晒图纸收束页脚","en":"Deep cyanotype closing band"},"bg":"#0B1D42","surface":"#132959","ink":"#F2F6FF","inkMuted":"#B4C8EE","accent":"#F2F6FF","onAccent":"#0B1D42","border":"#25407A"}}},
  {"id":"riso-cobalt-vermilion","name":{"zh":"孔版叠印钴蓝与朱红","en":"Risograph Cobalt & Vermilion"},"inspiredBy":"Two-Tone Risograph Overprint Independent Zine","rhythmPattern":"Cotton Zine Stock → Overprint Cobalt → Newsprint Editorial → Riso Vermilion","mood":["riso","vibrant","print","expressive"],"bestFor":{"zh":["独立创意机构","艺术书展与活动","青年消费品牌","设计社区"],"en":["Creative Agencies","Art Book Fairs","Youth Consumer Brands","Design Communities"]},"bands":{"hero":{"role":{"zh":"棉纸双色叠印主屏","en":"Cotton stock risograph hero"},"bg":"#F5F2EA","surface":"#FCFBF7","ink":"#162654","inkMuted":"#4B5675","accent":"#1B49B8","onAccent":"#FFFFFF","border":"#D7D1C3"},"contrastBand":{"role":{"zh":"饱和钴蓝油墨对比带","en":"Overprint cobalt ink band"},"bg":"#1B49B8","surface":"#153C99","ink":"#FFFFFF","inkMuted":"#E3ECFF","accent":"#FFD466","onAccent":"#142147","border":"#4872D4"},"editorialBand":{"role":{"zh":"米白轻质纸图文专栏","en":"Newsprint editorial columns"},"bg":"#FCFBF7","surface":"#F3EFE6","ink":"#171D30","inkMuted":"#505666","accent":"#B82E18","onAccent":"#FFFFFF","border":"#DED9CD"},"closingBand":{"role":{"zh":"孔版朱红海报尾屏","en":"Risograph vermilion closing band"},"bg":"#B82E18","surface":"#9E2613","ink":"#FFFFFF","inkMuted":"#FCE9E4","accent":"#F5F2EA","onAccent":"#162654","border":"#DA5A44"}}},
  {"id":"botanical-vellum-moss","name":{"zh":"博物牛皮纸与青苔绿","en":"Botanical Vellum & Deep Moss"},"inspiredBy":"Botanical Herbarium Plates & Natural Apothecary","rhythmPattern":"Warm Vellum → Deep Moss Specimen → Ivory Rag Plate → Forest Herbarium","mood":["botanical","organic","calm","archival"],"bestFor":{"zh":["有机植物与茶饮","手工香氛个护","自然博物出版","慢生活电商"],"en":["Organic Tea & Botanicals","Apothecary & Skincare","Natural History","Slow Living Stores"]},"bands":{"hero":{"role":{"zh":"温润牛皮纸标本主屏","en":"Warm vellum herbarium hero"},"bg":"#F3EFE4","surface":"#FAF8F1","ink":"#1C291E","inkMuted":"#4F5E51","accent":"#1F4F35","onAccent":"#FFFFFF","border":"#D7D0BE"},"contrastBand":{"role":{"zh":"深青苔标本展示带","en":"Deep moss specimen band"},"bg":"#1F3B2C","surface":"#284A38","ink":"#F4F2EA","inkMuted":"#C1D1C4","accent":"#E8D7A8","onAccent":"#1B2E22","border":"#3A5F4B"},"editorialBand":{"role":{"zh":"象牙纯棉纸长文带","en":"Ivory rag paper essay band"},"bg":"#FAF8F3","surface":"#FFFFFF","ink":"#1C291E","inkMuted":"#526154","accent":"#1F4F35","onAccent":"#FFFFFF","border":"#E0DACB"},"closingBand":{"role":{"zh":"幽深林荫标本柜页脚","en":"Forest herbarium closing band"},"bg":"#14261C","surface":"#1E3629","ink":"#F4F2EA","inkMuted":"#B8C9BC","accent":"#D8E8D8","onAccent":"#14261C","border":"#2F4C3C"}}},
  {"id":"swiss-broadsheet-red","name":{"zh":"瑞士国际排印黑白红","en":"Swiss Broadsheet Signal Red"},"inspiredBy":"Zurich Exhibition Posters & Helvetica Grid","rhythmPattern":"Stark White Grid → Pitch Black Inversion → Newsprint Ledger → Signal Red Closing","mood":["swiss","brutalist","high-contrast","rational"],"bestFor":{"zh":["设计系统官网","平面与字体工作室","建筑策展","严肃媒体"],"en":["Design Systems","Type & Graphic Studios","Architecture Exhibitions","Editorial Media"]},"bands":{"hero":{"role":{"zh":"纯白 1px 瑞士网格主屏","en":"Stark white 1px Swiss grid hero"},"bg":"#FFFFFF","surface":"#F4F4F2","ink":"#111111","inkMuted":"#555553","accent":"#C81E1E","onAccent":"#FFFFFF","border":"#111111"},"contrastBand":{"role":{"zh":"纯黑反白排印带","en":"Inverted pitch-black type band"},"bg":"#111111","surface":"#1E1E1E","ink":"#FFFFFF","inkMuted":"#C2C2C0","accent":"#F87171","onAccent":"#111111","border":"#383836"},"editorialBand":{"role":{"zh":"微灰印刷目录索引带","en":"Newsprint catalogue table band"},"bg":"#F2F2F0","surface":"#FFFFFF","ink":"#111111","inkMuted":"#525250","accent":"#C81E1E","onAccent":"#FFFFFF","border":"#C9C9C5"},"closingBand":{"role":{"zh":"瑞士信号红通栏尾屏","en":"Swiss signal-red closing poster"},"bg":"#C21B1B","surface":"#A81616","ink":"#FFFFFF","inkMuted":"#FCE6E6","accent":"#111111","onAccent":"#FFFFFF","border":"#E35454"}}},
  {"id":"braun-warm-stone-orange","name":{"zh":"博朗暖灰与工业信号橙","en":"Braun Stone & Hardware Orange"},"inspiredBy":"Dieter Rams / Teenage Engineering Matte Aluminum","rhythmPattern":"Anodized Warm Stone → Console Dark Bay → Technical Manual Paper → Graphite Chassis","mood":["hardware","tactile","braun","utilitarian"],"bestFor":{"zh":["音频与合成器","实体消费硬件","AI 控制台界面","效率工具"],"en":["Audio Synthesizers","Physical Hardware","AI Instrument Decks","Precision Utilities"]},"bands":{"hero":{"role":{"zh":"哑光阳极暖灰面板主屏","en":"Matte anodized stone console hero"},"bg":"#E6E4DF","surface":"#F2F1ED","ink":"#1A1A18","inkMuted":"#52514C","accent":"#C44714","onAccent":"#FFFFFF","border":"#C2BFB8"},"contrastBand":{"role":{"zh":"炭灰仪器读表仓位带","en":"Charcoal instrument telemetry bay"},"bg":"#1C1C1B","surface":"#272725","ink":"#F4F3EE","inkMuted":"#B8B6AE","accent":"#F27D3B","onAccent":"#181410","border":"#3B3B38"},"editorialBand":{"role":{"zh":"白底工程说明书规格带","en":"Technical manual specification band"},"bg":"#F6F5F2","surface":"#FFFFFF","ink":"#1A1A18","inkMuted":"#57554F","accent":"#C44714","onAccent":"#FFFFFF","border":"#D8D5CD"},"closingBand":{"role":{"zh":"石墨机身底座尾屏","en":"Graphite chassis closing band"},"bg":"#2B2A28","surface":"#373633","ink":"#F5F4F0","inkMuted":"#C2C0B8","accent":"#F27D3B","onAccent":"#1A1410","border":"#4A4844"}}},
  {"id":"kyoto-washi-indigo","name":{"zh":"京都和纸与蓝染靛青","en":"Kyoto Washi & Aizome Indigo"},"inspiredBy":"Japanese Handcrafted Washi & Traditional Indigo Dyeing","rhythmPattern":"Washi Paper → Aizome Indigo → Silk Ivory → Sumi Ink","mood":["craft","oriental","serene","tactile"],"bestFor":{"zh":["茶器与陶艺","织物与独立服饰","东方旅宿空间","双语文化志"],"en":["Ceramics & Tea Houses","Artisan Textiles","Quiet Hospitality","Bilingual Culture Journals"]},"bands":{"hero":{"role":{"zh":"温润手抄和纸主屏","en":"Warm handmade washi paper hero"},"bg":"#F5F1E8","surface":"#FBF9F4","ink":"#1E1D1B","inkMuted":"#57534C","accent":"#1E3A5F","onAccent":"#FFFFFF","border":"#DAD3C4"},"contrastBand":{"role":{"zh":"蓝染靛青织物对比带","en":"Aizome indigo dye contrast band"},"bg":"#1A2B42","surface":"#233854","ink":"#F5F2EB","inkMuted":"#BFCBD9","accent":"#E8C99B","onAccent":"#1A2330","border":"#364F70"},"editorialBand":{"role":{"zh":"绢白长卷图文阅读带","en":"Silk-ivory essay and gallery band"},"bg":"#FAF7F1","surface":"#FFFFFF","ink":"#1E1D1B","inkMuted":"#59554E","accent":"#A63426","onAccent":"#FFFFFF","border":"#E2DBCD"},"closingBand":{"role":{"zh":"松烟墨色印记尾屏","en":"Sumi ink colophon closing"},"bg":"#231F1D","surface":"#302B28","ink":"#F5F1E8","inkMuted":"#C4BDB2","accent":"#E6DFD3","onAccent":"#231F1D","border":"#463F3B"}}},
  {"id":"verdigris-bronze-chalk","name":{"zh":"铜绿矿石与石灰白昼","en":"Patina Verdigris & Limestone"},"inspiredBy":"Oxidized Architectural Bronze & Daylight Gallery","rhythmPattern":"Chalk Limestone → Oxidized Verdigris → Pure Gallery White → Deep Patina","mood":["sculptural","mineral","refined","architectural"],"bestFor":{"zh":["雕塑与画廊","高端家居建材","精品咖啡器物","文化机构"],"en":["Sculpture & Galleries","Architectural Materials","Specialty Objects","Cultural Institutions"]},"bands":{"hero":{"role":{"zh":"石灰矿白昼主屏","en":"Chalk limestone daylight hero"},"bg":"#F2F0EA","surface":"#FAF9F5","ink":"#172422","inkMuted":"#4B5C59","accent":"#1B5E55","onAccent":"#FFFFFF","border":"#D4D1C7"},"contrastBand":{"role":{"zh":"氧化铜绿雕塑展陈带","en":"Oxidized verdigris gallery band"},"bg":"#1D4A44","surface":"#255B54","ink":"#F4F7F6","inkMuted":"#C2DAD6","accent":"#EBD3A7","onAccent":"#182E2A","border":"#366E66"},"editorialBand":{"role":{"zh":"纯白器物图注带","en":"Pure white object notes band"},"bg":"#FFFFFF","surface":"#F4F5F3","ink":"#172422","inkMuted":"#4E5F5C","accent":"#1B5E55","onAccent":"#FFFFFF","border":"#DCE2DF"},"closingBand":{"role":{"zh":"深铜绿青铜基座页脚","en":"Deep bronze-patina closing band"},"bg":"#132E2A","surface":"#1C3E39","ink":"#F2F5F4","inkMuted":"#B4CFCB","accent":"#DCEEEB","onAccent":"#132E2A","border":"#2B524C"}}},
  {"id":"nocturne-amber-ink","name":{"zh":"暗夜靛墨与暖灯琥珀","en":"Nocturnal Indigo & Warm Lamp"},"inspiredBy":"Twilight Rooftop Ink & Single Amber Window","rhythmPattern":"Midnight Indigo → Twilight Slate → Warm Parchment Flip → Night Ink Closing","mood":["nocturnal","cinematic","warm-light","audio"],"bestFor":{"zh":["独立音乐与播客","影院与流媒体","夜间叙事专题","创意音频应用"],"en":["Music & Podcasts","Cinema & Streaming","Nocturnal Features","Audio Apps"]},"bands":{"hero":{"role":{"zh":"午夜靛蓝暖灯剪影主屏","en":"Midnight indigo warm-lamp hero"},"bg":"#121626","surface":"#1C2238","ink":"#F4F2EC","inkMuted":"#B6BDD1","accent":"#F0A830","onAccent":"#121626","border":"#2D3654"},"contrastBand":{"role":{"zh":"暮色蓝灰声场过渡带","en":"Twilight slate studio band"},"bg":"#1B2136","surface":"#252D47","ink":"#F4F2EC","inkMuted":"#BBC2D6","accent":"#F4B84D","onAccent":"#151929","border":"#364163"},"editorialBand":{"role":{"zh":"暖羊皮纸反转长文带","en":"Warm parchment editorial flip"},"bg":"#F5F2EC","surface":"#FFFFFF","ink":"#161B2E","inkMuted":"#4F556B","accent":"#9A5408","onAccent":"#FFFFFF","border":"#DBD5C9"},"closingBand":{"role":{"zh":"暗夜浓墨收尾带","en":"Ink night closing band"},"bg":"#0C0F1A","surface":"#151A2B","ink":"#F4F2EC","inkMuted":"#B2B9CC","accent":"#F0A830","onAccent":"#0C0F1A","border":"#262E47"}}},
  {"id":"oxblood-archive-cream","name":{"zh":"酒红典藏与古籍米白","en":"Oxblood Archive & Book Cream"},"inspiredBy":"Museum Retrospective & Fine Bookbinding","rhythmPattern":"Book Cream → Oxblood Velvet → Sunlit Folio → Espresso Oxblood","mood":["heritage","editorial","rich","museum"],"bestFor":{"zh":["精品酒庄与餐饮","历史回顾展","精品皮具与书店","高端会员俱乐部"],"en":["Wineries & Dining","Museum Retrospectives","Fine Leather & Books","Private Clubs"]},"bands":{"hero":{"role":{"zh":"古籍米白扉页主屏","en":"Archival book-cream title hero"},"bg":"#F6F0E6","surface":"#FCF9F3","ink":"#211316","inkMuted":"#5E484D","accent":"#6E1A26","onAccent":"#FFFFFF","border":"#DDD2C4"},"contrastBand":{"role":{"zh":"勃艮第酒红丝绒展带","en":"Oxblood velvet contrast band"},"bg":"#5C1620","surface":"#701C28","ink":"#FDF8F2","inkMuted":"#E8CDD1","accent":"#F5E4C8","onAccent":"#290D12","border":"#8C2C3A"},"editorialBand":{"role":{"zh":"柔和日光书页图文带","en":"Sunlit folio editorial band"},"bg":"#FDFBF7","surface":"#F6F0E6","ink":"#211316","inkMuted":"#5D4A4E","accent":"#6E1A26","onAccent":"#FFFFFF","border":"#E5DCCE"},"closingBand":{"role":{"zh":"深褐酒红封底尾屏","en":"Espresso-oxblood closing band"},"bg":"#241417","surface":"#331D21","ink":"#F8F2EA","inkMuted":"#CBBAB9","accent":"#F2DFC2","onAccent":"#241417","border":"#4D2E34"}}},
  {"id":"atelier-sage-graphite","name":{"zh":"鼠尾草灰与铅笔石墨","en":"Atelier Sage & Graphite"},"inspiredBy":"Quiet Ceramic Studio & Architectural Sketchbook","rhythmPattern":"Mineral Sage → Pencil Graphite → Gallery Paper → Matte Pine","mood":["quiet","studio","organic","minimal"],"bestFor":{"zh":["独立设计师作品集","建筑与室内工作室","陶艺与生活方式","极简 SaaS"],"en":["Designer Portfolios","Architecture & Interior","Ceramics & Living","Calm SaaS"]},"bands":{"hero":{"role":{"zh":"矿物鼠尾草淡灰主屏","en":"Quiet mineral sage hero"},"bg":"#E6EAE4","surface":"#F2F4F0","ink":"#1C211E","inkMuted":"#4D5751","accent":"#2E4D3B","onAccent":"#FFFFFF","border":"#C8D0C5"},"contrastBand":{"role":{"zh":"铅笔石墨沉静对比带","en":"Pencil graphite showcase band"},"bg":"#232624","surface":"#2E322F","ink":"#F3F5F2","inkMuted":"#BAC2BC","accent":"#A7D4B6","onAccent":"#18241C","border":"#404642"},"editorialBand":{"role":{"zh":"画廊纸白底案例带","en":"Gallery paper editorial band"},"bg":"#F7F8F5","surface":"#FFFFFF","ink":"#1C211E","inkMuted":"#505A54","accent":"#2E4D3B","onAccent":"#FFFFFF","border":"#DDE2DA"},"closingBand":{"role":{"zh":"哑光松绿尾页收束带","en":"Matte pine closing band"},"bg":"#283B30","surface":"#334A3C","ink":"#F4F6F3","inkMuted":"#C2D1C7","accent":"#E6EAE4","onAccent":"#1E2B23","border":"#466151"}}},
  {"id":"chrome-studio-cobalt","name":{"zh":"银白影棚与光学深蓝","en":"Studio White & Optical Cobalt"},"inspiredBy":"Liquid Chrome 3D Sweep & Optical Prism Lab","rhythmPattern":"Studio White Sweep → Optical Chamber Dark → Pure Spec Sheet → Refractive Cobalt","mood":["optical","3d-chrome","clean-tech","crisp"],"bestFor":{"zh":["AI 研发与光学计算","3D 渲染与设计工具","现代金融科技","前沿消费硬件"],"en":["AI & Optical Tech","3D & Design Software","Modern FinTech","Precision Consumer Tech"]},"bands":{"hero":{"role":{"zh":"银白无影棚 3D 主屏","en":"Pure studio sweep hero"},"bg":"#F5F7FA","surface":"#FFFFFF","ink":"#0F172A","inkMuted":"#4B5568","accent":"#193EB5","onAccent":"#FFFFFF","border":"#D5DCE6"},"contrastBand":{"role":{"zh":"暗黑光学暗室对比带","en":"Dark optical chamber contrast"},"bg":"#111622","surface":"#1B2233","ink":"#F3F6FC","inkMuted":"#B4C0D9","accent":"#82AEFF","onAccent":"#0C1426","border":"#2D3852"},"editorialBand":{"role":{"zh":"纯白性能与基准数据带","en":"Pure white benchmark spec band"},"bg":"#FFFFFF","surface":"#F4F7FB","ink":"#0F172A","inkMuted":"#4B5568","accent":"#193EB5","onAccent":"#FFFFFF","border":"#DDE3EC"},"closingBand":{"role":{"zh":"折射钴蓝行动收尾带","en":"Refractive cobalt closing band"},"bg":"#193EB5","surface":"#133194","ink":"#FFFFFF","inkMuted":"#E3ECFF","accent":"#F5F7FA","onAccent":"#0F172A","border":"#486EE0"}}}
];

const DEFAULT_MOTIFS = [
  {"id":"glyph-curved-arrow","group":"inline-glyph","cssClass":"mf-curved-arrow","tone":"light","colorFamily":"coral","palette":["#F5F4F0","#17181A","#BD2B14"],"name":{"zh":"字内弯箭头符号","en":"Curved Inline Headline Arrow"},"usage":{"zh":"嵌在超大无衬线宣言标题词间，打破纯文本单调感（Zajno 风格）。","en":"Drop directly between words in oversized manifesto headlines to create Zajno-style editorial punctuation."}},
  {"id":"glyph-asterisk-pill","group":"inline-glyph","cssClass":"mf-asterisk-pill","tone":"dark","colorFamily":"coral","palette":["#111318","#F4F5F7","#C62C16"],"name":{"zh":"八角星胶囊标","en":"8-Point Asterisk Pill"},"usage":{"zh":"作为标题行内强调色视觉节拍器，可附短序号或单独展示八角星。","en":"Inline accent pill housing an 8-point editorial asterisk with optional short index code."}},
  {"id":"glyph-hand-oval","group":"inline-glyph","cssClass":"mf-hand-oval","tone":"light","colorFamily":"coral","palette":["#EFEAE1","#1C1915","#AC3018"],"name":{"zh":"手绘椭圆圈选强调","en":"Hand-Drawn Oval Highlight"},"usage":{"zh":"在标题或印样中轻巧圈出唯一关键词，模拟编辑校对红笔手感。","en":"Wraps one pivotal word in an organic proofreader-pen oval without obscuring legibility."}},
  {"id":"glyph-mini-pill-frame","group":"inline-glyph","cssClass":"mf-mini-pill-frame","tone":"light","colorFamily":"paper","palette":["#F4F4F6","#111318","#EFEAE1"],"name":{"zh":"行内微缩视觉胶囊窗","en":"Inline Miniature Media Pill"},"usage":{"zh":"立于大字基线之间的微型胶囊画窗，可嵌作品静帧、材质切块或短动效。","en":"Sits directly on the display baseline between two words to preview a still frame or material swatch."}},
  {"id":"glyph-slash-badge","group":"inline-glyph","cssClass":"mf-slash-badge","tone":"light","colorFamily":"cobalt","palette":["#F4F4F6","#111318","#1D4ED8"],"name":{"zh":"斜杠编目行内徽标","en":"Directional Slash Inline Badge"},"usage":{"zh":"用等宽双斜杠微标锚定章节编号、版本代号或实验编号。","en":"Architectural monospace micro-tag pairing a double slash with an edition or module code."}},
  {"id":"glyph-kinetic-sparkle","group":"inline-glyph","cssClass":"mf-kinetic-sparkle","tone":"dark","colorFamily":"amber","palette":["#111318","#F4F5F7","#E8B86D"],"name":{"zh":"几何四芒缓旋星标","en":"Kinetic Geometric Sparkle"},"usage":{"zh":"克制锐利的平面印刷四芒星，支持减弱动态偏好自动静止。","en":"Sharp print-inspired four-point geometric star with slow rotation that halts under prefers-reduced-motion."}},
  {"id":"mask-ticket-stub","group":"physical-mask","cssClass":"mf-ticket-stub","tone":"light","colorFamily":"coral","palette":["#F5F4F0","#BD2B14","#17181A"],"name":{"zh":"展馆锯齿票根按钮","en":"Serrated Museum Ticket Stub"},"usage":{"zh":"Nixtio 博物馆风格两侧咬口票根形态，适合主行动按钮、展期卡片与入场通行标签。","en":"Nixtio museum-style notched ticket stub built with clip-path and drop-shadow for exhibition CTAs."}},
  {"id":"mask-postage-stamp","group":"physical-mask","cssClass":"mf-postage-stamp","tone":"dark","colorFamily":"amber","palette":["#111318","#FCFAF5","#C86641"],"name":{"zh":"邮票齿孔实体画框","en":"Perforated Postage Stamp Frame"},"usage":{"zh":"纯 CSS 复合遮罩裁出四边真实半圆齿孔，内部画面完整无穿孔，适配任意背景色。","en":"True CSS mask-composite perforated edge around any artwork or photograph without hardcoding background colors."}},
  {"id":"mask-torn-paper-top","group":"physical-mask","cssClass":"mf-torn-paper","tone":"light","colorFamily":"paper","palette":["#0E1D17","#F6F4EE","#17181A"],"name":{"zh":"手撕纸边顶缘面板","en":"Torn Deckle-Edge Paper Top"},"usage":{"zh":"模拟手撕美术纸顶缘的层次衔接，适合从深色摄影屏自然过渡到暖白纸面阅读带。","en":"Organic deckle-edge top clip-path for transitioning from dark photographic bands onto warm matte paper."}},
  {"id":"mask-arch-frame","group":"physical-mask","cssClass":"mf-arch-frame","tone":"light","colorFamily":"amber","palette":["#EFEAE1","#D4C5AE","#1C1915"],"name":{"zh":"古典建筑拱门裁切框","en":"Architectural Arch Portal Frame"},"usage":{"zh":"地中海庭院与旅宿美学常用的半圆拱顶裁切框，内置 7px 双细线建筑框景。","en":"Tall rounded-top architectural arch portal with a subtle inset double hairline for hospitality and craft plates."}},
  {"id":"mask-film-sprocket","group":"physical-mask","cssClass":"mf-film-sprocket","tone":"dark","colorFamily":"ink","palette":["#111318","#F7A882","#EFE8DC"],"name":{"zh":"35mm 胶片齿孔画格","en":"35mm Film Sprocket Border"},"usage":{"zh":"暗房纪实摄影与导演分镜常用的上下齿孔边框，右下附胶片卷号边码。","en":"Darkroom 35mm film negative housing with top/bottom sprocket tracks and edge frame code."}},
  {"id":"mask-sharp-luxury-frame","group":"physical-mask","cssClass":"mf-luxury-frame","tone":"light","colorFamily":"paper","palette":["#F5F4F0","#FFFFFF","#17181A"],"name":{"zh":"零圆角高定角标画框","en":"0px Sharp Luxury Corner Frame"},"usage":{"zh":"Nixtio Blu Nile 风格 0px 锐利直角画廊框，对角带精密折角刻度与编目序号位。","en":"Zero-radius high-fashion gallery frame accented by opposite corner ticks and an index tag."}},
  {"id":"ornament-copperplate-bird","group":"engraved-ornament","cssClass":"mf-ornament","tone":"light","colorFamily":"paper","palette":["#F5F4F0","#FDFCF8","#1D1B18"],"name":{"zh":"铜版细线飞鸟雕版画","en":"Copperplate Bird Line Etching"},"usage":{"zh":"18 世纪自然史雕版风细线飞鸟，置放于海报页角或空白区增添艺术馆气息。","en":"Delicate pen-and-ink bird engraving inspired by 18th-century museum plates for quiet corner placement."}},
  {"id":"ornament-botanical-olive","group":"engraved-ornament","cssClass":"mf-ornament","tone":"dark","colorFamily":"emerald","palette":["#0E1D17","#F2EDE3","#E8A85A"],"name":{"zh":"博物橄榄枝线刻装饰","en":"Botanical Olive Branch Engraving"},"usage":{"zh":"细笔博物图谱风格橄榄枝，适合作为长文章节分隔符、页眉或器物卡片题花。","en":"Fine herbarium ink olive branch suited for chapter dividers, organic packaging, and editorial headers."}},
  {"id":"ornament-compass-rose","group":"engraved-ornament","cssClass":"mf-ornament","tone":"dark","colorFamily":"cobalt","palette":["#10264F","#F2F7FF","#8CC4FF"],"name":{"zh":"建筑制图罗盘指北针","en":"Architectural Compass Rose"},"usage":{"zh":"精密八向制图指北针，适配建筑档案卷宗、工程蓝图与空间坐标图例。","en":"Precision 8-point drafting compass rose built for architectural dossiers, maps, and blueprint sheets."}},
  {"id":"ornament-sun-tide-dial","group":"engraved-ornament","cssClass":"mf-ornament","tone":"light","colorFamily":"amber","palette":["#EFEAE1","#FCFAF5","#AC3018"],"name":{"zh":"极简日晷与潮汐刻度盘","en":"Minimalist Sun & Tide Dial"},"usage":{"zh":"半圆日晷与角度细线，用于清洁能源、旅宿天气或精密仪器仪表区。","en":"Minimal celestial horizon dial with 15-degree radial ticks for energy, hospitality, or instrument decks."}},
  {"id":"ornament-laurel-stamp","group":"engraved-ornament","cssClass":"mf-ornament","tone":"light","colorFamily":"coral","palette":["#F5F4F0","#FFFFFF","#BD2B14"],"name":{"zh":"复古月桂环形版次印戳","en":"Vintage Laurel Edition Stamp"},"usage":{"zh":"用于出版物年鉴、展期纪念、手作批次号与页脚认证印章。","en":"Circular archival seal combining fine dotted rings, twin laurel arcs, and an editable center mark."}},
  {"id":"ornament-crop-marks","group":"engraved-ornament","cssClass":"mf-crop-marks","tone":"light","colorFamily":"paper","palette":["#F4F4F6","#EAE5DC","#111318"],"name":{"zh":"印刷四隅十字裁切线","en":"Press Registration Crop Marks"},"usage":{"zh":"围绕任意视觉标本、图片或标题块生成印刷对版十字准星，强化编辑版面精度。","en":"Four-corner press-registration crosshairs framing any hero plate, card, or specimen block."}},
  {"id":"meta-bracket-label","group":"editorial-meta","cssClass":"mf-bracket-label","tone":"light","colorFamily":"paper","palette":["#F5F4F0","#17181A","#BD2B14"],"name":{"zh":"方括号编目短签","en":"Bracketed Editorial Label"},"usage":{"zh":"[Since 2017] / [17] 式极简方括号标签，替代圆润彩色胶囊小徽章。","en":"Crisp [Since 2017] or [17] monospace label that replaces generic rounded pill badges."}},
  {"id":"meta-fraction-counter","group":"editorial-meta","cssClass":"mf-fraction-counter","tone":"dark","colorFamily":"ink","palette":["#111318","#F4F5F7","#F29B6E"],"name":{"zh":"等宽分数章节计数器","en":"Tabular Fraction Index Counter"},"usage":{"zh":"[01 / 12] 等宽对齐数字指示器，适合画廊作品序列、轮播与章节进度。","en":"Tabular-numeral [01 / 12] counter for exhibition plates, galleries, and chapter indexes."}},
  {"id":"meta-vertical-colophon","group":"editorial-meta","cssClass":"mf-vertical-colophon","tone":"light","colorFamily":"paper","palette":["#EFEAE1","#FDFCF8","#AC3018"],"name":{"zh":"侧边竖排版权题记","en":"Vertical Margin Colophon"},"usage":{"zh":"使用原生 writing-mode: vertical-rl 在页边竖向呈现短题记或双语卷号。","en":"Native CSS writing-mode vertical spine annotation for gallery margins and East-Asian colophons."}},
  {"id":"meta-spec-ledger-row","group":"editorial-meta","cssClass":"mf-spec-ledger","tone":"light","colorFamily":"paper","palette":["#F4F4F6","#FFFFFF","#111318"],"name":{"zh":"点线引导规格参数行","en":"Ruled Specification Ledger Row"},"usage":{"zh":"左键右值加点状引导线与 1px 底线，适合 One Week Wonders / 博朗风底部规格条。","en":"Hairline key-leader-value specification row built for campaign footers and hardware spec tables."}},
  {"id":"meta-kinetic-marquee","group":"editorial-meta","cssClass":"mf-marquee","tone":"dark","colorFamily":"ink","palette":["#111318","#F5F4F0","#BD2B14"],"name":{"zh":"无缝动态跑马灯资讯条","en":"Kinetic Marquee Ticker Strip"},"usage":{"zh":"悬停自动暂停、开启减弱动态偏好自动静止，适合 Zajno 宣言屏中段与设计节通栏。","en":"Continuous CSS marquee strip that pauses on hover and respects prefers-reduced-motion."}},
  {"id":"meta-bilingual-stamp","group":"editorial-meta","cssClass":"mf-bilingual-stamp","tone":"light","colorFamily":"coral","palette":["#F5F4F0","#FFFFFF","#BD2B14"],"name":{"zh":"双语分栏版次方印","en":"Dual-Language Edition Stamp"},"usage":{"zh":"中英 1px 双格方印，左格中文衬线、右格英文等宽，适合双语官网与策展图录。","en":"Split-cell 1px bordered stamp pairing Chinese editorial serif with uppercase Latin monospace."}},
  {"id":"overlay-paper-grain","group":"surface-overlay","cssClass":"mf-paper-grain","tone":"light","colorFamily":"paper","palette":["#EEE8DC","#1C1915","#D2A679"],"name":{"zh":"SVG 分形噪点美术纸感层","en":"SVG FractalNoise Paper Grain"},"usage":{"zh":"纯矢量 feTurbulence 细颗粒叠加层，零外链图片，消除纯平数码屏幕塑料感。","en":"Zero-asset SVG fractalNoise texture overlay that adds subtle paper or 35mm film grain to flat grounds."}},
  {"id":"overlay-drafting-grid","group":"surface-overlay","cssClass":"mf-drafting-grid","tone":"light","colorFamily":"cobalt","palette":["#EDF1F6","#10264F","#FFFFFF"],"name":{"zh":"建筑斜向制图微网格","en":"Diagonal Architectural Drafting Grid"},"usage":{"zh":"纯 CSS 重复渐变斜线制图底纹，适合建筑卷宗、轴测蓝图与技术参数面板。","en":"Pure CSS repeating-gradient diagonal drafting weave for blueprints and technical dossiers."}},
  {"id":"overlay-frosted-dock","group":"surface-overlay","cssClass":"mf-frosted-dock","tone":"vivid","colorFamily":"emerald","palette":["#E7ECE9","#205B3E","#111318"],"name":{"zh":"底部悬停磨砂玻璃浮坞","en":"Frosted Glass Floating Dock"},"usage":{"zh":"Zajno 风格视口底部居中悬浮导航胶囊，具备不支持 backdrop-filter 时的实底回退。","en":"Zajno-style centered floating pill dock with crisp hairline border and non-blur fallback."}},
  {"id":"overlay-plaster-vignette","group":"surface-overlay","cssClass":"mf-plaster-vignette","tone":"light","colorFamily":"paper","palette":["#F4F4F6","#D4D6DC","#111318"],"name":{"zh":"哑光石膏柔和暗角光场","en":"Plaster Matte Optical Vignette"},"usage":{"zh":"使用 color-mix(in oklab) 柔和收束画幅四角光线，突出居中雕塑或海报字形。","en":"Soft radial optical vignette using oklab color mixing to subtly anchor centered editorial subjects."}},
  {"id":"overlay-duotone-wash","group":"surface-overlay","cssClass":"mf-duotone-wash","tone":"vivid","colorFamily":"cobalt","palette":["#F5F4F0","#102A5C","#D1361E"],"name":{"zh":"双色正片叠底摄影滤层","en":"Duotone Multiply Photo Wash"},"usage":{"zh":"采用 isolation: isolate 与正片叠底统一多张摄影色调，防止混色污染外部容器。","en":"Isolated duotone multiply wash that unifies mixed photography under one editorial ink hue."}},
  {"id":"overlay-cinema-grid","group":"surface-overlay","cssClass":"mf-cinema-grid","tone":"dark","colorFamily":"emerald","palette":["#0E1D17","#E8A85A","#F4F7F5"],"name":{"zh":"电影取景器三分细线网格","en":"Hairline Cinema Rule-of-Thirds Grid"},"usage":{"zh":"覆于满幅电影暗场首屏或画廊画框之上的 1px 极细三分参考线，不拦截交互点击。","en":"Pointer-transparent 1px cinema framing lines layered over full-bleed motion photography heroes."}}
];
