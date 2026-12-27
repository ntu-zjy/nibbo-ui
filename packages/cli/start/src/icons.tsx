// One set of icons for the whole site, in the style the brand calls for. nib fills ICONS in; to add one, run nib take icon/<style>/<name>
type Style = { box: number; attr: Record<string, string> };
export const STYLE: Style = { box: 24, attr: {} };
// Logos are drawn on their own grid, so they carry their own style
export const ICONS: Record<string, string | (Style & { svg: string })> = {
};
export function Icon({ name, className = '', label }: { name: string; className?: string; label?: string }) {
  const it = ICONS[name];
  if (!it) return null;
  const { svg, box, attr } = typeof it === 'string' ? { svg: it, ...STYLE } : it;
  return <svg className={`icon ${className}`} viewBox={`0 0 ${box} ${box}`} {...attr} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} dangerouslySetInnerHTML={{ __html: svg }} />;
}
