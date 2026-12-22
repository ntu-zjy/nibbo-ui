// Nibbo Engine v3 — Real Browser Consistency Gate & Agent Stop Hook (zero-dependency Node ESM)
// Powers `npx nibbo-cli gate`, `npx nibbo-cli check --browser`, and Claude/Codex `Stop` hook enforcement.
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { access, mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { checkProject, loadProjectTokens } from './check.mjs';
import { scanSlopLine } from './slop.mjs';
import { scanMobileLine } from './mobile.mjs';
import { driftCheckProject } from './lock.mjs';

export const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900, mobile: false },
  { name: 'tablet', width: 768, height: 1024, mobile: false },
  { name: 'mobile', width: 390, height: 844, mobile: true },
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.cjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

const SKIP_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', 'out', '.next', '.nuxt', '.output', '.svelte-kit',
  '.turbo', '.vercel', '.cache', 'coverage', '.nibbo', 'vendor', 'Pods', '.idea', '.vscode',
  '.agents', '.cursor', '.claude', 'target', '.venv', 'venv', '__pycache__',
]);

const SLOP_SCAN_EXTS = new Set([
  '.html', '.htm', '.css', '.scss', '.sass', '.less',
  '.jsx', '.tsx', '.js', '.ts', '.mjs', '.vue', '.svelte', '.astro',
]);

const FAIL_SLOP_RULE_IDS = new Set([
  'purple-neon-gradient',
  'overflow-100vw',
  'copy-buzzword-zh',
  'copy-contrast-zh',
  'copy-buzzword-en',
]);

const PLACE_OR_COMMERCE_KINDS = new Set(['place', 'commerce']);
const PLACE_OR_COMMERCE_TRADES = new Set([
  'cafe', 'coffee', 'bakery', 'restaurant', 'steakhouse', 'bar', 'bistro',
  'hotel', 'stay', 'clinic', 'dental', 'spa', 'studio', 'florist', 'tea', 'matcha',
  'pet', 'beauty', 'skincare', 'fashion', 'jewelry', 'supplements', 'commerce', 'dtc', 'shop',
  '咖啡馆', '烘焙', '餐厅', '牛排', '酒店', '民宿', '诊所', '花店', '抹茶', '宠物', '美妆',
]);
const TECH_KINDS = new Set(['software', 'fintech', 'hardware', 'gaming', 'tech']);
const BUILD_OUT_DIRS = new Set(['dist', 'build', 'out', 'public']);

const WS_MAGIC = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const SESSION_RESET_MS = 30 * 60 * 1000;

async function fileExists(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

async function isFile(p) {
  try {
    return (await stat(p)).isFile();
  } catch {
    return false;
  }
}

async function isDir(p) {
  try {
    return (await stat(p)).isDirectory();
  } catch {
    return false;
  }
}

function isSubPath(parent, child) {
  const rel = path.relative(parent, child);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

/* ========================================================================== *
 * 1. Zero-Dependency Browser Discovery
 * ========================================================================== */

function findInPath(binNames, env = process.env, existsFn = fs.existsSync) {
  const pathVal = env.PATH || env.Path || '';
  if (!pathVal) return null;
  const dirs = pathVal.split(path.delimiter).filter(Boolean);
  for (const name of binNames) {
    for (const dir of dirs) {
      const candidate = path.join(dir, name);
      try {
        if (existsFn(candidate)) return candidate;
      } catch {}
    }
  }
  return null;
}

export function findChromeBinary(explicitPath, { env = process.env, platform = process.platform, existsFn = fs.existsSync } = {}) {
  if (explicitPath === false || explicitPath === 'none') return null;

  if (typeof explicitPath === 'string' && explicitPath.trim()) {
    const p = explicitPath.trim();
    try {
      if (existsFn(p)) return p;
    } catch {}
    return null;
  }

  for (const key of ['CHROME_PATH', 'PUPPETEER_EXECUTABLE_PATH', 'PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH']) {
    const val = env[key];
    if (typeof val === 'string' && val.trim()) {
      try {
        if (existsFn(val.trim())) return val.trim();
      } catch {}
    }
  }

  const candidates = [];
  if (platform === 'darwin') {
    candidates.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
      path.join(os.homedir(), 'Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),
      path.join(os.homedir(), 'Applications/Chromium.app/Contents/MacOS/Chromium'),
    );
  } else if (platform === 'win32') {
    const pf = env.PROGRAMFILES || 'C:\\Program Files';
    const pf86 = env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)';
    const local = env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
    candidates.push(
      path.join(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(local, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(local, 'Chromium', 'Application', 'chrome.exe'),
    );
  } else {
    candidates.push(
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/snap/bin/chromium',
      '/usr/bin/microsoft-edge',
      '/usr/local/bin/google-chrome',
      '/usr/local/bin/chromium',
    );
  }

  for (const c of candidates) {
    try {
      if (existsFn(c)) return c;
    } catch {}
  }

  const pathBins = platform === 'win32'
    ? ['chrome.exe', 'msedge.exe', 'chromium.exe']
    : ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser'];
  return findInPath(pathBins, env, existsFn);
}

/* ========================================================================== *
 * 2. Minimal RFC 6455 WebSocket Client (Node 18 / 20 / 22+ Zero-Dependency)
 * ========================================================================== */

export class MinimalWebSocket extends EventEmitter {
  constructor(url) {
    super();
    this.url = url;
    this.readyState = 0; // 0=CONNECTING, 1=OPEN, 2=CLOSING, 3=CLOSED
    this.socket = null;
    this._buffer = Buffer.alloc(0);
    this._fragOpcode = 0;
    this._fragChunks = [];
    this._connect();
  }

  _connect() {
    const u = new URL(this.url);
    const key = crypto.randomBytes(16).toString('base64');
    const expectedAccept = crypto.createHash('sha1').update(key + WS_MAGIC).digest('base64');

    const req = http.request({
      hostname: u.hostname,
      port: Number(u.port) || 80,
      path: `${u.pathname}${u.search}`,
      method: 'GET',
      headers: {
        Host: u.host,
        Connection: 'Upgrade',
        Upgrade: 'websocket',
        'Sec-WebSocket-Version': '13',
        'Sec-WebSocket-Key': key,
      },
    });

    req.on('upgrade', (res, socket, head) => {
      const accept = res.headers['sec-websocket-accept'];
      if (accept !== expectedAccept) {
        socket.destroy();
        this.readyState = 3;
        this.emit('error', new Error('WebSocket handshake failed: invalid Sec-WebSocket-Accept'));
        return;
      }
      this.socket = socket;
      this.readyState = 1;
      socket.setNoDelay?.(true);

      socket.on('data', chunk => {
        this._buffer = this._buffer.length ? Buffer.concat([this._buffer, chunk]) : chunk;
        this._drainFrames();
      });
      socket.on('error', err => {
        if (this.readyState !== 3) this.emit('error', err);
      });
      socket.on('close', () => {
        if (this.readyState !== 3) {
          this.readyState = 3;
          this.emit('close');
        }
      });

      this.emit('open');
      if (head && head.length) {
        this._buffer = Buffer.concat([this._buffer, head]);
        this._drainFrames();
      }
    });

    req.on('response', res => {
      res.resume();
      this.readyState = 3;
      this.emit('error', new Error(`WebSocket upgrade rejected with HTTP ${res.statusCode}`));
    });

    req.on('error', err => {
      this.readyState = 3;
      this.emit('error', err);
    });

    req.end();
  }

  _drainFrames() {
    while (this._buffer.length >= 2) {
      const b0 = this._buffer[0];
      const b1 = this._buffer[1];
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let payloadLen = b1 & 0x7f;
      let offset = 2;

      if (payloadLen === 126) {
        if (this._buffer.length < 4) return;
        payloadLen = this._buffer.readUInt16BE(2);
        offset = 4;
      } else if (payloadLen === 127) {
        if (this._buffer.length < 10) return;
        payloadLen = Number(this._buffer.readBigUInt64BE(2));
        offset = 10;
      }

      const maskBytes = masked ? 4 : 0;
      if (this._buffer.length < offset + maskBytes + payloadLen) return;

      let payload = this._buffer.subarray(offset + maskBytes, offset + maskBytes + payloadLen);
      if (masked) {
        const mask = this._buffer.subarray(offset, offset + 4);
        const unmasked = Buffer.allocUnsafe(payloadLen);
        for (let i = 0; i < payloadLen; i++) unmasked[i] = payload[i] ^ mask[i & 3];
        payload = unmasked;
      } else {
        payload = Buffer.from(payload);
      }

      this._buffer = this._buffer.subarray(offset + maskBytes + payloadLen);

      if (opcode === 0x8) {
        // Close frame
        if (this.readyState === 1) {
          this._sendFrame(0x8, Buffer.alloc(0));
        }
        this.readyState = 3;
        this.socket?.end();
        this.emit('close');
        return;
      }
      if (opcode === 0x9) {
        // Ping -> Pong
        if (this.readyState === 1) this._sendFrame(0xa, payload);
        continue;
      }
      if (opcode === 0xa) continue; // Pong

      if (opcode === 0x0) {
        this._fragChunks.push(payload);
        if (fin) {
          const full = Buffer.concat(this._fragChunks);
          const op = this._fragOpcode;
          this._fragChunks = [];
          this._fragOpcode = 0;
          this.emit('message', op === 0x1 ? full.toString('utf8') : full);
        }
      } else if (opcode === 0x1 || opcode === 0x2) {
        if (fin) {
          this.emit('message', opcode === 0x1 ? payload.toString('utf8') : payload);
        } else {
          this._fragOpcode = opcode;
          this._fragChunks = [payload];
        }
      }
    }
  }

  _sendFrame(opcode, payloadBuf) {
    if (!this.socket || this.socket.destroyed) return;
    const len = payloadBuf.length;
    let headerLen = 2;
    if (len >= 126 && len < 65536) headerLen = 4;
    else if (len >= 65536) headerLen = 10;

    const frame = Buffer.allocUnsafe(headerLen + 4 + len);
    frame[0] = 0x80 | (opcode & 0x0f);
    if (len < 126) {
      frame[1] = 0x80 | len;
    } else if (len < 65536) {
      frame[1] = 0x80 | 126;
      frame.writeUInt16BE(len, 2);
    } else {
      frame[1] = 0x80 | 127;
      frame.writeBigUInt64BE(BigInt(len), 2);
    }

    const mask = crypto.randomBytes(4);
    mask.copy(frame, headerLen);
    for (let i = 0; i < len; i++) {
      frame[headerLen + 4 + i] = payloadBuf[i] ^ mask[i & 3];
    }
    this.socket.write(frame);
  }

  send(data) {
    if (this.readyState !== 1) throw new Error('MinimalWebSocket is not open');
    const buf = Buffer.isBuffer(data) ? data : Buffer.from(String(data), 'utf8');
    this._sendFrame(Buffer.isBuffer(data) ? 0x2 : 0x1, buf);
  }

  close() {
    if (this.readyState === 3) return;
    const wasOpen = this.readyState === 1;
    this.readyState = 2;
    try {
      if (wasOpen) this._sendFrame(0x8, Buffer.alloc(0));
    } catch {}
    try {
      this.socket?.destroy();
    } catch {}
    this.readyState = 3;
  }
}

/* ========================================================================== *
 * 3. CDP Session & Headless Chrome Lifecycle
 * ========================================================================== */

class CdpSession {
  constructor(wsUrl, { forceRawWs = false } = {}) {
    this.wsUrl = wsUrl;
    this.forceRawWs = forceRawWs;
    this.ws = null;
    this.isNative = false;
    this.seq = 0;
    this.pending = new Map();
    this.eventListeners = new Set();
  }

  async connect(timeoutMs = 10000) {
    const useNative = !this.forceRawWs && typeof globalThis.WebSocket === 'function';
    this.isNative = useNative;
    this.ws = useNative ? new globalThis.WebSocket(this.wsUrl) : new MinimalWebSocket(this.wsUrl);

    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`CDP WebSocket connect timeout (${timeoutMs}ms)`)), timeoutMs);
      timer.unref?.();
      const done = (err) => {
        clearTimeout(timer);
        if (err) reject(err);
        else resolve();
      };
      if (useNative) {
        this.ws.addEventListener('open', () => done(), { once: true });
        this.ws.addEventListener('error', () => done(new Error('CDP WebSocket connection failed')), { once: true });
      } else {
        this.ws.once('open', () => done());
        this.ws.once('error', err => done(err));
      }
    });

    const onMessage = raw => {
      let msg;
      try {
        msg = JSON.parse(typeof raw === 'string' ? raw : String(raw));
      } catch {
        return;
      }
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject, timer } = this.pending.get(msg.id);
        clearTimeout(timer);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || 'CDP error'));
        else resolve(msg.result);
      } else if (msg.method) {
        for (const fn of this.eventListeners) {
          try {
            fn(msg);
          } catch {}
        }
      }
    };

    const onClose = () => {
      for (const { reject, timer } of this.pending.values()) {
        clearTimeout(timer);
        reject(new Error('CDP WebSocket closed unexpectedly'));
      }
      this.pending.clear();
    };

    if (useNative) {
      this.ws.addEventListener('message', ev => onMessage(ev.data));
      this.ws.addEventListener('close', onClose);
    } else {
      this.ws.on('message', onMessage);
      this.ws.on('close', onClose);
    }
  }

  onEvent(fn) {
    this.eventListeners.add(fn);
    return () => this.eventListeners.delete(fn);
  }

  waitForEvent(method, timeoutMs = 15000) {
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        off();
        resolve(null);
      }, timeoutMs);
      timer.unref?.();
      const off = this.onEvent(msg => {
        if (msg.method === method) {
          clearTimeout(timer);
          off();
          resolve(msg);
        }
      });
    });
  }

  send(method, params = {}, timeoutMs = 30000) {
    const id = ++this.seq;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`CDP timeout after ${timeoutMs}ms on ${method}`));
        }
      }, timeoutMs);
      timer.unref?.();
      this.pending.set(id, { resolve, reject, timer });
      try {
        this.ws.send(JSON.stringify({ id, method, params }));
      } catch (err) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(err);
      }
    });
  }

  close() {
    for (const { reject, timer } of this.pending.values()) {
      clearTimeout(timer);
      reject(new Error('CDP session closed'));
    }
    this.pending.clear();
    this.eventListeners.clear();
    try {
      this.ws?.close();
    } catch {}
  }
}

async function fetchJsonHttp(url, { method = 'GET', timeoutMs = 5000 } = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const req = http.request(
      {
        hostname: u.hostname,
        port: Number(u.port),
        path: `${u.pathname}${u.search}`,
        method,
      },
      res => {
        const chunks = [];
        res.on('data', c => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          if (res.statusCode < 200 || res.statusCode >= 300) {
            reject(new Error(`HTTP ${res.statusCode}: ${text.slice(0, 120)}`));
            return;
          }
          try {
            resolve(JSON.parse(text));
          } catch (e) {
            reject(e);
          }
        });
      }
    );
    const timer = setTimeout(() => {
      req.destroy(new Error(`HTTP timeout on ${url}`));
    }, timeoutMs);
    timer.unref?.();
    req.on('error', err => {
      clearTimeout(timer);
      reject(err);
    });
    req.on('close', () => clearTimeout(timer));
    req.end();
  });
}

async function waitForChromePort(child, userDataDir, timeoutMs = 12000) {
  let stderrBuf = '';
  let resolved = false;

  return new Promise((resolve, reject) => {
    const deadline = Date.now() + timeoutMs;

    const finish = (err, info) => {
      if (resolved) return;
      resolved = true;
      clearInterval(poller);
      clearTimeout(timer);
      if (err) reject(err);
      else resolve(info);
    };

    const timer = setTimeout(() => {
      finish(new Error(`Headless Chrome did not expose a DevTools port within ${timeoutMs}ms. ${stderrBuf.slice(-240)}`));
    }, timeoutMs);
    timer.unref?.();

    child.stderr?.on('data', chunk => {
      stderrBuf += chunk.toString('utf8');
      const m = stderrBuf.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:(\d+)\/[^\s]+)/);
      if (m) finish(null, { browserWsUrl: m[1], port: Number(m[2]) });
    });

    child.once('error', err => finish(err));
    child.once('exit', (code, signal) => {
      if (!resolved) {
        finish(new Error(`Headless Chrome exited early (code=${code}, signal=${signal}). ${stderrBuf.slice(-240)}`));
      }
    });

    const activePortPath = path.join(userDataDir, 'DevToolsActivePort');
    const poller = setInterval(async () => {
      if (resolved || Date.now() > deadline) return;
      try {
        const raw = await readFile(activePortPath, 'utf8');
        const lines = raw.trim().split(/\r?\n/);
        const port = Number(lines[0]);
        const wsPath = lines[1] || '';
        if (Number.isInteger(port) && port > 0 && wsPath.startsWith('/')) {
          finish(null, { browserWsUrl: `ws://127.0.0.1:${port}${wsPath}`, port });
        }
      } catch {}
    }, 80);
    poller.unref?.();
  });
}

async function launchChrome(chromePath, { forceRawWs = false } = {}) {
  const tmpProfile = await mkdtemp(path.join(os.tmpdir(), 'nibbo-gate-chrome-'));
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--disable-extensions',
    '--disable-sync',
    '--metrics-recording-only',
    '--mute-audio',
    '--hide-scrollbars',
    `--user-data-dir=${tmpProfile}`,
    '--remote-debugging-port=0',
    'about:blank',
  ];

  const child = spawn(chromePath, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  let cdp = null;

  const cleanup = async () => {
    try {
      cdp?.close();
    } catch {}
    if (child && child.exitCode === null && !child.killed) {
      try {
        child.kill('SIGTERM');
      } catch {}
      await new Promise(resolve => {
        const t = setTimeout(() => {
          try {
            if (child.exitCode === null) child.kill('SIGKILL');
          } catch {}
          resolve();
        }, 1200);
        t.unref?.();
        child.once('exit', () => {
          clearTimeout(t);
          resolve();
        });
      });
    }
    for (let i = 0; i < 3; i++) {
      try {
        await rm(tmpProfile, { recursive: true, force: true });
        break;
      } catch {
        await new Promise(r => setTimeout(r, 80));
      }
    }
  };

  try {
    const { port } = await waitForChromePort(child, tmpProfile);
    let target = null;
    const start = Date.now();
    while (Date.now() - start < 8000 && !target) {
      try {
        const list = await fetchJsonHttp(`http://127.0.0.1:${port}/json/list`);
        target = Array.isArray(list) ? list.find(t => t.type === 'page' && t.webSocketDebuggerUrl) : null;
      } catch {}
      if (!target) {
        for (const method of ['PUT', 'GET']) {
          try {
            const created = await fetchJsonHttp(`http://127.0.0.1:${port}/json/new?about:blank`, { method });
            if (created?.webSocketDebuggerUrl) {
              target = created;
              break;
            }
          } catch {}
        }
      }
      if (!target) await new Promise(r => setTimeout(r, 80));
    }
    if (!target?.webSocketDebuggerUrl) {
      throw new Error('Could not acquire a DevTools page target from headless Chrome');
    }

    cdp = new CdpSession(target.webSocketDebuggerUrl, { forceRawWs });
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');

    return { cdp, cleanup, port };
  } catch (err) {
    await cleanup();
    throw err;
  }
}

/* ========================================================================== *
 * 4. Ephemeral Local HTTP Static Server
 * ========================================================================== */

async function startStaticServer(rootDir) {
  const absRoot = path.resolve(rootDir);

  const resolveFile = async pathname => {
    let decoded;
    try {
      decoded = decodeURIComponent(pathname);
    } catch {
      return null;
    }
    const clean = decoded.replace(/^\/+/, '');
    const candidate = path.resolve(absRoot, clean);
    if (!isSubPath(absRoot, candidate)) return null;
    if (await isFile(candidate)) return candidate;
    const idx = path.join(candidate, 'index.html');
    if (await isFile(idx)) return idx;
    return null;
  };

  const server = http.createServer(async (req, res) => {
    try {
      const u = new URL(req.url || '/', 'http://127.0.0.1');
      const filePath = await resolveFile(u.pathname === '/' ? '/index.html' : u.pathname);
      if (!filePath) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      fs.createReadStream(filePath).pipe(res);
    } catch {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Internal Error');
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.removeListener('error', reject);
      resolve();
    });
  });

  const port = server.address().port;
  const origin = `http://127.0.0.1:${port}`;
  const close = () =>
    new Promise(resolve => {
      server.closeAllConnections?.();
      server.close(() => resolve());
    });

  return { origin, port, close };
}

/* ========================================================================== *
 * 5. Target / Entry / Deal Metadata Resolution
 * ========================================================================== */

async function findEntryHtmlInDir(dir) {
  // 1. Check .nibbo/lock.json declared entry
  try {
    const lock = JSON.parse(await readFile(path.join(dir, '.nibbo', 'lock.json'), 'utf8'));
    if (lock?.entry) {
      const p = path.resolve(dir, lock.entry);
      if (await isFile(p)) return p;
    }
  } catch {}

  const candidates = [
    'index.html',
    path.join('dist', 'index.html'),
    path.join('build', 'index.html'),
    path.join('out', 'index.html'),
    path.join('public', 'index.html'),
  ];
  for (const rel of candidates) {
    const full = path.join(dir, rel);
    if (await isFile(full)) return full;
  }

  try {
    const entries = await readdir(dir, { withFileTypes: true });
    const htmls = entries
      .filter(e => e.isFile() && /\.html?$/i.test(e.name) && e.name.toLowerCase() !== '404.html')
      .map(e => e.name)
      .sort();
    if (htmls.length) return path.join(dir, htmls[0]);
  } catch {}

  return null;
}

async function resolveTarget({ cwd = process.cwd(), entry = '', target = '', url = '' } = {}) {
  const absCwd = path.resolve(cwd);
  const rawTarget = String(entry || target || '').trim();

  if (url) {
    const projectDir = rawTarget && (await isDir(path.resolve(absCwd, rawTarget)))
      ? path.resolve(absCwd, rawTarget)
      : absCwd;
    return {
      cwd: absCwd,
      projectDir,
      serveDir: null,
      entryPath: null,
      urlPath: null,
      externalUrl: url,
      targetFile: null,
    };
  }

  if (rawTarget) {
    const resolved = path.resolve(absCwd, rawTarget);
    if (await isFile(resolved)) {
      const fileDir = path.dirname(resolved);
      const cwdHasNibbo = await isDir(path.join(absCwd, '.nibbo'));
      const fileDirHasNibbo = await isDir(path.join(fileDir, '.nibbo'));
      const insideCwd = isSubPath(absCwd, resolved);

      let projectDir = fileDir;
      let serveDir = fileDir;
      let urlPath = '/' + encodeURIComponent(path.basename(resolved));

      if (insideCwd && cwdHasNibbo && !fileDirHasNibbo) {
        projectDir = absCwd;
        const firstSeg = path.relative(absCwd, resolved).split(path.sep)[0];
        if (BUILD_OUT_DIRS.has(firstSeg)) {
          serveDir = path.join(absCwd, firstSeg);
          const relFromServe = path.relative(serveDir, resolved).split(path.sep).map(encodeURIComponent).join('/');
          urlPath = '/' + relFromServe;
        } else {
          serveDir = absCwd;
          const relFromCwd = path.relative(absCwd, resolved).split(path.sep).map(encodeURIComponent).join('/');
          urlPath = '/' + relFromCwd;
        }
      }

      return {
        cwd: absCwd,
        projectDir,
        serveDir,
        entryPath: resolved,
        urlPath,
        externalUrl: null,
        targetFile: resolved,
      };
    }

    if (await isDir(resolved)) {
      const dirHasNibbo = await isDir(path.join(resolved, '.nibbo'));
      const cwdHasNibbo = await isDir(path.join(absCwd, '.nibbo'));
      const projectDir = !dirHasNibbo && isSubPath(absCwd, resolved) && cwdHasNibbo ? absCwd : resolved;
      const entryPath = await findEntryHtmlInDir(resolved);
      let serveDir = resolved;
      let urlPath = null;
      if (entryPath) {
        const rel = path.relative(resolved, entryPath);
        const firstSeg = rel.split(path.sep)[0];
        if (BUILD_OUT_DIRS.has(firstSeg)) {
          serveDir = path.join(resolved, firstSeg);
          urlPath = '/' + path.relative(serveDir, entryPath).split(path.sep).map(encodeURIComponent).join('/');
        } else {
          urlPath = '/' + rel.split(path.sep).map(encodeURIComponent).join('/');
        }
      }
      return {
        cwd: absCwd,
        projectDir,
        serveDir: entryPath ? serveDir : null,
        entryPath,
        urlPath,
        externalUrl: null,
        targetFile: null,
      };
    }

    throw new Error(`Target path not found: ${rawTarget}`);
  }

  // Default: inspect cwd
  const entryPath = await findEntryHtmlInDir(absCwd);
  let serveDir = null;
  let urlPath = null;
  if (entryPath) {
    const rel = path.relative(absCwd, entryPath);
    const firstSeg = rel.split(path.sep)[0];
    if (BUILD_OUT_DIRS.has(firstSeg)) {
      serveDir = path.join(absCwd, firstSeg);
      urlPath = '/' + path.relative(serveDir, entryPath).split(path.sep).map(encodeURIComponent).join('/');
    } else {
      serveDir = absCwd;
      urlPath = '/' + rel.split(path.sep).map(encodeURIComponent).join('/');
    }
  }
  return {
    cwd: absCwd,
    projectDir: absCwd,
    serveDir,
    entryPath,
    urlPath,
    externalUrl: null,
    targetFile: null,
  };
}

async function readJsonSafe(p) {
  try {
    return JSON.parse(await readFile(p, 'utf8'));
  } catch {
    return null;
  }
}

function resolveIndustryContext(dealJson, pageMeta = {}) {
  const rawKind = String(
    dealJson?.kind ||
    dealJson?.classification?.kind ||
    dealJson?.picked?.kind ||
    dealJson?.hand?.kind ||
    pageMeta?.nibboKind ||
    ''
  ).trim().toLowerCase();

  const rawTrade = String(
    dealJson?.trade ||
    dealJson?.classification?.trade ||
    dealJson?.picked?.trade ||
    dealJson?.hand?.trade ||
    pageMeta?.nibboTrade ||
    ''
  ).trim().toLowerCase();

  const explicitSiteKind = String(
    dealJson?.siteKind ||
    dealJson?.guardrails?.siteKind ||
    dealJson?.picked?.guardrails?.siteKind ||
    dealJson?.hand?.guardrails?.siteKind ||
    dealJson?.classification?.siteKind ||
    pageMeta?.nibboSiteKind ||
    ''
  ).trim().toLowerCase();

  const explicitAllowWebGL =
    dealJson?.allowWebGL ??
    dealJson?.guardrails?.allowWebGL ??
    dealJson?.picked?.guardrails?.allowWebGL ??
    dealJson?.hand?.guardrails?.allowWebGL;

  let kind = rawKind;
  let siteKind = explicitSiteKind;

  if (!siteKind) {
    if (rawKind === 'other' || PLACE_OR_COMMERCE_KINDS.has(rawKind) || rawKind === 'creative' || PLACE_OR_COMMERCE_TRADES.has(rawKind) || PLACE_OR_COMMERCE_TRADES.has(rawTrade)) {
      siteKind = 'other';
    } else if (TECH_KINDS.has(rawKind)) {
      siteKind = 'tech';
    } else {
      siteKind = 'unspecified';
    }
  }

  if (PLACE_OR_COMMERCE_TRADES.has(rawKind) && !PLACE_OR_COMMERCE_KINDS.has(rawKind)) {
    kind = ['pet', 'beauty', 'skincare', 'fashion', 'jewelry', 'supplements', 'commerce', 'dtc', 'shop', '宠物', '美妆'].includes(rawKind)
      ? 'commerce'
      : 'place';
  }

  const isPlaceOrCommerce =
    PLACE_OR_COMMERCE_KINDS.has(kind) ||
    PLACE_OR_COMMERCE_TRADES.has(rawTrade) ||
    rawKind === 'other' ||
    siteKind === 'other';

  const forbidWebGL =
    explicitAllowWebGL === false ||
    siteKind === 'other' ||
    PLACE_OR_COMMERCE_KINDS.has(kind) ||
    PLACE_OR_COMMERCE_TRADES.has(rawTrade);

  return {
    kind: kind || null,
    trade: rawTrade || null,
    siteKind,
    allowWebGL: explicitAllowWebGL !== undefined ? Boolean(explicitAllowWebGL) : !forbidWebGL,
    isPlaceOrCommerce,
    forbidWebGL,
  };
}

/* ========================================================================== *
 * 6. Standalone Anti-Slop & Mobile Static Scanner (works without tokens.json)
 * ========================================================================== */

async function walkStaticFiles(dir, out = [], limit = 2000) {
  if (out.length >= limit) return out;
  let entries = [];
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    if (out.length >= limit) break;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name) || e.name.startsWith('.')) continue;
      await walkStaticFiles(full, out, limit);
    } else if (e.isFile()) {
      const ext = path.extname(e.name).toLowerCase();
      if (!SLOP_SCAN_EXTS.has(ext)) continue;
      if (/\.min\.|\.d\.ts$|tokens\.css$/i.test(e.name)) continue;
      out.push(full);
    }
  }
  return out;
}

export async function auditSlop(dir, { targetFile = null, includeMobile = true } = {}) {
  const absDir = path.resolve(dir);
  let files = [];
  if (targetFile && (await isFile(targetFile))) {
    files = [path.resolve(targetFile)];
    // Also scan sibling stylesheets in the same directory if small standalone project
    try {
      const dirFiles = await readdir(path.dirname(targetFile), { withFileTypes: true });
      for (const e of dirFiles) {
        if (e.isFile() && /\.(css|scss|less)$/i.test(e.name) && !/tokens\.css$/i.test(e.name)) {
          const full = path.join(path.dirname(targetFile), e.name);
          if (!files.includes(full)) files.push(full);
        }
      }
    } catch {}
  } else {
    files = await walkStaticFiles(absDir);
  }

  const slopFindings = [];
  const mobileFindings = [];
  let scanned = 0;

  for (const file of files) {
    let text;
    try {
      if ((await stat(file)).size > 400 * 1024) continue;
      text = await readFile(file, 'utf8');
    } catch {
      continue;
    }
    scanned++;
    const ext = path.extname(file).toLowerCase();
    const rel = path.relative(absDir, file).replace(/\\/g, '/');
    const lines = text.split(/\r?\n/);
    let skipNext = false;
    let inInputBlock = false;

    lines.forEach((line, i) => {
      if (skipNext) {
        skipNext = false;
        return;
      }
      if (line.includes('nibbo-ignore-next-line')) {
        skipNext = true;
        return;
      }
      if (line.includes('nibbo-ignore')) return;

      for (const f of scanSlopLine(line, ext)) {
        const gateSeverity = FAIL_SLOP_RULE_IDS.has(f.ruleId) || f.severity === 'error' ? 'error' : 'warning';
        slopFindings.push({ file: rel, line: i + 1, ...f, gateSeverity });
      }

      if (includeMobile) {
        if (/(?:^|[\s,>~+])(?:input|textarea|select)\b[^{]*\{/i.test(line)) inInputBlock = true;
        for (const f of scanMobileLine(line, ext, { inInputRule: inInputBlock })) {
          mobileFindings.push({ file: rel, line: i + 1, ...f });
        }
        if (inInputBlock && /\}/.test(line)) inInputBlock = false;
      }
    });
  }

  const slopErrors = slopFindings.filter(f => f.gateSeverity === 'error').length;
  const slopWarnings = slopFindings.length - slopErrors;
  return {
    ok: slopErrors === 0,
    scanned,
    errors: slopErrors,
    warnings: slopWarnings,
    findings: slopFindings,
    mobileFindings,
  };
}

/* ========================================================================== *
 * 7. In-Browser Inspection Script (Evaluated per Viewport via CDP)
 * ========================================================================== */

const PRELOAD_HOOK_SCRIPT = `(() => {
  if (window.__NIBBO_GATE_HOOKED__) return;
  window.__NIBBO_GATE_HOOKED__ = true;
  window.__NIBBO_WEBGL_CALLS__ = [];
  const origGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(type, ...rest) {
    const t = String(type || '').toLowerCase();
    if (t === 'webgl' || t === 'webgl2' || t === 'experimental-webgl') {
      window.__NIBBO_WEBGL_CALLS__.push({
        type: t,
        id: this.id || '',
        className: typeof this.className === 'string' ? this.className : '',
        width: this.width,
        height: this.height,
      });
    }
    return origGetContext.call(this, type, ...rest);
  };
})();`;

function buildPageAuditExpression(viewport) {
  return `(async () => {
    const vp = ${JSON.stringify(viewport)};

    // 1. Wait for load, images, fonts, and finite animations to settle
    const t0 = Date.now();
    while (Date.now() - t0 < 8000 && document.readyState !== 'complete') {
      await new Promise(r => setTimeout(r, 40));
    }
    for (const img of Array.from(document.images)) {
      if (img.loading === 'lazy' || img.getAttribute('loading') === 'lazy') {
        img.loading = 'eager';
        img.removeAttribute('loading');
      }
    }
    await Promise.all(
      Array.from(document.images).map(img =>
        img.complete
          ? Promise.resolve()
          : new Promise(res => {
              img.addEventListener('load', res, { once: true });
              img.addEventListener('error', res, { once: true });
              setTimeout(res, 3500);
            })
      )
    );
    if (document.fonts && document.fonts.ready) {
      await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1000))]);
    }
    if (document.getAnimations) {
      for (const a of document.getAnimations()) {
        try {
          if (a.timeline === document.timeline && a.effect?.getComputedTiming?.().iterations !== Infinity) {
            a.finish();
          }
        } catch {}
      }
    }
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

    // Utilities
    const describeEl = (el) => {
      if (!el || el.nodeType !== 1) return '';
      let s = el.tagName.toLowerCase();
      if (el.id) return s + '#' + el.id;
      if (typeof el.className === 'string' && el.className.trim()) {
        const cls = el.className.trim().split(/\\s+/).slice(0, 2).join('.');
        if (cls) s += '.' + cls;
      }
      return s;
    };

    const getEffectiveVisibility = (el) => {
      let cur = el;
      let opacity = 1;
      while (cur && cur.nodeType === 1) {
        const cs = getComputedStyle(cur);
        if (cs.display === 'none' || cs.visibility === 'hidden') {
          return { visible: false, opacity: 0, reason: cs.display === 'none' ? 'display:none' : 'visibility:hidden' };
        }
        const op = parseFloat(cs.opacity);
        if (Number.isFinite(op)) opacity *= op;
        cur = cur.parentElement;
      }
      return { visible: opacity > 0.01, opacity, reason: opacity <= 0.01 ? 'opacity:0' : '' };
    };

    const isSrOnly = (el, rect, cs) => {
      if (rect.width <= 1 && rect.height <= 1 && cs.overflow === 'hidden') return true;
      if (cs.clip === 'rect(0px, 0px, 0px, 0px)' || cs.clipPath === 'inset(50%)') return true;
      return false;
    };

    // Meta tags
    const getMeta = (name) => document.querySelector('meta[name="' + name + '"]')?.getAttribute('content')?.trim() || '';
    const pageMeta = {
      nibboKind: getMeta('nibbo-kind'),
      nibboSiteKind: getMeta('nibbo-site-kind'),
      nibboTrade: getMeta('nibbo-trade'),
      hasExplicitFavicon: Boolean(document.querySelector('link[rel~="icon"]')),
    };

    // BR-03: Broken / empty visible images + raster image count
    const brokenImages = [];
    let rasterImgCount = 0;
    for (const img of Array.from(document.images)) {
      const vis = getEffectiveVisibility(img);
      if (!vis.visible) continue;
      const src = img.getAttribute('src') || img.currentSrc || '';
      if (!img.complete || img.naturalWidth === 0) {
        brokenImages.push({
          selector: describeEl(img) + (src ? '[src="' + src.slice(0, 80) + '"]' : ''),
          src: src.slice(0, 120),
        });
      } else {
        const isSvgSrc = /^data:image\\/svg\\+xml/i.test(src) || /\\.svg(?:[?#]|$)/i.test(img.currentSrc || src);
        if (!isSvgSrc) rasterImgCount++;
      }
    }

    // BR-04: Horizontal overflow
    const scrollWidth = document.documentElement.scrollWidth;
    const innerWidth = window.innerWidth;
    const overflowPx = Math.max(0, scrollWidth - innerWidth);
    const overflowOffenders = [];
    if (overflowPx > 1) {
      const allEls = Array.from(document.querySelectorAll('body *'));
      for (const el of allEls) {
        if (overflowOffenders.length >= 6) break;
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && r.right > innerWidth + 1) {
          overflowOffenders.push({
            selector: describeEl(el),
            right: Math.round(r.right),
            width: Math.round(r.width),
          });
        }
      }
    }

    // BR-05: Above-the-fold Hero check (desktop 1440x900)
    let heroAudit = null;
    if (vp.name === 'desktop') {
      const h1s = Array.from(document.querySelectorAll('h1'));
      const invisibleH1s = [];
      let hasVisibleAboveFoldH1 = false;
      for (const h1 of h1s) {
        const vis = getEffectiveVisibility(h1);
        const r = h1.getBoundingClientRect();
        if (!vis.visible || vis.opacity <= 0.05) {
          invisibleH1s.push({
            selector: describeEl(h1),
            text: (h1.textContent || '').trim().slice(0, 60),
            opacity: Number(vis.opacity.toFixed(2)),
            reason: vis.reason,
          });
        } else if (r.top < vp.height && r.bottom > 0 && r.width > 0 && r.height > 0) {
          hasVisibleAboveFoldH1 = true;
        }
      }

      const heroCandidates = Array.from(document.querySelectorAll('.hero, #hero, [data-hero], main, main > section:first-of-type, body > section:first-of-type'));
      const invisibleHeroes = [];
      const seenHero = new Set();
      for (const el of heroCandidates) {
        if (seenHero.has(el)) continue;
        seenHero.add(el);
        const vis = getEffectiveVisibility(el);
        if (!vis.visible || vis.opacity <= 0.05) {
          invisibleHeroes.push({
            selector: describeEl(el),
            opacity: Number(vis.opacity.toFixed(2)),
            reason: vis.reason,
          });
        }
      }

      // Visible text & visual elements inside top 900px
      let visibleAboveFoldChars = 0;
      let visibleAboveFoldBlocks = 0;
      const walker = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        const txt = (node.nodeValue || '').trim();
        if (!txt) continue;
        const parent = node.parentElement;
        if (!parent) continue;
        const tag = parent.tagName.toLowerCase();
        if (tag === 'script' || tag === 'style' || tag === 'noscript') continue;
        const vis = getEffectiveVisibility(parent);
        if (!vis.visible || vis.opacity <= 0.05) continue;
        const r = parent.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && r.top < vp.height && r.bottom > 0 && r.left < vp.width && r.right > 0) {
          visibleAboveFoldChars += txt.length;
        }
      }
      for (const el of Array.from(document.querySelectorAll('h1, h2, h3, p, img, svg, button, a, video, canvas, section, article, figure'))) {
        const vis = getEffectiveVisibility(el);
        if (!vis.visible || vis.opacity <= 0.05) continue;
        const r = el.getBoundingClientRect();
        if (r.width >= 16 && r.height >= 12 && r.top < vp.height && r.bottom > 0 && r.left < vp.width && r.right > 0) {
          visibleAboveFoldBlocks++;
        }
      }

      heroAudit = {
        h1Count: h1s.length,
        hasVisibleAboveFoldH1,
        invisibleH1s,
        invisibleHeroes,
        visibleAboveFoldChars,
        visibleAboveFoldBlocks,
      };
    }

    // BR-06: WCAG AA Contrast Spot-Check (desktop)
    let contrastAudit = null;
    if (vp.name === 'desktop') {
      let colorCanvasCtx = null;
      const parseCssColor = (raw) => {
        if (!raw || raw === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
        const m = raw.match(/^rgba?\\(\\s*([\\d.]+)[,\\s]+([\\d.]+)[,\\s]+([\\d.]+)(?:\\s*[,\\/]\\s*([\\d.]+%?))?\\s*\\)$/i);
        if (m) {
          let a = 1;
          if (m[4] !== undefined) a = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
          return {
            r: Math.min(255, Math.max(0, parseFloat(m[1]))) / 255,
            g: Math.min(255, Math.max(0, parseFloat(m[2]))) / 255,
            b: Math.min(255, Math.max(0, parseFloat(m[3]))) / 255,
            a: Math.min(1, Math.max(0, Number.isFinite(a) ? a : 1)),
          };
        }
        const srgb = raw.match(/^color\\(\\s*srgb\\s+([\\d.eE+-]+)\\s+([\\d.eE+-]+)\\s+([\\d.eE+-]+)(?:\\s*\\/\\s*([\\d.eE+-]+%?))?\\s*\\)$/i);
        if (srgb) {
          let a = 1;
          if (srgb[4] !== undefined) a = srgb[4].endsWith('%') ? parseFloat(srgb[4]) / 100 : parseFloat(srgb[4]);
          return {
            r: Math.min(1, Math.max(0, parseFloat(srgb[1]))),
            g: Math.min(1, Math.max(0, parseFloat(srgb[2]))),
            b: Math.min(1, Math.max(0, parseFloat(srgb[3]))),
            a: Math.min(1, Math.max(0, Number.isFinite(a) ? a : 1)),
          };
        }
        // Fallback via 1x1 canvas for oklch/lab/color-mix
        try {
          if (!colorCanvasCtx) {
            const c = document.createElement('canvas');
            c.width = 1;
            c.height = 1;
            colorCanvasCtx = c.getContext('2d', { willReadFrequently: true });
          }
          colorCanvasCtx.clearRect(0, 0, 1, 1);
          colorCanvasCtx.fillStyle = '#000000';
          colorCanvasCtx.fillStyle = raw;
          colorCanvasCtx.fillRect(0, 0, 1, 1);
          const d = colorCanvasCtx.getImageData(0, 0, 1, 1).data;
          return { r: d[0] / 255, g: d[1] / 255, b: d[2] / 255, a: d[3] / 255 };
        } catch {
          return null;
        }
      };

      const compositeOver = (fg, bg) => {
        const a = fg.a;
        return {
          r: fg.r * a + bg.r * (1 - a),
          g: fg.g * a + bg.g * (1 - a),
          b: fg.b * a + bg.b * (1 - a),
          a: 1,
        };
      };

      const toHex = (c) => {
        const h = v => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0');
        return '#' + h(c.r) + h(c.g) + h(c.b);
      };

      const relLum = (c) => {
        const lin = v => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
        return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
      };

      const contrastRatio = (c1, c2) => {
        const l1 = relLum(c1);
        const l2 = relLum(c2);
        return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      };

      const resolveBg = (el) => {
        const chain = [];
        let cur = el;
        while (cur && cur.nodeType === 1) {
          const cs = getComputedStyle(cur);
          const bgImg = cs.backgroundImage;
          if (bgImg && bgImg !== 'none') {
            return { indeterminate: true };
          }
          const bgCol = parseCssColor(cs.backgroundColor);
          const op = parseFloat(cs.opacity);
          const elAlpha = Number.isFinite(op) ? op : 1;
          if (bgCol && bgCol.a > 0) {
            chain.push({ r: bgCol.r, g: bgCol.g, b: bgCol.b, a: bgCol.a * elAlpha });
            if (bgCol.a * elAlpha >= 0.999) break;
          }
          cur = cur.parentElement;
        }
        // Browser default opaque white canvas underneath root
        let acc = { r: 1, g: 1, b: 1, a: 1 };
        for (let i = chain.length - 1; i >= 0; i--) {
          acc = compositeOver(chain[i], acc);
        }
        return { indeterminate: false, color: acc };
      };

      const violations = [];
      let checked = 0;
      const els = Array.from(document.querySelectorAll('h1, h2, p, button, a'));
      for (const el of els) {
        if (checked >= 80) break;
        const text = (el.innerText || el.textContent || '').replace(/\\s+/g, ' ').trim();
        if (!text) continue;
        const vis = getEffectiveVisibility(el);
        if (!vis.visible || vis.opacity <= 0.05) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) continue;
        const cs = getComputedStyle(el);
        if (isSrOnly(el, r, cs)) continue;
        if (cs.backgroundClip === 'text' || cs.webkitBackgroundClip === 'text') continue;

        const fgRaw = parseCssColor(cs.color);
        if (!fgRaw || fgRaw.a <= 0.01) continue;
        const bgInfo = resolveBg(el);
        if (bgInfo.indeterminate) continue;

        const effectiveFg = compositeOver({ ...fgRaw, a: fgRaw.a * vis.opacity }, bgInfo.color);
        const ratio = contrastRatio(effectiveFg, bgInfo.color);
        const fontSize = parseFloat(cs.fontSize) || 16;
        const rawWeight = cs.fontWeight;
        const fontWeight = rawWeight === 'bold' ? 700 : rawWeight === 'normal' ? 400 : (parseInt(rawWeight, 10) || 400);
        const isLarge = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
        const required = isLarge ? 3.0 : 4.5;
        checked++;

        if (ratio < required) {
          violations.push({
            selector: describeEl(el),
            tag: el.tagName.toLowerCase(),
            text: text.slice(0, 48),
            fg: toHex(effectiveFg),
            bg: toHex(bgInfo.color),
            ratio: Number(ratio.toFixed(2)),
            required,
            fontSize: Number(fontSize.toFixed(1)),
            fontWeight,
          });
        }
      }
      violations.sort((a, b) => a.ratio - b.ratio);
      contrastAudit = { checked, violations: violations.slice(0, 12), totalViolations: violations.length };
    }

    // BR-07: Large decorative inline SVG guard (desktop)
    let svgAudit = null;
    if (vp.name === 'desktop') {
      const largeDecorativeSvgs = [];
      for (const svg of Array.from(document.querySelectorAll('svg'))) {
        const vis = getEffectiveVisibility(svg);
        if (!vis.visible) continue;
        const r = svg.getBoundingClientRect();
        if (r.width < 200 || r.height < 160) continue;
        const hasDataVizMarker =
          svg.hasAttribute('data-chart') ||
          svg.hasAttribute('data-diagram') ||
          svg.hasAttribute('data-viz') ||
          svg.getAttribute('role') === 'img' ||
          Boolean(svg.closest('[data-chart], [data-diagram], [data-viz]'));
        if (!hasDataVizMarker) {
          largeDecorativeSvgs.push({
            selector: describeEl(svg),
            width: Math.round(r.width),
            height: Math.round(r.height),
          });
        }
      }
      svgAudit = { rasterImgCount, largeDecorativeSvgs };
    }

    // BR-08: Mobile usability audit (390x844)
    let mobileAudit = null;
    if (vp.name === 'mobile') {
      const smallTargets = [];
      const tinyTargets = [];
      const smallInputs = [];
      const smallParagraphs = [];

      const bodyFontSize = parseFloat(getComputedStyle(document.body || document.documentElement).fontSize) || 16;

      // Inputs font-size < 16px
      for (const inp of Array.from(document.querySelectorAll('input, textarea, select'))) {
        const type = (inp.getAttribute('type') || 'text').toLowerCase();
        if (['hidden', 'checkbox', 'radio', 'range', 'submit', 'button', 'reset', 'image', 'color'].includes(type)) continue;
        const vis = getEffectiveVisibility(inp);
        if (!vis.visible) continue;
        const r = inp.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) continue;
        const fs = parseFloat(getComputedStyle(inp).fontSize) || 16;
        if (fs < 16) {
          smallInputs.push({ selector: describeEl(inp), fontSize: Number(fs.toFixed(1)) });
        }
      }

      // Primary buttons / CTA links height < 36px
      for (const el of Array.from(document.querySelectorAll('button, [role="button"], input[type="submit"], input[type="button"], a'))) {
        const vis = getEffectiveVisibility(el);
        if (!vis.visible) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) continue;
        const cs = getComputedStyle(el);
        if (isSrOnly(el, r, cs)) continue;

        if (el.tagName.toLowerCase() === 'a') {
          const cls = typeof el.className === 'string' ? el.className : '';
          const isPrimaryLink =
            /\\b(?:btn|button|cta|nav-link|primary|action)\\b/i.test(cls) ||
            (Boolean(el.closest('header, nav')) && cs.display !== 'inline') ||
            (cs.display !== 'inline' && (parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) > 0 || (cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent')));
          if (!isPrimaryLink) continue;
        }

        if (r.height < 36) {
          const entry = {
            selector: describeEl(el),
            text: (el.innerText || el.value || '').trim().slice(0, 32),
            height: Number(r.height.toFixed(1)),
          };
          if (r.height < 28) tinyTargets.push(entry);
          else smallTargets.push(entry);
        }
      }

      // Primary paragraph body text < 13px
      for (const p of Array.from(document.querySelectorAll('main p, article p, section p, body > p'))) {
        if (p.closest('footer')) continue;
        const cls = typeof p.className === 'string' ? p.className : '';
        if (/\\b(?:caption|footnote|meta|eyebrow|legal|copyright)\\b/i.test(cls)) continue;
        const text = (p.innerText || '').trim();
        if (text.length < 12) continue;
        const vis = getEffectiveVisibility(p);
        if (!vis.visible) continue;
        const fs = parseFloat(getComputedStyle(p).fontSize) || 16;
        if (fs < 13) {
          smallParagraphs.push({
            selector: describeEl(p),
            fontSize: Number(fs.toFixed(1)),
            text: text.slice(0, 40),
          });
        }
      }

      mobileAudit = {
        bodyFontSize: Number(bodyFontSize.toFixed(1)),
        smallInputs: smallInputs.slice(0, 8),
        tinyTargets: tinyTargets.slice(0, 8),
        smallTargets: smallTargets.slice(0, 8),
        smallParagraphs: smallParagraphs.slice(0, 8),
      };
    }

    // BR-09: WebGL canvas detection
    const webglCalls = Array.isArray(window.__NIBBO_WEBGL_CALLS__) ? window.__NIBBO_WEBGL_CALLS__.slice(0, 12) : [];
    const declaredWebglCanvases = Array.from(document.querySelectorAll('canvas[data-webgl], canvas[data-engine="three"]')).map(c => ({
      type: 'declared',
      id: c.id || '',
      className: typeof c.className === 'string' ? c.className : '',
      width: c.width,
      height: c.height,
    }));

    return {
      viewport: vp.name,
      width: vp.width,
      height: vp.height,
      scrollWidth,
      innerWidth,
      scrollHeight: document.documentElement.scrollHeight,
      overflowPx,
      overflowOffenders,
      pageMeta,
      brokenImages,
      rasterImgCount,
      heroAudit,
      contrastAudit,
      svgAudit,
      mobileAudit,
      webglCalls: webglCalls.length ? webglCalls : declaredWebglCanvases,
    };
  })()`;
}

/* ========================================================================== *
 * 8. Real Browser Consistency Audit (`BR-01` .. `BR-09` + `--shoot`)
 * ========================================================================== */

function formatConsoleArg(arg) {
  if (!arg) return '';
  if (arg.value !== undefined) return String(arg.value);
  if (arg.description) return String(arg.description);
  return arg.type || '';
}

export async function runBrowserAudit({
  cwd = process.cwd(),
  entry = '',
  target = '',
  url = '',
  staticOnly = false,
  shoot = false,
  chromePath = undefined,
  forceRawWs = false,
  viewports = VIEWPORTS,
  dealJson = null,
} = {}) {
  const resolved = await resolveTarget({ cwd, entry, target, url });
  const loadedDeal = dealJson || (await readJsonSafe(path.join(resolved.projectDir, '.nibbo', 'deal.json')));

  if (staticOnly) {
    const rule = {
      id: 'BR-00',
      layer: 'browser',
      title: 'Browser Audit',
      status: 'warn',
      message: 'Browser audit skipped (--static-only enabled). Static checks still ran.',
      details: [],
      fix: 'Re-run without --static-only to verify rendered DOM in headless Chrome.',
    };
    return {
      rules: [rule],
      browserReport: { skipped: true, skipReason: 'static-only', chromePath: null, url: resolved.externalUrl, viewports: [] },
      screenshots: [],
      industry: resolveIndustryContext(loadedDeal),
      resolved,
    };
  }

  if (!resolved.externalUrl && !resolved.entryPath) {
    const rule = {
      id: 'BR-00',
      layer: 'browser',
      title: 'Browser Audit',
      status: 'warn',
      message: 'No entry HTML file found (checked index.html, dist/index.html, build/index.html); browser checks skipped.',
      details: [],
      fix: 'Pass an HTML path (`nibbo gate index.html`) or live URL (`nibbo gate --url http://127.0.0.1:4173`).',
    };
    return {
      rules: [rule],
      browserReport: { skipped: true, skipReason: 'no-entry-html', chromePath: null, url: null, viewports: [] },
      screenshots: [],
      industry: resolveIndustryContext(loadedDeal),
      resolved,
    };
  }

  const detectedChrome = findChromeBinary(chromePath);
  if (!detectedChrome) {
    const rule = {
      id: 'BR-00',
      layer: 'browser',
      title: 'Browser Audit',
      status: 'warn',
      message: 'No local Chrome/Chromium/Edge binary found; browser consistency checks skipped (static checks still ran).',
      details: [],
      fix: 'Install Chrome/Chromium or set CHROME_PATH=/path/to/chrome to enable real browser verification.',
    };
    return {
      rules: [rule],
      browserReport: { skipped: true, skipReason: 'no-chrome', chromePath: null, url: resolved.externalUrl, viewports: [] },
      screenshots: [],
      industry: resolveIndustryContext(loadedDeal),
      resolved,
    };
  }

  let server = null;
  let chrome = null;
  const screenshots = [];

  try {
    let targetUrl = resolved.externalUrl;
    if (!targetUrl) {
      server = await startStaticServer(resolved.serveDir);
      targetUrl = `${server.origin}${resolved.urlPath}`;
    }
    const targetOrigin = new URL(targetUrl).origin;

    chrome = await launchChrome(detectedChrome, { forceRawWs });
    const { cdp } = chrome;
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: PRELOAD_HOOK_SCRIPT });

    const runtimeErrors = [];
    const brokenAssets = [];
    const viewportMetrics = [];
    const seenRuntimeKeys = new Set();
    const seenAssetKeys = new Set();

    let currentViewportName = 'desktop';
    const requestUrlMap = new Map();

    const offEvents = cdp.onEvent(msg => {
      if (msg.method === 'Network.requestWillBeSent') {
        const reqId = msg.params?.requestId;
        const reqUrl = msg.params?.request?.url;
        if (reqId && reqUrl) requestUrlMap.set(reqId, reqUrl);
      } else if (msg.method === 'Network.responseReceived') {
        const res = msg.params?.response;
        if (!res || res.status < 400) return;
        try {
          const u = new URL(res.url);
          if (u.origin !== targetOrigin) return;
          if (u.pathname === '/favicon.ico') return; // Browser auto-requested favicon
          const key = `${res.status}:${u.pathname}`;
          if (!seenAssetKeys.has(key)) {
            seenAssetKeys.add(key);
            brokenAssets.push({ url: u.pathname + u.search, status: res.status, viewport: currentViewportName });
          }
        } catch {}
      } else if (msg.method === 'Network.loadingFailed') {
        if (msg.params?.canceled) return;
        const reqUrl = requestUrlMap.get(msg.params?.requestId);
        if (!reqUrl) return;
        try {
          const u = new URL(reqUrl);
          if (u.origin !== targetOrigin || u.pathname === '/favicon.ico') return;
          const errText = msg.params?.errorText || 'load failed';
          if (/ERR_ABORTED/i.test(errText)) return;
          const key = `ERR:${u.pathname}:${errText}`;
          if (!seenAssetKeys.has(key)) {
            seenAssetKeys.add(key);
            brokenAssets.push({ url: u.pathname + u.search, status: errText, viewport: currentViewportName });
          }
        } catch {}
      } else if (msg.method === 'Runtime.exceptionThrown') {
        const det = msg.params?.exceptionDetails || {};
        const text = (det.exception?.description || det.text || 'Uncaught runtime exception').split('\n')[0];
        const key = `exc:${text}`;
        if (!seenRuntimeKeys.has(key)) {
          seenRuntimeKeys.add(key);
          runtimeErrors.push({ kind: 'exception', message: text, viewport: currentViewportName });
        }
      } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params?.type === 'error') {
        const text = (msg.params.args || []).map(formatConsoleArg).filter(Boolean).join(' ').slice(0, 200) || 'console.error()';
        const key = `console:${text}`;
        if (!seenRuntimeKeys.has(key)) {
          seenRuntimeKeys.add(key);
          runtimeErrors.push({ kind: 'console.error', message: text, viewport: currentViewportName });
        }
      }
    });

    try {
      for (const vp of viewports) {
        currentViewportName = vp.name;
        requestUrlMap.clear();
        await cdp.send('Emulation.setDeviceMetricsOverride', {
          width: vp.width,
          height: vp.height,
          deviceScaleFactor: vp.mobile ? 2 : 1,
          mobile: Boolean(vp.mobile),
        });

        const loadPromise = cdp.waitForEvent('Page.loadEventFired', 12000);
        await cdp.send('Page.navigate', { url: targetUrl });
        await loadPromise;

        const evalRes = await cdp.send('Runtime.evaluate', {
          awaitPromise: true,
          returnByValue: true,
          expression: buildPageAuditExpression(vp),
        });
        if (evalRes?.exceptionDetails) {
          throw new Error(`Browser audit script failed: ${evalRes.exceptionDetails.text}`);
        }
        const m = evalRes?.result?.value;
        viewportMetrics.push(m);

        if (shoot && (vp.name === 'desktop' || vp.name === 'mobile')) {
          const shotDir = path.join(resolved.projectDir, '.nibbo', 'screenshots');
          await mkdir(shotDir, { recursive: true });
          const fileName = vp.name === 'desktop' ? 'desktop-1440.jpg' : 'mobile-390.jpg';
          const outPath = path.join(shotDir, fileName);
          const clipH = Math.max(vp.height, Math.min(m?.scrollHeight || vp.height, 4800));
          const shot = await cdp.send('Page.captureScreenshot', {
            format: 'jpeg',
            quality: 86,
            captureBeyondViewport: true,
            clip: { x: 0, y: 0, width: vp.width, height: clipH, scale: 1 },
          });
          await writeFile(outPath, Buffer.from(shot.data, 'base64'));
          screenshots.push({
            viewport: vp.name,
            width: vp.width,
            height: vp.height,
            path: outPath,
            relPath: path.relative(resolved.projectDir, outPath).replace(/\\/g, '/'),
          });
        }
      }
    } finally {
      offEvents();
    }

    const desktop = viewportMetrics.find(v => v.viewport === 'desktop') || viewportMetrics[0];
    const mobile = viewportMetrics.find(v => v.viewport === 'mobile') || null;
    const industry = resolveIndustryContext(loadedDeal, desktop?.pageMeta || {});

    const rules = evaluateBrowserRules({
      viewportMetrics,
      desktop,
      mobile,
      runtimeErrors,
      brokenAssets,
      industry,
    });

    return {
      rules,
      browserReport: {
        skipped: false,
        skipReason: null,
        chromePath: detectedChrome,
        url: targetUrl,
        runtimeErrors,
        brokenAssets,
        viewports: viewportMetrics,
      },
      screenshots,
      industry,
      resolved,
    };
  } finally {
    if (chrome) await chrome.cleanup();
    if (server) await server.close();
  }
}

function evaluateBrowserRules({ viewportMetrics, desktop, mobile, runtimeErrors, brokenAssets, industry }) {
  const rules = [];

  // BR-01: Zero Runtime / Console Errors
  rules.push({
    id: 'BR-01',
    layer: 'browser',
    title: 'Zero Runtime & Console Errors',
    status: runtimeErrors.length ? 'fail' : 'pass',
    message: runtimeErrors.length
      ? `${runtimeErrors.length} runtime/console error(s): ${runtimeErrors.slice(0, 3).map(e => `[${e.kind}] ${e.message}`).join('; ')}`
      : '0 runtime exceptions and 0 console.error calls across all viewports',
    details: runtimeErrors,
    fix: runtimeErrors.length ? 'Fix the uncaught JS exceptions / console.error calls reported above.' : '',
  });

  // BR-02: Zero Broken Local Assets
  rules.push({
    id: 'BR-02',
    layer: 'browser',
    title: 'Zero Broken Local Assets',
    status: brokenAssets.length ? 'fail' : 'pass',
    message: brokenAssets.length
      ? `${brokenAssets.length} broken same-origin asset(s): ${brokenAssets.slice(0, 4).map(a => `${a.url} (${a.status})`).join(', ')}`
      : 'All same-origin local assets returned HTTP < 400',
    details: brokenAssets,
    fix: brokenAssets.length ? 'Fix missing asset paths or create/fetch the referenced local files.' : '',
  });

  // BR-03: Zero Broken / Empty Images
  const brokenImgMap = new Map();
  for (const vp of viewportMetrics) {
    for (const img of vp?.brokenImages || []) {
      if (!brokenImgMap.has(img.selector)) {
        brokenImgMap.set(img.selector, { ...img, viewports: [vp.viewport] });
      } else {
        brokenImgMap.get(img.selector).viewports.push(vp.viewport);
      }
    }
  }
  const brokenImages = [...brokenImgMap.values()];
  rules.push({
    id: 'BR-03',
    layer: 'browser',
    title: 'Zero Broken or Empty Images',
    status: brokenImages.length ? 'fail' : 'pass',
    message: brokenImages.length
      ? `${brokenImages.length} broken/empty <img> element(s): ${brokenImages.slice(0, 4).map(i => i.selector).join(', ')}`
      : 'All visible <img> elements loaded with naturalWidth > 0',
    details: brokenImages,
    fix: brokenImages.length ? 'Replace broken image URLs with valid local images or run `npx nibbo-cli media fetch`.' : '',
  });

  // BR-04: Zero Horizontal Overflow (1440 / 768 / 390)
  const overflowVps = viewportMetrics
    .filter(vp => vp && vp.overflowPx > 1)
    .map(vp => ({
      viewport: vp.viewport,
      width: vp.width,
      scrollWidth: vp.scrollWidth,
      overflowPx: vp.overflowPx,
      offenders: vp.overflowOffenders || [],
    }));
  rules.push({
    id: 'BR-04',
    layer: 'browser',
    title: 'Zero Horizontal Overflow',
    status: overflowVps.length ? 'fail' : 'pass',
    message: overflowVps.length
      ? `Horizontal overflow detected: ${overflowVps.map(o => `${o.width}px (+${o.overflowPx}px${o.offenders[0] ? ` via ${o.offenders[0].selector}` : ''})`).join(', ')}`
      : `0px horizontal overflow across ${viewportMetrics.map(v => `${v.width}px`).join(' / ')}`,
    details: overflowVps,
    fix: overflowVps.length ? 'Constrain overflowing containers with max-width: 100%, box-sizing: border-box, and minmax(0, 1fr) grids; avoid 100vw.' : '',
  });

  // BR-05: Visible Above-the-Fold Hero (1440x900)
  const hero = desktop?.heroAudit;
  const heroIssues = [];
  if (hero) {
    if (hero.invisibleH1s.length) {
      heroIssues.push(`invisible <h1>: ${hero.invisibleH1s.map(h => `${h.selector} (${h.reason || `opacity:${h.opacity}`})`).join(', ')}`);
    }
    if (hero.invisibleHeroes.length) {
      heroIssues.push(`invisible hero container: ${hero.invisibleHeroes.map(h => `${h.selector} (${h.reason || `opacity:${h.opacity}`})`).join(', ')}`);
    }
    if (hero.visibleAboveFoldChars < 8 || hero.visibleAboveFoldBlocks === 0) {
      heroIssues.push(`blank above-the-fold area at 1440×900 (visibleChars=${hero.visibleAboveFoldChars}, visibleBlocks=${hero.visibleAboveFoldBlocks})`);
    }
  }
  rules.push({
    id: 'BR-05',
    layer: 'browser',
    title: 'Visible Above-the-Fold Hero',
    status: heroIssues.length ? 'fail' : 'pass',
    message: heroIssues.length
      ? heroIssues.join('; ')
      : `Above-the-fold hero rendered cleanly (${hero?.visibleAboveFoldChars || 0} visible chars, ${hero?.visibleAboveFoldBlocks || 0} visual blocks inside top 900px)`,
    details: hero || {},
    fix: heroIssues.length ? 'Ensure h1 and hero container render immediately at opacity: 1 inside the top 900px without waiting for scroll triggers.' : '',
  });

  // BR-06: WCAG AA Contrast Spot-Check
  const contrast = desktop?.contrastAudit || { checked: 0, violations: [], totalViolations: 0 };
  rules.push({
    id: 'BR-06',
    layer: 'browser',
    title: 'WCAG AA Contrast Spot-Check',
    status: contrast.totalViolations > 0 ? 'fail' : 'pass',
    message: contrast.totalViolations > 0
      ? `${contrast.totalViolations} element(s) below WCAG AA contrast: ${contrast.violations.slice(0, 3).map(v => `${v.selector} "${v.text}" (${v.ratio}:1 < ${v.required}:1, ${v.fg} on ${v.bg})`).join('; ')}`
      : `All ${contrast.checked} checked visible text/control elements meet WCAG AA contrast (>= 4.5:1 normal, >= 3.0:1 large)`,
    details: contrast.violations,
    fix: contrast.totalViolations > 0 ? 'Darken text or lighten background (or switch to --nb-ink / --nb-accent-text tokens) so contrast meets >= 4.5:1 (>= 3.0:1 for large text).' : '',
  });

  // BR-07: Anti-Lazy-SVG / Placeholder Visual Guard
  const svgAudit = desktop?.svgAudit || { rasterImgCount: 0, largeDecorativeSvgs: [] };
  const lazySvgTriggered = svgAudit.largeDecorativeSvgs.length > 0 && svgAudit.rasterImgCount === 0;
  const br07Status = !lazySvgTriggered ? 'pass' : industry.isPlaceOrCommerce ? 'fail' : 'warn';
  rules.push({
    id: 'BR-07',
    layer: 'browser',
    title: 'Anti-Lazy-SVG Visual Guard',
    status: br07Status,
    message: lazySvgTriggered
      ? `${svgAudit.largeDecorativeSvgs.length} large decorative inline <svg> (>= 200×160) with 0 real raster <img> elements (${industry.kind || industry.siteKind}): ${svgAudit.largeDecorativeSvgs.slice(0, 3).map(s => `${s.selector} (${s.width}×${s.height})`).join(', ')}`
      : `Visual assets clean (${svgAudit.rasterImgCount} raster <img>, ${svgAudit.largeDecorativeSvgs.length} unannotated large decorative <svg>)`,
    details: svgAudit,
    fix: lazySvgTriggered ? 'Replace hand-drawn placeholder SVGs with real photography (`npx nibbo-cli media fetch <trade> --out assets/photos`) or mark true charts with data-chart / data-diagram.' : '',
  });

  // BR-08: Mobile Usability (390x844)
  const mob = mobile?.mobileAudit;
  const mobFails = [];
  const mobWarns = [];
  if (mob) {
    if (mob.bodyFontSize < 13) mobFails.push(`body font-size ${mob.bodyFontSize}px < 13px`);
    if (mob.smallInputs.length) {
      mobFails.push(`${mob.smallInputs.length} input(s) < 16px (${mob.smallInputs.slice(0, 3).map(i => `${i.selector}:${i.fontSize}px`).join(', ')})`);
    }
    if (mob.tinyTargets.length) {
      mobFails.push(`${mob.tinyTargets.length} primary button/link(s) < 28px tall (${mob.tinyTargets.slice(0, 3).map(t => `${t.selector}:${t.height}px`).join(', ')})`);
    }
    if (mob.smallTargets.length) {
      mobWarns.push(`${mob.smallTargets.length} primary button/link(s) < 36px tall (${mob.smallTargets.slice(0, 3).map(t => `${t.selector}:${t.height}px`).join(', ')})`);
    }
    if (mob.smallParagraphs.length) {
      mobWarns.push(`${mob.smallParagraphs.length} paragraph(s) < 13px (${mob.smallParagraphs.slice(0, 3).map(p => `${p.selector}:${p.fontSize}px`).join(', ')})`);
    }
  }
  const br08Status = mobFails.length ? 'fail' : mobWarns.length ? 'warn' : 'pass';
  rules.push({
    id: 'BR-08',
    layer: 'browser',
    title: 'Mobile Usability (390×844)',
    status: br08Status,
    message: mobFails.length || mobWarns.length
      ? [...mobFails, ...mobWarns].join('; ')
      : `Mobile typography & tap targets clean at 390×844 (body ${mob?.bodyFontSize || 16}px, 0 inputs < 16px, 0 buttons < 36px)`,
    details: mob || {},
    fix: mobFails.length || mobWarns.length ? 'Set input/select/textarea font-size >= 16px, body >= 14px, and primary buttons/links min-height >= 40–44px on mobile.' : '',
  });

  // BR-09: Industry Guardrail Check (no WebGL on non-tech / place trades)
  const maxWebglPerViewport = Math.max(0, ...viewportMetrics.map(v => (v?.webglCalls || []).length));
  const sampleWebglCalls = viewportMetrics.find(v => (v?.webglCalls || []).length > 0)?.webglCalls || [];
  const webglBlocked = industry.forbidWebGL && maxWebglPerViewport > 0;
  const webglExcess = !industry.forbidWebGL && maxWebglPerViewport > 4;
  rules.push({
    id: 'BR-09',
    layer: 'browser',
    title: 'Industry Guardrail Check',
    status: webglBlocked ? 'fail' : webglExcess ? 'warn' : 'pass',
    message: webglBlocked
      ? `WebGL <canvas> context detected on non-tech siteKind="${industry.siteKind}"${industry.kind ? ` (kind=${industry.kind})` : ''}: ${sampleWebglCalls.slice(0, 3).map(c => `${c.type}${c.id ? `#${c.id}` : ''}`).join(', ')}`
      : webglExcess
        ? `${maxWebglPerViewport} WebGL contexts active in a single viewport (recommended <= 4)`
        : `Industry guardrails respected (siteKind=${industry.siteKind}, WebGL contexts=${maxWebglPerViewport})`,
    details: { industry, maxWebglPerViewport, webglCalls: sampleWebglCalls },
    fix: webglBlocked ? 'Remove WebGL shaders/canvases on place/commerce/non-tech sites; use photography and restrained CSS transitions instead.' : '',
  });

  return rules;
}

/* ========================================================================== *
 * 9. Combined Static + Browser Gate (`runGate`)
 * ========================================================================== */

function buildStaticRules({ checkReport, slopReport, driftReport }) {
  const rules = [];

  // ST-TOKENS (only when .nibbo/tokens.{json,css} exists)
  if (checkReport && !checkReport.missingTokens) {
    const tokenFindings = (checkReport.findings || []).filter(f => !['slop', 'mobile'].includes(f.kind));
    const tokenErrors = tokenFindings.filter(f => f.severity === 'error');
    const tokenWarnings = tokenFindings.filter(f => f.severity !== 'error');
    rules.push({
      id: 'ST-TOKENS',
      layer: 'static',
      title: 'Design Token Compliance',
      status: tokenErrors.length ? 'fail' : tokenWarnings.length ? 'warn' : 'pass',
      message: tokenErrors.length
        ? `${tokenErrors.length} off-token color/font error(s), ${tokenWarnings.length} warning(s): ${tokenErrors.slice(0, 3).map(f => `${f.file}:${f.line} (${f.value})`).join(', ')}`
        : tokenWarnings.length
          ? `0 token errors, ${tokenWarnings.length} near-color/radius warning(s)`
          : `All ${checkReport.scanned} scanned file(s) comply with locked design tokens`,
      details: tokenFindings.slice(0, 15),
      fix: tokenErrors.length ? 'Replace off-token hexes, palettes, and fonts with var(--nb-*) CSS tokens from .nibbo/tokens.css.' : '',
    });
  }

  // ST-SLOP (always runs, even without .nibbo/tokens.json)
  if (slopReport) {
    const slopErrors = slopReport.findings.filter(f => f.gateSeverity === 'error');
    const slopWarnings = slopReport.findings.filter(f => f.gateSeverity !== 'error');
    rules.push({
      id: 'ST-SLOP',
      layer: 'static',
      title: 'Anti-AI-Slop & Layout Hygiene',
      status: slopErrors.length ? 'fail' : slopWarnings.length ? 'warn' : 'pass',
      message: slopErrors.length
        ? `${slopErrors.length} AI-slop / layout FAIL(s): ${slopErrors.slice(0, 4).map(f => `${f.file}:${f.line} [${f.ruleId}] "${f.value}"`).join('; ')}`
        : slopWarnings.length
          ? `0 slop errors, ${slopWarnings.length} advisory slop warning(s)`
          : `0 banned AI clichés, purple-neon gradients, or 100vw overflow hazards`,
      details: slopReport.findings.slice(0, 15),
      fix: slopErrors.length ? 'Replace banned AI marketing clichés with concrete facts, remove purple-neon gradients, and replace 100vw with 100%.' : '',
    });

    // ST-MOBILE (static mobile CSS hygiene)
    if (slopReport.mobileFindings && slopReport.mobileFindings.length > 0) {
      rules.push({
        id: 'ST-MOBILE',
        layer: 'static',
        title: 'Static Mobile CSS Hygiene',
        status: 'warn',
        message: `${slopReport.mobileFindings.length} static mobile CSS hint(s): ${slopReport.mobileFindings.slice(0, 3).map(f => `${f.file}:${f.line} (${f.value})`).join(', ')}`,
        details: slopReport.mobileFindings.slice(0, 10),
        fix: 'Use 100dvh instead of 100vh, input font-size >= 16px, and responsive max-width instead of fixed widths >= 480px.',
      });
    }
  }

  // ST-DRIFT (only when .nibbo/lock.json exists)
  if (driftReport && !driftReport.missingLock) {
    const errs = (driftReport.issues || []).filter(i => i.severity === 'error');
    rules.push({
      id: 'ST-DRIFT',
      layer: 'static',
      title: 'Multi-Turn Design Drift Lock',
      status: errs.length ? 'fail' : 'pass',
      message: errs.length
        ? `${errs.length} drift lock violation(s): ${errs.slice(0, 3).map(i => `[${i.check}] ${i.file || ''}: ${i.detail}`).join('; ')}`
        : `Matches locked Design DNA across ${driftReport.filesChecked} file(s)`,
      details: driftReport.issues || [],
      fix: errs.length ? 'Reuse locked stylesheets, header/footer landmarks, and approved palette hexes from .nibbo/primitives.md.' : '',
    });
  }

  return rules;
}

export async function runGate({
  cwd = process.cwd(),
  entry = '',
  target = '',
  url = '',
  staticOnly = false,
  browserOnly = false,
  shoot = false,
  chromePath = undefined,
  forceRawWs = false,
  viewports = VIEWPORTS,
} = {}) {
  const startedAt = Date.now();
  const resolved = await resolveTarget({ cwd, entry, target, url });
  const projectDir = resolved.projectDir;

  let checkReport = null;
  let slopReport = null;
  let driftReport = null;
  let staticRules = [];

  if (!browserOnly) {
    const hasTokens = Boolean(await loadProjectTokens(projectDir));
    if (hasTokens) {
      checkReport = await checkProject(projectDir, { mobile: true, slop: true });
      const slopFindings = checkReport.findings
        .filter(f => f.kind === 'slop')
        .map(f => ({
          ...f,
          gateSeverity: FAIL_SLOP_RULE_IDS.has(f.ruleId) || f.severity === 'error' ? 'error' : 'warning',
        }));
      const mobileFindings = checkReport.findings.filter(f => f.kind === 'mobile');
      const slopErrors = slopFindings.filter(f => f.gateSeverity === 'error').length;
      slopReport = {
        ok: slopErrors === 0,
        scanned: checkReport.scanned,
        errors: slopErrors,
        warnings: slopFindings.length - slopErrors,
        findings: slopFindings,
        mobileFindings,
      };
    } else {
      slopReport = await auditSlop(projectDir, { targetFile: resolved.targetFile, includeMobile: true });
    }

    const lockPath = path.join(projectDir, '.nibbo', 'lock.json');
    if (await fileExists(lockPath)) {
      const driftTarget = resolved.targetFile && isSubPath(projectDir, resolved.targetFile)
        ? path.relative(projectDir, resolved.targetFile)
        : '';
      driftReport = await driftCheckProject(projectDir, { target: driftTarget });
    }

    staticRules = buildStaticRules({ checkReport, slopReport, driftReport });
  }

  const dealJson = await readJsonSafe(path.join(projectDir, '.nibbo', 'deal.json'));
  const browserRes = await runBrowserAudit({
    cwd: resolved.cwd,
    entry: entry || target,
    url,
    staticOnly,
    shoot,
    chromePath,
    forceRawWs,
    viewports,
    dealJson,
  });

  const rules = [...staticRules, ...browserRes.rules];
  const pass = rules.filter(r => r.status === 'pass').length;
  const warn = rules.filter(r => r.status === 'warn').length;
  const fail = rules.filter(r => r.status === 'fail').length;
  const armed = await isArmedNibboProject(projectDir, { entry: resolved.entryPath || entry, url });

  return {
    ok: fail === 0,
    summary: { pass, warn, fail, total: rules.length },
    rules,
    target: {
      cwd: resolved.cwd,
      projectDir,
      entryPath: resolved.entryPath,
      url: browserRes.browserReport.url || url || null,
      siteKind: browserRes.industry.siteKind,
      kind: browserRes.industry.kind,
      trade: browserRes.industry.trade,
      armed,
    },
    staticReport: browserOnly ? null : { check: checkReport, slop: slopReport, drift: driftReport },
    browserReport: browserRes.browserReport,
    screenshots: browserRes.screenshots,
    durationMs: Date.now() - startedAt,
  };
}

/* ========================================================================== *
 * 10. Agent `Stop` Hook Mode (`runStopHook`)
 * ========================================================================== */

export async function isArmedNibboProject(cwd = process.cwd(), { entry = '', url = '' } = {}) {
  const absCwd = path.resolve(cwd);
  const nibboDir = path.join(absCwd, '.nibbo');
  const markers = ['deal.json', 'lock.json', 'tokens.json'];
  let hasMarker = false;
  for (const m of markers) {
    if (await isFile(path.join(nibboDir, m))) {
      hasMarker = true;
      break;
    }
  }
  if (!hasMarker) return false;
  if (url) return true;
  if (entry) {
    const resolved = path.resolve(absCwd, entry);
    if (await isFile(resolved)) return true;
  }
  const foundEntry = await findEntryHtmlInDir(absCwd);
  return Boolean(foundEntry);
}

function buildFailureSignature(rules) {
  return rules
    .filter(r => r.status === 'fail')
    .map(r => `${r.id}:${r.message}`)
    .sort()
    .join('|');
}

function formatBounceReason(gateReport, round, maxRounds) {
  const failing = gateReport.rules.filter(r => r.status === 'fail');
  const bullets = failing.map(r => {
    const fixPart = r.fix ? ` -> Fix: ${r.fix}` : '';
    return `[${r.id}] ${r.message}${fixPart}`;
  });
  return `Nibbo Gate (round ${round}/${maxRounds}) found ${failing.length} fixable FAIL(s): ${bullets.join(' | ')}`;
}

export async function runStopHook({
  cwd = process.cwd(),
  agent = 'claude',
  maxRounds = 3,
  entry = '',
  target = '',
  url = '',
  staticOnly = false,
  shoot = false,
  chromePath = undefined,
} = {}) {
  const absCwd = path.resolve(cwd);
  const cap = Number.isInteger(maxRounds) && maxRounds > 0 ? maxRounds : 3;
  const effectiveEntry = entry || target;

  const armed = await isArmedNibboProject(absCwd, { entry: effectiveEntry, url });
  if (!armed) {
    return {
      armed: false,
      decision: 'allow',
      exitCode: 0,
      round: 0,
      maxRounds: cap,
      capReached: false,
      payload: null,
      stdout: '',
      stderr: '',
      warning: '',
      gateReport: null,
    };
  }

  const statePath = path.join(absCwd, '.nibbo', 'gate-state.json');
  const prevState = (await readJsonSafe(statePath)) || { rounds: 0, lastSignature: '', lastRunAt: null };
  let currentRounds = Number.isInteger(prevState.rounds) && prevState.rounds >= 0 ? prevState.rounds : 0;

  // Reset stale session counter if last run was over 30 minutes ago
  if (prevState.lastRunAt) {
    const elapsed = Date.now() - Date.parse(prevState.lastRunAt);
    if (Number.isFinite(elapsed) && elapsed > SESSION_RESET_MS) {
      currentRounds = 0;
    }
  }

  const gateReport = await runGate({
    cwd: absCwd,
    entry: effectiveEntry,
    url,
    staticOnly,
    shoot,
    chromePath,
  });

  const nowIso = new Date().toISOString();
  const failCount = gateReport.summary.fail;

  if (failCount === 0) {
    await mkdir(path.dirname(statePath), { recursive: true });
    await writeFile(
      statePath,
      JSON.stringify({ rounds: 0, lastSignature: '', lastRunAt: nowIso }, null, 2) + '\n',
      'utf8'
    );
    return {
      armed: true,
      decision: 'allow',
      exitCode: 0,
      round: 0,
      maxRounds: cap,
      capReached: false,
      payload: null,
      stdout: '',
      stderr: '',
      warning: '',
      gateReport,
    };
  }

  const signature = buildFailureSignature(gateReport.rules);

  if (currentRounds >= cap) {
    await mkdir(path.dirname(statePath), { recursive: true });
    await writeFile(
      statePath,
      JSON.stringify({ rounds: currentRounds, lastSignature: signature, lastRunAt: nowIso }, null, 2) + '\n',
      'utf8'
    );
    const warning = `Nibbo Gate: reached max ${cap} bounce rounds with ${failCount} remaining FAIL(s); allowing exit to prevent an infinite loop. Run \`npx nibbo-cli gate\` to review remaining issues.`;
    return {
      armed: true,
      decision: 'allow',
      exitCode: 0,
      round: currentRounds,
      maxRounds: cap,
      capReached: true,
      payload: null,
      stdout: '',
      stderr: warning + '\n',
      warning,
      gateReport,
    };
  }

  const nextRound = currentRounds + 1;
  await mkdir(path.dirname(statePath), { recursive: true });
  await writeFile(
    statePath,
    JSON.stringify({ rounds: nextRound, lastSignature: signature, lastRunAt: nowIso }, null, 2) + '\n',
    'utf8'
  );

  const reason = formatBounceReason(gateReport, nextRound, cap);
  const normalizedAgent = String(agent || 'claude').toLowerCase();

  if (normalizedAgent === 'claude') {
    const payload = { decision: 'block', reason };
    return {
      armed: true,
      decision: 'block',
      exitCode: 0,
      round: nextRound,
      maxRounds: cap,
      capReached: false,
      payload,
      stdout: JSON.stringify(payload),
      stderr: '',
      warning: '',
      gateReport,
    };
  }

  // Codex / generic Stop hook: concise stderr summary + exit code 2
  return {
    armed: true,
    decision: 'block',
    exitCode: 2,
    round: nextRound,
    maxRounds: cap,
    capReached: false,
    payload: null,
    stdout: '',
    stderr: reason + '\n',
    warning: '',
    gateReport,
  };
}

/* ========================================================================== *
 * 11. Human-Readable Gate Report Formatter (`formatGateReport`)
 * ========================================================================== */

export function formatGateReport(res, { lang = 'zh' } = {}) {
  const zh = lang === 'zh';
  const lines = [];
  const labelTarget = res.target?.entryPath
    ? path.relative(res.target.cwd || process.cwd(), res.target.entryPath) || path.basename(res.target.entryPath)
    : res.target?.url || res.target?.projectDir || '.';
  const sec = ((res.durationMs || 0) / 1000).toFixed(2);
  const kindTag = res.target?.kind ? ` · ${res.target.kind}` : '';

  lines.push(
    zh
      ? `Nibbo 实景浏览器门禁 · ${labelTarget}${kindTag}（${sec}s）`
      : `Nibbo Gate · ${labelTarget}${kindTag} (${sec}s)`
  );
  lines.push('');
  lines.push(
    `${'STATUS'.padEnd(6)}  ${'RULE'.padEnd(9)}  ${'LAYER'.padEnd(7)}  ${zh ? '结果详情' : 'DETAIL'}`
  );
  lines.push('-'.repeat(76));

  const badge = status => (status === 'pass' ? 'PASS' : status === 'warn' ? 'WARN' : 'FAIL');
  for (const r of res.rules || []) {
    lines.push(`${badge(r.status).padEnd(6)}  ${String(r.id).padEnd(9)}  ${String(r.layer).padEnd(7)}  ${r.message}`);
    if (r.status !== 'pass' && r.fix) {
      lines.push(`${''.padEnd(26)}↳ ${zh ? '修复建议' : 'fix'}: ${r.fix}`);
    }
  }

  if (res.screenshots && res.screenshots.length > 0) {
    lines.push('');
    lines.push(zh ? '截图已保存：' : 'Screenshots saved:');
    for (const s of res.screenshots) {
      lines.push(`  · [${s.width}×${s.height}] ${s.relPath}`);
    }
  }

  lines.push('');
  const { pass = 0, warn = 0, fail = 0 } = res.summary || {};
  const verdict = res.ok ? (zh ? '通过 [PASS]' : 'PASSED [OK]') : (zh ? '拦截 [FAIL]' : 'BLOCKED [FAIL]');
  lines.push(
    zh
      ? `汇总：${pass} 通过 · ${warn} 提醒 · ${fail} 失败  →  ${verdict}`
      : `Summary: ${pass} PASS · ${warn} WARN · ${fail} FAIL  ->  ${verdict}`
  );
  return lines.join('\n');
}
