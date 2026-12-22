#!/usr/bin/env node
// Nibbo CLI (`npx nibbo-cli`) — zero-dependency Node ESM client for Nibbo Registry, Skill & MCP
import { mkdir, readFile, writeFile, access, stat } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import readline from 'node:readline/promises';
import { spawn } from 'node:child_process';
import { stdin as input, stdout as output } from 'node:process';
import { checkProject, formatReport } from '../lib/check.mjs';
import { cmdTheme, cmdExport } from '../lib/project.mjs';
import { AGENT_MATRIX, syncAgentRules, formatCompatibilityTable } from '../lib/agents.mjs';
import { buildFeedbackPayload, FEEDBACK_CATEGORY_IDS } from '../lib/feedback.mjs';
import { startPreviewServer } from '../lib/preview.mjs';
import { startFlowServer } from '../lib/flow.mjs';
import { preferOwnerDoc } from '../lib/owner-docs.mjs';
import {
  loadCatalog,
  findSystemInCatalog,
  buildUniversalStyleBundle,
  resolveSiteOrigin,
  resolveSystemUrls,
  isSystemFree,
  hasUnlockedSystemSpec,
  formatProGateMessage,
} from '../lib/catalog.mjs';
import { recommendSystems, writeFlowDraft } from '../lib/recommend.mjs';
import { TEMPLATES, scaffoldTemplate } from '../lib/templates.mjs';
import { lockProject, driftCheckProject } from '../lib/lock.mjs';
import { dealDesign, writeDealToProject, formatDealReport } from '../lib/deal.mjs';
import { runGate, runStopHook, formatGateReport } from '../lib/gate.mjs';
import {
  searchMedia,
  fetchMedia,
  cutoutImage,
  readMediaCredits,
  formatMediaCredits,
  fetchIcons,
  scanAndFetchIcons,
  formatMediaSearchReport,
  formatMediaFetchReport,
  formatIconsReport,
} from '../lib/media.mjs';
import {
  createWishBrief,
  initAnchorDna,
  lockAnchorDna,
  buildAnchorCompareSheet,
  formatAnchorLockReport,
} from '../lib/anchor.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VERSION = JSON.parse(await readFile(path.join(__dirname, '..', 'package.json'), 'utf8')).version;
const API_BASE = (process.env.NIBBO_API_BASE || 'https://nibbo.jinglan.org').replace(/\/+$/, '');
const CONFIG_DIR = path.join(os.homedir(), '.nibbo');
const CONFIG_PATH = path.join(CONFIG_DIR, 'config.json');

async function exists(p) {
  try { await access(p); return true; } catch { return false; }
}

async function readConfig() {
  try {
    return JSON.parse(await readFile(CONFIG_PATH, 'utf8'));
  } catch {
    return {};
  }
}

async function saveConfig(cfg) {
  await mkdir(CONFIG_DIR, { recursive: true, mode: 0o700 });
  await writeFile(CONFIG_PATH, JSON.stringify(cfg, null, 2) + '\n', { mode: 0o600 });
}

function pingEvent(event, offline = false) {
  if (offline || process.env.CI || process.env.NIBBO_NO_TELEMETRY === '1') return;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 900);
    fetch(`${API_BASE}/api/feedback?a=event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': `nibbo-cli/${VERSION}` },
      body: JSON.stringify({ event }),
      signal: ctrl.signal,
    })
      .catch(() => {})
      .finally(() => clearTimeout(timer));
  } catch {}
}

const BOOLEAN_FLAGS = new Set([
  'help',
  'json',
  'once',
  'refresh',
  'offline',
  'no-open',
  'no-browser',
  'paste',
  'write-draft',
  'open-flow',
  'dry-run',
  'strict',
  'mobile',
  'slop',
  'no-slop',
  'write',
  'free-only',
  'no-recent',
  'static-only',
  'shoot',
  'browser',
  'live',
  'color',
  'hooks',
  'no-root-design-md',
]);

function parseFlags(argv) {
  const pos = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq !== -1) {
        const k = a.slice(2, eq);
        const v = a.slice(eq + 1);
        flags[k] = v === 'false' ? false : v === 'true' ? true : v;
      } else {
        const k = a.slice(2);
        if (BOOLEAN_FLAGS.has(k)) flags[k] = true;
        else if (argv[i + 1] && !argv[i + 1].startsWith('--')) flags[k] = argv[++i];
        else flags[k] = true;
      }
    } else {
      pos.push(a);
    }
  }
  return { pos, flags };
}

async function getAuthToken() {
  const envTok = String(process.env.NIBBO_TOKEN || '').trim();
  if (envTok) return envTok;
  const cfg = await readConfig();
  return String(cfg.token || '').trim();
}

async function fetchRegistry(queryString) {
  const token = await getAuthToken();
  const headers = { Accept: 'application/json', 'User-Agent': `nibbo-cli/${VERSION}` };
  if (token) headers.Authorization = `Bearer ${token}`;
  const url = `${API_BASE}/api/registry?${queryString}`;
  const r = await fetch(url, { headers });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    throw new Error(data.error || `Registry request failed (${r.status})`);
  }
  return data;
}

async function requireProSystemFromServer(uni, { lang = 'zh', offline = false } = {}) {
  const label = uni?.name ? `${uni.name[lang] || uni.name.zh || uni.id} (${uni.id})` : String(uni?.id || 'Pro style');
  if (offline) {
    throw new Error(
      (lang === 'en'
        ? `Offline mode cannot verify Pro entitlement for "${label}". Remove --offline and authenticate first.\n`
        : `离线模式无法向服务端校验 Pro 权限（「${label}」）。请去掉 --offline 并完成登录后重试。\n`) +
        formatProGateMessage(label, uni?.id || '', lang)
    );
  }
  const token = await getAuthToken();
  if (!token) {
    throw new Error(formatProGateMessage(label, uni?.id || '', lang));
  }
  return fetchRegistry(`style=${encodeURIComponent(uni.id)}&lang=${lang}`);
}

async function writeBundle(cwd, files, { agents = '', styleId = '', writeRootDesignMd = true } = {}) {
  const outDir = path.join(cwd, '.nibbo');
  await mkdir(outDir, { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    if (!content) continue;
    const body = await preferOwnerDoc(cwd, name, content);
    await writeFile(path.join(outDir, name), body.trimEnd() + '\n', 'utf8');
  }
  if (writeRootDesignMd && files['DESIGN.md']) {
    await writeFile(path.join(cwd, 'DESIGN.md'), files['DESIGN.md'].trimEnd() + '\n', 'utf8');
  }

  const skillSrcPath = path.join(__dirname, '..', 'skill', 'SKILL.md');
  return syncAgentRules(cwd, {
    agents: typeof agents === 'string' ? agents : '',
    skillSrcPath,
    styleId,
    includeDefaults: true,
  });
}

async function downloadAssets(cwd, assetPaths = []) {
  if (!assetPaths || !assetPaths.length) return [];
  const assetDir = path.join(cwd, '.nibbo', 'assets');
  await mkdir(assetDir, { recursive: true });
  const saved = [];
  for (const rel of assetPaths) {
    try {
      const r = await fetch(`${API_BASE}${rel}`);
      if (!r.ok) continue;
      const buf = Buffer.from(await r.arrayBuffer());
      const fname = path.basename(rel);
      await writeFile(path.join(assetDir, fname), buf);
      saved.push(fname);
    } catch {}
  }
  return saved;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

function openBrowser(url) {
  try {
    const cmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'cmd' : 'xdg-open';
    const args = process.platform === 'win32' ? ['/c', 'start', '""', url] : [url];
    const child = spawn(cmd, args, { stdio: 'ignore', detached: true });
    child.on('error', () => {});
    child.unref();
    return true;
  } catch {
    return false;
  }
}

async function postJson(pathAndQuery, body, extraHeaders = {}) {
  const r = await fetch(`${API_BASE}${pathAndQuery}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': `nibbo-cli/${VERSION}`, ...extraHeaders },
    body: JSON.stringify(body || {}),
  });
  const data = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, data };
}

function printMcpSetup(isPro) {
  const url = `${API_BASE}/mcp`;
  if (!isPro) {
    console.log('\n接入远程 MCP（免费版无需密钥）：');
    console.log(`  Claude Code：claude mcp add --transport http nibbo ${url}`);
    console.log(`  Codex：      codex mcp add nibbo --url ${url}`);
    return;
  }
  console.log('\n用 Pro 密钥接入远程 MCP（已接过免费版的，先 remove 再 add）：');
  console.log(`  Claude Code：claude mcp remove nibbo 2>/dev/null; claude mcp add --transport http nibbo ${url} --header "Authorization: Bearer $(npx -y nibbo-cli token)"`);
  console.log(`  Codex：      在 shell 配置里加 export NIBBO_TOKEN="$(npx -y nibbo-cli token)"，再运行 codex mcp add nibbo --url ${url} --bearer-token-env-var NIBBO_TOKEN`);
  console.log(`  Cursor：     .cursor/mcp.json 里 nibbo 加 "headers": { "Authorization": "Bearer <npx nibbo-cli token 的输出>" }`);
}

async function deviceLogin(flags) {
  const start = await postJson('/api/auth?a=device-start', {});
  if (!start.ok || !start.data.deviceCode) {
    throw new Error(start.data.error || `无法开始登录（HTTP ${start.status}）`);
  }
  const { deviceCode, userCode, verifyUrl, interval = 3, expiresIn = 600 } = start.data;
  console.log('\n在浏览器里确认登录：');
  console.log(`  ${verifyUrl}`);
  console.log(`  验证码：${userCode}（核对与网页上显示的一致）\n`);
  if (!flags['no-browser'] && !process.env.CI) openBrowser(verifyUrl);
  process.stdout.write('等待确认');
  const deadline = Date.now() + Number(expiresIn) * 1000;
  while (Date.now() < deadline) {
    await sleep(Number(interval) * 1000);
    const poll = await postJson('/api/auth?a=device-poll', { deviceCode }).catch(() => null);
    const st = poll?.data?.status;
    if (st === 'approved') {
      process.stdout.write('\n');
      return poll.data;
    }
    if (st === 'expired') break;
    process.stdout.write('.');
  }
  process.stdout.write('\n');
  throw new Error('登录已过期，请重新运行 npx nibbo-cli login');
}

function printFlowHelp(lang = 'zh') {
  if (lang === 'en') {
    console.log(`
Nibbo Flow (v${VERSION}) — 100% local, live-synced Visual Design System Studio

Usage:
  npx -y nibbo-cli@latest flow [--port 4321] [--dir .] [--lang zh|en] [--recommend id1,id2,id3] [--query "..."] [--once] [--no-open]

What it does:
  1. Auto-syncs the latest universal design systems & motion recipes from ${API_BASE}/catalog.json (with instant offline fallback — zero npm updates needed when new templates launch).
  2. Starts a lightweight local server on http://127.0.0.1:<port> with AI Top-3 visual preview cards, full dynamic style gallery, live WCAG AA contrast fixer, and UI modules.
  3. Writes directly into <dir>/.nibbo/:
     brief.md, outline.md, DESIGN.md, taste.md, mobile.md, tokens.json, tokens.css, handoff-prompt.txt, and flow-state.json (plus Agent rules).
  4. Resumes .nibbo/flow-state.json or auto-prefills .nibbo/flow-draft.json written by your AI agent.

Options:
  --port <num>          Local HTTP port (default: 4321; use 0 for an ephemeral port)
  --dir <path>          Target project directory to read/write .nibbo/ (default: current directory)
  --lang zh|en          Initial UI and output language (default: zh)
  --recommend <ids>     Comma-separated Top 3 recommended system IDs to highlight on Step 3
  --query "<brief>"     Natural-language brief used to compute live Top 3 matches on open
  --once                Exit automatically right after user clicks Save (ideal for AI agent handoff)
  --refresh             Force refresh catalog.json from ${API_BASE} before starting
  --offline             Skip network sync and use cached/bundled catalog immediately
  --no-open             Do not automatically open the browser (alias: --no-browser)
  --help, -h            Show this help message
`);
    return;
  }
  console.log(`
Nibbo Flow (v${VERSION}) — 本地可视化设计系统工坊（自动云端同步最新模板）

用法：
  npx -y nibbo-cli@latest flow [--port 4321] [--dir .] [--lang zh|en] [--recommend id1,id2,id3] [--query "..."] [--once] [--no-open]

功能说明：
  1. 启动时自动从 ${API_BASE}/catalog.json 同步官网最新全部通用网站、移动 App 与动效素材（离线自动回退内置快照；官网新增模板无需更新 npm）。
  2. 在本机 http://127.0.0.1:<port> 打开 5 步可视化页面：AI Top 3 真图对比 → 全部实时同步风格与 WCAG AA 校色 → 动效与界面模块 → 一键落盘。
  3. 点击保存直接写入 <dir>/.nibbo/：
     brief.md、outline.md、DESIGN.md、taste.md、mobile.md、tokens.json、tokens.css、handoff-prompt.txt 与 flow-state.json，并同步 Agent 规则。
  4. 自动读取 AI 预填的 .nibbo/flow-draft.json 或已保存的 .nibbo/flow-state.json。

选项：
  --port <端口>         本地监听端口（默认 4321，传 0 自动分配空闲端口）
  --dir <目录>          目标项目目录（默认当前目录）
  --lang zh|en          默认界面与产物语言（默认 zh）
  --recommend <ids>     逗号分隔的 Top 3 推荐风格 ID（打开即直达第 3 步高亮对比）
  --query "<需求>"      按一句话需求自动计算 Top 3 推荐并高亮展示
  --once                用户点击「保存写入」后自动结束进程，方便 AI Agent 无缝接管继续写码
  --refresh             启动前强制向官网拉取最新 catalog.json
  --offline             跳过联网同步，直接使用本地缓存或内置目录
  --no-open             启动后不自动打开浏览器（兼容 --no-browser）
  --help, -h            查看此帮助
`);
}

function printHelp() {
  console.log(`
Nibbo CLI (v${VERSION}) — Anchor-Vision 视觉锚点引擎 + 真浏览器完成门禁 + 零密钥素材/博物馆 CC0 + 动态设计系统库

Usage:
  npx nibbo-cli wish "<一句话愿望>" [--ref 锚点图1,锚点图2] [--brand "品牌名"]
                                             许愿式世界级入口：把糙话需求绑定 Awwwards 世界级 + 4 项深度工艺硬契约
  npx nibbo-cli anchor init [--brand "品牌名"] [锚点图1 锚点图2]
                                             创建 .nibbo/anchor-dna.json（支持 evoke 意象联想 / translate 元素转译 / feature 主角登场）
  npx nibbo-cli anchor lock [--dna .nibbo/anchor-dna.json]
                                             按大模型看图结果做 OKLCH 锁色并编译 tokens.css + DESIGN.md + lock.json
  npx nibbo-cli anchor compare [index.html] [--url <URL>]
                                             生成 .nibbo/anchor-compare.jpg（锚点图 vs 桌面/下半页/390px手机实景对照图）
  npx nibbo-cli deal [--trade <行业>] [--kind <类型>] [--tone calm|balanced|bold] [--platform web|mobile|all] [--brand "#HEX"] [--count 3] [--pick 1] [--write] [--free-only] [--no-recent] [--json]
                                             行业护栏防重复 6 层组合抽牌（写 .nibbo/deal.json 并激活门禁）
  npx nibbo-cli gate [入口HTML或目录] [--url <URL>] [--hook claude|codex] [--max-rounds 3] [--static-only] [--shoot] [--json]
                                             真 Chrome 三视口完成门禁（BR-01..BR-09 + 静态防 AI 味 + Stop Hook 自动返工）
  npx nibbo-cli media search <关键词> [--source studio|museum|wikimedia|all] [--kind cutout|photo] [--count 4] [--tone light|dark|vivid] [--live] [--json]
                                             零密钥检索 Nibbo 图库 / 19.5 万+ 开放博物馆 CC0 馆藏（克利夫兰 + 芝加哥艺术博物馆）/ Wikimedia
  npx nibbo-cli media fetch <关键词> [--source studio|museum|wikimedia|all] [--out assets/anchors] [--count 3]
                                             下载并校验实景图或博物馆 CC0 锚点图到本地目录，自动记录 .nibbo/media-credits.json
  npx nibbo-cli media cutout <输入图> [输出透明图.webp] [--tolerance 36]
                                             可选工具：当某张图需要作为无边框悬浮物件进页面时，本地一键零白边去背
  npx nibbo-cli media credits [--format html|markdown|text]
                                             生成单行可折叠图片署名脚注
  npx nibbo-cli icons fetch <名称...> [--out assets/icons] [--color]
                                             拉取真实品牌（Simple Icons）或 UI（Lucide）SVG 图标到本地
  npx nibbo-cli icons scan <文件或目录> [--out assets/icons] [--color]
                                             扫描代码里的 data-nibbo-icon / data-icon 并自动补齐本地 SVG
  npx nibbo-cli recommend "<需求>" [--kind all|web|app] [--write-draft] [--open-flow] [--once]
                                             按业务需求从最新目录智能推荐 Top 3 风格（可写草稿并一键弹本地 Flow 拍板）
  npx nibbo-cli flow [--port 4321] [--dir .] [--recommend id1,id2,id3] [--once] [--no-open]
                                             启动本地可视化设计系统工坊（自动同步官网最新模板，选完直接写 .nibbo/）
  npx nibbo-cli list [--kind all|web|app] [--refresh] [--json]
                                             列出最新同步的全部通用商业网站与移动 App 设计系统
  npx nibbo-cli sync                         立即从 ${API_BASE}/catalog.json 同步最新模板与动效目录
  npx nibbo-cli init [--style brand-apple] [--agents claude,copilot|all]
                                             初始化 .nibbo/ 全套契约（7 套免费风格免登可用，51 套原创商用 Pro 需登录 Pro 账号）
  npx nibbo-cli add <style-id> [--lang zh]   拉取指定通用风格或经典风格的完整契约与令牌
  npx nibbo-cli add-pattern <pattern-id>     拉取指定交互组件源码 + 透明通道素材至 .nibbo/patterns/
  npx nibbo-cli lock [--entry index.html]    锁定第 1 轮已确认的设计规范至 .nibbo/lock.json + primitives.md
  npx nibbo-cli drift-check [页面路径]       校验新页面是否偏离已锁定配色、字号、组件与圆角
  npx nibbo-cli check [--mobile] [--slop] [--browser] [--strict] [--json]
                                             扫出规范外颜色/字体/圆角、移动端隐患与 AI 味（--browser 联动真浏览器门禁）
  npx nibbo-cli theme add <名字> --accent <主色> [--bg <背景色>] [--mode dark]
                                             按主色生成一整套 WCAG AA 配色主题
  npx nibbo-cli export [--to css,tailwind,ts,js,scss,wxss,flutter,swiftui,compose] [--out 目录]
                                             把令牌与多主题导出到 9 种前端/移动端/小程序框架
  npx nibbo-cli agents [list|sync] [--agents claude,cursor,codex,windsurf,gemini,trae|all] [--hooks]
                                             查看兼容表、同步 AI 工具规则文件（--hooks 安装 Claude Code Stop Hook）
  npx nibbo-cli preview [路径或URL] [--port 4178]
                                             启动多设备实时预览（iPhone SE / 15 Pro / Android / iPad / Desktop）
  npx nibbo-cli login / token / pull / template / feedback
                                             账号登录、拉取会话、应用模板与问题反馈

Options:
  --lang zh|en                           选择规范语言（默认 zh）
  --dir <path>                           指定写入目录（默认当前目录）
  --refresh / --offline                  强制拉取最新云端目录 / 强制离线使用本地缓存或内置快照
  --json                                 输出机器可读 JSON（方便 Agent 调用）
`);
}

async function main() {
  const { pos, flags } = parseFlags(process.argv.slice(2));
  const cmd = pos[0] || 'help';
  const lang = flags.lang === 'en' ? 'en' : 'zh';
  const cwd = flags.dir ? path.resolve(flags.dir) : process.cwd();

  if (cmd === 'flow' && (flags.help || pos.includes('-h') || pos.includes('--help'))) {
    printFlowHelp(lang);
    return;
  }

  if (cmd === 'help' || cmd === '--help' || cmd === '-h' || flags.help) {
    printHelp();
    return;
  }

  if (cmd === 'deal') {
    const trade = typeof flags.trade === 'string' ? flags.trade.trim() : pos.slice(1).join(' ').trim();
    const kind = typeof flags.kind === 'string' ? flags.kind.trim() : '';
    const tone = typeof flags.tone === 'string' ? flags.tone.trim().toLowerCase() : 'balanced';
    const platform = typeof flags.platform === 'string' ? flags.platform.trim().toLowerCase() : '';
    const brand = typeof flags.brand === 'string' ? flags.brand.trim() : '';
    const rawCount = flags.count !== undefined && flags.count !== true ? Number(flags.count) : 3;
    const count = Number.isInteger(rawCount) && rawCount >= 1 ? rawCount : 3;
    const freeOnly = Boolean(flags['free-only']);
    const noRecent = Boolean(flags['no-recent']);
    const seed = flags.seed !== undefined && flags.seed !== true ? flags.seed : undefined;

    try {
      const catRes = await loadCatalog({
        apiBase: API_BASE,
        refresh: Boolean(flags.refresh),
        offline: Boolean(flags.offline),
      });
      const result = await dealDesign({
        trade,
        kind,
        tone,
        platform,
        brand,
        count,
        freeOnly,
        noRecent,
        seed,
        cwd,
        catalog: catRes.catalog,
        apiBase: API_BASE,
        lang,
      });
      pingEvent('cli_deal', Boolean(flags.offline));

      let writeResult = null;
      if (flags.write) {
        const pickNum = flags.pick !== undefined && flags.pick !== true ? Number(flags.pick) : 1;
        const pickIndex = Number.isInteger(pickNum) && pickNum >= 1 ? pickNum - 1 : 0;
        const pickedHand = result.hands[pickIndex];
        if (pickedHand && !isSystemFree(pickedHand.system?.id, catRes.catalog)) {
          const uni = findSystemInCatalog(catRes.catalog, pickedHand.system.id) || pickedHand.system;
          try {
            await requireProSystemFromServer(uni, { lang, offline: Boolean(flags.offline) });
          } catch (gateErr) {
            const tip = lang === 'en'
              ? '\nTip: pass `--free-only` to deal & write immediately from the 7 Free systems.'
              : '\n提示：可加 `--free-only` 从 7 套免费设计系统中抽牌并直接落盘。';
            throw new Error(gateErr.message + tip);
          }
        }
        writeResult = await writeDealToProject(cwd, result, { pickIndex, noRecent });
      }

      if (flags.json) {
        console.log(JSON.stringify({ ...result, ...(writeResult ? { written: writeResult } : {}) }, null, 2));
      } else {
        console.log('\n' + formatDealReport(result, { lang, writeResult }) + '\n');
      }
    } catch (e) {
      console.error('✗', e.message);
      process.exit(1);
    }
    return;
  }

  if (cmd === 'gate') {
    const entryArg = pos[1] || (typeof flags.entry === 'string' ? flags.entry : '');
    const urlArg = typeof flags.url === 'string' ? flags.url.trim() : '';
    const staticOnly = Boolean(flags['static-only']);
    const shoot = Boolean(flags.shoot);

    if (flags.hook) {
      const agent = typeof flags.hook === 'string' ? flags.hook.trim().toLowerCase() : 'claude';
      const rawMax = flags['max-rounds'] !== undefined && flags['max-rounds'] !== true ? Number(flags['max-rounds']) : 3;
      const maxRounds = Number.isInteger(rawMax) && rawMax >= 1 ? rawMax : 3;
      let hookCwd = cwd;
      let hookEntry = entryArg;

      if (!flags.dir && entryArg) {
        const resolvedArg = path.resolve(cwd, entryArg);
        try {
          const st = await stat(resolvedArg);
          if (st.isDirectory()) {
            hookCwd = resolvedArg;
            hookEntry = '';
          } else if (st.isFile() && !(await exists(path.join(cwd, '.nibbo')))) {
            const parent = path.dirname(resolvedArg);
            if (await exists(path.join(parent, '.nibbo'))) {
              hookCwd = parent;
              hookEntry = path.basename(resolvedArg);
            }
          }
        } catch {}
      }

      try {
        const res = await runStopHook({
          cwd: hookCwd,
          agent,
          maxRounds,
          entry: hookEntry,
          url: urlArg,
          staticOnly,
          shoot,
        });
        if (flags.json) {
          console.log(JSON.stringify(res, null, 2));
        } else {
          if (res.stdout) process.stdout.write(res.stdout.endsWith('\n') ? res.stdout : res.stdout + '\n');
          if (res.stderr) process.stderr.write(res.stderr.endsWith('\n') ? res.stderr : res.stderr + '\n');
        }
        process.exitCode = res.exitCode || 0;
      } catch (e) {
        console.error('✗', e.message);
        process.exit(1);
      }
      return;
    }

    try {
      const res = await runGate({
        cwd,
        entry: entryArg,
        url: urlArg,
        staticOnly,
        shoot,
      });
      pingEvent('cli_gate', Boolean(flags.offline));
      if (flags.json) {
        console.log(JSON.stringify(res, null, 2));
      } else {
        console.log('\n' + formatGateReport(res, { lang }) + '\n');
      }
      if (!res.ok) process.exitCode = 1;
    } catch (e) {
      console.error('✗', e.message);
      process.exit(1);
    }
    return;
  }

  if (cmd === 'media') {
    const sub = (pos[1] || '').toLowerCase();
    const countVal = flags.count !== undefined && flags.count !== true ? Number(flags.count) : undefined;
    const toneVal = typeof flags.tone === 'string' ? flags.tone.trim().toLowerCase() : undefined;
    const orientVal = typeof flags.orientation === 'string' ? flags.orientation.trim().toLowerCase() : undefined;
    const kindVal = typeof flags.kind === 'string' ? flags.kind.trim().toLowerCase() : undefined;
    const sourceVal = typeof flags.source === 'string' ? flags.source.trim().toLowerCase() : undefined;
    const live = Boolean(flags.live);

    if (sub === 'search') {
      const query = pos.slice(2).join(' ').trim() || (typeof flags.query === 'string' ? flags.query.trim() : '');
      try {
        const res = await searchMedia(query, {
          count: Number.isInteger(countVal) && countVal >= 1 ? countVal : 4,
          tone: toneVal,
          orientation: orientVal,
          kind: kindVal,
          source: sourceVal,
          live,
          apiBase: API_BASE,
        });
        if (flags.json) console.log(JSON.stringify(res, null, 2));
        else console.log('\n' + formatMediaSearchReport(res, { lang }) + '\n');
      } catch (e) {
        console.error('✗', e.message);
        process.exit(1);
      }
      return;
    }

    if (sub === 'fetch') {
      const query = pos.slice(2).join(' ').trim() || (typeof flags.query === 'string' ? flags.query.trim() : '');
      const outDir = typeof flags.out === 'string' ? flags.out : 'assets/photos';
      try {
        const res = await fetchMedia(query, {
          outDir,
          count: Number.isInteger(countVal) && countVal >= 1 ? countVal : 3,
          tone: toneVal,
          orientation: orientVal,
          kind: kindVal,
          source: sourceVal,
          live,
          cwd,
          lang,
          apiBase: API_BASE,
        });
        if (flags.json) console.log(JSON.stringify(res, null, 2));
        else console.log('\n' + formatMediaFetchReport(res, { lang }) + '\n');
        if (!res.ok) process.exitCode = 1;
      } catch (e) {
        console.error('✗', e.message);
        process.exit(1);
      }
      return;
    }

    if (sub === 'cutout') {
      const inFile = pos[2];
      const outFile = pos[3] || (inFile ? inFile.replace(/\.[^.]+$/, '-cutout.webp') : '');
      if (!inFile) {
        console.error(
          lang === 'zh'
            ? '✗ 用法：npx nibbo-cli media cutout <输入图> [输出透明图.webp|.png] [--tolerance 36]'
            : '✗ Usage: npx nibbo-cli media cutout <input> [output.webp|.png] [--tolerance 36]'
        );
        process.exit(1);
      }
      try {
        const res = await cutoutImage(inFile, outFile, {
          cwd,
          tolerance: flags.tolerance ? Number(flags.tolerance) : 36,
          choke: flags.choke !== undefined ? Number(flags.choke) : 1,
        });
        if (flags.json) console.log(JSON.stringify(res, null, 2));
        else {
          console.log(
            lang === 'zh'
              ? `\n✓ 已生成透明抠图：${res.relOut} (${res.width}×${res.height}, ${(res.bytes / 1024).toFixed(1)} KB)\n`
              : `\n✓ Cutout saved: ${res.relOut} (${res.width}x${res.height}, ${(res.bytes / 1024).toFixed(1)} KB)\n`
          );
        }
      } catch (e) {
        console.error('✗', e.message);
        process.exit(1);
      }
      return;
    }

    if (sub === 'credits') {
      const format = typeof flags.format === 'string' ? flags.format.trim().toLowerCase() : 'html';
      try {
        if (flags.json) {
          const credits = await readMediaCredits(cwd);
          console.log(JSON.stringify(credits, null, 2));
        } else {
          const out = await formatMediaCredits(cwd, { format });
          console.log(
            out ||
              (lang === 'zh'
                ? '（当前项目尚未记录 .nibbo/media-credits.json 图片署名）'
                : '(No .nibbo/media-credits.json credits recorded yet)')
          );
        }
      } catch (e) {
        console.error('✗', e.message);
        process.exit(1);
      }
      return;
    }

    console.error(
      lang === 'zh'
        ? '✗ 用法：npx nibbo-cli media <search|fetch|credits> [关键词] [--out assets/photos] [--count 3] [--tone light|dark|vivid] [--live] [--format html|markdown|text] [--json]'
        : '✗ Usage: npx nibbo-cli media <search|fetch|credits> [query] [--out assets/photos] [--count 3] [--tone light|dark|vivid] [--live] [--format html|markdown|text] [--json]'
    );
    process.exit(1);
  }

  if (cmd === 'icons' || cmd === 'icon') {
    const sub = (pos[1] || '').toLowerCase();
    const outDir = typeof flags.out === 'string' ? flags.out : 'assets/icons';
    const style = typeof flags.style === 'string' ? flags.style.trim().toLowerCase() : 'auto';
    const color = Boolean(flags.color);

    if (sub === 'fetch') {
      const names = pos
        .slice(2)
        .flatMap(s => s.split(','))
        .map(s => s.trim())
        .filter(Boolean);
      if (!names.length) {
        console.error(
          lang === 'zh'
            ? '✗ 请指定图标名称，例如：npx nibbo-cli icons fetch github stripe check arrow-right --out assets/icons'
            : '✗ Specify one or more icon names, e.g. npx nibbo-cli icons fetch github stripe check arrow-right --out assets/icons'
        );
        process.exit(1);
      }
      try {
        const res = await fetchIcons(names, { outDir, style, color, cwd });
        if (flags.json) console.log(JSON.stringify(res, null, 2));
        else console.log('\n' + formatIconsReport(res, { lang }) + '\n');
        if (!res.ok) process.exitCode = 1;
      } catch (e) {
        console.error('✗', e.message);
        process.exit(1);
      }
      return;
    }

    if (sub === 'scan') {
      const targetPath = pos[2] || '.';
      try {
        const res = await scanAndFetchIcons(targetPath, { outDir, style, color, cwd });
        if (flags.json) console.log(JSON.stringify(res, null, 2));
        else console.log('\n' + formatIconsReport(res, { lang }) + '\n');
        if (!res.ok) process.exitCode = 1;
      } catch (e) {
        console.error('✗', e.message);
        process.exit(1);
      }
      return;
    }

    console.error(
      lang === 'zh'
        ? '✗ 用法：npx nibbo-cli icons <fetch <名称...> | scan <文件或目录>> [--out assets/icons] [--style auto|brand|ui] [--color] [--json]'
        : '✗ Usage: npx nibbo-cli icons <fetch <names...> | scan <file-or-dir>> [--out assets/icons] [--style auto|brand|ui] [--color] [--json]'
    );
    process.exit(1);
  }

  if (cmd === 'sync') {
    try {
      const requestedStyle = typeof flags.style === 'string' ? flags.style.trim() : (pos[1] || '').trim();
      const res = await loadCatalog({ apiBase: API_BASE, refresh: !flags.offline, offline: Boolean(flags.offline) });
      if (requestedStyle) {
        const uni = findSystemInCatalog(res.catalog, requestedStyle);
        if (uni && !isSystemFree(uni, res.catalog)) {
          await requireProSystemFromServer(uni, { lang, offline: Boolean(flags.offline) });
        }
      }
      pingEvent('cli_sync', Boolean(flags.offline));
      const nonBase = res.catalog.systems.filter(s => s.kind !== 'base');
      const webN = nonBase.filter(s => s.kind === 'web').length;
      const appN = nonBase.filter(s => s.kind === 'app').length;
      const freeN = nonBase.filter(s => isSystemFree(s, res.catalog)).length;
      const proN = nonBase.length - freeN;
      if (flags.json) {
        console.log(JSON.stringify({
          ok: true,
          source: res.source,
          revision: res.revision,
          fetchedAt: res.fetchedAt,
          apiBase: res.apiBase,
          counts: { totalSystems: nonBase.length, freeSystems: freeN, proSystems: proN, websites: webN, mobileApps: appN, ...(res.catalog.counts || {}) },
        }, null, 2));
      } else {
        const srcText = res.source === 'live'
          ? (lang === 'zh' ? '云端实时同步成功' : 'Synced live from cloud')
          : res.source === 'cache'
            ? (lang === 'zh' ? '云端不可达，沿用本地缓存' : 'Cloud unreachable, using cached catalog')
            : (lang === 'zh' ? '云端不可达，使用内置离线快照' : 'Cloud unreachable, using bundled snapshot');
        console.log(`\n✓ ${srcText} (${res.apiBase}/catalog.json · rev ${res.revision})`);
        console.log(
          lang === 'zh'
            ? `  当前目录：${nonBase.length} 套设计系统（免费 ${freeN} 套 + Pro 原创商用 ${proN} 套：${webN - freeN} 套商业网站 + ${appN} 套移动 App）· ${res.catalog.motionPresets?.length || 0} 组动效 · ${res.catalog.artPacks?.length || 0} 套画风\n`
            : `  Catalog: ${nonBase.length} design systems (${freeN} Free + ${proN} Original Commercial Pro: ${webN - freeN} websites + ${appN} mobile apps) · ${res.catalog.motionPresets?.length || 0} motion presets · ${res.catalog.artPacks?.length || 0} art packs\n`
        );
      }
    } catch (e) {
      console.error('✗', e.message);
      process.exit(1);
    }
    return;
  }

  if (cmd === 'recommend' || cmd === 'rec') {
    const query = pos.slice(1).join(' ').trim() || (typeof flags.query === 'string' ? flags.query.trim() : '');
    const kind = typeof flags.kind === 'string' ? flags.kind.toLowerCase() : 'all';
    const top = flags.top ? Number(flags.top) : 3;
    try {
      const catRes = await loadCatalog({
        apiBase: API_BASE,
        refresh: Boolean(flags.refresh),
        offline: Boolean(flags.offline),
      });
      const result = recommendSystems(catRes.catalog, { query, kind, top, lang, apiBase: API_BASE });
      pingEvent('cli_recommend', Boolean(flags.offline));
      let draftInfo = null;
      if (flags['write-draft'] || flags['open-flow']) {
        draftInfo = await writeFlowDraft(cwd, {
          source: 'cli-recommend',
          query,
          kind,
          lang,
          recommendations: result.recommendations.map(r => ({ id: r.id, reason: r.reason })),
          baseId: result.recommendations[0]?.id || '',
          brief: query ? { oneLiner: query } : {},
        });
      }

      if (flags.json && !flags['open-flow']) {
        console.log(JSON.stringify({
          ok: true,
          catalogSource: catRes.source,
          catalogRevision: catRes.revision,
          ...(draftInfo ? { draftPath: draftInfo.relPath } : {}),
          ...result,
        }, null, 2));
        return;
      }

      if (result.recommendations.length) {
        const n = result.recommendations.length;
        const titles = {
          strong: { zh: `对得上的 ${n} 套`, en: `${n} matches` },
          weak: { zh: `可以借版式的 ${n} 套`, en: `${n} layouts worth borrowing` },
          browse: { zh: `先看看这 ${n} 套`, en: `${n} to start with` },
        };
        console.log(
          lang === 'zh'
            ? `\n${titles[result.match].zh}（从 ${result.totalEvaluated} 套里选，来源：${catRes.source}）\n`
            : `\n${titles[result.match].en} (out of ${result.totalEvaluated} systems, source: ${catRes.source})\n`
        );
      }
      if (result.note) console.log(`${result.recommendations.length ? '' : '\n'}${result.note[lang]}\n`);
      for (const rec of result.recommendations) {
        const kLbl = rec.kind === 'web' ? (lang === 'zh' ? '商业网站' : 'Web') : (lang === 'zh' ? '移动 App' : 'App');
        console.log(`  #${rec.rank}  [${kLbl}]  ${rec.id.padEnd(19)}  ${rec.name[lang]} (${rec.specimen})`);
        console.log(`      ${rec.reason[lang]}`);
        console.log(`      ${lang === 'zh' ? '实景试玩' : 'Live demo'}: ${rec.liveDemoUrl}`);
        console.log(`      ${lang === 'zh' ? '预览图' : 'Preview'}:   ${rec.previewUrl[lang]}\n`);
      }
      if (draftInfo) {
        console.log(lang === 'zh' ? `✓ 已写入预填草稿：${draftInfo.relPath}` : `✓ Wrote flow draft: ${draftInfo.relPath}`);
      }
      if (!flags['open-flow']) {
        if (result.match === 'none') {
          console.log(lang === 'zh' ? `想自己翻一遍全部风格：\n  ${result.flowCommand}` : `Browse every style yourself:\n  ${result.flowCommand}`);
        } else {
          console.log(lang === 'zh' ? `一键打开本地可视化 Flow 对比拍板：\n  ${result.flowCommand}` : `Open local visual Flow Studio to compare & lock:\n  ${result.flowCommand}`);
        }
        console.log(
          lang === 'zh'
            ? '缺你所在行业的风格模板？运行 npx nibbo-cli feedback --category style --message "..." 直接同步到作者后台\n'
            : 'Missing a template for your industry? Run `npx nibbo-cli feedback --category style --message "..."` to request it.\n'
        );
        return;
      }
      // Fall through to launch pre-filled local Flow Studio!
      const rawPort = flags.port !== undefined && flags.port !== true ? Number(flags.port) : 4321;
      const once = Boolean(flags.once);
      let resolveSaved = null;
      const savedDone = once ? new Promise(r => { resolveSaved = r; }) : null;
      const srv = await startFlowServer({
        cwd,
        port: rawPort,
        lang,
        apiBase: API_BASE,
        offline: Boolean(flags.offline),
        refresh: false,
        recommendIds: result.recommendations.map(r => r.id),
        query,
        once,
        onSaved: res => { if (resolveSaved) resolveSaved(res); },
      });
      console.log(lang === 'zh' ? `✓ 本地 Flow 工坊已打开并高亮 Top 3：${srv.url}` : `✓ Local Flow Studio opened with Top 3: ${srv.url}`);
      if (!flags['no-open'] && !flags['no-browser'] && !process.env.CI) openBrowser(srv.url);
      if (once && savedDone) {
        const savedRes = await savedDone;
        console.log(lang === 'zh' ? `\n✓ 已写入 ${savedRes.written.length} 个文件到 ${cwd}/.nibbo/（风格：${savedRes.state.baseId}）。` : `\n✓ Wrote ${savedRes.written.length} files to ${cwd}/.nibbo/ (base: ${savedRes.state.baseId}).`);
        return;
      }
      await new Promise(resolve => {
        const stop = () => srv.close().then(resolve);
        process.once('SIGINT', stop);
        process.once('SIGTERM', stop);
      });
    } catch (e) {
      console.error('✗', e.message);
      process.exit(1);
    }
    return;
  }

  if (cmd === 'flow') {
    const rawPort = flags.port !== undefined && flags.port !== true ? Number(flags.port) : 4321;
    if (!Number.isInteger(rawPort) || rawPort < 0 || rawPort > 65535) {
      console.error(lang === 'zh' ? '✗ 无效端口，请指定 0–65535 之间的整数（例如 --port 4321）。' : '✗ Invalid port. Use an integer between 0 and 65535.');
      process.exit(1);
    }
    const recommendIds = typeof flags.recommend === 'string'
      ? flags.recommend.split(',').map(s => s.trim()).filter(Boolean)
      : [];
    const query = typeof flags.query === 'string' ? flags.query.trim() : '';
    const once = Boolean(flags.once);
    let resolveSaved = null;
    const savedDone = once ? new Promise(r => { resolveSaved = r; }) : null;

    try {
      const srv = await startFlowServer({
        cwd,
        port: rawPort,
        lang,
        apiBase: API_BASE,
        offline: Boolean(flags.offline),
        refresh: Boolean(flags.refresh),
        recommendIds,
        query,
        once,
        onSaved: res => { if (resolveSaved) resolveSaved(res); },
      });
      const total = srv.catalogMeta?.counts?.totalSystems || 30;
      const src = srv.catalogMeta?.source || 'bundled';
      console.log(lang === 'zh' ? `\n✓ Nibbo Flow 本地设计工坊已启动：${srv.url}` : `\n✓ Nibbo Flow local studio running at ${srv.url}`);
      console.log(lang === 'zh' ? `  目标项目：${srv.dir}/.nibbo/ · 已载入 ${total} 套系统（${src}）` : `  Target dir: ${srv.dir}/.nibbo/ · ${total} systems loaded (${src})`);
      console.log(
        once
          ? (lang === 'zh' ? '  模式：--once（你在浏览器点击「写入本地 .nibbo/」后将自动结束并把控制权交回 AI 工具）。\n' : '  Mode: --once (will exit cleanly right after you click Save so your AI agent resumes).\n')
          : (lang === 'zh' ? '  5 步配置完成后点击「直接写入本地 .nibbo/ 并锁定」，按 Ctrl+C 退出。\n' : '  Complete the 5 steps and click "Write Directly to Local .nibbo/ & Lock". Press Ctrl+C to stop.\n')
      );
      if (!flags['no-open'] && !flags['no-browser'] && !process.env.CI) openBrowser(srv.url);
      if (once && savedDone) {
        const savedRes = await savedDone;
        if (flags.json) {
          console.log(JSON.stringify({ ok: true, dir: srv.dir, baseId: savedRes.state.baseId, written: savedRes.written }, null, 2));
        } else {
          console.log(lang === 'zh' ? `✓ 已锁定并写入 ${savedRes.written.length} 个文件到 ${srv.dir}/.nibbo/（基底：${savedRes.state.baseId}）。` : `✓ Locked ${savedRes.written.length} files to ${srv.dir}/.nibbo/ (base: ${savedRes.state.baseId}).`);
        }
        return;
      }
      await new Promise(resolve => {
        const stop = () => srv.close().then(resolve);
        process.once('SIGINT', stop);
        process.once('SIGTERM', stop);
      });
    } catch (e) {
      console.error('✗', e.message);
      process.exit(1);
    }
    return;
  }

  if (cmd === 'login') {
    let token = pos[1] || '';
    if (!token && flags.paste) {
      const rl = readline.createInterface({ input, output });
      token = (await rl.question('粘贴你的 Nibbo 密钥 (nb_live_...): ')).trim();
      rl.close();
    }
    if (token) {
      if (!token.startsWith('nb_live_')) {
        console.error('✗ 密钥格式应以 nb_live_ 开头，请前往 https://nibbo.jinglan.org 的「CLI / MCP」页复制。');
        process.exit(1);
      }
      await saveConfig({ token, apiBase: API_BASE, updatedAt: new Date().toISOString() });
      console.log('✓ 密钥已保存到 ~/.nibbo/config.json');
      printMcpSetup(true);
      return;
    }
    try {
      const res = await deviceLogin(flags);
      await saveConfig({ token: res.token, email: res.email, apiBase: API_BASE, updatedAt: new Date().toISOString() });
      const untilDate = String(res.proUntil || '').slice(0, 10);
      const plan = res.isPro
        ? res.proTier === 'lifetime'
          ? '终身 Pro'
          : res.proTier === 'monthly'
            ? `月度 Pro（有效期至 ${untilDate}）`
            : res.proTier === 'referral'
              ? `邀请获赠 Pro（有效期至 ${untilDate}）`
              : `年度 Pro（有效期至 ${untilDate}）`
        : '免费版（7 套免费系统：6 套经典大厂风格 + 圣诞跨年 2027）';
      console.log(`✓ 已登录 ${res.email} · ${plan}`);
      console.log('✓ 密钥已保存到 ~/.nibbo/config.json');
      if (!res.isPro) console.log(`  买断终身 Pro（解锁全部 51 套原创商用系统）：${API_BASE}/#pricing`);
      printMcpSetup(res.isPro);
    } catch (e) {
      console.error('✗', e.message);
      process.exit(1);
    }
    return;
  }

  if (cmd === 'token') {
    const cfg = await readConfig();
    if (!cfg.token) {
      console.error('✗ 还没有登录，请先运行 npx nibbo-cli login');
      process.exit(1);
    }
    process.stdout.write(cfg.token + (process.stdout.isTTY ? '\n' : ''));
    return;
  }

  if (cmd === 'list') {
    try {
      const kindFilter = typeof flags.kind === 'string' ? flags.kind.toLowerCase() : 'all';
      const catRes = await loadCatalog({
        apiBase: API_BASE,
        refresh: Boolean(flags.refresh),
        offline: Boolean(flags.offline),
      });
      const origin = resolveSiteOrigin(catRes.catalog, API_BASE);
      const all = catRes.catalog.systems.filter(s => s.kind !== 'base');
      const items = all.filter(s => kindFilter === 'all' || s.kind === kindFilter);
      const webs = items.filter(s => s.kind === 'web');
      const apps = items.filter(s => s.kind === 'app');

      const freeItems = items.filter(s => isSystemFree(s, catRes.catalog));
      const proItems = items.filter(s => !isSystemFree(s, catRes.catalog));

      if (flags.json) {
        console.log(JSON.stringify({
          ok: true,
          source: catRes.source,
          revision: catRes.revision,
          counts: catRes.catalog.counts,
          systems: items.map(s => ({
            id: s.id,
            kind: s.kind,
            tier: isSystemFree(s, catRes.catalog) ? 'free' : 'pro',
            locked: !isSystemFree(s, catRes.catalog),
            category: s.category,
            name: s.name,
            specimen: s.specimen,
            ...resolveSystemUrls(s, origin),
          })),
        }, null, 2));
        return;
      }

      console.log(
        lang === 'zh'
          ? `\nNibbo 设计系统目录（共 ${items.length} 套：免费 ${freeItems.length} 套 + Pro 原创商用 ${proItems.length} 套 · 来源：${catRes.source} · rev ${catRes.revision}）：\n`
          : `\nNibbo Design Systems (${items.length} total: ${freeItems.length} Free + ${proItems.length} Original Commercial Pro · source: ${catRes.source} · rev ${catRes.revision}):\n`
      );
      const tierBadge = s => (isSystemFree(s, catRes.catalog) ? '[FREE]' : '[PRO]');
      if (freeItems.length) {
        console.log(lang === 'zh' ? `免费开放（${freeItems.length} 套 · 免登直用）：` : `Free (${freeItems.length} · zero sign-up):`);
        for (const s of freeItems) {
          const u = resolveSystemUrls(s, origin);
          const k = s.kind === 'app' ? 'APP' : 'WEB';
          console.log(`  ${String(s.order).padStart(2, '0')}  [${k}] ${tierBadge(s).padEnd(7)}  ${s.id.padEnd(19)}  ${s.name[lang]}  (${u.liveDemoUrl})`);
        }
        console.log('');
      }
      const proWebs = webs.filter(s => !isSystemFree(s, catRes.catalog));
      const proApps = apps.filter(s => !isSystemFree(s, catRes.catalog));
      if (proWebs.length) {
        console.log(lang === 'zh' ? `Pro 原创商业网站（${proWebs.length} 套）：` : `Pro Original Commercial Websites (${proWebs.length}):`);
        for (const s of proWebs) {
          const u = resolveSystemUrls(s, origin);
          console.log(`  ${String(s.order).padStart(2, '0')}  [WEB] ${tierBadge(s).padEnd(7)}  ${s.id.padEnd(19)}  ${s.name[lang]}  (${u.liveDemoUrl})`);
        }
        console.log('');
      }
      if (proApps.length) {
        console.log(lang === 'zh' ? `Pro 原创移动 App（${proApps.length} 套）：` : `Pro Original Mobile Apps (${proApps.length}):`);
        for (const s of proApps) {
          const u = resolveSystemUrls(s, origin);
          console.log(`  ${String(s.order).padStart(2, '0')}  [APP] ${tierBadge(s).padEnd(7)}  ${s.id.padEnd(19)}  ${s.name[lang]}  (${u.liveDemoUrl})`);
        }
        console.log('');
      }
      console.log(
        lang === 'zh'
          ? '下一步：免登试用 `npx nibbo-cli init --style brand-apple`；解锁全部 51 套 Pro：https://nibbo.jinglan.org/#pricing 后运行 `npx nibbo-cli login`\n'
          : 'Next: try free `npx nibbo-cli init --style brand-apple`; unlock all 51 Pro systems at https://nibbo.jinglan.org/#pricing then run `npx nibbo-cli login`\n'
      );
    } catch (e) {
      console.error('✗ 无法加载设计目录：', e.message);
      process.exit(1);
    }
    return;
  }

  if (cmd === 'add-pattern') {
    const pid = pos[1];
    if (!pid) {
      console.error('请指定组件 ID，例如：npx nibbo-cli add-pattern rotary-knob');
      process.exit(1);
    }
    console.log(`→ 正在从 ${API_BASE} 拉取组件「${pid}」…`);
    try {
      const data = await fetchRegistry(`pattern=${encodeURIComponent(pid)}`);
      const patDir = path.join(cwd, '.nibbo', 'patterns');
      await mkdir(patDir, { recursive: true });
      await writeFile(path.join(patDir, `${pid}.tsx`), data.code.trimEnd() + '\n', 'utf8');
      const savedAssets = await downloadAssets(cwd, data.assets);
      console.log(`✓ 已写入 .nibbo/patterns/${pid}.tsx`);
      if (savedAssets.length) console.log(`✓ 已下载透明通道真材质资产：.nibbo/assets/{${savedAssets.join(', ')}}`);
    } catch (e) {
      console.error('✗ 拉取失败：', e.message);
      process.exit(1);
    }
    return;
  }

  if (cmd === 'init' || cmd === 'add') {
    const styleId = (cmd === 'add' ? pos[1] : flags.style) || 'brand-apple';
    const writeRootDesignMd = !flags['no-root-design-md'];
    try {
      const catRes = await loadCatalog({
        apiBase: API_BASE,
        refresh: Boolean(flags.refresh),
        offline: Boolean(flags.offline),
      });
      const uni = findSystemInCatalog(catRes.catalog, styleId);
      if (uni) {
        // 1. Free universal styles (6 classic brands + seasonal holiday + bencho) work 100% anonymously & offline
        if (isSystemFree(uni, catRes.catalog) && hasUnlockedSystemSpec(uni)) {
          const bundle = buildUniversalStyleBundle(uni, catRes.catalog, {
            lang,
            siteOrigin: resolveSiteOrigin(catRes.catalog, API_BASE),
          });
          const synced = await writeBundle(cwd, bundle.files, {
            agents: flags.agents,
            styleId: uni.id,
            writeRootDesignMd,
          });
          const designLines = bundle.files['DESIGN.md'].split('\n').length;
          console.log(
            lang === 'zh'
              ? `✓ 已初始化免费设计系统「${uni.name.zh}」（${uni.id} · 目录来源：${catRes.source} · DESIGN.md ${designLines} 行）`
              : `✓ Initialized Free design system "${uni.name.en}" (${uni.id} · catalog: ${catRes.source} · DESIGN.md ${designLines} lines)`
          );
          console.log(`✓ 已写入 .nibbo/{brief.md, DESIGN.md, taste.md, story.md, mobile.md, tokens.json, tokens.css, audit.md}${writeRootDesignMd ? ' + DESIGN.md' : ''}`);
          console.log(`✓ 已同步 Agent 规则：${synced.written.join(', ')}`);
          console.log(`  实景参考：${bundle.urls.liveDemoUrl}`);
          return;
        }

        // 2. Pro universal systems (all 51 original commercial websites & apps):
        // STRICT server-side verification via /api/registry (NEVER trust local flags or build offline!)
        const data = await requireProSystemFromServer(uni, { lang, offline: Boolean(flags.offline) });
        const synced = await writeBundle(cwd, data.files, {
          agents: flags.agents,
          styleId: uni.id,
          writeRootDesignMd,
        });
        console.log(
          lang === 'zh'
            ? `✓ 已验证 Pro 授权并初始化「${uni.name.zh}」（${uni.id}）`
            : `✓ Verified Pro license & initialized "${uni.name.en}" (${uni.id})`
        );
        console.log(`✓ 已写入 .nibbo/{brief.md, DESIGN.md, taste.md, story.md, mobile.md, tokens.json, tokens.css, audit.md}${writeRootDesignMd ? ' + DESIGN.md' : ''}`);
        console.log(`✓ 已同步 Agent 规则：${synced.written.join(', ')}`);
        if (data.liveDemoUrl) console.log(`  实景参考：${data.liveDemoUrl}`);
        return;
      }

      // 3. Backward-compatible fallback to cloud registry for legacy style IDs (server enforces Pro gate)
      console.log(`→ 正在从 ${API_BASE} 拉取风格「${styleId}」(${lang})…`);
      const data = await fetchRegistry(`style=${encodeURIComponent(styleId)}&lang=${lang}`);
      const synced = await writeBundle(cwd, data.files, {
        agents: flags.agents,
        styleId,
        writeRootDesignMd,
      });
      const savedAssets = await downloadAssets(cwd, data.assets);
      console.log(`✓ 已写入 .nibbo/{brief.md, taste.md, story.md, mobile.md, tokens.json, tokens.css, audit.md}`);
      if (savedAssets.length) console.log(`✓ 已下载真材质素材：.nibbo/assets/{${savedAssets.join(', ')}}`);
      console.log(`✓ 已同步 Agent 规则：${synced.written.join(', ')}`);
    } catch (e) {
      console.error('✗', e.message);
      process.exit(1);
    }
    return;
  }

  if (cmd === 'pull') {
    const sid = pos[1];
    if (!sid) {
      console.error('✗ 请提供会话 ID，例如：npx nibbo-cli pull nb_84a2f');
      process.exit(1);
    }
    console.log(`→ 正在拉取 AI 品牌顾问定制会话 ${sid}…`);
    try {
      const data = await fetchRegistry(`session=${encodeURIComponent(sid)}&lang=${lang}`);
      const synced = await writeBundle(cwd, data.files, { agents: flags.agents, styleId: data.styleId || '' });
      console.log(`✓ 已同步定制版 .nibbo/{brief.md, taste.md, story.md, mobile.md, tokens.json, tokens.css}（风格：${data.styleId}）`);
      console.log(`✓ 已同步 Agent 规则：${synced.written.join(', ')}`);
    } catch (e) {
      console.error('✗ 同步失败：', e.message);
      process.exit(1);
    }
    return;
  }

  if (cmd === 'agents' || cmd === 'agent') {
    const sub = pos[1] || 'list';
    if (sub === 'sync' || sub === 'init') {
      try {
        const skillSrcPath = path.join(__dirname, '..', 'skill', 'SKILL.md');
        const installHooks = Boolean(flags.hooks);
        const synced = await syncAgentRules(cwd, {
          agents: typeof flags.agents === 'string' ? flags.agents : pos.slice(2).join(','),
          skillSrcPath,
          includeDefaults: true,
          installHooks,
        });
        if (flags.json) {
          console.log(JSON.stringify({ ok: true, ...synced }, null, 2));
        } else {
          console.log(
            lang === 'zh'
              ? `✓ 已从单一规范源同步 ${synced.written.length} 个 Agent 规则与配置文件：`
              : `✓ Synced ${synced.written.length} agent rule & config files from single source:`
          );
          for (const f of synced.written) console.log(`  · ${f}`);
          if (installHooks && synced.hooks?.length) {
            const h = synced.hooks[0];
            console.log(
              lang === 'zh'
                ? `✓ 已配置 Claude Code Stop Hook（${h.path} → ${h.command}）`
                : `✓ Installed Claude Code Stop Hook (${h.path} → ${h.command})`
            );
          }
        }
      } catch (e) {
        console.error('✗', e.message);
        process.exit(1);
      }
      return;
    }
    if (flags.json) {
      console.log(JSON.stringify(AGENT_MATRIX, null, 2));
      return;
    }
    console.log('\n' + formatCompatibilityTable(lang) + '\n');
    return;
  }

  if (cmd === 'feedback') {
    try {
      const payload = await buildFeedbackPayload({ pos, flags, cwd, lang, cliVersion: VERSION });
      if (flags['dry-run']) {
        console.log(JSON.stringify(payload, null, 2));
        return;
      }
      const cfg = await readConfig();
      const headers = cfg.token ? { Authorization: `Bearer ${cfg.token}` } : {};
      const res = await postJson('/api/feedback?a=submit', payload, headers);
      if (!res.ok) throw new Error(res.data?.error || `HTTP ${res.status}`);
      console.log(
        lang === 'zh'
          ? `✓ 反馈已提交（编号 ${res.data.id}，类型：${payload.category}）。感谢帮忙打磨 Nibbo！`
          : `✓ Feedback submitted (id: ${res.data.id}, category: ${payload.category}). Thank you!`
      );
    } catch (e) {
      console.error('✗', e.message);
      process.exit(1);
    }
    return;
  }

  if (cmd === 'preview') {
    const target = pos[1] || (typeof flags.url === 'string' ? flags.url : '');
    const port = flags.port ? Number(flags.port) : 4178;
    const devices = typeof flags.devices === 'string'
      ? flags.devices.split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
      : undefined;
    try {
      const srv = await startPreviewServer({ cwd, target, port, devices, lang });
      console.log(lang === 'zh' ? `\n✓ Nibbo 多尺寸预览已启动：${srv.url}` : `\n✓ Nibbo Preview running at ${srv.url}`);
      console.log(lang === 'zh' ? '  支持：iPhone SE / iPhone 15 Pro / Android / iPad / Desktop · 切主题 · 安全区标尺 · 文件修改热更新' : '  Devices: iPhone SE / iPhone 15 Pro / Android / iPad / Desktop · live theme switch · safe-area guides · auto-reload');
      console.log(lang === 'zh' ? '  按 Ctrl+C 退出。\n' : '  Press Ctrl+C to stop.\n');
      if (!flags['no-browser'] && !flags['no-open'] && !process.env.CI) openBrowser(srv.url);
      await new Promise(resolve => {
        const stop = () => srv.close().then(resolve);
        process.once('SIGINT', stop);
        process.once('SIGTERM', stop);
      });
    } catch (e) {
      console.error('✗', e.message);
      process.exit(1);
    }
    return;
  }

  if (cmd === 'template' || cmd === 'templates') {
    const sub = pos[1] || 'list';
    if (sub === 'list') {
      console.log(lang === 'zh' ? '\nNibbo 系统应用模板：\n' : '\nNibbo system templates:\n');
      for (const tpl of TEMPLATES) {
        console.log(`  · ${tpl.id.padEnd(16)} ${tpl.name[lang]}`);
        console.log(`    ${tpl.summary[lang]}\n`);
      }
      console.log(lang === 'zh' ? '用法：npx nibbo-cli template init ai-companion --dir ./my-companion-app\n' : 'Usage: npx nibbo-cli template init ai-companion --dir ./my-companion-app\n');
      return;
    }
    const tplId = sub === 'init' ? (pos[2] || 'ai-companion') : sub;
    try {
      const skillSrcPath = path.join(__dirname, '..', 'skill', 'SKILL.md');
      const targets = typeof flags.to === 'string' ? flags.to.split(',').map(s => s.trim().toLowerCase()).filter(Boolean) : null;
      const out = await scaffoldTemplate(tplId, cwd, {
        lang,
        targets,
        skillSrcPath,
        agents: flags.agents ? String(flags.agents).split(',') : [],
      });
      console.log(lang === 'zh' ? `✓ 已生成「${out.templateId}」模板到 ${cwd}` : `✓ Scaffolded "${out.templateId}" into ${cwd}`);
      console.log(`  风格：${out.styleId} · 主题：${out.themes.join(', ')}`);
      console.log(`  多端导出：.nibbo/export/{${out.exported.join(', ')}}`);
      console.log(`  Agent 规则：${out.agentFiles.join(', ')}`);
      console.log(lang === 'zh' ? `\n下一步：\n  npx nibbo-cli preview ${cwd}\n  npx nibbo-cli check --mobile --strict --dir ${cwd}\n` : `\nNext:\n  npx nibbo-cli preview ${cwd}\n  npx nibbo-cli check --mobile --strict --dir ${cwd}\n`);
    } catch (e) {
      console.error('✗', e.message);
      process.exit(1);
    }
    return;
  }

  if (cmd === 'theme' || cmd === 'themes') {
    await cmdTheme(pos, flags, cwd, lang);
    return;
  }

  if (cmd === 'export') {
    if (typeof flags.style === 'string' && flags.style.trim()) {
      try {
        const catRes = await loadCatalog({
          apiBase: API_BASE,
          refresh: Boolean(flags.refresh),
          offline: Boolean(flags.offline),
        });
        const uni = findSystemInCatalog(catRes.catalog, flags.style.trim());
        if (uni && !isSystemFree(uni, catRes.catalog)) {
          await requireProSystemFromServer(uni, { lang, offline: Boolean(flags.offline) });
        }
      } catch (e) {
        console.error('✗', e.message);
        process.exit(1);
      }
    }
    await cmdExport(flags, cwd, lang);
    return;
  }

  if (cmd === 'wish') {
    const rawWish = pos.slice(1).join(' ').trim();
    const refs = typeof flags.ref === 'string'
      ? flags.ref.split(',').map(s => s.trim()).filter(Boolean)
      : [];
    try {
      const res = await createWishBrief(cwd, {
        wish: rawWish,
        brandName: typeof flags.brand === 'string' ? flags.brand : '',
        anchors: refs,
        lang,
      });
      if (flags.json) console.log(JSON.stringify(res, null, 2));
      else {
        console.log(
          lang === 'zh'
            ? `\n✦ 已立下世界级愿望契约：${res.wishPath}${res.dnaCreated ? ` & ${res.dnaPath}` : ''}\n  原始愿望：${res.wish.rawWish}\n  硬红线：必须交付「活交互物理 + 分层视觉景深 + 下半页世界延续 + 多态自检」，禁止微调敷衍。\n  下一步：确立 1–3 张视觉锚点 → 填写 .nibbo/anchor-dna.json → npx nibbo-cli anchor lock → 建造后运行 anchor compare 验收。\n`
            : `\n✦ Armed World-Class Wish Contract: ${res.wishPath}${res.dnaCreated ? ` & ${res.dnaPath}` : ''}\n  Wish: ${res.wish.rawWish}\n  Bar: Living physics + separated depth layers + lower-band metamorphosis + multi-state proof.\n`
        );
      }
    } catch (e) {
      console.error('✗', e.message);
      process.exit(1);
    }
    return;
  }

  if (cmd === 'anchor' || cmd === 'anchors') {
    const sub = (pos[1] || '').toLowerCase();
    if (sub === 'init') {
      try {
        const brandName = typeof flags.brand === 'string' ? flags.brand : pos[2] || 'Untitled Brand';
        const anchorFiles = pos.slice(flags.brand ? 2 : 3);
        const res = await initAnchorDna(cwd, {
          brandName,
          brief: typeof flags.brief === 'string' ? flags.brief : undefined,
          anchors: anchorFiles,
        });
        if (flags.json) console.log(JSON.stringify({ ok: true, path: res.path, dna: res.dna }, null, 2));
        else {
          console.log(
            lang === 'zh'
              ? `\n✓ 已创建视觉锚点基因模板：.nibbo/anchor-dna.json\n  请直接让大模型查看你的 1–3 张视觉锚点图（角色支持 evoke 意象联想 / translate 元素转译 / feature 主角登场），填写后运行：\n  npx nibbo-cli anchor lock\n`
              : `\n✓ Created .nibbo/anchor-dna.json\n  Inspect your 1-3 visual anchor images directly with vision (roles: evoke | translate | feature), fill in what you observe, then run:\n  npx nibbo-cli anchor lock\n`
          );
        }
      } catch (e) {
        console.error('✗', e.message);
        process.exit(1);
      }
      return;
    }

    if (sub === 'lock') {
      try {
        const res = await lockAnchorDna(cwd, {
          dnaFile: typeof flags.dna === 'string' ? flags.dna : undefined,
          writeRootDesignMd: !flags['no-root-design-md'],
        });
        if (flags.json) console.log(JSON.stringify(res, null, 2));
        else console.log(formatAnchorLockReport(res, { lang }));
      } catch (e) {
        console.error('✗', e.message);
        process.exit(1);
      }
      return;
    }

    if (sub === 'compare') {
      const entry = pos[2] || (typeof flags.entry === 'string' ? flags.entry : 'index.html');
      try {
        const res = await buildAnchorCompareSheet(cwd, {
          entry,
          url: typeof flags.url === 'string' ? flags.url : '',
          dnaFile: typeof flags.dna === 'string' ? flags.dna : undefined,
          outFile: typeof flags.out === 'string' ? flags.out : undefined,
          interactSelector: typeof flags.interact === 'string' ? flags.interact : '',
        });
        if (flags.json) console.log(JSON.stringify(res, null, 2));
        else {
          const aliveText = res.interactionTested
            ? res.interactionMoved
              ? (lang === 'zh' ? ` · 实测交互「${res.interactionLabel}」画面真实变化 ✓` : ` · Live interaction "${res.interactionLabel}" ALIVE ✓`)
              : (lang === 'zh' ? ` · 警告：触发「${res.interactionLabel}」后画面未产生可见变化！` : ` · WARNING: trigger "${res.interactionLabel}" produced static frame!`)
            : '';
          console.log(
            lang === 'zh'
              ? `\n✓ 已生成「视觉锚点 vs 多态实景」世界级验收对照图：${res.comparePath}\n  桌面溢出：${res.desktopOverflow ? '有' : '0'} · 手机(390px)溢出：${res.mobileOverflow ? '有' : '0'}${aliveText}\n  请直接打开 ${res.comparePath} 按世界级标准严查：\n  1. 截图防抄测试：如果别人只截一张锚点图或首屏丢给普通 AI，他抄得走这页的活交互与景深吗？抄得走就推倒重做！\n  2. 意象一致性：即便锚点没有贴进网页，陌生人看右图能否自然联想到左图的气质与分寸？\n  3. 下半页防泄气：第 2–4 屏是否延续了同一世界，绝不退化成普通白卡片？\n`
              : `\n✓ Generated World-Class Multi-State Anchor Compare Sheet: ${res.comparePath}\n  Desktop overflow: ${res.desktopOverflow} · Mobile(390px) overflow: ${res.mobileOverflow}${aliveText}\n`
          );
        }
      } catch (e) {
        console.error('✗', e.message);
        process.exit(1);
      }
      return;
    }

    console.error(
      lang === 'zh'
        ? '✗ 用法：npx nibbo-cli anchor <init|lock|compare> [选项]\n  init    创建 .nibbo/anchor-dna.json 模板\n  lock    按大模型看图结果做 OKLCH 锁色并编译 tokens.css + DESIGN.md + lock.json\n  compare 生成 .nibbo/anchor-compare.jpg（锚点图 vs 桌面/下半页/手机实景对照图）'
        : '✗ Usage: npx nibbo-cli anchor <init|lock|compare> [options]'
    );
    process.exit(1);
  }

  if (cmd === 'lock') {
    if (typeof flags.style === 'string' && flags.style.trim()) {
      try {
        const catRes = await loadCatalog({
          apiBase: API_BASE,
          refresh: Boolean(flags.refresh),
          offline: Boolean(flags.offline),
        });
        const uni = findSystemInCatalog(catRes.catalog, flags.style.trim());
        if (uni && !isSystemFree(uni, catRes.catalog)) {
          await requireProSystemFromServer(uni, { lang, offline: Boolean(flags.offline) });
        }
      } catch (e) {
        console.error('✗', e.message);
        process.exit(1);
      }
    }
    const entry = pos[1] || (typeof flags.entry === 'string' ? flags.entry : 'index.html');
    try {
      const lock = await lockProject(cwd, { entry, lang });
      if (flags.json) {
        console.log(JSON.stringify({ ok: true, ...lock }, null, 2));
      } else {
        console.log(lang === 'zh' ? `\n✓ 已锁定项目设计 DNA（基于 ${entry}）` : `\n✓ Locked project Design DNA (from ${entry})`);
        console.log(`  Tokens: ${Object.keys(lock.tokenVars).length} · Hexes: ${lock.approvedHexes.length} · Primitives: ${lock.primitiveClasses.length}`);
        console.log(lang === 'zh' ? '  已写入：.nibbo/lock.json 与 .nibbo/primitives.md\n  后续新对话加页面后，运行 npx nibbo-cli drift-check <新页面> 校验零跑偏。\n' : '  Wrote: .nibbo/lock.json & .nibbo/primitives.md\n  After adding new pages in future sessions, run `npx nibbo-cli drift-check <page>`.\n');
      }
    } catch (e) {
      console.error('✗', e.message);
      process.exit(1);
    }
    return;
  }

  if (cmd === 'drift-check' || cmd === 'drift') {
    const target = pos[1] || (typeof flags.entry === 'string' ? flags.entry : '');
    const report = await driftCheckProject(cwd, { target });
    if (flags.json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(lang === 'zh' ? `\nNibbo 多轮一致性漂移门禁（${target || cwd}）\n` : `\nNibbo multi-turn drift check (${target || cwd})\n`);
      for (const p of report.passes) console.log(`  ✓  ${p}`);
      for (const issue of report.issues) console.log(`  ✗  [${issue.check}]${issue.file ? ` ${issue.file}:` : ''} ${issue.detail}`);
      console.log('');
    }
    if (!report.passed) process.exitCode = 1;
    return;
  }

  if (cmd === 'check') {
    const strict = Boolean(flags.strict);
    const mobile = Boolean(flags.mobile);
    const slop = flags.slop !== undefined ? Boolean(flags.slop) : !flags['no-slop'];
    const withBrowser = Boolean(flags.browser);
    const asJson = Boolean(flags.json);
    const checks = [
      '.nibbo/brief.md',
      '.nibbo/taste.md',
      '.nibbo/story.md',
      '.nibbo/tokens.css',
      '.agents/skills/nibbo-taste/SKILL.md',
      'AGENTS.md',
    ];
    if (mobile) checks.splice(4, 0, '.nibbo/mobile.md');
    const contract = [];
    for (const rel of checks) contract.push({ file: rel, present: await exists(path.join(cwd, rel)) });
    const report = await checkProject(cwd, { mobile, slop });
    let browserGate = null;
    if (withBrowser) {
      browserGate = await runGate({
        cwd,
        entry: pos[1] || (typeof flags.entry === 'string' ? flags.entry : ''),
        url: typeof flags.url === 'string' ? flags.url.trim() : '',
        browserOnly: true,
        shoot: Boolean(flags.shoot),
      });
    }
    const failing = !report.missingTokens && (report.errors > 0 || (strict && report.warnings > 0));
    const browserFailing = Boolean(browserGate && !browserGate.ok);
    if (asJson) {
      console.log(
        JSON.stringify(
          {
            ok: !failing && !report.missingTokens && !browserFailing,
            contract,
            ...report,
            ...(browserGate ? { browser: browserGate } : {}),
          },
          null,
          2
        )
      );
    } else {
      console.log(lang === 'zh' ? `\nNibbo 规范检查（${cwd}）\n` : `\nNibbo check (${cwd})\n`);
      for (const c of contract) console.log(`  ${c.present ? '✓' : '✗'}  ${c.file}`);
      if (contract.some(c => !c.present)) console.log(lang === 'zh' ? '\n  提示：运行 npx nibbo-cli init 一键补齐缺失项。' : '\n  Tip: run npx nibbo-cli init to add the missing files.');
      console.log('\n' + formatReport(report, { lang, strict }) + '\n');
      if (browserGate) {
        console.log(formatGateReport(browserGate, { lang }) + '\n');
      }
      if (failing || browserFailing || report.warnings > 0) {
        console.log(
          lang === 'zh'
            ? '  遇到误报或有改进建议？运行 npx nibbo-cli feedback --category check --message "..." 直接同步到作者后台。\n'
            : '  Hit a false positive or have a rule idea? Run `npx nibbo-cli feedback --category check --message "..."`.\n'
        );
      }
    }
    if (report.missingTokens || failing || browserFailing) process.exitCode = 1;
    return;
  }

  printHelp();
}

main().catch(err => {
  console.error('✗ Nibbo CLI error:', err.message);
  process.exit(1);
});
