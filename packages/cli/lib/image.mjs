// Small picture jobs, done on a canvas in headless Chrome so there is no image library to install:
// resize, make contact sheets, measure, and read colours off a photograph.
import fs from 'node:fs';
import path from 'node:path';
import { launchChrome, sleep, startStaticServer } from './chrome.mjs';

async function canvas(root, work) {
  const { srv, port } = await startStaticServer(root);
  let chrome;
  try {
    chrome = await launchChrome();
    await chrome.send('Page.navigate', { url: `http://127.0.0.1:${port}/none` });
    await sleep(300);
    const run = async (fn, arg) => {
      const r = await chrome.send('Runtime.evaluate', { expression: `(${fn})(${JSON.stringify(arg)})`, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    };
    return await work(run, (f) => `/${path.relative(root, f).split(path.sep).map(encodeURIComponent).join('/')}`);
  } finally { await chrome?.close(); srv.closeAllConnections?.(); srv.close(); }
}
const resize = async ({ src, max, type, q }) => {
  const im = await createImageBitmap(await (await fetch(src)).blob());
  const k = Math.min(1, max / Math.max(im.width, im.height * 0.75));
  const c = new OffscreenCanvas(Math.round(im.width * k), Math.round(im.height * k));
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
  if (type === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
  g.drawImage(im, 0, 0, c.width, c.height);
  const b = await c.convertToBlob({ type, quality: q });
  return new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.readAsDataURL(b); });
};

/** pairs: [[from, to .webp or .jpg, widest]], all inside root */
export const shrink = (root, pairs) => canvas(root, async (run, url) => {
  for (const [from, to, max = 1920] of pairs) {
    const data = await run(resize, { src: url(from), max, type: /jpe?g$/.test(to) ? 'image/jpeg' : 'image/webp', q: 0.86 });
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, Buffer.from(data, 'base64'));
  }
});

/** The same pictures as base64 JPEG, small enough to send */
export const packed = (root, files, max = 1400) => canvas(root, async (run, url) => { const out = []; for (const f of files) out.push(await run(resize, { src: url(f), max, type: 'image/jpeg', q: 0.86 })); return out; });

/** Width and height of each picture */
export const measure = (root, files) => canvas(root, async (run, url) => { const out = []; for (const f of files) out.push(await run(async (src) => { const im = await createImageBitmap(await (await fetch(src)).blob()); return [im.width, im.height]; }, url(f))); return out; });

const sheetIn = async ({ list, cols, w, q }) => {
  const ims = await Promise.all(list.map(async (f) => createImageBitmap(await (await fetch(f.src)).blob())));
  const h = Math.round((ims[0].height / ims[0].width) * w), gap = 12, top = 26;
  const c = new OffscreenCanvas(cols * (w + gap) + gap, Math.ceil(ims.length / cols) * (h + top + gap) + gap);
  const g = c.getContext('2d'); g.fillStyle = '#777'; g.fillRect(0, 0, c.width, c.height); g.font = '18px sans-serif'; g.fillStyle = '#fff';
  ims.forEach((im, i) => { const x = gap + (i % cols) * (w + gap), y = gap + Math.floor(i / cols) * (h + top + gap); g.fillText(list[i].name, x, y + 18); const k = Math.min(w / im.width, h / im.height); g.drawImage(im, x, y + top, im.width * k, im.height * k); });
  const b = await c.convertToBlob({ type: 'image/jpeg', quality: q });
  return new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.readAsDataURL(b); });
};
/** Contact sheets with the file name above each picture: [[files or { file, name }, columns, width]] → base64 JPEGs.
 *  A request may carry about 4 MB, so when the whole lot is over `room` it is made again, softer and then smaller */
export const sheets = (root, jobs, room = 3.9e6) => canvas(root, async (run, url) => {
  let out = [];
  for (const [k, q] of [[1, 0.8], [1, 0.62], [0.85, 0.55], [0.7, 0.5], [0.55, 0.45]]) {
    out = [];
    for (const [files, cols, w] of jobs) out.push(await run(sheetIn, { list: files.map((f) => ({ src: url(f.file || f), name: f.name || path.basename(f, path.extname(f)) })), cols, w: Math.round(w * k), q }));
    if (out.reduce((n, s) => n + s.length, 0) <= room) break;
  }
  return out;
});

/** The director names colours by eye. Swap each for the colour really in the photograph; keep it if it is not there */
export const sample = (root, file, colors) => canvas(root, (run, url) => run(async ({ src, colors }) => {
  const im = await createImageBitmap(await (await fetch(src)).blob());
  const c = new OffscreenCanvas(180, Math.round((180 * im.height) / im.width)); const g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  const lin = (v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  const lab = (r, g, b) => { [r, g, b] = [lin(r), lin(g), lin(b)]; const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b); return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; };
  const px = []; for (let i = 0; i < d.length; i += 4) px.push([lab(d[i], d[i + 1], d[i + 2]), d[i], d[i + 1], d[i + 2]]);
  const out = {};
  for (const [name, hex] of Object.entries(colors)) {
    const t = lab(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
    const near = px.map((p) => [Math.hypot((p[0][0] - t[0]) * 0.7, p[0][1] - t[1], p[0][2] - t[2]), p]).filter((p) => p[0] < 0.07).sort((a, b) => a[0] - b[0]).slice(0, 220);
    // Average only the more vivid half, or everything drifts to grey
    const vivid = near.map((n) => n[1]).sort((a, b) => Math.hypot(b[0][1], b[0][2]) - Math.hypot(a[0][1], a[0][2])).slice(0, Math.max(1, near.length >> 1));
    out[name] = near.length < 25 ? hex : '#' + [1, 2, 3].map((k) => Math.round(vivid.reduce((s, p) => s + p[k], 0) / vivid.length).toString(16).padStart(2, '0')).join('');
  }
  return out;
}, { src: url(file), colors }));
