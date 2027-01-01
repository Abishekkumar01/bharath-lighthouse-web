'use client';
import { useEffect, type RefObject } from 'react';

/* One shared animation frame for every storyline on a page.
   Components register only while they are near the viewport, so an idle page costs nothing. */
type Fn = (t: number) => void;
const fns = new Set<Fn>();
let raf = 0;
const tick = (t: number) => {
  fns.forEach((f) => f(t));
  raf = fns.size ? requestAnimationFrame(tick) : 0;
};
export function addFrame(fn: Fn) {
  fns.add(fn);
  if (!raf) raf = requestAnimationFrame(tick);
  return () => { fns.delete(fn); };
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const ease = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

/** 0 → 1 while a tall pinned section scrolls past (its sticky child stays on screen). */
export function pinProgress(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  const total = r.height - innerHeight;
  if (total <= 0) return r.top < 0 ? 1 : 0;
  return clamp01(-r.top / total);
}

/** 0 when the element's top reaches `start` of the viewport height, 1 when its bottom reaches `end`. */
export function passProgress(el: HTMLElement, start = 0.85, end = 0.45) {
  const r = el.getBoundingClientRect();
  const vh = innerHeight;
  const a = vh * start - r.top;
  const span = r.height + vh * (start - end);
  return clamp01(a / Math.max(1, span));
}

export const prefersReduced = () => typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Runs `fn` every frame while the element is within (or near) the viewport. */
export function useFrameWhileVisible(ref: RefObject<HTMLElement | null>, fn: Fn, margin = '25% 0px') {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let off: (() => void) | null = null;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !off) off = addFrame(fn);
      else if (!e.isIntersecting && off) { fn(performance.now()); off(); off = null; }
    }, { rootMargin: margin });
    io.observe(el);
    fn(performance.now());
    return () => { io.disconnect(); off?.(); };
    // fn is stable for the component's life (created inside the component once via refs)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** Sets data-in="1" on the element once it enters the viewport (one-shot). */
export function useEnter(ref: RefObject<HTMLElement | null>, margin = '0px 0px -18% 0px') {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.dataset.in = '1'; io.disconnect(); } }, { rootMargin: margin, threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin]);
}

/** Smooth Catmull-Rom curve through points, as an SVG path, plus the cumulative length at each point. */
export function smoothPath(pts: [number, number][], tension = 1) {
  if (pts.length < 2) return { d: '', at: [0], total: 0 };
  let d = `M${pts[0][0]},${pts[0][1]}`;
  const at = [0];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    const c1: [number, number] = [p1[0] + ((p2[0] - p0[0]) / 6) * tension, p1[1] + ((p2[1] - p0[1]) / 6) * tension];
    const c2: [number, number] = [p2[0] - ((p3[0] - p1[0]) / 6) * tension, p2[1] - ((p3[1] - p1[1]) / 6) * tension];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0]},${p2[1]}`;
    total += bezierLength(p1, c1, c2, p2);
    at.push(total);
  }
  return { d, at, total };
}

export function bezierLength(a: [number, number], b: [number, number], c: [number, number], e: [number, number], steps = 48) {
  let len = 0, px = a[0], py = a[1];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps, u = 1 - t;
    const x = u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * e[0];
    const y = u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * e[1];
    len += Math.hypot(x - px, y - py); px = x; py = y;
  }
  return len;
}

/** Pauses an element's CSS animations while it is off screen (sets data-run="0"/"1"). */
export function useRunWhileVisible(ref: RefObject<HTMLElement | null>, margin = '10% 0px') {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { el.dataset.run = e.isIntersecting ? '1' : '0'; }, { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin]);
}
