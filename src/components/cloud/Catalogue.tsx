'use client';
import Link from 'next/link';
import { useMemo, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from 'react';
import { getLenis } from '@/components/providers/SmoothScroll';
import { PhRail } from '@/components/story/pages/Phone';
import { BOILERPLATES, CATEGORIES, KIT_PARTS, USES, rentHref, tierOf, type Boilerplate, type Category } from './data';

/* ==================================================================
   The boilerplate catalogue, selector-style:
   category tabs → boilerplate cards → the chosen one's detail
   (what it does as a flow, what ships with it, compute for each use).
   ================================================================== */

const v = (o: Record<string, string | number>) => o as CSSProperties;
const catLabel = (c: Category) => CATEGORIES.find((k) => k.id === c)!.label;
const num = (b: Boilerplate) => String(BOILERPLATES.indexOf(b) + 1).padStart(2, '0');

function Flow({ b }: { b: Boilerplate }) {
  return (
    <div className="cl-flow" aria-label={`${b.flow[0]}, then ${b.flow[1]}, then ${b.flow[2]}`}>
      <svg viewBox="0 0 420 96" className="cl-flow-svg" aria-hidden>
        <path d="M70 40H170" className="cl-flow-wire" />
        <path d="M250 40H350" className="cl-flow-wire" />
        <path d="M70 40H170" pathLength={1} className="cl-flow-pulse" />
        <path d="M250 40H350" pathLength={1} className="cl-flow-pulse d2" />
        {/* input: stacked sheets */}
        <g transform="translate(40 40)" className="cl-flow-node">
          <rect x="-22" y="-18" width="36" height="30" className="ghost" />
          <rect x="-18" y="-14" width="36" height="30" />
          <path d="M-12 -6h22M-12 0h22M-12 6h14" className="ink" />
        </g>
        {/* model: a chip with a turning ring */}
        <g transform="translate(210 40)" className="cl-flow-node core">
          <circle r="30" className="orbit" />
          <rect x="-18" y="-18" width="36" height="36" />
          <path d="M-18 -8h-8M-18 0h-8M-18 8h-8M18 -8h8M18 0h8M18 8h8M-8 -18v-8M0 -18v-8M8 -18v-8M-8 18v8M0 18v8M8 18v8" className="pins" />
          <rect x="-7" y="-7" width="14" height="14" className="die" />
        </g>
        {/* output: a signal */}
        <g transform="translate(380 40)" className="cl-flow-node">
          <circle r="18" />
          <circle r="7" className="dot" />
          <circle r="18" className="ping" />
        </g>
      </svg>
      <div className="cl-flow-labels">
        {b.flow.map((f, i) => <span key={f} style={v({ '--i': i })}>{f}</span>)}
      </div>
    </div>
  );
}

function Detail({ b }: { b: Boilerplate }) {
  const t = tierOf(b.tier);
  return (
    <div className="cl-detail panel" key={b.id}>
      <span className="cl-detail-line" aria-hidden />
      <div className="flex items-center justify-between gap-4">
        <p className="hud"><span className="hud-ink">{num(b)}</span> · {catLabel(b.cat)}</p>
        <a href="#compute" className="hud cl-chip" title="Typical compute for training">{t.short} · {t.size}</a>
      </div>
      <h3 className="cl-detail-title">{b.title}</h3>
      <p className="body-c mt-3 text-[15px]">{b.body}</p>

      <Flow b={b} />

      <p className="hud mt-7">What you get</p>
      <ul className="cl-parts mt-3">
        {KIT_PARTS.map((p, i) => (
          <li key={p.k} style={v({ '--i': i })} title={p.d}>
            <span className="cl-tick" aria-hidden />
            <span>{p.k}</span>
          </li>
        ))}
      </ul>

      <table className="cl-config mt-7">
        <thead><tr><th>Use</th><th>Compute</th><th>Rate</th></tr></thead>
        <tbody>
          {USES.map((u, i) => {
            const ti = tierOf(b.config[i]);
            return (
              <tr key={u} style={v({ '--i': i })}>
                <td>{u}</td>
                <td><span className="cl-size">{ti.size}</span>{ti.name}</td>
                <td className="text-ink-2">On request</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="mt-8 flex flex-wrap gap-3">
        <a href={rentHref(`Rent: ${b.title}`)} className="btn-cham light"><span className="px" />Rent this boilerplate</a>
        <Link href="/contact" className="btn-cham"><span className="px" />Talk to an architect</Link>
      </div>
    </div>
  );
}

export default function Catalogue() {
  const [cat, setCat] = useState<Category | 'all'>('all');
  const [sel, setSel] = useState('slm');
  const panel = useRef<HTMLDivElement>(null);
  const list = useMemo(() => BOILERPLATES.filter((b) => cat === 'all' || b.cat === cat), [cat]);
  const chosen = BOILERPLATES.find((b) => b.id === sel)!;

  const pickCat = (c: Category | 'all') => {
    setCat(c);
    const first = BOILERPLATES.find((b) => c === 'all' || b.cat === c);
    if (first && c !== 'all' && chosen.cat !== c) setSel(first.id);
  };
  const pick = (id: string) => {
    setSel(id);
    // phones: the detail sits right under the rail, so the page only moves when the detail is not yet in view
    if (innerWidth < 768 && panel.current && panel.current.getBoundingClientRect().top < innerHeight * 0.62) return;
    if (innerWidth < 1024 && panel.current) {
      const l = getLenis();
      if (l) l.scrollTo(panel.current, { offset: -72 }); else panel.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // the card under the pointer gets --mx/--my, so its soft light and border glint follow the cursor
  const glow = (e: RPointerEvent<HTMLDivElement>) => {
    const c = (e.target as HTMLElement).closest<HTMLElement>('.cl-card'); if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(0)}px`);
    c.style.setProperty('--my', `${(e.clientY - r.top).toFixed(0)}px`);
  };

  return (
    <div className="cl-cat">
      <div className="cl-tabs" role="tablist" aria-label="Boilerplate categories">
        {CATEGORIES.map((c) => {
          const n = c.id === 'all' ? BOILERPLATES.length : BOILERPLATES.filter((b) => b.cat === c.id).length;
          return (
            <button key={c.id} role="tab" aria-selected={cat === c.id} data-on={cat === c.id ? '1' : '0'} className="cl-tab" onClick={() => pickCat(c.id)}>
              {c.label}<span className="cl-tab-n">{String(n).padStart(2, '0')}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-10">
        <PhRail><div className="cl-grid" key={cat} onPointerMove={glow}>
          {list.map((b, i) => {
            const t = tierOf(b.tier);
            const on = b.id === sel;
            return (
              <button key={b.id} onClick={() => pick(b.id)} data-on={on ? '1' : '0'} aria-pressed={on} className="cl-card" style={v({ '--i': i })}>
                <span className="cl-card-top">
                  <span className="cl-card-num">{num(b)}</span>
                  <span className="cl-card-cat">{catLabel(b.cat)}</span>
                </span>
                <span className="cl-card-title">{b.title}</span>
                <span className="cl-card-body">{b.body}</span>
                <span className="cl-card-foot">
                  <span className="cl-card-meta">Trains on <b>{t.short}</b></span>
                  <span className="cl-card-go">{on ? 'Selected' : 'Details'}<span className="cl-card-arrow" aria-hidden>{on ? '✓' : '→'}</span></span>
                </span>
              </button>
            );
          })}
        </div></PhRail>
        <div ref={panel} className="cl-detail-wrap">
          <Detail b={chosen} />
        </div>
      </div>
    </div>
  );
}
