'use client';
import { useEffect, useRef } from 'react';
import { useApp } from '@/lib/store';
import { audio } from '@/lib/audio';

/* A small tag that rides beside the pointer on the opening screen until sound is on: "Click to enable sound".
   The first click anywhere turns the sound on (browsers only allow audio after a click) and the tag goes.
   It steps aside over links and buttons, and once the visitor has scrolled past the opening.
   Pointer devices only; one rAF loop that sleeps when the pointer is still. */
export default function SoundHint() {
  const on = useApp((s) => s.soundOn);
  const entered = useApp((s) => s.entered);
  const setSound = useApp((s) => s.setSound);
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const tag = el.current;
    if (on || !entered || !tag || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    let x = -200, y = -200, tx = -200, ty = -200, raf = 0, shown = false, last = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - (last || now)) / 1000) || 0.016; last = now;
      // locked to the pointer: the pointer's own point is the marker, the words sit right beside it
      const k = 1 - Math.exp(-dt * 60);
      tx += (x - tx) * k; ty += (y - ty) * k;
      // the small square sits exactly under the pointer (so the click lands on it); the words run to its right,
      // or to its left near the right edge of the screen
      const flip = tx + tag.offsetWidth > innerWidth - 8;
      if (flip !== (tag.dataset.flip === '1')) tag.dataset.flip = flip ? '1' : '';
      tag.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
      if (Math.abs(x - tx) + Math.abs(y - ty) > 0.1) raf = requestAnimationFrame(tick); else { raf = 0; last = 0; }
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      x = e.clientX; y = e.clientY;
      if (!shown) { shown = true; tx = x; ty = y; }
      const over = !!(e.target as Element | null)?.closest?.('a, button, [role="button"], input, textarea, select, [data-cursor]');
      const show = !over && scrollY < innerHeight * 0.9;
      tag.dataset.on = show ? '1' : '';

      if (!raf) raf = requestAnimationFrame(tick);
    };
    const scroll = () => { if (scrollY >= innerHeight * 0.9) tag.dataset.on = ''; };
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      // the sound switch has its own handler; everything else turns the sound on
      if ((e.target as Element | null)?.closest?.('[data-sound="toggle"]')) return;
      tag.dataset.on = '';
      setSound(true); void audio.enable();
    };
    addEventListener('pointermove', move, { passive: true });
    addEventListener('scroll', scroll, { passive: true });
    addEventListener('pointerdown', down);
    return () => { removeEventListener('pointermove', move); removeEventListener('scroll', scroll); removeEventListener('pointerdown', down); cancelAnimationFrame(raf); };
  }, [on, entered, setSound]);

  if (on) return null;
  return (
    <div ref={el} className="snd-hint" aria-hidden>
      <i /><span>Click to enable sound</span>
    </div>
  );
}
