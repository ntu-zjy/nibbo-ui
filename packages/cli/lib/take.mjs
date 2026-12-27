// Bring library items into the project and repaint them in this brand's colours. Source goes into files, never into the chat.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { call } from './api.mjs';
import { adapt } from './color.mjs';
import { lay, NEXT } from './lay.mjs';
import { t as say } from './say.mjs';
const LICENSES = path.join(path.dirname(fileURLToPath(import.meta.url)), '../licenses');
const LIC = { MIT: 'MIT.txt', ISC: 'ISC-lucide.txt', 'Apache-2.0': 'Apache-2.0-paper.txt' };
const sum = (dir) => (fs.existsSync(dir) ? createHash('sha1').update(fs.readdirSync(dir).sort().map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\0')).digest('hex').slice(0, 12) : '');
const put = (f, s) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
const read = (f, d) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : d);

export async function take(root, ids, { force } = {}) {
  const cf = path.join(root, '.nibbo/atoms.json');
  const look = read(path.join(root, '.nibbo/look.json'), null);
  const img = path.join(root, 'public/img');
  const photos = fs.existsSync(img) ? fs.readdirSync(img).filter((f) => /\.(webp|jpe?g|png)$/.test(f)).map((f) => `./img/${f}`) : [];
  let list = read(cf, []); const want = new Set(); const got = [];
  const flat = (id) => /^(icon|sound|texture)\//.test(id);
  // Two libraries may use the same name for different things: the second one gets its library's name in front
  const homes = new Map(list.filter((x) => /^src\/atoms\//.test(x.file || '')).map((x) => [x.file.split('/')[2], x.id]));
  const slugOf = (id) => { const [src, name] = id.split('/'); for (const s of [name, `${src}-${name}`]) if (!homes.has(s) || homes.get(s) === id) { homes.set(s, id); return s; } return `${src}-${name}`; };
  // Never write over a part somebody has worked on
  const kept = (id) => { const dir = path.join(root, 'src/atoms', slugOf(id)); return !flat(id) && !force && fs.existsSync(dir) && sum(dir) !== list.find((x) => x.id === id)?.sum; };
  ids = [...new Set(ids)];
  const need = ids.filter((id) => !kept(id));
  const { items, cost, left } = need.length ? await call('take', { ids: need }) : { items: [], cost: 0 };
  const by = new Map(items.map((x) => [x.id, x]));
  for (const id of ids) {
    const old = list.find((x) => x.id === id);
    const [kind, ...restId] = id.replace(/^icon\/([^/]+)@brand$/, 'icon/brand/$1').split('/');
    if (!by.has(id)) { got.push({ id, kind: 'part', slug: slugOf(id), say: say(`${id} is already in src/atoms/${slugOf(id)}/ and has been changed, so it was left alone. Add --force for a fresh copy.`, `${id} 已经在 src/atoms/${slugOf(id)}/ 里，而且改过，没有覆盖。要重取原版就加 --force。`) }); continue; }
    const t = by.get(id);
    if (['icon', 'sound', 'texture'].includes(kind)) {
      const file = kind === 'sound' ? `public/sfx/${restId[0]}.mp3` : kind === 'texture' ? `public/tex/${restId[0]}.webp` : '';
      if (file) put(path.join(root, file), Buffer.from(t.data, 'base64'));
      list = [...list.filter((x) => x.id !== id), { id, file: file || 'src/icons.tsx', license: t.credit.license, copyright: t.credit.copyright, repo: t.credit.repo }];
      got.push({ id, kind, name: restId.at(-1), file, svg: t.svg, set: t.set });
      continue;
    }
    const slug = slugOf(id);
    const dir = path.join(root, 'src/atoms', slug);
    fs.rmSync(dir, { recursive: true, force: true });
    const { names, files } = lay(t, slug);
    const did = { color: 0, corner: 0, picture: 0 }; const all = [];
    for (const f of Object.keys(t.files)) {
      let code = files[names[f]];
      // Long comments change nothing when it runs, and cost whoever edits the file thousands of tokens to read
      code = code.replace(/^[ \t]*\/\*(?!\s*eslint)[\s\S]*?\*\/[ \t]*\n/gm, (m) => (m.length > 160 ? '' : m)).replace(/\n{3,}/g, '\n\n');
      const r = adapt(code, look, photos); code = r.code; for (const k in did) did[k] += r.n[k];
      const by = `/* ${id} · ${t.credit.license} · ${t.credit.copyright} · ${t.credit.repo} @${t.credit.commit.slice(0, 7)} · modified */\n`;
      const lead = code.match(/^\s*(["']use client["'];?\s*)/);
      put(path.join(dir, names[f]), by + (lead ? code.slice(lead[0].length) : code)); all.push(code);
    }
    const text = all.join('\n');
    for (const [n, code] of Object.entries(NEXT)) if (text.includes(`../next-${n}`)) put(path.join(root, `src/atoms/next-${n}.tsx`), code);
    list = [...list.filter((x) => x.id !== id), { id, file: `src/atoms/${slug}/${slug}.tsx`, license: t.credit.license, copyright: t.credit.copyright, repo: t.credit.repo, commit: t.credit.commit, became: old?.became || '', sum: sum(dir) }];
    const src = all[Object.keys(t.files).indexOf(t.entry)];
    const grab = (re) => [...src.matchAll(re)].map((m) => { let i = src.indexOf('{', m.index), d = 0, j = i; if (i < 0 || i - m.index > 160) return ''; for (; j < src.length; j++) { if (src[j] === '{') d++; if (src[j] === '}' && !--d) break; } return src.slice(m.index, j + 1); }).filter(Boolean);
    const props = grab(/^(?:export\s+)?(?:interface|type)\s+\w*(?:Props|Item|Ref|Options)\b/gm).join('\n').replace(/\/\*\*?([\s\S]*?)\*\//g, (_, c) => `//${c.replace(/\s*\*\s*/g, ' ').replace(/@default(Value)?/g, '=').trim().slice(0, 70)}`).replace(/\n\s*\n/g, '\n').slice(0, 1500);
    const own = new Set([...text.matchAll(/["']?(--[a-z][\w-]*)["']?\s*:/g)].map((m) => m[1]));
    const theme = /^--(color|radius|font|background|foreground|card|popover|muted|border|input|ring|primary|secondary|accent|destructive|chart|scroll-area|radix|anchor|available|transform-origin|accordion|collapsible|popup|positioner|active-tab|progress|slider|toast|drawer|gap|cell|rdp|tw)/;
    const vars = [...new Set([...text.matchAll(/var\((--[a-z][\w-]*)/g)].map((m) => m[1]))].filter((v) => !own.has(v) && !theme.test(v));
    const exp = [...new Set([...src.matchAll(/export\s+(?:default\s+)?(?:async\s+)?(?:function|const|class)\s+(\w+)/g)].map((m) => m[1]).concat([...src.matchAll(/export\s*\{([^}]+)\}/g)].flatMap((m) => m[1].split(',').map((x) => x.trim().split(/\s+as\s+/).pop()).filter(Boolean))))];
    const def = /export default/.test(src);
    const far = [...new Set([...text.matchAll(/https?:\/\/([a-z0-9.-]+\.[a-z]{2,})/g)].map((m) => m[1]).filter((h) => !/w3\.org|react|github\.com|motion\.dev/.test(h)))];
    const warn = [t.note, far.length && say(`it still loads from ${far.slice(0, 3).join(', ')}: use your own files`, `还会请求 ${far.slice(0, 3).join('、')}，换成自己的文件`), vars.length && say(`define these variables: ${vars.join(' ')}`, `要你定义的变量 ${vars.join(' ')}`)].filter(Boolean);
    const uses = [...new Set([...t.npm, ...(/\bclsx\b/.test(text) ? ['clsx'] : []), ...(/tailwind-merge/.test(text) ? ['tailwind-merge'] : []), ...(/class-variance-authority/.test(text) ? ['class-variance-authority'] : [])])].filter((n) => n !== 'next');
    uses.forEach((n) => want.add(n));
    if (uses.includes('motion')) calm(root);
    got.push({ id, kind: 'part', slug, file: `src/atoms/${slug}/${slug}.tsx`, exp, def, props, npm: uses, did, warn });
  }
  put(cf, JSON.stringify(list, null, 2));
  licences(root, list);
  const pj = path.join(root, 'package.json'); const pkg = read(pj, null); const add = pkg ? [...want].filter((n) => !pkg.dependencies?.[n] && !pkg.devDependencies?.[n]) : [];
  return { got, add, cost, left };
}
// When the visitor has asked for less motion, library parts must stop too. One wrapper covers the whole site
function calm(root) {
  const f = path.join(root, 'src/main.tsx'); if (!fs.existsSync(f)) return;
  const s = fs.readFileSync(f, 'utf8'); if (/MotionConfig/.test(s) || !/render\(<App \/>\)/.test(s)) return;
  fs.writeFileSync(f, `import { MotionConfig } from 'motion/react';\n${s.replace('render(<App />)', 'render(<MotionConfig reducedMotion="user"><App /></MotionConfig>)')}`);
}
export function licences(root, list) {
  if (!list.length) return;
  const by = {}; for (const x of list) (by[x.license] ??= []).push(x);
  const text = { 'CC0-1.0': 'The author has waived all rights (CC0 1.0, https://creativecommons.org/publicdomain/zero/1.0/).', Nibbo: 'Drawn by Nibbo. You may use it as part of this website.' };
  for (const [k, f] of Object.entries(LIC)) text[k] = fs.readFileSync(path.join(LICENSES, f), 'utf8');
  put(path.join(root, 'src/atoms/LICENSES.txt'), Object.entries(by).map(([k, l]) => { const g = {}; for (const x of l) (g[`${x.copyright || ''}\n${x.repo || ''}`.trim()] ??= []).push(x.id); return `== ${k} ==\n\n${Object.entries(g).map(([c, i]) => `${i.join(', ')}\n${c}`).join('\n\n')}\n\n${text[k] || ''}`; }).join('\n\n\n') + '\n');
}
const DID = { color: ['colours', '颜色'], corner: ['corners', '圆角'], picture: ['pictures', '图片'] };
export const tell = (g) => {
  if (g.say) return g.say;
  if (g.kind !== 'part') return `${g.id} → ${g.file || 'src/icons.tsx'}`;
  const did = Object.entries(g.did).filter(([, n]) => n);
  return [
    `${g.id} → ${g.file}`,
    `export: ${g.def ? 'default ' : ''}${g.exp.join(', ')}`,
    did.length ? say(`Repainted in your brand: ${did.map(([k, n]) => `${n} ${DID[k][0]}`).join(', ')}`, `已改成你的品牌：${did.map(([k, n]) => `${DID[k][1]} ${n} 处`).join('，')}`) : say('It has no fixed colours or pictures to change', '没有写死的颜色和图片'),
    g.props || say('(no separate props type: read the top of the file before using it)', '(没有单独的参数类型，用前看一眼文件开头)'),
    g.warn.length && say(`Watch out: ${g.warn.join('; ')}`, `注意：${g.warn.join('；')}`),
  ].filter(Boolean).join('\n');
};
