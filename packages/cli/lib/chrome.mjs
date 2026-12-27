// Headless Chrome, driven directly over its debugging port. No dependencies: Node 22 has WebSocket built in.
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

export const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

export function findChrome({ env = process.env, platform = process.platform, has = fs.existsSync } = {}) {
  const home = os.homedir();
  const mac = (dir) => ['Google Chrome', 'Google Chrome Canary', 'Chromium', 'Microsoft Edge', 'Brave Browser'].map((n) => `${dir}/Applications/${n}.app/Contents/MacOS/${n}`);
  const win = [env.PROGRAMFILES || 'C:\\Program Files', env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)', env.LOCALAPPDATA || path.join(home, 'AppData', 'Local')]
    .flatMap((d) => [['Google', 'Chrome', 'Application', 'chrome.exe'], ['Microsoft', 'Edge', 'Application', 'msedge.exe'], ['Chromium', 'Application', 'chrome.exe']].map((p) => path.join(d, ...p)));
  const names = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'chrome'];
  const linux = [...(env.PATH || '').split(':').filter(Boolean), '/usr/bin', '/usr/local/bin', '/snap/bin'].flatMap((d) => names.map((n) => `${d}/${n}`));
  const list = [env.CHROME_PATH, env.PUPPETEER_EXECUTABLE_PATH, env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, ...(platform === 'darwin' ? [...mac(''), ...mac(home)] : platform === 'win32' ? win : linux)];
  return list.find((f) => f && has(f)) || '';
}

const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };

export function startStaticServer(root) {
  const base = path.resolve(root);
  const srv = http.createServer((req, res) => {
    let f = path.join(base, decodeURIComponent((req.url || '/').split('?')[0]));
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if ((f !== base && !f.startsWith(base + path.sep)) || !fs.existsSync(f)) { res.writeHead(404); res.end('Not Found'); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok({ srv, port: srv.address().port })));
}

// Whatever way this process ends, no browser and no profile folder is left behind
const open = new Set();
const bin = (dir) => { try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 60 }); } catch {} };
process.on('exit', () => { for (const b of open) { try { b.child.kill('SIGKILL'); } catch {} bin(b.dir); } });
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(s, () => { if (open.size) process.exit(1); else process.kill(process.pid, s); });

export async function launchChrome() {
  const chrome = findChrome();
  if (!chrome) throw new Error('NO_CHROME');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nibbo-chrome-'));
  // Library parts that draw with WebGL need a GPU, or its software stand-in
  const gpu = process.env.NIBBO_GPU ? ['--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal', '--enable-gpu'] : ['--enable-unsafe-swiftshader'])] : ['--disable-gpu'];
  const child = spawn(chrome, ['--use-mock-keychain', '--headless=new', ...gpu, '--no-sandbox', '--disable-dev-shm-usage', '--disable-extensions', '--disable-background-networking', '--no-first-run', '--hide-scrollbars', '--remote-debugging-port=0', `--user-data-dir=${dir}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const self = { child, dir };
  open.add(self);
  const gone = new Promise((ok) => child.once('exit', ok));
  let ws;
  // A helper of Chrome may outlive it and hold on to the pipe, which would keep this command from ever ending
  const close = async () => { try { ws?.close(); } catch {} try { child.kill('SIGKILL'); } catch {} await Promise.race([gone, sleep(3000)]); child.stderr.destroy(); child.unref(); bin(dir); open.delete(self); };
  try {
    const port = await new Promise((ok, no) => {
      let err = '';
      const t = setTimeout(() => no(new Error(`Chrome did not start: ${err.slice(-300)}`)), 20000);
      child.stderr.on('data', (b) => { err += b; const m = err.match(/DevTools listening on ws:\/\/[^:]+:(\d+)/); if (m) { clearTimeout(t); ok(m[1]); } });
      child.once('error', (e) => { clearTimeout(t); no(e); });
      child.once('exit', (c) => { clearTimeout(t); no(new Error(`Chrome exited early (${c}): ${err.slice(-300)}`)); });
    });
    const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    ws = new WebSocket(pages.find((p) => p.type === 'page').webSocketDebuggerUrl);
    await new Promise((ok, no) => { ws.addEventListener('open', ok, { once: true }); ws.addEventListener('error', () => no(new Error('Chrome closed the connection')), { once: true }); });
    let seq = 0;
    const waiting = new Map();
    ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); const w = waiting.get(d.id); if (!w) return; waiting.delete(d.id); clearTimeout(w.t); if (d.error) w.no(new Error(d.error.message)); else w.ok(d.result); });
    const send = (method, params = {}) => new Promise((ok, no) => { const id = ++seq; const t = setTimeout(() => { waiting.delete(id); no(new Error(`Chrome took too long: ${method}`)); }, 45000); waiting.set(id, { ok, no, t }); ws.send(JSON.stringify({ id, method, params })); });
    await send('Page.enable');
    await send('Runtime.enable');
    return { send, close };
  } catch (e) { await close(); throw e; }
}

export async function navigateAndSettle(send, url, { width, height, dpr = 1, mobile = false }) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile });
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, ...(mobile ? { maxTouchPoints: 5 } : {}) });
  await send('Page.navigate', { url });
  for (let i = 0; i < 80; i++) { if ((await send('Runtime.evaluate', { expression: 'document.readyState', returnByValue: true })).result?.value === 'complete') break; await sleep(100); }
  await send('Runtime.evaluate', {
    awaitPromise: true, returnByValue: true,
    expression: `(async () => {
      try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]); } catch {}
      const seen = [...document.images].filter((i) => { const s = getComputedStyle(i); return s.display !== 'none' && s.visibility !== 'hidden' && i.offsetParent !== null; });
      await Promise.all(seen.map((i) => i.complete || new Promise((ok) => { i.addEventListener('load', ok, { once: true }); i.addEventListener('error', ok, { once: true }); setTimeout(ok, 2500); })));
      return true;
    })()`,
  });
  await sleep(350);
}
