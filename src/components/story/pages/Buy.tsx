'use client';
import Link from 'next/link';
import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Live } from '@/components/page/Motion';
import { CONTACT } from '@/content/site';
import { useEnter } from './loop';
import { PhRail } from './Phone';

/* Buyer-side blocks: objections FAQ, verb CTA band, comparison table, engagement ladder. */

const css = (o: Record<string, string | number>) => o as CSSProperties;

/* ------------------------------------------------------------------ */
export type FaqItem = { q: string; a: string };

/** Numbered objections, with a hub that fills as each one is answered. */
export function Faq({ items, lead }: { items: FaqItem[]; lead?: ReactNode }) {
  const [open, setOpen] = useState(0);
  const [seen, setSeen] = useState<number[]>([0]);
  const ref = useRef<HTMLDivElement>(null);
  useEnter(ref);
  const toggle = (i: number) => {
    setOpen(open === i ? -1 : i);
    if (!seen.includes(i)) setSeen([...seen, i]);
  };
  const k = seen.length / items.length;
  return (
    <div ref={ref} className="fq grid gap-12 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-20">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <div className="fq-hub" style={css({ '--k': k })}>
          <svg viewBox="0 0 120 120" aria-hidden>
            <circle cx="60" cy="60" r="52" className="fq-ring-b" />
            <circle cx="60" cy="60" r="52" pathLength={1} className="fq-ring" transform="rotate(-90 60 60)" />
            {items.map((_, i) => {
              const a = (-90 + (360 / items.length) * i) * (Math.PI / 180);
              return <rect key={i} x={60 + Math.cos(a) * 52 - 3} y={60 + Math.sin(a) * 52 - 3} width="6" height="6" transform={`rotate(45 ${60 + Math.cos(a) * 52} ${60 + Math.sin(a) * 52})`} className={seen.includes(i) ? 'fq-tick on' : 'fq-tick'} />;
            })}
          </svg>
          <div className="fq-hub-t">
            <span className="text-[34px] font-semibold tabular-nums leading-none text-white">{seen.length}<span className="text-ink-2">/{items.length}</span></span>
            <span className="hud mt-2">Answered</span>
          </div>
        </div>
        {lead && <div className="body-c mt-8 max-w-[38ch] text-[15px]">{lead}</div>}
      </div>
      <div className="fq-list border-t border-[var(--line)]">
        {items.map((it, i) => (
          <div key={it.q} className="fq-item" data-open={open === i ? '1' : '0'} style={css({ '--i': i })}>
            <button type="button" className="fq-q" aria-expanded={open === i} onClick={() => toggle(i)}>
              <span className="hud hud-ink tabular-nums">{String(i + 1).padStart(2, '0')}</span>
              <span className="fq-qt">{it.q}</span>
              <span className="fq-x" aria-hidden />
            </button>
            <div className="fq-a"><div><p>{it.a}</p></div></div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/** Closing band: the page's strongest fact and one verb that matches the page's job. */
export function ActBand({ fact, title, body, label, href = '/contact' }: { fact?: string; title: ReactNode; body?: ReactNode; label: string; href?: string }) {
  return (
    <Live as="section" reveal={false} progress={[1, 0]} className="kit-cta act relative overflow-hidden border-t border-[var(--line)] py-20 lg:py-28">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_120%,rgba(61,139,255,.22),transparent_60%)]" />
      <div className="cta-rings" aria-hidden><i /><i /><i /><i /></div>
      <span className="cta-wire" aria-hidden><b /></span>
      <div className="relative mx-auto max-w-[980px] px-6 text-center">
        {fact && <p className="act-fact hud"><span className="act-dot" />{fact}</p>}
        <h2 className="title-c mt-6">{title}</h2>
        {body && <p className="body-c mx-auto mt-6 max-w-[56ch] text-[16px]">{body}</p>}
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link href={href} className="btn-cham light"><span className="px" />{label}</Link>
          <a href={CONTACT.phoneHref} className="btn-cham"><span className="px" />{CONTACT.phone}</a>
        </div>
      </div>
    </Live>
  );
}

/* ------------------------------------------------------------------ */
export type Mark = 'yes' | 'part' | 'no';
export type VsRow = { label: string; us: Mark; usNote?: string; them: Mark; themNote?: string };

const MARK_LABEL: Record<Mark, string> = { yes: 'Yes', part: 'Partly', no: 'No' };
/** A mark in a soft ring: a drawn tick, a half-filled disc, or a quiet cross. */
function MarkIcon({ m }: { m: Mark }) {
  return (
    <svg viewBox="0 0 24 24" className={`vs-m vs-${m}`} role="img" aria-label={MARK_LABEL[m]}>
      <circle className="vs-ring" cx="12" cy="12" r="10.5" />
      {m === 'yes' && <path d="M7.2 12.4l3.2 3.2 6.6-6.8" pathLength={1} />}
      {m === 'part' && <path className="vs-half" d="M12 1.5a10.5 10.5 0 0 1 0 21Z" />}
      {m === 'no' && <path d="M9 9l6 6M15 9l-6 6" />}
    </svg>
  );
}

/** "[Ours] vs the usual way": one matte module; ours is a lit lane, rows settle in turn and lift under the pointer. */
export function VsTable({ us, them, rows, foot }: { us: string; them: string; rows: VsRow[]; foot?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEnter(ref, '0px 0px -15% 0px');
  // phones show one lane at a time; the two names at the top switch between them (hidden from 640px up)
  const [side, setSide] = useState<'us' | 'them'>('us');
  return (
    <div ref={ref} className="vs">
      <div className="vs-seg" role="group" aria-label="Show answers for">
        <button type="button" data-on={side === 'us' ? '1' : '0'} aria-pressed={side === 'us'} onClick={() => setSide('us')}>{us}</button>
        <button type="button" data-on={side === 'them' ? '1' : '0'} aria-pressed={side === 'them'} onClick={() => setSide('them')}>{them}</button>
      </div>
      <div className="vs-box" data-side={side} role="table" aria-label={`${us} compared with ${them}`}>
        <div className="vs-row vs-head" role="row">
          <span className="vs-l vs-k" role="columnheader">What matters</span>
          <span className="vs-c vs-us" role="columnheader"><span className="vs-pill">{us}</span></span>
          <span className="vs-c vs-them" role="columnheader"><span className="vs-name">{them}</span></span>
        </div>
        {rows.map((r, i) => (
          <div key={r.label} className="vs-row" role="row" style={css({ '--i': i })}>
            <span className="vs-l" role="rowheader">{r.label}</span>
            <span className="vs-c vs-us" role="cell"><MarkIcon m={r.us} />{r.usNote && <span>{r.usNote}</span>}</span>
            <span className="vs-c vs-them" role="cell"><MarkIcon m={r.them} />{r.themNote && <span>{r.themNote}</span>}</span>
          </div>
        ))}
      </div>
      {foot && <p className="vs-foot">{foot}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
export type Rung = { tag: string; title: string; body: string; points?: string[] };

/** Engagement tiers as a rising ladder: a wire climbs through each rung. */
export function Ladder({ rungs, aside }: { rungs: Rung[]; aside?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEnter(ref);
  const n = rungs.length;
  // a stepped wire along the top edge of each rung (rung i sits 28px higher than the one before)
  const g = 4, rw = (n * 100 - g * (n - 1)) / n;
  const wire = rungs.map((_, i) => { const x = i * (rw + g), y = 176 - i * 28; return `${i ? 'L' : 'M'}${(x + (i ? 0 : 1)).toFixed(2)},${y} H${(x + rw - 0.5).toFixed(2)}`; }).join(' ');
  return (
    <div ref={ref} className="ld">
      <svg className="ld-wire hidden md:block" viewBox={`0 0 ${n * 100} 200`} preserveAspectRatio="none" aria-hidden>
        <path d={wire} className="ld-path" vectorEffect="non-scaling-stroke" />
      </svg>
      <PhRail><div className="ld-grid" style={css({ '--n': n })}>
        {rungs.map((r, i) => (
          <div key={r.title} className="ld-rung" style={css({ '--i': i, '--lift': `${i * 28}px` })}>
            <span className="ld-node" aria-hidden><span /></span>
            <p className="hud hud-ink">{r.tag}</p>
            <h3 className="mt-4 text-[20px] font-semibold uppercase tracking-[0.02em] text-white">{r.title}</h3>
            <p className="body-c mt-4 text-[15px]">{r.body}</p>
            {r.points && (
              <ul className="mt-6 grid gap-2.5">
                {r.points.map((pt) => <li key={pt} className="ld-pt">{pt}</li>)}
              </ul>
            )}
          </div>
        ))}
      </div></PhRail>
      {aside && <div className="mt-12">{aside}</div>}
    </div>
  );
}
