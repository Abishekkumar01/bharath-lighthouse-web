'use client';
import { useCallback, useEffect, useState, type RefObject } from 'react';

/** A sideways row of equal slides that the browser scrolls and snaps itself (no drag code, so it never fights
 *  the page's own scroll). Reports which slide is centred, and writes the row's progress (0..1) to --rp on the
 *  row's parent for a progress line. `reset` changing (a new list) sends the row back to its first slide. */
export function useSnap(track: RefObject<HTMLElement | null>, n: number, reset?: unknown) {
  const [active, setActive] = useState(0);
  const stepOf = (el: HTMLElement) => {
    const a = el.children[0] as HTMLElement | undefined, b = el.children[1] as HTMLElement | undefined;
    return a && b ? b.offsetLeft - a.offsetLeft : el.clientWidth;
  };
  const go = useCallback((i: number, smooth = true) => {
    const el = track.current; if (!el) return;
    el.scrollTo({ left: Math.max(0, Math.min(n - 1, i)) * stepOf(el), behavior: smooth ? 'smooth' : 'auto' });
  }, [track, n]);

  useEffect(() => {
    const el = track.current; if (!el) return;
    el.scrollLeft = 0; setActive(0); el.parentElement?.style.setProperty('--rp', '0');
    let raf = 0;
    const read = () => {
      raf = 0;
      const step = stepOf(el), max = el.scrollWidth - el.clientWidth;
      if (step > 0) setActive(Math.max(0, Math.min(n - 1, Math.round(el.scrollLeft / step))));
      el.parentElement?.style.setProperty('--rp', (max > 0 ? Math.min(1, Math.max(0, el.scrollLeft / max)) : 0).toFixed(4));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(read); };
    el.addEventListener('scroll', on, { passive: true });
    return () => { el.removeEventListener('scroll', on); cancelAnimationFrame(raf); };
  }, [track, n, reset]);

  return { active, go };
}
