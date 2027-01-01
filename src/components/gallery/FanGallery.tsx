'use client';
import { useEffect, useRef, useState } from 'react';
import Lightbox from './Lightbox';
import { MOMENTS } from './data';

/* ==================================================================
   A hand of photographs. As the section scrolls in, a single photo
   opens out to both sides into a gentle arc, like cards fanned in a
   hand. Hovering a card lifts it out of the hand and turns it square
   to you, with its caption; the others step back a little. A click
   opens it full size. The fan follows the scroll (no timers), and the
   listener sleeps while the section is off screen.
   ================================================================== */

export default function FanGallery({ ids, label }: { ids: string[]; label?: string }) {
  const items = ids.map((id) => MOMENTS.find((m) => m.id === id)!).filter(Boolean);
  const box = useRef<HTMLDivElement>(null);
  const [lb, setLb] = useState<number | null>(null);

  useEffect(() => {
    const el = box.current; if (!el) return;
    let raf = 0, on = false, last = -1;
    const step = () => {
      raf = 0;
      const r = el.getBoundingClientRect(), vh = innerHeight;
      // closed while the fan's top is below 92% of the window, fully open by the time it reaches 42%
      const t = Math.min(1, Math.max(0, (vh * 0.92 - r.top) / (vh * 0.5)));
      const p = t * t * (3 - 2 * t);
      if (Math.abs(p - last) > 0.002) { last = p; el.style.setProperty('--p', p.toFixed(3)); }
    };
    const kick = () => { if (on && !raf) raf = requestAnimationFrame(step); };
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; kick(); }, { rootMargin: '20% 0px' });
    io.observe(el);
    addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick);
    step();
    return () => { io.disconnect(); removeEventListener('scroll', kick); removeEventListener('resize', kick); cancelAnimationFrame(raf); };
  }, []);

  const n = items.length;
  return (
    <div className="fan-wrap">
      {label && <p className="hud fan-label">{label}</p>}
      <div ref={box} className="fan" style={{ ['--p' as string]: 0, ['--n' as string]: n }}>
        {items.map((m, i) => {
          const k = i - (n - 1) / 2;
          return (
            <div key={m.id} className="fan-slot" style={{ ['--k' as string]: k, ['--k2' as string]: k * k, zIndex: 20 - Math.round(Math.abs(k) * 2) }}>
              <button type="button" className="fan-card" onClick={() => setLb(i)} aria-label={`Open: ${m.title}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.src} alt="" loading="lazy" width={m.w} height={m.h} />
                <span className="fan-cap">
                  {(m.date || m.place) && <span className="fan-meta">{[m.date, m.place].filter(Boolean).join(' · ')}</span>}
                  <span className="fan-title">{m.title}</span>
                </span>
              </button>
            </div>
          );
        })}
      </div>
      <Lightbox items={items} index={lb} onIndex={setLb} onClose={() => setLb(null)} />
    </div>
  );
}
