'use client';
import { useEffect, useRef } from 'react';

const INTERACTIVE = 'a, button, [role="button"], [role="tab"], [role="slider"], summary, label, select, [data-cursor], input[type="range"], input[type="checkbox"], input[type="radio"], input[type="submit"]';
const TEXT = 'input:not([type="range"]):not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]), textarea, [contenteditable="true"]';

/**
 * A guiding light for the pointer: a small bright point, and a soft ring that follows it a moment behind,
 * like a lamp's halo. Over anything you can click the ring opens and the point settles into it; pressing draws
 * it in. Text fields keep the normal text cursor. Only on devices with a fine pointer that can hover.
 * Transform-only, one rAF loop that sleeps whenever the pointer is still.
 */
export default function Cursor() {
  const root = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const ring = useRef<HTMLSpanElement>(null);
  const glow = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const mq = matchMedia('(hover: hover) and (pointer: fine)');
    if (!mq.matches || !root.current) return;
    const html = document.documentElement;
    html.classList.add('has-cursor');
    const el = root.current;
    let x = -100, y = -100, rx = -100, ry = -100, s = 1, sTarget = 1, raf = 0, last = performance.now();
    let hover = false, down = false, text = false, shown = false;

    const apply = () => {
      if (dot.current) dot.current.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${hover ? 0.55 : down ? 0.8 : 1})`;
      const t = `translate3d(${rx}px, ${ry}px, 0) scale(${s})`;
      if (ring.current) ring.current.style.transform = t;
      if (glow.current) glow.current.style.transform = t;
    };
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      // critically damped follow, frame-rate independent
      const k = 1 - Math.exp(-dt * 16);
      rx += (x - rx) * k; ry += (y - ry) * k;
      s += (sTarget - s) * (1 - Math.exp(-dt * 14));
      apply();
      if (Math.abs(x - rx) + Math.abs(y - ry) > 0.08 || Math.abs(sTarget - s) > 0.002) raf = requestAnimationFrame(tick);
      else raf = 0;
    };
    const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    const setState = () => {
      sTarget = text ? 0.4 : hover ? (down ? 1.35 : 1.7) : down ? 0.78 : 1;
      el.dataset.hover = hover ? '1' : '';
      el.dataset.text = text ? '1' : '';
      el.dataset.down = down ? '1' : '';
      wake();
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      x = e.clientX; y = e.clientY;
      if (!shown) { shown = true; rx = x; ry = y; el.dataset.on = '1'; }
      const tgt = e.target as Element | null;
      const isText = !!tgt?.closest?.(TEXT);
      const isHover = !isText && !!tgt?.closest?.(INTERACTIVE);
      if (isText !== text || isHover !== hover) { text = isText; hover = isHover; setState(); }
      wake();
    };
    const onDown = () => { down = true; setState(); };
    const onUp = () => { down = false; setState(); };
    const onLeave = (e: PointerEvent) => { if (!e.relatedTarget) { shown = false; el.dataset.on = ''; } };
    const onBlur = () => { shown = false; el.dataset.on = ''; };

    addEventListener('pointermove', onMove, { passive: true });
    addEventListener('pointerdown', onDown, { passive: true });
    addEventListener('pointerup', onUp, { passive: true });
    document.addEventListener('pointerout', onLeave, { passive: true });
    addEventListener('blur', onBlur);
    return () => {
      cancelAnimationFrame(raf);
      html.classList.remove('has-cursor');
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerdown', onDown);
      removeEventListener('pointerup', onUp);
      document.removeEventListener('pointerout', onLeave);
      removeEventListener('blur', onBlur);
    };
  }, []);

  return (
    <div ref={root} className="cur" aria-hidden="true">
      <span ref={glow} className="cur-glow" />
      <span ref={ring} className="cur-ring" />
      <span ref={dot} className="cur-dot" />
    </div>
  );
}
