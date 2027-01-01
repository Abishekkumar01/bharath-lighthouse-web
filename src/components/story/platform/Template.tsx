'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { audio } from '@/lib/audio';
import { RailMeter } from './PhoneRail';

/* Product-page parts for the Platform pages: proof strip, numbered capabilities, a comparison
   with the usual way, engagement plans and buyer questions. Each one wires itself up as it
   enters the screen and keeps a quiet pulse running afterwards. */

function useIn<T extends HTMLElement>(threshold = 0.2) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold, rootMargin: '0px 0px -6% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, seen] as const;
}

export type Proof = { v: string; l: string; tag: string };
export function ProofStrip({ items, note }: { items: Proof[]; note?: string }) {
  const [ref, seen] = useIn<HTMLDivElement>(0.3);
  return (
    <div ref={ref} className="pt-proof relative z-[1]" data-in={seen ? '1' : '0'}>
      <div className="mx-auto max-w-[1520px] px-6 lg:px-16">
        <div className="pt-proof-grid" style={{ ['--n' as string]: items.length }}>
          <span className="pt-proof-wire" aria-hidden><b /></span>
          {items.map((p, i) => (
            <div key={p.l} className="pt-proof-item" style={{ ['--i' as string]: i }}>
              <span className="pt-node" aria-hidden />
              <p className="pt-proof-v">{p.v}</p>
              <p className="pt-proof-l">{p.l}</p>
              <p className="hud pt-proof-t">{p.tag}</p>
            </div>
          ))}
        </div>
        {note && <p className="hud pt-proof-note">{note}</p>}
      </div>
    </div>
  );
}

export type Capability = { title: string; body: string; outcome: string };
export function Capabilities({ items }: { items: Capability[] }) {
  const [ref, seen] = useIn<HTMLOListElement>(0.12);
  return (
    <>
    <ol ref={ref} className="pt-caps px-rail" data-in={seen ? '1' : '0'}>
      {items.map((c, i) => (
        <li key={c.title} className="pt-cap" style={{ ['--i' as string]: i, ['--dx' as string]: i % 3 === 0 ? '-48px' : i % 3 === 2 ? '48px' : '0px' }} onMouseEnter={() => audio.hover()}>
          <span className="pt-cap-trace" aria-hidden />
          <span className="pt-node" aria-hidden />
          <p className="hud pt-cap-n">{String(i + 1).padStart(2, '0')}</p>
          <h3 className="pt-cap-h">{c.title}</h3>
          <p className="pt-cap-b">{c.body}</p>
          <p className="pt-cap-o"><span aria-hidden>→</span>{c.outcome}</p>
        </li>
      ))}
    </ol>
    <RailMeter />
    </>
  );
}

export type Mark = 'yes' | 'part' | 'no';
function MarkIcon({ m }: { m: Mark }) {
  const label = m === 'yes' ? 'Yes' : m === 'part' ? 'Partly' : 'No';
  return (
    <span className={`pt-mark pt-mark-${m}`} role="img" aria-label={label}>
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
        <circle cx="12" cy="12" r="10" pathLength={1} className="pt-mark-ring" />
        {m === 'yes' && <path d="M7.4 12.4l3 3 6.2-6.6" pathLength={1} className="pt-mark-ink" />}
        {m === 'part' && <path d="M7.5 12h9" pathLength={1} className="pt-mark-ink" />}
        {m === 'no' && <path d="M8.6 8.6l6.8 6.8M15.4 8.6l-6.8 6.8" pathLength={1} className="pt-mark-ink" />}
      </svg>
    </span>
  );
}
export type CompareRow = { k: string; ours: Mark; usual: Mark };
export function Compare({ ours, usual, rows }: { ours: string; usual: string; rows: CompareRow[] }) {
  const [ref, seen] = useIn<HTMLDivElement>(0.2);
  return (
    <div ref={ref} className="pt-cmp" data-in={seen ? '1' : '0'} role="table" aria-label={`${ours} compared with ${usual}`}>
      <div className="pt-cmp-row pt-cmp-head" role="row">
        <span role="columnheader" className="hud">What matters</span>
        <span role="columnheader" className="hud pt-cmp-ours">{ours}</span>
        <span role="columnheader" className="hud">{usual}</span>
      </div>
      {rows.map((r, i) => (
        <div key={r.k} className="pt-cmp-row" role="row" style={{ ['--i' as string]: i }}>
          <span role="cell" className="pt-cmp-k">{r.k}</span>
          <span role="cell" className="pt-cmp-ours"><MarkIcon m={r.ours} /></span>
          <span role="cell"><MarkIcon m={r.usual} /></span>
        </div>
      ))}
      <span className="pt-cmp-frame" aria-hidden />
    </div>
  );
}

export type Tier = { tag: string; name: string; body: string; points: string[] };
export function Tiers({ items, note }: { items: Tier[]; note?: string }) {
  const [ref, seen] = useIn<HTMLDivElement>(0.2);
  return (
    <div ref={ref} className="pt-tiers" data-in={seen ? '1' : '0'}>
      <span className="pt-tiers-wire" aria-hidden><b /></span>
      <div className="pt-tiers-grid px-rail">
        {items.map((t, i) => (
          <article key={t.name} className="pt-tier" style={{ ['--i' as string]: i }} onMouseEnter={() => audio.hover()}>
            <span className="pt-node pt-tier-node" aria-hidden />
            <p className="hud hud-ink">{t.tag}</p>
            <h3 className="pt-tier-h">{t.name}</h3>
            <p className="pt-tier-b">{t.body}</p>
            <ul>{t.points.map((p) => <li key={p}>{p}</li>)}</ul>
          </article>
        ))}
      </div>
      <RailMeter />
      {note && <p className="hud pt-tiers-note">{note}</p>}
    </div>
  );
}

export type Qa = { q: string; a: string };
export function Faq({ items }: { items: Qa[] }) {
  const [open, setOpen] = useState<number>(0);
  const [ref, seen] = useIn<HTMLOListElement>(0.12);
  return (
    <ol ref={ref} className="pt-faq" data-in={seen ? '1' : '0'}>
      {items.map((it, i) => {
        const on = open === i;
        return (
          <li key={it.q} className="pt-qa" data-open={on ? '1' : '0'} style={{ ['--i' as string]: i }}>
            <button type="button" className="pt-qa-q" aria-expanded={on} onClick={() => { setOpen(on ? -1 : i); if (on) audio.close(); else audio.open(); }}>
              <span className="hud tabular-nums">{String(i + 1).padStart(2, '0')}</span>
              <span className="pt-qa-text">{it.q}</span>
              <span className="pt-qa-plus" aria-hidden />
            </button>
            <div className="pt-qa-a" role="region"><div><p>{it.a}</p></div></div>
          </li>
        );
      })}
    </ol>
  );
}

/** A small framed caption used between parts. */
export function Fine({ children }: { children: ReactNode }) {
  return <p className="hud mt-8 text-[10px] text-[var(--muted)]">{children}</p>;
}
