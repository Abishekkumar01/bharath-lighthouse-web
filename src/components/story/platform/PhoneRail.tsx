'use client';
import { useEffect, useRef, type ReactNode } from 'react';

/* Phones only (767px and narrower; see "phone rails" in styles/nag.css).
   A long series of cards becomes one row to swipe through: each card snaps into place, the next one peeks in
   from the right, and a small meter underneath shows where you are, with two arrows for a thumb.
   On wider screens none of this applies: the wrapper is display: contents and the meter is not rendered by CSS,
   so the desktop layout is exactly what it was.

   <RailMeter /> goes straight after the row it follows. The row is either an element with class "px-rail",
   or a wrapper with class "px-rail-in" around a grid this code does not own (the kit's card grid). */

const items = (row: Element) => Array.from(row.children).filter((c) => c.getAttribute('aria-hidden') !== 'true' && !c.hasAttribute('data-rail-skip')) as HTMLElement[];

export function RailMeter({ label = 'Swipe' }: { label?: string }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current; const prev = el?.previousElementSibling;
    if (!el || !prev) return;
    const row = (prev.classList.contains('px-rail-in') ? prev.firstElementChild : prev) as HTMLElement | null;
    if (!row) return;
    const n = items(row).length;
    const num = el.querySelector<HTMLElement>('[data-rail-n]'), thumb = el.querySelector<HTMLElement>('[data-rail-thumb]');
    const [back, fwd] = Array.from(el.querySelectorAll<HTMLButtonElement>('button'));
    el.style.setProperty('--n', String(n));
    el.querySelector<HTMLElement>('[data-rail-of]')!.textContent = String(n).padStart(2, '0');
    let max = 1, raf = 0, at = -1;
    const measure = () => { max = Math.max(1, row.scrollWidth - row.clientWidth); paint(); };
    // one write per frame while the row moves; the sizes are measured only when the row resizes, never while scrolling
    const paint = () => {
      raf = 0;
      const f = Math.min(1, Math.max(0, row.scrollLeft / max));
      if (thumb) thumb.style.transform = `translateX(${(f * (n - 1) * 100).toFixed(1)}%)`;
      const i = Math.round(f * (n - 1));
      if (i !== at) {
        at = i;
        if (num) num.textContent = String(i + 1).padStart(2, '0');
        if (back) back.disabled = i === 0;
        if (fwd) fwd.disabled = i === n - 1;
        el.dataset.moved = i > 0 ? '1' : el.dataset.moved ?? '0';
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(paint); };
    const step = (d: number) => { const list = items(row); const to = list[Math.min(n - 1, Math.max(0, at + d))]; if (to) row.scrollTo({ left: to.offsetLeft - list[0].offsetLeft, behavior: 'smooth' }); };
    const onBack = () => step(-1), onFwd = () => step(1);
    row.addEventListener('scroll', onScroll, { passive: true });
    back?.addEventListener('click', onBack); fwd?.addEventListener('click', onFwd);
    const ro = new ResizeObserver(measure); ro.observe(row);
    measure();
    return () => { row.removeEventListener('scroll', onScroll); back?.removeEventListener('click', onBack); fwd?.removeEventListener('click', onFwd); ro.disconnect(); cancelAnimationFrame(raf); };
  }, []);
  return (
    <div ref={root} className="px-meter" data-moved="0">
      <span className="px-meter-n"><b data-rail-n>01</b> / <span data-rail-of>00</span></span>
      <span className="px-meter-bar" aria-hidden><i data-rail-thumb /></span>
      <span className="px-meter-hint" aria-hidden>{label}</span>
      <button type="button" className="px-meter-btn" aria-label="Previous" data-sfx="none"><svg viewBox="0 0 16 16" aria-hidden><path d="M9.5 3.5 L5 8 l4.5 4.5" /></svg></button>
      <button type="button" className="px-meter-btn" aria-label="Next" data-sfx="none"><svg viewBox="0 0 16 16" aria-hidden><path d="M6.5 3.5 L11 8 l-4.5 4.5" /></svg></button>
    </div>
  );
}

/** Wraps a card grid this code does not own (the kit's <Cards>): on phones its grid becomes the rail. */
export function PhoneRail({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <>
      <div className="px-rail-in">{children}</div>
      <RailMeter label={label} />
    </>
  );
}
