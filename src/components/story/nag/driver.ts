'use client';
import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';

/* ------------------------------------------------------------------
   One shared scroll driver for every story scene on the page.
   A single requestAnimationFrame runs only while at least one scene
   is near the viewport; each scene gets its scroll progress (0..1)
   and the clock, and writes straight to the DOM (no React state).
   ------------------------------------------------------------------ */

type Mode = 'pin' | 'enter';
type Sub = { el: HTMLElement; fn: (p: number, t: number) => void; on: boolean; last: number; live: boolean; mode: Mode };

const subs = new Set<Sub>();
let raf = 0;

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
/** progress of p through [a, b] */
export const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (x: number) => x * x * (3 - 2 * x);
/** round to 2 decimals: trig results can differ by one ulp between server and browser, which breaks hydration */
export const r2 = (v: number) => Math.round(v * 100) / 100;
export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function progress(s: Sub, vh: number) {
  const r = s.el.getBoundingClientRect();
  if (s.mode === 'pin') return clamp(-r.top / Math.max(1, r.height - vh));
  // 'enter': 0 when the top meets the bottom of the screen, 1 when it reaches 30% from the top
  return clamp((vh - r.top) / (vh * 0.7));
}

function frame(now: number) {
  raf = 0;
  const vh = window.innerHeight;
  const t = now / 1000;
  let any = false;
  subs.forEach((s) => {
    if (!s.on) return;
    any = true;
    const p = progress(s, vh);
    if (s.live || Math.abs(p - s.last) > 0.0002) { s.last = p; s.fn(p, t); }
  });
  if (any) raf = requestAnimationFrame(frame);
}
const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

/**
 * Drive `fn(progress, seconds)` from the scroll position of `ref`.
 * mode 'pin': progress through a tall section whose child is sticky.
 * live: keep calling every frame while visible (for ambient pulses).
 */
export function useScrub(ref: RefObject<HTMLElement | null>, fn: (p: number, t: number) => void, opts: { live?: boolean; mode?: Mode } = {}) {
  const f = useRef(fn);
  useLayoutEffect(() => { f.current = fn; });
  const { live = false, mode = 'pin' } = opts;
  useEffect(() => {
    const el = ref.current; if (!el) return;
    // ambient pulses stay on under prefers-reduced-motion too: they are small, slow and carry meaning
    const s: Sub = { el, fn: (p, t) => f.current(p, t), on: false, last: -1, live, mode };
    subs.add(s);
    s.fn(progress(s, window.innerHeight), performance.now() / 1000);
    const io = new IntersectionObserver(([e]) => { s.on = e.isIntersecting; if (s.on) kick(); }, { rootMargin: '30% 0px 30% 0px' });
    io.observe(el);
    return () => { io.disconnect(); subs.delete(s); };
  }, [ref, live, mode]);
}

/* ---------- small DOM helpers (queried once, then cached) ---------- */
const cache = new WeakMap<Element, Map<string, Element[]>>();
export function els<T extends Element = SVGElement>(root: Element, sel: string): T[] {
  let m = cache.get(root); if (!m) { m = new Map(); cache.set(root, m); }
  let list = m.get(sel);
  if (!list) { list = Array.from(root.querySelectorAll(sel)); m.set(sel, list); }
  return list as T[];
}
export function el<T extends Element = SVGElement>(root: Element, sel: string): T | undefined {
  return els<T>(root, sel)[0];
}

/** set the scene's stage (drives CSS and the caption list): -1 = not started */
export function setStage(root: HTMLElement, stage: number) {
  const v = String(stage);
  if (root.dataset.stage === v) return;
  root.dataset.stage = v;
  els<HTMLElement>(root, '[data-step]').forEach((li) => {
    const i = Number(li.dataset.step);
    li.dataset.on = i === stage ? '1' : '0';
    li.dataset.done = i < stage ? '1' : '0';
  });
}
export const stageOf = (p: number, cuts: number[]) => { let s = -1; for (let i = 0; i < cuts.length; i++) if (p >= cuts[i]) s = i; return s; };

/** draw a path with pathLength="1": t = 0 hidden, 1 fully drawn */
export const draw = (e: SVGElement | undefined, t: number) => { if (e) e.style.strokeDashoffset = String(1 - clamp(t)); };
export const fade = (e: Element | undefined, o: number) => { if (e) (e as HTMLElement).style.opacity = String(clamp(o)); };

/** a softly rounded panel (24 Dec: the old chamfered corner read as robotic; the name stays for the call sites).
 *  Starts at the top edge and runs clockwise, so a drawn outline (pathLength 1) still sweeps the same way. */
export function cham(x: number, y: number, w: number, h: number, c = 8) {
  const r = Math.min(c * 1.15, w / 2, h / 2);
  return `M${x + r},${y} H${x + w - r} A${r} ${r} 0 0 1 ${x + w},${y + r} V${y + h - r} A${r} ${r} 0 0 1 ${x + w - r},${y + h} H${x + r} A${r} ${r} 0 0 1 ${x},${y + h - r} V${y + r} A${r} ${r} 0 0 1 ${x + r},${y} Z`;
}

/** marks the element data-vis="1" while it is near the screen: CSS ambient motion runs only then */
export function useVisible(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const node = ref.current; if (!node) return;
    const io = new IntersectionObserver(([e]) => { node.dataset.vis = e.isIntersecting ? '1' : '0'; }, { rootMargin: '10% 0px 10% 0px' });
    io.observe(node);
    return () => io.disconnect();
  }, [ref]);
}
