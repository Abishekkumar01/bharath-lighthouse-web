'use client';
import { useEffect, useRef, useState } from 'react';
import Lightbox from './Lightbox';
import { MOMENTS, type Moment } from './data';
import { useSnap } from './useSnap';

/* ==================================================================
   A hand of photographs. As the section scrolls in, a single photo
   opens out to both sides into a gentle arc, like cards fanned in a
   hand. Hovering a card lifts it out of the hand and turns it square
   to you, with its caption; the others step back a little. A click
   opens it full size. The fan follows the scroll (no timers), and the
   listener sleeps while the section is off screen.

   Phones (below 768px) get a different thing altogether, because a
   hand of overlapping cards is awkward under a thumb: a reel. One
   photograph at a time, whole, with its date and title directly
   beneath it and the edge of the next one showing. It is the
   browser's own sideways scroll with snapping (no drag code), so it
   glides and never fights the page. A line under the reel shows
   where you are; a tap opens the photo full size. Both are in the
   page from the start and CSS shows the one that fits, so nothing
   swaps after load.
   ================================================================== */

const PHONE = '(max-width: 767px)';

function Reel({ items, onOpen }: { items: Moment[]; onOpen: (i: number) => void }) {
  const track = useRef<HTMLDivElement>(null);
  const n = items.length;
  const { active, go } = useSnap(track, n);
  return (
    <div className="rr" style={{ ['--n' as string]: n }}>
      <div className="rr-track" ref={track} role="group" aria-roledescription="carousel" aria-label="Recognition photographs">
        {items.map((m, i) => (
          <figure key={m.id} className="rr-slide" data-on={i === active ? '1' : '0'}>
            <button type="button" className="rr-photo" onClick={() => (i === active ? onOpen(i) : go(i))} aria-label={`Open: ${m.title}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.src} alt="" loading="lazy" decoding="async" width={m.w} height={m.h} draggable={false} />
              <span className="rr-expand" aria-hidden>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M14 5h5v5M19 5l-6 6M10 19H5v-5M5 19l6-6" /></svg>
              </span>
            </button>
            <figcaption className="rr-cap">
              {(m.date || m.place) && <span className="rr-meta">{[m.date, m.place].filter(Boolean).join(' · ')}</span>}
              <span className="rr-title">{m.title}</span>
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="rr-nav">
        <button type="button" className="rr-arrow" onClick={() => go(active - 1)} disabled={active === 0} aria-label="Previous photo">←</button>
        <span className="rr-count tabular-nums" aria-hidden><b>{String(active + 1).padStart(2, '0')}</b> / {String(n).padStart(2, '0')}</span>
        <span className="rr-bar" aria-hidden><i /></span>
        <button type="button" className="rr-arrow" onClick={() => go(active + 1)} disabled={active === n - 1} aria-label="Next photo">→</button>
      </div>
    </div>
  );
}

export default function FanGallery({ ids, label }: { ids: string[]; label?: string }) {
  const items = ids.map((id) => MOMENTS.find((m) => m.id === id)!).filter(Boolean);
  const n = items.length;
  const box = useRef<HTMLDivElement>(null);
  const [lb, setLb] = useState<number | null>(null);
  const [phone, setPhone] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(PHONE); const on = () => setPhone(mq.matches);
    on(); mq.addEventListener('change', on); return () => mq.removeEventListener('change', on);
  }, []);

  /* laptops and tablets: the fan opens with the scroll */
  useEffect(() => {
    if (phone) return;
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
  }, [phone]);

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
                <img src={m.src} alt="" loading="lazy" width={m.w} height={m.h} draggable={false} />
                <span className="fan-cap">
                  {(m.date || m.place) && <span className="fan-meta">{[m.date, m.place].filter(Boolean).join(' · ')}</span>}
                  <span className="fan-title">{m.title}</span>
                </span>
              </button>
            </div>
          );
        })}
      </div>
      {/* phones only (CSS): the reel */}
      <Reel items={items} onOpen={setLb} />
      <Lightbox items={items} index={lb} onIndex={setLb} onClose={() => setLb(null)} />
    </div>
  );
}
