// Turns the plan (board.json) into the first draft of the home page. The layout is already right;
// what is left for the coding agent is the interaction in Act.tsx and connecting the parts in src/pieces/.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { writeLook } from './look.mjs';
import { take } from './take.mjs';
import { isZh, many, t } from './say.mjs';

export const TODO = 'TODO(nib)';
// How large headlines may grow, by the kind of maker. A company or a writer doesn't shout
const LOUD = { company: 0.5, person: 0.55, things: 0.65, place: 0.75, unseen: 0.8, event: 1 };
const s = (v) => JSON.stringify(v ?? '');
// Line breaks out of a headline: Chinese joins up, English gets a space
const flat = (x) => String(x ?? '').replace(/([\u2e80-\uffef])\n/g, '$1').replace(/\n/g, ' ');
const prop = (k, v) => (v === undefined || v === null || v === '' || v === false ? '' : v === true ? ` ${k}` : typeof v === 'string' && !/["\n\\{}<>&]/.test(v) ? ` ${k}="${v}"` : ` ${k}={${JSON.stringify(v)}}`);
const camel = (x) => x.split(/[^a-zA-Z0-9]+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join('');
const last = (id) => id.replace(/@brand$/, '').split('/').at(-1);
const comma = () => (isZh() ? '、' : ', ');
const sha = (x) => createHash('sha1').update(x).digest('hex').slice(0, 12);

// ---- What nib wrote itself is remembered. A file somebody has worked on since is copied to .nibbo/before/ first ----
const bookOf = (root) => { const f = path.join(root, '.nibbo/nib.json'); try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return {}; } };
export function remember(root, files) {
  const b = bookOf(root); b.wrote ??= {};
  for (const f of files) b.wrote[f] = sha(fs.readFileSync(path.join(root, f)));
  fs.writeFileSync(path.join(root, '.nibbo/nib.json'), `${JSON.stringify(b)}\n`);
}
function writer(root) {
  const { wrote = {} } = bookOf(root); const mine = new Set(); const saved = [];
  const stamp = new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-');
  const put = (f, text) => {
    const p = path.join(root, f);
    if (fs.existsSync(p)) {
      const old = fs.readFileSync(p);
      if (old.toString() !== text && sha(old) !== wrote[f]) { const to = path.join(root, '.nibbo/before', stamp, f); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, old); saved.push(f); }
    }
    fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); mine.add(f);
  };
  return { put, saved, stamp, done: () => remember(root, [...mine]) };
}

/** Icons, sounds and textures go where they are used */
export function wire(root, got, picks = []) {
  const p = (f) => path.join(root, f);
  const icons = got.filter((g) => g.kind === 'icon');
  if (icons.length && fs.existsSync(p('src/icons.tsx'))) {
    let x = fs.readFileSync(p('src/icons.tsx'), 'utf8');
    const style = (g) => ({ box: g.set.box, attr: Object.fromEntries([...g.set.attr.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k.replace(/-(\w)/g, (_, c) => c.toUpperCase()), v])) });
    const logo = (g) => /^icon\/brand\/|@brand$/.test(g.id);
    const main = icons.find((g) => !logo(g));
    if (main) x = x.replace(/export const STYLE(: Style)? = .*\n/, (_, y = '') => `export const STYLE${y} = ${s(style(main))};\n`);
    for (const g of icons) if (!x.includes(`  ${s(g.name)}: `)) x = x.replace(/(export const ICONS[^\n]*= \{\n)/, (m) => `${m}  ${s(g.name)}: ${s(logo(g) ? { ...style(g), svg: g.svg } : g.svg)},\n`);
    fs.writeFileSync(p('src/icons.tsx'), x);
  }
  const sounds = got.filter((g) => g.kind === 'sound');
  if (sounds.length && fs.existsSync(p('src/sound.ts'))) {
    let x = fs.readFileSync(p('src/sound.ts'), 'utf8');
    for (const g of sounds) {
      const at = picks.filter((q) => q.id === g.id).map((q) => q.at);
      for (const k of at.length ? at : [g.name]) x = x.replace(new RegExp(`  ${s(k)}: .*\\n`), '').replace(/(export const SOUNDS[^\n]*= \{\n)/, (m) => `${m}  ${s(k)}: './sfx/${g.name}.mp3',\n`);
    }
    fs.writeFileSync(p('src/sound.ts'), x);
  }
  const tex = got.find((g) => g.kind === 'texture');
  if (tex && fs.existsSync(p('.nibbo/look.json'))) { const f = p('.nibbo/look.json'); const l = JSON.parse(fs.readFileSync(f, 'utf8')); l.surface = { name: tex.name, grain: l.surface?.grain || 0.45, file: tex.file }; fs.writeFileSync(f, JSON.stringify(l, null, 2)); }
}

/** Before a review is paid for: is everything written, and is everything that was taken in use? */
export function unfinished(root) {
  const p = (f) => path.join(root, f); const out = [];
  if (!fs.existsSync(p('src'))) return out;
  const all = [];
  (function walk(d) { for (const e of fs.readdirSync(p(d), { withFileTypes: true })) { const f = `${d}/${e.name}`; if (e.isDirectory()) { if (e.name !== 'atoms') walk(f); } else if (/\.(tsx?|css)$/.test(e.name)) all.push([f, fs.readFileSync(p(f), 'utf8')]); } })('src');
  for (const [f, x] of all) {
    if (x.includes(TODO)) out.push(t(`${f} still has a ${TODO} line. What to do is written there; delete the line when it works.`, `${f} 里还有 ${TODO} 那一行。做法写在那里，做好了把这一行删掉。`));
    else if (f === 'src/Act.tsx' && /on(Click|Press)=\{\(\) => \{\}\}/.test(x)) out.push(t('src/Act.tsx has a button that does nothing yet.', 'src/Act.tsx 里还有按了没反应的按钮。'));
  }
  const text = all.map(([, x]) => x).join('\n').replace(/\/\*[^]*?\*\//g, '');
  const atoms = fs.existsSync(p('.nibbo/atoms.json')) ? JSON.parse(fs.readFileSync(p('.nibbo/atoms.json'), 'utf8')) : [];
  for (const a of atoms) { const n = a.file?.startsWith('src/atoms/') && a.file.split('/')[2]; if (n && fs.existsSync(p(a.file)) && !text.includes(`atoms/${n}/`)) out.push(t(`${a.id} was taken but isn’t used. If you don’t need it, delete src/atoms/${n}/.`, `取回来的 ${a.id} 没用上。真用不上就删掉 src/atoms/${n}/。`)); }
  return out;
}

export async function write(root, b) {
  const { put, saved, stamp, done } = writer(root);
  const p = (f) => path.join(root, f);
  const zhPage = /^zh/i.test(b.lang || '');
  const slug = (x) => String(x ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  // 防止模型给了中文色名时全部变成空串或 "-" 互相覆盖成一个色
  const colorMap = new Map(); const taken = new Set();
  const safeColors = {};
  for (const [raw, v] of Object.entries(b.colors || {})) {
    const base = slug(raw) || `color-${taken.size + 1}`;
    let k = base; let i = 2;
    while (taken.has(k)) k = `${base}-${i++}`;
    taken.add(k); colorMap.set(raw, k); safeColors[k] = v;
  }
  const remap = (raw) => colorMap.get(raw) || slug(raw) || '';
  b.colors = safeColors;
  b.accent = remap(b.accent);
  b.photos ||= []; b.picks ||= [];
  // 数字和单位绑在一起，不许拆到两行
  const tie = (v) => (typeof v === 'string' ? v.replace(/(\d) (?=(?:g|kg|ml|cl|mm|cm|km|m|min|h)\b)/g, '$1\u00a0') : Array.isArray(v) ? v.map(tie) : v);
  for (const x of b.page) { x.tone = remap(x.tone); for (const k of ['line', 'say', 'rows', 'items']) if (x[k]) x[k] = tie(x[k]); for (const q of x.shots || []) q.say = tie(q.say); }
  const { display, text } = b.fonts;
  const alt = (f) => (b.alts?.[f] ? b.alts[f] : f === 'hero' ? b.thing : [b.page.flatMap((x) => x.shots || []).find((x) => x.photo === f)?.title, b.thing].filter(Boolean).join(zhPage ? '，' : ', '));
  const shot = (f) => ({ src: `./img/${f}.webp`, alt: alt(f) });
  const ratio = (f) => { const m = b.mine?.find((x) => x.file === f); return m ? (Math.abs(m.ratio - 1.5) < 0.02 ? undefined : m.ratio) : ({ tall: 0.6667, square: 1 })[b.photos.find((x) => x.file === f)?.size]; };
  const room = (x) => { const n = Number(x.room); return n >= 24 && n <= 70 ? n : undefined; };
  const picks = b.picks;
  const pickAt = (at, kind) => picks.find((x) => x.kind === kind && String(x.at) === String(at) && x.id);
  const names = new Set([...Object.keys(b.colors), 'paper', 'ink']);
  const tone = (x) => (names.has(x) ? x : 'paper');

  // `public` is what the owner agreed to show in the design note. Writing the draft again must not lose it
  const was = fs.existsSync(p('.nibbo/look.json')) ? JSON.parse(fs.readFileSync(p('.nibbo/look.json'), 'utf8')) : {};
  put('.nibbo/look.json', JSON.stringify({
    anchor: b.anchor, idea: b.idea, color: b.colors, paper: b.paper, ink: b.ink, ramp: ['paper', 'ink'], accent: names.has(b.accent) ? b.accent : Object.keys(b.colors)[0],
    type: { display: display.family, text: text.family, weight: display.weight, lead: display.lead, track: display.track, loud: LOUD[b.kind] || 1 },
    shape: { px: Number(b.radius) || 0 }, surface: picks.some((x) => x.kind === 'surface' && x.id) ? { grain: Math.min(0.7, Math.max(0.15, Number(b.brand?.grain) || 0.45)) } : undefined, motion: { feel: b.moves, ease: 'cubic-bezier(.2,.75,.25,1)' }, never: b.never, public: was.public,
  }, null, 2));
  const like = (f) => (isZh() ? f.like : f.en || f.like);
  const chose = picks.filter((x) => x.id);
  const label = (x) => (isZh() ? x.zh || x.want : x.want || x.zh);
  put('.nibbo/taste.md', [
    t('# Taste', '# 这个站的样子'), '',
    ...[
      [t('What is in the picture', '图里有什么'), `${b.thing}${isZh() ? '。' : '. '}${Object.entries(b.colors).map(([k, v]) => `${k} ${v}`).join(isZh() ? '，' : ', ')}`],
      [t('What changes from first to last', '从头到尾在变什么'), b.idea], [t('How it moves', '动起来像什么'), b.moves], [t('What it must not look like', '不要像'), (b.never || []).join(isZh() ? '；' : '; ')],
      [t('Headline typeface', '标题字'), `${display.family}${isZh() ? '，' : ', '}${like(display)}`],
      ...(b.brand ? [
        [t('How it talks', '怎么说话'), b.brand.voice], [t('What large areas of colour are made of', '大块颜色是什么做的'), b.brand.surface || t('plain paint', '平涂，没有材质')],
        [t('What pressing feels like', '按下去像什么'), b.brand.touch || t('quiet, no sound', '安静，不出声')], [t('Icons', '图标'), t(`${b.brand.icons}, the only set on this site`, `${b.brand.icons}，全站只用这一套`)]] : []),
    ].map(([k, v]) => `- **${k}**${isZh() ? '：' : ': '}${v}`),
    ...(chose.length ? ['', t('## Chosen from the library', '## 从素材库挑的'), '', ...chose.map((x) => `- ${x.id} (${label(x)})${isZh() ? '：' : ': '}${x.why}`)] : []), '',
  ].join('\n'));

  // Everything chosen is taken now and repainted in this brand before it goes on the page
  const { got, left } = chose.length ? await take(root, chose.map((x) => x.id)) : { got: [] };
  wire(root, got, picks);
  const story = fs.existsSync(p('.nibbo/story.md')) ? fs.readFileSync(p('.nibbo/story.md'), 'utf8') : '';
  if (!/^## (The direction they chose|选中的方向)/m.test(story)) fs.writeFileSync(p('.nibbo/story.md'), `${story.trimEnd()}\n\n${t('## The direction they chose', '## 选中的方向')}\n\n${b.thing} (.nibbo/${b.anchor})\n${flat(b.page[0]?.line)}\n`);
  put('src/fonts.css', `${[...new Set([display, text].flatMap((f) => f.css.map((c) => `@import "${f.npm}${c === 'index' ? '' : `/${c}.css`}";`)))].join('\n')}\n`);
  if (!fs.existsSync(p('package.json'))) fs.cpSync(new URL('../start/package.json', import.meta.url), p('package.json'));
  const pj = JSON.parse(fs.readFileSync(p('package.json'), 'utf8')); pj.dependencies ||= {};
  for (const f of [display, text]) pj.dependencies[f.npm] ||= f.v || '^5';
  fs.writeFileSync(p('package.json'), `${JSON.stringify(pj, null, 2)}\n`);
  // npm fills in the versions of what the parts need. A fixed "latest" would break one day for no visible reason
  const more = [...new Set(got.flatMap((g) => g.npm || []))].filter((n) => !pj.dependencies[n] && !pj.devDependencies?.[n]);
  const html = (x) => String(x ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  if (fs.existsSync(p('index.html'))) put('index.html', fs.readFileSync(p('index.html'), 'utf8').replace(/<html lang="[^"]*"/, () => `<html lang="${html(b.lang)}"`).replace(/<title>[^<]*/, () => `<title>${html(b.title)}`).replace(/(name="description" content=")[^"]*/, (_, a) => a + html(b.description)));
  const words = { on: b.ui?.on || (zhPage ? '声音 开' : 'Sound on'), off: b.ui?.off || (zhPage ? '声音 关' : 'Sound off') };
  if (fs.existsSync(p('src/sound.ts'))) fs.writeFileSync(p('src/sound.ts'), fs.readFileSync(p('src/sound.ts'), 'utf8').replace(/export const WORDS = .*\n/, () => `export const WORDS = ${s(words)};\n`));

  const act = b.page.find((x) => x.scene === 'Act');
  const parts = picks.filter((x) => x.kind === 'part').map((x) => { const no = parseInt(x.at, 10) || 0; const g = got.find((q) => q.id === x.id); return { ...x, no, scene: b.page[no - 1], name: `Piece${no || ''}${x.id ? camel(last(x.id)) : ''}`, got: g, dir: g?.slug || last(x.id || '') }; });
  const guide = (x) => [
    x.id ? t(`Use ${x.id}. It is in src/atoms/${x.dir}/, with its colours, corners and outside pictures already changed.\nWhy this one: ${x.why}`, `用 ${x.id}，已经取到 src/atoms/${x.dir}/，颜色、圆角、外链图片都改好了。\n为什么是它：${x.why}`) : t('Nothing in the library fits well, so write it yourself.', '素材库里没有合适的，自己写。'),
    x.scene?.scene !== 'Act' && x.scene?.does && t(`What it does on the page: ${x.scene.does}`, `它在页面上要做的事：${x.scene.does}`),
    x.must && t(`Useless without: ${x.must}`, `少了这个就没用：${x.must}`),
    x.change && t(`What to change: ${x.change}`, `怎么改：${x.change}`),
    x.got?.exp?.length && `export: ${x.got.def ? 'default ' : ''}${x.got.exp.join(', ')}`,
    x.got?.props && t(`Props:\n${x.got.props}`, `参数：\n${x.got.props}`),
    x.got?.warn?.length && t(`Watch out: ${x.got.warn.join('; ')}`, `注意：${x.got.warn.join('；')}`),
    x.spare?.length && t(`If it doesn’t work out: ${x.spare.join(', ')} (nib take <id>)`, `不合适可以换：${x.spare.join('、')}（nib take 取）`),
  ].filter(Boolean).join('\n').replace(/\*\//g, '* /');
  const bring = (x) => (x.id ? `import ${x.got?.def || !x.got?.exp?.length ? 'Atom' : `{ ${x.got.exp[0]} }`} from '${x.scene?.scene === 'Act' ? '.' : '..'}/atoms/${x.dir}/${x.dir}';\n` : '');
  for (const x of parts) {
    if (x.scene?.scene === 'Act') continue;
    put(`src/pieces/${x.name}.tsx`, `${bring(x)}import { play } from '../sound';

/* ${TODO} ${t('Delete this line when it works.', '做好了把这一行删掉。')}

${guide(x)}

${t(`Change its size and arrangement with Tailwind classes in its className, such as className="w-full grid grid-cols-3". Rules in site.css can’t override the styles it brings.
No text under 18 pixels. Replace every sample word and number from its author with something from story.md.
Halfway done and done must both be visible. When it is done you can call play('done').`, `要改它的大小和排列，用 Tailwind 类写在它的 className 里（比如 className="w-full grid grid-cols-3"），写在 site.css 里盖不过它自带的样式。
字不要小于 18 像素。作者示例里的字和假数据全部换成 story.md 里有的。
做到一半和做完了都要看得出来，做完可以 play('done')。`)} */
export function ${x.name}() {
  return null;
}
`);
  }
  const mounted = new Set();
  const place = (no) => parts.filter((x) => x.no === no && x.scene?.scene !== 'Act').map((x) => { mounted.add(x.name); return `<${x.name} />`; }).join('');
  // Where the same photograph is cropped narrow elsewhere, its subject stays in too
  const aim = Object.fromEntries(b.page.flatMap((x) => (x.focus ? (x.frames || [x.photo]).map((f) => [f, x.focus]) : [])).reverse());
  const cut = (f) => ({ ...shot(f), ...(aim[f] ? { focus: aim[f] } : {}) });
  const bare = (x) => String(x).replace(/[\s，。、！？,.!?]/g, '');
  const used = new Set(['Top', 'Foot']);
  // 按钮要去的地方。页内链接只认页面上真有的那几块，分镜里写的 #piece 指第一件能用的东西
  const spotsOnPage = b.page.map((x, i) => (x.scene === 'Act' ? '#act' : x.scene === 'Piece' ? `#piece-${i + 1}` : '')).filter(Boolean);
  const goes = (x) => (/^(https?:|mailto:|tel:)/.test(x || '') ? x : !/^#/.test(x || '') ? '' : ['#top', ...spotsOnPage].includes(x) ? x : (/^#piece/.test(x) && spotsOnPage.find((k) => k !== '#act')) || (act ? '#act' : ''));
  const body = b.page.map((x, i) => {
    if (x.scene === 'Act') return '        <Act />';
    used.add(x.scene);
    const c = prop('tone', tone(x.tone));
    const no = i + 1; const kid = place(no);
    // 一组里要么个个有图标，要么都没有
    const drawn = (x.rows || x.shots || []).map((_, k) => pickAt(`${no}.${k + 1}`, 'icon')); const icon = (k) => (drawn.every(Boolean) ? last(drawn[k].id) : '');
    const line = `\n          line={${s(x.line)}}`; const say = `\n          say={${s(x.say)}}`;
    if (x.scene === 'Piece') return `        <Piece${c}${prop('side', x.side)}${prop('id', `piece-${no}`)}${line}${say}>\n          ${kid || `{/* ${TODO} ${t('Something that works goes here', '这里要一件能用的东西')}${x.does ? `: ${String(x.does).replace(/\*\//g, '* /')}` : ''} */}`}\n        </Piece>`;
    if (x.scene === 'Full') { if (x.button) used.add('Btn'); return `        <Full${i ? '' : ' id="top" hero'} frames={[${s(shot(x.photo))}]}${prop('ratio', ratio(x.photo))}${prop('at', x.at)}${prop('room', room(x))}${prop('split', x.split)}${c}${prop('veil', x.veil)}${prop('focus', x.focus)}${line}${say}>\n${x.button ? `          <Btn${goes(x.to) ? prop('href', goes(x.to)) : i ? ' disabled' : ' href="#act"'}>{${s(x.button)}}</Btn>\n` : ''}${kid ? `          ${kid}\n` : ''}        </Full>`; }
    if (x.scene === 'Strip') return `        <Strip${c}${prop('line', x.line)} shots={[\n${(x.shots || []).map((q, k) => `          ${s({ ...cut(q.photo), title: q.title, say: q.say, ...(icon(k) ? { icon: icon(k) } : {}) })},`).join('\n')}\n        ]} />`;
    if (x.scene === 'Beside') return `        <Beside photo={${s(cut(x.photo))}}${prop('side', x.side)}${c}${prop('quote', zhPage && x.quote)}${line}${say}${kid ? `>${kid}</Beside>` : ' />'}`;
    if (x.scene === 'Struck') return `        <Struck${c} words={${s((x.words || []).filter((w) => bare(w) !== bare(x.keep)))}} keep={${s(x.keep)}}${line}${say} />`;
    if (x.scene === 'Saying') return `        <Saying${c}${line}${say}${x.cut ? ` cut={${s(cut(x.cut))}}` : ''} />`;
    if (x.scene === 'Rows') return `        <Rows${c}${prop('line', flat(x.line))} rows={[\n${(x.rows || []).map((r, k) => `          ${s(icon(k) ? [r[0], r[1], icon(k)] : r.slice(0, 2))},`).join('\n')}\n        ]} />`;
    if (x.scene === 'Asked') return `        <Asked${c}${prop('line', flat(x.line))} items={[\n${(x.items || []).map((r) => `          ${s(r)},`).join('\n')}\n        ]} />`;
    used.delete(x.scene);
    return `        {/* ${TODO} ${t(`There is no scene called “${x.scene}”. Write it yourself`, `没有「${x.scene}」这种场面，自己写`)}: ${s(x).slice(0, 400).replace(/\*\//g, '* /')} */}`;
  }).join('\n\n');
  const rest = parts.filter((x) => x.scene?.scene !== 'Act' && !mounted.has(x.name)); rest.forEach((x) => mounted.add(x.name));
  const first = b.page[0] || {};
  put('src/App.tsx', `import { ${[...used].sort().join(', ')} } from './scenes';
${act ? "import { Act } from './Act';\n" : ''}${[...mounted].map((n) => `import { ${n} } from './pieces/${n}';\n`).join('')}
export function App() {
  return (
    <>
      <div${prop('data-tone', tone(first.tone))} style={{ background: 'none' }}><Top${prop('name', b.name)}>${act ? `<a href="#act">{${s(b.ui?.try || (zhPage ? '试一下' : 'Try it'))}}</a>` : ''}</Top></div>
      <main>
${body}
${rest.map((x) => `        <${x.name} />\n`).join('')}      </main>
      <Foot><p>{${s(b.foot)}}</p></Foot>
    </>
  );
}
`);
  if (act) {
    const by = parts.filter((x) => x.scene?.scene === 'Act');
    const spots = act.spots || []; const choices = act.choices || []; const stops = choices.length ? [] : act.stops || []; const frames = act.frames?.length ? act.frames : ['hero'];
    const spot = (q, on) => `<Spot x={${Number(q.x) || 50}} y={${Number(q.y) || 50}} w={${Number(q.w) || 10}} h={${Number(q.h) || 10}}${prop('label', q.what)} onPress={() => {}}${on ? ' hint' : ''} />`;
    const uses = ['Full', ...(act.press ? ['Btn'] : []), ...(choices.length ? ['Choices'] : []), ...(stops.length ? ['Ruler'] : []), ...(spots.length ? ['Spot'] : [])].sort();
    put('src/Act.tsx', `import { useState } from 'react';
${by.map(bring).join('')}import { ${uses.join(', ')} } from './scenes';

/* ${TODO} ${t('Delete this line when it works.', '做好了把这一行删掉。')}

${t('This is the one thing people will remember about the site. The pictures and controls are in place and sized; what they do is yours to write:', '全站记得住的就是这一下。画面和按钮已经摆好，大小和位置都调过，动作要你写。按这段来：')}

${String(act.does ?? '').replace(/\*\//g, '* /')}
${by.length ? `\n${by.map((x) => `${t('One thing from the library does this:', '这个动作用素材库里的一件来做：')}\n${guide(x)}`).join('\n\n')}\n` : ''}
${t('show goes from 0 to FRAMES.length - 1; a fraction rests between two photographs. fade is in milliseconds.\nWhen the state changes, line and say change with it. The change happens in the photograph: don’t draw another interface over it.', 'show 是 0 到 FRAMES.length - 1，给小数就停在两张之间；fade 是淡入毫秒数。\n状态换了，line 和 say 也跟着换。变化发生在照片上，不要另画一个界面盖上去。')} */
const FRAMES = [
${frames.map((f) => `  ${s(shot(f))},`).join('\n')}
];
${stops.length ? `const STOPS = ${s(stops)};\n` : ''}${choices.length ? `const CHOICES = ${s(choices)};\n` : ''}
export function Act() {
${stops.length ? `  const [stop, setStop] = useState(${stops.length === frames.length ? Math.max(0, frames.indexOf(act.start || 'hero')) : Math.floor((stops.length - 1) / 2)});\n` : ''}${choices.length ? `  const [choice, setChoice] = useState(${choices.length === frames.length ? Math.max(0, frames.indexOf(act.start || 'hero')) : 0});\n` : ''}  const [show, setShow] = useState(${Math.max(0, frames.indexOf(act.start || 'hero'))});
  return (
    <Full id="act" frames={FRAMES}${choices.length && choices.length === frames.length ? ' only' : ''} show={show}${prop('ratio', ratio(frames[0]))}${prop('at', act.at)}${prop('room', room(act))}${prop('split', act.split)}${prop('tone', tone(act.tone))}${prop('veil', act.veil)}${prop('focus', act.focus)}
      line={${s(act.line)}}
      say={${s(act.say)}}${spots.length ? `
      on={<>
${spots.map((q, i) => `        ${spot(q, !i)}`).join('\n')}
      </>}` : ''}>
${stops.length ? `      <Ruler min={0} max={STOPS.length - 1} value={stop} onChange={setStop}${prop('label', flat(act.line))} say={STOPS[stop]} marks={STOPS.map((text, at) => ({ at, text }))} />\n` : ''}${choices.length ? `      <Choices${prop('label', flat(act.line))} options={CHOICES} value={choice} onChange={${choices.length === frames.length ? '(n) => { setChoice(n); setShow(n); }' : 'setChoice'}} />\n` : ''}${act.press ? `      <Btn onClick={() => {}}>{${s(act.press)}}</Btn>\n` : ''}    </Full>
  );
}
`);
  }
  const looked = writeLook(root);
  done();
  const todo = parts.filter((x) => x.scene?.scene !== 'Act');
  const draw = b.photos.filter((x) => !fs.existsSync(p(`public/img/${x.file}.webp`)));
  return {
    left,
    say: [
      looked,
      t(`Compared ${many(b.seen || 0, 'thing')} in the library and took ${chose.length}, all repainted in this brand${chose.length ? ':' : '.'}`, `从素材库里比了 ${b.seen || 0} 件，挑了 ${chose.length} 件，都改成了这个品牌${chose.length ? '：' : '。'}`),
      ...chose.map((x) => `  ${x.id}  ${x.why}`), '',
      t('The first draft is written:', '首页初稿写好了：'),
      `  src/App.tsx   ${b.page.map((x) => x.scene).join(' → ')}`,
      act && t('  src/Act.tsx   the one interaction, yours to write; instructions at the top', '  src/Act.tsx   那个互动，要你写，做法写在文件开头'),
      ...todo.map((x) => t(`  src/pieces/${x.name}.tsx   ${label(x)}: connect it; instructions at the top`, `  src/pieces/${x.name}.tsx   ${label(x)}，要你接上，做法写在文件开头`)),
      t('  src/scenes.tsx, scenes.css   the code for these screens, change what you like', '  src/scenes.tsx、scenes.css   这些整屏的代码，随便改'),
      t('  .nibbo/board.json   the whole plan with its words', '  .nibbo/board.json   完整分镜和文案'), '',
      saved.length && t(`These files had been changed since, so the earlier versions are in .nibbo/before/${stamp}/: ${saved.join(', ')}\n`, `这几个文件之前改过，旧的存在 .nibbo/before/${stamp}/：${saved.join('、')}\n`),
      draw.length ? t(`${many(draw.length, 'picture')} still to draw, ${draw.length * 10} credits: ${draw.map((x) => x.file).join(comma())}\nNext: nib draw (a few minutes)`, `还差 ${draw.length} 张图，${draw.length * 10} 点：${draw.map((x) => x.file).join(comma())}\n接着跑：nib draw（要几分钟）`) : t('All the photographs are here, nothing to draw.', '照片都是现成的，不用画图。'),
      t(`Then: npm install ${more.join(' ')}`, `然后：npm install ${more.join(' ')}`).trimEnd(),
    ].filter((x) => x !== undefined && x !== false && x !== 0).join('\n'),
  };
}
