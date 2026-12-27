// Open the page in a real browser at six sizes, photograph every screen, and really do what a visitor would do.
import fs from 'node:fs';
import path from 'node:path';
import { launchChrome, navigateAndSettle, sleep } from './chrome.mjs';
import { Oops, many, t } from './say.mjs';

const VERBS = { click: /^(click|tap|press|点|按)\s*/i, wait: /^(wait|等)\s*/i, type: /^(type|fill|填|写)\s*/i, drag: /^(drag|slide|拖)\s*/i };
export const steps = (text) => String(text || '').split(/[;；]/).map((x) => x.trim()).filter(Boolean).map((x) => { const verb = Object.keys(VERBS).find((k) => VERBS[k].test(x)); return { text: x, verb, what: verb ? x.replace(VERBS[verb], '').trim().replace(/^["'“「](.*)["'”」]$/, '$1') : '' }; });

export async function shot(url, dir, todo = '') {
  if (!/^https?:\/\//.test(url || '')) throw new Oops(t('Give the address of the running site, such as: nib shot http://localhost:4173/', '要给网址，比如 nib shot http://localhost:4173/'));
  try { await fetch(url, { signal: AbortSignal.timeout(15e3) }); } catch { throw new Oops(t(`${url} doesn’t open. Start the preview first. Nothing was captured.`, `${url} 打不开，先把预览跑起来。一张都没截。`)); }
  const plan = steps(todo);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  // Faults the code is sure of: no need to pay anyone to look at them. The same one at several sizes is one line
  const wrong = new Map(); const fault = (what, tag) => wrong.set(what, [...(wrong.get(what) || []), ...(tag ? [tag] : [])]);
  const load = t('did not load:', '加载失败：');
  // One browser per window size, all at once: a minute becomes fifteen seconds
  const work = async ({ view }) => {
    const { send, close } = await launchChrome();
    const out = [];
    const save = async (name, more = {}) => { const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80, ...more }); fs.writeFileSync(path.join(dir, `${name}.jpg`), Buffer.from(data, 'base64')); };
    const ev = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result?.value;
    // A small server drops requests when several browsers arrive together. A half-loaded page is not what a visitor sees, so load it again
    const open = async (size, rest) => { for (let i = 1; ; i++) { await navigateAndSettle(send, url, size); await sleep(rest); if (i === 3 || !(await ev(`__e.some(x=>x.startsWith(${JSON.stringify(load)}))`))) return; await sleep(400 * i); } };
    const again = () => ev(`(async()=>{const l=[...document.images].filter(i=>i.complete&&!i.naturalWidth&&i.getAttribute('src')&&!i.__again);await Promise.all(l.map(i=>new Promise(ok=>{i.__again=1;const s=i.src,a=i.getAttribute('src');i.addEventListener('load',()=>{__e=__e.filter(x=>!x.endsWith(' '+s));ok()},{once:true});i.addEventListener('error',ok,{once:true});setTimeout(ok,4000);i.setAttribute('src',a)})));return l.length})()`);
    try {
      await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__e=[];addEventListener('error',e=>__e.push(e.message||${JSON.stringify(load)}+' '+(e.target.src||e.target.href)),true);addEventListener('unhandledrejection',e=>__e.push(String(e.reason)));const c=console.error;console.error=(...a)=>{__e.push(a.map(String).join(' ').slice(0,200));c(...a)}` });
      if (view) {
        const [tag, width, height, mobile, whole] = view;
        await open({ width, height, mobile }, 1500);
        let n = 0;
        for (let y = 0; n < 14;) {
          await ev(`scrollTo({top:${y},behavior:'instant'})`);
          await sleep(1100);
          if (await again()) await sleep(300);
          n++;
          if (!whole) await save(`${tag}-${String(n).padStart(2, '0')}`);
          const h = await ev('document.documentElement.scrollHeight');
          if (y + height >= h - 2) break;
          y = Math.min(y + height, h - height);
        }
        // The other sizes get one long reduced picture, to see whether anything is cut off or squeezed
        if (whole) { await ev(`scrollTo({top:0,behavior:'instant'})`); await save(tag, { captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: await ev('document.documentElement.scrollHeight'), scale: 0.5 } }); }
        const r = await ev(`({w:document.documentElement.scrollWidth,vw:document.documentElement.clientWidth,who:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>document.documentElement.clientWidth+1&&!(function f(p){return p&&p!==document.body&&(getComputedStyle(p).overflowX!=='visible'||f(p.parentElement))})(e.parentElement)).slice(0,3).map(e=>e.tagName.toLowerCase()+(e.className&&e.className.baseVal===undefined?'.'+String(e.className).trim().split(/\\s+/).slice(0,2).join('.'):'')),broken:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.getAttribute('src')),lost:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src),e:[...new Set(__e)].slice(0,6)})`);
        const gone = [...new Set([...r.lost, ...r.e.filter((x) => x.startsWith(load)).map((x) => x.slice(load.length).trim())])];
        for (const g of gone) fault(`${load} ${g}`, tag);
        if (r.w > r.vw) fault(t(`wider than the screen, because of ${r.who.join(', ')}`, `页面比屏幕宽，在 ${r.who.join('、')}`), tag);
        out.push([
          `${tag} ${width}×${height}: ${whole ? t('1 long picture', '1 张长图') : t(many(n, 'screen'), `${n} 屏`)}`,
          r.w > r.vw ? t(`${r.w - r.vw}px too wide, because of ${r.who.join(', ')}`, `横向溢出 ${r.w - r.vw}px，在 ${r.who.join('、')}`) : t('nothing sticks out', '无横向溢出'),
          r.broken.length && t(`broken pictures: ${r.broken.join(' ')}`, `断图 ${r.broken.join(' ')}`),
          r.e.length && t(`errors: ${r.e.join(' / ')}`, `报错 ${r.e.join(' / ')}`),
        ].filter(Boolean).join(t('; ', '，')));
        return out;
      }
      // --do "click Start; wait 3; type 100; drag 60": a picture after every step
      await open({ width: 1440, height: 900 }, 800);
      await ev('__e.length=0');
      let n = 0;
      for (const { text, verb, what } of plan) {
        let say = '';
        if (verb === 'wait') await sleep(Math.min(30, Number(what.replace(/[^\d.]/g, '')) || 1) * 1000);
        else if (verb) {
          const missing = [t(`can’t find “${what}”. You can use: `, `找不到「${what}」，能用的有：`)];
          say = await ev(`(async()=>{const seen=e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&getComputedStyle(e).visibility!=='hidden'};const v=${JSON.stringify(verb)},w=${JSON.stringify(what)};
            const pool=[...document.querySelectorAll(v==='click'?'button,a,label,summary,[role=button],input[type=radio],input[type=checkbox]':v==='drag'?'input[type=range]':'input:not([type=range]):not([type=radio]):not([type=checkbox]),textarea')].filter(seen);
            const name=e=>((e.innerText||'')+' '+(e.ariaLabel||'')).replace(/\\s+/g,' ').trim(),low=s=>s.toLowerCase();
            const near=e=>Math.abs(e.getBoundingClientRect().top);
            const hit=v==='click'?(pool.filter(e=>low(name(e))===low(w))[0]||pool.filter(e=>low(name(e)).includes(low(w))).sort((a,b)=>name(a).length-name(b).length||near(a)-near(b))[0]):pool.sort((a,b)=>near(a)-near(b))[0];
            if(!hit)return ${JSON.stringify(missing[0])}+pool.map(name).filter(Boolean).slice(0,14).join(' / ');
            (hit.closest('section')||hit).scrollIntoView({block:'start',behavior:'instant'});await new Promise(r=>setTimeout(r,500));
            if(v==='click')hit.click();else{const p=hit.tagName==='TEXTAREA'?HTMLTextAreaElement:HTMLInputElement;Object.getOwnPropertyDescriptor(p.prototype,'value').set.call(hit,w);hit.dispatchEvent(new Event('input',{bubbles:true}));hit.dispatchEvent(new Event('change',{bubbles:true}))}return ''})()`);
          await sleep(900);
        } else say = t('not understood. A step starts with click, wait, type or drag', '看不懂这一步，只认 点 / 等 / 填 / 拖');
        await again();
        await save(`do-${String(++n).padStart(2, '0')}`);
        if (say) fault(`“${text}”: ${say}`);
        out.push(`do-${String(n).padStart(2, '0')} “${text}”: ${say || t('done', '做了')}`);
      }
      const e = await ev('[...new Set(__e)].slice(0,6)');
      if (e?.length) out.push(t(`Errors while trying it: ${e.join(' / ')}`, `试的时候报错：${e.join(' / ')}`));
      return out;
    } finally { await close(); }
  };
  const jobs = [['desktop', 1440, 900, false], ['phone', 390, 844, true], ['laptop', 1280, 720, false, true], ['tablet', 820, 1180, true, true], ['wide', 1920, 945, false, true], ['small', 1024, 768, false, true]].map((view) => ({ view }));
  if (plan.length) jobs.push({});
  // Four browsers at a time, so that a small computer copes
  const said = []; let next = 0;
  await Promise.all(Array.from({ length: 4 }, async () => { while (next < jobs.length) { const i = next++; said[i] = await work(jobs[i]); } }));
  return { said: said.flat().join('\n'), wrong: [...wrong].map(([what, tags]) => (tags.length ? `${what} (${tags.join(', ')})` : what)) };
}
