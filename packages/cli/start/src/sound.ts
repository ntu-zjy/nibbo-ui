// Sounds for pressing things. They play only after the visitor does something, quietly, and the top bar can turn them off. nib fills SOUNDS in
export const SOUNDS: Record<string, string> = {
};
// The words on the switch in the top bar
export const WORDS = { on: 'Sound on', off: 'Sound off' };
const KEY = 'sound';
let off = false;
try { off = localStorage.getItem(KEY) === 'off'; } catch {}
export const isOff = () => off;
export const setOff = (v: boolean) => { off = v; try { localStorage.setItem(KEY, v ? 'off' : 'on'); } catch {} };
const ready = new Map<string, HTMLAudioElement>();
export function play(name: string, volume = 0.35) {
  const src = SOUNDS[name];
  if (off || !src) return;
  if (!ready.has(name)) ready.set(name, new Audio(src));
  const a = ready.get(name)!.cloneNode() as HTMLAudioElement;
  a.volume = volume;
  a.play().catch(() => {});
}
