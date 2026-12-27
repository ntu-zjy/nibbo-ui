// Which files a library part becomes in a project, what they are called and how they import each other.
// Taking a part, checking the library and drawing previews all use this, so what was checked is what is delivered.
import path from 'node:path';

export function lay(t, slug) {
  const names = {}; const used = new Set(); const files = {};
  for (const f of Object.keys(t.files)) { let n = f === t.entry ? `${slug}.tsx` : path.basename(f); if (used.has(n)) n = `${path.basename(path.dirname(f))}-${path.basename(f)}`; used.add(n); names[f] = n; }
  for (const [f, code0] of Object.entries(t.files)) {
    let code = code0;
    for (const [spec, target] of Object.entries(t.links[f] || {})) if (names[target]) { const to = `./${names[target].replace(/\.(tsx?|jsx?)$/, '')}`; code = code.replaceAll(`"${spec}"`, `"${to}"`).replaceAll(`'${spec}'`, `'${to}'`); }
    files[names[f]] = code.replace(/["']next\/(image|link|font\/google|dynamic|navigation)["']/g, (_, m) => `"../next-${m.replace('/', '-')}"`);
  }
  return { names, files };
}

// What the code really imports. Comments go first, or a "from 'xxx'" inside one counts as a package
const bare = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
export function imports(code) {
  return [...new Set([...bare(code).matchAll(/(?:\bfrom\s+|^\s*import\s+|\bimport\()\s*["']([^"'\n]+)["']/gm)].map((m) => m[1]))];
}
export const pkg = (spec) => (spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]);

// Some parts were written for Next.js. Plain React has no such modules, so each gets the smallest possible stand-in
export const NEXT = {
  image: `export default function Image({ fill, priority, quality, placeholder, blurDataURL, loader, unoptimized, style, ...p }: any) {\n  return <img {...p} src={typeof p.src === 'object' ? p.src?.src : p.src} style={fill ? { position: 'absolute', inset: 0, width: '100%', height: '100%', ...style } : style} />;\n}\n`,
  link: `export default function Link({ prefetch, replace, scroll, ...p }: any) {\n  return <a {...p} />;\n}\n`,
  dynamic: `import { lazy, Suspense } from 'react';\nexport default function dynamic(load: any, { loading: Loading }: any = {}) {\n  const C = lazy(async () => { const m = await load(); return { default: m.default ?? m }; });\n  return (p: any) => <Suspense fallback={Loading ? <Loading /> : null}><C {...p} /></Suspense>;\n}\n`,
  navigation: `const go = (url: string) => { window.location.href = url; };\nexport const useRouter = () => ({ push: go, replace: go, back: () => history.back(), refresh: () => location.reload(), prefetch: () => {} });\nexport const usePathname = () => window.location.pathname;\nexport const useSearchParams = () => new URLSearchParams(window.location.search);\nexport const useParams = () => ({});\n`,
  'font-google': `const face = () => ({ className: '', variable: '', style: {} });\nexport const Vazirmatn = face, Inter = face, Geist = face;\n`,
};
