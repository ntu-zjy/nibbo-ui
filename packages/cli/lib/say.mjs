// Which language to speak, and the one kind of error that is shown to people as is.
import fs from 'node:fs';
import path from 'node:path';

let zh = false;
export const isZh = () => zh;
/** t('English', '中文') — both sit side by side, so neither gets forgotten */
export const t = (en, cn) => (zh ? cn : en);

/** many(2, 'picture') → '2 pictures' */
export const many = (n, thing) => `${n} ${thing}${n === 1 ? '' : 's'}`;

const count = (s, re) => (s.match(re) || []).length;
/** The owner's own words decide: their agent reads our output and talks to them */
export function guess(text) {
  if (/[\u3040-\u30ff\uac00-\ud7af]/.test(text)) return 'en';
  const han = count(text, /[\u4e00-\u9fff]/g);
  const latin = count(text, /[A-Za-z]{2,}/g);
  return han + latin < 8 ? '' : han > latin ? 'zh' : 'en';
}
const pick = (v) => (typeof v !== 'string' || !v ? '' : /^zh/i.test(v) ? 'zh' : 'en');
export function setLang({ flag, root, saved } = {}) {
  const story = root ? path.join(root, '.nibbo/story.md') : '';
  const own = story && fs.existsSync(story) ? guess(fs.readFileSync(story, 'utf8')) : '';
  zh = (pick(flag) || pick(process.env.NIBBO_LANG) || own || pick(saved) || pick(Intl.DateTimeFormat().resolvedOptions().locale)) === 'zh';
}

export class Oops extends Error {
  constructor(message, { code = '', exit = 1, retryable } = {}) { super(message); this.code = code; this.exit = exit; if (retryable !== undefined) this.retryable = retryable; }
}
