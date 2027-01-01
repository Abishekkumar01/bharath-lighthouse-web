'use client';
import { useEffect, useRef, type ReactNode } from 'react';

/* ==================================================================
   Phone-only devices for long card series (styles: styles/pages.css,
   "Phone devices"). From 768px up both wrappers are `display: contents`
   and their extra UI is hidden, so the desktop layout is untouched.

   PhRail  the first child becomes a sideways snap rail with a peek of
           the next card; a counter and a thin bar show where you are.
   PhFold  each item becomes a compact row; tapping one opens it and
           closes the one before.
   ================================================================== */

const PHONE = '(max-width: 767px)';

export function PhRail({ children, className = '' }: { children: ReactNode; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = host.current; if (!h) return;
    const mq = matchMedia(PHONE);
    const num = h.querySelector<HTMLElement>(':scope > .ph-ui .ph-n');
    const thumb = h.querySelector<HTMLElement>(':scope > .ph-ui .ph-bar i');
    let sc: HTMLElement | null = null, raf = 0, lastN = '', lastX = '';
    const paint = () => {
      raf = 0;
      if (!sc || !num || !thumb || !mq.matches) return;
      const kids = sc.children, n = kids.length; if (!n) return;
      const max = sc.scrollWidth - sc.clientWidth;
      const p = max > 1 ? Math.min(1, Math.max(0, sc.scrollLeft / max)) : 0;
      const step = n > 1 ? (kids[1] as HTMLElement).offsetLeft - (kids[0] as HTMLElement).offsetLeft : 1;
      const i = p > 0.985 ? n - 1 : Math.min(n - 1, Math.round(sc.scrollLeft / Math.max(1, step)));
      const t = `${i + 1} / ${n}`;
      if (t !== lastN) { num.textContent = t; lastN = t; }
      const x = `translate3d(${(p * (n - 1) * 100).toFixed(1)}%, 0, 0)`;
      if (x !== lastX) { thumb.style.width = `${100 / n}%`; thumb.style.transform = x; lastX = x; }
      h.dataset.one = n < 2 || max <= 1 ? '1' : '0';
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(paint); };
    const bind = () => {
      const next = h.firstElementChild as HTMLElement | null;
      if (next === sc || !next || next.classList.contains('ph-ui')) { ask(); return; }
      sc?.removeEventListener('scroll', ask);
      sc = next; sc.addEventListener('scroll', ask, { passive: true }); ask();
    };
    bind();
    // a filtered list replaces its cards (or the whole rail): count again
    const mo = new MutationObserver(bind);
    mo.observe(h, { childList: true, subtree: true });
    mq.addEventListener('change', ask);
    addEventListener('resize', ask, { passive: true });
    return () => { mo.disconnect(); sc?.removeEventListener('scroll', ask); mq.removeEventListener('change', ask); removeEventListener('resize', ask); cancelAnimationFrame(raf); };
  }, []);
  return (
    <div ref={host} className={`ph-rail ${className}`}>
      {children}
      <div className="ph-ui" aria-hidden>
        <span className="ph-n">1</span>
        <span className="ph-bar"><i /></span>
        <span className="ph-hint">Swipe</span>
      </div>
    </div>
  );
}

export function PhFold({ children, item = '.kit-card', className = '' }: { children: ReactNode; item?: string; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = host.current; if (!h) return;
    const mq = matchMedia(PHONE);
    const all = () => Array.from(h.querySelectorAll<HTMLElement>(item));
    all().forEach((el, i) => { el.dataset.phOpen = i === 0 ? '1' : '0'; });
    h.dataset.phJs = '1';
    const on = (e: MouseEvent) => {
      if (!mq.matches) return;
      const t = e.target as HTMLElement;
      if (t.closest('a, button')) return;
      const it = t.closest<HTMLElement>(item); if (!it || !h.contains(it)) return;
      const open = it.dataset.phOpen === '1';
      all().forEach((el) => { el.dataset.phOpen = el === it && !open ? '1' : '0'; });
    };
    h.addEventListener('click', on);
    return () => h.removeEventListener('click', on);
  }, [item]);
  return <div ref={host} className={`ph-fold ${item === '.kit-card' ? 'ph-cards' : ''} ${className}`}>{children}</div>;
}
