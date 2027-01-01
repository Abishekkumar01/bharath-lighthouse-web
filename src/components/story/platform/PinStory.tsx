'use client';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { audio } from '@/lib/audio';

export type PinStep = { title: string; body: string };

/** Style for an element whose motion runs while scroll progress moves from a to b. */
export const k = (a: number, b: number): CSSProperties => ({ ['--a' as string]: a, ['--b' as string]: b }) as CSSProperties;

/** A pinned storyline: steps on the left, a diagram on the right. Scroll progress is written to
    the stage as --p (0..1) every frame while the section is on screen, so the SVG animates in CSS
    with no React re-render; only the current step index goes through state. */
export default function PinStory({ id, eyebrow, title, steps, hud, hudR, vh = 380, children }: {
  id: string; eyebrow: string; title: ReactNode; steps: PinStep[]; hud: string; hudR?: string; vh?: number; children: ReactNode;
}) {
  const wrap = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [cur, setCur] = useState(0);
  const n = steps.length;

  useEffect(() => {
    let raf = 0; let visible = false; let last = -1; let lastStep = 0;
    const loop = () => {
      raf = 0; if (!visible) return;
      const el = wrap.current, st = stage.current; if (!el || !st) return;
      const r = el.getBoundingClientRect();
      const span = Math.max(1, r.height - innerHeight);
      const p = Math.min(1, Math.max(0, -r.top / span));
      const q = Math.round(p * 2000) / 2000;
      if (q !== last) { last = q; st.style.setProperty('--p', String(q)); }
      const s = Math.min(n - 1, Math.floor(p * n));
      if (s !== lastStep) { lastStep = s; setCur(s); audio.hover(); }
      raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop); }, { rootMargin: '120px 0px' });
    if (wrap.current) io.observe(wrap.current);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [n]);

  return (
    <section ref={wrap} id={id} className="ps-wrap scroll-mt-16" style={{ height: `${vh}vh` }}>
      <div className="ps-sticky">
        <div className="mx-auto w-full max-w-[1520px] px-6 lg:px-16">
          <div className="ps-grid">
            <div>
              <p className="hud flex items-center gap-3"><span className="hud-ink tabular-nums">{String(cur + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}</span><span>{eyebrow}</span></p>
              <h2 className="title-c mt-5 !text-[clamp(24px,2.2vw,36px)]">{title}</h2>
              <ol className="ps-steps">
                {steps.map((s, i) => (
                  <li key={s.title} data-on={i <= cur ? '1' : '0'} data-cur={i === cur ? '1' : '0'}>
                    <span className="hud tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                    <h3>{s.title}</h3>
                    <p>{s.body}</p>
                  </li>
                ))}
              </ol>
            </div>
            <div ref={stage} className="ps-stage" aria-hidden>
              {children}
              <span className="hud ps-hud">{hud}</span>
              {hudR && <span className="hud ps-hud-r">{hudR}</span>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
