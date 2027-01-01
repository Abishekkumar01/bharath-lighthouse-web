'use client';
import { useEffect, type RefObject } from 'react';

/* One shared animation frame for the AI Cloud page. Scenes join only while they are
   near the viewport, so a scene you have scrolled past costs nothing. */
type Fn = (t: number) => void;
const fns = new Set<Fn>();
let raf = 0;
const tick = (t: number) => {
  fns.forEach((f) => f(t));
  raf = fns.size ? requestAnimationFrame(tick) : 0;
};

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** 0 → 1 between a and b */
export const span = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
export const easeInOut = (t: number) => { const x = clamp01(t); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };

/** Runs fn(t) every frame while the element is on (or near) screen. fn must be stable (build it from refs). */
export function useFrame(ref: RefObject<Element | null>, fn: Fn, margin = '20% 0px') {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let on = false;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !on) { on = true; fns.add(fn); if (!raf) raf = requestAnimationFrame(tick); }
      else if (!e.isIntersecting && on) { on = false; fns.delete(fn); }
    }, { rootMargin: margin });
    io.observe(el);
    fn(performance.now());
    return () => { io.disconnect(); fns.delete(fn); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** 0 → 1 while a tall pinned section scrolls past. */
export function pinProgress(el: Element) {
  const r = el.getBoundingClientRect();
  const total = r.height - innerHeight;
  if (total <= 0) return r.top < 0 ? 1 : 0;
  return clamp01(-r.top / total);
}

/** Sets an attribute only when the value changed (keeps per-frame DOM writes tiny). */
export function setA(el: Element | null | undefined, name: string, v: string) {
  if (el && el.getAttribute(name) !== v) el.setAttribute(name, v);
}
export function setV(el: HTMLElement | SVGElement | null | undefined, name: string, v: string) {
  if (el && el.style.getPropertyValue(name) !== v) el.style.setProperty(name, v);
}
export function setT(el: Element | null | undefined, v: string) {
  if (el && el.textContent !== v) el.textContent = v;
}
