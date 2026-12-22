// Smart Bilingual Style Recommendation Engine + Flow Draft Handoff (`packages/cli/lib/recommend.mjs`)
// Works 100% locally on the live-synced `catalog.json` (zero LLM API dependency, zero cloud cost)
// AND lets external AI Agents (Claude Code / Cursor / Codex) write tailored `.nibbo/flow-draft.json` pre-fills!
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { resolveSiteOrigin, resolveSystemUrls } from './catalog.mjs';
import { matchTrades, matchesTerm } from './deal.mjs';
import { LOOK_FIT, TOPIC_FIT, TRADE_FIT } from './style-fit.mjs';

const DRAFT_REL = path.join('.nibbo', 'flow-draft.json');

const DARK_HINTS = ['深色', '暗黑', '暗房', '夜', '黑金', '硬核', '科技感', '电影感', 'dark', 'dark mode', 'noir', 'obsidian', 'night', 'cinematic', 'cyberpunk', 'neon'];
const LIGHT_HINTS = ['浅色', '白底', '清爽', '暖白', '纸感', '明亮', '日光', '温柔', '奶油', 'light', 'white', 'bright', 'warm', 'paper', 'sunlit', 'clean', 'cream'];
const WEB_HINTS = ['官网', '网站', '独立站', '落地页', '主页', '品牌站', '宣传页', '活动页', 'web', 'website', 'landing', 'landing page', 'homepage', 'site'];
const APP_HINTS = ['app', '手机', '移动端', '小程序', 'ios', 'android', '客户端', 'mobile', 'phone', 'native'];

// Trades broad enough to sit on top of any business ("宠物独立站", "coffee brand"). They only count
// as a real match when nothing more specific was said.
const GENERIC_TRADES = new Set(['saas', 'dtc', 'agency', 'hardware', 'events']);
// Everyday words that happen to be trade aliases. Useful as a hint, not as proof.
const AMBIGUOUS_ALIASES = new Set([
  'brand', 'platform', 'media', 'stage', 'stay', 'press', 'launch', 'watch', 'device', 'training', 'creative', 'studio',
  'print', 'art', 'arts', 'learning', 'health', 'token', 'vault', 'forum', 'instrument', 'sound', 'film', 'energy', 'cloud',
  'productivity', 'industrial', 'mobility', 'spatial', 'landscape', 'nutrition',
  '空间', '活动', '创意', '艺术', '健康', '营养', '效率工具', '软件', '工作室', '学习', '媒体', '科技',
]);
// Catalog keywords shared by many exhibits, or plain words that say nothing about the business.
const GENERIC_KEYWORDS = new Set([
  'website', '官网', '网站', 'landing page', 'app', 'mobile', 'ios', '手机', '移动端', '小程序', 'design.md', '经典品牌', '免费',
  'brand', 'saas', 'creative', 'hardware', 'finance', 'life', 'media', 'travel', 'website design', '硬件', '工业', '订阅', '社区',
  '竞赛', '力量', '恢复', '轨迹', '装备', '运动', '节日', '消费服务', '设计系统', 'can', 'pop', 'care', 'home', 'service', 'friendly', 'craft',
  'sport', 'edge', 'cloud', 'api', 'ai', 'gift', 'promo', '3d', 'industrial', 'audio', 'dog', 'cat',
]);

const OWN_WEIGHTS = [20, 17, 15, 13, 12, 11];
const NEAR_WEIGHTS = [9, 8, 7, 6, 5];
const TOPIC_BOOST = 1.35;
const LOOK_SCALE = 0.6;

const TABLE_IDS = new Set(
  [...Object.values(TRADE_FIT), ...TOPIC_FIT, ...LOOK_FIT].flatMap(f => [...f.own, ...f.near, ...f.also])
);

function normalizeQuery(q = '') {
  return String(q || '').trim().toLowerCase();
}

// "不要做成 SaaS 那种" / "not another SaaS page" must not count as asking for SaaS.
function dropRejected(q) {
  return q
    .replace(/(不要|不想|避免|拒绝|讨厌|不喜欢|(?<!特)别(?:做|用|像|太|搞))[^，。,.;；、！!？?\n]{0,16}/g, ' ')
    .replace(/\b(?:not|avoid|without|hate|don't want|no)\s+[^,.;!?\n]{1,24}/g, ' ');
}

const hitTerm = (q, terms) => terms.find(t => matchesTerm(q, t));

export function inferPreferredKind(query = '', explicitKind = 'all') {
  if (explicitKind === 'web' || explicitKind === 'app') return explicitKind;
  const q = normalizeQuery(query);
  if (!q) return 'all';
  const hasWeb = Boolean(hitTerm(q, WEB_HINTS));
  const hasApp = Boolean(hitTerm(q, APP_HINTS));
  if (hasWeb && !hasApp) return 'web';
  if (hasApp && !hasWeb) return 'app';
  return 'all';
}

/** Everything the query says about business and look, resolved against the shared fit tables. */
function readSignals(q) {
  const topics = [];
  let rest = q;
  for (const t of TOPIC_FIT) {
    const term = hitTerm(rest, t.terms);
    if (!term) continue;
    topics.push({ fit: t, term, scale: TOPIC_BOOST, countsAsOwn: true, business: true });
    // Consumed, so "AI 视频" is a video tool and does not also count as a generic AI product.
    rest = rest.split(term).join(' | ');
  }
  const tradeHits = matchTrades(rest);
  const isSpecific = h => !GENERIC_TRADES.has(h.trade) && !AMBIGUOUS_ALIASES.has(h.alias);
  const hasSpecific = topics.length > 0 || tradeHits.some(isSpecific);
  const trades = tradeHits
    .filter(h => TRADE_FIT[h.trade])
    .map(h => {
      const solid = isSpecific(h) || (!hasSpecific && !AMBIGUOUS_ALIASES.has(h.alias));
      return { fit: TRADE_FIT[h.trade], term: h.alias, scale: solid ? 1 : 0.5, countsAsOwn: solid, business: true };
    });
  const looks = [];
  for (const l of LOOK_FIT) {
    const term = hitTerm(q, l.terms);
    if (term) looks.push({ fit: l, term, scale: LOOK_SCALE, countsAsOwn: false, business: false });
  }
  return [...topics, ...trades, ...looks];
}

function weightFor(signal, id) {
  const { fit, scale, countsAsOwn } = signal;
  const ownIdx = fit.own.indexOf(id);
  if (ownIdx >= 0 && countsAsOwn) return { own: true, points: OWN_WEIGHTS[Math.min(ownIdx, OWN_WEIGHTS.length - 1)] * scale };
  const nearIdx = [...(countsAsOwn ? [] : fit.own), ...fit.near].indexOf(id);
  if (nearIdx >= 0) return { own: false, points: NEAR_WEIGHTS[Math.min(nearIdx, NEAR_WEIGHTS.length - 1)] * scale };
  return null;
}

function keywordHits(sys, q) {
  const skip = String(sys.category || '').toLowerCase();
  const hits = [];
  for (const kw of sys.keywords || []) {
    const k = String(kw).toLowerCase();
    if (k.length < 2 || k === skip || GENERIC_KEYWORDS.has(k)) continue;
    if (k !== sys.id && matchesTerm(q, k)) hits.push(kw);
  }
  return hits;
}

function buildNote(match, total, signals) {
  const topic = signals.find(s => s.business) || signals[0];
  if (match === 'weak') {
    return topic?.business
      ? {
          zh: `${total} 套里没有专为「${topic.fit.zh}」做的。下面几套只借版式，颜色、主图和文案要按你的品牌重做。`,
          en: `None of the ${total} systems was built for ${topic.fit.en}. Borrow the layout from these; redo the colour, main image and copy for your own brand.`,
        }
      : {
          zh: '只看出了你喜欢的感觉，还不知道你卖什么。补一句「卖什么、给谁」，结果会准很多。',
          en: 'This only tells us the look you like. Add what you sell and who it is for to get a proper match.',
        };
  }
  if (match === 'none') {
    return {
      zh: `${total} 套里没有对得上的，这次不推荐。可以补一句「卖什么、给谁、想要什么感觉」再试；也可以直接从你自己的品牌做起：写好 story.md 和 taste.md，出一张专属主图，再用 anchor lock 从图里取色。`,
      en: `None of the ${total} systems fits, so nothing is recommended. Try again with what you sell, who it is for and how it should feel, or start from your own brand: write story.md and taste.md, make one main image, then run anchor lock to take the colours from it.`,
    };
  }
  return null;
}

/**
 * Rank live systems for a brief, entirely offline.
 *
 * `match` tells the caller how far to trust the ranking:
 *   strong  the first pick was built for this kind of business
 *   weak    nothing was built for it; the picks are only worth borrowing a layout from
 *   none    nothing relates to the brief, `recommendations` is empty
 *   browse  no brief given, picks are just a starting point
 */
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
  const fullQuery = normalizeQuery(query);
  const q = dropRejected(fullQuery).trim();
  const effectiveKind = kind === 'web' || kind === 'app' ? kind : 'all';
  const inferredKind = inferPreferredKind(q, effectiveKind);
  const siteOrigin = resolveSiteOrigin(catalog, apiBase);

  const candidates = (catalog?.systems || []).filter(s => {
    if (s.kind === 'base') return false;
    if (effectiveKind === 'web') return s.kind === 'web';
    if (effectiveKind === 'app') return s.kind === 'app';
    return true;
  });

  const browsing = !fullQuery;
  const wantsDark = Boolean(hitTerm(q, DARK_HINTS));
  const wantsLight = Boolean(hitTerm(q, LIGHT_HINTS));
  const signals = browsing ? [] : readSignals(q);

  const scored = candidates.map((sys, idx) => {
    let score = 0;
    let own = null;
    let near = null;
    const matchedKeywords = [];
    const addKeyword = k => {
      if (!matchedKeywords.includes(k)) matchedKeywords.push(k);
    };

    if (q) {
      const brandName = sys.id.startsWith('brand-') ? sys.id.slice(6) : '';
      if (matchesTerm(q, sys.id) || (brandName && matchesTerm(q, brandName))) {
        score += 40;
        own = { fit: null, term: brandName || sys.id };
        addKeyword(brandName || sys.id);
      }

      for (const signal of signals) {
        const w = weightFor(signal, sys.id);
        if (!w) continue;
        score += w.points;
        addKeyword(signal.term);
        if (w.own) own = own || signal;
        else if (!near || (signal.business && !near.business)) near = signal;
      }

      // A word the tables already scored is not extra evidence.
      const scoredTerms = signals.map(x => x.term);
      const hits = keywordHits(sys, q).filter(k => {
        const kw = String(k).toLowerCase();
        return !TABLE_IDS.has(sys.id) || !scoredTerms.some(t => t.includes(kw) || kw.includes(t));
      });
      if (hits.length) {
        hits.forEach(addKeyword);
        if (TABLE_IDS.has(sys.id)) {
          score += Math.min(12, hits.reduce((n, k) => n + (String(k).length >= 4 ? 6 : 4), 0));
        } else {
          // Exhibits synced after this CLI was released are not in the tables yet; their keywords are the only evidence.
          score += 20 + 8 * (hits.length - 1);
          own = own || { fit: null, term: hits[0] };
        }
      }
    }

    const signal = score;
    if (signal > 0) {
      if (effectiveKind === 'all' && inferredKind !== 'all' && sys.kind === inferredKind) score += 6;
      if (wantsDark && !wantsLight && sys.dark) score += 4;
      if (wantsLight && !wantsDark && !sys.dark) score += 4;
    }
    score += FLAGSHIP_TIEBREAK[sys.id] || (0.4 - idx * 0.005);

    return { sys, score, signal, own, near, matchedKeywords: matchedKeywords.slice(0, 5) };
  });

  const ranked = (browsing ? scored : scored.filter(x => x.signal > 0)).sort((a, b) => b.score - a.score);
  const limit = Math.max(1, Number(top) || 3);
  const picked = pickDiverse(ranked, Math.min(limit, ranked.length), { fixedTone: wantsDark || wantsLight });

  const match = browsing ? 'browse' : !picked.length ? 'none' : picked[0].own ? 'strong' : 'weak';
  const note = buildNote(match, candidates.length, signals);

  const recommendations = picked.map((item, rank) => {
    const s = item.sys;
    const urls = resolveSystemUrls(s, siteOrigin);
    const kindLabelZh = s.kind === 'web' ? '商业网站' : '移动 App';
    const kindLabelEn = s.kind === 'web' ? 'website' : 'mobile app';

    let reasonZh;
    let reasonEn;
    if (item.own?.fit) {
      reasonZh = `按「${item.own.fit.zh}」做的：${s.desc.zh}`;
      reasonEn = `Built for ${item.own.fit.en}: ${s.desc.en}`;
    } else if (item.own) {
      reasonZh = `你提到了「${item.own.term}」：${s.desc.zh}`;
      reasonEn = `You mentioned “${item.own.term}”: ${s.desc.en}`;
    } else if (item.near) {
      reasonZh = item.near.business ? `只借版式：${s.desc.zh}` : `接近「${item.near.fit.zh}」：${s.desc.zh}`;
      reasonEn = item.near.business ? `Layout only: ${s.desc.en}` : `Close to ${item.near.fit.en}: ${s.desc.en}`;
    } else if (item.matchedKeywords.length) {
      reasonZh = `命中关键词（${item.matchedKeywords.slice(0, 3).join(' / ')}）：${s.desc.zh}`;
      reasonEn = `Matched ${item.matchedKeywords.slice(0, 3).join(', ')}: ${s.desc.en}`;
    } else {
      reasonZh = `${kindLabelZh}代表风格：${s.desc.zh}`;
      reasonEn = `A signature ${kindLabelEn}: ${s.desc.en}`;
    }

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
      fit: browsing ? 'browse' : item.own ? 'built-for' : 'borrow',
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
  const flowCommand = [
    'npx -y nibbo-cli@latest flow',
    recIds ? `--recommend "${recIds}"` : '',
    fullQuery ? `--query "${fullQuery.replace(/["\\$`]/g, "'")}"` : '',
    '--once',
  ].filter(Boolean).join(' ');

  return {
    query: String(query || '').trim(),
    kind: effectiveKind,
    inferredKind,
    lang: lang === 'en' ? 'en' : 'zh',
    totalEvaluated: candidates.length,
    catalogRevision: catalog?.revision || null,
    match,
    note,
    recommendations,
    flowCommand,
  };
}

// Orders the shelf when no brief is given and breaks exact ties otherwise.
const FLAGSHIP_TIEBREAK = {
  'forma-saas': 0.95,
  'travertine-stay': 0.9,
  'koma-optics': 0.85,
  'cobalt-fintech': 0.8,
  'loom-social': 0.75,
  'voxa-ai': 0.7,
  'velvet-cafe': 0.65,
  'musee-verre': 0.6,
};

/** Keep #1 as is; for the rest prefer a different category or tone when scores are close. */
function pickDiverse(ranked, limit, { fixedTone = false } = {}) {
  const picked = [];
  const pool = [...ranked];
  while (picked.length < limit && pool.length > 0) {
    if (picked.length === 0) {
      picked.push(pool.shift());
      continue;
    }
    const lead = pool[0].score;
    let bestIdx = 0;
    let bestAdjusted = -Infinity;
    for (let i = 0; i < Math.min(pool.length, 8); i++) {
      const cand = pool[i];
      if (lead - cand.score > 10) break;
      let adjusted = cand.score;
      adjusted -= 2.5 * picked.filter(p => p.sys.category === cand.sys.category).length;
      if (!fixedTone && picked.filter(p => p.sys.dark === cand.sys.dark).length >= 2) adjusted -= 2;
      if (adjusted > bestAdjusted) {
        bestAdjusted = adjusted;
        bestIdx = i;
      }
    }
    picked.push(pool.splice(bestIdx, 1)[0]);
  }
  return picked;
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
