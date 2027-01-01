import { heroMarkLayout } from './markLayout';
import { LoaderArt } from './art';
import { Cloth } from './cloth';
import { introState, type IntroMode } from './intro';
import { heroIsSplit } from '../home/heroLayout';

export type ShowOpts = {
  root: HTMLElement;
  canvas: HTMLCanvasElement;
  /** scene readiness 0..1 */
  getLoaded: () => number;
  /** prefers-reduced-motion: the same story, told a little more gently */
  reduce: boolean;
  /** how the site opens once the loader lets go */
  mode: IntroMode;
  onStatus: (s: string) => void;
  onEnter: () => void;
  onDone: () => void;
};

/** calm minimum before the loader may complete, seconds of visible animation */
const MIN = 3.0;
/** longest step the story clock may take in one frame: a main-thread stall pauses the story, it never skips it */
const MAX_STEP = 0.2;
/** after everything has arrived: a breath, then the mark glides up to where the hero's mark sits */
const HOLD = 0.85, GLIDE = 0.85;
/**
 * The unveiling, seconds after letting go (× slow): the opening over the mark widens; light runs down the sheet
 * and the frame becomes pearl silk; then the silk is drawn aside (cloth.ts). Once the frame is all silk the site's
 * frame and the headline are set in place beneath it, so the words are already there when the cloth uncovers them.
 * The opening silk (tricolour) is cued as soon as the cloth starts to leave the mark, so it forms while the words
 * are being unveiled.
 */
const HOLE = 0.8, WASH0 = 0.08, WASH = 0.75, LIFT0 = 0.6, LIFT = 2.4, CUE_SILK = 0.1, ENTER_WASH = 0.95;

const c01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOut = (x: number, p = 3) => 1 - Math.pow(1 - c01(x), p);

/**
 * Runs the loader: the mark gathers itself with the name beneath it, centred on the screen; when the site is
 * ready the name steps back and the mark glides to where the hero's 3D mark sits, and the loader lets go on its
 * own: the frame becomes a sheet of pearl silk that is drawn aside like the curtain over a plaque, unveiling the
 * headline. In 'tricolour' the saffron and green silk forms round the mark as the words are unveiled.
 * Owns its rAF and every listener; destroy() leaves nothing behind.
 */
export class LoaderShow {
  private o: ShowOpts;
  private art: LoaderArt;
  private slow: number;
  private raf = 0;
  private last = performance.now();
  /** story clock (s): wall time with each frame's step capped */
  private vt = 0;
  private P = 0;
  private glideT = -1;
  private snapped = false;
  private leaving = false;
  private tE = 0;
  private sentEnter = false;
  private dead = false;
  private cloth: Cloth | null = null;
  private clothFailed = false;
  private dpr = 1;
  private W = 0;
  private H = 0;
  private status = '';
  private timers: number[] = [];
  /** dev: exit frame times (ms of story clock since letting go) */
  private xlog: number[] = [];

  constructor(o: ShowOpts) {
    this.o = o;
    this.slow = o.reduce ? 1.18 : 1;
    this.art = new LoaderArt(o.canvas, this.slow);
    this.resize();
    window.addEventListener('resize', this.resize);
    // the page behind must not move while the loader is up
    o.root.addEventListener('wheel', this.block, { passive: false });
    o.root.addEventListener('touchmove', this.block, { passive: false });
    this.raf = requestAnimationFrame(this.frame);
    if (process.env.NODE_ENV !== 'production') Object.assign(window, { __loader: this });
  }

  /** dev readout for test scripts */
  get debug() {
    return { t: this.vt, P: this.P, Pd: this.art.Pd, loaded: this.o.getLoaded(), ack: this.art.ackT, glide: this.art.glide, leaving: this.leaving, mode: this.o.mode, xlog: this.xlog };
  }

  private resize = () => {
    if (this.leaving || this.dead) return;
    const W = this.o.root.clientWidth || window.innerWidth;
    const H = this.o.root.clientHeight || window.innerHeight;
    if (W === this.W && H === this.H) return;
    this.W = W; this.H = H;
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.art.resize(heroMarkLayout(W, H), this.dpr);
    // the cloth and its snapshot are sized to the screen: rebuild them
    if (this.cloth) { this.cloth.dispose(); this.cloth = null; }
    this.snapped = false;
  };

  private makeCloth() {
    if (this.cloth || this.clothFailed) return this.cloth;
    try {
      this.cloth = new Cloth(this.o.root, this.W, this.H, this.dpr);
    } catch {
      this.clothFailed = true;
    }
    return this.cloth;
  }

  /** Upload the final frame (the mark where the hero's mark sits, with and without it) ahead of time. */
  private snapshot() {
    if (this.snapped) return;
    const cloth = this.makeCloth();
    if (!cloth) return;
    try {
      const w = this.o.canvas.width, h = this.o.canvas.height;
      const a = document.createElement('canvas'), b = document.createElement('canvas');
      a.width = b.width = w; a.height = b.height = h;
      const tFinal = this.art.ackT + (HOLD + GLIDE) * this.slow;
      this.art.drawFinal(a.getContext('2d', { alpha: false })!, tFinal, true);
      // the cloth under the mark carries neither the mark nor its glow: the glow is light, added in screen space
      this.art.drawFinal(b.getContext('2d', { alpha: false })!, tFinal, false);
      cloth.load(a, b);
      // one hidden render now: the program links and the textures land before anything depends on them
      const g = this.art.g;
      cloth.render(0, g.cx, g.cy, 0, g.Fh, g.disc);
      this.snapped = true;
    } catch {
      this.clothFailed = true;
      cloth.dispose(); this.cloth = null;
    }
  }

  private frame = (now: number) => {
    if (this.dead) return;
    const dt = Math.min(MAX_STEP, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    // dev: window.__ldScale slows the story clock, to film the hand-over frame by frame
    const k = process.env.NODE_ENV !== 'production' ? ((window as unknown as { __ldScale?: number }).__ldScale ?? 1) : 1;
    this.vt += dt * k;
    const t = this.vt;
    if (this.leaving) {
      this.exitFrame();
      if (this.dead) return;
    } else {
      let ld = this.o.getLoaded();
      if (t > 14) ld = 1; // never strand the visitor
      const cap = Math.min(1, t / (MIN * this.slow));
      const target = ld >= 1 ? cap : Math.min(cap, 0.1 + 0.82 * ld);
      this.P += (target - this.P) * (1 - Math.exp(-dt * 4.5));
      if (target >= 1 && this.P > 0.996) this.P = 1;
      const art = this.art;
      art.update(t, this.P);
      const ack = art.ackT;
      if (ack >= 0 && this.glideT < 0 && t >= ack + HOLD * this.slow) this.glideT = t;
      if (this.glideT >= 0) art.setGlide((t - this.glideT) / (GLIDE * this.slow));
      art.draw();
      if (art.statusText !== this.status) { this.status = art.statusText; this.o.onStatus(this.status || 'Opening'); }
      // build the hand-over while the disc fills, so letting go is instant
      if (ack >= 0 && t > ack + 0.12 * this.slow) this.snapshot();
      if (this.glideT >= 0 && art.glide >= 1) this.letGo();
    }
    this.raf = requestAnimationFrame(this.frame);
  };

  /** The loader lets go by itself; never touches sound. */
  private letGo() {
    if (this.leaving || this.dead) return;
    this.leaving = true;
    this.tE = this.vt;
    // the film behind starts running now (until here it only draws the frames its warm-up asks for)
    window.dispatchEvent(new Event('blh-film-live'));
    if (!this.snapped) this.snapshot();
    const cloth = this.snapped ? this.cloth : null;
    if (cloth) {
      try {
        const g = this.art.g;
        // drawn aside toward the words (split hero: to the left, the cord at the headline's height), or falling
        // where the words sit beneath the mark
        const aside = heroIsSplit();
        let b0 = aside ? 0.58 : 0.5;
        const h = aside ? document.querySelector('.hero-words h1') : null;
        if (h) {
          const r = h.getBoundingClientRect();
          if (r.height > 0) b0 = Math.min(0.8, Math.max(0.3, 1 - (r.top + r.bottom) / 2 / this.H));
        }
        cloth.setPull(aside, b0);
        cloth.render(0, g.cx, g.cy, 0, g.Fh, g.disc, 0);
        cloth.canvas.style.visibility = 'visible';
        this.o.canvas.style.visibility = 'hidden';
        this.o.root.style.background = 'transparent';
        return;
      } catch {
        this.clothFailed = true;
        cloth.dispose(); this.cloth = null;
      }
    }
    // no WebGL for the cloth: the frame dissolves onto the film, the mark already in place, and the opening
    // silk (tricolour) begins as it goes
    this.cueSilk();
    const root = this.o.root;
    root.style.transition = 'opacity .8s cubic-bezier(.22,1,.36,1)';
    root.style.opacity = '0';
    this.sendEnter();
    this.timers.push(window.setTimeout(() => this.finish(), 820));
  }

  private cueSilk() {
    if (this.o.mode === 'tricolour' && introState.start < 0) introState.start = performance.now() + 60;
  }

  private sendEnter() {
    if (this.sentEnter || this.dead) return;
    this.sentEnter = true;
    this.o.onEnter();
  }

  private exitFrame() {
    if (!this.cloth || !this.snapped) return; // dissolve runs on timers
    const s = this.slow;
    const te = this.vt - this.tE;
    if (process.env.NODE_ENV !== 'production' && this.xlog.length < 400) this.xlog.push(Math.round(te * 1000));
    const g = this.art.g;
    // light runs down the sheet and the frame becomes pearl silk
    const wash = c01((te - WASH0 * s) / (WASH * s));
    // the aperture opens over the mark first (the flat logo becomes the real one, in place); as the silk comes
    // up it closes in to a clean edge just outside the halftone ring, so the mark sits in front of the curtain
    const wk = wash * wash * (3 - 2 * wash);
    const hole = (g.Rh + (g.ring + 0.42 * g.disc - g.Rh) * wk) * easeOut(te / (HOLE * s), 3);
    const feather = g.Fh + (0.2 * g.disc - g.Fh) * wk;
    // then the silk is drawn aside
    const tau = c01((te - LIFT0 * s) / (LIFT * s));
    this.cloth.render(tau, g.cx, g.cy, hole, feather, g.disc, wash);
    // all silk now: the site's frame and the headline take their places beneath it, to be unveiled
    if (wash >= ENTER_WASH && !this.sentEnter) {
      document.documentElement.dataset.introAura = '1';
      this.sendEnter();
    }
    // the tricolour sets off as the cloth starts to leave the mark
    if (tau >= CUE_SILK) this.cueSilk();
    if (tau >= 1) this.finish();
  }

  private finish() {
    if (this.dead) return;
    this.cueSilk();
    this.sendEnter();
    this.destroy();
    this.o.onDone();
  }

  private block = (e: Event) => { e.preventDefault(); e.stopPropagation(); };

  destroy() {
    if (this.dead) return;
    this.dead = true;
    cancelAnimationFrame(this.raf);
    for (const id of this.timers) clearTimeout(id);
    window.removeEventListener('resize', this.resize);
    this.o.root.removeEventListener('wheel', this.block);
    this.o.root.removeEventListener('touchmove', this.block);
    if (this.cloth) { this.cloth.dispose(); this.cloth = null; }
  }
}
