'use client';
import { useEffect, useRef, type ReactNode } from 'react';

/** One listener for a grid of panels: the panel under the pointer gets --mx/--my, so its soft light follows. */
export default function HoverLight({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    let raf = 0, card: HTMLElement | null = null, cx = 0, cy = 0;
    const paint = () => { raf = 0; if (card) { card.style.setProperty('--mx', `${cx}px`); card.style.setProperty('--my', `${cy}px`); } };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const c = (e.target as HTMLElement).closest<HTMLElement>('[data-light]');
      if (!c || !el.contains(c)) return;
      const r = c.getBoundingClientRect();
      card = c; cx = e.clientX - r.left; cy = e.clientY - r.top;
      if (!raf) raf = requestAnimationFrame(paint);
    };
    el.addEventListener('pointermove', move, { passive: true });
    return () => { cancelAnimationFrame(raf); el.removeEventListener('pointermove', move); };
  }, []);
  return <div ref={ref} className={className}>{children}</div>;
}
