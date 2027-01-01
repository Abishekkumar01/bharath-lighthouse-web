import * as THREE from 'three';

/*
 * One satin ribbon: a centreline path (an approach curve from off screen joined onto a loose loop round the mark)
 * and a cloth sheet laid along it every frame on the CPU.
 *
 * The cloth is described in "material" terms: distance back from the free end. So its twist, its pleats and the
 * point of its free end travel with the cloth as it is pulled along the path, and are not painted onto the path.
 * Normals and tangents are taken from the finished sheet (finite differences), so every fold shades exactly as it is
 * shaped, with no faceting.
 */

export type Vec3 = [number, number, number];

export type WrapSpec = {
  /** approach: cubic Bézier from `start` (off screen) through `c1`, landing on the loop at th0 */
  start: Vec3; c1: Vec3; lead: number;
  /** the loop round the mark: angles (radians); horizontal and vertical radius and depth along it (u = 0 … 1) */
  th0: number; th1: number;
  /** centre of the loop, below the mark's centre, and the loop's tilt (radians, anticlockwise) */
  cy: number; tilt: number;
  /** how far the free end's side of the loop swings out as the ribbon is drawn back (default 1) */
  openK?: number;
  /** horizontal offset of the loop's centre from the mark's */
  cx?: number;
  /** as the ribbon is drawn back, the loop drifts toward its own side by this much (scaled by `open`) */
  drift?: [number, number];
  /** its own side (unit-ish direction): as it is drawn back, the loop loosens outward on that side only */
  exitDir?: [number, number];
  rx: (u: number) => number;
  ry: (u: number) => number;
  z: (u: number) => number;
};

const NA = 150, NR = 260;
const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), tmpC = new THREE.Vector3(), tmpD = new THREE.Vector3();

export class RibbonPath {
  readonly n = NA + NR + 1;
  readonly x = new Float32Array(this.n);
  readonly y = new Float32Array(this.n);
  readonly z = new Float32Array(this.n);
  readonly cum = new Float32Array(this.n);
  len = 0;

  /**
   * open 0…1 unrolls the loop outward from its free end (used as the ribbon is drawn back out);
   * breath is a tiny radius swell so the held loop is never frozen; sy squashes the loop vertically;
   * left (unscaled units) is the furthest the loop's centreline may reach to the left of the mark (the split
   * opening's headline begins just beyond it): the loop is eased in softly there, never cut.
   */
  build(s: WrapSpec, open: number, breath: number, scale: number, sy = 1, left = 99, ripple = 0, phase = 0, sag = 0, wind = 0) {
    const { x, y, z } = this;
    const sweep = (s.th1 - s.th0) * (1 - 0.32 * open);
    const ct = Math.cos(s.tilt), st = Math.sin(s.tilt);
    const cx = s.cx ?? 0, dx = (s.drift?.[0] ?? 0) * open, dy = (s.drift?.[1] ?? 0) * open;
    const ex0 = s.exitDir?.[0] ?? 0, ey0 = s.exitDir?.[1] ?? 0;
    const knee = 0.45, a = left - knee;
    for (let i = 0; i <= NR; i++) {
      const u = i / NR;
      const th = s.th0 + sweep * u;
      const c = Math.cos(th), sn = Math.sin(th);
      // only the free end's side of the loop opens out: the rest withdraws along the way it came
      const ou = Math.max(0, (u - 0.45) / 0.55);
      // drawn back, the loop loosens outward toward its own side only (never across the mark, never toward the words)
      const side = Math.max(0, c * ex0 + sn * ey0);
      // held, a slow swell runs round the loop: loose cloth that breathes, never pulled tight
      // wind: the loop is never a drawn circle. Broad swells travel round it and it swings toward and away from
      // the viewer (zero at the ends, so the tucks stay put): stronger while it flies in, gentle while held
      const sw = Math.sin(Math.PI * u);
      // (calmer over the top, so it never rises into the header)
      const gust = wind * (0.055 * Math.sin(2 * th - phase) + 0.035 * Math.sin(3.3 * th + 0.7 * phase + 1.1)) * (0.4 + 0.6 * sw) * (1 - 0.8 * Math.max(0, sn));
      const grow = 1 + breath + gust + ripple * Math.sin(2.5 * th - phase)
        + open * 0.18 + open * 0.3 * side * side + open * 1.15 * (s.openK ?? 1) * ou * Math.sqrt(ou);
      const k = NA + i;
      const ex = c * s.rx(u) * grow, ey = sn * s.ry(u) * grow * sy;
      let px = cx + ex * ct - ey * st;
      if (-px > a) px = -(a + knee * Math.tanh((-px - a) / knee));
      x[k] = (px + dx) * scale;
      y[k] = (s.cy + ex * st + ey * ct + dy) * scale;
      z[k] = s.z(u) + open * 0.8 * Math.pow(u, 1.3)
        + wind * sw * (0.9 * Math.sin(2 * Math.PI * u + 0.8 * phase) + 0.35 * Math.sin(5 * u - 1.3 * phase)) * (1 - 0.6 * Math.max(0, sn));
    }
    // approach: tangent-continuous into the loop
    const a0 = tmpA.set(x[NA], y[NA], z[NA]);
    const tan0 = tmpB.set(x[NA + 1] - x[NA], y[NA + 1] - y[NA], z[NA + 1] - z[NA]).normalize();
    const c2 = tmpC.copy(a0).addScaledVector(tan0, -s.lead * scale);
    // sag (unscaled units): once the cloth slows, gravity takes the trailing leg's far end down
    // and the trailing leg waves in the wind
    const p0 = tmpD.set(s.start[0] * scale, (s.start[1] - sag + wind * 0.9 * Math.sin(0.6 * phase + 1)) * scale, s.start[2] + wind * 0.5 * Math.sin(0.5 * phase + 2.2));
    const c1x = s.c1[0] * scale, c1y = (s.c1[1] - sag * 0.45 + wind * 0.6 * Math.sin(0.8 * phase)) * scale, c1z = s.c1[2];
    for (let i = 0; i < NA; i++) {
      const t = i / NA, it = 1 - t;
      const b0 = it * it * it, b1 = 3 * it * it * t, b2 = 3 * it * t * t, b3 = t * t * t;
      x[i] = b0 * p0.x + b1 * c1x + b2 * c2.x + b3 * a0.x;
      y[i] = b0 * p0.y + b1 * c1y + b2 * c2.y + b3 * a0.y;
      z[i] = b0 * p0.z + b1 * c1z + b2 * c2.z + b3 * a0.z;
    }
    const { cum } = this;
    cum[0] = 0;
    for (let i = 1; i < this.n; i++) {
      const dx = x[i] - x[i - 1], dy = y[i] - y[i - 1], dz = z[i] - z[i - 1];
      cum[i] = cum[i - 1] + Math.sqrt(dx * dx + dy * dy + dz * dz);
    }
    this.len = cum[this.n - 1];
    this.approach = cum[NA];
  }
  /** arc length of the approach (the rest is the loop) */
  approach = 0;

  /** point and unit tangent at arc length s (extrapolated straight beyond either end) */
  sample(s: number, P: THREE.Vector3, T: THREE.Vector3) {
    const { cum, x, y, z, n } = this;
    let lo: number, hi: number;
    if (s <= 0) { lo = 0; hi = 1; }
    else if (s >= this.len) { lo = n - 2; hi = n - 1; }
    else {
      lo = 0; hi = n - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] < s) lo = m; else hi = m; }
    }
    const d = Math.max(1e-6, cum[hi] - cum[lo]);
    const k = (s - cum[lo]) / d;
    T.set(x[hi] - x[lo], y[hi] - y[lo], z[hi] - z[lo]).normalize();
    P.set(x[lo] + (x[hi] - x[lo]) * k, y[lo] + (y[hi] - y[lo]) * k, z[lo] + (z[hi] - z[lo]) * k);
  }
}

export type Sheet = {
  geo: THREE.BufferGeometry;
  seg: number; across: number;
  pos: Float32Array; nor: Float32Array; tan: Float32Array; cav: Float32Array;
  /** per vertex: material distance back from the free end, and opacity (the ends melt into the dark) */
  fad: Float32Array;
  /** per-row frame, kept for the cavity sign */
  rowN: Float32Array;
};

export function makeSheet(seg: number, across: number): Sheet {
  const n = (seg + 1) * across;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), tan = new Float32Array(n * 3), cav = new Float32Array(n), uv = new Float32Array(n * 2), fad = new Float32Array(n * 2);
  for (let i = 0; i <= seg; i++) for (let j = 0; j < across; j++) { const k = i * across + j; uv[k * 2] = i / seg; uv[k * 2 + 1] = j / (across - 1); }
  const idx = new (n > 65535 ? Uint32Array : Uint16Array)(seg * (across - 1) * 6);
  let o = 0;
  for (let i = 0; i < seg; i++) for (let j = 0; j < across - 1; j++) {
    const a = i * across + j, b = a + 1, c = a + across, d = c + 1;
    idx[o++] = a; idx[o++] = c; idx[o++] = b; idx[o++] = b; idx[o++] = c; idx[o++] = d;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aT', new THREE.BufferAttribute(tan, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aCav', new THREE.BufferAttribute(cav, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aF', new THREE.BufferAttribute(fad, 2).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  return { geo, seg, across, pos, nor, tan, cav, fad, rowN: new Float32Array((seg + 1) * 3) };
}

export type Cloth = {
  /** half width of the body */
  hw: number;
  seed: number;
  /** 0 … 1: how much the free end is whipping (speed) */
  flutter: number;
  /** 0 … 1: the cloth has settled round the mark (smaller waves) */
  calm: number;
  /** distance back from the free end where the full turn of the ribbon sits */
  turnAt: number;
  /** the free end's own turn (radians) */
  tipTurn: number;
  /** direction of the full turn (+1 / −1) */
  turnDir: number;
  /** a second, travelling turn inside the loop (distance back from the free end), so the loop shows both faces */
  loopTurnAt: number;
  /** half-length of the full turn (how gently it rolls over) */
  turnSpan?: number;
  /** material distance where the leg (the part that trails off screen) begins; it is a little broader */
  legAt?: number;
  /** the silk melts into the dark between these distances from the mark (world units) */
  r0?: number; r1?: number;
  /** how much broader the leg grows than the loop (a sheet of silk, not a ribbon: broad where it trails away) */
  legK?: number;
  /** partial roll of the sheet along its length (radians): it shows its broad face, then turns toward its edge */
  roll?: number;
  /** length of the fine wisp at the free end (material units) */
  wisp?: number;
};

const sst = (a: number, b: number, v: number) => { const x = Math.min(1, Math.max(0, (v - a) / (b - a))); return x * x * (3 - 2 * x); };
const P = new THREE.Vector3(), T = new THREE.Vector3(), W0 = new THREE.Vector3(), N0 = new THREE.Vector3(), W = new THREE.Vector3(), N = new THREE.Vector3(), Wprev = new THREE.Vector3(1, 0, 0);
const TAU = Math.PI * 2;
const F1 = 1.55 * Math.PI, F2 = 2.9 * Math.PI;

/** lay the sheet from the path's start (off screen) to `head`, the free end */
export function layoutSheet(sh: Sheet, path: RibbonPath, head: number, t: number, c: Cloth) {
  const { seg, across, pos, nor, tan, cav, rowN, fad } = sh;
  const span = Math.max(0, head);
  const tsp = c.turnSpan ?? 3.3, legAt = c.legAt ?? 11, r0 = c.r0 ?? 1e3, r1 = c.r1 ?? 2e3;
  const legK = c.legK ?? 0.3, roll = c.roll ?? 0, wisp = c.wisp ?? 2.4;
  Wprev.set(1, 0, 0);
  for (let i = 0; i <= seg; i++) {
    const xr = i / seg;
    // more rows near the free end, where the cloth does the most
    const s = span * Math.pow(xr, 0.8);
    const m = head - s; // material distance back from the free end
    path.sample(s, P, T);
    // width runs across the path in the screen plane (so the face shows), then the cloth turns about the path
    W0.set(T.y, -T.x, 0); // T × Z
    if (W0.lengthSq() < 1e-8) W0.copy(Wprev); else W0.normalize();
    if (W0.dot(Wprev) < 0 && i > 0) W0.negate();
    Wprev.copy(W0);
    N0.crossVectors(W0, T).normalize();
    const waveA = 0.25 * (1 - 0.45 * c.calm) * (0.45 + 0.55 * sst(8, 16, m));
    // the sheet rolls partway as it flows (never a full twist, which reads as rope): broad face, then toward its
    // edge, then broad again, more freely in the leg that trails away
    const rollA = roll * (0.5 + 0.5 * sst(legAt - 2, legAt + 8, m));
    const tw = c.turnDir * TAU * sst(c.turnAt - tsp, c.turnAt + tsp, m)
      - (c.loopTurnAt > 0 ? c.turnDir * TAU * sst(c.loopTurnAt - 2.2, c.loopTurnAt + 2.2, m) : 0)
      + waveA * Math.sin(m * 0.48 - t * 1.6 + c.seed) * (0.25 + 0.75 * sst(2.5, 11, m))
      + rollA * Math.sin(m * 0.14 - t * 0.45 + c.seed * 1.9)
      + c.tipTurn * (1 - sst(0, wisp + 0.8, m));
    const ct = Math.cos(tw), st = Math.sin(tw);
    W.copy(W0).multiplyScalar(ct).addScaledVector(N0, st);
    N.copy(N0).multiplyScalar(ct).addScaledVector(W0, -st);
    rowN[i * 3] = N.x; rowN[i * 3 + 1] = N.y; rowN[i * 3 + 2] = N.z;
    // gathering: where the cloth bunches it narrows and its pleats deepen
    let bunch = 0.5 + 0.5 * Math.sin(m * 0.42 - t * 0.75 + c.seed * 1.7);
    bunch *= bunch;
    // a sheet of silk: a fine wisp at the free end, a slimmer band where it circles the mark, and broad where it
    // trails away to its own side; its width breathes a little along the way
    const tipShape = 0.1 + 0.9 * Math.pow(sst(0, wisp * 1.8, m), 0.85);
    const hwm = c.hw * tipShape * (1 + legK * sst(legAt - 0.6, legAt + 3.2, m)) * (1 + 0.22 * Math.sin(m * 0.31 - t * 0.7 + c.seed * 1.3)) * (1 - 0.1 * bunch);
    // opacity: the wisp is all but transparent, and the silk fades into the dark away from the mark, so it seems
    // to come out of the night and go back into it rather than hang off the edge of the screen
    // (measured as it is seen: silk nearer the camera sits further out on screen)
    const rad = Math.sqrt(P.x * P.x + P.y * P.y) * (1 + 0.047 * P.z);
    const alpha = Math.pow(sst(0.05, wisp * 1.25, m), 1.1) * (1 - sst(r0, r1, rad));
    for (let j = 0; j < across; j++) { const q = (i * across + j) * 2; fad[q] = m; fad[q + 1] = alpha; }
    const p1 = m * 0.33 - t * 0.55 + c.seed, p2 = m * 0.71 - t * 0.85 + c.seed * 2.3, p3 = m * 0.22 - t * 0.6 + c.seed * 4.1;
    // satin, not yarn: one broad soft fold and a gentle second one across the width; the fine ripple is a whisper
    // where the sheet broadens it falls into more long folds
    const legF = sst(legAt - 0.6, legAt + 4, m);
    // a sheet, not a bundle of threads: one soft bow and a single broad fold across the width, no fine pleats
    const a1 = 0.085 * hwm * (1 + 0.6 * bunch), a2 = (0.012 + 0.012 * legF) * hwm * (1 + 0.4 * bunch);
    // ...but where it broadens into a big trailing sheet it falls into long flowing folds, more of them the wider it
    // gets (each about a unit apart), running along the flow with deep shade between them
    const F3r = Math.PI * (1.2 + 4.8 * legF), a3 = 0.035 * hwm * legF * (1 + 0.5 * bunch);
    // the free end whips while it is moving fast, and ripples a little always
    const fa = (0.05 + 0.2 * c.flutter) * (1 - sst(0.5, 7, m)) * (1 - 0.5 * c.calm);
    const fph = m * 2.5 - t * 8.2 + c.seed;
    // every wave across the width advances by a fixed angle per column: step them by rotation instead of calling
    // sin() per vertex (5 waves × ~7k vertices per ribbon per frame)
    const dv = 2 / (across - 1);
    let c1 = Math.cos(p1 - F1), s1r = Math.sin(p1 - F1);
    let c1b = Math.cos(2 * (p1 - F1) + 0.8), s1b = Math.sin(2 * (p1 - F1) + 0.8);
    let c2 = Math.cos(p2 - F2), s2r = Math.sin(p2 - F2);
    let c3 = Math.cos(p3 - F3r), s3r = Math.sin(p3 - F3r);
    let cf = Math.cos(fph - 1.3), sf = Math.sin(fph - 1.3);
    const r1c = Math.cos(F1 * dv), r1s = Math.sin(F1 * dv), r1bc = Math.cos(2 * F1 * dv), r1bs = Math.sin(2 * F1 * dv);
    const r2c = Math.cos(F2 * dv), r2s = Math.sin(F2 * dv), r3c = Math.cos(F3r * dv), r3s = Math.sin(F3r * dv);
    const rfc = Math.cos(1.3 * dv), rfs = Math.sin(1.3 * dv);
    // a flat ribbon whose edges lift only a little (a strong curl reads as a tube)
    const cup = 0.085 * hwm, curlK = 0.03 * hwm, kF1 = a1 * F1 * F1, kF2 = a2 * F2 * F2, kF3 = a3 * F3r * F3r, d2base = 0.17 * hwm, d2curl = 0.03 * hwm * 30;
    // the hems flutter: soft waves run along both edges of the sheet, livelier toward the wisp and while it flies
    const hem = hwm * (0.05 + 0.13 * (1 - sst(0, wisp * 2.2, m)) + 0.08 * c.flutter) * (1 - 0.35 * c.calm);
    const hph = m * 1.7 - t * 2.8 + c.seed;
    // stepped by rotation like the other waves (no sin() per vertex)
    let ch = Math.cos(hph - 1.5), shh = Math.sin(hph - 1.5);
    const rhc = Math.cos(1.5 * dv), rhs = Math.sin(1.5 * dv);
    for (let j = 0; j < across; j++) {
      const v = j * dv - 1;
      const v2 = v * v, v4 = v2 * v2;
      // a broad fold with a sharper crease on one side (sine plus its octave), a second fold, a fine ripple
      const sA = s1r, sB = s1b, s2 = s2r, s3 = s3r;
      const off = a1 * sA + a2 * s2 + a3 * s3 + cup * (v2 - 1 / 3) + curlK * v4 * v2 + fa * sf
        + hem * v4 * shh;
      // curvature across the width (second derivative in v), for the shading of the folds
      const d2 = -(kF1 * sA + kF2 * s2 + kF3 * s3) + d2base + d2curl * v4;
      let tmp = c1 * r1c - s1r * r1s; s1r = s1r * r1c + c1 * r1s; c1 = tmp;
      tmp = c1b * r1bc - s1b * r1bs; s1b = s1b * r1bc + c1b * r1bs; c1b = tmp;
      tmp = c2 * r2c - s2r * r2s; s2r = s2r * r2c + c2 * r2s; c2 = tmp;
      tmp = c3 * r3c - s3r * r3s; s3r = s3r * r3c + c3 * r3s; c3 = tmp;
      tmp = cf * rfc - sf * rfs; sf = sf * rfc + cf * rfs; cf = tmp;
      tmp = ch * rhc - shh * rhs; shh = shh * rhc + ch * rhs; ch = tmp;
      const k = (i * across + j) * 3;
      const wv = hwm * v;
      pos[k] = P.x + W.x * wv + N.x * off;
      pos[k + 1] = P.y + W.y * wv + N.y * off;
      pos[k + 2] = P.z + W.z * wv + N.z * off;
      cav[i * across + j] = d2 / Math.max(0.04, hwm) / 7;
    }
  }
  // normals and tangents from the finished sheet
  const last = across - 1;
  for (let i = 0; i <= seg; i++) {
    const i0 = i > 0 ? i - 1 : 0, i1 = i < seg ? i + 1 : seg;
    for (let j = 0; j < across; j++) {
      const j0 = j > 0 ? j - 1 : 0, j1 = j < last ? j + 1 : last;
      const ka = (i1 * across + j) * 3, kb = (i0 * across + j) * 3, kc = (i * across + j1) * 3, kd = (i * across + j0) * 3;
      const ux = pos[ka] - pos[kb], uy = pos[ka + 1] - pos[kb + 1], uz = pos[ka + 2] - pos[kb + 2];
      const vx = pos[kc] - pos[kd], vy = pos[kc + 1] - pos[kd + 1], vz = pos[kc + 2] - pos[kd + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const nl = Math.sqrt(nx * nx + ny * ny + nz * nz);
      const ul = Math.sqrt(ux * ux + uy * uy + uz * uz);
      const k = (i * across + j) * 3;
      if (nl < 1e-12 || ul < 1e-9) { nor[k] = 0; nor[k + 1] = 0; nor[k + 2] = 1; tan[k] = 1; tan[k + 1] = 0; tan[k + 2] = 0; continue; }
      nx /= nl; ny /= nl; nz /= nl;
      nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz;
      tan[k] = ux / ul; tan[k + 1] = uy / ul; tan[k + 2] = uz / ul;
      // cavity is measured against the row frame's N: express it against this vertex's normal
      const sgn = nx * rowN[i * 3] + ny * rowN[i * 3 + 1] + nz * rowN[i * 3 + 2] >= 0 ? 1 : -1;
      const ci = i * across + j;
      cav[ci] = Math.max(-1.6, Math.min(1.6, cav[ci] * sgn));
    }
  }
  sh.geo.attributes.position.needsUpdate = true;
  sh.geo.attributes.normal.needsUpdate = true;
  sh.geo.attributes.aT.needsUpdate = true;
  sh.geo.attributes.aCav.needsUpdate = true;
  sh.geo.attributes.aF.needsUpdate = true;
}
