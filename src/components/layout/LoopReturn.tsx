'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { getLenis } from '@/components/providers/SmoothScroll';
import { audio } from '@/lib/audio';
import { MARK_B, MARK_DOTS, MARK_EXTENT } from '@/lib/logoData';
import { useApp } from '@/lib/store';

/* ==================================================================
   Return to the beginning.
   At the end of a page, keep scrolling: the lighthouse ring charges
   dot by dot. When it is full, the page is drawn up into darkness
   behind a line of light, the film rewinds under the cover, and the
   ring opens again on the first frame — the same mark, the same
   rings, where the story began.
   ================================================================== */

type Reason = 'pull' | 'logo' | 'button';
let trigger: ((r: Reason) => void) | null = null;
/** Ask the page to return to its beginning (home: the film's first frame). */
export function requestReturn(reason: Reason = 'button') { trigger?.(reason); }

const E = MARK_EXTENT + 0.05;
// dots ordered by angle so the ring charges clockwise from the top
const RING = MARK_DOTS.map(([x, y, r]) => ({ x, y, r, a: (Math.atan2(x, -y) + Math.PI * 2) % (Math.PI * 2) })).sort((p, q) => p.a - q.a);

function Ring({ className, withB }: { className?: string; withB?: boolean }) {
  return (
    <svg viewBox={`${-E} ${-E} ${2 * E} ${2 * E}`} className={className} aria-hidden>
      <g className="lr-dots">
        {RING.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} style={{ ['--a' as string]: (d.a / (Math.PI * 2)).toFixed(4) }} />)}
      </g>
      <circle className="lr-disc" cx={0} cy={0} r={1} />
      {withB && <path className="lr-b" d={MARK_B} fillRule="evenodd" />}
    </svg>
  );
}

export default function LoopReturn() {
  const pathname = usePathname();
  const isHome = pathname === '/';
  const entered = useApp((s) => s.entered);
  const hint = useRef<HTMLDivElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const state = useRef({ p: 0, last: 0, busy: false, raf: 0 });
  const homeRef = useRef(isHome); homeRef.current = isHome;
  const enteredRef = useRef(entered); enteredRef.current = entered;

  useEffect(() => {
    const s = state.current;
    const atEnd = () => {
      const l = getLenis();
      if (l) return l.limit > 40 && l.scroll >= l.limit - 3;
      return innerHeight + scrollY >= document.documentElement.scrollHeight - 3;
    };
    const blocked = () => s.busy || document.documentElement.style.overflow === 'hidden' || (homeRef.current && !enteredRef.current) || !!document.querySelector('[data-lightbox-open]');

    const paint = () => {
      const el = hint.current; if (!el) return;
      el.style.setProperty('--p', s.p.toFixed(4));
      el.dataset.on = s.p > 0.015 ? '1' : '0';
      const f = document.querySelector<HTMLElement>('footer');
      if (f) f.style.transform = s.p > 0.001 ? `translate3d(0, ${(-s.p * 34).toFixed(1)}px, 0)` : '';
    };
    const loop = () => {
      s.raf = 0;
      const idle = performance.now() - s.last;
      if (idle > 220 && !s.busy) s.p = Math.max(0, s.p - (idle > 600 ? 0.035 : 0.012));
      paint();
      if (s.p > 0 && !s.busy) s.raf = requestAnimationFrame(loop);
    };
    const kick = () => { if (!s.raf) s.raf = requestAnimationFrame(loop); };
    const add = (amount: number) => {
      if (blocked() || !atEnd()) { if (s.p > 0) kick(); return; }
      s.p = Math.min(1, s.p + amount); s.last = performance.now();
      if (s.p >= 1) { go('pull'); return; }
      kick();
    };

    const onWheel = (e: WheelEvent) => { if (e.deltaY > 0) add((e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY) / 1500); };
    let ty = 0;
    const onTouchStart = (e: TouchEvent) => { ty = e.touches[0].clientY; };
    const onTouchMove = (e: TouchEvent) => { const y = e.touches[0].clientY; const d = ty - y; ty = y; if (d > 0) add(d / 520); };
    const onKey = (e: KeyboardEvent) => { if (['ArrowDown', 'PageDown', ' ', 'End'].includes(e.key)) add(0.14); };

    /** the transition itself */
    const go = (reason: Reason) => {
      if (s.busy) return;
      s.busy = true;
      const v = veil.current; const l = getLenis();
      if (!v) { s.busy = false; return; }
      audio.unlock();
      l?.stop();
      v.dataset.phase = 'lift';
      v.style.setProperty('--iris', '0');
      const T = { lift: 820, hold: 620, open: 1300 };
      setTimeout(() => {
        // under cover: rewind to the first frame
        v.dataset.phase = 'hold';
        s.p = 0; paint();
        if (l) l.scrollTo(0, { immediate: true, force: true }); else scrollTo(0, 0);
        setTimeout(() => {
          v.dataset.phase = 'open';
          const t0 = performance.now();
          const step = () => {
            const k = Math.min(1, (performance.now() - t0) / T.open);
            const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
            v.style.setProperty('--iris', e.toFixed(4));
            if (k < 1) requestAnimationFrame(step);
            else { v.dataset.phase = 'idle'; v.style.setProperty('--iris', '0'); setTimeout(() => { l?.start(); s.busy = false; }, 350); }
          };
          requestAnimationFrame(step);
        }, T.hold);
      }, T.lift);
      void reason;
    };
    trigger = go;

    addEventListener('wheel', onWheel, { passive: true });
    addEventListener('touchstart', onTouchStart, { passive: true });
    addEventListener('touchmove', onTouchMove, { passive: true });
    addEventListener('keydown', onKey);
    return () => {
      trigger = null;
      cancelAnimationFrame(s.raf); s.raf = 0;
      removeEventListener('wheel', onWheel);
      removeEventListener('touchstart', onTouchStart);
      removeEventListener('touchmove', onTouchMove);
      removeEventListener('keydown', onKey);
    };
  }, []);

  // a new page starts uncharged
  useEffect(() => { state.current.p = 0; hint.current?.style.setProperty('--p', '0'); if (hint.current) hint.current.dataset.on = '0'; }, [pathname]);

  return (
    <>
      {/* charge indicator: appears only while you pull past the end */}
      <div ref={hint} className="lr-hint" data-on="0" aria-hidden>
        <Ring className="lr-hint-ring" />
        <p className="hud lr-hint-text"><span className="hud-ink">Keep scrolling</span> · {isHome ? 'return to the beginning' : 'back to the top'}</p>
      </div>
      {/* the veil that carries the page back to its first frame */}
      <div ref={veil} className="lr-veil" data-phase="idle" aria-hidden>
        <div className="lr-sheet" />
        <div className="lr-edge" />
        <div className="lr-centre">
          <Ring className="lr-veil-ring" withB />
          <p className="hud lr-veil-text">{isHome ? 'Back to the beginning' : 'Back to the top'}</p>
        </div>
      </div>
    </>
  );
}
