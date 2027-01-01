'use client';
import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { clamp01, passProgress, prefersReduced, useEnter, useFrameWhileVisible, useRunWhileVisible } from './loop';

/* Smaller storyline pieces used across the inner pages. */

/* ------------------------------------------------------------------ */
/** Counts up to a figure once it is on screen. Keeps any prefix/suffix (₹, +, %, lakh…). */
export function CountUp({ value, className, duration = 1600 }: { value: string; className?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const m = value.match(/^([^\d]*)([\d,]+(?:\.\d+)?)(.*)$/);
    if (!m) return;
    const [, pre, num, post] = m;
    const target = parseFloat(num.replace(/,/g, ''));
    const dec = (num.split('.')[1] ?? '').length;
    const fmt = (v: number) => pre + (num.includes(',') ? v.toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec)) + post;
    el.textContent = fmt(0);
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const step = (t: number) => {
        const k = clamp01((t - t0) / duration);
        el.textContent = fmt(target * (1 - Math.pow(1 - k, 3)));
        if (k < 1) raf = requestAnimationFrame(step); else el.textContent = value;
      };
      raf = requestAnimationFrame(step);
    }, { rootMargin: '0px 0px -15% 0px' });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [value, duration]);
  return <span ref={ref} className={className}>{value}</span>;
}

/* ------------------------------------------------------------------ */
/** A cycle of stages on a ring: stages light in turn and a signal keeps circling. */
export function Cycle({ stages, centre, sub }: { stages: string[]; centre: string; sub?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEnter(ref);
  useRunWhileVisible(ref);
  const R = 205, C = 300;
  return (
    <div ref={ref} className="cy relative mx-auto aspect-square w-full max-w-[560px]">
      <svg viewBox="0 0 600 600" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
        <defs>
          <radialGradient id="cy-glow"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset=".4" stopColor="#a9d6ff" stopOpacity=".4" /><stop offset="1" stopColor="#3d8bff" stopOpacity="0" /></radialGradient>
          <radialGradient id="cy-core"><stop offset="0" stopColor="#3d8bff" stopOpacity=".22" /><stop offset="1" stopColor="#3d8bff" stopOpacity="0" /></radialGradient>
        </defs>
        <circle cx={C} cy={C} r={R + 70} fill="url(#cy-core)" />
        <circle cx={C} cy={C} r={R} className="cy-base" />
        <circle cx={C} cy={C} r={R} pathLength={1} className="cy-lit" transform={`rotate(-90 ${C} ${C})`} />
        <circle cx={C} cy={C} r={R - 34} className="cy-inner" />
        <g className="cy-orbit"><circle cx={C} cy={C - R} r="22" fill="url(#cy-glow)" /><circle cx={C} cy={C - R} r="3.4" fill="#fff" /></g>
      </svg>
      {stages.map((s, i) => {
        const a = (-90 + (360 / stages.length) * i) * (Math.PI / 180);
        const x = C + Math.cos(a) * R, y = C + Math.sin(a) * R;
        const lx = C + Math.cos(a) * (R + 50 + Math.abs(Math.cos(a)) * 58), ly = C + Math.sin(a) * (R + 46);
        return (
          <div key={s}>
            <span className="cy-node" style={{ left: `${(x / 6).toFixed(2)}%`, top: `${(y / 6).toFixed(2)}%`, transitionDelay: `${0.5 + i * 0.32}s` }}><span /></span>
            <span className="cy-label" style={{ left: `${(lx / 6).toFixed(2)}%`, top: `${(ly / 6).toFixed(2)}%`, transitionDelay: `${0.6 + i * 0.32}s` }}>
              <span className="hud hud-ink !text-[10px]">{String(i + 1).padStart(2, '0')}</span>
              <span className="mt-1 block text-[15px] font-semibold uppercase tracking-[0.08em] text-white">{s}</span>
            </span>
          </div>
        );
      })}
      <div className="cy-centre absolute left-1/2 top-1/2 w-[46%] -translate-x-1/2 -translate-y-1/2 text-center">
        <p className="hud hud-ink">{centre}</p>
        {sub && <p className="body-c mt-3 !text-[13.5px] !leading-snug">{sub}</p>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/** A selection funnel: bars narrow in proportion to each figure as it counts up. */
export function Funnel({ rows, aside }: { rows: { v: number; l: string }[]; aside?: { v: number; l: string } }) {
  const ref = useRef<HTMLDivElement>(null);
  useEnter(ref);
  const max = Math.max(...rows.map((r) => r.v));
  return (
    <div ref={ref} className="fn grid gap-px border border-[var(--line)] bg-[var(--line)] lg:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
      <div className="grid gap-7 bg-[var(--bg)] p-8 lg:p-12">
        {rows.map((r, i) => (
          <div key={r.l} className="fn-row" style={{ ['--w' as string]: `${(r.v / max) * 100}%`, ['--d' as string]: `${i * 0.35}s` }}>
            <div className="flex items-baseline justify-between gap-6">
              <p className="body-c !text-[15px]">{r.l}</p>
              <CountUp value={String(r.v)} className="title-c tabular-nums !text-[clamp(28px,2.6vw,44px)]" />
            </div>
            <span className="fn-track"><span className="fn-fill" /></span>
          </div>
        ))}
      </div>
      {aside && (
        <div className="flex flex-col justify-between gap-8 bg-[var(--bg)] p-8 lg:p-12">
          <p className="hud">Alongside</p>
          <div>
            <CountUp value={String(aside.v)} className="title-xl block tabular-nums !text-[clamp(40px,4vw,64px)]" />
            <p className="body-c mt-3 !text-[15px]">{aside.l}</p>
          </div>
          <span className="fn-council" aria-hidden>{Array.from({ length: aside.v }, (_, k) => <i key={k} style={{ transitionDelay: `${1.2 + k * 0.08}s` }} />)}</span>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/** Many delivered systems converging into one governed layer. */
export function Converge({ items, core }: { items: { href: string; tag: string; title: string }[]; core: { tag: string; title: string; body: string; href: string } }) {
  const ref = useRef<HTMLDivElement>(null);
  useEnter(ref);
  useRunWhileVisible(ref);
  const W = 1200, H = 460, X0 = 360, CX = 770, CY = H / 2;
  const ys = items.map((_, i) => 46 + ((H - 92) * i) / Math.max(1, items.length - 1));
  return (
    <div ref={ref} className="cv">
      <div className="relative hidden aspect-[1200/460] w-full lg:block">
        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
          <defs><linearGradient id="cv-g" x1="0" x2="1"><stop offset="0" stopColor="#3d8bff" stopOpacity=".5" /><stop offset="1" stopColor="#cfe6ff" /></linearGradient></defs>
          {ys.map((y, i) => {
            const d = `M${X0},${y} C${X0 + 240},${y} ${CX - 260},${CY} ${CX - 70},${CY}`;
            return (
              <g key={i}>
                <path d={d} className="cv-base" />
                <path d={d} pathLength={1} className="cv-lit" stroke="url(#cv-g)" style={{ transitionDelay: `${0.2 + i * 0.12}s` }} />
                <path d={d} pathLength={1} className="cv-pk" style={{ animationDelay: `${i * -0.5}s` }} />
              </g>
            );
          })}
          <rect x={CX - 70} y={CY - 70} width="140" height="140" className="cv-core" transform={`rotate(45 ${CX} ${CY})`} />
          <rect x={CX - 48} y={CY - 48} width="96" height="96" className="cv-core2" transform={`rotate(45 ${CX} ${CY})`} />
        </svg>
        {items.map((it, i) => (
          <Link key={it.href} href={it.href} className="cv-item group" style={{ right: `${((W - X0 + 18) / W) * 100}%`, top: `${(ys[i] / H) * 100}%`, transitionDelay: `${i * 0.12}s` }}>
            <span className="hud hud-ink !text-[10px]">{it.tag}</span>
            <span className="block text-[13.5px] font-semibold uppercase tracking-[0.03em] text-white group-hover:text-[var(--ice)]">{it.title}</span>
          </Link>
        ))}
        <Link href={core.href} className="cv-coretext group" style={{ left: `${((CX + 100) / W) * 100}%`, top: '50%' }}>
          <span className="hud hud-ink">{core.tag}</span>
          <span className="mt-2 block text-[clamp(18px,1.5vw,24px)] font-semibold uppercase leading-tight tracking-[0.02em] text-white">{core.title}</span>
          <span className="body-c mt-3 block !text-[14px]">{core.body}</span>
          <span className="hud mt-4 inline-flex items-center gap-2 text-ink-2 group-hover:text-white">Explore <span className="arrow">→</span></span>
        </Link>
      </div>
      {/* phones */}
      <div className="lg:hidden">
        <ul className="cv-mlist">
          {items.map((it, i) => (
            <li key={it.href} style={{ transitionDelay: `${i * 0.08}s` }}><Link href={it.href} className="block"><span className="hud hud-ink !text-[10px]">{it.tag}</span><span className="mt-1 block text-[14px] font-semibold uppercase tracking-[0.03em] text-white">{it.title}</span></Link></li>
          ))}
        </ul>
        <Link href={core.href} className="cv-mcore block">
          <span className="hud hud-ink">{core.tag}</span>
          <span className="mt-2 block text-[18px] font-semibold uppercase tracking-[0.02em] text-white">{core.title}</span>
          <span className="body-c mt-2 block !text-[14px]">{core.body}</span>
        </Link>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/** A vertical signal line that fills alongside a column of content as it is read. */
export function Spine({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const head = useRef<HTMLSpanElement>(null);
  useFrameWhileVisible(ref, () => {
    const el = ref.current; if (!el) return;
    const k = passProgress(el, 0.7, 0.55);
    if (fill.current) fill.current.style.transform = `scaleY(${k.toFixed(4)})`;
    if (head.current) head.current.style.top = `${(k * 100).toFixed(3)}%`;
  });
  return (
    <div ref={ref} className={`sp relative ${className ?? ''}`}>
      <span className="sp-line" aria-hidden><span ref={fill} className="sp-fill" /><span ref={head} className="sp-head" /></span>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/** Slow vertical drift inside a frame (portraits, images) as the page scrolls. */
export function Drift({ children, amount = 26, className }: { children: ReactNode; amount?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  useFrameWhileVisible(ref, () => {
    const el = ref.current, i = inner.current; if (!el || !i) return;
    const soft = prefersReduced() ? 0.45 : 1; // reduced motion: keep the drift, just smaller
    const r = el.getBoundingClientRect();
    const k = clamp01((innerHeight - r.top) / (innerHeight + r.height)) - 0.5;
    i.style.transform = `translate3d(0, ${(-k * amount * soft).toFixed(2)}px, 0) scale(1.07)`;
  }, '10% 0px');
  return (
    <div ref={ref} className={`relative h-full w-full overflow-hidden ${className ?? ''}`}>
      <div ref={inner} className="h-full w-full will-change-transform" style={{ transform: 'scale(1.07)' }}>{children}</div>
      <span className="drift-scan" aria-hidden />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/** Reporting lines from a heading into a grid below it (desktop). */
export function TeamWire() {
  const ref = useRef<HTMLDivElement>(null);
  useEnter(ref);
  return (
    <div ref={ref} className="tw relative mb-0 hidden h-16 md:block" aria-hidden>
      <span className="tw-stem" />
      <span className="tw-bus tw-bus-md" /><span className="tw-bus tw-bus-xl" />
      {[1, 3].map((k) => <span key={`m${k}`} className="tw-drop tw-md" style={{ left: `${k * 25}%` }} />)}
      {[1, 3, 5].map((k) => <span key={`x${k}`} className="tw-drop tw-xl" style={{ left: `${(k * 100) / 6}%` }} />)}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/** A short pathway of stages joined by a line that a signal keeps travelling. */
export function PathChips({ stages }: { stages: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEnter(ref);
  return (
    <div ref={ref} className="pc">
      <span className="pc-line" aria-hidden><span className="pc-fill" /><span className="pc-run" /></span>
      <ol className="relative grid grid-cols-5 gap-2">
        {stages.map((s, i) => (
          <li key={s} className="pc-chip" style={{ transitionDelay: `${0.25 + i * 0.22}s` }}>
            <span className="pc-dot" />
            <span className="hud hud-ink !text-[9.5px] max-lg:!text-[11px]">{String(i + 1).padStart(2, '0')}</span>
            <span className="mt-1 block text-[12.5px] font-semibold uppercase tracking-[0.06em] text-white sm:text-[14px]">{s}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/** Live office time in Bengaluru. */
export function LocalTime() {
  const [t, setT] = useState('');
  useEffect(() => {
    const f = new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' });
    const up = () => setT(f.format(new Date()));
    up();
    const id = setInterval(up, 15000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="lt inline-flex items-center gap-3">
      <span className="lt-dot" aria-hidden />
      <span className="hud">Bengaluru · <span className="text-white tabular-nums">{t || '--:--'}</span> IST</span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/** A wire that draws across a row of outcome figures, lighting a node at each. */
export function OutcomeWire({ n, children }: { n: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEnter(ref, '0px 0px -20% 0px');
  return (
    <div ref={ref} className="ow relative">
      <span className="ow-line" aria-hidden>
        <span className="ow-fill" />
        {Array.from({ length: n }, (_, i) => <i key={i} style={{ left: `${((i + 0.5) / n) * 100}%`, transitionDelay: `${0.3 + (i + 0.5) / n * 1.4}s` }} />)}
      </span>
      {children}
    </div>
  );
}
