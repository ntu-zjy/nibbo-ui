// The commands. Source code goes into the project folder, never into the chat:
// the chat only sees search results, props and what to do next.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { VERSION, call, config, inProject, login, logout, specs } from './api.mjs';
import { Oops, isZh, many, setLang, t } from './say.mjs';

const FLAGS = ['force', 'quiet', 'help', 'version'];
export function parse(argv) {
  const opt = {}; const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { pos.push(a); continue; }
    const [, k, v] = a.match(/^--([^=]+)(?:=([^]*))?$/) || [, a.slice(2)];
    // --again alone means everything; --again=sofa,door names some
    if (v !== undefined) opt[k] = v;
    else if (k === 'again' || FLAGS.includes(k) || argv[i + 1] === undefined || argv[i + 1].startsWith('--')) opt[k] = true;
    else opt[k] = argv[++i];
  }
  return { cmd: pos.shift() || '', pos, opt };
}

const sha = (x) => createHash('sha1').update(x).digest('hex').slice(0, 16);
const PIC = /\.(png|jpe?g|webp)$/i;
const SIZE = { wide: '1536x1024', tall: '1024x1536', square: '1024x1024' };
const credits = (left) => (left === undefined ? '' : t(`\n\n${left} credits left.`, `\n\n还剩 ${left} 点。`));

export async function run({ cmd, pos, opt }, print = console.log) {
  const root = path.resolve(opt.dir || '.');
  const nib = (...f) => path.join(root, '.nibbo', ...f);
  const show = (f) => path.relative(root, f).split(path.sep).join('/');
  const text = (f, how) => { if (!fs.existsSync(f)) throw new Oops(t(`There is no ${show(f)}. ${how}`, `没有 ${show(f)}。${how}`)); return fs.readFileSync(f, 'utf8'); };
  const data = (f, how) => { const x = text(f, how); try { return JSON.parse(x); } catch { throw new Oops(t(`${show(f)} isn’t valid JSON any more. Fix it and try again.`, `${show(f)} 的 JSON 写坏了，改好再跑。`)); } };
  const save = (f, x) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof x === 'string' || Buffer.isBuffer(x) ? x : `${JSON.stringify(x, null, 2)}\n`); };
  // A rerun after a dropped connection is the same job, a rerun with --again is a new one.
  // It is named after what it replaces, so even that one can be picked up again
  const again = (f) => (opt.again && fs.existsSync(f) ? { again: sha(fs.readFileSync(f)) } : {});
  const story = () => { const x = text(nib('story.md'), t('Write the interview into it first.', '先把采访写进去。')); if (!x.trim()) throw new Oops(t('.nibbo/story.md is empty. Write the interview into it first.', '.nibbo/story.md 是空的，先把采访写进去。')); return x; };
  const brief = () => { const b = data(nib('brief.json'), t('Run nib ask first.', '先跑 nib ask。')); if (b.open) throw new Oops(t(`${many(b.open, 'question')} still to put to the owner. Add the answers to .nibbo/story.md and run nib ask again.`, `还有 ${b.open} 个问题没问用户。把回答补进 .nibbo/story.md，再跑一次 nib ask。`)); const { open, round, of, ...rest } = b; return rest; };
  const boardFile = nib('board.json'); const ideasFile = nib('ideas.json');
  const pickFirst = () => t('Run nib pick first.', '先跑 nib pick。');

  // The owner's own photographs, in .nibbo/mine/. The file name says what is in it
  const album = () => {
    if (!fs.existsSync(nib('mine'))) return [];
    const taken = new Set(['hero']);
    return fs.readdirSync(nib('mine')).filter((f) => PIC.test(f)).sort().slice(0, 12).map((f) => {
      const base = f.replace(PIC, '').trim().replace(/[\s"'<>#?%&\\]+/g, '-'); let name = base;
      for (let i = 2; taken.has(name); i++) name = `${base}-${i}`;
      taken.add(name); return { file: nib('mine', f), name };
    });
  };
  const paint = async (prompt, out, size, refs = []) => {
    const { packed } = await import('./image.mjs');
    const r = await call('draw', { prompt, size: SIZE[size] || size || SIZE.wide, refs: refs.length ? await packed(root, refs, 1536) : [], ...again(out) });
    save(out, Buffer.from(r.image, 'base64'));
    return r.left;
  };
  // Several pictures at once. What worked is kept; running it again only draws the rest
  const settle = async (jobs) => { const r = await Promise.allSettled(jobs); return { left: Math.min(...r.filter((x) => x.value !== undefined).map((x) => x.value)), failed: r.filter((x) => x.status === 'rejected').map((x) => x.reason) }; };
  const some = (n, failed, rerun) => { const e = failed[0]; if (!(e instanceof Oops)) throw e; return new Oops(e.retryable === false ? t(`Still missing: ${many(n, 'picture')}. ${e.message}`, `还差 ${n} 张图。${e.message}`) : t(`Still missing: ${many(n, 'picture')}. ${e.message}\nThen run ${rerun} again. It only draws what is missing.`, `还差 ${n} 张图。${e.message}\n然后再跑一次 ${rerun}，只会画缺的。`), e); };

  const DO = {
    async login() { print(await login({ paste: pos[0] })); },
    async logout() { print(logout()); },
    async balance() {
      const b = await call('balance'); const p = b.price;
      const day = (d) => new Date(d).toLocaleDateString(isZh() ? 'zh-CN' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' });
      print([
        t(`${b.left} credits left.`, `还剩 ${b.left} 点。`),
        b.next && t(`${b.next.n} of them are valid until ${day(b.next.until)}.`, `其中 ${b.next.n} 点到 ${day(b.next.until)} 过期。`),
        t(`Questions and searching are free. One library item ${p.take}, one picture ${p.draw}, three directions ${p.ideas}, brand, layout and matching ${p.board}, a review of the screenshots ${p.review}, a look at one picture ${p.see}.`, `问需求和搜索不收点。取一件素材 ${p.take}，画一张图 ${p.draw}，出三个方向 ${p.ideas}，定品牌、分镜和素材 ${p.board}，看截图提意见 ${p.review}，看一张图 ${p.see}。`),
      ].filter(Boolean).join('\n'));
    },
    async specs() { print(await specs(root, pos[0])); },

    async start() {
      const busy = ['package.json', 'index.html', 'src'].filter((f) => fs.existsSync(path.join(root, f)));
      if (busy.length) throw new Oops(t(`There is already a project here (${busy.join(', ')}). Nothing was changed. Use an empty folder.`, `这里已经有项目了（${busy.join('、')}），没有动。换一个空文件夹。`));
      const from = path.join(path.dirname(fileURLToPath(import.meta.url)), '../start');
      fs.cpSync(from, root, { recursive: true, filter: (f) => path.basename(f) !== 'gitignore' });
      if (!fs.existsSync(path.join(root, '.gitignore'))) fs.copyFileSync(path.join(from, 'gitignore'), path.join(root, '.gitignore'));
      fs.mkdirSync(nib('mine'), { recursive: true });
      const { remember } = await import('./write.mjs');
      remember(root, ['index.html', '.nibbo/look.json', ...fs.readdirSync(path.join(from, 'src')).map((f) => `src/${f}`)]);
      print(t(`ok ${root}\nWrite the interview into .nibbo/story.md, put the owner’s photographs in .nibbo/mine/, then run nib ask.`, `ok ${root}\n采访写进 .nibbo/story.md，用户自己的照片放进 .nibbo/mine/，然后跑 nib ask。`));
    },

    // Going on before the need is clear means everything after it is a guess
    async ask() {
      const s = story(); const f = nib('brief.json');
      const was = fs.existsSync(f) ? data(f, '') : {};
      const round = (was.round || 0) + (was.of === sha(s) ? 0 : 1);
      const r = await call('ask', { story: s, round: Math.max(1, round) });
      save(f, { round, of: sha(s), open: r.ask.length, ...r.brief });
      if (r.ask.length) {
        print(`${t(`Still unclear: ${many(r.ask.length, 'thing')}. Ask the owner, add the answers to .nibbo/story.md and run nib ask again:`, `还差 ${r.ask.length} 句。问用户，把回答补进 .nibbo/story.md，再跑一次 nib ask：`)}\n\n${r.ask.map((q, i) => [`${i + 1}. ${q.q}`, q.why && t(`   Why: ${q.why}`, `   为什么问：${q.why}`), q.pick?.length && t(`   Answers to offer: ${q.pick.join(' / ')}`, `   可以直接选：${q.pick.join(' / ')}`)].filter(Boolean).join('\n')).join('\n\n')}`);
        return;
      }
      const b = r.brief; const list = (l) => [].concat(l || []).filter(Boolean).join(t('; ', '；'));
      const rows = [[t('What it is', '做的是'), b.what], [t('Who comes', '谁会来'), b.who], [t('What they come for', '来找什么'), b.comes_for], [t('Why pick you', '为什么选你'), b.only_here], [t('The first feeling', '第一眼的感觉'), b.feel], [t('Must not look like', '不能像'), list(b.never)],
        [t('The last thing they do', '最后做的事'), `${b.goal?.do || ''}${b.goal?.to ? t(` (the button goes to ${b.goal.to})`, `（按钮去：${b.goal.to}）`) : t(' (the button has nowhere to go yet)', '（按钮还没有地方去）')}`],
        [t('Done right on the page', '在页面上就能办的'), list((b.jobs || []).map((j) => j.do))], [t('Not known, so left out', '没有、所以不写'), list(b.blank)]].filter(([, v]) => v);
      print(`${t('That’s clear. Read this brief to the owner and go on when they agree (edit .nibbo/brief.json to change it):', '问清楚了。这张需求单念给用户听，他点头再往下走（要改就改 .nibbo/brief.json）：')}\n\n${rows.map(([k, v]) => `${k}${t(': ', '：')}${v}`).join('\n')}`);
    },

    async ideas() {
      const s = story(); const b = brief();
      const r = await call('ideas', { story: s, brief: b, ...again(ideasFile) });
      const pic = (i) => nib('anchors', `${i + 1}.png`);
      const same = fs.existsSync(ideasFile) && JSON.stringify(data(ideasFile, '')) === JSON.stringify(r.directions);
      if (!same) { r.directions.forEach((_, i) => fs.rmSync(pic(i), { force: true })); save(ideasFile, r.directions); }
      const missing = r.directions.map((_, i) => i).filter((i) => !fs.existsSync(pic(i)));
      const { left, failed } = await settle(missing.map((i) => paint(`${r.directions[i].photo}\n\nReal photograph. No text, no letters, no logo.`, pic(i), SIZE.wide)));
      print(r.directions.map((d, i) => `${i + 1}. ${d.thing}  ${fs.existsSync(pic(i)) ? show(pic(i)) : t('(no picture yet)', '（图还没有）')}\n   ${String(d.line || '').replace(/\n/g, ' ')}\n${t(`   Why this: ${d.same}\n   What visitors do: ${d.act}`, `   为什么是它：${d.same}\n   来的人做什么：${d.act}`)}`).join('\n\n'));
      if (failed.length) throw some(failed.length, failed, 'nib ideas');
      print(t('\nShow the owner all three pictures and texts and let them choose, then run nib pick <number>.', '\n三张图和三段话都给用户看，让他选。选好后跑 nib pick <号码>。') + credits(missing.length ? left : r.left));
    },

    async pick() {
      const arg = pos[0] || ''; const n = /^\d+$/.test(arg) ? Number(arg) : 0;
      let own = '';
      if (arg && !n) {
        own = [path.resolve(root, arg), path.resolve(arg)].find((f) => fs.existsSync(f)) || '';
        if (/\.hei[cf]$/i.test(arg)) throw new Oops(t('Browsers can’t show HEIC photographs. Save it as JPEG first; on a Mac: sips -s format jpeg photo.heic --out photo.jpg', '网页放不了 HEIC 照片，先存成 JPEG。在 Mac 上：sips -s format jpeg photo.heic --out photo.jpg'));
        if (own && !PIC.test(own)) throw new Oops(t('The picture must be PNG, JPEG or WebP.', '图要是 PNG、JPEG 或 WebP。'));
        // A photograph from elsewhere is copied in, so the project stays whole when it moves
        if (own && path.relative(root, own).startsWith('..')) { const to = nib('mine', path.basename(own)); fs.mkdirSync(nib('mine'), { recursive: true }); if (!fs.existsSync(to)) fs.copyFileSync(own, to); own = to; }
      }
      const idea = n ? data(ideasFile, t('Run nib ideas first.', '先跑 nib ideas。'))[n - 1] : null;
      if (!own && !idea) throw new Oops(t('Give the number of a direction, or the path of the owner’s own main photograph, such as: nib pick .nibbo/mine/shop.jpg', '要给方向的号码，或者用户自己那张主图的路径，比如 nib pick .nibbo/mine/shop.jpg'));
      const anchor = own || nib('anchors', `${n}.png`);
      if (!fs.existsSync(anchor)) throw new Oops(t(`Direction ${n} has no picture yet. Run nib ideas again: it only draws what is missing.`, `第 ${n} 个方向的图还没画出来。再跑一次 nib ideas，只会画缺的。`));
      const s = story(); const b = brief();
      const { packed, sample, sheets, measure, shrink } = await import('./image.mjs');
      const others = album().filter((f) => f.file !== anchor);
      await shrink(root, [[anchor, path.join(root, 'public/img/hero.webp'), 1920], ...others.map((f) => [f.file, path.join(root, `public/img/${f.name}.webp`), 1920])]);
      const ratios = (await measure(root, [anchor, ...others.map((f) => f.file)])).map(([w, h]) => +(w / h).toFixed(2));
      const mine = others.map((f, i) => ({ file: f.name, ratio: ratios[i + 1] }));
      const { left, status, ...board } = await call('board', { story: s, brief: b, idea, mine, album: others.length ? (await sheets(root, [[others, Math.min(4, others.length), 380]], 2e6))[0] : '', image: (await packed(root, [anchor], 1200))[0], ...again(boardFile) });
      board.colors = await sample(root, anchor, board.colors);
      board.anchor = path.relative(nib(), anchor).split(path.sep).join('/');
      board.thing = idea?.thing || board.thing || b.what;
      board.mine = [{ file: 'hero', ratio: ratios[0] }, ...mine];
      if (fs.existsSync(boardFile)) save(nib('before/board.json'), fs.readFileSync(boardFile));
      save(boardFile, board);
      const { write } = await import('./write.mjs');
      const w = await write(root, board);
      print(w.say + credits(w.left ?? left));
    },
    // board.json was edited by hand: write the draft again. Nothing is charged for what was already taken
    async write() { const { write } = await import('./write.mjs'); const w = await write(root, data(boardFile, pickFirst())); print(w.say); },

    async draw() {
      const { shrink } = await import('./image.mjs');
      if (pos.length) {
        if (typeof opt.out !== 'string') throw new Oops(t('Say where to put it: --out public/img/name.webp', '要写存到哪：--out public/img/name.webp'));
        const out = path.resolve(root, opt.out); const file = path.resolve(root, pos[0]);
        if (!PIC.test(out) || path.relative(root, out).startsWith('..')) throw new Oops(t('--out must be a .png, .jpg or .webp inside the project.', '--out 要是项目里的 .png、.jpg 或 .webp。'));
        const refs = typeof opt.ref === 'string' ? opt.ref.split(',').map((f) => path.resolve(root, f.trim())) : [];
        for (const f of refs) if (!fs.existsSync(f) || path.relative(root, f).startsWith('..')) throw new Oops(t(`The reference picture ${show(f)} isn’t in this project.`, `参考图 ${show(f)} 不在这个项目里。`));
        const prompt = pos.length === 1 && fs.existsSync(file) && fs.statSync(file).isFile() ? fs.readFileSync(file, 'utf8') : pos.join(' ');
        const raw = /\.png$/i.test(out) ? out : nib('originals', path.basename(out).replace(PIC, '.png'));
        const left = await paint(prompt, raw, opt.size, refs);
        if (raw !== out) await shrink(root, [[raw, out, 1920]]);
        print(`ok ${show(out)}${credits(left)}`);
        return;
      }
      // Every picture in the plan: first those made from the hero, then those made from another picture
      const board = data(boardFile, pickFirst());
      const mine = album();
      const at = (f) => (f === 'hero' ? nib(board.anchor) : mine.find((m) => m.name === f)?.file || nib('originals', `${f}.png`));
      const named = typeof opt.again === 'string' ? opt.again.split(',') : null;
      const redo = (p) => opt.again && (!named || named.includes(p.file));
      if (named) for (const f of named) if (!board.photos.some((p) => p.file === f)) throw new Oops(t(`There is no picture called ${f}. They are: ${board.photos.map((p) => p.file).join(', ')}`, `没有叫 ${f} 的图。有这些：${board.photos.map((p) => p.file).join('、')}`));
      let todo = board.photos.filter((p) => !fs.existsSync(at(p.file)) || redo(p));
      const total = todo.length; let left; let failed = [];
      while (todo.length && !failed.length) {
        const ready = todo.filter((p) => !todo.some((q) => q !== p && q.file === p.from)); const now = ready.length ? ready : todo;
        const r = await settle(now.map(async (p) => {
          const from = fs.existsSync(at(p.from || 'hero')) ? at(p.from || 'hero') : at('hero');
          const n = await paint(`${p.prompt}\n\nReal photograph, same light and colours as the reference. No text, no letters, no logo.`, at(p.file), p.size, [from]);
          print(`ok ${show(at(p.file))}`); return n;
        }));
        if (Number.isFinite(r.left)) left = r.left;
        failed = r.failed; todo = todo.filter((p) => !now.includes(p));
      }
      const have = board.photos.filter((p) => fs.existsSync(at(p.file)));
      if (have.length) await shrink(root, have.map((p) => [at(p.file), path.join(root, `public/img/${p.file}.webp`), 1920]));
      if (failed.length) throw some(board.photos.length - have.length, failed, 'nib draw');
      print((board.photos.length ? t(`${total ? 'Made small and put' : 'Nothing new to draw. All pictures are'} in public/img/.`, total ? '都压好放进 public/img/ 了。' : '没有要画的，图都在 public/img/ 里。') : t('The plan needs no pictures drawn.', '分镜里没有要画的图。')) + credits(left));
    },

    async take() {
      if (!pos.length) throw new Oops(t('Say what to take, by id: nib take <id> …', '要写取哪几件：nib take <编号> …'));
      const { take, tell } = await import('./take.mjs');
      const { got, add, left } = await take(root, pos, { force: !!opt.force });
      if (got.some((g) => ['icon', 'sound', 'texture'].includes(g.kind))) { const { wire } = await import('./write.mjs'); wire(root, got); if (got.some((g) => g.kind === 'texture') && fs.existsSync(nib('look.json'))) { const { writeLook } = await import('./look.mjs'); print(writeLook(root)); } }
      print(got.map(tell).join('\n\n') + (add.length ? `\n\n${t('Also run', '还要装')}: npm install ${add.join(' ')}` : '') + credits(left));
    },
    async find() {
      if (!pos.length) throw new Oops(t('Say what it should do: nib find "hold a button to confirm"', '写清楚要它做什么：nib find "按住才算确认"'));
      const r = await call('find', { q: pos.join(' '), kind: opt.kind, set: opt.set, use: opt.use, mat: opt.mat, feel: opt.feel, does: opt.does, max: Number(opt.max) || 6 });
      print(r.text || t('Nothing close. Describe it another way: what it is, and what it does when touched.', '没有接近的。换个说法：它是什么，碰一下会怎样。'));
    },
    async look() { const { writeLook } = await import('./look.mjs'); text(nib('look.json'), pickFirst()); print(writeLook(root)); },

    async see() {
      const f = pos[0] ? path.resolve(root, pos[0]) : '';
      if (!f || !fs.existsSync(f) || path.relative(root, f).startsWith('..')) throw new Oops(t('Give a picture inside the project: nib see <picture> "<question>"', '要给项目里的一张图：nib see <图> "<问题>"'));
      const { packed } = await import('./image.mjs');
      const r = await call('see', { ask: pos.slice(1).join(' ') || t('What is in this picture, where is each thing, and which side is empty?', '这张图里有什么，各在什么位置，哪边是空的？'), images: await packed(root, [f], 1200) });
      print(r.say + credits(r.left));
    },

    async shot() {
      process.env.NIBBO_GPU ??= '1';
      const { shot } = await import('./shot.mjs'); const { unfinished } = await import('./write.mjs');
      const held = nib('review.json');
      // A review that was paid for but never arrived: fetch it first, as long as the code is still the same
      const newest = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).reduce((m, e) => Math.max(m, e.isDirectory() ? newest(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).mtimeMs), 0) : 0);
      const review = async (body) => { save(held, body); try { const r = await call('review', body); fs.rmSync(held, { force: true }); print(`\n${t('The art director has looked:', '美术指导看过了：')}\n${r.say}\n\n${t('The art director sees the pictures at half size and can be mistaken. Open the picture named in each point first, and only change what you can see is wrong.', '美术指导看的是缩小一半的图，也会看错。每一条先打开它说的那张图对一下，确实有问题再改。')}${credits(r.left)}`); } catch (e) { if (e.code !== 'net') fs.rmSync(held, { force: true }); throw e; } };
      if (!opt.quiet && fs.existsSync(held)) {
        if (fs.statSync(held).mtimeMs > newest(path.join(root, 'src'))) { print(t('Fetching the review of the last screenshots, which didn’t arrive.', '上次的点评没有送到，先把它取回来。')); await review(data(held, '')); return; }
        fs.rmSync(held);
      }
      const dir = path.resolve(root, typeof opt.out === 'string' ? opt.out : '.nibbo/shots');
      // The folder is emptied first, so it must not be somewhere that holds anything else
      if (fs.existsSync(dir) && fs.readdirSync(dir).some((f) => !/^((desktop|phone|do)-\d+|laptop|tablet|wide|small)\.jpg$/.test(f) && f !== '.DS_Store')) throw new Oops(t(`${show(dir) || '.'} holds other files. Choose an empty folder for --out.`, `${show(dir) || '.'} 里有别的东西，--out 换一个空文件夹。`));
      const { said: report, wrong } = await shot(pos[0], dir, typeof opt.do === 'string' ? opt.do : '');
      print(`${report}\n${t('Pictures are in', '图在')} ${show(dir)}/`);
      const left = unfinished(root);
      if (left.length) { print(`\n${t('Not finished yet, so the art director wasn’t asked and nothing was charged:', '还没做完，先不请美术指导看，没有扣点：')}\n${left.map((x) => `- ${x}`).join('\n')}`); return; }
      if (opt.quiet || !fs.existsSync(boardFile)) return;
      if (wrong.length) { print(`\n${t('Fix these first. The art director wasn’t asked and nothing was charged:', '先把这几处修好。这次没有请美术指导看，也没有扣点：')}\n${wrong.map((x) => `- ${x}`).join('\n')}`); return; }
      const { sheets } = await import('./image.mjs');
      const pics = (tag) => fs.readdirSync(dir).filter((f) => f.startsWith(tag)).sort().map((f) => path.join(dir, f));
      const parts = (l, n, w, k = n) => Array.from({ length: Math.ceil(l.length / k) }, (_, i) => [l.slice(i * k, i * k + k), n, w]);
      const tried = pics('do-').slice(-8);
      const images = await sheets(root, [...parts(pics('desktop'), 2, 770, 4), ...parts(pics('phone'), 5, 300), ...parts(tried, 2, 770, 4)]);
      await review({ board: text(boardFile, ''), note: `${fs.existsSync(nib('changes.md')) ? `Decided after the plan, by the owner or for good reason. Where it differs from the plan, this wins and is not a fault:\n${fs.readFileSync(nib('changes.md'), 'utf8').slice(0, 4000)}\n\n` : ''}${report}${tried.length ? '\nThe pictures named do-01, do-02 … show the act being used, step by step. Check that each step visibly changes the photograph or the words.' : ''}`, images });
    },
    async card() { const { card } = await import('./card.mjs'); print(card(root)); },
    async help() { print(HELP()); },
  };

  // Commands of the previous Nibbo. Anyone who follows an old article gets told where they went
  const OLD = ['deal', 'gate', 'media', 'icons', 'icon', 'sync', 'recommend', 'rec', 'flow', 'token', 'list', 'add', 'add-pattern', 'init', 'pull', 'agents', 'agent', 'feedback', 'preview', 'template', 'templates', 'theme', 'themes', 'export', 'wish', 'anchor', 'anchors', 'lock', 'drift-check', 'drift', 'check', 'mcp'];
  if (opt.version || cmd === 'version') { print(VERSION); return; }
  if (opt.help || !cmd) { print(HELP()); return; }
  if (!Object.hasOwn(DO, cmd)) {
    if (OLD.includes(cmd)) throw new Oops(t(`“${cmd}” belongs to the previous Nibbo. It still runs with: npx nibbo-cli@0.8.0 ${cmd}\nThe new way starts with: nib start. If you bought the lifetime plan, your design specs are at: nib specs`, `「${cmd}」是上一版 Nibbo 的命令，还能这样用：npx nibbo-cli@0.8.0 ${cmd}\n新流程从 nib start 开始。买过终身版的，设计规范在 nib specs 里取。`));
    throw new Oops(t(`There is no command “${cmd}”.\n\n${HELP()}`, `没有「${cmd}」这个命令。\n\n${HELP()}`));
  }
  if (['take', 'draw'].includes(cmd)) fs.mkdirSync(nib(), { recursive: true });
  inProject(root);
  await DO[cmd]();
}

const HELP = () => t(`Nibbo ${VERSION}. One sentence in, a finished website out. Run these inside the project folder.

nib login                sign in (opens the browser)
nib start                set up a project in an empty folder
nib ask                  read .nibbo/story.md: what is still unclear? When nothing is, get a brief
nib ideas                three directions with a picture each
nib pick <number|photo>  brand, colours, typefaces and layout; parts, icons and sounds from the library; the first draft
nib draw                 draw every picture the plan needs
nib shot <url> [--do "click Start; wait 3; drag 60; type 100"]
                         photograph every screen, try it out, and hear what to fix first
nib card                 a public page on how the site was designed, if the owner wants one

nib find "<what it should do>" [--kind part|icon|sound|surface|font] [--set <icon style>] [--max 6]
nib take <id> …          bring items in, repainted in the brand
nib draw "<prompt>" --out <file> [--ref a.png,b.png] [--size wide|tall|square]
nib see <picture> "<question>"   for agents that can’t see pictures
nib write                write the draft again after editing .nibbo/board.json
nib look                 rebuild src/look.css after editing .nibbo/look.json
nib balance              credits and prices
nib specs [id]           design specs from the previous Nibbo, for lifetime members
nib logout

--again   make a new version of ideas, pick or draw (charged again); for some pictures only: nib draw --again=sofa,door
--dir <folder>   work in another folder        --lang en|zh`, `Nibbo ${VERSION}。从一句话到做好的网站。在项目文件夹里运行。

nib login             登录（会打开浏览器）
nib start             空文件夹里起一个项目
nib ask               读 .nibbo/story.md，看需求问透没有；问透了给一张需求单
nib ideas             三个方向，每个配一张主图
nib pick <号码|照片>    定品牌、颜色、字体、分镜，从素材库挑好零件、图标、声音，写出首页初稿
nib draw              把分镜里要的图一次画完
nib shot <网址> [--do "点 开始; 等 3; 拖 60; 填 100"]
                      截每一屏，照着点一遍，再告诉你最该改的几处
nib card              用户愿意公开的话，做一页「这个网站是怎么设计的」

nib find "<要它做什么>" [--kind part|icon|sound|surface|font] [--set 图标风格] [--max 6]
nib take <编号> …      取回来，当场改成你的品牌
nib draw "<描述>" --out <文件> [--ref a.png,b.png] [--size wide|tall|square]
nib see <图> "<问题>"   你看不了图时，替你看
nib write             手工改过 .nibbo/board.json 之后，再写一遍初稿
nib look              改过 .nibbo/look.json 之后，重新生成 src/look.css
nib balance           剩多少点，每一步多少点
nib specs [编号]       上一版的设计规范，给买过终身版的人
nib logout

--again   ideas、pick、draw 换一版（重新扣点）；只重画几张：nib draw --again=sofa,door
--dir <文件夹>   在别的文件夹里做        --lang en|zh`);

export async function main(argv) {
  const args = parse(argv);
  setLang({ flag: args.opt.lang, root: path.resolve(args.opt.dir === true ? '.' : args.opt.dir || '.'), saved: config().lang });
  try { await run(args); }
  catch (e) {
    if (e instanceof Oops) { console.error(e.message); process.exitCode = e.exit; return; }
    if (e.message === 'NO_CHROME') { console.error(t('This step needs Chrome, Edge or Chromium on this computer. Install one, or set CHROME_PATH to where it is.', '这一步要用电脑上的 Chrome、Edge 或 Chromium。装一个，或者用 CHROME_PATH 写明它在哪。')); process.exitCode = 1; return; }
    console.error(t(`Something went wrong in the tool itself: ${e.message}\nRunning the same command again is safe. If it keeps happening, write to support@jinglan.org.`, `工具自己出错了：${e.message}\n重跑同一条命令没有关系。一直这样就写信到 support@jinglan.org。`));
    if (process.env.NIBBO_DEBUG) console.error(e.stack);
    process.exitCode = 1;
  }
}
