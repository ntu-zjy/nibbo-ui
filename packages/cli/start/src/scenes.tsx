// One scene per screen. Type sizes, full-window fit and phone layouts are worked out in scenes.css. Change anything: this code is yours.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Icon } from './icons';
import { SOUNDS, WORDS, isOff, play, setOff } from './sound';

type At = 'left' | 'right' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
type Shot = { src: string; alt: string; focus?: string };
// When a wide photograph is cropped to a narrow strip, keep its subject in the middle
const aim = (focus?: string): CSSProperties | undefined => {
  if (!focus) return undefined;
  const [x, y = 50] = focus.split(/\s+/).map(parseFloat);
  const push = (n: number) => Math.min(100, Math.max(0, 50 + (n - 50) * 1.9));
  return { objectPosition: `${push(x)}% ${push(y)}%` };
};

// How wide a line is: a Chinese character counts 1, a letter about half. Headlines use this to fill the room they have
const units = (line: string) => Math.max(...line.split('\n').map((l) => [...l].reduce((n, c) => n + (/[\u2e80-\uffef]/.test(c) ? 1 : /[MWmw@%]/.test(c) ? 0.88 : /[A-Z]/.test(c) ? 0.7 : /[\s.,'’!|ilI]/.test(c) ? 0.3 : 0.56), 0)), 1);
export function Big({ line, as: Tag = 'h2', className = '' }: { line: string; as?: 'h1' | 'h2' | 'p'; className?: string }) {
  const rows = line.split('\n');
  const ref = useRef<HTMLHeadingElement & HTMLParagraphElement>(null);
  const guess = units(line);
  // Typefaces differ in width. Measure once the font is here, and shrink if the guess was too narrow
  useLayoutEffect(() => {
    let gone = false;
    const el = ref.current!;
    const fit = () => {
      if (gone) return;
      const css = getComputedStyle(el);
      const r = document.createRange();
      const long = Math.max(...[...el.children].map((x) => { r.selectNodeContents(x); const b = r.getBoundingClientRect(); return css.writingMode.startsWith('vertical') ? b.height : b.width; }));
      el.style.setProperty('--units', String(Math.max(guess, long / parseFloat(css.fontSize))));
    };
    fit();
    document.fonts.ready.then(fit);
    return () => { gone = true; };
  }, [line, guess]);
  return (
    <Tag ref={ref} className={`big ${className}`} style={{ '--units': guess, '--rows': rows.length } as CSSProperties}>
      {rows.map((r, i) => <span key={i}>{r}</span>)}
    </Tag>
  );
}

export function Btn({ children, className = '', ...p }: { children: ReactNode; className?: string; href?: string; onClick?: () => void; disabled?: boolean; 'aria-pressed'?: boolean }) {
  const Tag = p.href ? 'a' : 'button';
  return <Tag {...(p.href ? {} : { type: 'button' as const })} {...p} onClick={() => { play('press'); p.onClick?.(); }} className={`btn ${className}`}>{children}</Tag>;
}

export function Top({ name, children }: { name: string; children?: ReactNode }) {
  return <header className="top"><a className="top-name" href="#top">{name}</a><nav>{children}{Object.keys(SOUNDS).length > 0 && <Hush />}</nav></header>;
}

function Hush() {
  const [quiet, set] = useState(isOff);
  return <button type="button" className="hush" aria-pressed={!quiet} onClick={() => { setOff(!quiet); set(!quiet); if (quiet) play('press'); }}>{quiet ? WORDS.off : WORDS.on}</button>;
}

/**
 * One photograph fills the window, with the words on its empty side.
 * frames: photographs from the same camera. show: 0 to frames.length-1, fractions allowed, the photographs fade along with it. fade: milliseconds.
 * focus: the point of the photograph that stays in the middle when the window is narrower or lower than it.
 * only: show is one of several choices, not a point on a line. The others stay hidden while it changes.
 * room: how wide the empty side is, in percent of the window. The words never go past it.
 * split: the photograph has no empty side, so the words get a flat colour of their own beside it.
 * on: things placed with <Spot>, in percent of the photograph, so they stay put however it is cropped.
 */
export function Full({ frames, only, show = 0, fade = 600, ratio = 1.5, focus = '50% 50%', at = 'left', room, split, tone, veil, line, say, hero, id, on, children }: {
  frames: Shot[]; only?: boolean; show?: number; fade?: number; ratio?: number; focus?: string; at?: At; room?: number; split?: boolean; tone: string; veil?: boolean;
  line: string; say?: ReactNode; hero?: boolean; id?: string; on?: ReactNode; children?: ReactNode;
}) {
  const [fx, fy] = focus.split(/\s+/).map((n) => parseFloat(n) / 100);
  return (
    <section className="full" data-at={at} data-tone={tone} data-veil={veil || undefined} data-split={split || undefined} data-hero={hero || undefined} id={id} style={room ? ({ '--room': `${room}vw` } as CSSProperties) : undefined}>
      <div className="full-photo" style={{ '--ratio': ratio, '--fx': fx, '--fy': fy } as CSSProperties}>
        <div className="full-world">
          {frames.map((f, i) => (
            <img key={f.src} src={f.src} alt={i === Math.round(show) ? f.alt : ''} width={1536} height={Math.round(1536 / ratio)} {...(hero && !i ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const })}
              {...(only ? { 'data-only': true, 'data-on': i === show || undefined } : { style: { opacity: i ? Math.min(1, Math.max(0, show - i + 1)) : 1, transitionDuration: `${fade}ms` } })} />
          ))}
          {on}
        </div>
      </div>
      <div className="full-copy">
        <Big line={line} as={hero ? 'h1' : 'h2'} />
        {say && <div className="say">{say}</div>}
        {children && <div className="full-do">{children}</div>}
      </div>
    </section>
  );
}

/** Something placed on the photograph. x, y: centre; w, h: size, all in percent of the photograph. With onPress it can be pressed. */
export function Spot({ x, y, w, h, label, onPress, hint, children }: { x: number; y: number; w: number; h?: number; label?: string; onPress?: () => void; hint?: boolean; children?: ReactNode }) {
  const style = { left: `${x}%`, top: `${y}%`, width: `${w}%`, height: h ? `${h}%` : undefined };
  return onPress
    ? <button type="button" className="spot" data-hint={hint || undefined} style={style} aria-label={label} onClick={() => { play('press'); onPress(); }}>{children}</button>
    : <div className="spot" style={style}>{children}</div>;
}

/** A ruler to drag along. marks: the words under it. */
export function Ruler({ value, onChange, min = 0, max = 100, step = 1, label, say, marks = [] }: { value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number; label: string; say?: string; marks?: { at: number; text: string }[] }) {
  return (
    <div className="ruler">
      <input type="range" min={min} max={max} step={step} value={value} aria-label={label} aria-valuetext={say} onChange={(e) => { play('change', 0.2); onChange(Number(e.target.value)); }} />
      <div className="ruler-marks" aria-hidden="true">{marks.map((m) => <span key={m.at} style={{ left: `${((m.at - min) / (max - min)) * 100}%` }}>{m.text}</span>)}</div>
    </div>
  );
}

/** A row of named choices, one of them on. */
export function Choices({ label, options, value, onChange }: { label: string; options: string[]; value: number; onChange: (n: number) => void }) {
  return (
    <div className="choices" role="group" aria-label={label}>
      {options.map((o, i) => <button key={o} type="button" aria-pressed={i === value} onClick={() => { play('press'); onChange(i); }}>{o}</button>)}
    </div>
  );
}

export function Strip({ tone, line, shots }: { tone: string; line?: string; shots: (Shot & { title: string; say?: string; icon?: string })[] }) {
  return (
    <section className="strip" data-tone={tone}>
      {line && <Big line={line} />}
      <ul tabIndex={0} aria-label={line?.replace('\n', '')}>
        {shots.map((s) => <li key={s.title}><img src={s.src} alt={s.alt} width={1024} height={1536} loading="lazy" style={aim(s.focus)} /><h3>{s.icon && <Icon name={s.icon} />}{s.title}</h3>{s.say && <p>{s.say}</p>}</li>)}
      </ul>
    </section>
  );
}

export function Beside({ photo, side = 'left', tone, line, say, quote, children }: { photo: Shot; side?: 'left' | 'right'; tone: string; line: string; say?: ReactNode; quote?: boolean; children?: ReactNode }) {
  return (
    <section className="beside" data-side={side} data-tone={tone} data-quote={quote || undefined}>
      <img src={photo.src} alt={photo.alt} width={1024} height={1536} loading="lazy" style={aim(photo.focus)} />
      <div className="beside-copy"><Big line={line} />{say && <div className="say">{say}</div>}{children}</div>
    </section>
  );
}

/** One working thing, set large, with a sentence beside it. It comes from the library; its code is in src/pieces/. */
export function Piece({ tone, side = 'right', line, say, id, children }: { tone: string; side?: 'left' | 'right'; line: string; say?: ReactNode; id?: string; children: ReactNode }) {
  return (
    <section className="piece" data-tone={tone} data-side={side} id={id}>
      <div className="piece-copy"><Big line={line} />{say && <div className="say">{say}</div>}</div>
      <div className="piece-box">{children}</div>
    </section>
  );
}

export function Struck({ tone, words, keep, line, say }: { tone: string; words: string[]; keep: string; line?: string; say?: ReactNode }) {
  const box = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.35 });
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, []);
  return (
    <section className="struck" data-tone={tone} data-seen={seen || undefined} ref={box}>
      <p className="struck-wall" style={{ '--units': units([...words, keep].join('\n')) } as CSSProperties}>{words.map((w, i) => <s key={w} style={{ '--i': i } as CSSProperties}>{w}</s>)}<strong>{keep}</strong></p>
      {(line || say) && <div className="struck-say">{line && <h2>{line}</h2>}{say && <div className="say">{say}</div>}</div>}
    </section>
  );
}

export function Saying({ tone, line, say, cut, children }: { tone: string; line: string; say?: ReactNode; cut?: Shot; children?: ReactNode }) {
  return (
    <section className="saying" data-tone={tone}>
      <Big line={line} />
      {(say || children) && <div className="saying-say">{say && <div className="say">{say}</div>}{children}</div>}
      {cut && <img src={cut.src} alt={cut.alt} width={1536} height={1024} loading="lazy" style={aim(cut.focus)} />}
    </section>
  );
}

export function Rows({ tone, line, rows, children }: { tone: string; line?: string; rows: [string, ReactNode, string?][]; children?: ReactNode }) {
  return (
    <section className="rows" data-tone={tone}>
      {line && <h2>{line}</h2>}
      <ul style={{ '--units': units(rows.map((r) => r[0]).join('\n')) } as CSSProperties}>{rows.map(([a, b, icon]) => <li key={a} data-icon={icon || undefined}>{icon && <Icon name={icon} />}<strong>{a}</strong><span className="say">{b}</span></li>)}</ul>
      {children}
    </section>
  );
}

export function Asked({ tone, line, items }: { tone: string; line: string; items: [string, ReactNode][] }) {
  return (
    <section className="asked" data-tone={tone} aria-labelledby="asked">
      <h2 id="asked">{line}</h2>
      <div>{items.map(([q, a]) => <details key={q}><summary>{q}</summary><div className="say">{a}</div></details>)}</div>
    </section>
  );
}

export function Foot({ children }: { children: ReactNode }) {
  return <footer className="foot">{children}</footer>;
}
