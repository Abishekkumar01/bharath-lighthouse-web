'use client';
import { useEffect } from 'react';
import { audio } from '@/lib/audio';

/**
 * Global interaction feel: a glass tick on hover and the site's interface click on every
 * button and link. Elements can opt out with data-sfx="none" (they play their own sound,
 * e.g. the menu button, hotspots, the gallery).
 * The cursor stays the system cursor: it is drawn by the OS compositor, so it never
 * trails or stutters, however busy the 3D scene is.
 */
const SEL = 'a, button, [role="button"], [data-hover], summary, label[for], input[type="submit"]';

export default function Interaction() {
  useEffect(() => {
    let last = 0; let scrolled = 0;
    let current: Element | null = null;
    // while the page scrolls under a still cursor, links slide past it and would fire a burst of ticks
    // (heard as a rattle): hover ticks only play for real pointer movement, never during or just after a scroll
    const onScroll = () => { scrolled = performance.now(); };
    const onOver = (e: Event) => {
      const t = (e.target as HTMLElement).closest(SEL);
      if (!t || t === current) return;
      current = t;
      const now = performance.now();
      if (now - scrolled < 450) return;
      if (now - last > 120) { audio.hover(); last = now; }
    };
    const onOut = (e: Event) => {
      const t = (e.target as HTMLElement).closest(SEL);
      if (t && !t.contains((e as MouseEvent).relatedTarget as Node)) current = null;
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const el = e.target as HTMLElement;
      if (el.closest('.hotspot, [data-sfx="none"]')) return; // these play their own sound
      if (!el.closest(SEL)) return;
      audio.click();
    };
    addEventListener('wheel', onScroll, { passive: true }); addEventListener('scroll', onScroll, { passive: true }); addEventListener('touchmove', onScroll, { passive: true });
    document.addEventListener('mouseover', onOver, { passive: true });
    document.addEventListener('mouseout', onOut, { passive: true });
    addEventListener('pointerdown', onDown, { passive: true });
    // a picture that fails to load (a dropped connection, the server restarting) is asked for again, up to nine
    // times a few seconds apart, so no card is ever left empty; already-failed pictures are picked up on arrival
    const tries = new WeakMap<HTMLImageElement, number>();
    const retry = (img: HTMLImageElement) => {
      const k = tries.get(img) ?? 0;
      if (k >= 9 || !img.isConnected) return;
      tries.set(img, k + 1);
      setTimeout(() => {
        if (!img.isConnected || (img.complete && img.naturalWidth > 0)) return;
        const src = img.getAttribute('src'); if (!src || src.startsWith('data:')) return;
        const base = src.replace(/([?&])_r=\d+/, '').replace(/[?&]$/, '');
        img.src = base + (base.includes('?') ? '&' : '?') + '_r=' + (k + 1);
      }, Math.min(15000, 1500 * (k + 1)));
    };
    const onImgError = (e: Event) => { if (e.target instanceof HTMLImageElement) retry(e.target); };
    document.addEventListener('error', onImgError, true);
    document.querySelectorAll('img').forEach((img) => { if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) retry(img); });
    return () => {
      document.removeEventListener('error', onImgError, true);
      removeEventListener('wheel', onScroll); removeEventListener('scroll', onScroll); removeEventListener('touchmove', onScroll);
      document.removeEventListener('mouseover', onOver);
      document.removeEventListener('mouseout', onOut);
      removeEventListener('pointerdown', onDown);
    };
  }, []);
  return null;
}
