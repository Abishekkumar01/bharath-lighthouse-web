'use client';
import { useCallback, useEffect, useRef, type ReactNode } from 'react';

/* Phone-only behaviour for the card grids on /air-gapped. Both wrappers are `display: contents` from 768px up
   (styles/airgap.css), so the grid inside them lays out exactly as it does without them. */

const PHONE = '(max-width: 767px)';

/** Phones: the cards sit side by side in a rail that scrolls inside itself, with a count, a progress line
    and two buttons underneath. */
export function CardRail({ children, label }: { children: ReactNode; label: string }) {
  const host = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLElement>(null);
  const thumb = useRef<HTMLElement>(null);
  const prev = useRef<HTMLButtonElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const total = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const rail = host.current?.querySelector<HTMLElement>('.kit-cards'); if (!rail) return;
    const n = rail.children.length;
    if (total.current) total.current.textContent = String(n).padStart(2, '0');
    thumb.current?.style.setProperty('--n', String(n));
    let raf = 0, shown = -1;
    const read = () => {
      raf = 0;
      const max = rail.scrollWidth - rail.clientWidth;
      const p = max > 4 ? Math.max(0, Math.min(1, rail.scrollLeft / max)) : 0;
      thumb.current?.style.setProperty('--p', p.toFixed(4));
      const i = Math.round(p * (n - 1));
      if (i === shown) return;
      shown = i;
      if (count.current) count.current.textContent = String(i + 1).padStart(2, '0');
      if (prev.current) prev.current.disabled = i === 0;
      if (next.current) next.current.disabled = i === n - 1;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(read); };
    rail.addEventListener('scroll', onScroll, { passive: true });
    read();
    return () => { rail.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, []);

  const step = useCallback((dir: 1 | -1) => {
    const rail = host.current?.querySelector<HTMLElement>('.kit-cards'); const card = rail?.firstElementChild as HTMLElement | null;
    if (!rail || !card) return;
    const gap = parseFloat(getComputedStyle(rail).columnGap) || 0;
    rail.scrollBy({ left: dir * (card.offsetWidth + gap), behavior: 'smooth' });
  }, []);

  return (
    <div ref={host} className="agr">
      {children}
      <div className="agr-nav">
        <p className="agr-count" aria-hidden><b ref={count}>01</b><span> / </span><span ref={total}>01</span></p>
        <span className="agr-track" aria-hidden><i ref={thumb} /></span>
        <button ref={prev} type="button" className="agr-btn" aria-label={`Previous: ${label}`} onClick={() => step(-1)}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M14.5 6l-6 6 6 6" /></svg>
        </button>
        <button ref={next} type="button" className="agr-btn" aria-label={`Next: ${label}`} onClick={() => step(1)}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9.5 6l6 6-6 6" /></svg>
        </button>
      </div>
    </div>
  );
}

/** Phones: the cards become one panel of short rows, all readable at once; the row crossing the middle
    of the screen is picked out as the reader scrolls. */
export function FocusList({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current; if (!el) return;
    const mq = matchMedia(PHONE);
    let io: IntersectionObserver | null = null;
    const rows = () => Array.from(el.querySelectorAll<HTMLElement>('.kit-card'));
    const setup = () => {
      io?.disconnect(); io = null;
      const list = rows();
      list.forEach((r) => r.removeAttribute('data-on'));
      if (!mq.matches || !list.length) return;
      list[0].dataset.on = '1';
      // a zero-height band across the middle of the screen: one row at most crosses it at a time
      io = new IntersectionObserver((entries) => {
        const hit = entries.find((e) => e.isIntersecting); if (!hit) return;
        list.forEach((r) => { if (r === hit.target) r.dataset.on = '1'; else r.removeAttribute('data-on'); });
      }, { rootMargin: '-50% 0px -50% 0px', threshold: 0 });
      list.forEach((r) => io!.observe(r));
    };
    setup();
    mq.addEventListener('change', setup);
    return () => { mq.removeEventListener('change', setup); io?.disconnect(); };
  }, []);
  return <div ref={host} className="agf">{children}</div>;
}
