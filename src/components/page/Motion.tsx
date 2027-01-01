'use client';
import { useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';

/* ==================================================================
   Inner-page motion engine.
   One scroll listener, one rAF per scroll frame, one IntersectionObserver
   for visibility and one for reveals. Elements receive CSS variables:
     --rp  scroll progress through the element (0 → 1)
     --pp  page progress (0 → 1)
     --hp  hero progress (0 → 1)
   and data-on="1" while they are near the viewport (CSS animations pause
   otherwise). All drawing is done in CSS with transforms and opacity.
   ================================================================== */

type Kind = 'rp' | 'hero' | 'page' | 'signal';
type Item = { el: HTMLElement; kind: Kind; a: number; b: number; on: boolean; fin: boolean; last: number; host?: HTMLElement | null; cb?: (v: number) => void };

const items = new Set<Item>();
const byEl = new Map<Element, Item[]>();
let visIO: IntersectionObserver | null = null;
let revealIO: IntersectionObserver | null = null;
let queued = false;
let bound = false;
/* Policy: this site keeps its storytelling motion even under prefers-reduced-motion
   (the user's own Windows setting reports "reduce"). Only large vestibular swings
   (hero parallax/zoom) are softened; reveals, draws and count-ups always run. */
const reduce = () => typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

function schedule() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(frame);
}

let soft = false;
function frame() {
  queued = false;
  const vh = innerHeight;
  const sy = scrollY;
  const docH = document.documentElement.scrollHeight;
  // read everything first, then write (no layout thrash)
  const out: [Item, number][] = [];
  for (const it of items) {
    // off-screen items are skipped, but get one last frame as they leave (no stale half-drawn states)
    if (!it.on && !it.fin && it.kind !== 'page') continue;
    it.fin = false;
    let v = 0;
    if (it.kind === 'page') v = clamp01(sy / Math.max(1, docH - vh));
    else if (it.kind === 'hero') v = clamp01(sy / vh);
    else if (it.kind === 'signal') {
      const top = parseFloat(it.el.dataset.top || '0'); const h = parseFloat(it.el.dataset.h || '1');
      v = clamp01((sy + vh * 0.62 - top) / Math.max(1, h));
    } else {
      const r = it.el.getBoundingClientRect();
      v = clamp01((it.a * vh - r.top) / Math.max(1, (it.a - it.b) * vh + r.height));
    }
    out.push([it, v]);
  }
  for (const [it, v] of out) {
    if (Math.abs(v - it.last) < 0.0004) continue;
    it.last = v;
    if (it.cb) it.cb(v);
    else if (it.kind === 'hero') {
      const k = soft ? 0.4 : 1; // reduced motion: same story, smaller swing
      it.el.style.transform = `translate3d(0, ${(v * vh * 0.28 * k).toFixed(1)}px, 0) scale(${(1.04 + v * 0.06 * k).toFixed(4)})`;
      it.el.style.opacity = String(1 - v * 0.65);
      it.host?.style.setProperty('--hp', v.toFixed(4));
    } else if (it.kind === 'page') it.el.style.setProperty('--pp', v.toFixed(4));
    else it.el.style.setProperty('--rp', v.toFixed(4));
  }
}

function bind() {
  if (bound || typeof window === 'undefined') return;
  bound = true;
  soft = reduce();
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule, { passive: true });
}

function vis() {
  return (visIO ??= new IntersectionObserver((es) => {
    for (const e of es) {
      const list = byEl.get(e.target); if (!list) continue;
      for (const it of list) { if (it.on && !e.isIntersecting) it.fin = true; it.on = e.isIntersecting; }
      (e.target as HTMLElement).dataset.on = e.isIntersecting ? '1' : '0';
    }
    schedule();
  }, { rootMargin: '30% 0px 30% 0px' }));
}

function register(el: HTMLElement, kind: Kind, a = 0.9, b = 0.45, host?: HTMLElement | null, cb?: (v: number) => void) {
  bind();
  const it: Item = { el, kind, a, b, on: kind === 'page', fin: false, last: -1, host, cb };
  items.add(it);
  const list = byEl.get(el);
  if (list) {
    const sib = list.find((o) => o.kind !== 'page');
    list.push(it);
    if (sib) it.on = sib.on; // already observed
    else if (kind !== 'page') vis().observe(el);
  } else {
    byEl.set(el, [it]);
    if (kind !== 'page') vis().observe(el);
  }
  schedule();
  return () => {
    items.delete(it);
    const l = byEl.get(el); if (!l) return;
    const rest = l.filter((o) => o !== it);
    if (rest.length) byEl.set(el, rest); else { byEl.delete(el); visIO?.unobserve(el); }
  };
}

/**
 * Scroll progress of an element (0 → 1 over the window [a, b], as for <Live progress>),
 * delivered to a callback on the shared rAF: no React state per frame.
 */
export function useScrollProgress(ref: RefObject<HTMLElement | null>, cb: (v: number) => void, a = 0.9, b = 0.45) {
  const fn = useRef(cb);
  useEffect(() => { fn.current = cb; });
  useEffect(() => {
    const el = ref.current; if (!el) return;
    return register(el, 'rp', a, b, null, (v) => fn.current(v));
  }, [ref, a, b]);
}

/* ---------- HUD text scramble (runs once, on reveal) ---------- */
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/·';
// Retired: the random-glyph "decode" read as machine-made. Labels now simply rise in with their line.
const SCRAMBLE = false;
function scramble(el: HTMLElement) {
  if (!SCRAMBLE) return;
  const final = el.textContent ?? '';
  if (!final.trim() || final.length > 44 || el.dataset.scrambled) return;
  el.dataset.scrambled = '1';
  const t0 = performance.now(); const dur = 520 + final.length * 14;
  const step = (now: number) => {
    const t = Math.min(1, (now - t0) / dur);
    const n = Math.floor(t * final.length);
    let s = '';
    for (let i = 0; i < final.length; i++) {
      const c = final[i];
      s += i < n || c === ' ' ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0];
    }
    el.textContent = s;
    if (t < 1) requestAnimationFrame(step); else el.textContent = final;
  };
  requestAnimationFrame(step);
}

function revealer() {
  return (revealIO ??= new IntersectionObserver((es) => {
    for (const e of es) {
      if (!e.isIntersecting) continue;
      const el = e.target as HTMLElement;
      el.dataset.in = '1';
      revealIO!.unobserve(el);
      const d = parseFloat(el.style.getPropertyValue('--d')) || 0;
      el.querySelectorAll<HTMLElement>('[data-scramble]').forEach((s) => setTimeout(() => scramble(s), d + 120));
    }
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 }));
}

type LiveProps = {
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  as?: ElementType;
  delay?: number;
  /** reveal once when entering (sets data-in="1"); default true */
  reveal?: boolean;
  /** scroll-progress window [a, b] as viewport fractions: 0 when the top crosses a·vh, 1 when the bottom crosses b·vh */
  progress?: [number, number];
  /** cursor spotlight for .kit-card children */
  fx?: boolean;
  id?: string;
};

/** The one motion primitive: reveal, scroll progress and hover light, in any element. */
export function Live({ children, className, style, as: Tag = 'div', delay = 0, reveal = true, progress, fx, id }: LiveProps) {
  const ref = useRef<HTMLElement>(null);
  const a = progress?.[0]; const b = progress?.[1];
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const offs: (() => void)[] = [];
    if (reveal) { revealer().observe(el); offs.push(() => revealIO?.unobserve(el)); }
    if (a !== undefined && b !== undefined) offs.push(register(el, 'rp', a, b));
    if (fx && matchMedia('(hover: hover)').matches) {
      // a soft light follows the pointer across the card, and the card leans a few degrees toward it
      // (--tx/--ty in -1..1, read by CSS as a `rotate` about the axis under the pointer)
      let raf = 0; let ev: PointerEvent | null = null; let last: HTMLElement | null = null;
      const rest = (c: HTMLElement | null) => { if (c) { c.style.setProperty('--tx', '0'); c.style.setProperty('--ty', '0'); c.style.setProperty('--tm', '0'); } };
      const apply = () => {
        raf = 0; if (!ev) return;
        const card = (ev.target as HTMLElement).closest<HTMLElement>('.kit-card');
        if (card !== last) { rest(last); last = card; }
        if (!card) return;
        const r = card.getBoundingClientRect();
        const x = ev.clientX - r.left, y = ev.clientY - r.top;
        const tx = Math.max(-1, Math.min(1, (x / r.width) * 2 - 1)), ty = Math.max(-1, Math.min(1, (y / r.height) * 2 - 1));
        card.style.setProperty('--mx', `${x.toFixed(0)}px`);
        card.style.setProperty('--my', `${y.toFixed(0)}px`);
        card.style.setProperty('--tx', tx.toFixed(3));
        card.style.setProperty('--ty', ty.toFixed(3));
        card.style.setProperty('--tm', Math.min(1, Math.hypot(tx, ty)).toFixed(3));
      };
      const move = (e: PointerEvent) => { ev = e; if (!raf) raf = requestAnimationFrame(apply); };
      const leave = () => { ev = null; rest(last); last = null; };
      el.addEventListener('pointermove', move, { passive: true });
      el.addEventListener('pointerleave', leave, { passive: true });
      offs.push(() => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); cancelAnimationFrame(raf); });
    }
    return () => offs.forEach((f) => f());
  }, [reveal, a, b, fx]);
  return <Tag ref={ref as never} id={id} className={`${reveal ? 'rv ' : ''}${className ?? ''}`} style={{ ['--d' as string]: `${delay}ms`, ...style } as CSSProperties}>{children}</Tag>;
}

/** Reveals its children once they enter the viewport (staggered lines via --i). Backward-compatible wrapper. */
export function Reveal({ children, className, as = 'div', delay = 0, style }: { children: ReactNode; className?: string; as?: 'div' | 'section' | 'li' | 'article' | 'header'; delay?: number; style?: CSSProperties }) {
  return <Live as={as} className={className} delay={delay} style={style}>{children}</Live>;
}

/** Full-bleed hero image rendered from the site's own 3D scenes: scroll parallax + a slow cinematic drift. */
export function HeroMedia({ src, alt, position = 'center', frame }: { src: string; alt: string; position?: string; frame?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    return register(el, 'hero', 0, 0, el.closest('section'));
  }, []);
  return (
    <div ref={ref} className="hero-media absolute inset-0 will-change-transform" aria-hidden>
      <div className={`h-full w-full ${frame ?? ''}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} className="kit-drift h-full w-full object-cover" style={{ objectPosition: position }} fetchPriority="high" />
      </div>
    </div>
  );
}

/** Writes page progress (--pp) on its element: used for reading bars. */
export function PageProgress({ className, children }: { className?: string; children?: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => { const el = ref.current; if (el) return register(el, 'page'); }, []);
  return <span ref={ref} className={className} aria-hidden>{children}</span>;
}

/** Highlights the in-page section link that is currently in view. */
export function SubNavSpy({ ids }: { ids: string[] }) {
  useEffect(() => {
    const links = ids.map((id) => document.querySelector<HTMLAnchorElement>(`[data-subnav="${id}"]`));
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        const i = ids.indexOf(e.target.id);
        links.forEach((l, k) => l && (l.dataset.on = k === i ? '1' : '0'));
        const on = links[i];
        if (on?.parentElement && on.parentElement.scrollWidth > on.parentElement.clientWidth) on.parentElement.scrollTo({ left: on.offsetLeft - 24, behavior: 'smooth' });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ids.forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [ids]);
  return null;
}

/**
 * The page's signal line: one hairline wire down the left margin, from the hero to the
 * end of the page. Section numbers sit on it as nodes and light as the reading head passes:
 * every section is part of one connected system.
 */
export function SignalLine() {
  const anchor = useRef<HTMLSpanElement>(null);
  const wire = useRef<HTMLDivElement>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => { setHost(document.body); }, []);
  useEffect(() => {
    const a = anchor.current; const w = wire.current; if (!a || !w || !host) return;
    const hero = a.closest('section'); const main = document.querySelector('main');
    if (!hero || !main) return;
    const measure = () => {
      const sy = scrollY;
      const top = hero.getBoundingClientRect().bottom + sy;
      const end = main.getBoundingClientRect().bottom + sy;
      const cw = document.documentElement.clientWidth;
      const left = Math.max(0, (cw - 1520) / 2) + 64 - 34;
      w.style.top = `${top}px`; w.style.height = `${Math.max(0, end - top)}px`; w.style.left = `${left}px`;
      w.dataset.top = String(top); w.dataset.h = String(Math.max(1, end - top));
      schedule();
    };
    measure();
    const ro = new ResizeObserver(measure); ro.observe(main);
    addEventListener('resize', measure);
    const off = register(w, 'signal');
    // section nodes light as the reading head (62% of the viewport) passes them
    const nodes = [...document.querySelectorAll<HTMLElement>('[data-sig-node]')];
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      (e.target as HTMLElement).dataset.lit = e.boundingClientRect.top < innerHeight * 0.62 ? '1' : '0';
    }), { rootMargin: '0px 0px -38% 0px' });
    nodes.forEach((n) => io.observe(n));
    return () => { ro.disconnect(); removeEventListener('resize', measure); off(); io.disconnect(); };
  }, [host]);
  return (
    <>
      <span ref={anchor} hidden />
      {host && createPortal(
        <div ref={wire} className="sig-wire" aria-hidden>
          <i className="sig-fill" />
          <b className="sig-head" />
        </div>,
        host,
      )}
    </>
  );
}

/** Numbers count up (or roll) when they come into view; text that has no digits stays as written. */
export function CountUp({ value, className }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const parts = value.split(/(\d+(?:\.\d+)?)/);
    const nums = parts.map((p, i) => (i % 2 === 1 ? parseFloat(p) : null));
    if (!nums.some((n) => n !== null)) return;
    const r = el.getBoundingClientRect();
    if (r.top < innerHeight * 0.9 && r.bottom > 0) return; // already on screen at load: leave it
    el.style.display = 'inline-block'; el.style.minWidth = `${r.width}px`;
    const fmt = (k: number) => parts.map((p, i) => {
      const n = nums[i]; if (n === null) return p;
      const dec = (p.split('.')[1] ?? '').length;
      return (n * k).toFixed(dec);
    }).join('');
    el.textContent = fmt(0);
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now(); const dur = 1500;
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / dur);
        const k = 1 - Math.pow(1 - t, 4);
        el.textContent = t < 1 ? fmt(k) : value;
        if (t < 1) requestAnimationFrame(step);
      };
      setTimeout(() => requestAnimationFrame(step), 180);
    }, { rootMargin: '0px 0px -10% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [value]);
  return <span ref={ref} className={className}>{value}</span>;
}

/**
 * Side index for a pinned scroll story: numbered dots joined by progress bars, one per chapter.
 * Each chapter is an element on the page (by id); its bar fills as that chapter is read
 * (window [a, b], default: from its top crossing 55% of the viewport to its bottom crossing it).
 * The chapter being read gets data-on="1", finished ones data-done="1"; links jump to chapters.
 * Vertical on lg, a compact segmented bar below lg. Place it in a sticky column, e.g.
 *   <div className="lg:sticky lg:top-28 lg:self-start"><StoryIndex items={...} /></div>
 */
export function StoryIndex({ items, className, label = 'Chapters', cue = true, window: win }: {
  items: { id: string; label: string }[]; className?: string; label?: string; cue?: boolean; window?: [number, number];
}) {
  const ref = useRef<HTMLElement>(null);
  const key = items.map((i) => i.id).join('|');
  const a = win?.[0] ?? 0.55; const b = win?.[1] ?? 0.55;
  useEffect(() => {
    const nav = ref.current; if (!nav) return;
    const ids = key.split('|');
    const lis = [...nav.querySelectorAll<HTMLElement>('[data-si]')];
    const vals = ids.map(() => 0);
    let active = -2;
    const paint = (i: number, v: number) => {
      vals[i] = v;
      lis[i]?.style.setProperty('--cp', v.toFixed(4));
      let on = -1;
      vals.forEach((x, k) => { if (x > 0) on = k; });
      if (on === active) return;
      active = on;
      lis.forEach((li, k) => { li.dataset.on = k === Math.max(0, on) ? '1' : '0'; li.dataset.done = k < on ? '1' : '0'; });
      nav.dataset.end = on === ids.length - 1 && vals[on] >= 1 ? '1' : '0';
    };
    const offs = ids.map((id, i) => {
      const el = document.getElementById(id);
      return el ? register(el, 'rp', a, b, null, (v) => paint(i, v)) : () => {};
    });
    return () => offs.forEach((f) => f());
  }, [key, a, b]);
  return (
    <nav ref={ref} aria-label={label} className={`kit-sindex ${className ?? ''}`}>
      <ol>
        {items.map((it, i) => (
          <li key={it.id} data-si data-on={i === 0 ? '1' : '0'}>
            <a href={`#${it.id}`}>
              <span className="si-dot" aria-hidden><i /></span>
              <span className="si-n">{String(i + 1).padStart(2, '0')}</span>
              <span className="si-label">{it.label}</span>
            </a>
            <span className="si-bar" aria-hidden><i /></span>
          </li>
        ))}
      </ol>
      {cue && <p className="si-cue" aria-hidden><span>Scroll</span><i /></p>}
    </nav>
  );
}
