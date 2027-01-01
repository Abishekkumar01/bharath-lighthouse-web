import Link from 'next/link';
import { Fragment, type CSSProperties, type ReactNode } from 'react';
import { CountUp, HeroMedia, Live, PageProgress, Reveal, SignalLine, SubNavSpy } from './Motion';
import { splitWords } from './split';
import { CardWires, Mark, type CompareMark } from './wires';

import { CONTACT } from '@/content/site';

export { CardWires, Mark, type CompareMark };
export { StoryIndex } from './Motion';

/* ==================================================================
   Inner-page kit. Calm, crafted surfaces: rounded cards with soft
   depth, pill buttons, sentence-case card titles, plain eyebrows, and
   section tones (base / graphite / slate / light) that give long pages
   relief without hard seams. Motion stays: lines rise in, figures count
   up, steps light in order. No HUD brackets, rulers, scan lines or
   card-to-card wires. (Engine: ./Motion.tsx, styles: styles/story.css)
   ================================================================== */

export type Crumb = { label: string; href?: string };
const v = (o: Record<string, string | number>) => o as CSSProperties;

/** Eyebrow: a short plain label above a title, with an optional small number. */
export function Eyebrow({ n, children, className, style }: { n?: string; children: ReactNode; className?: string; style?: CSSProperties }) {
  return <p className={`eyebrow flex ${className ?? ''}`} style={style}>{n && <span className="eb-n">{n}</span>}<span>{children}</span></p>;
}

/**
 * Page hero. `image` is the full-bleed backdrop (optional when an `aside` carries the visual);
 * `aside` puts a live product diagram on the right of the copy (stacked below it on mobile).
 */
export function PageHero({ eyebrow, title, lede, image, alt = '', crumbs, position, frame, children, aside }: { eyebrow: string; title: ReactNode; lede?: ReactNode; image?: string; alt?: string; crumbs: Crumb[]; position?: string; frame?: string; children?: ReactNode; aside?: ReactNode }) {
  const t = splitWords(title);
  return (
    <section className={`kit-hero relative isolate flex min-h-[92svh] items-end overflow-hidden ${aside ? 'has-aside' : ''}`}>
      {image ? <HeroMedia src={image} alt={alt} position={position} frame={frame} /> : <div className="kit-hero-field absolute inset-0" aria-hidden />}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(var(--bg-rgb),.55)_0%,rgba(var(--bg-rgb),.1)_35%,rgba(var(--bg-rgb),.55)_68%,var(--bg)_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_100%,rgba(var(--bg-rgb),0),rgba(var(--bg-rgb),.55)_80%)]" />
      {aside && <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(var(--bg-rgb),.72)_0%,rgba(var(--bg-rgb),.25)_55%,rgba(var(--bg-rgb),.55)_100%)]" />}
      <div className={`relative mx-auto w-full max-w-[1520px] px-6 pb-[11vh] pt-40 lg:px-16 ${aside ? 'grid items-end gap-14 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-center lg:gap-16' : ''}`}>
        <Reveal className="kit-hero-copy">
          <nav aria-label="Breadcrumb" className="kit-crumbs ln flex flex-wrap items-center gap-2" style={v({ '--i': 0 })}>
            <Link href="/">Home</Link>
            {crumbs.map((c) => (
              <span key={c.label} className="flex items-center gap-2">
                <span className="kc-sep" aria-hidden>/</span>
                {c.href ? <Link href={c.href}>{c.label}</Link> : <span className="kc-here">{c.label}</span>}
              </span>
            ))}
          </nav>
          <Eyebrow className="ln mt-9" style={v({ '--i': 1 })}>{eyebrow}</Eyebrow>
          <h1 className="title-xl kit-words mt-5 max-w-[17ch]" style={v({ '--wd': '260ms' })}>{t.node}</h1>
          {lede && <p className="lede ln mt-7 max-w-[60ch]" style={v({ '--i': 3 })}>{lede}</p>}
          {children && <div className="ln mt-10 flex flex-wrap gap-3" style={v({ '--i': 4 })}>{children}</div>}
        </Reveal>
        {aside && <Live delay={500} className="kit-hero-aside relative">{aside}</Live>}
      </div>
      <SignalLine />
    </section>
  );
}

export function SubNav({ items }: { items: { id: string; label: string }[] }) {
  return (
    <div className="kit-subnav sticky top-0 z-30">
      <div className="mx-auto flex max-w-[1520px] gap-8 overflow-x-auto px-6 lg:px-16 [scrollbar-width:none]">
        {items.map((it, i) => (
          <a key={it.id} href={`#${it.id}`} data-subnav={it.id} data-on={i === 0 ? '1' : '0'} className="subnav-link">
            {it.label}
          </a>
        ))}
      </div>
      <PageProgress className="kit-subnav-prog"><i /></PageProgress>
      <SubNavSpy ids={items.map((i) => i.id)} />
    </div>
  );
}

/** Section surface. `tone` sets the backdrop; without it long pages alternate graphite and slate on their own (CSS).
 *  'lift' is a lifted slate-navy band; 'light' is a soft cool-grey sheet, at most once a page and only for a dense
 *  card grid. Both blend in and out of the base through graded seams. 'pearl' is retired and renders as 'lift'. */
export type Tone = 'base' | 'graphite' | 'slate' | 'steel' | 'lift' | 'light' | 'pearl';
// 'light' no longer means a white sheet: it is a raised grey stone panel (styles/story.css, tone-stone)
const toneClass = (t?: Tone) => (!t ? '' : t === 'pearl' ? 'tone-lift' : t === 'light' ? 'tone-stone' : `tone-${t}`);

export function Section({ id, n, eyebrow, title, intro, children, className, tight, tone }: { id?: string; n?: string; eyebrow?: string; title?: ReactNode; intro?: ReactNode; children?: ReactNode; className?: string; tight?: boolean; tone?: Tone }) {
  const t = title ? splitWords(title) : null;
  return (
    <section id={id} data-tone={tone} className={`kit-sec relative isolate scroll-mt-16 ${toneClass(tone)} ${tight ? 'py-10 lg:py-14' : 'py-14 lg:py-20'} ${className ?? ''}`}>
      <div className="mx-auto max-w-[1520px] px-6 lg:px-16">
        {(eyebrow || title) && (
          <Reveal className={`grid gap-6 lg:gap-16 ${intro ? 'lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]' : ''}`}>
            <div>
              {eyebrow && (
                <p className="eyebrow flex ln kit-eyebrow" style={v({ '--i': 0 })}>
                  <span className="sig-node" data-sig-node aria-hidden><i /></span>
                  {n && <span className="eb-n">{n}</span>}<span>{eyebrow}</span>
                </p>
              )}
              {t && <h2 className={`title-c kit-words mt-5 ${intro ? '' : 'max-w-[24ch]'}`} style={v({ '--wd': '90ms' })}>{t.node}</h2>}
            </div>
            {intro && <div className="body-c ln self-end text-[16px] lg:text-[17px]" style={v({ '--i': 2 })}>{intro}</div>}
          </Reveal>
        )}
        {children && <div className={eyebrow || title ? 'mt-10 lg:mt-12' : ''}>{children}</div>}
      </div>
    </section>
  );
}

export type Card = { n?: string; title: string; body: ReactNode; tag?: string; href?: string };

/* Mixed sizes so a grid reads as a composed layout, not a spreadsheet: spans on a 12-column grid (xl). */
const BENTO: Record<number, number[]> = { 4: [7, 5, 5, 7], 5: [7, 5, 4, 4, 4], 7: [7, 5, 4, 4, 4, 6, 6] };
const SPAN: Record<number, string> = { 4: 'xl:col-span-4', 5: 'xl:col-span-5', 6: 'xl:col-span-6', 7: 'xl:col-span-7', 12: 'xl:col-span-12' };

export function Cards({ items, cols = 3 }: { items: Card[]; cols?: 2 | 3 | 4 }) {
  const bento = BENTO[items.length] && !(cols === 4 && items.length > 5) ? BENTO[items.length] : null;
  const grid = bento ? 'md:grid-cols-2 xl:grid-cols-12' : cols === 4 ? 'md:grid-cols-2 xl:grid-cols-4' : cols === 2 ? 'md:grid-cols-2' : 'md:grid-cols-2 xl:grid-cols-3';
  return (
    <Live reveal={false} progress={[0.95, 0.55]} fx className={`kit-cards grid gap-4 lg:gap-5 ${grid}`} style={v({ '--n': items.length })}>
      {items.map((c, i) => {
        const wide = bento ? bento[i] >= 7 : false;
        const inner = (
          <>
            <div className="flex items-center justify-between gap-4">
              <span className="kc-num">{c.n ?? String(i + 1).padStart(2, '0')}</span>
              {c.tag && <span className="kc-tag">{c.tag}</span>}
            </div>
            <h3 className="kc-title mt-5 lg:mt-6">{c.title}</h3>
            <div className={`body-c mt-2.5 text-[15px] ${wide ? 'max-w-[46ch]' : ''}`}>{c.body}</div>
            {c.href && <span className="kc-more mt-5">Learn more <span className="arrow">→</span></span>}
          </>
        );
        const span = bento ? `${SPAN[bento[i]]} ${items.length % 2 && i === items.length - 1 ? 'md:col-span-2' : ''}` : '';
        return (
          <Reveal key={c.title} delay={(i % 4) * 70} className={`card kit-card group ${i === 0 && items.length > 2 ? 'is-lead' : ''} ${span}`} style={v({ '--i': i })}>
            {c.href ? <Link href={c.href} className="relative z-[1] flex h-full flex-col p-6 lg:p-7">{inner}</Link> : <div className="relative z-[1] flex h-full flex-col p-6 lg:p-7">{inner}</div>}
          </Reveal>
        );
      })}
    </Live>
  );
}

export type Stat = { v: string; l: string; tag?: string };
export function Stats({ items }: { items: Stat[] }) {
  return (
    <Live reveal={false} progress={[0.95, 0.6]} className={`kit-stats grid gap-y-10 sm:grid-cols-2 ${items.length >= 4 ? 'xl:grid-cols-4' : items.length === 3 ? 'xl:grid-cols-3' : ''}`} style={v({ '--n': items.length })}>
      {items.map((s, i) => (
        <Reveal key={s.l} delay={i * 80} className="kit-stat relative px-1 py-2 sm:px-8" style={v({ '--i': i })}>
          <span className="kst-line" aria-hidden />
          <p className="kst-v tabular-nums"><CountUp value={s.v} /></p>
          <p className="body-c mt-3 max-w-[30ch] text-[15px]">{s.l}</p>
          {s.tag && <p className="kst-tag mt-5">{s.tag}</p>}
        </Reveal>
      ))}
    </Live>
  );
}

export function Steps({ items }: { items: { title: string; body: ReactNode }[] }) {
  return (
    <Live as="ol" reveal={false} progress={[0.88, 0.42]} className="kit-steps relative grid gap-8 lg:grid-flow-col lg:auto-cols-fr lg:gap-8" style={v({ '--n': items.length })}>
      <span className="ks-track" aria-hidden><i className="ks-fill" /><b className="ks-head" /></span>
      {items.map((s, i) => (
        <Reveal as="li" key={s.title} delay={i * 90} className="kit-step relative" style={v({ '--i': i })}>
          <span className="ks-node relative z-10 block" aria-hidden><span /></span>
          <div className="ks-copy">
            <p className="kc-num mt-6">Step {String(i + 1).padStart(2, '0')}</p>
            <h3 className="kc-title mt-3 !text-[19px]">{s.title}</h3>
            <div className="body-c mt-3 text-[15px]">{s.body}</div>
          </div>
        </Reveal>
      ))}
    </Live>
  );
}

/** Stacked architecture layers, top to bottom, joined by live connectors. */
export function Layers({ items }: { items: { tag: string; title: string; parts: string[] }[] }) {
  return (
    <Live reveal={false} progress={[0.9, 0.4]} className="kit-layers grid" style={v({ '--n': items.length })}>
      {items.map((l, i) => (
        <Fragment key={l.tag}>
          {i > 0 && <span className="kl-link" style={v({ '--w': `${100 - i * 3}%`, '--i': i })} aria-hidden><i /><i /><i /></span>}
          <Reveal delay={i * 60} className="layer kit-layer grid items-center gap-6 px-6 py-6 lg:grid-cols-[120px_minmax(0,1.1fr)_minmax(0,2fr)] lg:px-10" style={v({ '--w': `${100 - i * 3}%`, '--i': i })}>
            <span className="kc-num flex items-center gap-3"><span className="kl-node" aria-hidden /><span>{l.tag}</span></span>
            <h3 className="kc-title !text-[18px]">{l.title}</h3>
            <p className="flex flex-wrap gap-x-5 gap-y-2 text-[14px] text-ink-2">{l.parts.map((p) => <span key={p} className="flex items-center gap-2"><span className="kl-dot" aria-hidden />{p}</span>)}</p>
          </Reveal>
        </Fragment>
      ))}
    </Live>
  );
}

/** Image + copy feature row: the image is uncovered by a scan line, then drifts with the scroll. */
export function Feature({ image, alt, eyebrow, title, children, flip }: { image: string; alt: string; eyebrow: string; title: ReactNode; children: ReactNode; flip?: boolean }) {
  return (
    <div className={`grid items-center gap-12 lg:grid-cols-2 lg:gap-20 ${flip ? 'lg:[&>*:first-child]:order-2' : ''}`}>
      <Live progress={[1, 0]} className="media-frame kit-media relative aspect-[16/10] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt={alt} loading="lazy" className="kit-par h-full w-full object-cover" />
        <span className="mf-cover" aria-hidden />
      </Live>
      <Reveal>
        <Eyebrow className="ln" style={v({ '--i': 0 })}>{eyebrow}</Eyebrow>
        <h3 className="title-c ln mt-5 !text-[clamp(24px,2.2vw,36px)]" style={v({ '--i': 1 })}>{title}</h3>
        <div className="body-c ln mt-6 grid gap-4 text-[16px]" style={v({ '--i': 2 })}>{children}</div>
      </Reveal>
    </div>
  );
}

/** A statement that lights word by word as it is read. */
export function Quote({ children, by }: { children: ReactNode; by?: string }) {
  const q = splitWords(children, 'fade');
  return (
    <Live progress={[0.86, 0.42]} className="kit-quote mx-auto max-w-[1100px] py-6 text-center" style={v({ '--wn': q.count })}>
      <p className="title-c ln !normal-case !font-medium !tracking-[-0.01em] !text-[clamp(26px,3vw,48px)]" style={v({ '--i': 0 })}>
        <span className="text-[var(--ice)]">“</span>{q.node}<span className="text-[var(--ice)]">”</span>
      </p>
      {by && <p className="eyebrow ln mt-8 flex items-center justify-center gap-3" style={v({ '--i': 1 })}><span className="kq-rule" aria-hidden />{by}<span className="kq-rule r" aria-hidden /></p>}
    </Live>
  );
}

export const CLIENTS = [
  { src: '/media/clients/bescom.jpg', name: 'BESCOM' },
  { src: '/media/clients/kssidc.jpg', name: 'KSSIDC' },
  { src: '/media/clients/cnnl.jpg', name: 'Cauvery Neeravari Nigam Limited' },
  { src: '/media/clients/msme.jpg', name: 'Ministry of MSME, Government of India' },
  { src: '/media/clients/indian-air-force.jpg', name: 'Indian Air Force' },
  { src: '/media/clients/iti.jpg', name: 'ITI Limited' },
  { src: '/media/clients/ins.jpg', name: 'Indian Institute of Science' },
];
export const PRESS = [
  { src: '/media/press/the-hindu.jpg', name: 'The Hindu' },
  { src: '/media/press/Deccan_Chronicle.jpg', name: 'Deccan Chronicle' },
  { src: '/media/press/ie.jpg', name: 'The New Indian Express' },
  { src: '/media/press/hansindia.jpg', name: 'The Hans India' },
  { src: '/media/press/the-poineer.jpg', name: 'The Pioneer' },
];

/** Logos glide past in one continuous line; it pauses on hover and while off screen. */
/** Keeps only a logo's artwork (opacity from how dark each pixel is), so a logo drawn on white sits cleanly on any tone. */
export function LogoFilter() {
  return (
    <svg width="0" height="0" className="pointer-events-none absolute" aria-hidden focusable="false">
      <filter id="blh-logo-alpha" colorInterpolationFilters="sRGB">
        <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -0.2765 -0.9298 -0.0939 0 1.15" result="m" />
        <feComposite in="m" in2="SourceGraphic" operator="in" />
      </filter>
    </svg>
  );
}

export function LogoStrip({ logos, label }: { logos: { src: string; name: string }[]; label: string }) {
  const copies = Math.max(2, Math.ceil(1700 / (Math.max(1, logos.length) * 240)) + 1);
  return (
    <Live progress={[1, 0]}>
      <LogoFilter />
      <p className="eyebrow ln justify-center text-center" style={v({ '--i': 0 })}>{label}</p>
      <div className="ln kit-marquee mt-4" style={v({ '--i': 1 })}>
        <ul className="km-track" style={v({ '--c': copies })}>
          {Array.from({ length: copies }).flatMap((_, k) => logos.map((l) => (
            <li key={`${k}-${l.name}`} aria-hidden={k > 0 ? true : undefined} className="km-cell flex h-24 items-center justify-center px-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={l.src} alt={k > 0 ? '' : l.name} title={l.name} loading="lazy" className="logo-mono max-h-20 max-w-[150px] object-contain" />
            </li>
          )))}
        </ul>
      </div>
    </Live>
  );
}

/** Closing band. `cta` sets the main button (default "Talk to us" → /contact): name it after the page's job. */
export function CtaBand({ title = 'Tell us where your department loses the most time', body = 'We start with three to five high-impact use cases and measure each one, so you see results before anything scales.', cta, eyebrow = 'Start where it matters most' }: { title?: ReactNode; body?: ReactNode; cta?: { href: string; label: string }; eyebrow?: string }) {
  return (
    <Live as="section" reveal={false} progress={[1, 0]} className="kit-cta relative overflow-hidden py-20 lg:py-28">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_120%,rgba(61,139,255,.22),transparent_60%)]" />
      <div className="cta-rings" aria-hidden><i /><i /><i /></div>
      <Reveal className="relative mx-auto max-w-[980px] px-6 text-center">
        <Eyebrow className="ln justify-center" style={v({ '--i': 0 })}>{eyebrow}</Eyebrow>
        <h2 className="title-c ln mt-6" style={v({ '--i': 1 })}>{title}</h2>
        <p className="body-c ln mx-auto mt-6 max-w-[56ch] text-[16px]" style={v({ '--i': 2 })}>{body}</p>
        <div className="ln mt-10 flex flex-wrap justify-center gap-3" style={v({ '--i': 3 })}>
          <Link href={cta?.href ?? '/contact'} className="btn-cham light"><span className="px" />{cta?.label ?? 'Talk to us'}</Link>
          <a href={CONTACT.phoneHref} className="btn-cham no-arrow"><span className="px" />{CONTACT.phone}</a>
        </div>
      </Reveal>
    </Live>
  );
}

export function Btn({ href, children, light }: { href: string; children: ReactNode; light?: boolean }) {
  return <Link href={href} className={`btn-cham ${light ? 'light' : ''}`}><span className="px" />{children}</Link>;
}

/** "Related" links at the foot of a page: keeps every page one click from its neighbours. */
export function Related({ items }: { items: { href: string; label: string; desc: string }[] }) {
  return (
    <Section eyebrow="Continue" title="Explore further" tight>
      <Live reveal={false} progress={[0.95, 0.6]} fx className={`kit-cards grid gap-4 lg:gap-5 ${items.length === 4 ? 'sm:grid-cols-2 xl:grid-cols-4' : 'md:grid-cols-3'}`} style={v({ '--n': items.length })}>
        {items.map((r, i) => (
          <Reveal key={r.href} delay={i * 80} className="card kit-card group" style={v({ '--i': i })}>
            <Link href={r.href} className="relative z-[1] flex h-full flex-col justify-between gap-6 p-6 lg:p-7">
              <span className="kc-title">{r.label}</span>
              <span className="flex items-end justify-between gap-6"><span className="body-c text-[15px]">{r.desc}</span><span className="kc-go" aria-hidden><span className="arrow">→</span></span></span>
            </Link>
          </Reveal>
        ))}
      </Live>
    </Section>
  );
}

/** A small "status" note shown beneath figures that are targets or vendor claims. */
export function Note({ children }: { children: ReactNode }) {
  return <p className="kit-note mt-6">{children}</p>;
}

/* ==================================================================
   Product-page blocks (problem → proof → solution → choose → trust → act)
   ================================================================== */

export type CompareRow = { label: string; cells: (CompareMark | [CompareMark, string])[]; note?: string };
const cell = (c: CompareMark | [CompareMark, string]) => (Array.isArray(c) ? { m: c[0], t: c[1] } : { m: c, t: '' });

/**
 * "Ours vs the usual way" table. `cols` are the compared options (the first is usually ours);
 * each row gives one mark per column, optionally with a short note: ['partial', 'Manual export'].
 * Rows slide in, marks draw, and the highlighted column's rail draws down with the scroll.
 */
export function Compare({ cols, rows, highlight = 0, score = true, label = 'What you get' }: { cols: string[]; rows: CompareRow[]; highlight?: number; score?: boolean; label?: string }) {
  const n = cols.length;
  const yes = cols.map((_, c) => rows.filter((r) => cell(r.cells[c] ?? 'no').m === 'yes').length);
  const head = (
    <div className="cm-row cm-head" role="row">
      <span className="cm-cell cm-k hud" role="columnheader">{label}</span>
      {cols.map((c, i) => (
        <span key={c} role="columnheader" className={`cm-cell cm-col ${i === highlight ? 'hl' : ''}`}>
          {i === highlight && <span className="cm-cap" aria-hidden />}
          <span className="cm-colname">{c}</span>
        </span>
      ))}
    </div>
  );
  return (
    <Live reveal={false} progress={[0.9, 0.35]} className="kit-cmp" style={v({ '--cc': n, '--rn': rows.length })}>
      <div role="table" aria-label={`${cols.join(' compared with ')}`}>
        <Reveal className="cm-rowwrap">{head}</Reveal>
        {rows.map((r, ri) => (
          <Live key={r.label} delay={ri * 70} className="cm-rowwrap" style={v({ '--ri': ri })}>
            <div className="cm-row" role="row">
              <span className="cm-cell cm-k" role="rowheader">
                <span className="cm-label">{r.label}</span>
                {r.note && <span className="cm-note">{r.note}</span>}
              </span>
              {cols.map((c, ci) => {
                const { m, t } = cell(r.cells[ci] ?? 'no');
                return (
                  <span key={c} role="cell" className={`cm-cell cm-v ${ci === highlight ? 'hl' : ''}`} style={v({ '--md': `${ci * 140}ms` })}>
                    <Mark m={m} />
                    {t && <span className="cm-t">{t}</span>}
                  </span>
                );
              })}
            </div>
          </Live>
        ))}
        {score && (
          <Reveal delay={rows.length * 70} className="cm-rowwrap">
            <div className="cm-row cm-foot" role="row">
              <span className="cm-cell cm-k hud" role="rowheader">Fully covered</span>
              {cols.map((c, i) => (
                <span key={c} role="cell" className={`cm-cell cm-col ${i === highlight ? 'hl' : ''}`}>
                  <span className="cm-score"><CountUp value={String(yes[i])} /><span className="text-muted">/{rows.length}</span></span>
                </span>
              ))}
            </div>
          </Reveal>
        )}
      </div>
    </Live>
  );
}

export type FaqItem = { q: string; a: ReactNode };
const plain = (n: ReactNode): string | null => (typeof n === 'string' ? n : null);

/**
 * Numbered accordion of the buyer's questions. Native <details> (keyboard and screen-reader
 * friendly; one open at a time per `name` group), smooth open/close, FAQPage structured data
 * when every answer is plain text. With eyebrow/title, a sticky heading sits on the left.
 */
export function Faq({ items, eyebrow, title, intro, name = 'kit-faq' }: { items: FaqItem[]; eyebrow?: string; title?: ReactNode; intro?: ReactNode; name?: string }) {
  const head = eyebrow || title;
  const t = title ? splitWords(title) : null;
  const ld = items.every((i) => plain(i.a)) ? {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: items.map((i) => ({ '@type': 'Question', name: i.q, acceptedAnswer: { '@type': 'Answer', text: plain(i.a) } })),
  } : null;
  return (
    <div className={`kit-faq grid gap-10 ${head ? 'lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16' : ''}`}>
      {head && (
        <Reveal className="lg:sticky lg:top-28 lg:self-start">
          {eyebrow && <Eyebrow className="ln" style={v({ '--i': 0 })}>{eyebrow}</Eyebrow>}
          {t && <h3 className="title-c kit-words mt-5 !text-[clamp(26px,2.4vw,38px)]" style={v({ '--wd': '90ms' })}>{t.node}</h3>}
          {intro && <div className="body-c ln mt-6 max-w-[42ch] text-[16px]" style={v({ '--i': 2 })}>{intro}</div>}
          <p className="kit-note ln mt-8 flex items-center gap-3" style={v({ '--i': 3 })}><span className="kf-pip" aria-hidden />{items.length} questions</p>
        </Reveal>
      )}
      <Live reveal={false} progress={[0.92, 0.5]} className="kf-list" style={v({ '--n': items.length })}>
        {items.map((it, i) => (
          <Live key={it.q} delay={(i % 8) * 60} className="kf-item" style={v({ '--i': i })}>
            <details name={name} className="kf-d">
              <summary className="kf-q">
                <span className="kf-n" aria-hidden>{String(i + 1).padStart(2, '0')}</span>
                <span className="kf-qt">{it.q}</span>
                <span className="kf-ic" aria-hidden />
              </summary>
              <div className="kf-a body-c">{it.a}</div>
            </details>
          </Live>
        ))}
      </Live>
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />}
    </div>
  );
}

export type Tier = { name: string; desc: ReactNode; tag?: string; meta?: string; points?: string[]; cta?: { href: string; label: string }; recommended?: boolean };

/**
 * 2–4 engagement stages (Start → Scale → Run) as cards that light in order with the scroll.
 * `recommended` adds a badge and a soft blue wash.
 */
export function Tiers({ items, badge = 'Recommended' }: { items: Tier[]; badge?: string }) {
  const n = items.length;
  const grid = n >= 4 ? 'md:grid-cols-2 xl:grid-cols-4' : n === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2';
  return (
    <Live reveal={false} progress={[0.9, 0.45]} fx className={`kit-tiers relative grid gap-4 lg:gap-5 ${grid}`} style={v({ '--n': n })}>
      {items.map((t, i) => (
        <Live key={t.name} delay={i * 110} className={`card kit-card kit-tier group ${t.recommended ? 'is-rec' : ''}`} style={v({ '--i': i })}>
          {t.recommended && <span className="kt-badge">{badge}</span>}
          <div className="relative z-[1] flex h-full flex-col p-7 pt-9 lg:p-9 lg:pt-11">
            <p className="kc-num">{t.tag ?? `Stage ${String(i + 1).padStart(2, '0')}`}</p>
            <h3 className="kc-title mt-5 !text-[23px]">{t.name}</h3>
            {t.meta && <p className="kit-note mt-3 !mt-3">{t.meta}</p>}
            <div className="body-c mt-5 text-[15px]">{t.desc}</div>
            {t.points && t.points.length > 0 && (
              <ul className="kt-points mt-8 grid gap-3 pt-7">
                {t.points.map((p, k) => (
                  <li key={p} className="flex items-start gap-3 text-[14.5px] leading-snug text-ink-2" style={v({ '--md': `${300 + k * 90}ms` })}><Mark m="yes" className="mt-[1px] shrink-0" />{p}</li>
                ))}
              </ul>
            )}
            {t.cta && <span className="mt-auto pt-10"><Link href={t.cta.href} className={`btn-cham ${t.recommended ? 'light' : ''}`}><span className="px" />{t.cta.label}</Link></span>}
          </div>
        </Live>
      ))}
    </Live>
  );
}
