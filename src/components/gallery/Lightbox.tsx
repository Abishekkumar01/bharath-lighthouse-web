'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { audio } from '@/lib/audio';
import { getLenis } from '@/components/providers/SmoothScroll';
import { chapterOf, type Moment } from './data';

/** Full-image view: chamfered frame, caption, previous / next, Esc to close. */
export default function Lightbox({ items, index, onIndex, onClose }: { items: Moment[]; index: number | null; onIndex: (i: number) => void; onClose: () => void }) {
  const open = index !== null && !!items[index];
  const [shown, setShown] = useState(open);
  const [loaded, setLoaded] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<Element | null>(null);
  const swipe = useRef<{ id: number; x: number; y: number } | null>(null);
  const n = items.length;
  const go = useCallback((d: number) => { if (index === null) return; onIndex((index + d + n) % n); audio.hover(); }, [index, n, onIndex]);

  useEffect(() => {
    if (!open) return;
    setShown(true);
    lastFocus.current = document.activeElement;
    audio.open();
    getLenis()?.stop();
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(() => closeRef.current?.focus());
    return () => {
      getLenis()?.start();
      document.documentElement.style.overflow = prev;
      (lastFocus.current as HTMLElement | null)?.focus?.({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => { setLoaded(false); }, [index]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  });

  const close = () => { audio.close(); setShown(false); setTimeout(onClose, 380); };

  if (!open || typeof document === 'undefined') return null;
  const it = items[index!];
  const ch = chapterOf(it.chapter);
  return createPortal(
    <div className="g-lb" data-on={shown ? '1' : '0'} role="dialog" aria-modal="true" aria-label={it.title}>
      <button className="g-lb-backdrop" aria-label="Close" tabIndex={-1} onClick={close} />
      <figure className="g-lb-frame" style={{ ['--ar' as string]: (it.w / it.h).toFixed(4) }}>
        <div className="g-lb-media"
          onPointerDown={(e) => { if (e.pointerType !== 'mouse') swipe.current = { id: e.pointerId, x: e.clientX, y: e.clientY }; }}
          onPointerUp={(e) => {
            // a sideways swipe with a finger turns to the next or previous photo
            const s = swipe.current; swipe.current = null;
            if (!s || s.id !== e.pointerId) return;
            const dx = e.clientX - s.x, dy = e.clientY - s.y;
            if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1);
          }}
          onPointerCancel={() => { swipe.current = null; }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={it.id} src={it.src} alt={it.title} width={it.w} height={it.h} onLoad={() => setLoaded(true)} data-loaded={loaded ? '1' : '0'} />
          <span className="g-lb-scan" aria-hidden />
        </div>
        <figcaption className="g-lb-cap">
          <div className="min-w-0">
            <p className="hud flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="hud-ink">{ch.label}</span>
              <span className="text-[var(--line-2)]">·</span><span>{it.place}</span>
              {it.date && <><span className="text-[var(--line-2)]">·</span><span>{it.date}</span></>}
            </p>
            <p className="mt-3 text-[clamp(17px,1.5vw,22px)] font-semibold uppercase leading-tight tracking-[0.02em] text-white">{it.title}</p>
            <p className="body-c mt-2 max-w-[70ch] text-[14.5px]">{it.meaning}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="hud mr-2 tabular-nums"><span className="text-white">{String(index! + 1).padStart(2, '0')}</span> / {String(n).padStart(2, '0')}</span>
            <button className="g-lb-btn" onClick={() => go(-1)} aria-label="Previous photo">←</button>
            <button className="g-lb-btn" onClick={() => go(1)} aria-label="Next photo">→</button>
            <button ref={closeRef} className="g-lb-btn g-lb-close" onClick={close} aria-label="Close"><span aria-hidden>✕</span><span className="hidden sm:inline">Close</span></button>
          </div>
        </figcaption>
      </figure>
    </div>,
    document.body,
  );
}
