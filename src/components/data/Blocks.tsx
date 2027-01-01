import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { Live, Reveal } from '@/components/page/Motion';
import { CONTACT } from '@/content/site';
import { RailMeter } from '@/components/story/platform/PhoneRail';

/* Section blocks for the data product pages: every block is part of a
   circuit (a spine, a wire, a node), never a loose box. */

const v = (o: Record<string, string | number>) => o as CSSProperties;

/* ---------------- the pathway: how a question travels today ----------------
   One continuous line of light runs through four small scenes, left to right. Each scene is the friction
   its card describes, drawn in the line itself: it loops round a dial (waiting for a report), splits into
   the separate systems and joins again, queues at one narrow gate (the small IT team), or forks into two
   reports that disagree. Each scene lights as it scrolls into view (--rp from <Live progress>), so the
   light walks the path; on desktop the four sit edge to edge and the line is unbroken. */
export type PathArt = 'wait' | 'systems' | 'bottleneck' | 'fork' | 'chart' | 'broken';
const ART_DEFAULT: PathArt[] = ['wait', 'systems', 'bottleneck', 'fork'];
const SYS = ['ERP', 'MIS', 'Billing', 'Portals', 'e-Office'];

function Lit({ d }: { d: string }) {
  return (
    <>
      <path d={d} pathLength={1} className="dt-pw-base" />
      <path d={d} pathLength={1} className="dt-pw-lit" />
      <path d={d} pathLength={1} className="dt-pw-head" />
    </>
  );
}

function Art({ kind }: { kind: PathArt }) {
  switch (kind) {
    case 'wait': {
      const ticks = Array.from({ length: 12 }, (_, k) => {
        const a = (k / 12) * Math.PI * 2 - Math.PI / 2;
        return <path key={k} d={`M${(150 + Math.cos(a) * 42).toFixed(1)},${(80 + Math.sin(a) * 42).toFixed(1)} L${(150 + Math.cos(a) * 47).toFixed(1)},${(80 + Math.sin(a) * 47).toFixed(1)}`} className="dt-pw-tick" style={v({ '--k': k })} />;
      });
      return (
        <>
          <circle cx={150} cy={80} r={62} className="dt-pw-halo" />
          {ticks}
          <Lit d="M0,80 C52,80 84,114 150,114 A34,34 0 1 1 150,46 A34,34 0 1 1 150,114 C216,114 248,80 300,80" />
          <path d="M150,80 V60" className="dt-pw-hand short" />
          <path d="M150,80 V52" className="dt-pw-hand long" />
          <circle cx={150} cy={80} r={2.6} className="dt-pw-pin" />
          <text x={150} y={160} textAnchor="middle" className="dt-pw-cap">Request · queue · report</text>
        </>
      );
    }
    case 'systems':
      return (
        <>
          <circle cx={150} cy={80} r={66} className="dt-pw-halo" />
          {SYS.map((_, i) => { const y = 22 + i * 29; return <Lit key={i} d={`M0,80 C58,80 72,${y} 116,${y} H184 C228,${y} 242,80 300,80`} />; })}
          {SYS.map((l, i) => {
            const y = 22 + i * 29;
            return (
              <g key={l} className="dt-pw-sys" style={v({ '--k': i })}>
                <rect x={116} y={y - 10} width={68} height={20} rx={6} className="dt-pw-box" />
                <rect x={116} y={y - 10} width={68} height={20} rx={6} className="dt-pw-box on" />
                <text x={150} y={y + 3.5} textAnchor="middle" className="dt-pw-lab">{l}</text>
              </g>
            );
          })}
        </>
      );
    case 'bottleneck':
      return (
        <>
          <circle cx={170} cy={80} r={58} className="dt-pw-halo" />
          <path d="M40,26 C120,26 148,70 172,72 H198" className="dt-pw-wall" />
          <path d="M40,134 C120,134 148,90 172,88 H198" className="dt-pw-wall" />
          <Lit d="M0,80 H300" />
          {[[70, 50], [92, 104], [104, 64], [120, 96], [128, 58], [140, 88], [56, 82], [84, 72], [112, 80]].map(([x, y], k) => (
            <circle key={k} cx={x} cy={y} r={3.2} className="dt-pw-q" style={v({ '--k': k })} />
          ))}
          <circle cx={176} cy={80} r={3.4} className="dt-pw-pass" />
          <text x={185} y={112} textAnchor="middle" className="dt-pw-cap">One small IT team</text>
        </>
      );
    case 'fork':
      return (
        <>
          <circle cx={200} cy={80} r={62} className="dt-pw-halo" />
          <Lit d="M0,80 C60,80 92,80 120,80 C152,80 160,46 194,46" />
          <Lit d="M0,80 C60,80 92,80 120,80 C152,80 160,114 194,114" />
          {[[26, 'Report A', 62], [94, 'Report B', 44]].map(([y, l, w]) => (
            <g key={l as string} className="dt-pw-doc">
              <rect x={194} y={y as number} width={92} height={40} rx={7} className="dt-pw-box" />
              <rect x={194} y={y as number} width={92} height={40} rx={7} className="dt-pw-box on" />
              <text x={206} y={(y as number) + 15} className="dt-pw-lab l">{l}</text>
              <rect x={206} y={(y as number) + 23} width={w as number} height={5} rx={2.5} className="dt-pw-bar" />
            </g>
          ))}
          <text x={240} y={86} textAnchor="middle" className="dt-pw-ne">≠</text>
        </>
      );
    case 'chart':
      return (
        <>
          <circle cx={190} cy={70} r={60} className="dt-pw-halo" />
          <path d="M26,132 H284" className="dt-pw-wall" />
          <Lit d="M0,80 L36,96 L70,88 L104,100 L140,92 L172,96 L196,46 L228,56 L262,50 L300,80" />
          <circle cx={196} cy={46} r={3.4} className="dt-pw-pin" />
          <g className="dt-pw-ask">
            <circle cx={222} cy={24} r={11} className="dt-pw-box on" />
            <text x={222} y={28.5} textAnchor="middle" className="dt-pw-lab q">?</text>
          </g>
          <text x={150} y={158} textAnchor="middle" className="dt-pw-cap">What moved · not why</text>
        </>
      );
    case 'broken':
      return (
        <>
          <circle cx={150} cy={80} r={58} className="dt-pw-halo" />
          <Lit d="M0,80 H150" />
          <path d="M162,80 H186 M198,80 H214" className="dt-pw-gap" />
          <path d="M226,80 H300" className="dt-pw-base" />
          <circle cx={150} cy={80} r={8} className="dt-pw-box on" />
          <circle cx={150} cy={80} r={3} className="dt-pw-pin" />
          <circle cx={238} cy={80} r={8} className="dt-pw-box" />
          <text x={150} y={110} textAnchor="middle" className="dt-pw-lab">Risk seen</text>
          <text x={238} y={110} textAnchor="middle" className="dt-pw-lab dim">No owner</text>
        </>
      );
  }
}

export function Spine({ items }: { items: { tag: string; title: string; body: string; art?: PathArt }[] }) {
  return (
    <>
    <ol className="dt-pw px-rail">
      {items.map((it, i) => (
        <Live as="li" key={it.title} reveal={false} progress={[0.885 - i * 0.034, 0.75 - i * 0.034]} className="dt-pw-st" style={v({ '--i': i })}>
          <svg viewBox="0 0 300 170" className="dt-pw-svg" aria-hidden>
            <defs><radialGradient id="dt-pw-glow"><stop offset="0" stopColor="#3d8bff" stopOpacity=".26" /><stop offset="1" stopColor="#3d8bff" stopOpacity="0" /></radialGradient></defs>
            <Art kind={it.art ?? ART_DEFAULT[i % ART_DEFAULT.length]} />
          </svg>
          <div className="dt-pw-txt">
            <p className="hud flex items-center gap-2"><span className="hud-ink">{String(i + 1).padStart(2, '0')}</span><span className="dt-pw-sep" aria-hidden />{it.tag}</p>
            <h3 className="dt-pw-title">{it.title}</h3>
            <p className="body-c dt-pw-body">{it.body}</p>
          </div>
        </Live>
      ))}
    </ol>
    <RailMeter />
    </>
  );
}

/* ---------------- "ours vs the usual way" ---------------- */
export type Cell = 'yes' | 'part' | 'no' | { t: string };
function Mark({ c }: { c: Cell }) {
  if (typeof c === 'object') return <span className="dt-cmp-txt">{c.t}</span>;
  const label = c === 'yes' ? 'Yes' : c === 'part' ? 'Partly' : 'No';
  return (
    <span className={`dt-mk ${c}`} role="img" aria-label={label}>
      <svg viewBox="0 0 16 16" aria-hidden>
        {c === 'yes' && <><circle cx="8" cy="8" r="7" className="dt-mk-d" /><path d="M5 8.2 l2 2 l4-4.4" className="dt-mk-t" /></>}
        {c === 'part' && <><circle cx="8" cy="8" r="6.5" className="dt-mk-o" /><path d="M8 1.5 A6.5 6.5 0 0 0 8 14.5 Z" className="dt-mk-h" /></>}
        {c === 'no' && <path d="M5 8 L11 8" className="dt-mk-x" />}
      </svg>
    </span>
  );
}
export function Compare({ cols, rows }: { cols: string[]; rows: { label: string; cells: Cell[] }[] }) {
  return (
    <Live reveal={false} progress={[0.9, 0.35]} className="dt-cmp-wrap">
      <div className="dt-cmp" role="table" aria-label={`${cols[0]} compared with ${cols.slice(1).join(' and ')}`} style={v({ '--c': cols.length })}>
        <div className="dt-cmp-row head" role="row">
          <span role="columnheader" className="hud">What matters</span>
          {cols.map((c, i) => <span key={c} role="columnheader" className={`dt-cmp-h ${i === 0 ? 'ours' : ''}`}>{i === 0 && <i className="dt-cmp-badge">Bharath Lighthouse</i>}{c}</span>)}
        </div>
        {rows.map((r, i) => (
          <Live key={r.label} className="dt-cmp-row" delay={i * 70} style={v({ '--i': i })}>
            <span role="rowheader" className="dt-cmp-l">{r.label}</span>
            {r.cells.map((c, k) => <span key={k} role="cell" className={`dt-cmp-c ${k === 0 ? 'ours' : ''}`}><Mark c={c} /></span>)}
          </Live>
        ))}
      </div>
      <p className="hud mt-5 flex flex-wrap gap-5 !text-[10px]"><span className="flex items-center gap-2"><Mark c="yes" /> Yes</span><span className="flex items-center gap-2"><Mark c="part" /> Partly</span><span className="flex items-center gap-2"><Mark c="no" /> No</span></p>
    </Live>
  );
}

/* ---------------- Start → Scale → Run ---------------- */
function Cluster({ n }: { n: number }) {
  const pts = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2; return n === 1 ? [40, 40] : [40 + Math.cos(a) * 26, 40 + Math.sin(a) * 26]; });
  return (
    <svg viewBox="0 0 80 80" className="dt-cluster" aria-hidden>
      {n > 1 && <circle cx={40} cy={40} r={26} className="dt-ring-orbit" />}
      {n > 1 && pts.map(([x, y], i) => <path key={i} d={`M40,40 L${x.toFixed(1)},${y.toFixed(1)}`} className="dt-spoke" />)}
      {pts.map(([x, y], i) => <circle key={`c${i}`} cx={x} cy={y} r={n === 1 ? 7 : 3.6} className="dt-sat" style={v({ '--k': i })} />)}
      {n > 1 && <circle cx={40} cy={40} r={6.5} className="dt-core" />}
    </svg>
  );
}
export function Tiers({ items }: { items: { k: string; title: string; body: string; parts: string[]; nodes: number }[] }) {
  return (
    <>
    <Live reveal={false} progress={[0.9, 0.4]} className="dt-tiers px-rail relative grid gap-px border border-[var(--line)] bg-[var(--line)] lg:grid-cols-3">
      <span className="dt-tiers-wire" aria-hidden><i /></span>
      {items.map((t, i) => (
        <Reveal key={t.k} delay={i * 110} className="dt-tier card">
          <div className="flex items-start justify-between gap-6">
            <div>
              <p><span className="cl-plan-k">{t.k}</span></p>
              <h3 className="mt-5 text-[21px] font-semibold uppercase leading-tight tracking-[0.02em]">{t.title}</h3>
            </div>
            <Cluster n={t.nodes} />
          </div>
          <p className="body-c mt-5 !text-[15px]">{t.body}</p>
          <ul className="mt-6 grid gap-2">
            {t.parts.map((p) => <li key={p} className="flex items-center gap-3 text-[14px] text-ink-2"><span className="h-1.5 w-1.5 rounded-full bg-[var(--ice)]" />{p}</li>)}
          </ul>
        </Reveal>
      ))}
    </Live>
    <RailMeter />
    </>
  );
}

/* ---------------- where it is already used ---------------- */
export function UsedIn({ items }: { items: { where: string; flow: [string, string, string]; body: string; tag: string }[] }) {
  return (
    <div className="grid gap-px border border-[var(--line)] bg-[var(--line)] lg:grid-cols-2">
      {items.map((it, i) => (
        <Live key={it.where} delay={i * 100} className="dt-used card">
          <div className="flex items-center justify-between gap-4">
            <p className="hud hud-ink" data-scramble>{it.where}</p>
            <span className="hud !text-[10px] border border-[var(--line-2)] px-2 py-1">{it.tag}</span>
          </div>
          <div className="dt-flow3 mt-6" aria-label={it.flow.join(' to ')}>
            {it.flow.map((f, k) => (
              <span key={f} className="dt-f3" style={v({ '--k': k })}>
                <span className="dt-f3-node"><i /></span>
                <span className="dt-f3-t">{f}</span>
                {k < 2 && <span className="dt-f3-wire" aria-hidden><b /></span>}
              </span>
            ))}
          </div>
          <p className="body-c mt-6 !text-[15px]">{it.body}</p>
        </Live>
      ))}
    </div>
  );
}

/* ---------------- closing call to action (page-specific verb) ---------------- */
export function DataCta({ eyebrow, title, body, cta, href = '/contact' }: { eyebrow: string; title: ReactNode; body: ReactNode; cta: string; href?: string }) {
  return (
    <Live as="section" reveal={false} progress={[1, 0]} className="kit-cta relative overflow-hidden border-t border-[var(--line)] py-20 lg:py-28">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_120%,rgba(61,139,255,.22),transparent_60%)]" />
      <div className="cta-rings" aria-hidden><i /><i /><i /><i /></div>
      <span className="cta-wire" aria-hidden><b /></span>
      <Reveal className="relative mx-auto max-w-[980px] px-6 text-center">
        <p className="hud ln" style={v({ '--i': 0 })}><span className="hud-ink" data-scramble>{eyebrow}</span></p>
        <h2 className="title-c ln mt-6" style={v({ '--i': 1 })}>{title}</h2>
        <p className="body-c ln mx-auto mt-6 max-w-[56ch] text-[16px]" style={v({ '--i': 2 })}>{body}</p>
        <div className="ln mt-10 flex flex-wrap justify-center gap-3" style={v({ '--i': 3 })}>
          <Link href={href} className="btn-cham light"><span className="px" />{cta}</Link>
          <a href={CONTACT.phoneHref} className="btn-cham"><span className="px" />{CONTACT.phone}</a>
        </div>
      </Reveal>
    </Live>
  );
}

/* ---------------- neighbours (four across) ---------------- */
export function Neighbours({ items }: { items: { href: string; label: string; desc: string }[] }) {
  return (
    <section className="kit-sec dt-neigh relative pb-12 pt-8 lg:pb-16 lg:pt-10">
      <div className="mx-auto max-w-[1520px] px-6 lg:px-16">
        <Reveal>
          <p className="hud ln kit-eyebrow" style={v({ '--i': 0 })}><span className="sig-node" data-sig-node aria-hidden><i /></span><span data-scramble>Continue</span></p>
          <h2 className="title-c ln mt-5" style={v({ '--i': 1 })}>Works with the rest of the platform</h2>
        </Reveal>
        <Live reveal={false} progress={[0.95, 0.6]} fx className="kit-cards mt-8 grid gap-px border border-[var(--line)] bg-[var(--line)] md:grid-cols-2 xl:grid-cols-4" style={v({ '--n': items.length })}>
          {items.map((r, i) => (
            <Reveal key={r.href} delay={i * 80} className="card kit-card group" style={v({ '--i': i })}>
              <span className="kc-trace kc-t" aria-hidden><i /><b /></span>
              <span className="kc-node" aria-hidden />
              <span className="kc-beam" aria-hidden />
              <Link href={r.href} className="relative z-[1] flex h-full flex-col justify-between gap-6 p-6 lg:p-7">
                <span className="text-[18px] font-semibold uppercase tracking-[0.02em]">{r.label}</span>
                <span className="flex items-end justify-between gap-6"><span className="body-c text-[15px]">{r.desc}</span><span className="arrow text-xl text-[var(--ice)]">→</span></span>
              </Link>
            </Reveal>
          ))}
        </Live>
      </div>
    </section>
  );
}
