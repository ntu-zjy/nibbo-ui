// Zero-API-Key Licensed Photography & Real Brand/UI Icon Fallback (`packages/cli/lib/media.mjs`)
// Zero external dependencies (Node >= 18 ESM).
// Gives AI coding agents verified commercial-safe Nibbo Studio photography, optional live
// Wikimedia Commons search (commercial-safe licenses only), automatic `.nibbo/media-credits.json`
// attribution, and real Simple Icons / Lucide SVG fetching + HTML/JSX scanning with offline fallback.
import fs, { readFileSync } from 'node:fs';
import { access, mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { findChromeBinary, MinimalWebSocket } from './gate.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CATALOG_PATH = path.join(__dirname, 'media-catalog.json');

export const DEFAULT_API_BASE = 'https://nibbo.jinglan.org';
export const MEDIA_CREDITS_REL = path.join('.nibbo', 'media-credits.json');
export const MIN_IMAGE_BYTES = 5 * 1024; // 5 KB
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

const SIMPLE_ICONS_CDN = 'https://cdn.jsdelivr.net/npm/simple-icons@latest/icons';
const LUCIDE_CDN = 'https://cdn.jsdelivr.net/npm/lucide-static@latest/icons';
const WIKIMEDIA_API = 'https://commons.wikimedia.org/w/api.php';
const CLEVELAND_API = 'https://openaccess-api.clevelandart.org/api/artworks/';
const ARTIC_API = 'https://api.artic.edu/api/v1/artworks/search';
const USER_AGENT = 'nibbo-cli/0.8.0 (https://nibbo.jinglan.org; media-assets)';

const VALID_TONES = new Set(['light', 'dark', 'vivid']);
const VALID_ORIENTATIONS = new Set(['landscape', 'square', 'portrait']);
const VALID_SOURCES = new Set(['studio', 'museum', 'met', 'wikimedia', 'all']);
const VALID_KINDS = new Set(['photo', 'cutout', 'anchor', 'all']);

const SCANNABLE_EXTS = new Set(['.html', '.htm', '.jsx', '.tsx', '.vue', '.svelte', '.astro', '.md', '.mdx']);
const SKIP_SCAN_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.nuxt', '.nibbo', 'coverage']);

let cachedCatalog = null;

/**
 * Load and cache the bundled offline commercial-safe Nibbo media catalog.
 */
export function getMediaCatalog() {
  if (!cachedCatalog) {
    cachedCatalog = JSON.parse(readFileSync(CATALOG_PATH, 'utf8'));
  }
  return cachedCatalog;
}

export const SUPPORTED_MEDIA_TRADES = Object.freeze([
  'architecture',
  'audio',
  'beauty',
  'bike',
  'botanical',
  'cafe',
  'cinema',
  'fintech',
  'fitness',
  'logistics',
  'pet',
  'restaurant',
  'saas',
  'supplements',
  'typography',
]);

// Bilingual (ZH & EN) trade alias dictionary -> canonical trade keys.
export const TRADE_ALIASES = Object.freeze({
  cafe: [
    'cafe', 'coffee', 'espresso', 'roastery', 'pourover', 'pour-over', 'latte', 'tea',
    'matcha', 'teahouse', 'bakery', 'patisserie', 'brew', 'beverage',
    '咖啡', '咖啡馆', '咖啡店', '手冲', '烘焙', '茶', '茶室', '抹茶', '饮品', '茶饮', '下午茶',
  ],
  restaurant: [
    'restaurant', 'steakhouse', 'dining', 'bistro', 'food', 'culinary', 'grill', 'steak',
    'wagyu', 'kitchen', 'pasta', 'chef', 'bar', 'menu', 'gastronomy',
    '餐饮', '餐厅', '牛排', '炭火', '美食', '料理', '私厨', '餐桌', '食谱', '西餐', '烤肉',
  ],
  pet: [
    'pet', 'pets', 'animal', 'animals', 'dog', 'dogs', 'cat', 'cats', 'shiba', 'puppy',
    'kitten', 'vet', 'grooming', 'kibble', 'paw', 'paws',
    '宠物', '萌宠', '猫', '狗', '柴犬', '宠粮', '鲜粮', '宠物店', '动物', '养宠',
  ],
  beauty: [
    'beauty', 'skincare', 'cosmetics', 'cosmetic', 'makeup', 'serum', 'cream', 'spa',
    'salon', 'aesthetic', 'velour', 'lotion', 'facial',
    '美妆', '护肤', '精华', '彩妆', '个护', '美容', '皮肤', '面霜',
  ],
  supplements: [
    'supplements', 'supplement', 'wellness', 'vitamin', 'vitamins', 'health', 'biotech',
    'nutrition', 'medical', 'clinic', 'longevity', 'sleep', 'capsule', 'capsules', 'recovery',
    '补剂', '营养', '保健', '健康', '医疗', '诊所', '生物', '睡眠', '养生', '胶囊', '体检',
  ],
  bike: [
    'bike', 'bikes', 'cycling', 'bicycle', 'ebike', 'e-bike', 'mobility', 'hardware',
    'optics', 'camera', 'industrial', 'device', 'gadget', 'automotive', 'ev', 'carbon',
    '公路车', '单车', '自行车', '电助力', '出行', '硬件', '相机', '光学', '工业', '智能设备', '骑行',
  ],
  fitness: [
    'fitness', 'sport', 'sports', 'gym', 'workout', 'running', 'runner', 'athlete',
    'training', 'wearable', 'outdoor', 'trail', 'hiking', 'barbell', 'alpine',
    '健身', '运动', '体能', '跑步', '训练', '户外', '徒步', '登山', '力量训练', '健身房',
  ],
  logistics: [
    'logistics', 'port', 'shipping', 'freight', 'supply-chain', 'supply', 'cargo',
    'warehouse', 'fleet', 'dispatch', 'delivery', 'transit', 'container', 'maritime', 'rail',
    '物流', '港口', '航运', '跨境', '供应链', '货运', '仓储', '调度', '集装箱', '轨交', '交通',
  ],
  fintech: [
    'fintech', 'finance', 'card', 'vault', 'bank', 'banking', 'payment', 'payments',
    'treasury', 'crypto', 'web3', 'staking', 'wallet', 'ledger', 'trading', 'currency',
    '金融', '银行', '支付', '信用卡', '差旅卡', '金库', '财资', '加密', '钱包', '账本', '投资', '汇率',
  ],
  saas: [
    'saas', 'devtools', 'devtool', 'cloud', 'ai', 'software', 'platform', 'dashboard',
    'api', 'database', 'vector', 'ops', 'devops', 'terminal', 'productivity', 'workspace',
    'tech', 'startup', 'edge', 'cdn', 'server', 'focus', 'planner', 'cleantech',
    '开发工具', '云计算', '云平台', '人工智能', '软件', '数据库', '向量', '运维', '效率', '工作台', '科技', '企业', '专注',
  ],
  cinema: [
    'cinema', 'film', 'movie', 'theater', 'stage', 'concert', 'festival', 'event',
    'summit', 'conference', 'photography', 'photo', 'gallery', 'screening', 'arthouse',
    '电影', '影展', '胶片', '放映', '剧场', '演出', '峰会', '活动', '摄影', '影像', '大会', '音乐会',
  ],
  typography: [
    'typography', 'type', 'font', 'foundry', 'studio', 'craft', 'print', 'riso',
    'risograph', 'editorial', 'design', 'agency', 'portfolio', 'education', 'workshop',
    'book', 'magazine', 'ceramic', 'clay', 'zine', 'letterpress', 'publishing', 'shop',
    '字体', '排版', '工作室', '手作', '印刷', '出版', '杂志', '设计', '作品集', '教育', '工作坊', '陶瓷', '器物', '书店', '手账',
  ],
  architecture: [
    'architecture', 'architect', 'hotel', 'resort', 'stay', 'hospitality', 'travertine',
    'limestone', 'interior', 'home', 'furniture', 'museum', 'exhibition', 'concrete',
    'real-estate', 'space', 'villa', 'travel', 'pavilion', 'nordic', 'lodge', 'smart-home',
    '建筑', '酒店', '民宿', '度假', '洞石', '石灰岩', '室内', '家居', '家具', '美术馆', '展览', '空间', '混凝土', '旅居', '房产',
  ],
  botanical: [
    'botanical', 'fragrance', 'perfume', 'scent', 'aroma', 'incense', 'diffuser',
    'candle', 'floral', 'florist', 'flower', 'plant', 'plants', 'garden', 'organic',
    'apothecary', 'herbal', 'essential-oil',
    '植物', '香氛', '香水', '精油', '熏香', '线香', '香薰', '花店', '花卉', '花园', '有机', '草本', '绿植',
  ],
  audio: [
    'audio', 'synth', 'synthesizer', 'music', 'sound', 'vinyl', 'podcast', 'speaker',
    'headphone', 'acoustic', 'modular', 'record', 'soundscape', 'ambient',
    '音频', '合成器', '音乐', '声学', '黑胶', '播客', '音响', '耳机', '声音', '唱片',
  ],
});

const PACK_BOOST_TERMS = [
  'pack', 'illustration', 'illus', '3d', 'line-art', 'watercolor', 'gouache',
  'woodblock', 'etching', 'blueprint', 'collage', 'stipple', 'isometric', 'riso',
  '插画', '素材包', '版画', '蓝图', '水粉', '线稿', '雕塑', '点画', '拼贴', '软陶',
];

// ============================================================================
// Curated Brand & UI Icon Registry (65+ high-frequency icons + 20 offline SVGs)
// ============================================================================

export const BRAND_ICONS = Object.freeze({
  github: { slug: 'github', cdnSlug: 'github', hex: '#181717', aliases: ['gh'] },
  stripe: { slug: 'stripe', cdnSlug: 'stripe', hex: '#635BFF', aliases: [] },
  figma: { slug: 'figma', cdnSlug: 'figma', hex: '#F24E1E', aliases: [] },
  vercel: { slug: 'vercel', cdnSlug: 'vercel', hex: '#000000', aliases: [] },
  linear: { slug: 'linear', cdnSlug: 'linear', hex: '#5E6AD2', aliases: [] },
  notion: { slug: 'notion', cdnSlug: 'notion', hex: '#000000', aliases: [] },
  slack: { slug: 'slack', cdnSlug: 'slack', hex: '#4A154B', aliases: [] },
  discord: { slug: 'discord', cdnSlug: 'discord', hex: '#5865F2', aliases: [] },
  openai: { slug: 'openai', cdnSlug: 'openai', hex: '#412991', aliases: ['chatgpt', 'gpt'] },
  anthropic: { slug: 'anthropic', cdnSlug: 'anthropic', hex: '#191919', aliases: ['claude'] },
  apple: { slug: 'apple', cdnSlug: 'apple', hex: '#000000', aliases: ['ios', 'macos'] },
  wechat: { slug: 'wechat', cdnSlug: 'wechat', hex: '#07C160', aliases: ['weixin', '微信'] },
  alipay: { slug: 'alipay', cdnSlug: 'alipay', hex: '#1677FF', aliases: ['支付宝'] },
  xiaohongshu: { slug: 'xiaohongshu', cdnSlug: 'xiaohongshu', hex: '#FF2442', aliases: ['xhs', 'rednote', '小红书'] },
  bilibili: { slug: 'bilibili', cdnSlug: 'bilibili', hex: '#00A1D6', aliases: ['bili', 'b站', '哔哩哔哩'] },
  twitter: { slug: 'twitter', cdnSlug: 'x', hex: '#000000', aliases: ['x-twitter', 'x-brand', 'tweet'] },
  youtube: { slug: 'youtube', cdnSlug: 'youtube', hex: '#FF0000', aliases: ['yt'] },
  react: { slug: 'react', cdnSlug: 'react', hex: '#61DAFB', aliases: ['reactjs'] },
  vue: { slug: 'vue', cdnSlug: 'vuedotjs', hex: '#4FC08D', aliases: ['vuejs', 'vuedotjs'] },
  svelte: { slug: 'svelte', cdnSlug: 'svelte', hex: '#FF3E00', aliases: ['sveltekit'] },
  tailwind: { slug: 'tailwind', cdnSlug: 'tailwindcss', hex: '#06B6D4', aliases: ['tailwindcss'] },
  typescript: { slug: 'typescript', cdnSlug: 'typescript', hex: '#3178C6', aliases: ['ts'] },
  docker: { slug: 'docker', cdnSlug: 'docker', hex: '#2496ED', aliases: [] },
  kubernetes: { slug: 'kubernetes', cdnSlug: 'kubernetes', hex: '#326CE5', aliases: ['k8s'] },
  supabase: { slug: 'supabase', cdnSlug: 'supabase', hex: '#3FCF8E', aliases: [] },
  cloudflare: { slug: 'cloudflare', cdnSlug: 'cloudflare', hex: '#F38020', aliases: ['cf'] },
  google: { slug: 'google', cdnSlug: 'google', hex: '#4285F4', aliases: [] },
  nextjs: { slug: 'nextjs', cdnSlug: 'nextdotjs', hex: '#000000', aliases: ['nextdotjs', 'next'] },
  nodejs: { slug: 'nodejs', cdnSlug: 'nodedotjs', hex: '#5FA04E', aliases: ['nodedotjs', 'node'] },
  python: { slug: 'python', cdnSlug: 'python', hex: '#3776AB', aliases: ['py'] },
  rust: { slug: 'rust', cdnSlug: 'rust', hex: '#000000', aliases: [] },
  go: { slug: 'go', cdnSlug: 'go', hex: '#00ADD8', aliases: ['golang'] },
  postgresql: { slug: 'postgresql', cdnSlug: 'postgresql', hex: '#4169E1', aliases: ['postgres', 'pg'] },
  redis: { slug: 'redis', cdnSlug: 'redis', hex: '#FF4438', aliases: [] },
  shopify: { slug: 'shopify', cdnSlug: 'shopify', hex: '#7AB55C', aliases: [] },
  instagram: { slug: 'instagram', cdnSlug: 'instagram', hex: '#E4405F', aliases: ['ig'] },
  linkedin: { slug: 'linkedin', cdnSlug: 'linkedin', hex: '#0A66C2', aliases: [] },
  tiktok: { slug: 'tiktok', cdnSlug: 'tiktok', hex: '#000000', aliases: ['douyin', '抖音'] },
  weibo: { slug: 'weibo', cdnSlug: 'sinaweibo', hex: '#E6162D', aliases: ['sinaweibo', '微博'] },
  zhihu: { slug: 'zhihu', cdnSlug: 'zhihu', hex: '#0084FF', aliases: ['知乎'] },
  lark: { slug: 'lark', cdnSlug: 'lark', hex: '#3370FF', aliases: ['feishu', '飞书'] },
  cursor: { slug: 'cursor', cdnSlug: 'cursor', hex: '#000000', aliases: [] },
});

export const UI_ICONS = Object.freeze({
  'arrow-right': { slug: 'arrow-right', cdnSlug: 'arrow-right', aliases: ['right-arrow'] },
  'arrow-left': { slug: 'arrow-left', cdnSlug: 'arrow-left', aliases: ['left-arrow'] },
  'arrow-up-right': { slug: 'arrow-up-right', cdnSlug: 'arrow-up-right', aliases: ['external-arrow'] },
  check: { slug: 'check', cdnSlug: 'check', aliases: ['checkmark', 'tick'] },
  search: { slug: 'search', cdnSlug: 'search', aliases: ['magnifier', 'find'] },
  sparkles: { slug: 'sparkles', cdnSlug: 'sparkles', aliases: ['sparkle', 'magic'] },
  shield: { slug: 'shield', cdnSlug: 'shield', aliases: ['security'] },
  globe: { slug: 'globe', cdnSlug: 'globe', aliases: ['world', 'earth', 'lang', 'i18n'] },
  lock: { slug: 'lock', cdnSlug: 'lock', aliases: ['padlock', 'private'] },
  zap: { slug: 'zap', cdnSlug: 'zap', aliases: ['bolt', 'lightning', 'fast'] },
  layers: { slug: 'layers', cdnSlug: 'layers', aliases: ['stack'] },
  copy: { slug: 'copy', cdnSlug: 'copy', aliases: ['clipboard'] },
  sun: { slug: 'sun', cdnSlug: 'sun', aliases: ['light-mode'] },
  moon: { slug: 'moon', cdnSlug: 'moon', aliases: ['dark-mode'] },
  menu: { slug: 'menu', cdnSlug: 'menu', aliases: ['hamburger'] },
  x: { slug: 'x', cdnSlug: 'x', aliases: ['close', 'times'] },
  'chevron-right': { slug: 'chevron-right', cdnSlug: 'chevron-right', aliases: [] },
  'chevron-left': { slug: 'chevron-left', cdnSlug: 'chevron-left', aliases: [] },
  'chevron-down': { slug: 'chevron-down', cdnSlug: 'chevron-down', aliases: [] },
  'chevron-up': { slug: 'chevron-up', cdnSlug: 'chevron-up', aliases: [] },
  play: { slug: 'play', cdnSlug: 'play', aliases: [] },
  pause: { slug: 'pause', cdnSlug: 'pause', aliases: [] },
  heart: { slug: 'heart', cdnSlug: 'heart', aliases: ['like', 'favorite'] },
  star: { slug: 'star', cdnSlug: 'star', aliases: ['rating'] },
  sliders: { slug: 'sliders', cdnSlug: 'sliders-horizontal', aliases: ['sliders-horizontal', 'tune', 'controls'] },
  plus: { slug: 'plus', cdnSlug: 'plus', aliases: ['add'] },
  minus: { slug: 'minus', cdnSlug: 'minus', aliases: [] },
  mail: { slug: 'mail', cdnSlug: 'mail', aliases: ['email'] },
  phone: { slug: 'phone', cdnSlug: 'phone', aliases: ['call'] },
  'map-pin': { slug: 'map-pin', cdnSlug: 'map-pin', aliases: ['location', 'pin'] },
  calendar: { slug: 'calendar', cdnSlug: 'calendar', aliases: ['date'] },
  clock: { slug: 'clock', cdnSlug: 'clock', aliases: ['time'] },
  download: { slug: 'download', cdnSlug: 'download', aliases: [] },
  upload: { slug: 'upload', cdnSlug: 'upload', aliases: [] },
  'external-link': { slug: 'external-link', cdnSlug: 'external-link', aliases: [] },
  filter: { slug: 'filter', cdnSlug: 'filter', aliases: [] },
  settings: { slug: 'settings', cdnSlug: 'settings', aliases: ['cog', 'gear'] },
  user: { slug: 'user', cdnSlug: 'user', aliases: ['account', 'profile'] },
  users: { slug: 'users', cdnSlug: 'users', aliases: ['team'] },
  bell: { slug: 'bell', cdnSlug: 'bell', aliases: ['notification'] },
  bookmark: { slug: 'bookmark', cdnSlug: 'bookmark', aliases: ['save'] },
  'share-2': { slug: 'share-2', cdnSlug: 'share-2', aliases: ['share'] },
  'trash-2': { slug: 'trash-2', cdnSlug: 'trash-2', aliases: ['trash', 'delete'] },
  eye: { slug: 'eye', cdnSlug: 'eye', aliases: ['view'] },
  'shopping-bag': { slug: 'shopping-bag', cdnSlug: 'shopping-bag', aliases: ['bag', 'cart'] },
  'credit-card': { slug: 'credit-card', cdnSlug: 'credit-card', aliases: ['card', 'billing'] },
  code: { slug: 'code', cdnSlug: 'code', aliases: [] },
  terminal: { slug: 'terminal', cdnSlug: 'terminal', aliases: ['cli', 'console'] },
  home: { slug: 'home', cdnSlug: 'home', aliases: [] },
  send: { slug: 'send', cdnSlug: 'send', aliases: [] },
  'message-circle': { slug: 'message-circle', cdnSlug: 'message-circle', aliases: ['chat', 'comment'] },
});

// Clean Lucide-compatible 24x24 offline fallback SVGs for core UI icons
// so unit tests and zero-network environments never fail.
const SVG_OPEN =
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';

export const OFFLINE_UI_SVGS = Object.freeze({
  check: `${SVG_OPEN}<path d="M20 6 9 17l-5-5"/></svg>`,
  'arrow-right': `${SVG_OPEN}<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`,
  copy: `${SVG_OPEN}<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`,
  search: `${SVG_OPEN}<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
  menu: `${SVG_OPEN}<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>`,
  x: `${SVG_OPEN}<path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`,
  'chevron-right': `${SVG_OPEN}<path d="m9 18 6-6-6-6"/></svg>`,
  globe: `${SVG_OPEN}<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>`,
  sparkles: `${SVG_OPEN}<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>`,
  shield: `${SVG_OPEN}<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/></svg>`,
  lock: `${SVG_OPEN}<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
  zap: `${SVG_OPEN}<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/></svg>`,
  layers: `${SVG_OPEN}<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`,
  sun: `${SVG_OPEN}<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`,
  moon: `${SVG_OPEN}<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`,
  play: `${SVG_OPEN}<polygon points="6 3 20 12 6 21 6 3"/></svg>`,
  pause: `${SVG_OPEN}<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/></svg>`,
  heart: `${SVG_OPEN}<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`,
  star: `${SVG_OPEN}<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  sliders: `${SVG_OPEN}<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/></svg>`,
});

// Build lookup indices for fast alias resolution
const BRAND_ALIAS_INDEX = new Map();
for (const [key, spec] of Object.entries(BRAND_ICONS)) {
  BRAND_ALIAS_INDEX.set(key.toLowerCase(), spec);
  if (spec.cdnSlug.toLowerCase() !== 'x') {
    BRAND_ALIAS_INDEX.set(spec.cdnSlug.toLowerCase(), spec);
  }
  for (const a of spec.aliases || []) {
    BRAND_ALIAS_INDEX.set(String(a).toLowerCase(), spec);
  }
}

const UI_ALIAS_INDEX = new Map();
for (const [key, spec] of Object.entries(UI_ICONS)) {
  UI_ALIAS_INDEX.set(key.toLowerCase(), spec);
  UI_ALIAS_INDEX.set(spec.cdnSlug.toLowerCase(), spec);
  for (const a of spec.aliases || []) {
    UI_ALIAS_INDEX.set(String(a).toLowerCase(), spec);
  }
}

// ============================================================================
// Internal Utilities
// ============================================================================

function normalizeBase(apiBase) {
  const raw = apiBase || process.env.NIBBO_API_BASE || DEFAULT_API_BASE;
  return String(raw).replace(/\/+$/, '');
}

function tokenizeQuery(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  if (!clean) return { raw: '', tokens: [] };
  const tokens = clean
    .split(/[\s,;/|·、，。]+/)
    .map(t => t.trim())
    .filter(Boolean);
  return { raw: clean, tokens };
}

function sanitizeSlug(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripHtmlTags(html) {
  return String(html || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function computeOrientation(width, height) {
  if (!width || !height) return 'landscape';
  if (Math.abs(width - height) / Math.max(width, height) <= 0.08) return 'square';
  return width > height ? 'landscape' : 'portrait';
}

function toPosixRel(fromDir, absPath) {
  const rel = path.relative(fromDir, absPath).split(path.sep).join('/');
  return rel.startsWith('./') ? rel.slice(2) : rel;
}

async function fileExists(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

async function fetchWithTimeout(fetchImpl, url, options = {}, timeoutMs = 10000) {
  if (typeof fetchImpl !== 'function') {
    throw new Error('No fetch implementation available');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

// ============================================================================
// Trade Matching & Local / Wikimedia Commons Media Search
// ============================================================================

/**
 * Resolve natural-language ZH/EN query terms into canonical Nibbo media trade keys.
 */
export function resolveMediaTrades(queryOrTrade) {
  const { raw, tokens } = tokenizeQuery(queryOrTrade);
  if (!raw) return [];
  const matched = new Set();

  for (const [trade, aliases] of Object.entries(TRADE_ALIASES)) {
    if (trade === raw || tokens.includes(trade)) {
      matched.add(trade);
      continue;
    }
    for (const alias of aliases) {
      const lower = alias.toLowerCase();
      const isCjk = /[\u4e00-\u9fff]/.test(lower);
      if (tokens.includes(lower)) {
        matched.add(trade);
        break;
      }
      if (isCjk && raw.includes(lower)) {
        matched.add(trade);
        break;
      }
      if (!isCjk && lower.length >= 4 && raw.includes(lower)) {
        matched.add(trade);
        break;
      }
    }
  }
  return [...matched];
}

/**
 * Strictly verify whether a Wikimedia Commons license string permits commercial reuse.
 * Allows: CC0, Public domain (PD*), CC-BY, CC-BY-SA.
 * Rejects: NonCommercial (NC), NoDerivs (ND), Fair use, Copyrighted, or unrecognized licenses.
 */
export function isCommercialSafeLicense(licenseText) {
  const text = String(licenseText || '').trim();
  if (!text) return false;
  // Explicit commercial-use disqualifiers
  if (/\b(nc|nd|non-?commercial|no-?derivs?|fair\s*use|copyrighted|all\s*rights\s*reserved|restricted)\b/i.test(text)) {
    return false;
  }
  if (/cc[\s-]*by[\s-]*nc/i.test(text) || /cc[\s-]*by[\s-]*nd/i.test(text)) {
    return false;
  }
  // Explicit commercial-safe whitelist
  if (/\bcc0\b/i.test(text) || /\bcc[\s-]*zero\b/i.test(text)) return true;
  if (/\bpublic\s+domain\b/i.test(text) || /^pd(?:[\s-]|$)/i.test(text)) return true;
  if (/\bcc[\s-]*by(?:[\s-]*sa)?(?:\s*[\d.]+)?\b/i.test(text)) return true;
  return false;
}

/**
 * Query the public no-API-key Wikimedia Commons API for commercial-safe photography.
 */
export async function searchWikimediaCommons(
  query,
  {
    count = 4,
    orientation = '',
    fetchImpl = globalThis.fetch,
    timeoutMs = 8000,
  } = {}
) {
  const q = String(query || '').trim();
  if (!q) return [];
  const limit = Math.min(25, Math.max(8, count * 4));
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrnamespace: '6',
    gsrsearch: `${q} filetype:bitmap`,
    gsrlimit: String(limit),
    prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata',
    iiurlwidth: '1200',
    format: 'json',
    origin: '*',
  });
  const url = `${WIKIMEDIA_API}?${params.toString()}`;
  const res = await fetchWithTimeout(
    fetchImpl,
    url,
    { headers: { Accept: 'application/json', 'User-Agent': USER_AGENT } },
    timeoutMs
  );
  if (!res.ok) {
    throw new Error(`Wikimedia Commons HTTP ${res.status}`);
  }
  const data = await res.json();
  const pages = Object.values(data?.query?.pages || {}).sort((a, b) => (a.index ?? 999) - (b.index ?? 999));

  const normOrient = VALID_ORIENTATIONS.has(String(orientation || '').toLowerCase())
    ? String(orientation).toLowerCase()
    : '';

  const results = [];
  for (const page of pages) {
    const info = Array.isArray(page?.imageinfo) ? page.imageinfo[0] : null;
    if (!info) continue;
    const mime = String(info.mime || '').toLowerCase();
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) continue;

    const meta = info.extmetadata || {};
    const licenseShort = stripHtmlTags(meta.LicenseShortName?.value || '');
    const licenseFallback = stripHtmlTags(meta.License?.value || meta.UsageTerms?.value || '');
    const licenseLabel = licenseShort || licenseFallback;
    if (!isCommercialSafeLicense(licenseLabel)) continue;
    // Double-check UsageTerms doesn't sneak in NC/ND restriction
    if (meta.UsageTerms?.value && !isCommercialSafeLicense(stripHtmlTags(meta.UsageTerms.value)) && /non-?commercial|no-?deriv/i.test(meta.UsageTerms.value)) {
      continue;
    }

    const width = Number(info.thumbwidth || info.width || 0);
    const height = Number(info.thumbheight || info.height || 0);
    if (width > 0 && height > 0 && (width < 480 || height < 320)) continue;

    const itemOrient = computeOrientation(width, height);
    if (normOrient && itemOrient !== normOrient) continue;

    const artist =
      stripHtmlTags(meta.Artist?.value || '') ||
      stripHtmlTags(meta.Credit?.value || '') ||
      String(info.user || '').trim() ||
      'Wikimedia Commons Contributor';
    const rawTitle = String(page.title || '')
      .replace(/^File:/i, '')
      .replace(/\.[a-z0-9]+$/i, '')
      .replace(/_/g, ' ')
      .trim();
    const desc = stripHtmlTags(meta.ImageDescription?.value || '').slice(0, 140) || rawTitle || q;
    const cleanId = `commons-${sanitizeSlug(rawTitle).slice(0, 40) || page.pageid || results.length + 1}`;
    const imgUrl = info.thumburl || info.url;
    if (!imgUrl) continue;

    results.push({
      id: cleanId,
      trades: resolveMediaTrades(q),
      tags: { zh: [q], en: [q] },
      tone: 'light',
      orientation: itemOrient,
      width,
      height,
      path: null,
      url: imgUrl,
      source: 'wikimedia-commons',
      license: licenseLabel,
      credit: artist,
      creditUrl: info.descriptionurl || null,
      alt: { zh: desc, en: desc },
      score: 50 - results.length,
    });

    if (results.length >= count) break;
  }

  return results;
}

function scoreLocalEntry(entry, { raw, tokens, matchedTrades, wantsPack }) {
  let score = 0;

  // Trade matching (strongest signal)
  for (const t of matchedTrades) {
    const idx = entry.trades.indexOf(t);
    if (idx === 0) score += 52;
    else if (idx > 0) score += 40;
  }

  // Token matching against id, tags, alt
  const idLower = entry.id.toLowerCase();
  const zhTags = (entry.tags?.zh || []).map(s => s.toLowerCase());
  const enTags = (entry.tags?.en || []).map(s => s.toLowerCase());
  const altZh = String(entry.alt?.zh || '').toLowerCase();
  const altEn = String(entry.alt?.en || '').toLowerCase();

  for (const tok of tokens) {
    if (idLower === tok || idLower.includes(tok)) score += 30;
    if (zhTags.includes(tok) || enTags.includes(tok)) {
      score += 22;
    } else if (zhTags.some(t => t.includes(tok) || (tok.length >= 2 && tok.includes(t))) || enTags.some(t => t.includes(tok))) {
      score += 12;
    }
    if (altZh.includes(tok) || altEn.includes(tok)) score += 7;
  }

  // Handle unsegmented Chinese phrases (e.g. "精品手冲咖啡馆" matching tag "精品咖啡" or "手冲")
  if (raw && /[\u4e00-\u9fff]/.test(raw)) {
    for (const tag of zhTags) {
      if (tag.length >= 2 && raw.includes(tag)) score += 16;
    }
  }

  // Slight natural preference for showcase/systems photography unless user asks for packs/illustrations
  const isPack = entry.path.startsWith('/art-library/packs/');
  if (wantsPack && isPack) score += 22;
  else if (!wantsPack && !isPack && score > 0) score += 6;

  // Prefer hero shots gently on ties
  if (score > 0 && /(?:^|-)hero-/.test(entry.id)) score += 4;

  return score;
}

/**
 * Query zero-API-key Open Access CC0 museum collections:
 *   1. Cleveland Museum of Art Open Access API (cc0=1, direct fast CDN)
 *   2. Art Institute of Chicago Open Access API (is_public_domain=true, IIIF 843px CDN)
 * Unlocks 195,000+ public-domain sculptures, woodblock prints, ceramics, Bauhaus/modernist
 * design, botanical plates, textiles, and brass instruments as evocative Visual Anchors.
 */
export async function searchMuseumArt(
  query,
  {
    count = 4,
    fetchImpl = globalThis.fetch,
    timeoutMs = 10000,
  } = {}
) {
  const q = String(query || '').trim();
  if (!q) return [];
  const perSource = Math.max(2, Math.min(8, count));
  const results = [];

  const [cmaRes, articRes] = await Promise.allSettled([
    (async () => {
      const url = `${CLEVELAND_API}?q=${encodeURIComponent(q)}&has_image=1&cc0=1&limit=${perSource * 2}`;
      const r = await fetchWithTimeout(fetchImpl, url, { headers: { Accept: 'application/json', 'User-Agent': USER_AGENT } }, timeoutMs);
      if (!r.ok) throw new Error(`Cleveland Museum HTTP ${r.status}`);
      const json = await r.json();
      const out = [];
      for (const obj of json?.data || []) {
        const imgUrl = obj?.images?.web?.url;
        if (!imgUrl || !/^https?:\/\//i.test(imgUrl)) continue;
        const w = Number(obj?.images?.web?.width || 0);
        const h = Number(obj?.images?.web?.height || 0);
        const title = String(obj.title || q).trim();
        const creator = obj?.creators?.[0]?.description || obj?.culture?.[0] || 'Cleveland Museum of Art';
        const date = String(obj.creation_date || '').trim();
        const tech = String(obj.technique || '').trim();
        const alt = [title, tech ? `(${tech})` : '', date ? `· ${date}` : ''].filter(Boolean).join(' ').slice(0, 140);
        out.push({
          id: `cma-${obj.id}-${sanitizeSlug(title).slice(0, 26) || 'work'}`,
          kind: 'anchor',
          trades: [],
          tags: {
            zh: [obj.department || '馆藏艺术', obj.type || '视觉锚点'].filter(Boolean),
            en: [obj.department || 'museum', obj.type || 'anchor'].filter(Boolean),
          },
          tone: 'light',
          orientation: computeOrientation(w, h),
          width: w,
          height: h,
          path: imgUrl,
          url: imgUrl,
          source: 'cleveland-museum',
          license: 'CC0 1.0 Public Domain (Cleveland Museum of Art)',
          credit: `${creator} — The Cleveland Museum of Art`,
          creditUrl: obj.url || 'https://www.clevelandart.org/open-access',
          alt: { zh: alt, en: alt },
        });
      }
      return out;
    })(),
    (async () => {
      const params = new URLSearchParams({
        q,
        limit: String(perSource * 3),
        fields: 'id,title,artist_display,date_display,medium_display,artwork_type_title,image_id,is_public_domain',
      });
      const url = `${ARTIC_API}?${params.toString()}`;
      const r = await fetchWithTimeout(fetchImpl, url, { headers: { Accept: 'application/json', 'User-Agent': USER_AGENT } }, timeoutMs);
      if (!r.ok) throw new Error(`Art Institute of Chicago HTTP ${r.status}`);
      const json = await r.json();
      const out = [];
      for (const obj of json?.data || []) {
        if (!obj.is_public_domain || !obj.image_id) continue;
        const imgUrl = `https://www.artic.edu/iiif/2/${obj.image_id}/full/843,/0/default.jpg`;
        const title = String(obj.title || q).trim();
        const artist = String(obj.artist_display || 'Art Institute of Chicago').split('\n')[0].trim();
        const date = String(obj.date_display || '').trim();
        const medium = String(obj.medium_display || '').trim();
        const alt = [title, medium ? `(${medium})` : '', date ? `· ${date}` : ''].filter(Boolean).join(' ').slice(0, 140);
        out.push({
          id: `artic-${obj.id}-${sanitizeSlug(title).slice(0, 26) || 'work'}`,
          kind: 'anchor',
          trades: [],
          tags: {
            zh: [obj.artwork_type_title || '馆藏艺术', '视觉锚点'].filter(Boolean),
            en: [obj.artwork_type_title || 'museum', 'anchor'].filter(Boolean),
          },
          tone: 'light',
          orientation: 'portrait',
          width: 843,
          height: 0,
          path: imgUrl,
          url: imgUrl,
          source: 'artic-museum',
          license: 'CC0 1.0 Public Domain (Art Institute of Chicago)',
          credit: `${artist} — Art Institute of Chicago`,
          creditUrl: `https://www.artic.edu/artworks/${obj.id}`,
          alt: { zh: alt, en: alt },
        });
      }
      return out;
    })(),
  ]);

  const cmaItems = cmaRes.status === 'fulfilled' ? cmaRes.value : [];
  const articItems = articRes.status === 'fulfilled' ? articRes.value : [];
  // Interleave both museums for maximum artistic diversity
  const maxLen = Math.max(cmaItems.length, articItems.length);
  for (let i = 0; i < maxLen && results.length < count; i++) {
    if (cmaItems[i] && results.length < count) results.push(cmaItems[i]);
    if (articItems[i] && results.length < count) results.push(articItems[i]);
  }
  if (!results.length && cmaRes.status === 'rejected' && articRes.status === 'rejected') {
    throw new Error(`${cmaRes.reason?.message || 'CMA error'}; ${articRes.reason?.message || 'ARTIC error'}`);
  }
  return results;
}

export const searchMetMuseum = searchMuseumArt;

/**
 * Search Nibbo's vetted offline commercial-safe studio catalog (plus optional Met Museum CC0 / Wikimedia Commons).
 */
export async function searchMedia(
  queryOrTrade = '',
  {
    count = 4,
    tone = '',
    orientation = '',
    kind = '',
    source = '',
    live = false,
    apiBase = process.env.NIBBO_API_BASE || DEFAULT_API_BASE,
    fetchImpl = globalThis.fetch,
    timeoutMs = 8000,
  } = {}
) {
  const base = normalizeBase(apiBase);
  const safeCount = Math.max(1, Math.min(50, Number(count) || 4));
  const normTone = VALID_TONES.has(String(tone || '').toLowerCase()) ? String(tone).toLowerCase() : '';
  const normOrient = VALID_ORIENTATIONS.has(String(orientation || '').toLowerCase())
    ? String(orientation).toLowerCase()
    : '';
  const normKind = VALID_KINDS.has(String(kind || '').toLowerCase()) ? String(kind).toLowerCase() : '';
  const normSource = VALID_SOURCES.has(String(source || '').toLowerCase())
    ? String(source).toLowerCase()
    : live
      ? 'all'
      : 'studio';

  const catalog = getMediaCatalog();
  const { raw, tokens } = tokenizeQuery(queryOrTrade);
  const matchedTrades = resolveMediaTrades(queryOrTrade);
  const wantsPack = PACK_BOOST_TERMS.some(term => raw.includes(term));

  let pool = catalog.entries;
  if (normTone) pool = pool.filter(e => e.tone === normTone);
  if (normOrient) pool = pool.filter(e => e.orientation === normOrient);
  if (normKind && normKind !== 'all') {
    pool = pool.filter(e => (e.kind || 'photo') === normKind);
  }

  let scored = pool.map(entry => ({
    ...entry,
    kind: entry.kind || 'photo',
    url: `${base}${entry.path}`,
    creditUrl: `${base}/art-library/`,
    score: raw ? scoreLocalEntry(entry, { raw, tokens, matchedTrades, wantsPack }) : (entry.id.includes('hero') ? 10 : 5),
  }));

  if (raw) {
    scored.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  } else {
    // Diverse curated hero selection when query is empty
    const seenPrimary = new Set();
    scored.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
    const diverse = [];
    const rest = [];
    for (const item of scored) {
      const primary = item.trades[0] || 'general';
      if (!seenPrimary.has(primary)) {
        seenPrimary.add(primary);
        diverse.push(item);
      } else {
        rest.push(item);
      }
    }
    scored = [...diverse, ...rest];
  }

  const strongLocalMatches = raw ? scored.filter(item => item.score > 0) : scored;
  const localCandidates = strongLocalMatches.length > 0 ? strongLocalMatches : scored;

  let liveItems = [];
  let liveError = null;
  const wantMuseum = normSource === 'museum' || normSource === 'met' || (normSource === 'all' && !live);
  const wantWiki = normSource === 'wikimedia' || (live && normSource !== 'museum' && normSource !== 'met') || normSource === 'all';

  if (raw && (wantMuseum || wantWiki)) {
    const errors = [];
    if (wantMuseum) {
      try {
        const museumHits = await searchMuseumArt(raw, {
          count: safeCount,
          fetchImpl,
          timeoutMs: Math.max(timeoutMs, 10000),
        });
        liveItems.push(...museumHits);
      } catch (err) {
        errors.push(`museum: ${err?.message || String(err)}`);
      }
    }
    if (wantWiki && normSource !== 'museum' && normSource !== 'met') {
      try {
        const wikiHits = await searchWikimediaCommons(raw, {
          count: safeCount,
          orientation: normOrient,
          fetchImpl,
          timeoutMs,
        });
        liveItems.push(...wikiHits);
      } catch (err) {
        errors.push(`wikimedia: ${err?.message || String(err)}`);
      }
    }
    if (errors.length) liveError = errors.join('; ');
  }

  let finalItems;
  if (normSource === 'museum' || normSource === 'met' || normSource === 'wikimedia') {
    finalItems = liveItems.slice(0, safeCount);
  } else if ((live || normSource === 'all') && liveItems.length > 0) {
    if (strongLocalMatches.length === 0) {
      finalItems = [...liveItems, ...localCandidates].slice(0, safeCount);
    } else {
      const liveQuota = Math.min(liveItems.length, Math.max(1, Math.ceil(safeCount / 2)));
      const localQuota = Math.max(0, safeCount - liveQuota);
      finalItems = [...localCandidates.slice(0, localQuota), ...liveItems.slice(0, liveQuota)].slice(0, safeCount);
    }
  } else {
    finalItems = localCandidates.slice(0, safeCount);
  }

  return {
    ok: true,
    query: String(queryOrTrade || ''),
    matchedTrades,
    tone: normTone || null,
    orientation: normOrient || null,
    kind: normKind || null,
    source: normSource,
    live: Boolean(live || normSource === 'museum' || normSource === 'met' || normSource === 'wikimedia' || normSource === 'all'),
    apiBase: base,
    totalMatched: strongLocalMatches.length + liveItems.length,
    liveCount: liveItems.length,
    liveError,
    items: finalItems,
  };
}

// ============================================================================
// Media Download, Validation & Attribution Credits
// ============================================================================

function extFromContentType(contentType, fallbackPath = '') {
  const ct = String(contentType || '').toLowerCase().split(';')[0].trim();
  if (ct === 'image/png') return '.png';
  if (ct === 'image/webp') return '.webp';
  if (ct === 'image/avif') return '.avif';
  if (ct === 'image/jpeg' || ct === 'image/jpg') return '.jpg';
  const ext = path.extname(String(fallbackPath || '')).toLowerCase();
  return ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? (ext === '.jpeg' ? '.jpg' : ext) : '.jpg';
}

function buildImgSnippet(relPath, item, lang = 'zh') {
  const altText = (lang === 'en' ? item.alt?.en || item.alt?.zh : item.alt?.zh || item.alt?.en) || item.id;
  const dims =
    item.width && item.height ? ` width="${Number(item.width)}" height="${Number(item.height)}"` : '';
  return `<img src="${escapeHtml(relPath)}" alt="${escapeHtml(altText)}"${dims} loading="lazy" decoding="async" />`;
}

/**
 * Read `.nibbo/media-credits.json` from `cwd`.
 */
export async function readMediaCredits(cwd = process.cwd()) {
  const creditsPath = path.join(cwd, MEDIA_CREDITS_REL);
  try {
    const raw = JSON.parse(await readFile(creditsPath, 'utf8'));
    const items = Array.isArray(raw?.items) ? raw.items : Array.isArray(raw) ? raw : [];
    return { exists: true, creditsPath, items };
  } catch {
    return { exists: false, creditsPath, items: [] };
  }
}

async function upsertMediaCredits(cwd, newEntries) {
  const { creditsPath, items: existing } = await readMediaCredits(cwd);
  const byKey = new Map();
  for (const item of existing) {
    if (item && (item.relPath || item.id)) {
      byKey.set(item.relPath || item.id, item);
    }
  }
  for (const item of newEntries) {
    byKey.set(item.relPath || item.id, item);
  }
  const merged = [...byKey.values()];
  await mkdir(path.dirname(creditsPath), { recursive: true });
  await writeFile(
    creditsPath,
    JSON.stringify(
      {
        schema: 'nibbo.media-credits/v1',
        updatedAt: new Date().toISOString(),
        items: merged,
      },
      null,
      2
    ) + '\n',
    'utf8'
  );
  return { creditsPath, items: merged };
}

/**
 * Download verified commercial-safe images locally into `outDir`, validate HTTP 200 +
 * `Content-Type: image/*` (non-SVG) + byte size (5 KB < size < 2 MB), update
 * `.nibbo/media-credits.json`, and emit ready-to-paste `<img>` snippets.
 */
export async function fetchMedia(
  queryOrTrade,
  {
    outDir = 'assets/photos',
    count = 3,
    tone = '',
    orientation = '',
    kind = '',
    source = '',
    live = false,
    cwd = process.cwd(),
    lang = 'zh',
    apiBase = process.env.NIBBO_API_BASE || DEFAULT_API_BASE,
    fetchImpl = globalThis.fetch,
    timeoutMs = 15000,
  } = {}
) {
  const safeCount = Math.max(1, Math.min(20, Number(count) || 3));
  const resolvedOutDir = path.isAbsolute(outDir) ? outDir : path.resolve(cwd, outDir);

  const searchRes = await searchMedia(queryOrTrade, {
    count: Math.max(safeCount * 2, safeCount + 4),
    tone,
    orientation,
    kind,
    source,
    live,
    apiBase,
    fetchImpl,
    timeoutMs,
  });

  await mkdir(resolvedOutDir, { recursive: true });

  const saved = [];
  const failed = [];
  const creditRecords = [];

  for (const item of searchRes.items) {
    if (saved.length >= safeCount) break;
    try {
      const res = await fetchWithTimeout(
        fetchImpl,
        item.url,
        { headers: { 'User-Agent': USER_AGENT } },
        timeoutMs
      );
      if (res.status !== 200) {
        failed.push({ id: item.id, url: item.url, reason: `HTTP ${res.status} (expected 200)` });
        continue;
      }

      const contentType = String(res.headers?.get?.('content-type') || '').toLowerCase();
      if (!contentType.startsWith('image/') || contentType.includes('svg')) {
        failed.push({
          id: item.id,
          url: item.url,
          reason: `Invalid Content-Type "${contentType || 'missing'}" (expected raster image/*)`,
        });
        continue;
      }

      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length <= MIN_IMAGE_BYTES) {
        failed.push({
          id: item.id,
          url: item.url,
          reason: `File too small (${buf.length} B <= ${MIN_IMAGE_BYTES} B)`,
        });
        continue;
      }
      if (buf.length >= MAX_IMAGE_BYTES) {
        failed.push({
          id: item.id,
          url: item.url,
          reason: `File too large (${buf.length} B >= ${MAX_IMAGE_BYTES} B)`,
        });
        continue;
      }

      const cleanId = sanitizeSlug(item.id) || `photo-${saved.length + 1}`;
      const ext = extFromContentType(contentType, item.path || item.url);
      const filename = `${cleanId}${ext}`;
      const filePath = path.join(resolvedOutDir, filename);
      await writeFile(filePath, buf);

      const relPath = toPosixRel(cwd, filePath);
      const html = buildImgSnippet(relPath, item, lang);

      saved.push({
        id: item.id,
        filename,
        filePath,
        relPath,
        url: item.url,
        bytes: buf.length,
        contentType: contentType.split(';')[0].trim(),
        width: item.width,
        height: item.height,
        tone: item.tone,
        orientation: item.orientation,
        source: item.source,
        license: item.license,
        credit: item.credit,
        creditUrl: item.creditUrl || null,
        alt: item.alt,
        html,
      });

      creditRecords.push({
        id: item.id,
        filename,
        relPath,
        source: item.source,
        credit: item.credit,
        license: item.license,
        creditUrl: item.creditUrl || null,
        url: item.url,
        fetchedAt: new Date().toISOString(),
      });
    } catch (err) {
      failed.push({ id: item.id, url: item.url, reason: err?.message || String(err) });
    }
  }

  let creditsPath = path.join(cwd, MEDIA_CREDITS_REL);
  if (creditRecords.length > 0) {
    const updated = await upsertMediaCredits(cwd, creditRecords);
    creditsPath = updated.creditsPath;
  }

  return {
    ok: saved.length > 0,
    query: String(queryOrTrade || ''),
    matchedTrades: searchRes.matchedTrades,
    outDir: resolvedOutDir,
    creditsPath,
    saved,
    failed,
    snippets: saved.map(s => s.html),
  };
}

/**
 * Read `.nibbo/media-credits.json` and emit a clean single-line expandable footer credit line.
 */
export async function formatMediaCredits(
  cwd = process.cwd(),
  { format = 'html' } = {}
) {
  const { items } = await readMediaCredits(cwd);
  if (!items.length) return '';

  const fmt = String(format || 'html').toLowerCase();

  if (fmt === 'markdown' || fmt === 'md') {
    const parts = items.map(item => {
      const label = item.filename || item.id;
      const credit = item.credit || 'Nibbo Studio Library';
      const license = item.license || 'Commercial-Safe';
      const linked = item.creditUrl ? `[\`${label}\`](${item.creditUrl})` : `\`${label}\``;
      return `${linked} — ${credit} (${license})`;
    });
    return `Image credits: ${parts.join(' · ')}`;
  }

  if (fmt === 'text' || fmt === 'txt') {
    const parts = items.map(item => {
      const label = item.filename || item.id;
      const credit = item.credit || 'Nibbo Studio Library';
      const license = item.license || 'Commercial-Safe';
      return `${label} — ${credit} (${license})`;
    });
    return `Image credits: ${parts.join('; ')}`;
  }

  // Default: single-line expandable HTML `<details>` footer block
  const parts = items.map(item => {
    const label = escapeHtml(item.filename || item.id);
    const credit = escapeHtml(item.credit || 'Nibbo Studio Library');
    const license = escapeHtml(item.license || 'Commercial-Safe');
    const nameHtml = item.creditUrl
      ? `<a href="${escapeHtml(item.creditUrl)}" target="_blank" rel="noopener noreferrer">${label}</a>`
      : label;
    return `<span>${nameHtml} — ${credit} (${license})</span>`;
  });
  return `<details class="nibbo-media-credits"><summary>Image credits (${items.length})</summary> ${parts.join(' · ')}</details>`;
}

// ============================================================================
// Real Brand & UI SVG Icons (`fetchIcons` & `scanAndFetchIcons`)
// ============================================================================

/**
 * Resolve an icon name/alias into a canonical spec with CDN URL & optional brand hex.
 * `style`: `'auto'` (checks curated brands & UI; `'x'` resolves to UI close icon),
 * `'brand'` (forces Simple Icons; `'x'` resolves to X/Twitter brand icon),
 * `'ui'` (forces Lucide Static UI icons).
 */
export function resolveIconSpec(rawName, { style = 'auto' } = {}) {
  const normalized = String(rawName || '').trim().toLowerCase();
  if (!normalized) return null;

  const mode = ['auto', 'brand', 'ui'].includes(String(style).toLowerCase())
    ? String(style).toLowerCase()
    : 'auto';

  // Explicit disambiguation for "x" (UI close icon in auto/ui; X/Twitter brand in brand mode)
  if (normalized === 'x' && mode === 'brand') {
    return {
      requested: rawName,
      slug: 'x',
      cdnSlug: 'x',
      type: 'brand',
      brandHex: '#000000',
      url: `${SIMPLE_ICONS_CDN}/x.svg`,
      offlineSvg: null,
    };
  }

  if (mode !== 'ui') {
    const brand = BRAND_ALIAS_INDEX.get(normalized);
    if (brand) {
      return {
        requested: rawName,
        slug: brand.slug,
        cdnSlug: brand.cdnSlug,
        type: 'brand',
        brandHex: brand.hex,
        url: `${SIMPLE_ICONS_CDN}/${brand.cdnSlug}.svg`,
        offlineSvg: null,
      };
    }
  }

  if (mode !== 'brand') {
    const ui = UI_ALIAS_INDEX.get(normalized);
    if (ui) {
      return {
        requested: rawName,
        slug: ui.slug,
        cdnSlug: ui.cdnSlug,
        type: 'ui',
        brandHex: null,
        url: `${LUCIDE_CDN}/${ui.cdnSlug}.svg`,
        offlineSvg: OFFLINE_UI_SVGS[ui.slug] || null,
      };
    }
  }

  // Fallback for arbitrary valid slug names not pre-registered
  const safeSlug = sanitizeSlug(normalized);
  if (!safeSlug || !/^[a-z0-9][a-z0-9-]*$/.test(safeSlug)) return null;

  if (mode === 'brand') {
    return {
      requested: rawName,
      slug: safeSlug,
      cdnSlug: safeSlug,
      type: 'brand',
      brandHex: null,
      url: `${SIMPLE_ICONS_CDN}/${safeSlug}.svg`,
      offlineSvg: null,
    };
  }

  return {
    requested: rawName,
    slug: safeSlug,
    cdnSlug: safeSlug,
    type: 'ui',
    brandHex: null,
    url: `${LUCIDE_CDN}/${safeSlug}.svg`,
    offlineSvg: OFFLINE_UI_SVGS[safeSlug] || null,
  };
}

/**
 * Validate and defensively sanitize an SVG string (strips `<script>`, `<foreignObject>`,
 * inline `on*=` handlers, and `javascript:` URIs) and optionally applies a brand fill hex.
 */
export function sanitizeSvg(rawSvg, { brandHex = null } = {}) {
  const text = String(rawSvg || '').trim();
  const startIdx = text.search(/<svg\b/i);
  const endIdx = text.toLowerCase().lastIndexOf('</svg>');
  if (startIdx < 0 || endIdx < 0 || endIdx < startIdx) {
    return null;
  }

  let svg = text.slice(startIdx, endIdx + 6);

  // Strip potentially dangerous elements and event handlers defensively
  svg = svg
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<script\b[^>]*\/>/gi, '')
    .replace(/<foreignObject\b[^>]*>[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\s+(?:xlink:)?href\s*=\s*(?:"\s*javascript:[^"]*"|'\s*javascript:[^']*')/gi, '');

  if (!/^<svg\b/i.test(svg) || !/<\/svg>$/i.test(svg)) {
    return null;
  }

  // Apply authentic brand hex fill on Simple Icons when `--color` is enabled
  if (brandHex && /^#[0-9a-fA-F]{3,8}$/.test(brandHex)) {
    svg = svg.replace(/<svg\b([^>]*)>/i, (full, attrs) => {
      if (/\bfill\s*=/i.test(attrs)) {
        return `<svg${attrs.replace(/\bfill\s*=\s*(?:"[^"]*"|'[^']*')/i, `fill="${brandHex}"`)}>`;
      }
      return `<svg${attrs} fill="${brandHex}">`;
    });
  }

  return svg.trim() + '\n';
}

function normalizeIconList(names) {
  const list = Array.isArray(names)
    ? names
    : String(names || '')
        .split(/[\s,;]+/)
        .filter(Boolean);
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const clean = String(item || '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

/**
 * Fetch clean brand (Simple Icons) and UI (Lucide) SVG icons locally into `outDir`.
 * Includes offline fallbacks for core UI icons so tests & offline mode never break.
 */
export async function fetchIcons(
  names,
  {
    outDir = 'assets/icons',
    style = 'auto',
    color = false,
    cwd = process.cwd(),
    overwrite = true,
    fetchImpl = globalThis.fetch,
    timeoutMs = 8000,
  } = {}
) {
  const list = normalizeIconList(names);
  const resolvedOutDir = path.isAbsolute(outDir) ? outDir : path.resolve(cwd, outDir);
  await mkdir(resolvedOutDir, { recursive: true });

  const downloaded = [];
  const skipped = [];
  const failed = [];
  const seenSlugs = new Set();

  for (const rawName of list) {
    const spec = resolveIconSpec(rawName, { style });
    if (!spec) {
      failed.push({ name: rawName, slug: null, url: null, reason: 'Invalid icon name' });
      continue;
    }
    if (seenSlugs.has(spec.slug)) continue;
    seenSlugs.add(spec.slug);

    const filename = `${spec.slug}.svg`;
    const filePath = path.join(resolvedOutDir, filename);
    const relPath = toPosixRel(cwd, filePath);

    if (!overwrite && (await fileExists(filePath))) {
      const existingText = await readFile(filePath, 'utf8').catch(() => '');
      if (/<svg\b/i.test(existingText) && /<\/svg>/i.test(existingText)) {
        skipped.push({
          name: rawName,
          slug: spec.slug,
          type: spec.type,
          filePath,
          relPath,
          reason: 'already-exists',
        });
        continue;
      }
    }

    const brandHex = color && spec.type === 'brand' ? spec.brandHex : null;
    let svgContent = null;
    let source = null;
    let lastReason = '';

    if (typeof fetchImpl === 'function') {
      try {
        const res = await fetchWithTimeout(
          fetchImpl,
          spec.url,
          { headers: { Accept: 'image/svg+xml, text/plain;q=0.9', 'User-Agent': USER_AGENT } },
          timeoutMs
        );
        if (res.ok) {
          const text = await res.text();
          const cleaned = sanitizeSvg(text, { brandHex });
          if (cleaned) {
            svgContent = cleaned;
            source = spec.type === 'brand' ? 'simple-icons' : 'lucide';
          } else {
            lastReason = 'Response payload is not valid SVG';
          }
        } else {
          lastReason = `CDN HTTP ${res.status}`;
        }
      } catch (err) {
        lastReason = err?.message || String(err);
      }
    } else {
      lastReason = 'No fetch implementation provided';
    }

    if (!svgContent && spec.offlineSvg) {
      svgContent = sanitizeSvg(spec.offlineSvg);
      source = 'offline-fallback';
    }

    if (!svgContent) {
      failed.push({
        name: rawName,
        slug: spec.slug,
        url: spec.url,
        reason: lastReason || 'Unable to fetch SVG',
      });
      continue;
    }

    await writeFile(filePath, svgContent, 'utf8');
    downloaded.push({
      name: rawName,
      slug: spec.slug,
      cdnSlug: spec.cdnSlug,
      type: spec.type,
      filePath,
      relPath,
      url: spec.url,
      source,
      brandColor: brandHex,
      bytes: Buffer.byteLength(svgContent, 'utf8'),
    });
  }

  return {
    ok: failed.length === 0 && (downloaded.length > 0 || skipped.length > 0 || list.length === 0),
    outDir: resolvedOutDir,
    downloaded,
    skipped,
    failed,
  };
}

async function collectScanFiles(targetAbs) {
  const st = await stat(targetAbs);
  if (st.isFile()) return [targetAbs];
  if (!st.isDirectory()) return [];

  const files = [];
  async function walk(dir) {
    const entries = await readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (SKIP_SCAN_DIRS.has(entry.name)) continue;
        await walk(path.join(dir, entry.name));
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (SCANNABLE_EXTS.has(ext)) {
          files.push(path.join(dir, entry.name));
        }
      }
    }
  }
  await walk(targetAbs);
  files.sort();
  return files;
}

const ICON_ATTR_RE = /\bdata-(?:nibbo-)?icon\s*=\s*(?:"([^"]+)"|'([^']+)')/gi;

/**
 * Scan an HTML/JSX/TSX/Vue/Svelte file or directory for `data-nibbo-icon="<name>"`
 * or `data-icon="<name>"` attributes, deduplicate names, and fetch every missing SVG.
 */
export async function scanAndFetchIcons(
  targetPath,
  {
    outDir = 'assets/icons',
    style = 'auto',
    color = false,
    cwd = process.cwd(),
    fetchImpl = globalThis.fetch,
    timeoutMs = 8000,
  } = {}
) {
  const resolvedTarget = path.isAbsolute(targetPath) ? targetPath : path.resolve(cwd, targetPath);
  const resolvedOutDir = path.isAbsolute(outDir) ? outDir : path.resolve(cwd, outDir);

  const scannedFiles = await collectScanFiles(resolvedTarget);
  const foundSet = new Set();
  const found = [];

  for (const file of scannedFiles) {
    const text = await readFile(file, 'utf8');
    ICON_ATTR_RE.lastIndex = 0;
    let m;
    while ((m = ICON_ATTR_RE.exec(text)) !== null) {
      const name = (m[1] || m[2] || '').trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (!foundSet.has(key)) {
        foundSet.add(key);
        found.push(name);
      }
    }
  }

  if (found.length === 0) {
    return {
      ok: true,
      targetPath: resolvedTarget,
      outDir: resolvedOutDir,
      scannedFiles,
      found: [],
      downloaded: [],
      skipped: [],
      failed: [],
    };
  }

  const fetchRes = await fetchIcons(found, {
    outDir: resolvedOutDir,
    style,
    color,
    cwd,
    overwrite: false,
    fetchImpl,
    timeoutMs,
  });

  return {
    ok: fetchRes.ok,
    targetPath: resolvedTarget,
    outDir: resolvedOutDir,
    scannedFiles,
    found,
    downloaded: fetchRes.downloaded,
    skipped: fetchRes.skipped,
    failed: fetchRes.failed,
  };
}

// ============================================================================
// Human-Readable CLI Formatters
// ============================================================================

export function formatMediaSearchReport(result, { lang = 'zh' } = {}) {
  const zh = lang !== 'en';
  const lines = [];
  const header = zh
    ? `Nibbo Media 检索「${result.query || '全部'}」· 命中 ${result.items.length} 条${result.live ? '（含 Wikimedia 实时检索）' : ''}`
    : `Nibbo Media search "${result.query || 'all'}" · ${result.items.length} result(s)${result.live ? ' (+ Wikimedia live)' : ''}`;
  lines.push(header);
  if (result.matchedTrades?.length) {
    lines.push((zh ? '  匹配行业：' : '  Matched trades: ') + result.matchedTrades.join(', '));
  }
  if (result.liveError) {
    lines.push((zh ? '  实时检索降级：' : '  Live fallback warning: ') + result.liveError);
  }
  lines.push('');
  for (const item of result.items) {
    const alt = zh ? item.alt?.zh || item.alt?.en : item.alt?.en || item.alt?.zh;
    lines.push(`  • ${item.id}  [${item.tone} · ${item.orientation} · ${item.width}x${item.height} · ${item.source}]`);
    lines.push(`    ${alt}`);
    lines.push(`    ${item.url}`);
    lines.push(`    ${item.credit} (${item.license})`);
  }
  return lines.join('\n');
}

export function formatMediaFetchReport(result, { lang = 'zh' } = {}) {
  const zh = lang !== 'en';
  const lines = [];
  lines.push(
    zh
      ? `Nibbo Media 已下载 ${result.saved.length} 张素材到 ${result.outDir}`
      : `Nibbo Media downloaded ${result.saved.length} asset(s) to ${result.outDir}`
  );
  for (const item of result.saved) {
    const kb = (item.bytes / 1024).toFixed(1);
    lines.push(`  ✓ ${item.relPath} (${kb} KB, ${item.width}x${item.height})`);
    lines.push(`    ${item.html}`);
  }
  if (result.failed.length > 0) {
    lines.push(zh ? `  跳过/失败 ${result.failed.length} 项：` : `  Skipped/failed (${result.failed.length}):`);
    for (const f of result.failed) {
      lines.push(`    × ${f.id}: ${f.reason}`);
    }
  }
  if (result.saved.length > 0) {
    lines.push(
      zh
        ? `  署名清单已更新：${result.creditsPath}（运行 nibbo media credits 输出页脚署名）`
        : `  Credits updated: ${result.creditsPath} (run "nibbo media credits" for footer attribution)`
    );
  }
  return lines.join('\n');
}

export function formatIconsReport(result, { lang = 'zh' } = {}) {
  const zh = lang !== 'en';
  const lines = [];
  if (Array.isArray(result.found)) {
    lines.push(
      zh
        ? `Nibbo Icons 扫描 ${result.scannedFiles.length} 个文件，发现 ${result.found.length} 个图标标记`
        : `Nibbo Icons scanned ${result.scannedFiles.length} file(s), found ${result.found.length} icon reference(s)`
    );
  }
  lines.push(
    zh
      ? `输出目录：${result.outDir} · 新增 ${result.downloaded.length} · 已跳过 ${result.skipped.length} · 失败 ${result.failed.length}`
      : `Output: ${result.outDir} · downloaded ${result.downloaded.length} · skipped ${result.skipped.length} · failed ${result.failed.length}`
  );
  for (const d of result.downloaded) {
    lines.push(`  ✓ ${d.relPath} [${d.source}${d.brandColor ? ` ${d.brandColor}` : ''}]`);
  }
  for (const s of result.skipped) {
    lines.push(`  - ${s.relPath} (${zh ? '本地已存在' : 'already exists'})`);
  }
  for (const f of result.failed) {
    lines.push(`  × ${f.name}: ${f.reason}`);
  }
  return lines.join('\n');
}

/**
 * Optional local utility (`nibbo media cutout <in> <out>`) for the specific case when a user
 * chooses to float a solid-backdrop object cleanly on screen without a rectangular box.
 * Zero external npm dependencies: runs border flood-fill + anti-halo fringe cleanup in headless Chrome Canvas.
 */
export async function cutoutImage(
  inputPath,
  outputPath,
  {
    cwd = process.cwd(),
    tolerance = 36,
    choke = 1,
    chromePath = '',
  } = {}
) {
  const inAbs = path.isAbsolute(inputPath) ? inputPath : path.resolve(cwd, inputPath);
  const outAbs = path.isAbsolute(outputPath) ? outputPath : path.resolve(cwd, outputPath);
  const chrome = findChromeBinary(chromePath || undefined);
  if (!chrome) {
    throw new Error('No headless Chrome/Chromium binary found for `nibbo media cutout` (set CHROME_PATH).');
  }
  const rawBuf = await readFile(inAbs);
  const inExt = path.extname(inAbs).toLowerCase();
  const inMime = inExt === '.png' ? 'image/png' : inExt === '.webp' ? 'image/webp' : 'image/jpeg';
  const outExt = path.extname(outAbs).toLowerCase();
  const outMime = outExt === '.png' ? 'image/png' : 'image/webp';
  const dataUri = `data:${inMime};base64,${rawBuf.toString('base64')}`;

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nibbo-cutout-'));
  const proc = spawn(
    chrome,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] }
  );

  let ws = null;
  try {
    let stderrBuf = '';
    const wsUrl = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Chrome launch timeout')), 15000);
      const onData = c => {
        stderrBuf += c.toString('utf8');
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
        reject(new Error(`Chrome exited (${code})`));
      });
    });

    const port = Number(new URL(wsUrl).port);
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const target = targets.find(t => t.type === 'page' && t.webSocketDebuggerUrl) || targets[0];
    ws = new MinimalWebSocket(target.webSocketDebuggerUrl);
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

    await send('Runtime.enable');
    const expr = `(async () => {
      const img = new Image();
      img.src = ${JSON.stringify(dataUri)};
      await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('Image load failed')); });
      const w = img.naturalWidth, h = img.naturalHeight;
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      const ctx = cv.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const idata = ctx.getImageData(0, 0, w, h);
      const d = idata.data;
      // Estimate backdrop RGB from 4 corners
      const pts = [[2,2],[w-3,2],[2,h-3],[w-3,h-3]];
      let br=0, bg=0, bb=0;
      for (const [x,y] of pts) {
        const i = (y * w + x) * 4;
        br += d[i]; bg += d[i+1]; bb += d[i+2];
      }
      br /= 4; bg /= 4; bb /= 4;
      const tol = ${Number(tolerance) || 36};
      const dist = idx => Math.hypot(d[idx]-br, d[idx+1]-bg, d[idx+2]-bb);
      const visited = new Uint8Array(w * h);
      const q = new Int32Array(w * h);
      let head = 0, tail = 0;
      const push = (x, y) => {
        const p = y * w + x;
        if (visited[p]) return;
        if (dist(p * 4) <= tol) { visited[p] = 1; q[tail++] = p; }
      };
      for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
      for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
      while (head < tail) {
        const p = q[head++];
        const x = p % w, y = (p - x) / w;
        if (x > 0) push(x - 1, y);
        if (x + 1 < w) push(x + 1, y);
        if (y > 0) push(x, y - 1);
        if (y + 1 < h) push(x, y + 1);
      }
      // Clear background + soft edge choke to avoid bright halo
      const alpha = new Uint8Array(w * h);
      for (let p = 0; p < w * h; p++) alpha[p] = visited[p] ? 0 : 255;
      const chokePx = ${Math.max(0, Math.min(3, Number(choke) || 1))};
      for (let iter = 0; iter < chokePx; iter++) {
        const next = alpha.slice();
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const p = y * w + x;
            if (alpha[p] === 0) continue;
            if (alpha[p-1]===0 || alpha[p+1]===0 || alpha[p-w]===0 || alpha[p+w]===0) {
              const dd = dist(p * 4);
              next[p] = dd < tol * 2.1 ? 0 : 185;
            }
          }
        }
        alpha.set(next);
      }
      let minX = w, minY = h, maxX = 0, maxY = 0;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const p = y * w + x;
          d[p * 4 + 3] = alpha[p];
          if (alpha[p] > 16) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      ctx.putImageData(idata, 0, 0);
      if (maxX <= minX || maxY <= minY) { minX = 0; minY = 0; maxX = w - 1; maxY = h - 1; }
      const pad = 8;
      const cx = Math.max(0, minX - pad), cy = Math.max(0, minY - pad);
      const cw = Math.min(w - cx, maxX - minX + 1 + pad * 2);
      const ch = Math.min(h - cy, maxY - minY + 1 + pad * 2);
      const outCv = document.createElement('canvas');
      outCv.width = cw; outCv.height = ch;
      outCv.getContext('2d').drawImage(cv, cx, cy, cw, ch, 0, 0, cw, ch);
      return { width: cw, height: ch, dataUrl: outCv.toDataURL(${JSON.stringify(outMime)}, 0.92) };
    })()`;

    const evalRes = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (evalRes.exceptionDetails) {
      throw new Error(evalRes.exceptionDetails.text || 'Cutout evaluation error');
    }
    const val = evalRes.result?.value;
    if (!val?.dataUrl) throw new Error('Failed to encode cutout image');
    const b64 = val.dataUrl.split(',')[1];
    const outBuf = Buffer.from(b64, 'base64');
    await mkdir(path.dirname(outAbs), { recursive: true });
    await writeFile(outAbs, outBuf);
    return {
      ok: true,
      inputPath: inAbs,
      outputPath: outAbs,
      relOut: path.relative(cwd, outAbs) || outAbs,
      width: val.width,
      height: val.height,
      bytes: outBuf.length,
    };
  } finally {
    try { ws?.close(); } catch {}
    try { proc.kill('SIGKILL'); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}
