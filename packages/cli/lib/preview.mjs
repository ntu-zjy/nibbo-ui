// `nibbo-cli preview` — zero-dependency local multi-viewport live preview studio.
// Previews a local HTML file, static folder, dev server URL, or a live Nibbo token & mobile UI specimen
// side-by-side across iPhone SE (375), iPhone 15 Pro (393), Android (412), iPad (768) and Desktop (1280),
// with live theme switching, safe-area guides, and real-time `nibbo-cli check --mobile` status.
import http from 'node:http';
import { watch } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { NS } from './tokens.mjs';
import { loadBaseDoc, loadThemes } from './project.mjs';
import { toFullCss } from './export.mjs';
import { checkProject } from './check.mjs';

export const DEVICES = [
  { id: 'se', label: 'iPhone SE', width: 375, height: 667, safeTop: 20, safeBottom: 0, kind: 'phone' },
  { id: 'iphone', label: 'iPhone 15 Pro', width: 393, height: 852, safeTop: 59, safeBottom: 34, kind: 'phone' },
  { id: 'android', label: 'Android', width: 412, height: 915, safeTop: 32, safeBottom: 24, kind: 'phone' },
  { id: 'tablet', label: 'iPad Mini', width: 768, height: 1024, safeTop: 24, safeBottom: 20, kind: 'tablet' },
  { id: 'desktop', label: 'Desktop', width: 1280, height: 800, safeTop: 0, safeBottom: 0, kind: 'desktop' },
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ico': 'image/x-icon',
};

const BRIDGE_SCRIPT = `<script>
window.addEventListener('message', function(e) {
  if (!e.data || e.data.type !== 'nibbo:theme') return;
  if (e.data.theme && e.data.theme !== 'base') document.documentElement.setAttribute('data-theme', e.data.theme);
  else document.documentElement.removeAttribute('data-theme');
});
</script>`;

function escHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderSpecimenHtml(doc, themes, lang = 'zh') {
  const meta = doc?.$extensions?.[NS] || {};
  const styleId = meta.styleId || 'nibbo';
  const styleName = meta.name?.[lang] || styleId;
  const css = doc ? toFullCss(doc, themes) : ':root{--nb-bg:#f7f7f5;--nb-surface:#ffffff;--nb-ink:#111110;--nb-ink-muted:#6b6a66;--nb-accent:#111110;--nb-accent-ink:#ffffff;--nb-accent-text:#111110;--nb-accent-subtle:#ececeb;--nb-border:#e5e5e2;--nb-radius-sm:6px;--nb-radius-md:12px;--nb-radius-lg:18px;--nb-mobile-page-padding:16px;--nb-mobile-card-gap:12px;--nb-mobile-tabbar-height:56px;--nb-mobile-touch-ios:44px;--nb-mobile-input-font:16px;--nb-mobile-sheet-radius:20px;--nb-font-display:system-ui,sans-serif;--nb-font-body:system-ui,sans-serif;--nb-leading-cjk:1.7;--nb-text-h1:28px;--nb-text-h2:22px;--nb-text-body:16px;--nb-text-body-sm:14px;--nb-text-caption:12px;}';
  const zh = lang === 'zh';
  const swatches = ['bg', 'surface', 'ink', 'ink-muted', 'accent', 'accent-text', 'success', 'warning', 'danger'];

  return `<!doctype html>
<html lang="${zh ? 'zh-CN' : 'en'}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>${escHtml(styleName)} · Nibbo Specimen</title>
<style>
${css}
*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  min-height: 100dvh;
  background: var(--nb-bg);
  color: var(--nb-ink);
  font-family: var(--nb-font-body, system-ui, sans-serif);
  font-size: var(--nb-text-body, 16px);
  line-height: var(--nb-leading-cjk, 1.68);
  -webkit-font-smoothing: antialiased;
}
.app {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  max-width: 720px;
  margin: 0 auto;
}
.topbar {
  position: sticky;
  top: 0;
  z-index: 10;
  min-height: var(--nb-mobile-nav-height, 48px);
  padding: max(12px, env(safe-area-inset-top)) var(--nb-mobile-page-padding, 16px) 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: var(--nb-bg);
  border-bottom: 1px solid var(--nb-border, var(--nb-rule));
}
.brand {
  font-family: var(--nb-font-display, var(--nb-font-body));
  font-weight: var(--nb-weight-display, 700);
  font-size: var(--nb-text-h3, 18px);
  letter-spacing: var(--nb-tracking-h2, -0.01em);
}
.pill {
  display: inline-flex;
  align-items: center;
  min-height: 30px;
  padding: 0 10px;
  border-radius: var(--nb-radius-pill, var(--nb-radius-sm, 6px));
  background: var(--nb-accent-subtle);
  color: var(--nb-accent-text, var(--nb-accent));
  font-size: var(--nb-text-caption, 12px);
  font-weight: 600;
}
main {
  flex: 1;
  padding: 20px var(--nb-mobile-page-padding, 16px) calc(var(--nb-mobile-tabbar-height, 56px) + 28px);
  display: grid;
  gap: var(--nb-mobile-card-gap, 14px);
}
h1 {
  margin: 0 0 6px;
  font-family: var(--nb-font-display, var(--nb-font-body));
  font-size: var(--nb-text-h1, 28px);
  font-weight: var(--nb-weight-display, 700);
  line-height: 1.15;
}
.muted { color: var(--nb-ink-muted); font-size: var(--nb-text-body-sm, 14px); margin: 0; }
.card {
  background: var(--nb-surface);
  border: 1px solid var(--nb-border, var(--nb-rule));
  border-radius: var(--nb-radius-md, 12px);
  padding: 16px;
  box-shadow: var(--nb-shadow-sm);
}
.card-title { font-weight: 600; font-size: var(--nb-text-body, 16px); margin: 0 0 4px; }
.cta-row { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 14px; }
.btn {
  min-height: var(--nb-mobile-touch-ios, 44px);
  padding: 0 16px;
  border-radius: var(--nb-radius-sm, 8px);
  border: 1px solid transparent;
  font: inherit;
  font-size: var(--nb-text-label, 14px);
  font-weight: 600;
  cursor: pointer;
}
.btn-primary { background: var(--nb-accent); color: var(--nb-accent-ink); }
.btn-ghost { background: transparent; color: var(--nb-ink); border-color: var(--nb-border, var(--nb-rule)); }
.field {
  width: 100%;
  min-height: var(--nb-mobile-touch-ios, 44px);
  padding: 0 12px;
  border-radius: var(--nb-radius-sm, 8px);
  border: 1px solid var(--nb-border, var(--nb-rule));
  background: var(--nb-bg);
  color: var(--nb-ink);
  font-size: var(--nb-mobile-input-font, 16px);
}
.swatches {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(92px, 1fr));
  gap: 8px;
}
.sw {
  border: 1px solid var(--nb-border, var(--nb-rule));
  border-radius: var(--nb-radius-sm, 8px);
  overflow: hidden;
  font-size: 11px;
}
.sw-chip { height: 34px; }
.sw-name { padding: 4px 6px; background: var(--nb-surface); color: var(--nb-ink-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tabbar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  max-width: 720px;
  margin: 0 auto;
  min-height: var(--nb-mobile-tabbar-height, 56px);
  padding: 6px 12px max(8px, env(safe-area-inset-bottom));
  background: var(--nb-surface);
  border-top: 1px solid var(--nb-border, var(--nb-rule));
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
}
.tab {
  min-height: var(--nb-mobile-touch-ios, 44px);
  border: 0;
  background: transparent;
  color: var(--nb-ink-muted);
  border-radius: var(--nb-radius-sm, 8px);
  font: inherit;
  font-size: var(--nb-text-caption, 12px);
  font-weight: 500;
  cursor: pointer;
}
.tab.active {
  background: var(--nb-accent-subtle);
  color: var(--nb-accent-text, var(--nb-accent));
  font-weight: 600;
}
</style>
</head>
<body>
<div class="app">
  <header class="topbar">
    <span class="brand">${escHtml(styleName)}</span>
    <span class="pill">${escHtml(styleId)}</span>
  </header>
  <main>
    <section>
      <h1>${zh ? '多尺寸实时设计样本' : 'Multi-device live specimen'}</h1>
      <p class="muted">${zh ? '直接读取当前项目的 .nibbo/tokens.json 与所有配色主题，验证触控热区、字阶和对比度。' : 'Rendered directly from .nibbo/tokens.json and every theme to verify type scale, contrast and touch targets.'}</p>
      <div class="cta-row">
        <button class="btn btn-primary" type="button">${zh ? '主按钮（44px）' : 'Primary (44px)'}</button>
        <button class="btn btn-ghost" type="button">${zh ? '次按钮' : 'Secondary'}</button>
      </div>
    </section>

    <section class="card">
      <p class="card-title">${zh ? '输入框防 iOS 放大（16px）' : 'Input (16px, no iOS zoom)'}</p>
      <p class="muted" style="margin-bottom:10px">${zh ? '点击输入时页面不会意外缩放，边框与文字对比度达标。' : '16px input size keeps iOS Safari from auto-zooming on focus.'}</p>
      <input class="field" type="text" placeholder="${zh ? '输入一句话试试…' : 'Type a message…'}" />
    </section>

    <section class="card">
      <p class="card-title" style="margin-bottom:10px">${zh ? '核心色板与状态色' : 'Core & status tokens'}</p>
      <div class="swatches">
        ${swatches.map(s => `<div class="sw"><div class="sw-chip" style="background:var(--nb-${s})"></div><div class="sw-name">${s}</div></div>`).join('')}
      </div>
    </section>
  </main>
  <nav class="tabbar" aria-label="Bottom tabs">
    <button class="tab active" type="button">${zh ? '首页' : 'Home'}</button>
    <button class="tab" type="button">${zh ? '记录' : 'Feed'}</button>
    <button class="tab" type="button">${zh ? '主题' : 'Themes'}</button>
    <button class="tab" type="button">${zh ? '我的' : 'Profile'}</button>
  </nav>
</div>
${BRIDGE_SCRIPT}
</body>
</html>`;
}

function renderShellHtml({ frameUrl, styleId, themes, selectedDevices, lang = 'zh', modeLabel }) {
  const zh = lang === 'zh';
  const themeList = [{ name: 'base', label: zh ? '基础' : 'Base' }, ...themes.map(t => ({ name: t.$extensions[NS].theme, label: t.$extensions[NS].label || t.$extensions[NS].theme }))];
  return `<!doctype html>
<html lang="${zh ? 'zh-CN' : 'en'}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Nibbo Preview · ${escHtml(styleId || 'Workspace')}</title>
<style>
*, *::before, *::after { box-sizing: border-box; }
body {
  margin: 0;
  background: #f5f5f3;
  color: #111110;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif;
  min-height: 100dvh;
}
.bar {
  position: sticky;
  top: 0;
  z-index: 40;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 14px;
  padding: 10px 18px;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid #e5e5e2;
  font-size: 13px;
}
.logo { font-weight: 700; letter-spacing: -0.02em; display: inline-flex; align-items: center; gap: 6px; }
.meta { color: #6b6a66; font-size: 12px; }
.group { display: inline-flex; align-items: center; gap: 4px; background: #efefec; padding: 3px; border-radius: 999px; }
.chip {
  border: 0;
  background: transparent;
  color: #444440;
  padding: 5px 10px;
  border-radius: 999px;
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.chip[aria-pressed="true"] { background: #111110; color: #fff; font-weight: 600; }
.badge {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  background: #e9f6ee;
  color: #15623a;
}
.badge.warn { background: #fef4dd; color: #8a5600; }
.badge.err { background: #fdeaea; color: #a71d2a; }
.stage {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: center;
  gap: 28px;
  padding: 24px 20px 48px;
}
.device {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.device-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-size: 12px;
  color: #555550;
  padding: 0 4px;
}
.device-head strong { color: #111110; font-weight: 600; }
.bezel {
  position: relative;
  background: #141413;
  padding: 10px;
  border-radius: 34px;
  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.14);
}
.bezel.desktop { border-radius: 14px; padding: 8px; }
.screen {
  position: relative;
  overflow: hidden;
  border-radius: 24px;
  background: #fff;
}
.bezel.desktop .screen { border-radius: 8px; }
.screen iframe {
  display: block;
  border: 0;
  width: 100%;
  height: 100%;
  background: #fff;
}
.safe-top, .safe-bottom {
  position: absolute;
  left: 0;
  right: 0;
  pointer-events: none;
  display: none;
  z-index: 5;
}
.show-safe .safe-top, .show-safe .safe-bottom { display: flex; align-items: center; justify-content: center; }
.safe-top {
  top: 0;
  background: rgba(235, 87, 87, 0.16);
  border-bottom: 1px dashed rgba(200, 40, 40, 0.65);
  color: #a31d1d;
  font-size: 10px;
  font-weight: 600;
}
.safe-bottom {
  bottom: 0;
  background: rgba(235, 87, 87, 0.16);
  border-top: 1px dashed rgba(200, 40, 40, 0.65);
  color: #a31d1d;
  font-size: 10px;
  font-weight: 600;
}
</style>
</head>
<body>
<header class="bar">
  <span class="logo">Nibbo Preview</span>
  <span class="meta">${escHtml(modeLabel)}</span>

  <div class="group" id="device-group" role="group" aria-label="Devices"></div>
  <div class="group" id="theme-group" role="group" aria-label="Themes"></div>
  <button class="chip" id="rotate-btn" type="button" aria-pressed="false">${zh ? '横屏' : 'Rotate'}</button>
  <button class="chip" id="safe-btn" type="button" aria-pressed="true">${zh ? '安全区标尺' : 'Safe area'}</button>
  <span class="badge" id="check-badge">${zh ? '检查中…' : 'Checking…'}</span>
</header>
<main class="stage show-safe" id="stage"></main>
<script>
const DEVICES = ${JSON.stringify(DEVICES)};
const THEMES = ${JSON.stringify(themeList)};
const FRAME_URL = ${JSON.stringify(frameUrl)};
const ZH = ${JSON.stringify(zh)};
let active = new Set(${JSON.stringify(selectedDevices)});
let currentTheme = 'base';
let rotated = false;
let showSafe = true;

function broadcastTheme() {
  document.querySelectorAll('iframe').forEach(f => {
    try { f.contentWindow.postMessage({ type: 'nibbo:theme', theme: currentTheme }, '*'); } catch {}
  });
}

function renderBar() {
  const dg = document.getElementById('device-group');
  dg.innerHTML = DEVICES.map(d =>
    '<button class="chip" type="button" data-dev="' + d.id + '" aria-pressed="' + active.has(d.id) + '">' + d.label + ' ' + d.width + '</button>'
  ).join('');
  dg.querySelectorAll('button').forEach(b => b.onclick = () => {
    const id = b.dataset.dev;
    if (active.has(id) && active.size > 1) active.delete(id);
    else active.add(id);
    renderBar();
    renderStage();
  });

  const tg = document.getElementById('theme-group');
  tg.innerHTML = THEMES.map(t =>
    '<button class="chip" type="button" data-theme="' + t.name + '" aria-pressed="' + (currentTheme === t.name) + '">' + t.label + '</button>'
  ).join('');
  tg.querySelectorAll('button').forEach(b => b.onclick = () => {
    currentTheme = b.dataset.theme;
    renderBar();
    broadcastTheme();
  });

  document.getElementById('rotate-btn').setAttribute('aria-pressed', String(rotated));
  document.getElementById('safe-btn').setAttribute('aria-pressed', String(showSafe));
}

function renderStage() {
  const stage = document.getElementById('stage');
  stage.classList.toggle('show-safe', showSafe);
  const chosen = DEVICES.filter(d => active.has(d.id));
  stage.innerHTML = chosen.map(d => {
    const w = rotated && d.kind !== 'desktop' ? d.height : d.width;
    const h = rotated && d.kind !== 'desktop' ? d.width : d.height;
    const maxW = Math.min(w, Math.max(320, window.innerWidth - 64));
    const scale = w > maxW ? maxW / w : 1;
    return '<section class="device">' +
      '<div class="device-head"><strong>' + d.label + '</strong><span>' + w + ' × ' + h + 'px' + (scale < 1 ? ' (' + Math.round(scale * 100) + '%)' : '') + '</span></div>' +
      '<div class="bezel ' + d.kind + '" style="width:' + Math.round(w * scale + (d.kind === 'desktop' ? 16 : 20)) + 'px">' +
        '<div class="screen" style="width:' + Math.round(w * scale) + 'px;height:' + Math.round(h * scale) + 'px">' +
          (d.safeTop ? '<div class="safe-top" style="height:' + Math.round(d.safeTop * scale) + 'px">safe-top ' + d.safeTop + 'px</div>' : '') +
          '<iframe src="' + FRAME_URL + '" style="width:' + w + 'px;height:' + h + 'px;transform:scale(' + scale + ');transform-origin:0 0"></iframe>' +
          (d.safeBottom ? '<div class="safe-bottom" style="height:' + Math.round(d.safeBottom * scale) + 'px">safe-bottom ' + d.safeBottom + 'px</div>' : '') +
        '</div>' +
      '</div>' +
    '</section>';
  }).join('');
  stage.querySelectorAll('iframe').forEach(f => f.addEventListener('load', broadcastTheme));
}

document.getElementById('rotate-btn').onclick = () => { rotated = !rotated; renderBar(); renderStage(); };
document.getElementById('safe-btn').onclick = () => { showSafe = !showSafe; renderBar(); renderStage(); };

async function refreshStatus() {
  try {
    const r = await fetch('/__nibbo/status');
    const data = await r.json();
    const el = document.getElementById('check-badge');
    if (data.missingTokens) {
      el.className = 'badge warn';
      el.textContent = ZH ? '未初始化 .nibbo/' : 'No .nibbo/ tokens';
    } else if (data.errors > 0) {
      el.className = 'badge err';
      el.textContent = '✗ ' + data.errors + (ZH ? ' 处错误 · ' : ' errors · ') + data.warnings + (ZH ? ' 提醒' : ' warn');
    } else if (data.warnings > 0) {
      el.className = 'badge warn';
      el.textContent = '! 0 ' + (ZH ? '错误 · ' : 'err · ') + data.warnings + (ZH ? ' 提醒' : ' warn');
    } else {
      el.className = 'badge';
      el.textContent = ZH ? '✓ 规范与手机检查通过' : '✓ Tokens & mobile check passed';
    }
  } catch {}
}

renderBar();
renderStage();
refreshStatus();

try {
  const es = new EventSource('/__nibbo/events');
  es.onmessage = () => {
    refreshStatus();
    document.querySelectorAll('iframe').forEach(f => {
      try { f.contentWindow.location.reload(); } catch { f.src = f.src; }
    });
  };
} catch {}
</script>
</body>
</html>`;
}

async function resolveStaticTarget(cwd, target) {
  if (!target) {
    // Auto-detect index.html in cwd if present? Only when explicitly passed; default shows Specimen unless index.html is passed
    return { mode: 'specimen', frameUrl: '/__nibbo/specimen', rootDir: null, entryFile: null };
  }
  if (/^https?:\/\//i.test(target)) {
    return { mode: 'url', frameUrl: target, rootDir: null, entryFile: null };
  }
  const abs = path.resolve(cwd, target);
  const st = await stat(abs).catch(() => null);
  if (!st) throw new Error(`找不到预览目标：${target}`);
  if (st.isFile()) {
    return { mode: 'static', frameUrl: `/__nibbo/app/${path.basename(abs)}`, rootDir: path.dirname(abs), entryFile: path.basename(abs) };
  }
  return { mode: 'static', frameUrl: '/__nibbo/app/index.html', rootDir: abs, entryFile: 'index.html' };
}

export async function startPreviewServer({
  cwd = process.cwd(),
  target = '',
  port = 4178,
  host = '127.0.0.1',
  devices = ['se', 'iphone', 'android'],
  lang = 'zh',
  watchFiles = true,
} = {}) {
  const resolved = await resolveStaticTarget(cwd, target);
  const validDevices = devices.filter(id => DEVICES.some(d => d.id === id));
  const selectedDevices = validDevices.length ? validDevices : ['se', 'iphone', 'android'];
  const clients = new Set();
  const watchers = [];

  if (watchFiles) {
    let timer = null;
    const bump = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        for (const res of clients) {
          try {
            res.write(`data: ${Date.now()}\n\n`);
          } catch {}
        }
      }, 150);
    };
    const dirsToWatch = [path.join(cwd, '.nibbo'), resolved.rootDir].filter(Boolean);
    for (const dir of [...new Set(dirsToWatch)]) {
      try {
        const w = watch(dir, { recursive: true }, bump);
        w.on('error', () => {});
        watchers.push(w);
      } catch {}
    }
  }

  const server = http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url || '/', `http://${host}`);
    const p = reqUrl.pathname;

    if (p === '/__nibbo/events') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      });
      res.write(': connected\n\n');
      clients.add(res);
      req.on('close', () => clients.delete(res));
      return;
    }

    if (p === '/__nibbo/status') {
      const report = await checkProject(cwd, { mobile: true }).catch(() => ({ missingTokens: true, errors: 0, warnings: 0 }));
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ ok: report.ok, missingTokens: Boolean(report.missingTokens), styleId: report.styleId, errors: report.errors || 0, warnings: report.warnings || 0, scanned: report.scanned || 0 }));
      return;
    }

    if (p === '/__nibbo/specimen') {
      const [doc, themes] = await Promise.all([loadBaseDoc(cwd), loadThemes(cwd)]);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(renderSpecimenHtml(doc, themes, lang));
      return;
    }

    if (p.startsWith('/__nibbo/.nibbo/')) {
      const nibboRoot = path.resolve(cwd, '.nibbo');
      const candidate = path.resolve(nibboRoot, decodeURIComponent(p.slice('/__nibbo/.nibbo/'.length)));
      if (!candidate.startsWith(nibboRoot + path.sep)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      try {
        const ext = path.extname(candidate).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
        res.end(await readFile(candidate));
      } catch {
        res.writeHead(404);
        res.end('Not found');
      }
      return;
    }

    if (p.startsWith('/__nibbo/app/') && resolved.rootDir) {
      const rel = decodeURIComponent(p.slice('/__nibbo/app/'.length)) || resolved.entryFile || 'index.html';
      const candidate = path.resolve(resolved.rootDir, rel);
      const allowedRoot = path.resolve(resolved.rootDir);
      // Also allow reading .nibbo/ inside cwd when the previewed app imports ../.nibbo/...
      const nibboRoot = path.resolve(cwd, '.nibbo');
      const safe =
        candidate === allowedRoot ||
        candidate.startsWith(allowedRoot + path.sep) ||
        candidate.startsWith(nibboRoot + path.sep);
      if (!safe) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      try {
        let filePath = candidate;
        const st = await stat(filePath);
        if (st.isDirectory()) filePath = path.join(filePath, 'index.html');
        const ext = path.extname(filePath).toLowerCase();
        const raw = await readFile(filePath);
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
        if (ext === '.html' || ext === '.htm') {
          const html = raw.toString('utf8');
          res.end(html.includes('</body>') ? html.replace('</body>', `${BRIDGE_SCRIPT}</body>`) : `${html}${BRIDGE_SCRIPT}`);
        } else {
          res.end(raw);
        }
      } catch {
        res.writeHead(404);
        res.end('Not found');
      }
      return;
    }

    if (p === '/' || p === '/index.html') {
      const [doc, themes] = await Promise.all([loadBaseDoc(cwd), loadThemes(cwd)]);
      const styleId = doc?.$extensions?.[NS]?.styleId || '';
      const modeLabel =
        resolved.mode === 'url'
          ? `URL · ${resolved.frameUrl}`
          : resolved.mode === 'static'
            ? `App · ${path.relative(cwd, resolved.rootDir) || '.'}/${resolved.entryFile}`
            : `Specimen · ${styleId || 'tokens'}`;
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(renderShellHtml({ frameUrl: resolved.frameUrl, styleId, themes, selectedDevices, lang, modeLabel }));
      return;
    }

    res.writeHead(404);
    res.end('Not found');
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
    mode: resolved.mode,
    close: () =>
      new Promise(resolve => {
        for (const w of watchers) try { w.close(); } catch {}
        for (const c of clients) try { c.end(); } catch {}
        clients.clear();
        server.close(() => resolve());
      }),
  };
}
