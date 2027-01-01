import { MARK_B, MARK_DOTS, WORD_BHARATH, WORD_LIGHTHOUSE } from '@/lib/logoData';
import type { MarkLayout } from './markLayout';

/** What the loader says while it works: plain words, tied to the mission. */
export const STATUS = ['Reading the Acts and rules', 'Mapping every department', 'Securing the sovereign boundary', ''] as const;

/** The page colour under everything (matches the hero frame's background). */
export const BASE: [number, number, number] = [1, 2, 3];

type RGB = [number, number, number];
const ICE: RGB = [169, 214, 255];
const FLASH: RGB = [232, 243, 255];
const GREY: RGB = [144, 152, 168]; // the logo's own grey (#9098A8)
const DISC = '#eef2fa';
const LETTER = '#07090e';

const TAU = Math.PI * 2;
const c01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => { const x = c01((v - a) / (b - a)); return x * x * (3 - 2 * x); };
const easeOut = (x: number, p = 3) => 1 - Math.pow(1 - c01(x), p);
const easeInOut = (x: number) => { x = c01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const backOut = (x: number) => { x = c01(x); const a = 1.9, b = a + 1; return 1 + b * Math.pow(x - 1, 3) + a * Math.pow(x - 1, 2); };
const rgba = (c: RGB, a: number) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a < 0 ? 0 : a > 1 ? 1 : a})`;
const mixc = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** Additive glow around the mark, in disc radii → rgb; matched to the hero frame so the hand-over is seamless. */
export const AURA: [number, number, number, number][] = [
  [0, 46, 76, 134], [1.0, 42, 64, 108], [1.35, 32, 50, 86], [2.0, 14, 31, 55], [2.6, 7, 21, 40],
  [3.1, 3, 14, 29], [3.9, 0, 4, 13], [4.9, 0, 1, 3], [5.9, 0, 0, 0],
];
function auraAt(rd: number, o: number[]) {
  for (let i = 1; i < AURA.length; i++) {
    const b = AURA[i];
    if (rd <= b[0]) {
      const a = AURA[i - 1]; const k = (rd - a[0]) / (b[0] - a[0]);
      o[0] = a[1] + (b[1] - a[1]) * k; o[1] = a[2] + (b[2] - a[2]) * k; o[2] = a[3] + (b[3] - a[3]) * k; return;
    }
  }
  o[0] = o[1] = o[2] = 0;
}

/** bounding box of an absolute M/L/Z path */
function bbox(d: string) {
  const n = (d.match(/-?\d*\.?\d+(?:e-?\d+)?/g) || []).map(Number);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i + 1 < n.length; i += 2) { x0 = Math.min(x0, n[i]); x1 = Math.max(x1, n[i]); y0 = Math.min(y0, n[i + 1]); y1 = Math.max(y1, n[i + 1]); }
  return { x0, y0, x1, y1 };
}
/*
 * The name on one line, "bharath lighthouse", set from the logo's own lettering: the two words of the stacked
 * lockup are placed side by side, tops aligned (both open on an ascender, so their baselines line up too).
 */
const BB = bbox(WORD_BHARATH), BL = bbox(WORD_LIGHTHOUSE);
const ASC = BB.y1 - BB.y0;
const SPACE = ASC * 0.36;
const LINE_DX = BB.x1 - BB.x0 + SPACE - BL.x0;
/** one-line wordmark size in path units (height includes the descender of the g) */
export const LINE_W = BB.x1 - BB.x0 + SPACE + (BL.x1 - BL.x0);
export const LINE_H = Math.max(ASC, BL.y1 - BL.y0);

function rng(seed: number) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

/** Longest subpath of an M/L/Z polyline path, for stroke-drawing it. */
function polyLen(d: string) {
  const tok = d.match(/[MLZmlz]|-?\d*\.?\d+(?:e-?\d+)?/g) || [];
  let best = 0, cur = 0, sx = 0, sy = 0, px = 0, py = 0, cmd = 'M';
  for (let i = 0; i < tok.length; i++) {
    const s = tok[i];
    if (/[MLZmlz]/.test(s)) {
      cmd = s.toUpperCase();
      if (cmd === 'Z') { cur += Math.hypot(sx - px, sy - py); px = sx; py = sy; }
      continue;
    }
    const x = +s, y = +tok[++i];
    if (cmd === 'M') { best = Math.max(best, cur); cur = 0; sx = px = x; sy = py = y; cmd = 'L'; }
    else { cur += Math.hypot(x - px, y - py); px = x; py = y; }
  }
  return Math.max(best, cur);
}

type Dot = {
  x: number; y: number; r: number; rr: number; k: number; thread: boolean; F: number;
  j1: number; j2: number; launch: number; land: number;
};

export type Geo = MarkLayout & {
  /** boundary (progress) ring radius */ Rt: number;
  /** hand-over aperture: fully open inside Rh - Fh, closed beyond Rh */ Rh: number; Fh: number;
  wordH: number; wordW: number; wordX: number; wordY: number;
  statusY: number; enterY: number; readY: number; fs: number;
};

/** space between the boundary ring and the name, and the name's size, for a layout */
function wordSize(L: MarkLayout) {
  const D = L.disc, Rx = L.ring;
  const Rt = Rx + Math.max(10, 0.36 * D);
  const gap = Math.max(22, 0.62 * D);
  const wordW = Math.min(L.W * 0.8, 2 * Rx * 1.1, 420);
  const wordH = (wordW * LINE_H) / LINE_W;
  return { Rt, gap, wordW, wordH };
}

export function makeGeo(L: MarkLayout): Geo {
  const D = L.disc, Rx = L.ring;
  const { Rt, gap, wordW, wordH } = wordSize(L);
  const Rh = Rx + 1.05 * D, Fh = 0.6 * D;
  const wordY = L.cy + Rt + gap;
  const statusY = wordY + wordH + Math.max(28, 0.5 * D);
  return {
    ...L, Rt, Rh, Fh, wordH, wordW, wordX: L.cx - wordW / 2, wordY,
    statusY, enterY: statusY + 26, readY: L.cy - Rt - 13, fs: L.W < 640 ? 9.5 : 10.5,
  };
}

/** The same mark, with the whole lockup (mark above, name below) centred on the screen. */
export function centredLayout(hero: MarkLayout): MarkLayout {
  const { gap, wordH } = wordSize(hero);
  // group: from the top of the boundary ring to the foot of the name
  const cy = (hero.H - gap - wordH) / 2;
  return { ...hero, cx: hero.W / 2, cy };
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/:-';

/**
 * The loader picture, drawn on a 2D canvas: the mark gathers itself from threads of light,
 * the boundary closes, and the disc fills. Everything is a pure function of time and progress,
 * so the same frame can be re-drawn without the mark for the cloth hand-over.
 */
export class LoaderArt {
  cv: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  dpr = 1;
  g!: Geo;
  slow: number;
  mono = 'ui-monospace, monospace';
  private dots: Dot[];
  private bPath = new Path2D(MARK_B);
  private wB = new Path2D(WORD_BHARATH);
  private wL = new Path2D(WORD_LIGHTHOUSE);
  private bLen = polyLen(MARK_B);
  /** the name on one line, in path units */
  private lnB = new Path2D();
  private lnL = new Path2D();
  private lnAll = new Path2D();
  /** where the lockup sits centred, and where the hero's mark is: the mark glides from one to the other */
  private Lc!: MarkLayout;
  private Lh!: MarkLayout;
  /** 0 → 1: the glide from the centred lockup to the hero's mark (the name and status fade on the way) */
  glide = 0;
  private grid: HTMLCanvasElement | null = null;
  private aura: HTMLCanvasElement | null = null;
  private halo: HTMLCanvasElement | null = null;
  private glow: HTMLCanvasElement;
  private tmp = [0, 0, 0];

  /* timeline state */
  t = 0;
  P = 0; // progress shown (0..1)
  Pd = 0; // progress as the dots show it (never faster than they can travel)
  ackT = -1; // the moment everything has arrived
  readyAt = -1; // when the entry may appear
  private status = 0;
  private statusT = 0;
  private prevStatus = -1;
  private lastLand = 0;
  private launched = 0;

  constructor(cv: HTMLCanvasElement, slow = 1) {
    this.cv = cv;
    this.ctx = cv.getContext('2d', { alpha: false })!;
    this.slow = slow;
    const mB = new DOMMatrix().translate(-BB.x0, -BB.y0), mL = new DOMMatrix().translate(LINE_DX, -BL.y0);
    this.lnB.addPath(this.wB, mB); this.lnL.addPath(this.wL, mL);
    this.lnAll.addPath(this.wB, mB); this.lnAll.addPath(this.wL, mL);
    const R = rng(20261223);
    let kmax = 0;
    this.dots = MARK_DOTS.map(([x, y, r]) => {
      let th = Math.atan2(x, -y); if (th < 0) th += TAU; // clockwise from 12 o'clock
      const j1 = R(), j2 = R(), j3 = R(), j4 = R();
      const k = 0.86 * (th / TAU) + 0.14 * j1;
      kmax = Math.max(kmax, k);
      return { x, y, r, rr: Math.hypot(x, y), k, thread: j3 < 0.14 + 0.36 * (r / 0.1113), F: (0.72 + 0.3 * j4) * slow, j1, j2, launch: -1, land: -1 };
    });
    for (const d of this.dots) d.k /= kmax;
    this.glow = sprite(64, (g, s) => {
      const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.16, 'rgba(206,232,255,.85)');
      gr.addColorStop(0.42, 'rgba(169,214,255,.22)'); gr.addColorStop(1, 'rgba(169,214,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, s, s);
    });
    try {
      const f = getComputedStyle(document.documentElement).getPropertyValue('--font-geist-mono').trim();
      if (f) { this.mono = `${f}, ui-monospace, monospace`; document.fonts?.load(`10px ${f}`).catch(() => {}); }
    } catch { /* keep fallback */ }
  }

  /** Size the canvas and rebuild the cached layers. L is where the hero's mark sits (the glide's end). */
  resize(L: MarkLayout, dpr: number) {
    this.dpr = dpr;
    this.Lh = L;
    this.Lc = centredLayout(L);
    this.g = makeGeo(this.Lc);
    const { W, H } = L;
    this.cv.width = Math.floor(W * dpr); this.cv.height = Math.floor(H * dpr);
    this.grid = this.makeGrid();
    this.aura = this.makeAura();
    this.halo = this.makeHalo();
    this.setGlide(this.glide);
  }

  /** Move the mark along its glide (0 centred lockup … 1 the hero's mark). */
  setGlide(k: number) {
    this.glide = c01(k);
    const e = easeInOut(this.glide), a = this.Lc, b = this.Lh;
    this.g = makeGeo({ ...a, cx: lerp(a.cx, b.cx, e), cy: lerp(a.cy, b.cy, e), disc: lerp(a.disc, b.disc, e), ring: lerp(a.ring, b.ring, e) });
  }

  /** The settled final frame at the hero's mark, as it will look when the glide ends (for the cloth). */
  drawFinal(ctx: CanvasRenderingContext2D, t: number, mark: boolean) {
    const keepT = this.t, keepK = this.glide;
    this.t = t; this.setGlide(1);
    this.draw(ctx, mark, mark);
    this.t = keepT; this.setGlide(keepK);
  }

  private makeGrid() {
    const { W, H, cx, cy, ring } = this.g; const dpr = this.dpr;
    const c = document.createElement('canvas'); c.width = this.cv.width; c.height = this.cv.height;
    const g = c.getContext('2d')!; g.scale(dpr, dpr);
    const sp = 64;
    g.strokeStyle = 'rgba(176,190,214,.048)'; g.lineWidth = 1 / dpr;
    g.beginPath();
    for (let x = cx % sp; x < W; x += sp) { const X = Math.round(x * dpr) / dpr + 0.5 / dpr; g.moveTo(X, 0); g.lineTo(X, H); }
    for (let y = cy % sp; y < H; y += sp) { const Y = Math.round(y * dpr) / dpr + 0.5 / dpr; g.moveTo(0, Y); g.lineTo(W, Y); }
    g.stroke();
    // fade it out around the mark and toward the edges
    const Rm = Math.hypot(W, H) * 0.62;
    const m = g.createRadialGradient(cx, cy, 0, cx, cy, Rm);
    m.addColorStop(0, 'rgba(0,0,0,0)');
    m.addColorStop(Math.min(0.9, (ring * 1.1) / Rm), 'rgba(0,0,0,0)');
    m.addColorStop(Math.min(0.92, (ring * 1.9) / Rm), 'rgba(0,0,0,1)');
    m.addColorStop(0.7, 'rgba(0,0,0,.55)');
    m.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'destination-in'; g.fillStyle = m; g.fillRect(0, 0, W, H);
    return c;
  }

  /** Per-pixel, dithered (no banding in the dark gradient). */
  private makeAura() {
    const D = this.g.disc * this.dpr; const R = D * 6;
    const q = Math.min(1, 460 / R);
    const n = Math.max(8, Math.ceil(R * q) * 2);
    const c = document.createElement('canvas'); c.width = c.height = n;
    const g = c.getContext('2d')!; const im = g.createImageData(n, n); const d = im.data;
    const rnd = rng(7); const o = this.tmp; const h = n / 2; const unit = D * q;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const rd = Math.hypot(x + 0.5 - h, y + 0.5 - h) / unit; auraAt(rd, o);
      const i = (y * n + x) * 4; const dz = rnd() - 0.5;
      d[i] = o[0] + dz; d[i + 1] = o[1] + dz; d[i + 2] = o[2] + dz; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  private makeHalo() {
    const D = this.g.disc * this.dpr; const R = D * 2.2; const n = Math.ceil(R * 2);
    return sprite(n, (g, s) => {
      const gr = g.createRadialGradient(s / 2, s / 2, D * 0.96, s / 2, s / 2, s / 2);
      gr.addColorStop(0, 'rgba(196,222,255,.55)'); gr.addColorStop(0.22, 'rgba(150,196,255,.2)'); gr.addColorStop(1, 'rgba(120,170,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, s, s);
    });
  }

  /** Advance the story. P is the shown progress (0..1). */
  update(t: number, P: number) {
    this.t = t; this.P = P;
    const s = this.slow;
    const DOT0 = 0.85 * s;
    // dots never launch faster than they can be read
    this.Pd = Math.min(P, Math.max(0, (t - DOT0) / (2.35 * s)));
    if (t >= DOT0 && this.launched < this.dots.length) {
      for (const d of this.dots) {
        if (d.launch >= 0 || this.Pd < d.k * 0.985) continue;
        d.launch = t;
        d.land = t + (d.thread ? d.F : (0.18 + 0.2 * d.j2) * s);
        this.lastLand = Math.max(this.lastLand, d.land);
        this.launched++;
      }
    }
    if (this.ackT < 0 && P >= 1 && this.launched === this.dots.length && t >= this.lastLand + 0.05) {
      this.ackT = t;
      this.readyAt = t + 1.8 * s; // everything has settled: the frame is still from here
    }
    const st = this.ackT >= 0 ? 3 : this.Pd < 0.36 ? 0 : this.Pd < 0.7 ? 1 : 2;
    if (st !== this.status) { this.prevStatus = this.status; this.status = st; this.statusT = t; }
  }

  get statusText() { return STATUS[this.status]; }

  /** Draw the current frame into ctx (the visible canvas by default). mark / aura = false leave them out (cloth layers). */
  draw(ctx: CanvasRenderingContext2D = this.ctx, mark = true, aura = true) {
    const g = this.g; if (!g) return;
    const { W, H } = g; const t = this.t;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.fillStyle = rgba(BASE, 1); ctx.fillRect(0, 0, W, H);
    if (this.grid && this.glide < 1) { ctx.globalAlpha = 0.9 * smooth(0.2 * this.slow, 1.6 * this.slow, t) * (1 - this.glide); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(this.grid, 0, 0); ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); ctx.globalAlpha = 1; }
    if (aura) this.drawAura(ctx);
    if (mark) {
      this.drawGuides(ctx);
      this.drawThreads(ctx);
      this.drawDots(ctx);
      this.drawDisc(ctx);
    }
    this.drawWord(ctx);
    this.drawStatus(ctx);
  }

  private drawAura(ctx: CanvasRenderingContext2D) {
    if (!this.aura) return;
    const { cx, cy, disc } = this.g; const t = this.t; const s = this.slow;
    let a = (0.16 + 0.44 * this.Pd) * smooth(0.3 * s, 1.6 * s, t);
    if (this.ackT >= 0) a += (1 - a) * smooth(this.ackT, this.ackT + 0.9 * s, t);
    if (a <= 0.002) return;
    const R = disc * 6;
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
    ctx.drawImage(this.aura, cx - R, cy - R, R * 2, R * 2);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }

  /** Blueprint circles, the boundary ring with its ticks, the progress arc and the readout. */
  private drawGuides(ctx: CanvasRenderingContext2D) {
    const { cx, cy, disc: D, Rt } = this.g; const t = this.t; const s = this.slow; const ack = this.ackT;
    const out = ack >= 0 ? 1 - smooth(ack + 0.35 * s, ack + 0.95 * s, t) : 1;
    const rev = easeInOut((t - 0.5 * s) / (1.1 * s));
    if (rev <= 0 || out <= 0) return;
    const a0 = -Math.PI / 2, a1 = a0 + TAU * rev;
    // blueprint: the inner and outer edge of the halftone field
    ctx.lineWidth = 1; ctx.setLineDash([2, 5]);
    ctx.strokeStyle = rgba(ICE, 0.085 * out);
    ctx.beginPath(); ctx.arc(cx, cy, D * 1.12, a0, a1); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, D * 2.93, a0, a1); ctx.stroke();
    ctx.setLineDash([]);
    // boundary ticks (every 3°, majors every 30°)
    const n = 120; const shown = Math.floor(n * rev);
    ctx.beginPath();
    for (let i = 0; i < shown; i++) { if (i % 10 === 0) continue; const a = a0 + (i / n) * TAU; const c = Math.cos(a), si = Math.sin(a); ctx.moveTo(cx + c * Rt, cy + si * Rt); ctx.lineTo(cx + c * (Rt - 3), cy + si * (Rt - 3)); }
    ctx.strokeStyle = rgba([176, 190, 214], 0.11 * out); ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < shown; i += 10) { const a = a0 + (i / n) * TAU; const c = Math.cos(a), si = Math.sin(a); ctx.moveTo(cx + c * (Rt + 1.5), cy + si * (Rt + 1.5)); ctx.lineTo(cx + c * (Rt - 6), cy + si * (Rt - 6)); }
    ctx.strokeStyle = rgba([176, 190, 214], 0.24 * out); ctx.stroke();
    // the boundary itself: progress
    const p = this.Pd;
    if (p > 0.001) {
      const e = a0 + TAU * p;
      ctx.lineCap = 'round';
      ctx.strokeStyle = rgba(ICE, 0.82 * out); ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.arc(cx, cy, Rt, a0, e); ctx.stroke();
      ctx.lineCap = 'butt';
      if (ack < 0) this.spark(ctx, cx + Math.cos(e) * Rt, cy + Math.sin(e) * Rt, 14, 0.9 * out);
    }
    // the boundary closes: one glint runs round it
    if (ack >= 0) {
      const k = (t - ack) / (0.75 * s);
      if (k < 1) {
        const a = a0 + TAU * easeInOut(k);
        ctx.strokeStyle = rgba(FLASH, 0.9 * (1 - k));
        ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(cx, cy, Rt, a - 0.5, a); ctx.stroke();
        this.spark(ctx, cx + Math.cos(a) * Rt, cy + Math.sin(a) * Rt, 22, 1 - k * 0.6);
      }
    }
    // readout
    const ra = smooth(0.9 * s, 1.5 * s, t) * out;
    if (ra > 0.01) {
      ctx.font = `500 ${this.g.fs - 0.5}px ${this.mono}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = rgba([196, 210, 230], 0.55 * ra);
      ctx.fillText(String(Math.round(p * 100)).padStart(3, '0'), cx, this.g.readY);
    }
  }

  private drawThreads(ctx: CanvasRenderingContext2D) {
    const { cx, cy, disc: D, W, H } = this.g; const t = this.t;
    const Lg = Math.hypot(W, H) * 0.55;
    ctx.lineCap = 'round'; ctx.lineWidth = 0.9;
    const pts: number[] = [];
    for (const d of this.dots) {
      if (!d.thread || d.launch < 0) continue;
      const s = (t - d.launch) / d.F;
      if (s >= 1.26) continue;
      const tx = cx + d.x * D, ty = cy + d.y * D;
      const thT = Math.atan2(d.y, d.x);
      const thS = thT - 1.05 - 0.35 * d.j2, Rs = Lg * (0.92 + 0.3 * d.j2);
      const thQ = thT - 0.38, Rq = d.rr * D * 1.25 + Rs * 0.32;
      const sx = cx + Math.cos(thS) * Rs, sy = cy + Math.sin(thS) * Rs;
      const qx = cx + Math.cos(thQ) * Rq, qy = cy + Math.sin(thQ) * Rq;
      const ease = (v: number) => 1 - Math.pow(1 - c01(v), 2.2);
      const uh = ease(s), ut = ease(s - 0.24);
      if (uh - ut < 0.0005) continue;
      pts.length = 0;
      for (let i = 0; i <= 7; i++) {
        const u = ut + ((uh - ut) * i) / 7, m = 1 - u;
        pts.push(m * m * sx + 2 * m * u * qx + u * u * tx, m * m * sy + 2 * m * u * qy + u * u * ty);
      }
      const fade = smooth(0, 0.14, s);
      const gr = ctx.createLinearGradient(pts[0], pts[1], pts[14], pts[15]);
      gr.addColorStop(0, rgba(ICE, 0)); gr.addColorStop(1, rgba(ICE, 0.6 * fade));
      ctx.strokeStyle = gr;
      ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < 16; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.stroke();
      if (s < 1) this.spark(ctx, pts[14], pts[15], 7, 0.85 * fade);
    }
    ctx.lineCap = 'butt';
  }

  private drawDots(ctx: CanvasRenderingContext2D) {
    const { cx, cy, disc: D, ring } = this.g; const t = this.t; const s = this.slow; const ack = this.ackT;
    const waveOn = ack >= 0 && t > ack + 0.3 * s && t < ack + 1.7 * s;
    const wave = waveOn ? D * 0.9 + (ring + 0.6 * D - 0.9 * D) * easeOut((t - ack - 0.3 * s) / (1.2 * s), 2) : 0;
    const waveA = waveOn ? 1 - smooth(ack + 1.25 * s, ack + 1.7 * s, t) : 0;
    const settled = new Path2D(); let any = false;
    for (const d of this.dots) {
      if (d.land < 0 || t < d.land) continue;
      const age = t - d.land;
      const x = cx + d.x * D, y = cy + d.y * D;
      const r0 = d.r * 0.92 * D;
      let hl = 0;
      if (waveA > 0) { const q = (d.rr * D - wave) / (0.32 * D); hl = Math.exp(-q * q) * waveA; }
      const sc = backOut(age / (0.32 * s));
      const cool = smooth(0, 0.9 * s, age);
      if (sc >= 1 && cool >= 1 && hl < 0.01) { settled.moveTo(x + r0, y); settled.arc(x, y, r0, 0, TAU); any = true; continue; }
      const col = mixc(mixc(FLASH, GREY, cool), FLASH, hl * 0.75);
      const r = r0 * sc * (1 + 0.22 * hl);
      ctx.fillStyle = rgba(col, 1);
      ctx.beginPath(); ctx.arc(x, y, Math.max(0.01, r), 0, TAU); ctx.fill();
      if (age < 0.4 * s) this.spark(ctx, x, y, r0 * 4 + 8, (1 - age / (0.4 * s)) * (d.thread ? 0.55 : 0.32));
      if (d.thread && age < 0.6 * s) {
        const k = age / (0.6 * s);
        ctx.strokeStyle = rgba(ICE, 0.3 * (1 - k)); ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.arc(x, y, r0 + 2 + k * 12, 0, TAU); ctx.stroke();
      }
    }
    if (any) { ctx.fillStyle = rgba(GREY, 1); ctx.fill(settled); }
  }

  private drawDisc(ctx: CanvasRenderingContext2D) {
    const { cx, cy, disc: D } = this.g; const t = this.t; const s = this.slow; const ack = this.ackT;
    const fe = ack >= 0 ? easeOut((t - ack - 0.1 * s) / (0.85 * s), 4) : 0;
    // ignition: a point of light opens into the disc
    const ig = smooth(0.05 * s, 0.4 * s, t) * (1 - smooth(0.75 * s, 1.4 * s, t));
    if (ig > 0.01) this.spark(ctx, cx, cy, D * (0.5 + 1.3 * easeOut((t - 0.05 * s) / (0.9 * s))), ig);
    const rip = (t - 0.22 * s) / (0.55 * s);
    if (rip > 0 && rip < 1.4) {
      ctx.strokeStyle = rgba(ICE, 0.55 * (1 - smooth(0.85, 1.4, rip))); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, D * easeOut(rip, 3), 0, TAU); ctx.stroke();
    }
    // blueprint: the outline is traced once round, the B is drawn in
    const tr = easeInOut((t - 0.72 * s) / (0.95 * s));
    const lineA = 1 - fe;
    if (t > 0.72 * s && lineA > 0.01) {
      ctx.fillStyle = rgba(ICE, 0.045 * smooth(0.8 * s, 1.6 * s, t) * lineA);
      ctx.beginPath(); ctx.arc(cx, cy, D, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(ICE, 0.26 * lineA); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, D, 0, TAU); ctx.stroke();
      if (tr > 0) {
        const a0 = -Math.PI / 2, e = a0 + TAU * tr;
        ctx.strokeStyle = rgba(ICE, 0.78 * lineA); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(cx, cy, D, a0, e); ctx.stroke();
        if (tr < 1) this.spark(ctx, cx + Math.cos(e) * D, cy + Math.sin(e) * D, 16, 0.9);
      }
      const bo = easeInOut((t - 1.0 * s) / (1.15 * s));
      if (bo > 0) {
        ctx.save(); ctx.translate(cx, cy); ctx.scale(D, D);
        ctx.setLineDash([this.bLen * bo, this.bLen * 2]);
        ctx.lineWidth = 1.05 / D; ctx.lineJoin = 'round';
        ctx.strokeStyle = rgba(ICE, 0.8 * lineA); ctx.stroke(this.bPath);
        ctx.setLineDash([]); ctx.restore();
      }
    }
    // acknowledgement: the disc fills from the centre, the B is cut in
    if (fe > 0) {
      const r = D * fe;
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.clip();
      ctx.fillStyle = DISC; ctx.fillRect(cx - D - 1, cy - D - 1, D * 2 + 2, D * 2 + 2);
      ctx.translate(cx, cy); ctx.scale(D, D); ctx.fillStyle = LETTER; ctx.fill(this.bPath, 'evenodd');
      ctx.restore();
      if (fe < 1) { ctx.strokeStyle = rgba(FLASH, 0.9 * (1 - fe)); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke(); }
      const ha = smooth(ack + 0.1 * s, ack + 0.5 * s, t) * (0.2 + 0.32 * (1 - smooth(ack + 0.5 * s, ack + 1.7 * s, t)));
      if (this.halo && ha > 0.01) {
        const R = D * 2.2;
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = ha;
        ctx.drawImage(this.halo, cx - R, cy - R, R * 2, R * 2);
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      }
    }
  }

  private drawWord(ctx: CanvasRenderingContext2D) {
    const { wordX: x, wordY: y, wordW: w, wordH: h } = this.g; const t = this.t; const s = this.slow;
    const wr = easeInOut((t - 1.05 * s) / (1.5 * s));
    const fade = 1 - smooth(0, 0.42, this.glide);
    if (wr <= 0 || fade <= 0.002) return;
    const k = w / LINE_W;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.beginPath(); ctx.rect(x - 2, y - 2, w * wr + 2, h + 4); ctx.clip();
    ctx.translate(x, y); ctx.scale(k, k);
    ctx.fillStyle = DISC; ctx.fill(this.lnB, 'evenodd');
    ctx.fillStyle = rgba(GREY, 1); ctx.fill(this.lnL, 'evenodd');
    ctx.restore();
    if (wr < 1) {
      // a soft edge of light writes the name
      const ex = x + w * wr;
      ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.clip(this.lnAll, 'evenodd'); ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      const gr = ctx.createLinearGradient(ex - 26, 0, ex + 4, 0);
      gr.addColorStop(0, rgba(ICE, 0)); gr.addColorStop(0.85, rgba(FLASH, 0.95)); gr.addColorStop(1, rgba(FLASH, 0));
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr; ctx.fillRect(ex - 26, y - 2, 30, h + 4);
      ctx.restore();
    }
  }

  private drawStatus(ctx: CanvasRenderingContext2D) {
    const t = this.t; const s = this.slow;
    const a = smooth(1.25 * s, 1.8 * s, t) * (1 - smooth(0, 0.3, this.glide));
    if (a <= 0.01) return;
    const { cx, statusY, fs } = this.g;
    ctx.font = `500 ${fs}px ${this.mono}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const cw = ctx.measureText('M').width; const sp = fs * 0.3;
    const line = (txt: string, alpha: number, decode: number) => {
      const n = txt.length; const total = n * cw + (n - 1) * sp; let x = cx - total / 2;
      const final = this.status === 3 ? ICE : [198, 210, 228] as RGB;
      for (let j = 0; j < n; j++, x += cw + sp) {
        const ch = txt[j]; if (ch === ' ') continue;
        const rt = decode + 0.1 * s + j * 0.016 * s;
        if (t >= rt) { ctx.fillStyle = rgba(final, (this.status === 3 ? 0.9 : 0.68) * alpha); ctx.fillText(ch, x, statusY); }
        else if (t >= decode + j * 0.008 * s) {
          const gi = Math.floor((Math.sin((Math.floor(t * 22) + j * 7.13) * 12.9898) * 43758.5453 % 1 + 1) % 1 * GLYPHS.length);
          ctx.fillStyle = rgba(ICE, 0.42 * alpha); ctx.fillText(GLYPHS[gi], x, statusY);
        }
      }
    };
    const fadeOld = this.prevStatus >= 0 ? 1 - c01((t - this.statusT) / (0.16 * s)) : 0;
    if (fadeOld > 0) line(STATUS[this.prevStatus].toUpperCase(), a * fadeOld, -1e9);
    const start = this.prevStatus >= 0 ? this.statusT + 0.12 * s : 1.25 * s;
    line(STATUS[this.status].toUpperCase(), a, start);
  }

  /** a small point of ice light */
  private spark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, a: number) {
    if (a <= 0.01) return;
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a > 1 ? 1 : a;
    ctx.drawImage(this.glow, x - size / 2, y - size / 2, size, size);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
}

function sprite(n: number, paint: (g: CanvasRenderingContext2D, s: number) => void) {
  const c = document.createElement('canvas'); c.width = c.height = Math.max(2, n);
  paint(c.getContext('2d')!, c.width);
  return c;
}
