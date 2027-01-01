'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { MARK_B, MARK_DOTS, MARK_EXTENT } from '@/lib/logoData';

/* ==================================================================
   The closing scene. The Bharath Lighthouse mark, built from its own
   halftone ring, hangs in a soft pearl light: the plaque turns gently
   toward the pointer, a highlight moves across the studs like light
   on metal, and a slow signal radiates outward from the disc. The
   ring charges in, clockwise, as the scene arrives, the same way the
   loop-back ring charges. Plain 2D canvas: no extra WebGL context,
   paused whenever it is off screen.
   ================================================================== */

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (v: number) => v * v * (3 - 2 * v);
const hash = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

type Dot = { x: number; y: number; r: number; rr: number; a01: number; seed: number };
const DOTS: Dot[] = MARK_DOTS.map(([x, y, r], i) => ({
  x, y, r,
  rr: Math.hypot(x, y),
  a01: ((Math.atan2(x, -y) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2),
  seed: hash(i),
}));

/** a softly domed stud, lit from the upper left, with a cool rim: the printed dot made physical */
function studSprite(px: number) {
  const c = document.createElement('canvas'); c.width = c.height = px;
  const g = c.getContext('2d')!; const h = px / 2;
  const fill = g.createRadialGradient(px * 0.38, px * 0.34, px * 0.02, h, h, h);
  fill.addColorStop(0, '#ffffff'); fill.addColorStop(0.28, '#e3e9f2'); fill.addColorStop(0.72, '#97a3b7'); fill.addColorStop(1, '#5b6780');
  g.fillStyle = fill; g.beginPath(); g.arc(h, h, h - 1, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(140,185,255,.55)'; g.lineWidth = px * 0.045; g.beginPath(); g.arc(h, h, h - px * 0.06, Math.PI * 0.15, Math.PI * 0.95); g.stroke();
  return c;
}
function glowSprite(px: number) {
  const c = document.createElement('canvas'); c.width = c.height = px;
  const g = c.getContext('2d')!; const h = px / 2;
  const f = g.createRadialGradient(h, h, 0, h, h, h);
  f.addColorStop(0, 'rgba(150,200,255,.9)'); f.addColorStop(0.35, 'rgba(110,165,255,.35)'); f.addColorStop(1, 'rgba(90,140,255,0)');
  g.fillStyle = f; g.fillRect(0, 0, px, px);
  return c;
}

export default function FooterScene({ children }: { children: ReactNode }) {
  const wrap = useRef<HTMLElement>(null);
  const cvs = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = wrap.current, c = cvs.current;
    if (!el || !c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const stud = studSprite(64), glow = glowSprite(64);
    const bPath = new Path2D(MARK_B);
    let W = 0, H = 0, dpr = 1, raf = 0, visible = false, enter = 0, last = 0;
    const ptr = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, live: 0 };
    const glows: number[] = [];

    // the words arrive with the scene; without script they are simply there
    if (el.getBoundingClientRect().top > innerHeight * 0.8) el.dataset.armed = '1';

    const resize = () => {
      const r = el.getBoundingClientRect();
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      if (W * H * dpr * dpr > 2.6e6) dpr = Math.sqrt(2.6e6 / (W * H));
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
      if (!raf && visible) draw(performance.now());
    };

    const layout = () => {
      if (W >= 1024) return { cx: W * 0.71, cy: H * 0.5, R: Math.min(H * 0.4, W * 0.24) };
      // phones and tablets: the mark sits above the statement (the CSS leaves it that space)
      return { cx: W * 0.5, cy: Math.min(H * 0.25, 190), R: Math.min(W * 0.34, 150) };
    };

    const draw = (now: number) => {
      const t = now / 1000;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
      // pointer, damped; with no pointer the plaque drifts on its own, slowly
      if (performance.now() - ptr.live > 2600) { ptr.tx = 0.5 + Math.sin(t * 0.23) * 0.2; ptr.ty = 0.5 + Math.cos(t * 0.17) * 0.14; }
      const kf = 1 - Math.pow(0.02, dt);
      ptr.x += (ptr.tx - ptr.x) * kf; ptr.y += (ptr.ty - ptr.y) * kf;
      // how far the scene has arrived on screen
      const rect = el.getBoundingClientRect();
      // on home the film's own 3D mark is still above the footer as it rises: this ring charges in only as
      // the footer covers it (top edge from 45% of the screen to the top), so the mark is handed over, not doubled
      const e = document.documentElement.hasAttribute('data-home')
        ? ease(clamp((innerHeight * 0.45 - rect.top) / (innerHeight * 0.45)))
        : ease(clamp((innerHeight - rect.top) / (Math.min(innerHeight, H) * 0.95)));
      enter += (e - enter) * (1 - Math.pow(0.004, dt));

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const { cx, cy: cy0, R } = layout();
      const cy = cy0 + (1 - enter) * 70;
      const s = (R / MARK_EXTENT) * (0.88 + 0.12 * enter) * (1 + 0.008 * Math.sin(t * 0.7));

      // pearl aura: the little light the page needs, blended out to black on every side
      ctx.globalCompositeOperation = 'source-over';
      const aura = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 2.1);
      aura.addColorStop(0, `rgba(226,234,246,${0.34 * enter})`);
      aura.addColorStop(0.28, `rgba(176,200,236,${0.16 * enter})`);
      aura.addColorStop(0.62, `rgba(96,132,196,${0.05 * enter})`);
      aura.addColorStop(1, 'rgba(40,60,110,0)');
      ctx.fillStyle = aura; ctx.fillRect(0, 0, W, H);

      const ry = (ptr.x - 0.5) * 0.52;
      const rx = -(ptr.y - 0.5) * 0.38 + (1 - enter) * 0.55;
      const cX = Math.cos(rx), sX = Math.sin(rx), cY = Math.cos(ry), sY = Math.sin(ry);
      const F = 1500;
      // a highlight that moves opposite the pointer, like a lamp reflected in the studs
      const hx = cx + (0.5 - ptr.x) * R * 1.7, hy = cy + (0.5 - ptr.y) * R * 1.3 - R * 0.25;
      const sig2 = 2 * (R * 0.5) * (R * 0.5);

      glows.length = 0;
      for (let i = 0; i < DOTS.length; i++) {
        const d = DOTS[i];
        const show = clamp(enter * 1.5 - d.a01 * 0.5);
        if (show <= 0.01) continue;
        const pulse = Math.pow(Math.max(0, Math.sin(d.rr * 3.4 - t * 1.5)), 12);
        const spread = 1 + (1 - show) * (0.28 + 0.3 * d.seed);
        const x = d.x * s * spread, y = d.y * s * spread, z = pulse * 0.2 * s;
        const x1 = x * cY + z * sY, z1 = -x * sY + z * cY;
        const y2 = y * cX - z1 * sX, z2 = y * sX + z1 * cX;
        const k = F / (F - z2);
        const px = cx + x1 * k, py = cy + y2 * k;
        const size = d.r * s * k * 2 * (1 + pulse * 0.22);
        const spec = Math.exp(-((px - hx) * (px - hx) + (py - hy) * (py - hy)) / sig2);
        const twinkle = hash(i * 7.3 + Math.floor(t * 0.6 + d.seed * 3)) > 0.986 ? 0.4 : 0;
        ctx.globalAlpha = clamp((0.4 + 0.22 * d.seed + 0.55 * spec + 0.5 * pulse + twinkle) * show);
        ctx.drawImage(stud, px - size / 2, py - size / 2, size, size);
        if (pulse > 0.12 || twinkle) glows.push(px, py, size, Math.max(pulse, twinkle) * show);
      }
      // the signal: a cool bloom on the studs it passes
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < glows.length; i += 4) {
        const sz = glows[i + 2] * 3.4;
        ctx.globalAlpha = glows[i + 3] * 0.32;
        ctx.drawImage(glow, glows[i] - sz / 2, glows[i + 1] - sz / 2, sz, sz);
      }

      // the disc with the B, a touch in front of the ring, upright
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = clamp(enter * 1.3);
      const zc = 0.12 * s;
      const xc = zc * sY, zc1 = zc * cY, yc = -zc1 * sX, zc2 = zc1 * cX, kc = F / (F - zc2);
      const a = s * kc * cY, b = s * kc * sY * sX, dd = s * kc * cX;
      ctx.setTransform(dpr * a, dpr * b, 0, dpr * dd, dpr * (cx + xc * kc), dpr * (cy + yc * kc));
      ctx.shadowColor = `rgba(120,175,255,${0.42 * enter})`;
      ctx.shadowBlur = R * 0.22 * dpr;
      const disc = ctx.createRadialGradient(-0.34, -0.4, 0.04, 0, 0, 1.04);
      disc.addColorStop(0, '#ffffff'); disc.addColorStop(0.5, '#e6ecf4'); disc.addColorStop(1, '#b7c2d2');
      ctx.fillStyle = disc; ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
      const ink = ctx.createLinearGradient(0, -0.5, 0, 0.5);
      ink.addColorStop(0, '#2b52a8'); ink.addColorStop(1, '#16306e');
      ctx.fillStyle = ink; ctx.fill(bPath, 'evenodd');
      ctx.lineWidth = 0.018; ctx.strokeStyle = 'rgba(169,214,255,.55)';
      ctx.beginPath(); ctx.arc(0, 0, 1.004, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    };

    const loop = (now: number) => { raf = 0; if (!visible || document.hidden) return; draw(now); raf = requestAnimationFrame(loop); };
    const start = () => { if (!raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); } };

    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible) start(); else { cancelAnimationFrame(raf); raf = 0; }
    }, { rootMargin: '120px 0px' });
    io.observe(el);
    const words = new IntersectionObserver(([en]) => { if (en.isIntersecting) { el.dataset.in = '1'; words.disconnect(); } }, { threshold: 0.28 });
    words.observe(el);
    const ro = new ResizeObserver(resize); ro.observe(el);
    resize();

    const onMove = (ev: PointerEvent) => {
      if (!visible || ev.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      ptr.tx = clamp((ev.clientX - r.left) / r.width, -0.2, 1.2);
      ptr.ty = clamp((ev.clientY - r.top) / r.height, -0.2, 1.2);
      ptr.live = performance.now();
    };
    const onVis = () => { if (!document.hidden) start(); };
    addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelAnimationFrame(raf); raf = 0;
      io.disconnect(); words.disconnect(); ro.disconnect();
      removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  return (
    <section ref={wrap} className="ft-scene">
      <canvas ref={cvs} className="ft-canvas" aria-hidden />
      <div className="ft-scene-inner">{children}</div>
    </section>
  );
}
