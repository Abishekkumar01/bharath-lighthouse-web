'use client';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { introMode, introState } from '@/components/loader/intro';
import { getLenis } from '@/components/providers/SmoothScroll';
import { useApp } from '@/lib/store';
import { director } from './director';
import { heroIsSplit } from '@/components/home/heroLayout';
import { agxInput } from './silk/agx';
import { RibbonPath, makeSheet, layoutSheet, type WrapSpec, type Cloth, type Sheet } from './silk/ribbon';
import { SATIN_VERT, SATIN_FRAG, AURA_VERT, AURA_FRAG } from './silk/shaders';

/*
 * The opening silk (intro mode 'tricolour'). One story, told once per page load:
 *
 *   0. The headline rises first, and the silk forms beside it (above it on a phone).
 *   1. Saffron is drawn in from the right as a broad sheet with a fine wisp at its end, green rises from the lower left.
 *   2. They settle loosely round the mark, with open air between cloth and mark: saffron over the top and down the
 *      left, green under the bottom and up the right, each end tucked softly behind the other's start. Together they
 *      close one airy circle, saffron above and green below, the mark between them like the white of the flag. Held,
 *      the cloth breathes (a slow swell runs round it).
 *   3. Light runs along both ribbons, round the circle and into the mark: its dots light ring by ring toward the
 *      centre, the B flares, and one wave answers outward (worlds/RingWorld.tsx reads introState.charge / power).
 *   4. Released, each sheet relaxes and drifts away to its own side, out of the light: it darkens, then fades.
 *   5. The page is free to scroll.
 *
 * Contract with the loader (components/loader): it stamps introState.start when the curtain has cleared; this sets
 * html[data-intro] to 'playing', then to 'done' as the ribbons leave (the centred hero's words come in on that), and
 * finally introState.done once the silk has fully gone. In the split opening (components/home/heroLayout.ts) it sets
 * html[data-intro-aura]="1" when the headline may rise: at once, in both layouts, so the words are up first and the
 * silk forms round the mark beside them (above them on a phone). The loop is never squeezed to make room: if it would brush the headline's last letters
 * (measured at the start) the circle sits up to MAX_SHIFT to the right, and where it still passes beneath the words'
 * end the silk sinks into shadow there (uMask), so it flows behind them and they stay clear. Two compositions: *_C (centred, phones) and *_S (split). Dev only: window.__silkT freezes
 * the timeline at a time (s), window.__silkStats collects cloth CPU time.
 *
 * Cloth: silk/ribbon.ts (CPU-laid sheets, 2 × ~6k vertices, only while on screen). Satin shading: silk/shaders.ts.
 * Colours are compensated for the film's AgX tone mapping (silk/agx.ts), which would otherwise turn saffron to salmon.
 */

/** timeline, seconds (per ribbon, after its delay) */
const T_IN = 2.3, T_HOLD = 1.75, T_OUT = 2.1;
const DELAY = [0, 0.15];
const T_END = Math.max(...DELAY) + T_IN + T_HOLD + T_OUT;
/** when the ribbons start to leave (the mark's outward wave sends them on their way) */
const T_EXIT = T_IN + T_HOLD;
/** the charge: light starts along the ribbons as the circle closes, and reaches the mark FLOW_DUR later */
const T_CHARGE = 2.0, FLOW_DUR = 0.9;
const T_MARK = T_CHARGE + FLOW_DUR * 0.85;
/** the centred hero's words come in once the ribbons are on their way out */
const T_REVEAL = T_EXIT + 0.45;
/** the page is held still until the ribbons begin to leave */
const T_RELEASE = T_EXIT - 0.15;
/** split opening: the headline rises once the mark has powered up if the loop is clear of it, else as the silk leaves */
// the headline rises first, as the silk begins to arrive
const T_AURA_EARLY = 0.1;
/** furthest the circle may sit right of the mark to keep clear of the words (unscaled units); past that the silk
 *  passes beneath the words' end, in shadow */
const MAX_SHIFT = 0.35;

const sst = (a: number, b: number, v: number) => { const x = Math.min(1, Math.max(0, (v - a) / (b - a))); return x * x * (3 - 2 * x); };

/**
 * Depth along a ribbon: it comes in nearer the camera and lies a little further back as it goes round, so at each
 * crossing the entering ribbon passes in front and the other's end tucks in behind it; a gentle rise and fall on the
 * way keeps the cloth from lying flat like a ring.
 */
const drape = (seed: number) => (u: number) => 0.7 - 1.45 * sst(0.1, 0.97, u) + 0.22 * Math.sin(Math.PI * 1.8 * u + seed);
/** loose, not round: the radius wanders a few percent along the cloth, as silk does when it is laid by hand */
const loose = (r: number, seed: number) => (u: number) => r * (1 + 0.03 * Math.sin(Math.PI * 1.3 * u + seed) + 0.012 * Math.sin(Math.PI * 3.1 * u + seed * 2));

/*
 * The loop sits well clear of the mark (its dot field ends at ≈2.97; the silk's inner edge is near 4.0), wider than
 * tall so it stays under the header. Saffron lands at the upper right and runs anticlockwise over the top and down the
 * left; green lands at the bottom and runs anticlockwise up the right, so the two read as one slow swirl. Their ends
 * overlap the other's start by a short stretch only: no doubled cloth.
 */
const R_X = 4.75, R_Y = 4.1;
const S_TH0 = 0.5, S_TH1 = 4.45;          // saffron: upper right → top → left → lower left
const G_TH0 = 4.2, G_TH1 = Math.PI * 2 + 0.85; // green: lower left → bottom → right → upper right
const SAFFRON_S: WrapSpec = {
  start: [12.5, 8.5, 2.0], c1: [8.2, 4.4, 2.0], lead: 2.0,
  th0: S_TH0, th1: S_TH1, cy: -0.15, tilt: 0, openK: 0.3, exitDir: [0.8, 0.6], drift: [1.3, 1.1],
  rx: loose(R_X, 0.4), ry: loose(R_Y, 0.4), z: drape(0.3),
};
const GREEN_S: WrapSpec = {
  start: [-15, -9.0, 2.0], c1: [-8.5, -7.2, 2.0], lead: 2.6,
  th0: G_TH0, th1: G_TH1, cy: -0.15, tilt: 0, openK: 0.3, exitDir: [-0.45, -1], drift: [-1.2, -1.1],
  rx: loose(R_X, 2.2), ry: loose(R_Y, 2.2), z: drape(1.9),
};

/*
 * Centred opening (phones, narrow screens): the words come in below once the silk has gone. Same story, scaled to
 * the frame (frameScale) and turned a touch so it reads well in a tall frame.
 */
const SAFFRON_C: WrapSpec = { ...SAFFRON_S, start: [21, 2.2, 2.0], c1: [11.5, 4.2, 2.2], tilt: 0.1, rx: loose(4.6, 0.4), ry: loose(4.3, 0.4) };
const GREEN_C: WrapSpec = { ...GREEN_S, start: [-21, -7.4, 2.0], c1: [-12.5, -6.6, 2.2], tilt: 0.1, rx: loose(4.6, 2.2), ry: loose(4.3, 2.2) };

type Ribbon = {
  spec: WrapSpec; path: RibbonPath; sheet: Sheet; mat: THREE.ShaderMaterial; mesh: THREE.Mesh;
  cloth: Cloth; delay: number; L0: number; A0: number; hw0: number; roll0: number; lastHead: number; lastT: number;
};

/** colour only: alpha is never accumulated into the frame (keeps bloom and the page behind clean) */
const COLOUR_ONLY = {
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
} as const;

function satin(c: { deep: string; shadow: string; body: string; lit: string; spec: string; specK: number; sheen: string }) {
  return new THREE.ShaderMaterial({
    vertexShader: SATIN_VERT, fragmentShader: SATIN_FRAG,
    uniforms: {
      uC0: { value: agxInput(c.deep) }, uC1: { value: agxInput(c.shadow) }, uC2: { value: agxInput(c.body) }, uC3: { value: agxInput(c.lit) },
      // specK evens out the two highlights' brightness (green weighs far more in luminance than saffron)
      uSpec: { value: agxInput(c.spec).multiplyScalar(c.specK) }, uSheen: { value: agxInput(c.sheen).multiplyScalar(c.specK) },
      uAlpha: { value: 0 }, uGlow: { value: 0 }, uFlow: { value: -99 }, uFlowK: { value: 0 }, uDim: { value: 0 },
      uMask: { value: new THREE.Vector4(1e3, 1e3, -1e3, -1e3) }, uMaskK: { value: 0 },
      uMarkV: { value: new THREE.Vector3() }, uRim: { value: 0 },
    },
    // opaque silk with depth, so its own turns and the two ribbons sort correctly; alpha only melts the ends away
    transparent: true, depthWrite: true, depthTest: true, side: THREE.DoubleSide, fog: false,
    ...COLOUR_ONLY, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
}

/** portrait screens (centred composition, a smaller mark and plenty of height): a roomier loop */
function frameScale() {
  if (typeof window === 'undefined') return 1;
  const asp = window.innerWidth / Math.max(1, window.innerHeight);
  return asp < 1 ? 1.12 : 1;
}

const markV = new THREE.Vector3();
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3(), ndc = new THREE.Vector2();
/** where a screen point (CSS px) lands in the mark's plane */
function toPlane(camera: THREE.Camera, px: number, py: number): THREE.Vector3 | null {
  ndc.set((2 * px) / window.innerWidth - 1, 1 - (2 * py) / window.innerHeight);
  ray.setFromCamera(ndc, camera);
  return ray.ray.intersectPlane(plane, hit) ? hit : null;
}

/** the drawn extent of the hero headline's text (not its box), CSS px */
function headlineRect(): DOMRect | null {
  const h = document.querySelector('.hero-words h1');
  if (!h) return null;
  // the glyphs only: the headline's line wrappers are full-width blocks, so measure each text run
  const rg = document.createRange();
  const walk = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
  let l = 1e9, t = 1e9, r = -1e9, b = -1e9;
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!n.textContent?.trim()) continue;
    rg.selectNodeContents(n);
    for (const q of rg.getClientRects()) {
      if (q.width <= 0) continue;
      l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom);
    }
  }
  return r > l && b > t ? new DOMRect(l, t, r - l, b - t) : null;
}

/**
 * Split opening: the headline as it will stand once risen, in the mark's plane (unscaled units): the glyphs' left
 * and right (the lines are full-width blocks) and the heading's own box top and bottom (its lines rise inside it).
 */
function headlineBox(camera: THREE.Camera, sc: number): [number, number, number, number] | null {
  const rc = headlineRect();
  const h = document.querySelector('.hero-words h1');
  if (!rc || !h) return null;
  const hb = h.getBoundingClientRect();
  const a = toPlane(camera, rc.left, hb.bottom), b = toPlane(camera, rc.right, hb.top);
  return a && b ? [a.x / sc, a.y / sc, b.x / sc, b.y / sc] : null;
}

/**
 * The words are up while the silk forms, so the loop keeps clear of them where it can. How far right (unscaled
 * units) would the circle have to sit for the silk, with its breath and an air gap, to clear the headline?
 * The circle only ever moves a little (MAX_SHIFT) and is never made tighter; beyond that the silk passes beneath
 * the words' end in shadow (uMask).
 */
function clearShift(box: [number, number, number, number] | null, s: WrapSpec, hw: number): number {
  if (!box) return 0;
  const [, yb, xr, yt] = box;
  const m = 0.38 + hw * 1.15;
  let need = 0;
  for (let i = 0; i <= 72; i++) {
    const th = Math.PI * (0.5 + i / 72);
    const u = Math.min(1, Math.max(0, (th - s.th0) / (s.th1 - s.th0)));
    const px = s.rx(u) * Math.cos(th) * 1.035, py = s.cy + s.ry(u) * Math.sin(th) * 1.035;
    if (py + m < yb || py - m > yt) continue;
    need = Math.max(need, xr + m - px);
  }
  return need;
}

/**
 * Centred opening: where does the hero headline begin, in the mark's plane? If it sits high (short or wide
 * screens) the loop is flattened so the silk's lowest edge stays a margin above the words.
 */
function headroom(camera: THREE.Camera): number {
  const h = document.querySelector('.hero-words h1');
  if (!h) return 1;
  const rc = h.getBoundingClientRect();
  if (rc.height <= 0) return 1;
  const p = toPlane(camera, window.innerWidth / 2, rc.top - 10);
  if (!p) return 1;
  const sc = frameScale();
  const room = -p.y / sc + GREEN_C.cy - 0.75 / sc;
  return Math.min(1, Math.max(0.8, room / (GREEN_C.ry(0.5) * 1.02)));
}

/** how far the frame reaches from the mark in each direction (mark's plane) */
function frameReach(camera: THREE.Camera) {
  const W = window.innerWidth, H = window.innerHeight;
  const r = toPlane(camera, W, H / 2)?.x ?? 8;
  const l = toPlane(camera, 0, H / 2)?.x ?? -8;
  const b = toPlane(camera, W / 2, H)?.y ?? -6;
  return { r, l, b };
}

export default function IntroSilk() {
  const group = useRef<THREE.Group>(null);
  const t0 = useRef(-1);
  const held = useRef(false);
  const revealed = useRef(false);
  const leaving = useRef(-1);
  /** vertical squash of the loop (centred opening), so it always clears the headline */
  const squash = useRef(1);
  /** split opening: the loop's left limit, and when the headline may rise */
  const left = useRef(99);
  const tAura = useRef(T_AURA_EARLY);
  const shift = useRef(0);
  const aura = useRef(false);
  const mode = useMemo(() => introMode(), []);
  const camera = useThree((s) => s.camera);

  const res = useMemo(() => {
    const lo = typeof window !== 'undefined' && (window.innerWidth < 760 || (navigator.hardwareConcurrency || 8) <= 4);
    const seg = lo ? 240 : 320, across = lo ? 18 : 28;
    const split = heroIsSplit();
    // portrait: a more diagonal loop and slightly broader silk read better in the narrow frame
    const portrait = typeof window !== 'undefined' && window.innerWidth < window.innerHeight;
    const tiltUp = (w: WrapSpec): WrapSpec => (portrait ? { ...w, tilt: w.tilt + 0.2 } : w);
    const SAFFRON = split ? SAFFRON_S : tiltUp(SAFFRON_C), GREEN = split ? GREEN_S : tiltUp(GREEN_C);
    const wide = portrait ? 1.12 : 1;
    const scale = split ? 1 : frameScale();
    const mk = (spec: WrapSpec, mat: THREE.ShaderMaterial, cloth: Cloth, delay: number, order: number): Ribbon => {
      const path = new RibbonPath();
      path.build(spec, 0, 0, scale);
      const sheet = makeSheet(seg, across);
      const mesh = new THREE.Mesh(sheet.geo, mat);
      mesh.frustumCulled = false;
      mesh.renderOrder = order;
      // a first layout so the geometry is sane when it is compiled and uploaded behind the loader
      layoutSheet(sheet, path, path.len, 0, cloth);
      return { spec, path, sheet, mat, mesh, cloth, delay, L0: path.len, A0: path.approach, hw0: cloth.hw, roll0: cloth.roll ?? 0, lastHead: 0, lastT: -1 };
    };
    const saffron = mk(SAFFRON, satin({ deep: '#2B0D03', shadow: '#7A2E06', body: '#D9640F', lit: '#F28B2E', spec: '#FFD39A', specK: 0.85, sheen: '#FFB46A' }),
      { hw: 0.72 * wide, seed: 0.3, flutter: 0, calm: 0, turnAt: 1e4, tipTurn: 1.1, turnDir: 1, loopTurnAt: 0, turnSpan: 5.5, legK: 4.2, roll: 1.0, wisp: 2.6 }, DELAY[0], 20);
    const green = mk(GREEN, satin({ deep: '#03140A', shadow: '#0B3D1A', body: '#1C8538', lit: '#3BAF5A', spec: '#CFF7DC', specK: 0.4, sheen: '#8EE6AE' }),
      { hw: 0.72 * wide, seed: 2.1, flutter: 0, calm: 0, turnAt: 1e4, tipTurn: -1.1, turnDir: -1, loopTurnAt: 0, turnSpan: 5.5, legK: 3.8, roll: 1.05, wisp: 2.6 }, DELAY[1], 21);
    const auraMat = new THREE.ShaderMaterial({
      vertexShader: AURA_VERT, fragmentShader: AURA_FRAG,
      uniforms: { uK: { value: 0 }, uCore: { value: agxInput('#1A2F66') }, uWarm: { value: agxInput('#5A2208') }, uGreen: { value: agxInput('#0B3D1A') } },
      transparent: true, depthWrite: false, depthTest: true, fog: false,
      ...COLOUR_ONLY, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    });
    const aura = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), auraMat);
    aura.position.z = -0.9;
    aura.renderOrder = 19;
    aura.frustumCulled = false;
    return { ribbons: [saffron, green], aura, auraMat, scale, split };
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') (window as unknown as { __intro: typeof introState }).__intro = introState;
    return () => {
      for (const r of res.ribbons) { r.sheet.geo.dispose(); r.mat.dispose(); }
      res.aura.geometry.dispose(); res.auraMat.dispose();
      if (held.current) getLenis()?.start();
      introState.charge = -1; introState.power = 0;
      if (typeof document !== 'undefined') { delete document.documentElement.dataset.intro; delete document.documentElement.dataset.introAura; delete document.documentElement.dataset.introGlow; }
    };
  }, [res]);

  useFrame(() => {
    const g = group.current; if (!g) return;
    if (introState.done || introState.start < 0) {
      // until the loader lets go, the silk stays in the scene (drawn fully transparent) while the GPU is still warming
      // up behind the loader, so its programs are compiled with everything else and the first frame never hitches
      const warm = !introState.done && useApp.getState().loaded < 1;
      if (g.visible !== warm) g.visible = warm;
      if (warm) for (const r of res.ribbons) r.mat.uniforms.uAlpha.value = 0;
      return;
    }
    if (t0.current < 0) {
      t0.current = introState.start;
      document.documentElement.dataset.intro = 'playing';
      // fit the composition to this screen once, at the start: the headline's room, the frame's reach
      const hw = res.ribbons[0].cloth.hw;
      if (res.split) {
        // the words come first and the silk forms round the mark beside them. The loop is never squeezed for them:
        // if it would brush the headline's last letters the whole circle sits a touch to the right instead, and
        // only on a split screen too narrow even for that do the words wait for the silk to leave
        const need = clearShift(headlineBox(camera, res.scale), res.ribbons[0].spec, hw);
        const cx = Math.min(need, MAX_SHIFT);
        if (cx > 0) for (const rb of res.ribbons) rb.spec = { ...rb.spec, cx };
        shift.current = need;
      } else {
        // centred (phones): the loop is flattened to stay above the words, which sit below the mark
        squash.current = headroom(camera);
      }
      tAura.current = T_AURA_EARLY;
      // wherever the silk passes beneath the words (the green's way in, on a phone), it is in shadow
      const box = headlineBox(camera, res.scale);
      if (box) {
        const k = res.scale, pad = 0.12;
        for (const rb of res.ribbons) rb.mat.uniforms.uMask.value.set((box[0] - pad) * k, (box[1] - pad) * k, (box[2] + pad) * k, (box[3] + pad) * k);
      }
      const fr = frameReach(camera);
      const sc = res.scale;
      // the loop's furthest reach from the mark; the silk only starts to melt away beyond it
      const rMax = Math.max(res.ribbons[0].spec.rx(0.5), res.ribbons[0].spec.ry(0.5)) * 1.05 * sc;
      for (const rb of res.ribbons) {
        rb.path.build(rb.spec, 0, 0, sc, squash.current, left.current);
        rb.L0 = rb.path.len;
        rb.A0 = rb.path.approach;
        const loopLen = rb.path.len - rb.path.approach;
        rb.cloth.legAt = loopLen;
        // no full twist (it reads as rope): the sheet only rolls partway as it flows (cloth.roll)
        rb.cloth.turnAt = 1e4;
        // the silk melts into the dark before it reaches the edge of the frame on its own side
        const reach = rb === res.ribbons[0] ? fr.r : Math.min(-fr.l, -fr.b * 1.25);
        // (the big trailing sheets may sweep right across their side of the screen before they go)
        rb.cloth.r0 = Math.max(rMax + 2.2 * sc, reach * 1.02);
        rb.cloth.r1 = rb.cloth.r0 + 3.5 * sc;
      }
      if (process.env.NODE_ENV !== 'production') {
        performance.mark('silk:first-frame');
        const hr = headlineRect();
        (window as unknown as { __silkFit: unknown }).__silkFit = { fr, left: left.current, squash: squash.current, cx: res.ribbons[0].spec.cx ?? 0, need: shift.current, aura: tAura.current, headline: hr && [hr.left, hr.top, hr.right, hr.bottom], cloth: res.ribbons.map((r) => ({ ...r.cloth, L0: r.L0, approach: r.path.approach })) };
        (window as unknown as { __silkRes: unknown }).__silkRes = res;
      }
    }
    let t = (performance.now() - t0.current) / 1000;
    if (process.env.NODE_ENV !== 'production') {
      const ft = (window as unknown as { __silkT?: number }).__silkT;
      if (typeof ft === 'number') t = ft;
    }
    if (t < 0) { g.visible = false; return; }

    // the page waits for the silk; if the film moves on anyway, the silk bows out quickly
    const away = director.chapter !== 'hero' || director.r > 0.06;
    if (away && leaving.current < 0) leaving.current = t;
    const fade = leaving.current >= 0 ? 1 - sst(leaving.current, leaving.current + 0.35, t) : 1;
    if (t < T_RELEASE && !away) { const l = getLenis(); if (l && !l.isStopped) l.stop(); held.current = true; }
    else if (held.current) { held.current = false; getLenis()?.start(); }
    if (!revealed.current && (t >= T_REVEAL || away)) { revealed.current = true; document.documentElement.dataset.intro = 'done'; }
    // the words rise first, and the silk forms beside them
    if (!aura.current && (t >= tAura.current || away)) { aura.current = true; document.documentElement.dataset.introAura = '1'; }

    // the charge: light along the ribbons, then the mark (RingWorld reads these)
    const cT = t - T_CHARGE;
    const power = fade * sst(T_CHARGE, T_CHARGE + 0.5, t) * (1 - sst(T_EXIT, T_EXIT + 1.3, t));
    introState.power = power;
    introState.charge = t >= T_MARK && fade > 0 ? t - T_MARK : -1;

    // as the silk draws away, the traces of its colours arrive in the corners of the frame (home3d.css, .tri-rad)
    if (t >= T_EXIT + 0.9 || fade < 1) document.documentElement.dataset.introGlow = '1';
    if (t >= T_END || fade <= 0) {
      g.visible = false;
      introState.done = true;
      introState.charge = -1; introState.power = 0;
      document.documentElement.dataset.intro = 'done';
      document.documentElement.dataset.introAura = '1';
      if (held.current) { held.current = false; getLenis()?.start(); }
      return;
    }
    const dev = process.env.NODE_ENV !== 'production' ? (window as unknown as { __silkStats?: { cpu: number[]; noDraw?: boolean } }) : null;
    const c0 = dev ? performance.now() : 0;
    g.visible = !(dev?.__silkStats?.noDraw);

    // the mark in view space: its light falls on the silk from inside the loop
    markV.set(0, 0, 0).applyMatrix4(camera.matrixWorldInverse);
    for (const rb of res.ribbons) {
      const tk = t - rb.delay;
      const L0 = rb.L0;
      let head: number, open = 0, leave = 0;
      if (tk <= 0) head = 0;
      // drawn in fast, then slowing as the circle closes
      else if (tk < T_IN) head = L0 * 0.955 * (1 - Math.pow(1 - tk / T_IN, 3.2));
      // held: the cloth keeps flowing round the mark, slowly, so the loop never freezes
      else if (tk < T_EXIT) { const y = (tk - T_IN) / T_HOLD; head = L0 * (0.955 + 0.045 * y * y * (3 - 2 * y)); }
      else {
        // drawn back to its own side: the loop unwinds and drifts away as the cloth melts into the dark
        leave = Math.min(1, (tk - T_EXIT) / T_OUT);
        // released: the cloth relaxes, lets go of the mark and drifts away to its own side, out of the light;
        // the wisp slips back a little as it goes
        head = L0 - L0 * 0.3 * Math.pow(leave, 1.3);
        open = sst(0, 0.9, leave);
      }
      const calm = sst(T_IN * 0.7, T_IN + 0.1, tk) * (1 - sst(T_EXIT, T_EXIT + 0.5, tk));
      const dt = rb.lastT >= 0 ? Math.max(1 / 240, t - rb.lastT) : 1 / 60;
      const speed = Math.abs(head - rb.lastHead) / dt;
      rb.lastHead = head; rb.lastT = t;
      rb.cloth.flutter += (Math.min(1, speed / 22) - rb.cloth.flutter) * 0.2;
      rb.cloth.calm = calm;
      // held loosely: the whole loop breathes slowly, and a soft swell travels round it
      // the physics of the arrival: flung round the mark the cloth swings out a little wide, then settles in
      // (a touch past rest and back); slowed, gravity lets its trailing leg sag; held, it breathes
      const settle = 0.035 * (1 - sst(0.2, T_IN + 0.9, tk)) - 0.012 * Math.sin(Math.PI * sst(T_IN * 0.7, T_IN + 1.3, tk));
      const breath = settle + 0.018 * Math.sin(t * 1.05 + rb.cloth.seed);
      const ripple = 0.016 * (0.4 + 0.6 * calm);
      const sag = (rb === res.ribbons[0] ? 1.3 : 0.7) * sst(0.6, T_IN + 1.2, tk) * (1 - 0.5 * open);
      // in the wind: it flies in on the air, rides it gently while held, and drifts off on it
      const wind = 1 - 0.45 * calm + 0.25 * open;
      // flying in it is drawn taut and twisting (narrower, rolling), then it spreads open and its rolls relax
      const spread = sst(0.15, T_IN * 0.95, tk);
      rb.cloth.hw = rb.hw0 * (0.6 + 0.4 * spread);
      rb.cloth.roll = rb.roll0 * (1.35 - 0.45 * spread);
      rb.path.build(rb.spec, open, breath, res.scale, squash.current, left.current, ripple, t * 1.15 + rb.cloth.seed, sag, wind);
      // the sag lengthens the way in a little: keep the free end where it was on the loop
      layoutSheet(rb.sheet, rb.path, head + (rb.path.approach - rb.A0), t, rb.cloth);
      const u = rb.mat.uniforms;
      u.uAlpha.value = (tk > 0 ? 1 : 0) * fade * (1 - sst(0.12, 0.7, leave));
      u.uDim.value = sst(0, 0.55, leave);
      u.uMaskK.value = sst(tAura.current, tAura.current + 0.9, t);
      u.uGlow.value = 0.06 * calm + 0.1 * power;
      u.uMarkV.value.copy(markV);
      u.uRim.value = fade * (0.3 * calm + 0.9 * power) * (1 - sst(0, 0.6, leave));
      // the band of light starts out in the leg and runs round the loop to the free end
      const mStart = (rb.cloth.legAt ?? 20) + 5;
      u.uFlow.value = mStart - (cT / FLOW_DUR) * (mStart + 3);
      u.uFlowK.value = fade * sst(0, 0.15, cT) * (1 - sst(FLOW_DUR * 0.75, FLOW_DUR + 0.35, cT));
    }
    // the light behind the mark swells as it powers up, with a flare when the charge arrives
    const pc = introState.charge;
    const flare = pc >= 0 ? sst(0.45, 0.62, pc) * (1 - sst(0.75, 1.9, pc)) : 0;
    res.auraMat.uniforms.uK.value = power * (0.75 + 0.6 * flare);
    // dev only: CPU time of the cloth per frame, for the performance probes
    if (dev) (dev.__silkStats ??= { cpu: [] }).cpu.push(performance.now() - c0);
  });

  if (mode !== 'tricolour') return null;
  return (
    <group ref={group} visible={false}>
      <primitive object={res.aura} />
      <primitive object={res.ribbons[0].mesh} />
      <primitive object={res.ribbons[1].mesh} />
    </group>
  );
}
