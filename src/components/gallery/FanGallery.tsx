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

   Phones (below 768px) hold the same hand, closer: the card in front
   faces you, the others fan out behind it on the same arc. A swipe
   deals the next card to the front, the caption under the hand changes
   with it, and the hand deals itself every few seconds while it is on
   screen. Only transform and opacity move.
   ================================================================== */

const PHONE = '(max-width: 767px)';
const AUTO_MS = 3200;

export default function FanGallery({ ids, label }: { ids: string[]; label?: string }) {
  const items = ids.map((id) => MOMENTS.find((m) => m.id === id)!).filter(Boolean);
  const n = items.length;
  const box = useRef<HTMLDivElement>(null);
  const [lb, setLb] = useState<number | null>(null);
  const [phone, setPhone] = useState(false);
  const [front, setFront] = useState(0);
  const [auto, setAuto] = useState(false);
  const deck = useRef<{ go: (d: number) => void; to: (i: number) => void; dragged: () => boolean } | null>(null);
  const lbOpen = useRef(false);
  lbOpen.current = lb !== null;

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

  /* phones: the hand as a deck you deal with your thumb */
  useEffect(() => {
    if (!phone || n < 2) return;
    const el = box.current; if (!el) return;
    const slots = Array.from(el.querySelectorAll<HTMLElement>('.fan-slot'));
    const dims = slots.map((s) => s.querySelector<HTMLElement>('.fan-dim'));
    const half = n / 2;
    let pos = 0, target = 0, open = 0, openT = 0, opened = false, raf = 0, last = 0, seen = false, shown = -1;
    let cw = slots[0]?.offsetWidth || 240;
    const drag = { on: false, id: -1, x0: 0, y0: 0, p0: 0, x: 0, t: 0, v: 0, moved: false, endAt: -1e9 };
    let idleAt = performance.now(), timer = 0;

    const draw = () => {
      for (let i = 0; i < n; i++) {
        let rel = (((i - pos) % n) + n) % n; if (rel > half) rel -= n;
        const a = Math.abs(rel), near = Math.min(a, 1), far = Math.max(0, a - 1);
        const spread = (near + far * 0.62) * Math.sign(rel) * open;
        const x = spread * cw * 0.2, y = spread * spread * 7 + (1 - open) * a * 4;
        const rot = spread * 6.5, sc = 1 - Math.min(a, 2.5) * 0.075;
        const s = slots[i];
        s.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${rot.toFixed(3)}deg) scale(${sc.toFixed(4)})`;
        // the card passing round the back of the hand fades out on one side and in on the other
        s.style.opacity = Math.min(1, Math.max(0, (half - a) / 0.45)).toFixed(3);
        s.style.zIndex = String(30 - Math.round(a * 4));
        const d = dims[i]; if (d) d.style.opacity = Math.min(0.62, a * 0.42).toFixed(3);
      }
      const f = ((Math.round(pos) % n) + n) % n;
      if (f !== shown) { shown = f; el.dataset.front = String(f); setFront(f); }
    };
    const frame = (now: number) => {
      raf = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60; last = now;
      if (opened && openT < 1) { openT = Math.min(1, openT + dt / 0.9); open = 1 - Math.pow(1 - openT, 3); }
      if (!drag.on) pos += (target - pos) * (1 - Math.exp(-dt * 9));
      if (!drag.on && Math.abs(target - pos) < 0.0015) pos = target;
      draw();
      if (drag.on || pos !== target || (opened && openT < 1)) raf = requestAnimationFrame(frame); else last = 0;
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };

    const to = (t: number) => { target = t; idleAt = performance.now(); wake(); };
    deck.current = {
      go: (d) => to(Math.round(target) + d),
      to: (i) => { let d = (((i - Math.round(target)) % n) + n) % n; if (d > half) d -= n; to(Math.round(target) + d); },
      dragged: () => performance.now() - drag.endAt < 350,
    };

    const down = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      Object.assign(drag, { on: false, id: e.pointerId, x0: e.clientX, y0: e.clientY, p0: pos, x: e.clientX, t: performance.now(), v: 0, moved: false });
      idleAt = performance.now();
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (!drag.on) {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
        drag.on = true; drag.moved = true; drag.x0 = e.clientX; drag.p0 = pos;
        try { el.setPointerCapture(e.pointerId); } catch { /* the pointer has already gone */ }
        wake(); return;
      }
      const now = performance.now(); const k = cw * 0.62;
      const v = -(e.clientX - drag.x) / k / Math.max(1, now - drag.t) * 1000;
      drag.v += (v - drag.v) * 0.5; drag.x = e.clientX; drag.t = now;
      pos = drag.p0 - dx / k; idleAt = now;
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== drag.id) return;
      drag.id = -1;
      if (!drag.on) return;
      drag.on = false; drag.endAt = performance.now();
      // a flick carries one card further; a slow drag settles on the nearest
      const flick = performance.now() - drag.t < 90 ? Math.max(-1, Math.min(1, drag.v * 0.16)) : 0;
      to(Math.round(pos + flick));
    };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);

    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting && e.intersectionRatio > 0.45;
      if (seen && !opened) { opened = true; idleAt = performance.now(); wake(); }
      setAuto(seen);
    }, { threshold: [0, 0.45, 0.8] });
    io.observe(el);
    const measure = () => { cw = slots[0]?.offsetWidth || cw; draw(); };
    const ro = new ResizeObserver(measure); ro.observe(el);
    // deals itself while on screen, the tab is showing, nothing is held and the full-size view is closed
    timer = window.setInterval(() => {
      if (!seen || document.hidden || drag.on || drag.id !== -1 || lbOpen.current || open < 1) { if (!seen || document.hidden || lbOpen.current) idleAt = performance.now(); return; }
      if (performance.now() - idleAt >= AUTO_MS) to(Math.round(target) + 1);
    }, 200);
    draw();

    return () => {
      cancelAnimationFrame(raf); clearInterval(timer); io.disconnect(); ro.disconnect(); deck.current = null;
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
      slots.forEach((s, i) => { s.style.transform = ''; s.style.opacity = ''; s.style.zIndex = String(20 - Math.round(Math.abs(i - (n - 1) / 2) * 2)); });
      delete el.dataset.front;
    };
  }, [phone, n]);

  const onCard = (i: number) => {
    const d = deck.current;
    if (phone && d) { if (d.dragged()) return; if (i !== front) { d.to(i); return; } }
    setLb(i);
  };

  const cur = items[front] ?? items[0];
  return (
    <div className="fan-wrap">
      {label && <p className="hud fan-label">{label}</p>}
      <div ref={box} className="fan" style={{ ['--p' as string]: 0, ['--n' as string]: n }}>
        {items.map((m, i) => {
          const k = i - (n - 1) / 2;
          return (
            <div key={m.id} className="fan-slot" style={{ ['--k' as string]: k, ['--k2' as string]: k * k, zIndex: 20 - Math.round(Math.abs(k) * 2) }}>
              <button type="button" className="fan-card" onClick={() => onCard(i)} aria-label={`Open: ${m.title}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.src} alt="" loading="lazy" width={m.w} height={m.h} draggable={false} />
                <span className="fan-cap">
                  {(m.date || m.place) && <span className="fan-meta">{[m.date, m.place].filter(Boolean).join(' · ')}</span>}
                  <span className="fan-title">{m.title}</span>
                </span>
                <span className="fan-dim" aria-hidden />
              </button>
            </div>
          );
        })}
      </div>
      {/* phones only: the caption of the card in front, and the way round the hand */}
      <div className="fan-now" data-auto={auto && lb === null ? '1' : '0'}>
        <div className="fan-now-text" key={cur?.id} aria-live="polite">
          {(cur?.date || cur?.place) && <p className="fan-now-meta">{[cur.date, cur.place].filter(Boolean).join(' · ')}</p>}
          <p className="fan-now-title">{cur?.title}</p>
        </div>
        <div className="fan-now-nav">
          <button type="button" className="fan-nav" onClick={() => deck.current?.go(-1)} aria-label="Previous photo">←</button>
          <div className="fan-dots" aria-hidden>
            {items.map((m, i) => <i key={m.id} data-on={i === front ? '1' : '0'}><b /></i>)}
          </div>
          <button type="button" className="fan-nav" onClick={() => deck.current?.go(1)} aria-label="Next photo">→</button>
        </div>
      </div>
      <Lightbox items={items} index={lb} onIndex={setLb} onClose={() => setLb(null)} />
    </div>
  );
}
