// Talking to Nibbo: the key, signing in, and one call that survives dropped connections.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Oops, isZh, t } from './say.mjs';

export const VERSION = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../package.json'), 'utf8')).version;
export const API = (process.env.NIBBO_API_BASE || 'https://nibbo.jinglan.org').replace(/\/+$/, '');
const HOME = path.join(os.homedir(), '.nibbo');
const CONFIG = path.join(HOME, 'config.json');
const PENDING = path.join(HOME, 'login.json');
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return {}; } };
const save = (f, data) => { fs.mkdirSync(HOME, { recursive: true, mode: 0o700 }); fs.writeFileSync(f, JSON.stringify(data, null, 2), { mode: 0o600 }); };
export const config = () => readJson(CONFIG);
export const key = () => (process.env.NIBBO_TOKEN || config().token || '').trim();
const nap = (ms) => new Promise((ok) => setTimeout(ok, ms));

// A project is a random number, never its name. Taking the same part twice in one project costs nothing
let where = '';
export function inProject(root) {
  const dir = path.join(root, '.nibbo'); const f = path.join(dir, 'nib.json');
  const was = readJson(f);
  if (was.id) { where = was.id; return; }
  where = crypto.randomBytes(8).toString('hex');
  if (fs.existsSync(dir)) fs.writeFileSync(f, `${JSON.stringify({ ...was, id: where })}\n`);
}

const lost = () => new Oops(t(
  `Can’t reach Nibbo (${API}). Check the connection and run the same command again. A step that is already paid for is not charged twice.`,
  `连不上 Nibbo（${API}）。检查一下网络，重跑同一条命令。已经扣过点的步骤不会再扣。`), { code: 'net' });

const telemetryOff = () => /^(0|false|off|no)$/i.test((process.env.NIBBO_TELEMETRY || '').trim());

/** Long steps answer slowly or in halves: keep asking for the same thing until it is there */
export async function call(act, body = {}) {
  const payload = JSON.stringify({ project: where, lang: isZh() ? 'zh' : 'en', ...body });
  if (payload.length > 4.4e6) throw new Oops(t('The pictures are too big to send in one go.', '图太大，一次发不过去。'));
  const headers = {
    authorization: `Bearer ${key()}`,
    'content-type': 'application/json',
    'user-agent': `nibbo-cli/${VERSION}`,
    ...(telemetryOff() ? { 'x-nibbo-telemetry': '0' } : {}),
  };
  let bad = 0;
  for (let n = 0; n < 40; n++) {
    let r; let out;
    try {
      r = await fetch(`${API}/api/flow?a=${act}`, { method: 'POST', headers, body: payload, signal: AbortSignal.timeout(330e3) });
      out = JSON.parse(await r.text());
    } catch {
      if (r && r.status < 500 && r.status !== 200) throw new Oops(t(`Nibbo answered with an error (${r.status}). Update the tool and try again.`, `Nibbo 那边报错（${r.status}）。更新一下工具再试。`));
      if (++bad > 3) throw lost();
      await nap(1500 * bad);
      continue;
    }
    if (out.wait) continue;
    if (out.error) throw new Oops(out.say || String(out.error), { code: out.error, retryable: out.retryable, exit: out.error === 'credits' ? 2 : 1 });
    return out;
  }
  throw lost();
}

const post = async (a, body) => { try { const r = await fetch(`${API}/api/auth?a=${a}`, { method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': `nibbo-cli/${VERSION}` }, body: JSON.stringify({ lang: isZh() ? 'zh' : 'en', ...body }) }); return await r.json(); } catch { throw lost(); } };
function openBrowser(url) {
  if (process.env.CI || process.env.NIBBO_NO_BROWSER) return;
  const [cmd, ...args] = process.platform === 'darwin' ? ['open', url] : process.platform === 'win32' ? ['rundll32', 'url.dll,FileProtocolHandler', url] : ['xdg-open', url];
  try { const c = spawn(cmd, args, { stdio: 'ignore', detached: true }); c.on('error', () => {}); c.unref(); } catch {}
}

export async function login({ paste, wait = 100 } = {}) {
  if (paste) {
    if (!/^nb_live_\w{20,}$/.test(paste)) throw new Oops(t('That isn’t a Nibbo key. It starts with nb_live_ and is on your account page.', '这不是 Nibbo 的密钥。密钥以 nb_live_ 开头，在账户页里。'));
    save(CONFIG, { ...config(), token: paste });
    return t(`Key saved. ${(await call('balance')).left} credits left.`, `密钥存好了，还剩 ${(await call('balance')).left} 点。`);
  }
  if (key()) {
    try { const b = await call('balance'); return t(`Already signed in${config().email ? ` as ${config().email}` : ''}. ${b.left} credits left. To switch accounts, run nib logout first.`, `已经登录了${config().email ? `（${config().email}）` : ''}，还剩 ${b.left} 点。要换账户，先 nib logout。`); }
    catch (e) { if (e.code !== 'key') throw e; }
  }
  // An agent's shell often gives up after two minutes. The code is kept, so running login again picks up the same one
  let p = readJson(PENDING);
  if (!p.deviceCode || p.api !== API || Date.now() > p.until - 15e3) {
    const s = await post('device-start');
    if (!s.deviceCode) throw new Oops(s.error || t('Couldn’t start signing in. Try again in a minute.', '现在登录不了，过一分钟再试。'));
    p = { ...s, api: API, until: Date.now() + s.expiresIn * 1000 };
    save(PENDING, p);
    openBrowser(p.verifyUrl);
  }
  console.log(t(`Open this page, sign in and approve. The code there must be ${p.userCode}:\n${p.verifyUrl}\n`, `打开这个网页，登录后点同意。网页上的码要和这个一样：${p.userCode}\n${p.verifyUrl}\n`));
  for (const end = Date.now() + wait * 1000; Date.now() < Math.min(end, p.until);) {
    await nap((p.interval || 3) * 1000);
    const r = await post('device-poll', { deviceCode: p.deviceCode }).catch(() => ({}));
    if (r.status === 'approved') {
      fs.rmSync(PENDING, { force: true });
      save(CONFIG, { ...config(), token: r.token, email: r.email, lang: isZh() ? 'zh' : 'en' });
      return t(`Signed in as ${r.email}. ${r.credits} credits.`, `登录好了，${r.email}，有 ${r.credits} 点。`);
    }
    if (r.status === 'expired') { fs.rmSync(PENDING, { force: true }); throw new Oops(t('That code has expired. Run nib login again for a new one.', '这个码过期了，再跑一次 nib login 换新的。')); }
  }
  throw new Oops(t('Not approved yet. Once it is, run nib login again: the same code still works.', '还没有点同意。点了以后再跑一次 nib login，还是这个码。'), { code: 'waiting', exit: 3 });
}
export function logout() {
  fs.rmSync(PENDING, { force: true });
  const { token, email, ...rest } = config();
  save(CONFIG, rest);
  return t('Signed out on this computer.', '这台电脑上已经退出登录。');
}

/** Design specs from the previous Nibbo, for people who bought the lifetime plan */
export async function specs(root, id) {
  const get = async (q) => { let r; try { r = await fetch(`${API}/api/registry?${q}&lang=${isZh() ? 'zh' : 'en'}`, { headers: key() ? { authorization: `Bearer ${key()}` } : {} }); } catch { throw lost(); } const j = await r.json(); if (!r.ok) throw new Oops(j.error); return j; };
  if (!id) return `${(await get('list=1')).styles.map((s) => `${s.id}  ${s.name[isZh() ? 'zh' : 'en']}`).join('\n')}\n\n${t('Get one: nib specs <id>', '取一套：nib specs <编号>')}`;
  const { files } = await get(`style=${encodeURIComponent(id)}`);
  const dir = path.join(root, '.nibbo/specs', id.replace(/[^\w-]/g, ''));
  fs.mkdirSync(dir, { recursive: true });
  for (const [f, s] of Object.entries(files)) fs.writeFileSync(path.join(dir, path.basename(f)), s);
  return `ok ${path.relative(root, dir)}/  ${Object.keys(files).join(', ')}`;
}
