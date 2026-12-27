// Turns what the owner agreed to show into one public page, "how this site was designed", plus design.json for programs.
// Only run when they said yes. The full rules (taste.md, story.md) stay in the project and never go on this page.
import fs from 'node:fs';
import path from 'node:path';
import { Oops, t as say } from './say.mjs';

const gap = (n) => (/[\x20-\x7e]$/.test(n) ? `${n} ` : n);
const SAY = {
  en: { lang: 'en', title: (n) => `How ${n} was designed`, back: (n) => `Back to ${n}`, lead: 'Every choice here started from one picture.', from: 'The picture', to: 'The page', material: 'What it’s made of', motion: 'How it moves', voice: 'How it talks', colour: 'Colours, taken from the photographs', never: 'Left out on purpose', parts: 'Parts, and who made them', partsNote: 'Open-source work, changed to fit this site. The full licences are at the bottom.', by: 'Designed with', data: 'Same choices as data', license: 'Licences in full' },
  zh: { lang: 'zh-CN', title: (n) => `${gap(n)}是怎么设计的`, back: (n) => `回到${/^[\x20-\x7e]/.test(n) ? ' ' : ''}${n}`, lead: '这个网站的每个选择，都从一张图开始。', from: '那张图', to: '做出来的网页', material: '用什么质感', motion: '怎么动', voice: '怎么说话', colour: '颜色，从图里取的', never: '故意不用', parts: '用到的零件和作者', partsNote: '开源作品，按这个网站改过。许可全文在页面最下面。', by: '设计工具', data: '同样的内容，给程序读', license: '许可全文' },
};
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);

/** The typefaces come from npm in hundreds of small files. Keep only the ones this page's words need */
function faces(root, out, words) {
  const css = path.join(root, 'src/fonts.css'); if (!fs.existsSync(css)) return '';
  const code = [...new Set([...words].map((c) => c.codePointAt(0)))];
  const has = (range) => range.split(',').some((r) => { const [a, b = a] = r.trim().replace(/^U\+/i, '').split('-'); const [lo, hi] = [parseInt(a.replace(/\?/g, '0'), 16), parseInt(b.replace(/\?/g, 'F'), 16)]; return code.some((c) => c >= lo && c <= hi); });
  const keep = [];
  for (const [, id] of fs.readFileSync(css, 'utf8').matchAll(/@import "([^"]+)"/g)) {
    const dir = path.join(root, 'node_modules', id.replace(/\/[^/]+\.css$/, '')); const file = path.join(dir, id.endsWith('.css') ? path.basename(id) : 'index.css');
    if (!fs.existsSync(file)) continue;
    for (const [block] of fs.readFileSync(file, 'utf8').matchAll(/@font-face\s*\{[^}]*\}/g)) {
      const range = block.match(/unicode-range:\s*([^;}]+)/)?.[1]; const src = block.match(/url\(\.?\/?([^)]+\.woff2)\)/)?.[1];
      if (!src || (range && !has(range)) || !fs.existsSync(path.join(dir, src))) continue;
      fs.copyFileSync(path.join(dir, src), path.join(out, path.basename(src)));
      keep.push(block.replace(/src:[^;}]+/, `src: url(design/${path.basename(src)}) format("woff2")`));
    }
  }
  return keep.join('\n');
}

export function card(root) {
  const nib = (f) => path.join(root, '.nibbo', f);
  const none = say('Nothing was made. ', '没有生成。');
  if (!fs.existsSync(nib('look.json'))) throw new Oops(none + say('There is no .nibbo/look.json yet: run nib pick first.', '还没有 .nibbo/look.json，先跑 nib pick。'));
  const look = JSON.parse(fs.readFileSync(nib('look.json'), 'utf8'));
  const p = look.public || {};
  const need = Object.entries({ lang: say('en or zh', 'en 或 zh'), name: say('name of the site', '网站名'), line: say('what it stands for, in one sentence', '一句话介绍'), material: say('what it is made of', '用什么质感'), motion: say('how it moves', '怎么动'), voice: say('how it talks', '怎么说话'), never: say('what was left out on purpose, a list', '故意不用的，数组') }).filter(([k]) => !p[k]?.length);
  if (need.length) throw new Oops(none + say(`These are missing from “public” in .nibbo/look.json:\n${need.map(([k, v]) => `  ${k}: ${v}`).join('\n')}\nExcept for lang, visitors will read them, so write in the site’s own language. taste.md has the material.`, `.nibbo/look.json 的 public 里还缺：\n${need.map(([k, v]) => `  ${k}：${v}`).join('\n')}\n除了 lang，都是给访客看的话，用网站自己的语言写。素材在 taste.md 里。`));
  // Paths may count from .nibbo/ or from the project folder
  const at = (f) => [nib(f), path.join(root, f)].find((x) => fs.existsSync(x) && fs.statSync(x).isFile());
  const anchor = at(p.anchor || look.anchor || '-');
  if (!anchor) throw new Oops(none + say(`Can’t find the anchor picture: ${p.anchor || look.anchor || '(not set)'}. public.anchor takes a path such as anchors/1.png.`, `找不到参考图：${p.anchor || look.anchor || '（没写）'}。public.anchor 要写图片路径，比如 anchors/1.png。`));
  const first = p.shot || (at('shots/desktop-01.jpg') ? 'shots/desktop-01.jpg' : '');
  if (first && !at(first)) throw new Oops(none + say(`Can’t find the screenshot: ${first}. public.shot takes a path such as shots/desktop-01.jpg.`, `找不到网页截图：${first}。public.shot 要写图片路径，比如 shots/desktop-01.jpg。`));
  const t = /^zh/i.test(p.lang) ? SAY.zh : SAY.en;
  const every = (fs.existsSync(nib('atoms.json')) ? JSON.parse(fs.readFileSync(nib('atoms.json'), 'utf8')) : []).filter((a) => fs.existsSync(path.join(root, a.file)));
  // Twelve icons from one set are one line
  const atoms = [...new Map(every.map((a) => { const id = a.id.startsWith('icon/') ? a.id.split('/').slice(0, 2).join('/') : a.id; return [id, { ...a, id }]; })).values()];
  const lic = path.join(root, 'src/atoms/LICENSES.txt');
  const licences = fs.existsSync(lic) ? fs.readFileSync(lic, 'utf8') : '';
  const out = path.join(root, 'public/design');
  fs.mkdirSync(out, { recursive: true });
  const put = (from, name) => { fs.copyFileSync(from, path.join(out, name)); return `design/${name}`; };
  // The hero on the site is the anchor picture, already made light
  const light = path.join(root, 'public/img/hero.webp'); const main = !p.anchor && fs.existsSync(light) ? light : anchor;
  const pic = put(main, `anchor${path.extname(main)}`);
  const page = first ? put(at(first), `page${path.extname(first)}`) : '';
  const font = look.type.file ? put(path.join(root, look.type.file), `font${path.extname(look.type.file)}`) : '';
  const text = look.type.textFile ? put(path.join(root, look.type.textFile), `text${path.extname(look.type.textFile)}`) : '';

  const colours = { ...look.color, ...(look.paper ? { paper: look.paper } : {}), ...(look.ink ? { ink: look.ink } : {}) };
  const ramp = look.ramp.map((n) => colours[n]).sort((a, b) => lum(b) - lum(a));
  const [paper, ink] = [ramp[0], ramp.at(-1)];
  const data = {
    name: p.name, idea: p.line, anchor: pic,
    material: p.material, motion: p.motion, voice: p.voice, never: p.never,
    color: colours, type: look.type.display, radius: look.shape.px, ease: look.motion.ease,
    parts: atoms.map((a) => ({ id: a.id, became: a.became || undefined, license: a.license, copyright: a.copyright, source: a.repo })),
    generator: 'Nibbo, https://nibbo.jinglan.org',
  };
  fs.writeFileSync(path.join(root, 'public/design.json'), JSON.stringify(data, null, 2) + '\n');

  const html = `<!doctype html>
<html lang="${t.lang}">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t.title(p.name))}</title>
<meta name="description" content="${esc(p.line)} ${esc(t.lead)}">
<meta property="og:title" content="${esc(t.title(p.name))}">
<meta property="og:description" content="${esc(p.line)}">
<meta property="og:image" content="${esc((p.url || '.').replace(/\/$/, ''))}/${page || pic}">
<link rel="alternate" type="application/json" href="design.json">
<style>
/* faces */
${font ? `@font-face { font-family: Site; src: url(${font}); font-weight: 100 900; font-display: swap; }` : ''}
${text ? `@font-face { font-family: Text; src: url(${text}); font-weight: 100 900; font-display: swap; }` : ''}
* { box-sizing: border-box; }
body { margin: 0; background: ${paper}; color: ${ink}; font: 500 1.0625rem/1.5 ${text ? 'Text, ' : ''}${font && look.type.text === look.type.display ? 'Site, ' : ''}"${esc(look.type.text || look.type.display)}", system-ui, sans-serif; }
:focus-visible { outline: 2px solid currentColor; outline-offset: 4px; }
a { color: inherit; text-underline-offset: .3em; }
h1, h2, p, dl, dd, ul, figure { margin: 0; padding: 0; }
h1, h2 { font-family: ${font ? 'Site, ' : ''}"${esc(look.type.display)}", system-ui, sans-serif; font-weight: ${look.type.weight || 600}; letter-spacing: ${look.type.track || '-.035em'}; text-wrap: balance; }
.wrap { padding-inline: clamp(1.25rem, 3.4vw, 3.25rem); }
.top { background: ${ink}; color: ${paper}; padding-block: 1.5rem clamp(2.5rem, 7vw, 6rem); }
h1 { margin-top: clamp(3rem, 9vw, 8rem); font-size: clamp(2.6rem, 8vw, 7.5rem); line-height: .95; max-width: 14ch; }
.top p { margin-top: 1.5rem; font-size: 1.25rem; }
.pair { display: grid; grid-template-columns: ${page ? '1fr 1fr' : '1fr'}; gap: 2px; background: ${ink}; color: ${paper}; }
.pair img { display: block; width: 100%; aspect-ratio: 8 / 5; object-fit: cover; object-position: top; }
.pair figcaption { padding: .9rem clamp(1.25rem, 3.4vw, 3.25rem) 1.5rem; }
.reads { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2rem 3rem; padding-block: clamp(3rem, 8vw, 7rem); }
.reads dt { opacity: .72; } .reads dd { margin-top: .5rem; font-size: 1.5rem; line-height: 1.3; letter-spacing: -.015em; }
h2 { font-size: clamp(1.75rem, 3.4vw, 2.75rem); line-height: 1.05; }
.dye { display: flex; margin-top: 1.75rem; }
.dye li { flex: 1 1 0; min-width: 0; min-height: 15rem; padding: 1rem; display: flex; flex-direction: column; justify-content: flex-end; list-style: none; }
.dye b { font-weight: 600; font-size: 1.125rem; text-transform: capitalize; } .dye span { font-variant-numeric: tabular-nums; }
.two { display: grid; grid-template-columns: 1fr 1.75fr; gap: 2rem; padding-block: clamp(3rem, 8vw, 7rem) 0; }
.two:last-of-type { padding-bottom: clamp(3rem, 8vw, 7rem); }
.two p { margin-top: .75rem; max-width: 22rem; text-wrap: pretty; }
.two li { list-style: none; padding: .9rem 0; border-top: 1px solid color-mix(in oklab, ${ink}, ${paper} 70%); font-size: 1.25rem; }
.parts li { display: grid; grid-template-columns: 1fr 1fr; gap: .25rem 2rem; } .parts span:last-child { font-size: 1.0625rem; }
footer { background: ${ink}; color: ${paper}; padding-block: 1.75rem; display: flex; flex-wrap: wrap; gap: .75rem 2.5rem; }
details { flex-basis: 100%; } summary { cursor: pointer; } pre { white-space: pre-wrap; font: inherit; font-size: .9375rem; max-width: 46rem; }
@media (max-width: 760px) {
  .pair, .reads, .two, .parts li { grid-template-columns: 1fr; }
  .dye { flex-direction: column; } .dye li { min-height: 4rem; flex-direction: row; align-items: center; justify-content: space-between; padding-inline: clamp(1.25rem, 3.4vw, 3.25rem); }
}
</style>
<header class="top wrap">
  <a href="./">${esc(t.back(p.name))}</a>
  <h1>${esc(p.line)}</h1>
  <p>${esc(t.lead)}</p>
</header>
<div class="pair">
  <figure><img src="${pic}" alt=""><figcaption>${esc(t.from)}</figcaption></figure>
  ${page ? `<figure><img src="${page}" alt=""><figcaption>${esc(t.to)}</figcaption></figure>` : ''}
</div>
<main>
  <dl class="reads wrap">
    ${['material', 'motion', 'voice'].map((k) => `<div><dt>${esc(t[k])}</dt><dd>${esc(p[k])}</dd></div>`).join('\n    ')}
  </dl>
  <section>
    <h2 class="wrap">${esc(t.colour)}</h2>
    <ul class="dye">
      ${Object.entries(colours).map(([n, c]) => `<li style="background:${c};color:${lum(c) > 0.18 ? '#000' : '#fff'}"><b>${esc(p.names?.[n] || n)}</b><span>${c}</span></li>`).join('\n      ')}
    </ul>
  </section>
  <section class="two wrap">
    <h2>${esc(t.never)}</h2>
    <ul>${p.never.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
  </section>
  <section class="two wrap">
    <div><h2>${esc(t.parts)}</h2><p>${esc(t.partsNote)}</p></div>
    <ul class="parts">${atoms.map((a) => `<li><span>${esc(a.became || a.id.split('/').at(-1))}</span><span><a href="${esc(a.repo)}">${esc(a.id)}</a>, ${esc((a.copyright || '').replace(/^Copyright \(c\)\s*/i, '© '))}${a.license === a.copyright ? '' : `, ${esc(a.license)}`}</span></li>`).join('')}</ul>
  </section>
</main>
<footer class="wrap">
  <span>${esc(t.by)} <a href="https://nibbo.jinglan.org/?from=colophon">Nibbo</a></span>
  <a href="design.json">${esc(t.data)}</a>
  ${p.note ? `<span>${esc(p.note)}</span>` : ''}
  <details><summary>${esc(t.license)}</summary><pre>${esc(licences)}</pre></details>
</footer>
</html>
`;
  const own = faces(root, out, html.replace(/<style>[^]*?<\/style>|<pre>[^]*?<\/pre>|<[^>]+>/g, ' '));
  fs.writeFileSync(path.join(root, 'public/colophon.html'), html.replace('/* faces */', () => own));
  return [
    say(`ok public/colophon.html, public/design.json (${every.length} library items credited)`, `ok public/colophon.html, public/design.json（${every.length} 件素材已署名）`),
    t === SAY.zh && !p.names && '颜色名还是英文的。想换成中文，在 look.json 的 public.names 里写，比如 {"red":"大红"}，再跑一次。',
    !page && say('No screenshot of the page yet. Run nib shot, then nib card again.', '还没有网页截图，先跑 nib shot，再跑一次 nib card。'),
    fs.statSync(main).size > 6e5 && say('The anchor picture is over 600 KB. Make it smaller.', '参考图超过 600 KB，压小一点再放。'),
  ].filter(Boolean).join('\n');
}
