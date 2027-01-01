'use client';
import { useEffect, useRef } from 'react';
import { chapterOf, type Moment } from './data';
import { useSnap } from './useSnap';

/* ==================================================================
   The gallery on phones and tablets (below 1024px), in place of the
   photo sphere: one photograph at a time, whole and square to you,
   with its neighbours waiting at the edges. Swipe sideways to turn
   to the next; its caption sits underneath and a filmstrip of every
   photo runs below, lit where you are. Nothing overlaps. The row is
   the browser's own scroll-snap, so it is smooth under the thumb and
   never fights the page. It turns by itself while it is on screen and
   waits whenever it is touched. No WebGL.
   ================================================================== */

const AUTO_MS = 4600, REST_MS = 9000;
const Expand = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M14 5h5v5M19 5l-6 6M10 19H5v-5M5 19l6-6" /></svg>
);

export default function PhoneReel({ items, live, paused, onActive, onOpen }: { items: Moment[]; live: boolean; paused: boolean; onActive: (i: number) => void; onOpen: (i: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const n = items.length;
  const { active, go } = useSnap(track, n, items);
  const state = useRef({ active, paused, touched: 0 });
  state.current.active = active; state.current.paused = paused;

  useEffect(() => { if (live) onActive(active); }, [active, live, onActive]);

  // the filmstrip keeps the lit thumbnail in the middle (scrolls only itself, never the page)
  useEffect(() => {
    if (!live) return;
    const s = strip.current, t = s?.children[active] as HTMLElement | undefined;
    if (s && t) s.scrollTo({ left: t.offsetLeft - (s.clientWidth - t.offsetWidth) / 2, behavior: 'smooth' });
  }, [active, live, items]);

  // turns by itself while on screen; any touch makes it wait
  useEffect(() => {
    if (!live || n < 2) return;
    const el = box.current; if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let seen = false, since = performance.now();
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting && e.intersectionRatio > 0.5; since = performance.now(); }, { threshold: [0, 0.5, 0.9] });
    io.observe(el);
    const timer = window.setInterval(() => {
      const st = state.current, now = performance.now();
      if (!seen || document.hidden || st.paused) { since = now; return; }
      if (now - st.touched < REST_MS || now - since < AUTO_MS) return;
      since = now;
      const next = (st.active + 1) % n;
      go(next, next !== 0);
    }, 250);
    return () => { io.disconnect(); clearInterval(timer); };
  }, [live, n, go]);

  const touch = () => { state.current.touched = performance.now(); };
  const cur = items[active] ?? items[0];
  const ch = cur ? chapterOf(cur.chapter) : null;

  return (
    <div className="gp" ref={box} onPointerDown={touch} onTouchMove={touch} onKeyDown={touch}>
      <p className="gp-count tabular-nums" aria-hidden><b>{String(active + 1).padStart(2, '0')}</b> / {String(n).padStart(2, '0')}</p>
      <div className="gp-track" ref={track} role="group" aria-roledescription="carousel" aria-label="Gallery photographs">
        {items.map((m, i) => (
          <button key={m.id} type="button" className="gp-slide" data-on={i === active ? '1' : '0'} onClick={() => (i === active ? onOpen(i) : go(i))} aria-label={`Open: ${m.title}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={m.src} alt="" loading="lazy" decoding="async" width={m.w} height={m.h} draggable={false} />
            <span className="gp-expand"><Expand /></span>
          </button>
        ))}
      </div>
      {cur && ch && (
        <div className="gp-cap" key={cur.id}>
          <p className="gp-meta"><i />{[ch.label, cur.place, cur.date].filter(Boolean).join(' · ')}</p>
          <h3 className="gp-title">{cur.title}</h3>
          <p className="gp-mean">{cur.meaning}</p>
        </div>
      )}
      <div className="gp-strip" ref={strip} aria-label="All photographs">
        {items.map((m, i) => (
          <button key={m.id} type="button" className="gp-thumb" data-on={i === active ? '1' : '0'} onClick={() => go(i)} aria-label={`Show: ${m.title}`} aria-current={i === active}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={m.tile} alt="" loading="lazy" decoding="async" width={96} height={96} draggable={false} />
          </button>
        ))}
      </div>
    </div>
  );
}
