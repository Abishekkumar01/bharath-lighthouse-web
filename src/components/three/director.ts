import * as THREE from 'three';
import { scrollState } from '@/lib/store';
import { heroLayout, SPLIT_MIN_ASPECT } from '@/components/home/heroLayout';

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const ease = (t: number) => 1 - Math.pow(1 - clamp(t), 3);

/* ------------------------------------------------------------------
   The home film, in eight chapters:
   01 hero        the mark's rings open into a tunnel of light
   02 bharat      the signal reaches India: outline, states, capitals
   03 foundation  Vidhana Soudha: blueprint → construction → aura
   04 governance  the six-layer Neural AI Governance stack
   05 compute     a walk through the sovereign GPU hall
   06 network     AI factories light up across every domain
   07 impact      the whole network, with outcomes and clients
   08 close       the mark assembles; begin
   ------------------------------------------------------------------ */
/** The AI-factory chapter (between Impact and the close). On for everyone; ?nofactory in the address plays the film without it. */
export const FACTORY = typeof window === 'undefined' || !new URLSearchParams(location.search).has('nofactory');
export type ChapterId = 'hero' | 'bharat' | 'foundation' | 'governance' | 'compute' | 'network' | 'impact' | 'factory' | 'close';
export const CHAPTERS: readonly ChapterId[] = FACTORY
  ? ['hero', 'bharat', 'foundation', 'governance', 'compute', 'network', 'impact', 'factory', 'close']
  : ['hero', 'bharat', 'foundation', 'governance', 'compute', 'network', 'impact', 'close'];
export type WorldId = 'ring' | 'india' | 'soudha' | 'core' | 'compute' | 'network' | 'logo';
export const WORLDS: WorldId[] = ['ring', 'india', 'soudha', 'core', 'compute', 'network', 'logo'];

/** which 3D world each chapter shows */
export const WORLD_OF: Record<ChapterId, WorldId> = {
  hero: 'ring', bharat: 'india', foundation: 'soudha', governance: 'core', compute: 'compute', network: 'network', impact: 'network', factory: 'network', close: 'logo',
};

export type Key = [number, [number, number, number], [number, number, number], number?];

/** The factory chapter's camera path, filled in by NetworkWorld (it follows the terrain, which that file owns). */
export const FACTORY_KEYS: { wide: Key[] | null; tall: Key[] | null } = { wide: null, tall: null };

/** Camera keyframes per chapter: [r, position, target, fov?] */
export const CAMERA: Record<ChapterId, Key[]> = {
  // the mark faces +z at the origin; the tunnel runs down -z
  hero: [
    // opening frame: the mark sits in the upper half, clear of the title block (dot field ≈ 2.9 units across)
    [0, [0, 0.4, 25.1], [0, -2.92, 0], 34],
    [0.1, [0, 0.36, 23.4], [0, -2.45, 0], 34],
    // "Who we are" (beat 0.17–0.33): the mark and its gate stand well right of the text column,
    // the ring's left edge past ~55% of the frame on 16:9–21:9 screens, and hold there while the text reads
    [0.18, [-4.9, 0.25, 18.6], [-5.4, -0.1, 0], 34],
    [0.31, [-4.7, 0.2, 18], [-5.25, -0.05, 0], 34],
    // the text has gone: swing back to the centre as the gate opens (0.34–0.46)
    [0.37, [0, 0.1, 12], [0, 0, 0], 38],
    [0.46, [0, 0, 2.4], [0, 0, -14], 50],
    [0.62, [0, 0, -36], [0, 0, -66], 58],
    [1, [0, 0, -150], [0, 0, -190], 62],
  ],
  // India lies on the ground plane, centred at the origin (see IndiaWorld)
  bharat: [
    // high over the subcontinent while the threads arrive from every edge
    [0, [-4, 78, 18], [-4, 0, 2], 40],
    [0.12, [-3.4, 66, 24], [-3.4, 0, 1], 40],
    // the outline closes; the network spreads from Bengaluru (map right of the text)
    [0.3, [-6, 34, 36], [-6.4, 0, 1], 40],
    [0.46, [-3.6, 26.5, 28.5], [-4.2, 0, 2], 40],
    [0.6, [1.4, 21, 28], [0.8, 0, 4.4], 40],
    // descend on Karnataka (left of centre, text on the right)
    [0.74, [-0.3, 8.2, 17.6], [0.1, 0, 7.9], 42],
    [0.82, [-0.9, 3.0, 12.4], [-0.7, 0.12, 8.2], 44],
    // the Vidhana Soudha draws itself, seen obliquely, right of centre, text on the left
    [0.88, [-1.4, 1.45, 10.7], [-2.0, 0.17, 8.18], 44],
    [0.94, [-1.7, 2.1, 9.8], [-1.95, 0.05, 8.2], 42],
    // crane up to the plan view the foundation chapter opens on, at the same framing
    [1, [-1.597, 1.93, 8.6], [-1.597, 0, 8.204], 40],
  ],
  // plan from above → wireframe → mission (building right) → vision (building left) → aura
  foundation: [
    [0, [-8, 74, 16], [-8, 0, 1], 40],
    [0.12, [-8, 66, 26], [-8, 0, 2], 40],
    [0.24, [22, 34, 64], [0, 4, 0], 38],
    [0.34, [-38, 12, 64], [-17.5, 6, 0], 36],
    [0.45, [-26, 9, 56], [-15, 6.5, 0], 35],
    [0.53, [26, 9, 56], [15, 7, 0], 35],
    [0.66, [38, 14, 62], [17.5, 8, 0], 36],
    [0.78, [6, 26, 104], [6, 10, 0], 38],
    [0.9, [-10, 18, 84], [-10, 9, 0], 40],
    [1, [0, 11, 40], [0, 9, 0], 46],
  ],
  // six-layer stack, data layer at y≈-6, core at y=0, user layer at y≈8
  governance: [
    [0, [0, 4, 54], [0, 0.5, 0], 40],
    [0.16, [-26, 10, 40], [0, 0.5, 0], 38],
    [0.26, [12, 2, 40], [-9, -2.5, 0], 38],
    [0.4, [13, 5, 38], [-9, -0.5, 0], 38],
    [0.54, [12, 9, 39], [-9, 0.3, 0], 38],
    [0.62, [16, 9, 43], [-9, -0.6, 0], 40],
    [0.7, [-12, 12, 38], [9, 3, 0], 38],
    [0.8, [-13, 5, 37], [9, 0, 0], 38],
    [0.88, [-12, 9, 37], [9, 3, 0], 38],
    [0.965, [-9, 13, 34], [9, 5.5, 1], 38],
    [1, [0, 34, 14], [0, 3, 0], 44],
  ],
  // GPU hall: aisles along -z, main cold aisle at x=0; tray at z≈-5.2 on the left row
  compute: [
    [0, [9, 8.5, 16], [0, 0.8, -6], 44],
    [0.16, [0, 1.7, 8], [0, 1.5, -4], 52],
    [0.4, [0, 1.65, -1.6], [0, 1.5, -10], 54],
    [0.54, [0.4, 1.86, -4.35], [-1.0, 1.2, -5.42], 46],
    [0.68, [0.3, 1.8, -4.55], [-0.95, 1.18, -5.45], 42],
    [0.84, [0, 1.7, -16], [0, 1.6, -30], 54],
    [1, [0, 1.75, -27], [0, 1.6, -40], 58],
  ],
  // AI factories across the valley floor (see NetworkWorld)
  network: [
    [0, [0, 34, 204], [0, 2, 104], 42],
    [0.14, [0, 42, 186], [0, 1, 86], 42],
    [0.3, [4, 64, 162], [0, 0, 32], 42],
    [0.44, [-74, 150, 168], [-34, 0, 4], 42],
    [0.56, [-76, 138, 150], [-30, 0, 2], 42],
    [0.7, [-48, 78, 94], [-18, 0, 4], 40],
    [0.84, [-12, 100, 114], [-2, 0, 28], 40],
    [1, [0, 112, 128], [0, 0, 36], 40],
  ],
  impact: [
    [0, [0, 112, 128], [0, 0, 36], 40],
    [0.2, [-38, 74, 156], [-40, 2, -4], 44],
    [0.48, [-22, 60, 160], [-26, 2, -8], 45],
    [0.64, [0, 54, 162], [0, 2, -10], 46],
    [1, [0, 70, 186], [0, 0, -22], 46],
  ],
  // preview only; the real path comes from FACTORY_KEYS (this holds the last frame of Impact until it is set)
  factory: [
    [0, [0, 70, 186], [0, 0, -22], 46],
    [1, [0, 70, 186], [0, 0, -22], 46],
  ],
  // the mark sits in the upper half of the frame, clear of the closing line and buttons
  close: [
    [0, [0, -0.5, 16.5], [0, -1.05, 0], 36],
    [1, [0, -0.6, 14.5], [0, -1.1, 0], 36],
  ],
};

/** The split opening (headline left, mark right): the camera stands left of the mark from the first frame,
 *  drifts a little closer while the headline reads, holds through "Who we are", then swings back to the centre
 *  as the gate opens, a single move. See components/home/heroLayout.ts. */
const HERO_SPLIT: Key[] = [
  [0, [-5.1, 0.32, 21.5], [-5.6, -0.12, 0], 34],
  [0.1, [-5.0, 0.28, 20], [-5.5, -0.1, 0], 34],
  ...CAMERA.hero.filter((k) => k[0] >= 0.18),
];

/** Upright phones and tablets: one continuous move. The mark stays in the upper screen, above the words, and the
 *  camera only draws closer; then it centres and goes through the gate. No sideways step, no drop and return. */
const HERO_TALL: Key[] = [
  [0, [0, 0.4, 25.1], [0, -2.92, 0], 34],
  [0.12, [0, 0.36, 23.0], [0, -2.5, 0], 34],
  [0.22, [0, 0.3, 20.2], [0, -2.3, 0], 34],
  [0.31, [0, 0.22, 18.2], [0, -1.9, 0], 34],
  [0.38, [0, 0.1, 12], [0, 0, 0], 38],
  ...CAMERA.hero.filter((k) => k[0] >= 0.46),
];
/** true on a screen taller than 5:4 that is not a laptop window (the upright composition). */
export const isTallFrame = (aspect: number) => aspect < 0.8 && (typeof window === 'undefined' || window.innerWidth < 1024);

/** The hero's camera keys for a frame of this aspect (W/H). */
export function heroKeys(aspect: number): Key[] {
  if (isTallFrame(aspect)) return HERO_TALL;
  return heroLayout() === 'split' && aspect >= SPLIT_MIN_ASPECT ? HERO_SPLIT : CAMERA.hero;
}

/** Where the subject of a chapter stands. Landscape shots push it aside to leave room for text;
 *  on tall screens the text sits on top instead, so the rig re-centres the camera on this point. */
export const SUBJECT: Partial<Record<ChapterId, [number, number, number]>> = {
  foundation: [0, 6, 0],
  governance: [0, 0.5, 0],
  network: [0, 0, 20],
  impact: [0, 0, -10],
};

/** true on phones and tablets (a finger, no hover) */
export const TOUCH = typeof window !== 'undefined' && window.matchMedia('(hover: none) and (pointer: coarse)').matches;

/**
 * Touch screens: the camera path as one flowing curve. Between keys the desktop path eases to rest at every key
 * (right for a wheel, which scrolls in steps); under a finger that reads as stop-and-go. Here each coordinate
 * follows a monotone cubic through the keys: speed carries across a key, a hold is still a hold, and the curve
 * never overshoots a key.
 */
const flowCache = new WeakMap<Key[], { x: number[]; y: number[][]; m: number[][] }>();
function flowOf(keys: Key[]) {
  let f = flowCache.get(keys);
  if (f) return f;
  const n = keys.length, x = keys.map((k) => k[0]);
  const y: number[][] = [], m: number[][] = [];
  for (let c = 0; c < 7; c++) {
    const v = keys.map((k) => (c < 3 ? k[1][c] : c < 6 ? k[2][c - 3] : k[3] ?? 40));
    const d: number[] = [];
    for (let i = 0; i < n - 1; i++) d.push((v[i + 1] - v[i]) / Math.max(1e-6, x[i + 1] - x[i]));
    const t = new Array<number>(n).fill(0);
    for (let i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) continue; // a turn or a hold: come to rest
      const h0 = x[i] - x[i - 1], h1 = x[i + 1] - x[i];
      t[i] = (3 * (h0 + h1)) / ((2 * h1 + h0) / d[i - 1] + (h1 + 2 * h0) / d[i]); // weighted harmonic mean (Fritsch-Butland)
    }
    y.push(v); m.push(t); // ends rest: each chapter begins and ends under a veil or a held frame
  }
  f = { x, y, m }; flowCache.set(keys, f);
  return f;
}
function sampleFlow(keys: Key[], r: number, pos: THREE.Vector3, tgt: THREE.Vector3) {
  const { x, y, m } = flowOf(keys), n = x.length;
  const rr = Math.min(x[n - 1], Math.max(x[0], r));
  let i = 0; while (i < n - 2 && rr > x[i + 1]) i++;
  const h = Math.max(1e-6, x[i + 1] - x[i]), t = (rr - x[i]) / h, t2 = t * t, t3 = t2 * t;
  const a = 2 * t3 - 3 * t2 + 1, b = t3 - 2 * t2 + t, c = -2 * t3 + 3 * t2, d = t3 - t2;
  const at = (k: number) => a * y[k][i] + b * h * m[k][i] + c * y[k][i + 1] + d * h * m[k][i + 1];
  pos.set(at(0), at(1), at(2)); tgt.set(at(3), at(4), at(5));
  return at(6);
}

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
function sampleKeys(keys: Key[], r: number, pos: THREE.Vector3, tgt: THREE.Vector3) {
  if (r <= keys[0][0]) { pos.fromArray(keys[0][1]); tgt.fromArray(keys[0][2]); return keys[0][3] ?? 40; }
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (r <= b[0]) {
      const t = smooth(a[0], b[0], r);
      pos.fromArray(a[1]).lerp(v1.fromArray(b[1]), t);
      tgt.fromArray(a[2]).lerp(v2.fromArray(b[2]), t);
      return lerp(a[3] ?? 40, b[3] ?? 40, t);
    }
  }
  const k = keys[keys.length - 1];
  pos.fromArray(k[1]); tgt.fromArray(k[2]); return k[3] ?? 40;
}

export type Director = {
  chapter: ChapterId;
  r: number; // progress within active chapter 0..1
  rOf: Record<ChapterId, number>; // unclamped progress of every chapter
  pos: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
  veil: number; // 0..1 dark blend between worlds
  world: WorldId;
  /** true while the loader warms every world up (all worlds render once, nothing is shown) */
  warm: boolean;
  /** during warm-up: render this world regardless of scroll */
  force: WorldId | null;
};

export const director: Director = {
  chapter: 'hero', r: 0, rOf: Object.fromEntries(CHAPTERS.map((c) => [c, 0])) as Record<ChapterId, number>,
  pos: new THREE.Vector3(0, 0.2, 13), target: new THREE.Vector3(0, 0, 0), fov: 34, veil: 0, world: 'ring', warm: false, force: null,
};

/** Progress of a chapter for a world that spans it: before = 0, after = 1. */
export const progressOf = (c: ChapterId) => clamp(director.rOf[c]);

/** Soft dark blends where one world hands over to the next (never a bright flash).
    `len` is measured in screens of scrolling, so every handover is the same quick blink,
    whatever the chapter's length. Chapters overlap (see .chapter + .chapter in globals.css):
    the old world finishes exactly where the new one starts. */
const BLINK = 0.16;
const VEILS: { at: ChapterId; edge: 'start' | 'end'; len: number }[] = [
  { at: 'hero', edge: 'end', len: BLINK },
  { at: 'bharat', edge: 'start', len: BLINK },
  { at: 'bharat', edge: 'end', len: BLINK },
  { at: 'foundation', edge: 'start', len: BLINK },
  { at: 'foundation', edge: 'end', len: BLINK },
  { at: 'governance', edge: 'start', len: BLINK },
  { at: 'governance', edge: 'end', len: BLINK },
  { at: 'compute', edge: 'start', len: BLINK },
  { at: 'compute', edge: 'end', len: BLINK },
  { at: 'network', edge: 'start', len: BLINK },
  { at: FACTORY ? 'factory' : 'impact', edge: 'end', len: BLINK * 1.3 },
  { at: 'close', edge: 'start', len: BLINK * 1.3 },
];

/* Touch screens scroll natively: the page position arrives in uneven steps and stops dead when a finger lands.
   The film follows a gently eased copy of it there, so the camera and the copy glide instead of stepping.
   (With a mouse or trackpad the scroll itself is already eased, so the position is used as it is.) */
let easedY = -1, easedAt = 0;
function filmY() {
  const y = scrollState.y;
  if (!TOUCH) return y;
  const now = performance.now(), dt = Math.min(0.1, (now - easedAt) / 1000);
  if (dt < 0.002) return easedY < 0 ? y : easedY; // asked twice in one frame
  easedAt = now;
  // first frame, and jumps (a chapter link, a return to the top), land at once
  if (easedY < 0 || Math.abs(y - easedY) > (scrollState.vh || 1) * 1.6) easedY = y;
  else easedY += (y - easedY) * (1 - Math.exp(-dt * 7.5));
  if (Math.abs(y - easedY) < 0.25) easedY = y;
  return easedY;
}

export function updateDirector() {
  const y = filmY(), vh = scrollState.vh || 1;
  const secs = scrollState.sections;
  if (!secs.length) return director;
  let active: ChapterId = 'hero';
  const spanOf: Partial<Record<ChapterId, number>> = {};
  for (const s of secs) {
    const span = Math.max(1, s.height - vh);
    spanOf[s.id as ChapterId] = span / vh;
    const r = (y - s.top) / span;
    director.rOf[s.id as ChapterId] = r;
    // chapters overlap by a screen, so a chapter takes over exactly when the previous one ends
    if (y >= s.top - 1) active = s.id as ChapterId;
  }
  if (director.force) {
    const ch = CHAPTERS.find((c) => WORLD_OF[c] === director.force)!;
    director.world = director.force; director.r = 0.5;
    director.fov = sampleKeys(CAMERA[ch], 0.5, director.pos, director.target);
    director.veil = 0;
    return director;
  }
  director.chapter = active;
  const r = clamp(director.rOf[active]);
  director.r = r;
  director.world = WORLD_OF[active];
  let keys = active === 'hero' ? heroKeys(innerWidth / Math.max(1, innerHeight)) : CAMERA[active];
  if (active === 'factory' && FACTORY_KEYS.wide) keys = isTallFrame(innerWidth / Math.max(1, innerHeight)) && FACTORY_KEYS.tall ? FACTORY_KEYS.tall : FACTORY_KEYS.wide;
  // (the factory preview travels as one flowing curve on every device: its path has many keys, and easing to rest at each would stop and start)
  director.fov = (TOUCH || active === 'factory' ? sampleFlow : sampleKeys)(keys, r, director.pos, director.target);
  let veil = 0;
  for (const v of VEILS) {
    if (v.at !== active) continue;
    const len = v.len / (spanOf[active] || 3);
    const a = v.edge === 'end' ? smooth(1 - len, 1, r) : 1 - smooth(0, len, r);
    if (a > veil) veil = a;
  }
  director.veil = veil;
  return director;
}

// dev only: lets a test read where the camera is asked to be
if (process.env.NODE_ENV !== 'production' && typeof window !== 'undefined') Object.assign(window, { __director: director });
