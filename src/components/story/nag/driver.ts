'use client';
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type RefObject } from 'react';

/* ------------------------------------------------------------------
   One shared scroll driver for every story scene on the page.
   A single requestAnimationFrame runs only while at least one scene
   is near the viewport; each scene gets its scroll progress (0..1)
   and the clock, and writes straight to the DOM (no React state).
   ------------------------------------------------------------------ */

type Mode = 'pin' | 'enter';
type Sub = { el: HTMLElement; fn: (p: number, t: number) => void; on: boolean; last: number; live: boolean; mode: Mode; seen: boolean; next: number };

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
  s.seen = r.bottom > 0 && r.top < vh;
  if (s.mode === 'pin') return clamp(-r.top / Math.max(1, r.height - vh));
  // 'enter': 0 when the top meets the bottom of the screen, 1 when it reaches 30% from the top
  return clamp((vh - r.top) / (vh * 0.7));
}

function frame(now: number) {
  raf = 0;
  const vh = window.innerHeight;
  const t = now / 1000;
  let any = false;
  // read every scene's position first, then write: a scene's DOM writes never force the next scene's layout read
  subs.forEach((s) => { if (s.on) { any = true; s.next = progress(s, vh); } });
  subs.forEach((s) => {
    if (!s.on) return;
    const p = s.next;
    // ambient motion runs only while the scene is actually on screen, not while it waits just outside it
    if ((s.live && s.seen) || Math.abs(p - s.last) > 0.0002) { s.last = p; s.fn(p, t); }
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
    const s: Sub = { el, fn: (p, t) => f.current(p, t), on: false, last: -1, live, mode, seen: true, next: 0 };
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
/** the scene's own progress line. Written on the line itself: a custom property on the section would restyle every node inside it, every frame */
export function setP(root: HTMLElement, p: number) { el<HTMLElement>(root, '.nag-progress span')?.style.setProperty('--p', p.toFixed(4)); }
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

/* ---------- a path sampled once ----------
   getPointAtLength is slow (the browser re-walks the path each call) and the scenes asked it twenty times a frame.
   The path is sampled when the scene first runs; after that a point is a table lookup. */
export type Lut = { at: (u: number) => { x: number; y: number }; near: (x: number, y: number) => number };
export function pathLut(path: SVGPathElement, n = 480): Lut {
  const L = path.getTotalLength();
  const xs = new Float32Array(n + 1), ys = new Float32Array(n + 1);
  for (let i = 0; i <= n; i++) { const q = path.getPointAtLength((i / n) * L); xs[i] = q.x; ys[i] = q.y; }
  const out = { x: 0, y: 0 };
  return {
    /** the point at fraction u (0..1) of the path's length; the same object is reused, so read it before the next call */
    at(u) {
      const f = clamp(u) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i;
      out.x = xs[i] + (xs[i + 1] - xs[i]) * k; out.y = ys[i] + (ys[i + 1] - ys[i]) * k;
      return out;
    },
    /** the fraction of the path closest to a point */
    near(x, y) { let best = 0, bd = Infinity; for (let i = 0; i <= n; i++) { const d = (xs[i] - x) ** 2 + (ys[i] - y) ** 2; if (d < bd) { bd = d; best = i; } } return best / n; },
  };
}

/* ---------- phones: the picture's camera ----------
   A whole scene drawn 800 units wide leaves its labels a few pixels tall on a phone. So, as on the NL to SQL
   storyline, the view moves in on the part each step explains, and travels along a part too wide to read at once.
   One shot per stage, the first for the stage before any step (-1): a box [x, y, w, h], or two boxes to travel
   between while that stage scrolls. Wider screens keep the whole picture and are never touched. */
export type Box = [number, number, number, number];
export type Shot = Box | [Box, Box];
type Cam = { svg: SVGSVGElement | null; aim: Box | null; cur: Box | null; vb: string; t: number; moved: boolean };
const cams = new WeakMap<HTMLElement, Cam>();
let phoneMq: MediaQueryList | null = null;
export const isPhone = () => (phoneMq ??= window.matchMedia('(max-width: 767px)')).matches;
const isPair = (s: Shot): s is [Box, Box] => Array.isArray(s[0]);

export function camera(root: HTMLElement, p: number, t: number, full: Box, cuts: number[], shots: Shot[]) {
  let c = cams.get(root);
  if (!c) { c = { svg: root.querySelector<SVGSVGElement>('svg.nag-svg'), aim: null, cur: null, vb: '', t, moved: false }; cams.set(root, c); }
  if (!c.svg) return;
  const phone = isPhone();
  if (!phone && !c.moved) return; // never moved: leave the drawing exactly as it was authored
  let want: Box = full;
  if (phone) {
    const st = stageOf(p, cuts), shot = shots[Math.min(shots.length - 1, st + 1)];
    if (isPair(shot)) {
      const e = smooth(seg(p, st < 0 ? 0 : cuts[st], st + 1 < cuts.length ? cuts[st + 1] : 1));
      want = [0, 1, 2, 3].map((i) => shot[0][i] + (shot[1][i] - shot[0][i]) * e) as Box;
    } else want = shot;
  }
  const dt = Math.min(0.05, Math.max(0, t - c.t)); c.t = t;
  if (!c.cur || !c.aim) { c.cur = want.slice() as Box; c.aim = want.slice() as Box; }
  else {
    // two gentle followers in a row: the view starts and stops softly, like a camera on a gimbal, and never snaps
    const k = 1 - Math.exp(-dt * 5.5);
    for (let i = 0; i < 4; i++) { c.aim[i] += (want[i] - c.aim[i]) * k; c.cur[i] += (c.aim[i] - c.cur[i]) * k; }
  }
  const vb = `${c.cur[0].toFixed(1)} ${c.cur[1].toFixed(1)} ${c.cur[2].toFixed(1)} ${c.cur[3].toFixed(1)}`;
  if (vb !== c.vb) { c.vb = vb; c.moved = true; c.svg.setAttribute('viewBox', vb); }
}

/* ---------- phones: the whole picture in one view ----------
   Most scenes do not move a camera on a phone: the drawing is laid out again for a narrow screen (a second set of
   positions in the scene's own file), so the whole structure is on show and the steps light it in place.
   usePhone() tells the scene which layout to draw; the server and the first paint always draw the wide one. */
const PHONE_Q = '(max-width: 767px)';
const subPhone = (cb: () => void) => { const mq = window.matchMedia(PHONE_Q); mq.addEventListener('change', cb); return () => mq.removeEventListener('change', cb); };
export function usePhone() { return useSyncExternalStore(subPhone, () => window.matchMedia(PHONE_Q).matches, () => false); }
/** forget the elements found in a scene: call when its drawing has been laid out again, so the next frame finds the new ones */
export function forget(root: HTMLElement | null) { if (root) { cache.delete(root); cams.delete(root); } }
