// .nibbo/look.json → src/look.css. Library parts come from many places with their own greys and corners;
// Tailwind's scales and the shadcn variables are swapped for colours taken from the anchor picture, so parts match without edits.
import fs from 'node:fs';
import path from 'node:path';
import { palette, ratio } from './color.mjs';
import { t } from './say.mjs';

export function writeLook(root) {
  const look = JSON.parse(fs.readFileSync(path.join(root, '.nibbo/look.json'), 'utf8'));
  const notes = [];
  const { at, greys, families } = palette(look);
  const scale = (n, l) => Object.entries(l).map(([k, v]) => `  --color-${n}-${k}: ${v};`);
  const grey = ['zinc', 'neutral', 'gray', 'slate', 'stone'].flatMap((n) => scale(n, greys));
  const hues = Object.entries(families).flatMap(([n, l]) => scale(n, l));
  const r = look.shape.px;
  const acc = look.color[look.accent];
  const light = { background: at(0.955), foreground: at(0.2), card: at(1), 'card-foreground': at(0.2), popover: at(1), 'popover-foreground': at(0.2), muted: at(0.9), 'muted-foreground': at(0.45), border: at(0.83), input: at(0.83), ring: acc, primary: acc, 'primary-foreground': ratio(acc, at(0.985)) >= 4.5 ? at(0.985) : at(0.18), secondary: at(0.9), 'secondary-foreground': at(0.2), accent: at(0.9), 'accent-foreground': at(0.2) };
  if (!look.paper && ratio(acc, at(0.955)) < 4.5) notes.push(t(`Note: the accent (${look.accent}) has a contrast of only ${ratio(acc, at(0.955)).toFixed(1)} on the lightest background. Buttons and links will be hard to read.`, `提醒：accent（${look.accent}）在最浅的底色上对比度只有 ${ratio(acc, at(0.955)).toFixed(1)}，按钮和链接会看不清`));
  const lit = ratio(acc, at(0.18)) < 3 ? { primary: at(0.955), 'primary-foreground': at(0.18), ring: at(0.83) } : {};
  const dark = { ...light, ...lit, background: at(0.18), foreground: at(0.955), card: at(0.24), 'card-foreground': at(0.955), popover: at(0.24), 'popover-foreground': at(0.955), muted: at(0.3), 'muted-foreground': at(0.83), border: at(0.38), input: at(0.38), secondary: at(0.3), 'secondary-foreground': at(0.955), accent: at(0.3), 'accent-foreground': at(0.955) };
  // Any colour can fill a whole screen: the words on it are picked to be readable, and the button flips when it would vanish
  const pale = look.paper || at(0.955); const deep = look.ink || at(0.18);
  const on = (bg) => { const best = ratio(bg, pale) > ratio(bg, deep) ? pale : deep; return ratio(bg, best) >= 4.5 ? best : ratio(bg, '#ffffff') > ratio(bg, '#0b0b0b') ? '#ffffff' : '#0b0b0b'; };
  const tone = (n, bg) => { const fg = on(bg); const btn = ratio(acc, bg) < 1.7 ? fg : acc; return `[data-tone="${n}"] { --bg: ${bg}; --fg: ${fg}; --btn: ${btn}; --on-btn: ${btn === fg ? bg : on(btn)}; background: var(--bg); color: var(--fg); }`; };
  const all = { ...look.color, paper: pale, ink: deep };
  const tones = Object.entries(all).map(([n, bg]) => tone(n, bg)).join('\n');
  const vars = (o) => Object.entries(o).map(([k, v]) => `  --${k}: ${v};`).join('\n');
  const fam = (n) => `"${n}", system-ui, "PingFang SC", "Microsoft YaHei", sans-serif`;
  const src = (f) => (/^(\.\/)?public\//.test(f) ? f.replace(/^(\.\/)?public/, '') : path.relative(path.join(root, 'src'), path.resolve(root, f)).split(path.sep).join('/'));
  const face = (n, f) => (n && f ? `@font-face { font-family: "${n}"; src: url("${src(f)}"); font-weight: 100 900; font-display: swap; }\n` : '');
  const ty = look.type;
  const faces = face(ty.display, ty.file) + (ty.text !== ty.display ? face(ty.text, ty.textFile) : '');
  const css = path.join(root, 'src/fonts.css');
  if (!faces && !/@import/.test(fs.existsSync(css) ? fs.readFileSync(css, 'utf8') : '')) notes.push(t('Note: look.json names no font file (type.file). Import the font yourself in main.tsx.', '提醒：look.json 里没写字体文件（type.file），字体要自己在 main.tsx 里引入'));
  const out = path.join(root, 'src/look.css');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, `/* Written by nib look from .nibbo/look.json. Change colours there, not here. */\n${faces}@custom-variant dark (&:where(.night, .night *));\n@theme {\n${Object.entries(all).map(([k, v]) => `  --color-${k}: ${v};`).join('\n')}\n${grey.join('\n')}\n${hues.join('\n')}\n  --color-white: ${at(1)};\n  --color-black: ${at(0.18)};\n${['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl'].map((k) => `  --radius-${k}: ${r}px;`).join('\n')}\n  --ease-out: ${look.motion.ease};\n  --font-display: ${fam(ty.display)};\n  --font-sans: ${fam(ty.text || ty.display)};\n}\n@theme inline {\n${Object.keys(light).map((k) => `  --color-${k}: var(--${k});`).join('\n')}\n}\n:root {\n${vars(light)}\n  --radius: ${r}px;\n}\n.night {\n${vars(dark)}\n}\n:root { --paper: ${pale}; --ink: ${deep}; --btn: ${acc}; --on-btn: ${on(acc)}; --display-weight: ${ty.weight || 700}; --display-lead: ${ty.lead || 1.05}; --display-track: ${ty.track || '-.02em'}; --loud: ${ty.loud || 1}; }\n${tones}\n${look.surface?.file ? `/* What large areas of colour are made of: ${look.surface.name}. grain in look.json sets how much of it shows */\n[data-tone] { background-image: linear-gradient(color-mix(in srgb, var(--bg) ${Math.round((1 - look.surface.grain) * 100)}%, transparent) 0 0), url("${look.surface.file.replace(/^public/, '')}"); background-size: auto, 512px; background-blend-mode: normal, multiply; }\n` : ''}`);
  return [...notes, `ok ${path.relative(root, out)}`].join('\n');
}
