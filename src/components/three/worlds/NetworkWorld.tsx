'use client';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { director, progressOf, smooth, clamp, lerp, isTallFrame, FACTORY, FACTORY_KEYS, TOUCH, type Key } from '../director';
import { SITES } from '@/content/film';
import { noise2, rng } from '../util';
import { scrollState } from '@/lib/store';
import { HotspotAnchors } from '../hotspots';
import { RIG } from '../rig';
import { audio } from '@/lib/audio';
import { Boundary, CROWN_TOP, HubCrown } from './NetworkDome';

/* ==================================================================
   06 · Scale, 07 · Impact.
   A night valley ringed by mountains. Four calm lines of light come
   in over the ridges and run down the passes towards the valley. The
   massif in the middle sinks away and seven facility campuses rise out
   of the ground: long low halls with cooling plant on the roof, an
   office block, a transformer yard and generator row, lit window bands
   and loading doors, all on a concrete apron inside a perimeter road.
   The four trunks fire; the light runs on through the roads and each
   department's campus powers up in turn. Last, the State Intelligence
   Brain at the centre links every campus. Impact pulls back over the
   whole valley; one quiet line rides the far ridge.
   ================================================================== */

/** Additive light that leaves alpha alone. Plain AdditiveBlending also adds alpha, so where many
 *  strands overlap the buffer's alpha climbs to dozens; bloom carries that alpha and its blend
 *  overshoots into negative light: black discs around the brightest points. */
const ADD = {
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  blendEquationAlpha: THREE.AddEquation, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
} as const;

/* Preview (?factory): one more chapter after Impact. The camera leaves the valley, follows the northern stream of
   light upstream through its pass, and comes out over a second basin where the AI factory stands: the source the
   streams run from. Everything marked FX belongs to that preview; without the flag nothing here changes. */
const FX = FACTORY;
/** phones: fewer strands and sparks */
const SMALL = FX && TOUCH && typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) < 820;
/** the factory's basin, north of the valley, behind a ridge the stream climbs (crest on RIDGE_Z, saddle at SADX) */
const BZ = -290, BR = 102, RIDGE_Z = -166;

const SIZE = 360, SEG = 240;
const PLAIN = 64; // radius of the plain the mountains give up
const ROAD_Y = 0.07;
const STRAND_R0 = 177; // where the bundles come in over the outer ridges

const sstep = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function ridged(x: number, z: number, oct = 5) {
  let a = 0.5, f = 1, v = 0, w = 1;
  for (let o = 0; o < oct; o++) { let n = 1 - Math.abs(noise2(x * f, z * f)); n *= n * w; w = Math.min(1, n * 1.4); v += a * n; f *= 2.0; a *= 0.45; }
  return v;
}

/* ---------------- terrain ---------------- */
/** lateral meander of a pass's centreline */
const passC = (t: number, k: number) => noise2(t * 0.014 + k * 13.1, k * 7.7) * 6;
const BX = passC(BZ, 0), SADX = BX + 2;
/** FX: the stream the last chapter follows, from the forge to the valley: down the town's main street, straight over
 *  the saddle, then down a gully in the long slope in two sweeping bends, and out along the northern pass */
const NC: P2[] = FX ? (() => {
  const a = spline([[BX, BZ + 5], [BX, BZ + 40], [BX + 0.5, BZ + 72], [BX + 1, RIDGE_Z - 40], [SADX, RIDGE_Z - 18], [SADX, RIDGE_Z], [SADX, RIDGE_Z + 15],
    [SADX - 8, -139], [SADX - 15, -126], [SADX - 6, -113], [passC(-100, 0), -100], [passC(-88, 0), -88]], 1);
  for (let r = 87; r >= PLAIN - 1; r -= 1) a.push([passC(-r, 0), -r]);
  return a;
})() : [];
/** the gully the stream climbs: distance from its line on the valley side of the ridge */
const GUL = NC.filter((q) => q[1] > RIDGE_Z - 44 && q[1] < -98);
/** the ridge's profile across its line: a long even slope on the valley side, a shorter one into the basin, a rounded crest */
const ridgeP = (z: number) => { const dz = z - RIDGE_Z, q = Math.abs(dz) / (dz > 0 ? 64 : 38); return q >= 1 ? 0 : (1 - Math.pow(Math.sqrt(q * q + 0.0035), 1.2)) / (1 - Math.pow(0.0035, 0.6)); };
const gullyD = (x: number, z: number) => { let m = 1e9; for (const q of GUL) { const d = (q[0] - x) ** 2 + (q[1] - z) ** 2; if (d < m) m = d; } return Math.sqrt(m); };
function passDist(x: number, z: number) {
  const dNS = Math.abs(x - passC(z, z < 0 ? 0 : 1));
  const dEW = Math.abs(z - passC(x, x < 0 ? 2 : 3));
  return Math.min(dNS, dEW);
}
/** the massif before anything sinks */
function rockH(x: number, z: number) {
  const rad = Math.hypot(x, z);
  const far = sstep(PLAIN, 165, rad);
  let h = ridged(x * 0.0085 + 3.1, z * 0.0085 - 7.3, 4) * (8 + far * 15) + (noise2(x * 0.016 + 4, z * 0.016) * 0.5 + 0.5) * 6 * far;
  h += (ridged(x * 0.04 + 11, z * 0.04 - 4, 2) - 0.3) * 1.2 * Math.min(1, h / 8);
  // four passes cut through the outer ring: that is where the trunk bundles come in
  const carve = sstep(PLAIN - 16, PLAIN + 12, rad);
  // (FX: the northern pass closes behind the valley's rim, where the ridge stands)
  const ch = (1 - sstep(6, 20 + far * 12, passDist(x, z))) * (FX && z < 0 ? sstep(-146, -112, z) : 1);
  h *= 1 - ch * carve * 0.95;
  // inside the plain the rock is continuous until it sinks
  const inner = 1 - sstep(PLAIN - 8, PLAIN + 8, rad);
  h = Math.max(h, inner * (6 + noise2(x * 0.05, z * 0.05) * 2.5));
  // FX: the hills open into a level basin for the factory
  if (FX) {
    // north of the valley's rim the country is rougher: the same massif, warped and carried to finer octaves, so the
    // crests run sharp and the flanks are cut by gullies
    const w = sstep(-96, -128, z);
    if (w > 0) {
      const wx = x + noise2(x * 0.021 + 1.7, z * 0.021) * 10, wz = z + noise2(x * 0.021, z * 0.021 + 8.3) * 10;
      let hd = ridged(wx * 0.0085 + 3.1, wz * 0.0085 - 7.3, 5) * (8 + far * 15) * 1.12 + (noise2(x * 0.016 + 4, z * 0.016) * 0.5 + 0.5) * 6 * far;
      hd += (ridged(wx * 0.045 + 11, wz * 0.045 - 4, 3) - 0.35) * 1.9 * Math.min(1, hd / 9);
      h = lerp(h, hd, w);
    }
    // a real ridge between the valley and the basin: a long slope on the valley side, a saddle where the stream crosses
    // the valley's northern flank, where the climb begins: spurs and gullies cut into the slope
    const cw = sstep(-58, -84, z) * (1 - w);
    // (only octaves the grid resolves: anything finer is carried per pixel in the shading normal, not in the mesh)
    if (cw > 0) h += (ridged(x * 0.05 + 21, z * 0.05 - 9, 2) - 0.42) * 3.2 * cw * Math.min(1, h / 7);
    const rp = ridgeP(z), sx = (x - SADX) / 26;
    h += 34 * rp * (0.78 + 0.3 * noise2(x * 0.018 + 2, 5.5)) * (1 - 0.36 * Math.exp(-sx * sx));
    // its crest is broken into teeth away from the saddle, so the skyline is cut sharp against the dusk
    h += 34 * rp * rp * 0.13 * (ridged(x * 0.05 + 3.3, z * 0.03 + 1, 2) - 0.45) * (1 - Math.exp(-sx * sx * 0.6));
    // the gully the stream climbs to the saddle, and runs down on the far side: an even floor, lower than the ground about it
    if (z > RIDGE_Z - 60 && z < -84 && Math.abs(x - SADX) < 64) h = lerp(Math.min(h, 34 * 0.47 * rp + 1.2), h, sstep(4.5, 19, gullyD(x, z)));
    h *= sstep(BR - 14, BR + 26, Math.hypot(x - BX, z - BZ) + noise2(x * 0.03 + 9, z * 0.03) * 5);
  }
  return Math.max(0, h - 1.2);
}
/** how much of the rock sinks here (1 on the plain, 0 in the outer ring) */
const sinkMask = (x: number, z: number) => 1 - sstep(PLAIN, PLAIN + 22, Math.hypot(x, z) + noise2(x * 0.03, z * 0.03) * 6);
/** when the rock here starts to sink: the front moves away from the camera, south to north */
const sinkStart = (x: number, z: number) => clamp(clamp((PLAIN + 16 - z) / (2 * PLAIN + 32)) * 0.8 + noise2(x * 0.05 + 5, z * 0.05) * 0.03, 0, 0.85);
/** terrain height once the plain is open */
const finalH = (x: number, z: number) => rockH(x, z) * (1 - sinkMask(x, z));

/** the valley's tile by default; FX adds a second tile to the north (depth d, centred on cz) for the factory's basin */
function terrainGeometry(d = SIZE, segZ = SEG, cz = 0, segX = SEG, skirt = false) {
  // (skirt: one more row on the southern edge, tucked under the neighbouring tile, so the join between two tiles of
  // different density can never show a crack)
  const rows = segZ + (skirt ? 1 : 0);
  const g = new THREE.PlaneGeometry(SIZE, d, segX, rows);
  g.rotateX(-Math.PI / 2);
  if (cz) g.translate(0, 0, cz);
  const p = g.attributes.position as THREE.BufferAttribute;
  const n = p.count, N = segX + 1, NZ = rows + 1, stepX = SIZE / segX, stepZ = d / segZ;
  if (skirt) for (let j = 0; j < NZ; j++) for (let i = 0; i < N; i++) p.setZ(j * N + i, cz - d / 2 + Math.min(j, segZ) * stepZ + (j > segZ ? 1.2 : 0));
  const H = new Float32Array(n), G = new Float32Array(n * 2), S0 = new Float32Array(n), M = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = p.getX(i), z = p.getZ(i); H[i] = rockH(x, z); S0[i] = sinkStart(x, z); M[i] = sinkMask(x, z); }
  // gradient from the grid itself (central differences): no extra noise evaluations
  for (let j = 0; j < NZ; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i;
    const xl = H[j * N + Math.max(0, i - 1)], xr = H[j * N + Math.min(N - 1, i + 1)];
    const zu = H[Math.max(0, j - 1) * N + i], zd = H[Math.min(NZ - 1, j + 1) * N + i];
    const sx = (i > 0 && i < N - 1 ? 2 : 1) * stepX, sz = (j > 0 && j < NZ - 1 ? 2 : 1) * stepZ;
    G[k * 2] = (xr - xl) / sx;
    G[k * 2 + 1] = (zd - zu) / sz;
  }
  if (skirt) for (let i = 0; i < N; i++) {
    const k = (NZ - 1) * N + i, k0 = k - N, zu = H[Math.max(0, NZ - 3) * N + i];
    H[k] = H[k0] - 2.2; S0[k] = S0[k0]; M[k] = M[k0];
    G[k * 2] = G[k0 * 2]; G[k * 2 + 1] = G[k0 * 2 + 1] = (H[k0] - zu) / stepZ;
  }
  // FX: each cell is split along the diagonal whose ends are closer in height, so a crest or a gully that runs across
  // the grid keeps a clean line (a fixed diagonal cuts it into a row of teeth)
  if (FX) {
    const idx = new Uint32Array(segX * rows * 6); let o = 0;
    for (let j = 0; j < rows; j++) for (let i = 0; i < segX; i++) {
      const a = i + N * j, b = i + N * (j + 1), c = i + 1 + N * (j + 1), e = i + 1 + N * j;
      if (Math.abs(H[a] - H[c]) < Math.abs(H[b] - H[e])) { idx[o++] = a; idx[o++] = b; idx[o++] = c; idx[o++] = a; idx[o++] = c; idx[o++] = e; }
      else { idx[o++] = a; idx[o++] = b; idx[o++] = e; idx[o++] = b; idx[o++] = c; idx[o++] = e; }
    }
    g.setIndex(new THREE.BufferAttribute(idx, 1));
  }
  g.setAttribute('aH', new THREE.BufferAttribute(H, 1));
  g.setAttribute('aG', new THREE.BufferAttribute(G, 2));
  g.setAttribute('aS0', new THREE.BufferAttribute(S0, 1));
  g.setAttribute('aMask', new THREE.BufferAttribute(M, 1));
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, cz), SIZE);
  return g;
}

const terrainVertex = /* glsl */`
  attribute float aH; attribute vec2 aG; attribute float aS0; attribute float aMask;
  uniform float uSink;
  varying vec3 vW; varying vec3 vN; varying float vK; varying float vFront;
  void main(){
    float f = smoothstep(aS0, aS0 + .14, uSink);
    float k = f * aMask;
    float s = 1. - k;
    vec3 p = position; p.y = aH * s;
    vN = normalize(vec3(-aG.x * s, 1., -aG.y * s));
    vK = k;
    // the sinking front carries a faint band of light across the rock
    float fb = 4. * f * (1. - f);
    vFront = fb * fb * aMask * smoothstep(.4, 3., aH);
    vec4 w = modelMatrix * vec4(p, 1.);
    vW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const terrainFragment = /* glsl */`
  uniform vec3 uFog; uniform float uFogD; uniform float uGrid; uniform float uRidge; uniform float uDome; uniform vec4 uD[8]; uniform vec3 uFB;
  varying vec3 vW; varying vec3 vN; varying float vK; varying float vFront;
  float th(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float tn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(th(i), th(i + vec2(1., 0.)), f.x), mix(th(i + vec2(0., 1.)), th(i + 1.), f.x), f.y); }
  // value noise with its gradient (x: value, yz: d/dp)
  vec3 tnd(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f), du = 6. * f * (1. - f);
    float a = th(i), b = th(i + vec2(1., 0.)), c = th(i + vec2(0., 1.)), e = th(i + 1.);
    return vec3(mix(mix(a, b, u.x), mix(c, e, u.x), u.y), du * vec2(mix(b - a, e - c, u.y), mix(c - a, e - b, u.x))); }
  void main(){
    vec3 n = normalize(vN);
    vec3 V = normalize(cameraPosition - vW);
    float d = length(cameraPosition - vW);
    float slope = 1. - n.y;
    vec3 alb = mix(vec3(.04, .05, .07), vec3(.055, .066, .088), smoothstep(.15, .6, slope));
    // FX: rock structure where the camera travels close (the climb and the ridge): ridged detail and strata, folded
    // into the shading normal. Level ground is skipped, so the basin floor and the valley plain pay nothing for it
    // The relief's slope is worked out in closed form (not from screen derivatives, which are flat per triangle and
    // per 2x2 pixels), and every term fades as its wavelength nears the size of a pixel, so far ridgelines stay clean
    float rockM = 0., rk = 0.;
    vec2 fpx = fwidth(vW.xz); float fw = max(fpx.x, fpx.y), fwy = fwidth(vW.y);
    if (uFB.z > 0.) {
      rockM = smoothstep(-62., -90., vW.z) * smoothstep(.4, 2.2, vW.y) * (1. - smoothstep(170., 340., d));
      if (rockM > .002) {
        vec3 t1 = tnd(vW.xz * .11 + 3.);
        float a1 = 2. * t1.x - 1., s1 = sqrt(a1 * a1 + pow(clamp(fw * .5, .03, 1.), 2.));
        float r1 = max(1. - s1, 0.), k1 = 1. - smoothstep(1.2, 3.6, fw);
        vec2 d1 = -(a1 / s1) * 2. * .11 * t1.yz;
        vec2 G = .75 * k1 * 2. * r1 * d1;
        rk = .75 * mix(.3, r1 * r1, k1);
        #ifndef LITE
        float k2 = (1. - smoothstep(50., 150., d)) * (1. - smoothstep(.4, 1.2, fw));
        if (k2 > .002) {
          vec3 t2 = tnd(vW.xz * .31 + vec2(7., 1.));
          float a2 = 2. * t2.x - 1., s2 = sqrt(a2 * a2 + pow(clamp(fw * 1.4, .03, 1.), 2.));
          rk += .2 * k2 * max(1. - s2, 0.);
          G += .2 * k2 * (-(a2 / s2) * 2. * .31 * t2.yz);
        }
        #endif
        // strata: bands that follow height, bent by the relief
        vec2 dy = -n.xz / max(n.y, .2);
        vec2 du = .8 * dy + 1.6 * d1;
        float S = smoothstep(.12, .4, slope), ks = 1. - smoothstep(.22, .55, fwy * .8 + 1.6 * length(d1) * fw);
        vec3 t3 = tnd(vec2(vW.y * .8 + r1 * 1.6, dot(vW.xz, vec2(.04, .025))));
        rk += .32 * S * mix(.5, t3.x, ks);
        G += .32 * S * ks * (t3.y * du + t3.z * vec2(.04, .025));
        vec3 G3 = vec3(G.x, 0., G.y); G3 -= n * dot(n, G3);
        n = normalize(n - 1.6 * rockM * G3);
      }
    }
    // blue hour: a low warm sun just behind the far hills, the open sky as a cool fill from above
    float diff = max(dot(n, normalize(vec3(.3, .45, -1.))), 0.);
    float fill = max(dot(n, normalize(vec3(-.2, 1., .3))), 0.);
    vec3 col = alb * (vec3(1., .8, .62) * diff * .95 + vec3(.42, .56, .9) * fill * .55 + .06);
    // grazing slopes catch cool light along the ridgelines
    float ndv = max(dot(n, V), 0.);
    float rim = (1. - ndv) * (1. - ndv); rim *= rim * (1. - ndv);
    rim *= 1. - .8 * rockM * (1. - smoothstep(8., 70., d));   // FX: rock close to the lens stays dark, no pale sheen
    col += vec3(.03, .08, .24) * rim * (.2 + diff) * (1. - vK);
    // at the end the hills on every side are washed in electric blue
    float hill = (1. - vK) * smoothstep(2., 26., vW.y);
    col += vec3(.012, .05, .2) * uRidge * hill * (.25 + diff * .8 + rim * 1.6);
    // a whisper of topographic contour on the near rock only: texture, not a web of lines
    float hh = vW.y / 3.;
    float cw = fwidth(hh);
    float cf = abs(fract(hh + .5) - .5);
    float cl = (1. - smoothstep(cw * .5, cw * 1.5 + 1e-4, cf)) * (1. - smoothstep(.12, .3, cw)) * smoothstep(1., 3., vW.y);
    col += vec3(.16, .34, .78) * cl * (.016 + diff * .026) * (1. - smoothstep(90., 230., d)) * (1. - .85 * uFB.z * smoothstep(-62., -90., vW.z));
    // the plain: a faint survey grid that only shows where districts have powered up
    vec2 g1 = vW.xz / 3.4, w1 = fwidth(g1);
    float flr = vK * smoothstep(.15, 0., vW.y);
    if (flr > .001) {
      float pool = 0.;
      for (int i = 0; i < 8; i++) { if (uD[i].w > .001) { vec2 q = vW.xz - uD[i].xy; pool += uD[i].w * exp(-dot(q, q) / uD[i].z); } }
      vec2 f1 = abs(fract(g1 + .5) - .5);
      vec2 l1 = (1. - smoothstep(w1 * .5, w1 * 1.5, f1)) * (1. - smoothstep(.18, .45, w1));
      float grid = max(l1.x, l1.y);
      col *= 1. - .3 * flr;
      col += vec3(.06, .16, .46) * grid * (.003 + pool * .045) * flr * uGrid;
      col += vec3(.03, .1, .38) * pool * .06 * flr;
    }
    col += vec3(.2, .5, 1.3) * vFront * .07;
    // once the boundary stands, the world outside it settles back and the ground inside holds a faint light
    float rr = length(vW.xz);
    col *= 1. - .26 * uDome * smoothstep(60., 96., rr);
    col += vec3(.006, .02, .07) * uDome * (1. - smoothstep(20., 62., rr)) * (.4 + .6 * vK);
    // FX: the factory's basin (uFB: centre x, z, strength): a pool of its light on the level ground, a faint survey grid
    float basinK = 0.;
    if (uFB.z > 0.) {
      vec2 qb = vW.xz - uFB.xy; float rb = dot(qb, qb);
      float lvl = smoothstep(.5, 0., vW.y);
      vec2 fb2 = abs(fract(g1 + .5) - .5);
      vec2 lb = (1. - smoothstep(w1 * .5, w1 * 1.5, fb2)) * (1. - smoothstep(.18, .45, w1));
      // the ground round the factory sits a little darker, its ridgelines carry a cool edge: the ribbons stand out
      // the factory's country: strata on the steep faces, finer dark scree on the gentle ground, a cool edge on the crests
      float north = rockM;
      if (north > .002) {
        #ifdef LITE
        float grain = .5;
        #else
        float grain = tn(vW.xz * .8);
        #endif
        float steep = smoothstep(.05, .32, slope);
        col *= mix(1., mix(.78 + .3 * grain, .5 + .62 * rk, steep), north);
        col += vec3(.024, .085, .25) * rim * north * (.35 + diff) * smoothstep(10., 70., d);
      }
      float nearF = exp(-rb / 40000.) * uFB.z;
      col *= 1. - .3 * nearF;
      // the basin floor lies dark and clear of haze, so the units' own light is what the eye reads
      basinK = exp(-rb / 30000.) * lvl * uFB.z;
      col *= 1. - .68 * basinK;
      col += vec3(.02, .085, .27) * rim * nearF * (.5 + diff) * (1. - lvl) * smoothstep(10., 70., d);
      col += (vec3(.03, .1, .38) * (.012 + .05 * exp(-rb / 1500.)) + vec3(.06, .16, .46) * max(lb.x, lb.y) * .006) * exp(-rb / 14000.) * lvl * uFB.z;
    }
    // distance haze, a little thicker low in the valleys
    float ff = 1. - exp(-(uFogD * d) * (uFogD * d));
    float hz = exp(-max(vW.y, 0.) * .06) * smoothstep(70., 260., d) * .5;
    col = mix(col, uFog, clamp(ff + hz * (1. - ff), 0., 1.) * (1. - .8 * basinK));
    gl_FragColor = vec4(max(col, vec3(0.)), 1.);
  }`;

/* ---------------- sky: no stars, a deep navy glow along the horizon ---------------- */
function Sky({ k }: { k: { value: number } }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uHor: { value: new THREE.Color('#13213d') }, uK: k },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */`uniform vec3 uHor; uniform float uK; varying vec3 vD;
      void main(){
        float y = vD.y;
        vec3 zen = vec3(.008, .016, .04);
        vec3 hor = uHor * (1. + uK * .55);
        vec3 col = mix(hor, zen, smoothstep(-.02, .34 + uK * .12, y));
        float north = max(dot(normalize(vec3(vD.x, 0., vD.z) + 1e-5), vec3(0., 0., -1.)), 0.);
        col += vec3(.012, .03, .085) * exp(-max(y, 0.) * 10.) * (.35 + .65 * north * north) * (1. + uK);
        // dawn: a thin warm band low behind the far hills, cooling upward into the blue
        col += vec3(.16, .085, .045) * exp(-max(y, 0.) * 16.) * pow(north, 3.) * (1. + .4 * uK);
        col = mix(col, hor * .55, smoothstep(0., -.08, y));
        gl_FragColor = vec4(col, 1.);
      }`,
  }), [k]);
  return <mesh material={mat} frustumCulled={false} renderOrder={-10}><sphereGeometry args={[600, 48, 24]} /></mesh>;
}

/* ---------------- layout: seven facility campuses, the hub, entries, roads ---------------- */
type Node = { x: number; z: number; hx: number; hz: number; kind: 'hub' | 'district' | 'entry'; idx: number };
/** facility parts, one instanced draw. kind 0 hall · 1 roof plant (cooling unit) · 2 office block · 3 plant box (transformer,
 *  generator) · 4 concrete apron · 5 gravel yard. `base` lifts a part onto a roof; `s0` is the campus's sink start. */
type Part = { x: number; z: number; sx: number; sz: number; h: number; base: number; dist: number; seed: number; kind: number; s0: number };
/** department campuses, in the order the light reaches them (matches the list beside the film) */
export const DOMAINS = SITES.map((s) => s[0]);
const HUB = 7; // index of the hub in the level arrays

function layout() {
  const R = rng(4242);
  const districts: Node[] = [];
  const parts: Part[] = [];
  const anchors: THREE.Vector3[] = [];
  const lamps: { p: THREE.Vector3; d: number; s: number }[] = [];
  const vents: { p: THREE.Vector3; d: number; s: number }[] = [];
  const ang0 = [8, 58, 108, 158, 208, 258, 308];
  const rad0 = [42, 39, 44, 41, 44, 40, 44];
  ang0.forEach((a, i) => {
    const t = ((a + (R() - 0.5) * 8) * Math.PI) / 180, r = rad0[i] + (R() - 0.5) * 3;
    const cx0 = Math.cos(t) * r, cz0 = Math.sin(t) * r;
    // the long axis points at the hub (as near as an axis-aligned campus can), so neighbours never crowd
    const longX = Math.abs(Math.cos(t)) >= Math.abs(Math.sin(t));
    const flip = R() < 0.5 ? -1 : 1;
    const s0 = sinkStart(cx0, cz0);
    // local frame: u along the long axis, v across it
    const LA = 12.5 + R() * 2.5, LB = LA - 1.6 - R() * 1.4, DA = 4.6 + R() * 0.6, DB = 4.2 + R() * 0.6;
    const hA = 2.3 + R() * 0.4, hB = 2.05 + R() * 0.3, gap = 1.9;
    const uA = 0, vA = -(gap / 2 + DA / 2);
    const uB = uA - (LA - LB) / 2, vB = gap / 2 + DB / 2;
    const uO = uA - LA / 2 - 2.3, vO = vA + 0.4;
    const uY = uA + LA / 2 + 2.9, vY = vB - 0.2;
    const u0 = uO - 1.4, u1 = uY + 2.0, v0 = vA - DA / 2, v1 = vB + DB / 2 + 1.1;
    const uc = (u0 + u1) / 2, vc = (v0 + v1) / 2;
    // world position of a local point, measured from the campus centre
    const W = (u: number, v: number): P2 => {
      const uu = (u - uc) * flip, vv = (v - vc) * flip;
      return longX ? [cx0 + uu, cz0 + vv] : [cx0 + vv, cz0 + uu];
    };
    const add = (u: number, v: number, lu: number, lv: number, h: number, kind: number, base = 0) => {
      const [x, z] = W(u, v);
      parts.push({ x, z, sx: longX ? lu : lv, sz: longX ? lv : lu, h, base, dist: i, seed: R(), kind, s0 });
    };
    const pu = (u1 - u0) / 2 + 1.2, pv = (v1 - v0) / 2 + 1.2;
    add(uc, vc, pu * 2, pv * 2, 0.04, 4);                                // apron
    add(uY, vY, 3.8, 4.4, 0.06, 5);                                     // transformer yard
    add(uA, vA, LA, DA, hA, 0);                                         // main hall
    add(uB, vB, LB, DB, hB, 0);                                         // second hall
    add(uO, vO, 2.6, 2.8, 3.1 + R() * 0.5, 2);                          // office block
    for (const dv of [-1.35, 0, 1.35]) add(uY + (R() - 0.5) * 0.3, vY + dv, 0.95, 0.8, 0.95, 3); // transformers
    // a generator row along the outer side of the second hall
    const ng = Math.floor(LB / 2.1);
    for (let k = 0; k < ng; k++) add(uB - LB / 2 + 1.1 + k * 2.1, vB + DB / 2 + 0.55, 1.35, 0.6, 0.6, 3);
    // cooling plant on both roofs: two rows of units, a few gaps
    const roof = (uh: number, vh: number, L: number, D: number, h: number, vent: boolean) => {
      const n = Math.floor((L - 1.4) / 1.55);
      const st = (L - 1.4) / n;
      for (const side of [-1, 1]) for (let k = 0; k < n; k++) {
        if (R() < 0.16) continue;
        const u = uh - L / 2 + 0.7 + (k + 0.5) * st, v = vh + side * D * 0.23;
        add(u, v, st * 0.72, 0.86, 0.42, 1, h);
        if (vent && side < 0 && k % 3 === 1 && R() < 0.8) { const [x, z] = W(u, v); vents.push({ p: new THREE.Vector3(x, h + 0.5, z), d: i, s: R() }); }
      }
    };
    roof(uA, vA, LA, DA, hA, true);
    roof(uB, vB, LB, DB, hB, false);
    // the perimeter road runs round the apron; lamps along it
    const [cx, cz] = W(uc, vc);
    const hx = (longX ? pu : pv) + 1.7, hz = (longX ? pv : pu) + 1.7;
    districts.push({ x: cx, z: cz, hx, hz, kind: 'district', idx: i });
    // sparse, slightly irregular: a lamp every seven metres or so, a few dark
    const ox = hx + 0.55, oz = hz + 0.55, P = 4 * (ox + oz), nl = Math.round(P / 7);
    for (let k = 0; k < nl; k++) {
      let q = (k / nl) * P, x: number, z: number;
      if (q < 2 * ox) { x = cx - ox + q; z = cz - oz; }
      else if ((q -= 2 * ox) < 2 * oz) { x = cx + ox; z = cz - oz + q; }
      else if ((q -= 2 * oz) < 2 * ox) { x = cx + ox - q; z = cz + oz; }
      else { q -= 2 * ox; x = cx - ox; z = cz + oz - q; }
      if (R() < 0.82) lamps.push({ p: new THREE.Vector3(x, 0.75, z), d: i, s: R() });
    }
    const [ax, az] = W(uA, vA);
    anchors.push(new THREE.Vector3(ax, hA + 0.9, az));
  });
  const hub: Node = { x: 0, z: 0, hx: 8.6, hz: 8.6, kind: 'hub', idx: HUB };
  if (FX) {
    factoryParts(parts, vents, rng(9091));
    const RL = rng(9092);
    for (let k = 0; k < 28; k++) { const a = ((k + 0.5) / 28) * Math.PI * 2; lamps.push({ p: new THREE.Vector3(BX + Math.cos(a) * 29.5, 0.75, BZ + Math.sin(a) * 29.5), d: HUB, s: RL() * 0.5 }); }
  }
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; lamps.push({ p: new THREE.Vector3(Math.cos(a) * 7.4, 0.75, Math.sin(a) * 7.4), d: HUB, s: R() }); }
  const entries: Node[] = [
    { x: passC(-PLAIN, 0), z: -PLAIN, hx: 0, hz: 0, kind: 'entry', idx: -1 },
    { x: passC(PLAIN, 1), z: PLAIN, hx: 0, hz: 0, kind: 'entry', idx: -1 },
    { x: PLAIN, z: passC(PLAIN, 3), hx: 0, hz: 0, kind: 'entry', idx: -1 },
    { x: -PLAIN, z: passC(-PLAIN, 2), hx: 0, hz: 0, kind: 'entry', idx: -1 },
  ];
  const nodes = [hub, ...districts, ...entries];
  // edges: a minimum spanning tree over hub + districts, a few loops, each entry to its nearest node
  const core = [0, 1, 2, 3, 4, 5, 6, 7];
  const dd = (a: Node, b: Node) => Math.hypot(a.x - b.x, a.z - b.z);
  const edges: [number, number][] = [];
  const inT = new Set([0]);
  while (inT.size < core.length) {
    let best: [number, number] | null = null, bd = Infinity;
    for (const a of inT) for (const b of core) if (!inT.has(b)) { const d = dd(nodes[a], nodes[b]); if (d < bd) { bd = d; best = [a, b]; } }
    edges.push(best!); inT.add(best![1]);
  }
  const has = (a: number, b: number) => edges.some(([p, q]) => (p === a && q === b) || (p === b && q === a));
  const ring = [1, 2, 3, 4, 5, 6, 7].map((n, i, arr) => [n, arr[(i + 1) % arr.length]] as [number, number]).filter(([a, b]) => !has(a, b));
  ring.sort((p, q) => dd(nodes[p[0]], nodes[p[1]]) - dd(nodes[q[0]], nodes[q[1]]));
  edges.push(...ring.slice(0, 2));
  for (let e = 8; e < 12; e++) {
    let bi = 0, bd = Infinity;
    for (const c of core) { const d = dd(nodes[e], nodes[c]); if (d < bd) { bd = d; bi = c; } }
    edges.push([e, bi]);
  }
  return { nodes, edges, parts, districts, entries, anchors, lamps, vents };
}

type P2 = [number, number];

/** FX: the AI factory. Four blocks stand in the quarters between the streams, which meet at the forge in the middle:
 *  the long glazed compute hall, a second hall with the control block, the power yard, and the cooling plant.
 *  (It shares the valley hub's light level, which is full from Impact on; s0 < 0 means it never sinks or rises.) */
function factoryParts(parts: Part[], vents: { p: THREE.Vector3; d: number; s: number }[], R: () => number) {
  const add = (x: number, z: number, sx: number, sz: number, h: number, kind: number, base = 0) => { parts.push({ x: BX + x, z: BZ + z, sx, sz, h, base, dist: HUB, seed: R(), kind, s0: -1 }); };
  add(0, 0, 45, 45, 0.04, 4);                                            // apron
  // north-west: the long compute hall, glazed down both sides, cooling units along its roof
  add(-12.75, -14.2, 15.5, 7.2, 4.8, 6);
  for (const dz of [-1.75, 1.75]) for (let k = 0; k < 9; k++) if (R() > 0.1) add(-19.35 + k * 1.65, -14.2 + dz, 1.2, 0.9, 0.44, 1, 4.8);
  add(-13.4, -7.1, 13, 2.8, 2.5, 0);                                     // its service wing
  // north-east: the second hall, turned a quarter, with the control block and a mast beside it
  add(14.2, -12.6, 7.2, 15, 5.4, 6);
  for (const dx of [-1.75, 1.75]) for (let k = 0; k < 8; k++) if (R() > 0.1) add(14.2 + dx, -18.9 + k * 1.8, 0.9, 1.3, 0.44, 1, 5.4);
  add(6.7, -6.9, 3.6, 3.6, 7.4, 2);
  add(6.7, -15.8, 1.3, 1.3, 10.5, 7);
  // south-east: the power yard
  add(12.8, 12.8, 15.6, 15.6, 0.06, 5);
  for (const x of [7.6, 11.1, 14.6, 18.1]) for (const z of [7.8, 11.3]) add(x + (R() - 0.5) * 0.2, z, 1.8, 1.3, 1.6, 3);
  add(12.8, 16.6, 13, 2.8, 2.4, 0);
  for (let k = 0; k < 6; k++) add(7.3 + k * 2.2, 19.4, 1.5, 0.7, 0.7, 3);
  // south-west: the cooling plant, a low hall carrying four rows of fans
  add(-12.8, 12.6, 15, 10.6, 3.0, 0);
  for (const dz of [-3.5, -1.17, 1.17, 3.5]) for (let k = 0; k < 7; k++) {
    add(-18.8 + k * 2.0, 12.6 + dz, 1.5, 0.95, 0.5, 1, 3.0);
    if (Math.abs(dz) < 2 && k % 3 === 1) vents.push({ p: new THREE.Vector3(BX - 18.8 + k * 2.0, 4.1, BZ + 12.6 + dz), d: HUB, s: R() });
  }
  for (const x of [-6.6, -9.2, -11.8]) add(x, 19.7, 1.7, 1.2, 1.3, 3);
  // conduit runs on legs (kind 8): each block is tied to the forge, and the blocks to one another
  add(-4.9, -6.8, 0.55, 7.6, 1.15, 8);        // compute hall → forge
  add(7.5, -3.6, 6.2, 0.55, 1.15, 8);         // second hall → forge
  add(4.8, 5.4, 0.55, 4.4, 1.15, 8);          // power yard → forge
  add(-4.8, 5.3, 0.55, 4.2, 1.15, 8);         // cooling plant → forge
  add(-5.6, 5.8, 0.4, 3.2, 0.9, 8);
  add(-21.0, -1.7, 0.5, 18.0, 1.5, 8);        // chilled-water mains, cooling plant → compute hall (a bridge over the western stream)
  add(-21.8, -1.7, 0.4, 18.0, 1.25, 8);
  add(21.0, 0, 0.5, 10.4, 1.5, 8);            // power, yard → second hall (over the eastern stream)
  add(12.85, 9.55, 12.6, 0.4, 2.5, 8);        // the busbar gantry over the transformers
  for (const x of [5.9, 19.8]) for (const z of [6.2, 12.9]) add(x, z, 0.3, 0.3, 3.5, 7);
}
/** circuit-style route between two nodes: out of a side, a 45° run in the middle, into a side */
function route(a: Node, b: Node, R: () => number): P2[] {
  const dx = b.x - a.x, dz = b.z - a.z;
  const lane = (n: Node, h: number) => (n.kind === 'entry' ? 0 : (R() - 0.5) * h * 0.9);
  let pts: P2[];
  if (Math.abs(dx) >= Math.abs(dz)) {
    const s = Math.sign(dx) || 1;
    const A: P2 = [a.x + s * a.hx, a.z + lane(a, a.hz)], B: P2 = [b.x - s * b.hx, b.z + lane(b, b.hz)];
    const ix = B[0] - A[0], iz = B[1] - A[1], m = (A[0] + B[0]) / 2;
    if (Math.abs(ix) > Math.abs(iz) + 3) { const h = (Math.abs(iz) / 2) * Math.sign(ix); pts = [A, [m - h, A[1]], [m + h, B[1]], B]; }
    else pts = [A, [m, A[1]], [m, B[1]], B];
  } else {
    const s = Math.sign(dz) || 1;
    const A: P2 = [a.x + lane(a, a.hx), a.z + s * a.hz], B: P2 = [b.x + lane(b, b.hx), b.z - s * b.hz];
    const ix = B[0] - A[0], iz = B[1] - A[1], m = (A[1] + B[1]) / 2;
    if (Math.abs(iz) > Math.abs(ix) + 3) { const h = (Math.abs(ix) / 2) * Math.sign(iz); pts = [A, [A[0], m - h], [B[0], m + h], B]; }
    else pts = [A, [A[0], m], [B[0], m], B];
  }
  return roundCorners(pts, 2.6);
}
function roundCorners(pts: P2[], r: number, seg = 2.5): P2[] {
  const out: P2[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], a = pts[i - 1], b = pts[i + 1];
    const la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    if (la < 1e-3 || lb < 1e-3) continue;
    const rr = Math.min(r, la / 2, lb / 2);
    const s: P2 = [p[0] + ((a[0] - p[0]) / la) * rr, p[1] + ((a[1] - p[1]) / la) * rr];
    const e: P2 = [p[0] + ((b[0] - p[0]) / lb) * rr, p[1] + ((b[1] - p[1]) / lb) * rr];
    for (let k = 0; k <= 8; k++) { const t = k / 8, u = 1 - t; out.push([u * u * s[0] + 2 * u * t * p[0] + t * t * e[0], u * u * s[1] + 2 * u * t * p[1] + t * t * e[1]]); }
  }
  out.push(pts[pts.length - 1]);
  return resample(out, seg);
}
function resample(pts: P2[], maxSeg: number): P2[] {
  const out: P2[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 1e-4) continue;
    const n = Math.ceil(L / maxSeg);
    for (let k = 1; k <= n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return out;
}
function offsetLine(pts: P2[], o: number | ((i: number, n: number) => number)): P2[] {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1;
    const oo = typeof o === 'number' ? o : o(i, pts.length);
    return [p[0] - (tz / l) * oo, p[1] + (tx / l) * oo];
  });
}
const arcLen = (pts: P2[]) => { const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return s; };
function roundedRect(cx: number, cz: number, hx: number, hz: number, r: number): P2[] {
  const pts: P2[] = [];
  const corners: [number, number, number][] = [[hx - r, -hz + r, -Math.PI / 2], [hx - r, hz - r, 0], [-hx + r, hz - r, Math.PI / 2], [-hx + r, -hz + r, Math.PI]];
  for (const [x, z, a0] of corners) for (let k = 0; k <= 6; k++) { const a = a0 + (k / 6) * (Math.PI / 2); pts.push([cx + x + Math.cos(a) * r, cz + z + Math.sin(a) * r]); }
  pts.push(pts[0]);
  return resample(pts, 2.5);
}
/** Catmull-Rom through control points, resampled evenly */
function spline(ctrl: P2[], seg: number): P2[] {
  const out: P2[] = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
    for (let k = 0; k < 24; k++) {
      const t = k / 24, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(ctrl[ctrl.length - 1]);
  return resample(out, seg);
}

/* ---------------- road lines: screen-width-aware ribbons, never thinner than ~1.7 px ---------------- */
type Line = { pts: THREE.Vector3[]; w: number; d: number[]; kind: number; seed: number };
function buildLines(lines: Line[]) {
  let nv = 0, ni = 0;
  for (const l of lines) { nv += l.pts.length * 2; ni += (l.pts.length - 1) * 6; }
  const pos = new Float32Array(nv * 3), tan = new Float32Array(nv * 3), side = new Float32Array(nv), w = new Float32Array(nv), dd = new Float32Array(nv), tt = new Float32Array(nv), kk = new Float32Array(nv), sd = new Float32Array(nv);
  const idx = new Uint32Array(ni);
  let v = 0, k = 0; const t3 = new THREE.Vector3();
  for (const l of lines) {
    const n = l.pts.length, base = v;
    for (let i = 0; i < n; i++) {
      t3.subVectors(l.pts[Math.min(n - 1, i + 1)], l.pts[Math.max(0, i - 1)]);
      if (t3.lengthSq() < 1e-10) t3.set(1, 0, 0); else t3.normalize();
      for (const s of [-1, 1]) {
        pos[v * 3] = l.pts[i].x; pos[v * 3 + 1] = l.pts[i].y; pos[v * 3 + 2] = l.pts[i].z;
        tan[v * 3] = t3.x; tan[v * 3 + 1] = t3.y; tan[v * 3 + 2] = t3.z;
        side[v] = s; w[v] = l.w; dd[v] = l.d[i]; tt[v] = i / (n - 1); kk[v] = l.kind; sd[v] = l.seed; v++;
      }
      if (i < n - 1) { const q = base + i * 2; idx[k++] = q; idx[k++] = q + 1; idx[k++] = q + 2; idx[k++] = q + 1; idx[k++] = q + 3; idx[k++] = q + 2; }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aTan', new THREE.BufferAttribute(tan, 3));
  g.setAttribute('aSide', new THREE.BufferAttribute(side, 1));
  g.setAttribute('aW', new THREE.BufferAttribute(w, 1));
  g.setAttribute('aD', new THREE.BufferAttribute(dd, 1));
  g.setAttribute('aT', new THREE.BufferAttribute(tt, 1));
  g.setAttribute('aK', new THREE.BufferAttribute(kk, 1));
  g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), SIZE);
  return g;
}

const lineVertex = /* glsl */`
  attribute vec3 aTan; attribute float aSide; attribute float aW; attribute float aD; attribute float aT; attribute float aK; attribute float aSeed;
  uniform float uPx;
  varying float vSide; varying float vD; varying float vT; varying float vK; varying float vSeed; varying float vA; varying float vDist;
  void main(){
    vec4 wp = modelMatrix * vec4(position, 1.);
    vec3 toCam = cameraPosition - wp.xyz; float dist = length(toCam);
    vec3 sd = cross(normalize(aTan), toCam / dist); float sl = length(sd);
    sd = sl > 1e-4 ? sd / sl : vec3(1., 0., 0.);
    float px = dist * uPx;
    float hw = max(aW * .5, px * .85);
    vA = (aW * .5) / hw;              // sub-pixel lines stay 1.7 px wide and fade instead of shimmering
    wp.xyz += sd * aSide * hw;
    wp.y += hw * abs(sd.y);            // ground lines never dip into the ground when seen low
    vSide = aSide; vD = aD; vT = aT; vK = aK; vSeed = aSeed; vDist = dist;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;
const lineFragment = /* glsl */`
  uniform float uFront; uniform float uHead; uniform float uTime; uniform float uO; uniform float uDraw;
  uniform float uBase; uniform float uFogD;
  varying float vSide; varying float vD; varying float vT; varying float vK; varying float vSeed; varying float vA; varying float vDist;
  void main(){
    if (vT > uDraw) discard;
    float prof = 1. - abs(vSide); prof *= prof;
    float arc = step(1.5, vK);
    float ahead = vD - uFront;
    float lit = 1. - smoothstep(-12., 0., ahead);
    float head = (ahead < 0. ? exp(ahead * .14) : exp(-ahead * ahead * .4)) * uHead;
    // slow data pulses keep flowing outward once a line is live
    float ph = mix(fract(vD * .028 - uTime * .22 + vSeed), fract(vT * 2.4 - uTime * .35 + vSeed), arc);
    float comet = smoothstep(0., .015, ph) * pow(1. - ph, 9.);
    float I = uBase * .26 + lit * (.55 + comet * 1.6) + head * 1.9;
    float drawHead = arc * (1. - smoothstep(uDraw - .04, uDraw, vT)) * step(uDraw, .999);
    I += drawHead * 1.4;
    float a = I * prof * vA * uO;
    a *= exp(-(uFogD * vDist) * (uFogD * vDist)) * smoothstep(1., 6., vDist);
    vec3 col = mix(vec3(.05, .24, 1.), vec3(.55, .8, 1.5), clamp(head + comet * .8 + drawHead, 0., 1.));
    gl_FragColor = vec4(min(col * a, vec3(4.)), 1.);
  }`;
function lineMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, ...ADD, fog: false,
    uniforms: { uPx: { value: 0.001 }, uFront: { value: -1e4 }, uHead: { value: 0 }, uTime: { value: 0 }, uO: { value: 1 }, uDraw: { value: 1 }, uBase: { value: 0 }, uFogD: { value: 0.0042 } },
    vertexShader: lineVertex, fragmentShader: lineFragment,
  });
}

/* ---------------- fibre bundles: dozens of hair-thin strands each, drawn in, then fired ---------------- */
/** groups: 0–3 trunk bundles (N, S, E, W) · 4 the southern feeders · 5 the other feeders · 6–7 the wide sweeps of the last shot */
type Bundle = { c: P2[]; n: number; w: (t: number) => number; g: number; lift: number; seed: number; bright?: number; halo?: number };
type Strand = { pts: THREE.Vector3[]; g: number; seed: number; b: number; off: number };

/** heights along a path, lifted clear of the rock: a running maximum, then smoothed, so strands glide over the crests */
function drape(pts: P2[], lift: number) {
  const n = pts.length; const h = pts.map((p) => finalH(p[0], p[1]));
  const m = h.map((_, i) => { let v = -1e9; for (let k = -6; k <= 6; k++) v = Math.max(v, h[Math.min(n - 1, Math.max(0, i + k))]); return v; });
  for (let pass = 0; pass < 14; pass++) { const c = m.slice(); for (let i = 1; i < n - 1; i++) m[i] = Math.max(h[i] + 0.2, (c[i - 1] + 2 * c[i] + c[i + 1]) / 4); }
  return m.map((v) => v + lift);
}

function strandsOf(b: Bundle, R: () => number): Strand[] {
  const out: Strand[] = [];
  const s = arcLen(b.c), L = s[s.length - 1];
  for (let i = 0; i < b.n; i++) {
    // (FX: strands keep their order and run parallel: no weave, so no strand ever crosses its neighbour)
    const u0 = ((i + 0.5) / b.n) * 2 - 1 + (R() - 0.5) * (1.4 / b.n) * (FX ? 0.35 : 1);
    const ph = R() * Math.PI * 2, fr = 0.6 + R() * 1.4, amp = (0.05 + R() * 0.1) * (FX ? 0 : 1);
    const xz = offsetLine(b.c, (k) => {
      const t = s[k] / L;
      // strands drift across one another a little, and the bundle breathes in width along its length
      const breathe = 0.82 + 0.3 * noise2(t * 3.1 + b.seed * 7, b.seed * 3);
      return b.w(t) * breathe * (u0 + amp * Math.sin((s[k] / 22) * fr + ph));
    });
    // (FX: the ridden stream lies on the ground itself, every strand at its own spot, a hand's breadth above it)
    const lf = R() * 0.25, ys = FX && b.g === 0 ? xz.map((q) => finalH(q[0], q[1]) + 0.34 + lf * 0.5) : drape(xz, b.lift + lf);
    // bright core, quieter edges, the odd strand that runs hot
    const core = 1 - u0 * u0;
    const bb = Math.min(1.9, (0.25 + 0.6 * core + (R() < 0.08 ? 0.5 : 0)) * (b.bright ?? 1));
    out.push({ pts: xz.map((p, k) => new THREE.Vector3(p[0], ys[k], p[1])), g: b.g, seed: R(), b: bb, off: Math.abs(u0) });
  }
  // FX: one wide faint strand down the middle (brightness 6 marks it; `off` carries its half-width in metres)
  if (b.halo) { const ys = FX && b.g === 0 ? b.c.map((q) => finalH(q[0], q[1]) + 0.3) : drape(b.c, b.lift + 0.1); out.push({ pts: b.c.map((p, k) => new THREE.Vector3(p[0], ys[k], p[1])), g: b.g, seed: R(), b: 6, off: b.halo }); }
  return out;
}

function buildStrands(strands: Strand[]) {
  let nv = 0, ni = 0;
  for (const l of strands) { nv += l.pts.length * 2; ni += (l.pts.length - 1) * 6; }
  const pos = new Float32Array(nv * 3), tan = new Float32Array(nv * 3), side = new Float32Array(nv), tt = new Float32Array(nv), dd = new Float32Array(nv);
  const inf = new Float32Array(nv * 4); // group, seed, brightness, |offset|
  const idx = new Uint32Array(ni);
  let v = 0, k = 0; const t3 = new THREE.Vector3();
  for (const l of strands) {
    const n = l.pts.length, base = v; let acc = 0;
    for (let i = 0; i < n; i++) {
      if (i > 0) acc += l.pts[i].distanceTo(l.pts[i - 1]);
      t3.subVectors(l.pts[Math.min(n - 1, i + 1)], l.pts[Math.max(0, i - 1)]);
      if (t3.lengthSq() < 1e-10) t3.set(1, 0, 0); else t3.normalize();
      for (const s of [-1, 1]) {
        pos[v * 3] = l.pts[i].x; pos[v * 3 + 1] = l.pts[i].y; pos[v * 3 + 2] = l.pts[i].z;
        tan[v * 3] = t3.x; tan[v * 3 + 1] = t3.y; tan[v * 3 + 2] = t3.z;
        side[v] = s; tt[v] = i / (n - 1); dd[v] = acc;
        inf[v * 4] = l.g; inf[v * 4 + 1] = l.seed; inf[v * 4 + 2] = l.b; inf[v * 4 + 3] = l.off; v++;
      }
      if (i < n - 1) { const q = base + i * 2; idx[k++] = q; idx[k++] = q + 1; idx[k++] = q + 2; idx[k++] = q + 1; idx[k++] = q + 3; idx[k++] = q + 2; }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aTan', new THREE.BufferAttribute(tan, 3));
  g.setAttribute('aSide', new THREE.BufferAttribute(side, 1));
  g.setAttribute('aT', new THREE.BufferAttribute(tt, 1));
  g.setAttribute('aD', new THREE.BufferAttribute(dd, 1));
  g.setAttribute('aInf', new THREE.BufferAttribute(inf, 4));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), SIZE);
  return g;
}

const strandVertex = /* glsl */`
  attribute vec3 aTan; attribute float aSide; attribute float aT; attribute float aD; attribute vec4 aInf;
  uniform float uPx; uniform float uFat;
  varying float vSide; varying float vT; varying float vD; varying vec4 vInf; varying float vA; varying float vDist;
  void main(){
    vec4 wp = modelMatrix * vec4(position, 1.);
    vec3 toCam = cameraPosition - wp.xyz; float dist = length(toCam);
    vec3 sd = cross(normalize(aTan), toCam / dist); float sl = length(sd);
    sd = sl > 1e-4 ? sd / sl : vec3(1., 0., 0.);
    // a hair: a constant ~1.4 px on screen at any distance; far strands dim rather than thicken into a band
    float hw = dist * uPx * .7;
    vA = clamp(sqrt(.035 / hw), .32, 1.) * smoothstep(mix(3., 1.2, uFat), mix(18., 6., uFat), dist);
    // FX ribbons (the factory's streams, groups 0 and 6): near the camera every strand keeps a real thickness, the
    // heart strands more; one wide, faint strand per bundle (brightness 6) is the light the ribbon throws round itself
    float fx = uFat * (step(aInf.x, .5) + step(5.5, aInf.x) * step(aInf.x, 6.5));
    float heart = (1. - smoothstep(.05, .1, aInf.w)) * step(aInf.z, 5.) * step(aInf.x, .5);
    hw = mix(hw, max(hw * (1. + 1.2 * heart), .012 + .022 * heart), fx);
    float halo = step(5., aInf.z);
    hw = mix(hw, aInf.w, halo);
    vA = mix(vA, smoothstep(2., 12., dist), halo);
    // FX: the ridden stream lies on the ground, a hand above it; past the brow of a rise that hand's breadth would
    // show it sailing over the skyline. Where its ground faces away from the lens it is not drawn
    vec3 gn = cross(cross(aTan, vec3(0., 1., 0.)), aTan);
    vA *= mix(1., smoothstep(-.02, .06, dot(normalize(gn + vec3(0., 1e-5, 0.)), toCam / dist)), uFat * step(aInf.x, .5));
    wp.xyz += sd * aSide * hw;
    vSide = aSide; vT = aT; vD = aD; vInf = aInf; vDist = dist;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;
const strandFragment = /* glsl */`
  uniform float uDraw[8]; uniform float uFire[8]; uniform float uO[8]; uniform float uTime; uniform float uFogD; uniform float uFat;
  uniform vec3 uMask; // (screen width px, edge as a fraction of the width, strength): keeps the left rail and text column clear
  uniform vec3 uMaskB; // (screen height px, top of the band as a fraction of the height, strength): quiet under centred copy
  varying float vSide; varying float vT; varying float vD; varying vec4 vInf; varying float vA; varying float vDist;
  void main(){
    int g = int(vInf.x + .5);
    float draw = uDraw[g], fire = uFire[g];
    // outer strands trail the core a little as the bundle is laid down
    float t = vT + vInf.w * .035 * (1. - step(.999, draw));
    float ahead = t - draw;
    if (ahead > 0.) discard;
    float b = vInf.z;
    float prof = 1. - abs(vSide); prof = sqrt(max(prof, 0.));
    float drawing = step(draw, .999);
    float head = exp(ahead * 70.) * drawing;
    float lit = 1. - smoothstep(fire - .015, fire + .015, vT);
    float pd = (vT - fire) * 22.;
    float pulse = exp(-pd * pd) * step(-.02, fire) * step(fire, 1.1);
    // light keeps running along the fibres: one fast bead per strand, and a slow swell through the bundle
    float fx = uFat * (g == 0 || g == 6 ? 1. : 0.);
    if (vInf.z > 5.) {
      // FX: the soft blue light a ribbon throws round itself (kept faint: a glow, never a band of fog)
      float gp = 1. - abs(vSide); gp *= gp * gp;
      float gl = gp * (.45 + .55 * lit) * uO[g] * (g < 6 ? .028 : .012) * vA * smoothstep(0., .1, vT) * (g < 6 ? 1. - smoothstep(.55, .75, vT) : 1. - smoothstep(.8, 1., vT));
      gl *= exp(-(uFogD * vDist) * (uFogD * vDist)) * (1. - .6 * smoothstep(50., 170., vDist)) * (1. - .9 * uFat * (1. - smoothstep(4., 14., vDist)));
      gl *= mix(1., .02 + .98 * smoothstep(uMask.y * .4, uMask.y, gl_FragCoord.x / uMask.x), uMask.z) * mix(1., .25 + .75 * smoothstep(uMaskB.y * .45, uMaskB.y, gl_FragCoord.y / uMaskB.x), uMaskB.z);
      gl_FragColor = vec4(vec3(.05, .26, 1.) * gl, 1.);
      return;
    }
    float ph = fract(vD * .011 - uTime * (.16 + vInf.y * .1) + vInf.y);
    float bead = smoothstep(0., .01, ph) * pow(1. - ph, 14.);
    float swell = .75 + .25 * sin(vD * .05 - uTime * 1.3 + vInf.y * 6.);
    // FX: only the two or three innermost strands of the ridden stream run near white; the rest stay cyan-blue
    float hot = fx * (g == 0 ? 1. : 0.) * (1. - smoothstep(.05, .1, vInf.w));
    float I = (.16 + .3 * b) * swell * (1. + lit * 1.25) * (1. + fx * (.8 * hot + .12)) + bead * (.35 + 1.1 * lit) * b * (1. + .35 * fx) + head * 2.4 + pulse * 3.2;
    // FX: where forty strands gather at the forge, and close to the lens, each gives way so they stay separate lines
    I *= 1. - fx * .12 * (1. - smoothstep(0., .08, vT));
    I *= 1. - .3 * fx * (1. - smoothstep(5., 38., vDist));
    I *= 1. - .9 * fx * (1. - smoothstep(4., 14., vDist));
    // FX: the two ridge lines join the stream like rails at a junction: they run in alongside it and give way
    if (uFat > .5 && g == 7) I *= 1. - smoothstep(.6, .98, vT);
    // ends fade in; where a trunk gathers into its road the strands overlap, so each one gives way
    I *= smoothstep(0., .025, vT) * (1. - smoothstep(.985, 1., vT) * (1. - drawing));
    I *= g < 6 ? 1. - .9 * smoothstep(.78, .99, vT) : 1.;
    float a = I * prof * vA * uO[g];
    a *= exp(-(uFogD * vDist) * (uFogD * vDist));
    a *= 1. - .55 * fx * smoothstep(45., 170., vDist);   // FX: far off, forty strands share a few pixels: keep them blue, not white
    float xf = gl_FragCoord.x / uMask.x;
    a *= mix(1., .02 + .98 * smoothstep(uMask.y * .4, uMask.y, xf), uMask.z);
    float yf = gl_FragCoord.y / uMaskB.x;
    a *= mix(1., .25 + .75 * smoothstep(uMaskB.y * .45, uMaskB.y, yf), uMaskB.z);
    vec3 deep = vec3(.03, .2, 1.), cyan = vec3(.22, .62, 1.25), ice = vec3(.7, .9, 1.5);
    vec3 col = mix(deep, cyan, clamp(b * .5 + lit * .3, 0., 1.));
    col = mix(col, vec3(.05, .42, 1.3), fx * (1. - hot) * .8);
    col = mix(col, ice, clamp(head + pulse + bead * mix(.7, .3, fx) + hot * .5, 0., 1.));
    gl_FragColor = vec4(clamp(col * a, 0., 2.), 1.);
  }`;

/** sparkles: a few specks of light riding just above the fibres (never a starfield) */
const sparkVertex = /* glsl */`
  attribute vec4 aInf; // group, t along its bundle, seed, size
  uniform float uDraw[8]; uniform float uFire[8]; uniform float uO[8]; uniform float uTime; uniform float uDpr; uniform float uFogD;
  uniform vec3 uMask; uniform vec3 uMaskB;
  varying float vA;
  void main(){
    int g = int(aInf.x + .5);
    vec4 wp = modelMatrix * vec4(position, 1.);
    wp.y += sin(uTime * (.4 + aInf.z) + aInf.z * 40.) * .25;
    float dist = length(cameraPosition - wp.xyz);
    float on = step(aInf.y, uDraw[g] - .02);
    float lit = step(aInf.y, uFire[g]);
    float tw = pow(.5 + .5 * sin(uTime * (1.2 + aInf.z * 2.5) + aInf.z * 91.), 5.);
    vA = on * (.12 + .88 * tw) * (.35 + .65 * lit) * uO[g] * exp(-(uFogD * dist) * (uFogD * dist));
    gl_PointSize = aInf.w * uDpr * clamp(70. / dist, .55, 1.5);
    gl_Position = projectionMatrix * viewMatrix * wp;
    float xf = (gl_Position.x / gl_Position.w) * .5 + .5, yf = (gl_Position.y / gl_Position.w) * .5 + .5;
    vA *= mix(1., .02 + .98 * smoothstep(uMask.y * .4, uMask.y, xf), uMask.z) * smoothstep(4., 16., dist);
    vA *= mix(1., .25 + .75 * smoothstep(uMaskB.y * .45, uMaskB.y, yf), uMaskB.z);
  }`;
const sparkFragment = /* glsl */`
  varying float vA;
  void main(){
    vec2 q = gl_PointCoord - .5; float d = dot(q, q) * 4.;
    float a = exp(-d * 3.) * vA;
    if (a < .004) discard;
    gl_FragColor = vec4(vec3(.55, .82, 1.4) * a, 1.);
  }`;

/* ---------------- facility campuses: solid buildings, one instanced draw ----------------
   Opaque and depth-tested, lit like the rock (moon from behind the far ridge, a weak fill), so
   they read as real buildings at night: dark cladding, a band of clerestory windows, loading doors
   with a lamp over each, louvred end walls, membrane roofs with cooling plant whose fans turn once
   the campus is powered. Windows light cell by cell as the department's light arrives. */
const facVertex = /* glsl */`
  attribute vec4 aInfo; attribute vec4 aMeta; // (sx, h, sz, campus) · (seed, sink start, base, kind)
  uniform float uLv[8]; uniform float uSink;
  varying vec3 vLoc; varying vec3 vNo; varying vec4 vInfo; varying vec4 vMeta; varying float vLit; varying float vDist; varying vec3 vWp;
  void main(){
    float grow = aMeta.y < 0. ? 1. : smoothstep(aMeta.y + .06, aMeta.y + .2, uSink);
    vLoc = position; vNo = normal; vInfo = aInfo; vMeta = aMeta;
    vLit = smoothstep(0., .75, uLv[int(aInfo.w + .5)]);
    vec4 w = vec4(position, 1.);
    #ifdef USE_INSTANCING
      w = instanceMatrix * w;
    #endif
    w = modelMatrix * w;
    // the whole campus rises together out of the sinking rock (roof plant rides on its roof)
    w.y += aMeta.z - (1. - grow) * 4.4;
    vDist = length(cameraPosition - w.xyz);
    vWp = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const facFragment = /* glsl */`
  uniform float uTime; uniform float uFan; uniform vec3 uFog; uniform float uFogD;
  varying vec3 vLoc; varying vec3 vNo; varying vec4 vInfo; varying vec4 vMeta; varying float vLit; varying float vDist; varying vec3 vWp;
  float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  /* 1 inside a band of half-width w around 0, anti-aliased */
  float line(float d, float w){ float f = fwidth(d) + 1e-4; return 1. - smoothstep(w, w + f * 1.2, abs(d)); }
  void main(){
    float kind = vMeta.w, seed = vMeta.x, lit = vLit;
    vec3 S = vInfo.xyz;
    vec3 q = vLoc * S;                       // metres: x in ±sx/2, y in 0..h, z in ±sz/2
    vec3 n = vNo;
    float top = step(.5, n.y), bot = step(.5, -n.y), side = 1. - top - bot;
    float u = abs(n.x) > .5 ? q.z : q.x;     // across the face
    float fw = abs(n.x) > .5 ? S.z : S.x;    // face width
    float y = q.y, H = S.y;
    float longSide = side * step(max(S.x, S.z) - .01, fw);
    float diff = max(dot(n, normalize(vec3(.3, .55, -1.))), 0.);
    float fill = max(dot(n, normalize(vec3(-.4, .8, .5))), 0.);
    vec3 moon = vec3(.42, .58, 1.) * diff * 1.1 + vec3(.16, .2, .3) * fill * .35 + .05;
    vec3 cool = vec3(.62, .8, 1.) * 1.85, warm = vec3(1., .94, .86) * 1.35;
    vec3 col;
    // distance from the nearest edge of a roof or yard (metres)
    vec2 ed = S.xz * .5 - abs(q.xz); float edge = min(ed.x, ed.y);
    if (kind < .5) {
      // ---- hall ----
      vec3 alb = top > .5 ? vec3(.085, .09, .102) : vec3(.05, .056, .068);
      col = alb * moon;
      if (side > .5) {
        // cladding seams, a darker plinth, the campus's own light washing up the wall once it's powered
        col *= 1. - line(fract(u / .9 + .5) - .5, .02) * .3;
        col *= mix(.7, 1., step(.35, y));
        col += vec3(.008, .025, .075) * lit * (1. - smoothstep(0., H, y));
        // clerestory: a band of windows under the parapet on the long sides
        float wb = step(H - .98, y) * step(y, H - .56) * longSide * step(abs(u), fw * .5 - .45);
        float cu = u / 1.15, cid = floor(cu), cf = fract(cu);
        float glass = wb * step(.09, cf) * step(cf, .93);
        float on = step(.22, hsh(vec2(cid, seed * 91.))) * smoothstep(hsh(vec2(cid * 1.7, seed * 13.)) * .6, hsh(vec2(cid * 1.7, seed * 13.)) * .6 + .3, lit);
        float var = .55 + .45 * hsh(vec2(cid * 3.1, seed * 5.));
        col = mix(col, vec3(.014, .02, .034) + cool * on * var, glass);
        col += vec3(.03, .06, .13) * exp(-abs(y - (H - .77)) * 5.) * longSide * lit * .5 * (1. - glass);
        // loading doors with a lamp over each, on the service side
        vec3 lN = S.x >= S.z ? vec3(0., 0., 1.) : vec3(1., 0., 0.);
        float svc = step(.5, dot(n, lN * (hsh(vec2(seed, 2.)) > .5 ? 1. : -1.))) * longSide;
        float du = u / 1.7, dcf = (fract(du + .5) - .5) * 1.7, did = floor(du + .5);
        float door = svc * step(abs(dcf), .36) * step(y, .82) * step(abs(u), fw * .5 - 1.);
        float open = step(.58, hsh(vec2(did, seed * 7.))) * lit;
        vec3 shut = vec3(.07, .075, .085) * moon * (.8 + .2 * step(.5, fract(y * 9.)));
        col = mix(col, mix(shut, warm * .85, open), door);
        float lamp = exp(-(dcf * dcf + (y - 1.02) * (y - 1.02)) * 90.) * svc * step(abs(u), fw * .5 - 1.) * lit;
        col += warm * lamp * 1.6;
        // wall packs along both long sides
        float wu = (fract(u / 3.2 + .5) - .5) * 3.2;
        col += warm * exp(-(wu * wu + (y - 1.15) * (y - 1.15)) * 140.) * longSide * (1. - svc) * step(abs(u), fw * .5 - .8) * lit * 1.2;
        // end walls: a louvred vent and a lit personnel door
        float endw = side * (1. - longSide);
        float louv = endw * step(.55, y) * step(y, H - .45) * step(abs(u), fw * .3);
        col *= 1. - louv * .35 * step(.5, fract(y * 8.));
        float pdoor = endw * step(abs(u - fw * .3), .17) * step(y, .5);
        col = mix(col, warm * .55 * lit + vec3(.02), pdoor);
      } else if (top > .5) {
        // membrane roof: faint strips along the long axis, a parapet that catches the moon
        float along = S.x >= S.z ? q.z : q.x;
        col *= 1. - line(fract(along / 1.4 + .5) - .5, .015) * .25;
        col += vec3(.035, .04, .05) * (1. - smoothstep(0., .16, edge)) * (.5 + diff);
      }
    } else if (kind < 1.5) {
      // ---- roof plant: a cooling unit, louvred sides, two fans on top that turn when powered ----
      col = vec3(.08, .085, .095) * moon;
      if (side > .5) col *= .72 + .28 * step(.5, fract(y * 14.));
      if (top > .5) {
        vec2 p = q.xz;
        vec2 ax = S.x >= S.z ? vec2(1., 0.) : vec2(0., 1.);
        float Lm = max(S.x, S.z), rr = min(S.x, S.z) * .36;
        vec2 c = ax * Lm * (dot(p, ax) < 0. ? -.25 : .25);
        vec2 d = p - c; float dl = length(d);
        float inside = 1. - smoothstep(rr - .02, rr, dl);
        float ang = atan(d.y, d.x) + uTime * uFan * 7. * lit + seed * 6.;
        float blade = smoothstep(.2, .7, .5 + .5 * cos(ang * 5.)) * step(rr * .22, dl);
        col = mix(col * 1.15, vec3(.012, .015, .02) + vec3(.06, .065, .075) * blade * (.4 + .6 * diff), inside);
        col += vec3(.05, .055, .06) * line(dl - rr, .015) * (.5 + diff);
      }
    } else if (kind < 2.5) {
      // ---- office block: a curtain wall, floors lit room by room ----
      col = vec3(.04, .046, .058) * moon;
      if (side > .5) {
        float fl = y / .55, fid = floor(fl), ff = fract(fl);
        float cu = u / .52, cid = floor(cu), cf = fract(cu);
        float glass = step(.16, ff) * step(ff, .86) * step(.1, cf) * step(cf, .92) * step(.3, y) * step(y, H - .25);
        float on = step(.42, hsh(vec2(cid + fid * 17., seed * 31.))) * smoothstep(.1, .6, lit);
        float var = .5 + .5 * hsh(vec2(cid * 2.3 + fid, seed));
        col = mix(col, vec3(.016, .024, .04) + mix(warm, cool, step(.7, hsh(vec2(fid, seed)))) * on * var * .8, glass);
        // a lit lobby at the foot
        col = mix(col, warm * .7 * lit + vec3(.02), step(y, .28) * step(abs(u), fw * .32));
      } else if (top > .5) col += vec3(.03, .035, .045) * (1. - smoothstep(0., .12, edge));
    } else if (kind < 3.5) {
      // ---- plant box: transformer or generator, vertical fins, a small status light ----
      col = vec3(.07, .074, .082) * moon;
      if (side > .5) {
        col *= .7 + .3 * step(.5, fract(u * 7.));
        col += vec3(.5, .85, 1.2) * exp(-((u - fw * .32) * (u - fw * .32) + (y - H * .78) * (y - H * .78)) * 900.) * lit;
      }
    } else if (kind < 5.5) {
      // ---- apron (4) and gravel yard (5): concrete tiles, kerb, a fence line round the yard ----
      float yard = step(4.5, kind);
      vec2 tile = floor(q.xz / (yard > .5 ? .6 : 1.6));
      vec3 alb = mix(vec3(.034, .037, .043), vec3(.045, .046, .05), yard) * (.88 + .12 * hsh(tile + seed));
      col = alb * moon + vec3(.012, .022, .045) * lit * (1. - yard * .5);
      col += vec3(.03, .034, .04) * line(edge - .1, .03) * (.6 + diff);
      col += vec3(.05, .056, .066) * line(edge - .35, .018) * yard * (.5 + diff + lit);
      col *= 1. - side * .4;
      if (S.x > 40. && top > .5) {
        // FX · the factory's apron: a marked road round the edge with pools of lamp light, the forge's light at the centre
        float alp = ed.x < ed.y ? q.z : q.x;
        float road = step(edge, 5.);
        col *= 1. - .18 * road;
        col += vec3(.1, .115, .14) * (line(edge - 1.1, .045) + line(edge - 4.9, .045)) * (.45 + diff + lit * .4);
        col += vec3(.1, .115, .14) * line(edge - 3., .04) * step(.5, fract(alp / 2.8)) * (.45 + diff + lit * .4);
        vec2 lp = (fract(q.xz / 8.6 + .5) - .5) * 8.6;
        col += warm * .05 * exp(-dot(lp, lp) * .3) * road * lit;
        float rc = length(q.xz);
        col += vec3(.02, .1, .34) * (exp(-rc * rc / 80.) * .9 + exp(-min(abs(q.x), abs(q.z)) * min(abs(q.x), abs(q.z)) / 5.) * .16 * (1. - smoothstep(14., 22., rc))) * lit;
      }
    } else if (kind < 6.5) {
      // ---- FX · compute hall: glass down both long sides, the machines standing in rows behind it ----
      vec3 alb = top > .5 ? vec3(.085, .09, .102) : vec3(.05, .056, .068);
      col = alb * moon;
      if (side > .5) {
        col *= 1. - line(fract(u / .9 + .5) - .5, .02) * .3 * (1. - longSide);
        col *= mix(.7, 1., step(.4, y));
        // (the end walls carry a tall window of the same glass, so no face of the hall is blind)
        float gl = step(.5, y) * step(y, H - .46) * mix(step(abs(u), fw * .5 - .6), step(abs(u), fw * .3) * step(.5, side), 1. - longSide) * side;
        float mf = abs(fract(u / 2.32 + .5) - .5) * 2.32;               // a mullion every 2.3 m
        float pane = gl * smoothstep(.045, .045 + fwidth(u) * 1.5, mf);
        // behind the glass: three rows of machines standing one behind another, a lit floor and ceiling. Each row is
        // placed where the eye's ray meets it, so the rows slide past one another as the camera moves
        vec3 rd = normalize(vWp - cameraPosition);
        float vn = min(abs(n.x) > .5 ? rd.x * n.x : rd.z * n.z, -.1);
        float rt = abs(n.x) > .5 ? rd.z : rd.x;
        float h0 = hsh(vec2(floor(u / 2.32 + .5), seed * 5.));
        float wake = smoothstep(h0 * .6, h0 * .6 + .3, lit);
        vec3 room = vec3(.012, .022, .044) + vec3(.03, .075, .17) * wake;
        vec3 inner = room * .8; float seen = 0.;
        for (int k = 0; k < 3; k++) {
          float st = (.75 + float(k) * 1.3) / -vn;
          float uu = u + rt * st, yy = y + rd.y * st;
          if (seen < .5 && yy < .12) { float fs = (.12 - y) / min(rd.y, -.02); float fu = u + rt * fs; inner = vec3(.014, .03, .07) + vec3(.03, .12, .34) * wake * (.35 + .65 * step(.5, fract(fu / 1.45))); seen = 1.; }
          if (seen < .5 && yy > H - .34) { inner = vec3(.02, .03, .05) + vec3(.5, .78, 1.25) * wake * step(abs(fract(uu / 2.9) - .5), .16) * .9; seen = 1.; }
          float cu = uu / 1.45 + float(k) * .5, cid = floor(cu), cf = fract(cu);
          float cab = step(.13, cf) * step(cf, .87) * step(yy, H - 1.05) * (1. - seen);
          float rw = floor(yy / .19), rr = fract(yy / .19), cx = fract(cf * 3.);
          float h1 = hsh(vec2(cid * 1.3 + seed * 37. + float(k) * 11., rw + floor(cf * 3.) * 7.));
          float led = step(.25, rr) * step(rr, .7) * step(.18, cx) * step(cx, .82) * step(.34, h1);
          float blink = .6 + .4 * sin(uTime * (1. + h1 * 3.) + h1 * 40.);
          vec3 ledc = mix(vec3(.14, .5, 1.3), vec3(.62, .9, 1.45), step(.84, h1));
          vec3 cabc = (vec3(.012, .018, .032) + vec3(.02, .05, .12) * wake * (1. - .5 * abs(cf - .5))) * (1. - float(k) * .22) + ledc * led * blink * wake * (1.5 - .4 * float(k));
          inner = mix(inner, cabc, cab); seen = max(seen, cab);
        }
        // far away the rows are finer than a pixel: show their light averaged, so nothing shimmers
        float near = 1. - smoothstep(.1, .3, fwidth(u));
        vec3 farc = room + vec3(.05, .19, .5) * wake * (.8 + .2 * h0);
        col = mix(col, mix(farc, inner, near), pane);
        // the hall's light on its own plinth and frame
        col += vec3(.02, .065, .18) * lit * gl * (1. - pane) * .7;
        col += vec3(.014, .045, .13) * lit * longSide * (1. - smoothstep(0., .5, y));
        float endw = side * (1. - longSide);
        float pdoor = endw * step(abs(u - fw * .4), .17) * step(y, .5);
        col = mix(col, warm * .55 * lit + vec3(.02), pdoor);
      } else if (top > .5) {
        float along = S.x >= S.z ? q.z : q.x;
        col *= 1. - line(fract(along / 1.4 + .5) - .5, .015) * .25;
        col += vec3(.035, .04, .05) * (1. - smoothstep(0., .16, edge)) * (.5 + diff);
        // a thin line of light round the roof edge
        col += vec3(.1, .38, 1.05) * line(edge - .34, .04) * lit * .5;
      }
    } else if (kind < 7.5) {
      // ---- FX · mast: a slender dark tower with a seam of light up every face ----
      col = vec3(.05, .056, .068) * moon;
      if (side > .5) {
        col *= 1. - line(fract(y / 1.1 + .5) - .5, .03) * .3;
        col += vec3(.16, .58, 1.35) * line(u, fw * .09) * lit * 1.2 * step(.3, y);
      } else if (top > .5) col += vec3(.3, .72, 1.45) * lit;
    } else {
      // ---- FX · conduit run: cable and pipe carried on legs above the apron, light moving along it ----
      float al = S.x >= S.z ? q.x : q.z, ac = S.x >= S.z ? q.z : q.x, wd = min(S.x, S.z);
      if (side > .5 && y < H - .3 && abs(fract(al / 2.6 + .5) - .5) * 2.6 > .09) discard;   // open between the legs
      col = vec3(.062, .068, .08) * moon;
      if (top > .5) {
        float pipe = 1. - smoothstep(.0, .12, abs(abs(ac) - wd * .24));
        col = mix(col * .7, vec3(.085, .092, .105) * moon * 1.3, pipe);
        float ph = fract(al * .09 - uTime * .22 + seed * 7.);
        float run = smoothstep(0., .05, ph) * pow(1. - ph, 7.);
        col += vec3(.1, .44, 1.2) * line(ac, wd * .07) * lit * (.3 + run * 1.7);
      } else if (side > .5 && y >= H - .3) col *= .8 + .2 * step(.5, fract(al * 2.));
    }
    float ff = 1. - exp(-(uFogD * vDist) * (uFogD * vDist));
    col = mix(col, uFog, clamp(ff, 0., 1.));
    gl_FragColor = vec4(max(col, vec3(0.)), 1.);
  }`;
function facilityMaterial(lv: { value: number[] }, sink: { value: number }, time: { value: number }, fan: { value: number }) {
  return new THREE.ShaderMaterial({
    fog: false,
    uniforms: { uLv: lv, uSink: sink, uTime: time, uFan: fan, uFog: { value: new THREE.Color('#13213d') }, uFogD: { value: RIG.network.fog[1] } },
    vertexShader: facVertex, fragmentShader: facFragment,
  });
}
function Facility({ parts, mat }: { parts: Part[]; mat: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => {
    const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
    const info = new Float32Array(parts.length * 4), meta = new Float32Array(parts.length * 4);
    parts.forEach((b, i) => { info.set([b.sx, b.h, b.sz, b.dist], i * 4); meta.set([b.seed, b.s0, b.base, b.kind], i * 4); });
    box.setAttribute('aInfo', new THREE.InstancedBufferAttribute(info, 4));
    box.setAttribute('aMeta', new THREE.InstancedBufferAttribute(meta, 4));
    return box;
  }, [parts]);
  useLayoutEffect(() => {
    const im = ref.current; if (!im) return;
    const o = new THREE.Object3D();
    parts.forEach((b, i) => { o.position.set(b.x, 0, b.z); o.scale.set(b.sx, b.h, b.sz); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
  }, [parts]);
  return <instancedMesh ref={ref} args={[geo, mat, parts.length]} frustumCulled={false} renderOrder={1} />;
}

/* ---------------- lamps along the perimeter roads, and slow vapour off the cooling plant ---------------- */
const lampVertex = /* glsl */`
  attribute vec2 aInf; // campus, seed
  uniform float uLv[8]; uniform float uSink; uniform float uDpr; uniform float uFogD;
  varying float vA;
  void main(){
    vec4 wp = modelMatrix * vec4(position, 1.);
    float dist = length(cameraPosition - wp.xyz);
    float l = uLv[int(aInf.x + .5)];
    vA = smoothstep(aInf.y * .5, aInf.y * .5 + .3, l) * smoothstep(.55, .75, uSink) * exp(-(uFogD * dist) * (uFogD * dist));
    gl_PointSize = 2.6 * uDpr * clamp(90. / dist, .5, 1.5);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;
const lampFragment = /* glsl */`
  varying float vA;
  void main(){ vec2 q = gl_PointCoord - .5; float a = exp(-dot(q, q) * 14.) * vA; if (a < .004) discard; gl_FragColor = vec4(vec3(1., .94, .86) * a * .75, 1.); }`;
const vapourVertex = /* glsl */`
  attribute vec3 aInf; // campus, seed, phase slot
  uniform float uLv[8]; uniform float uClock; uniform float uDpr; uniform float uFogD;
  varying float vA;
  void main(){
    float t = fract(uClock * .055 + aInf.y + aInf.z);
    vec3 p = position + vec3(sin(aInf.y * 40. + t * 2.) * .5 + t * 1.6, t * 3.6, cos(aInf.y * 23. + t * 1.7) * .4 + t * .5);
    vec4 wp = modelMatrix * vec4(p, 1.);
    float dist = length(cameraPosition - wp.xyz);
    float l = uLv[int(aInf.x + .5)];
    vA = pow(sin(3.14159 * t), 1.4) * (1. - t * .6) * smoothstep(.3, 1., l) * exp(-(uFogD * dist) * (uFogD * dist));
    gl_PointSize = (14. + t * 30.) * uDpr * clamp(80. / dist, .35, 1.5);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;
const vapourFragment = /* glsl */`
  varying float vA;
  void main(){ vec2 q = gl_PointCoord - .5; float a = exp(-dot(q, q) * 9.) * vA * .055; if (a < .002) discard; gl_FragColor = vec4(vec3(.62, .72, .9) * a, 1.); }`;

/* ---------------- district names, written into the scene as the light reaches them ---------------- */
const LABEL_W = 1024, LABEL_RH = 128; // atlas pixels; shown at half size in CSS pixels
function labelAtlas(names: string[], numbered = true) {
  const c = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  if (c) { c.width = LABEL_W; c.height = LABEL_RH * 8; }
  const tex = c ? new THREE.CanvasTexture(c) : new THREE.Texture();
  tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
  const draw = () => {
    const g = c?.getContext('2d'); if (!c || !g) return;
    g.clearRect(0, 0, c.width, c.height);
    const fam = getComputedStyle(document.documentElement).getPropertyValue('--font-geist-sans').trim() || 'system-ui, sans-serif';
    names.forEach((nm, i) => {
      const y0 = i * LABEL_RH;
      // a hairline rising from the hall, a soft dot, then the department's name in plain type
      const lg = g.createLinearGradient(0, y0 + 52, 0, y0 + LABEL_RH);
      lg.addColorStop(0, 'rgba(169,214,255,0.55)'); lg.addColorStop(1, 'rgba(169,214,255,0)');
      g.fillStyle = lg;
      g.fillRect(10, y0 + 50, 1.5, LABEL_RH - 50);
      g.beginPath(); g.arc(10.75, y0 + 40, 5, 0, Math.PI * 2); g.fillStyle = 'rgba(225,240,255,1)'; g.fill();
      (g as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = '0.5px';
      g.textBaseline = 'middle';
      g.font = `500 21px ${fam}`;
      g.fillStyle = 'rgba(169,214,255,0.8)';
      const idx = numbered ? String(DOMAINS.indexOf(nm) + 1).padStart(2, '0') : '';
      if (numbered) g.fillText(idx, 28, y0 + 41);
      const w = numbered ? g.measureText(idx).width : -12;
      g.font = `500 27px ${fam}`;
      g.fillStyle = '#ffffff';
      g.fillText(nm, 28 + w + 12, y0 + 40);
    });
    tex.needsUpdate = true;
  };
  return { tex, draw };
}
const labelVertex = /* glsl */`
  attribute vec3 aAnchor; attribute vec2 aCorner; attribute float aRow;
  uniform vec2 uRes; uniform float uLab[8]; uniform float uDpr;
  varying vec2 vUv; varying float vA;
  void main(){
    vec4 c = projectionMatrix * viewMatrix * vec4(aAnchor, 1.);
    // constant size on screen: half the atlas resolution in CSS pixels, anchored at the leader's foot
    vec2 px = aCorner * vec2(${LABEL_W / 2}., ${LABEL_RH / 2}.) - vec2(5.5, 0.);
    c.xy += px / uRes * 2. * c.w;
    gl_Position = c.w > 0. ? c : vec4(2., 2., 2., 1.);
    vUv = vec2(aCorner.x, 1. - (aRow + 1. - aCorner.y) / 8.);
    vA = uLab[int(aRow + .5)];
  }`;
const labelFragment = /* glsl */`
  uniform sampler2D uTex; uniform float uGain;
  varying vec2 vUv; varying float vA;
  void main(){
    vec4 t = texture2D(uTex, vUv);
    float a = t.a * vA;
    if (a < .004) discard;
    gl_FragColor = vec4(t.rgb * uGain * a, 1.);
  }`;
function Labels({ anchors, tex, lab, gain = 0.62 }: { anchors: THREE.Vector3[]; tex: THREE.Texture; lab: { value: number[] }; gain?: number }) {
  const geo = useMemo(() => {
    const n = anchors.length;
    const an = new Float32Array(n * 4 * 3), co = new Float32Array(n * 4 * 2), row = new Float32Array(n * 4), idx: number[] = [];
    anchors.forEach((a, i) => {
      [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([x, y], k) => {
        an.set([a.x, a.y, a.z], (i * 4 + k) * 3); co.set([x, y], (i * 4 + k) * 2); row[i * 4 + k] = i;
      });
      idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(an.slice(), 3));
    g.setAttribute('aAnchor', new THREE.BufferAttribute(an, 3));
    g.setAttribute('aCorner', new THREE.BufferAttribute(co, 2));
    g.setAttribute('aRow', new THREE.BufferAttribute(row, 1));
    g.setIndex(idx);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), SIZE);
    return g;
  }, [anchors]);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, ...ADD, fog: false,
    uniforms: { uTex: { value: tex }, uRes: { value: new THREE.Vector2(1, 1) }, uLab: lab, uDpr: { value: 1 }, uGain: { value: gain } },
    vertexShader: labelVertex, fragmentShader: labelFragment,
  }), [tex, lab, gain]);
  useFrame((st) => { (mat.uniforms.uRes.value as THREE.Vector2).set(st.size.width, st.size.height); });
  return <mesh geometry={geo} material={mat} frustumCulled={false} renderOrder={9} />;
}

/* ---------------- the State Intelligence Brain: a stone podium, a glass drum lit floor by floor,
   a crown of light at the roof and a soft column above it ---------------- */
const solidVertex = `varying vec3 vN; varying vec3 vW; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const solidFragment = /* glsl */`
  uniform vec3 uAlb; uniform float uL; uniform float uGlass; uniform vec3 uFog; uniform float uFogD;
  varying vec3 vN; varying vec3 vW; varying vec2 vUv;
  float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main(){
    vec3 n = normalize(vN), V = normalize(cameraPosition - vW);
    float diff = max(dot(n, normalize(vec3(.3, .55, -1.))), 0.);
    float fill = max(dot(n, normalize(vec3(-.4, .8, .5))), 0.);
    vec3 col = uAlb * (vec3(.42, .58, 1.) * diff * 1.1 + vec3(.16, .2, .3) * fill * .35 + .05);
    if (uGlass > .5) {
      // the drum: six floors behind glass, lit room by room; mullions; the sky in the glass at grazing angles
      float fl = vUv.y * 6., fid = floor(fl), ff = fract(fl);
      float cu = vUv.x * 64., cid = floor(cu), cf = fract(cu);
      float pane = step(.14, ff) * step(ff, .88) * step(.1, cf) * step(cf, .9);
      float on = step(.3, hsh(vec2(cid, fid * 7.))) * smoothstep(hsh(vec2(cid, fid)) * .5, hsh(vec2(cid, fid)) * .5 + .4, uL);
      vec3 lightc = mix(vec3(.62, .8, 1.) * 1.5, vec3(1., .94, .86) * 1.25, step(.75, hsh(vec2(fid, 3.))));
      col = mix(col, vec3(.014, .02, .034) + lightc * on * (.5 + .5 * hsh(vec2(cid * 1.3, fid))), pane);
      float fr = pow(1. - max(dot(n, V), 0.), 4.);
      col += vec3(.04, .07, .16) * fr;
    } else {
      col += vec3(.006, .018, .05) * uL * step(.5, n.y);
    }
    float ff2 = 1. - exp(-(uFogD * length(cameraPosition - vW)) * (uFogD * length(cameraPosition - vW)));
    gl_FragColor = vec4(mix(max(col, vec3(0.)), uFog, ff2), 1.);
  }`;
function Hub({ level, sink }: { level: { value: number }; sink: { value: number } }) {
  const grp = useRef<THREE.Group>(null);
  const mk = (alb: string, glass: boolean) => new THREE.ShaderMaterial({
    fog: false,
    uniforms: { uAlb: { value: new THREE.Color(alb) }, uL: level, uGlass: { value: glass ? 1 : 0 }, uFog: { value: new THREE.Color('#13213d') }, uFogD: { value: RIG.network.fog[1] } },
    vertexShader: solidVertex, fragmentShader: solidFragment,
  });
  const mats = useMemo(() => ({ stone: mk('#14171d', false), glass: mk('#0b0e14', true), roof: mk('#101318', false) }), [level]); // eslint-disable-line react-hooks/exhaustive-deps
  const crownMat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, ...ADD, side: THREE.DoubleSide, fog: false,
    uniforms: { uL: level },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform float uL; varying vec2 vUv; void main(){ float a = (1. - abs(vUv.y - .5) * 2.); a = a * a * uL; gl_FragColor = vec4(vec3(.45, .72, 1.3) * a, 1.); }`,
  }), [level]);
  const colMat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, ...ADD, side: THREE.DoubleSide, fog: false,
    uniforms: { uL: level },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uL; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ float f = abs(dot(normalize(vN), vV)); float a = pow(1. - vUv.y, 2.6) * f * f * uL * .26; gl_FragColor = vec4(min(vec3(.3, .58, 1.3) * a, vec3(3.)), 1.); }`,
  }), [level]);
  const haloMat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, ...ADD, fog: false,
    uniforms: { uL: level },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform float uL; varying vec2 vUv; void main(){ float d = length(vUv - .5) * 2.; float a = (exp(-d * d * 6.) * .16 + exp(-d * 3.) * .04) * uL; gl_FragColor = vec4(vec3(.12, .34, 1.) * a, 1.); }`,
  }), [level]);
  const s0 = useMemo(() => sinkStart(0, 0), []);
  useFrame(() => { if (grp.current) grp.current.position.y = -(1 - smooth(s0 + 0.06, s0 + 0.2, sink.value)) * 4.4; });
  return (
    <group>
      <group ref={grp}>
        <mesh material={mats.stone} position={[0, 0.3, 0]}><cylinderGeometry args={[6.2, 6.6, 0.6, 64]} /></mesh>
        <mesh material={mats.stone} position={[0, 0.75, 0]}><cylinderGeometry args={[4.4, 4.6, 0.3, 56]} /></mesh>
        <mesh material={mats.glass} position={[0, 2.4, 0]}><cylinderGeometry args={[3.5, 3.5, 3.0, 64, 1, true]} /></mesh>
        <mesh material={crownMat} position={[0, 4.0, 0]}><cylinderGeometry args={[3.84, 3.84, 0.1, 64, 1, true]} /></mesh>
        <HubCrown solid={mats.roof} level={level} />
      </group>
      <mesh material={colMat} position={[0, CROWN_TOP + 14, 0]}><cylinderGeometry args={[0.75, 0.32, 28, 40, 1, true]} /></mesh>
      <mesh material={haloMat} rotation-x={-Math.PI / 2} position={[0, 0.09, 0]}><planeGeometry args={[30, 30]} /></mesh>
    </group>
  );
}

/** a point along trunk k (0 N, 1 S, 2 E, 3 W) at radius r from the centre, following its pass */
const TR = (k: number, r: number): P2 => (k === 0 ? [passC(-r, 0), -r] : k === 1 ? [passC(r, 1), r] : k === 2 ? [r, passC(r, 3)] : [-r, passC(-r, 2)]);

/** where along it the valley's rim begins (the old trunk's start), and where it starts to gather into its road */
const N_T0 = FX ? NC.findIndex((q) => q[1] > -150) / NC.length : 0;
const N_T1 = FX ? NC.findIndex((q) => q[1] > -100) / NC.length : 0;
/** the stream's point (and heading) nearest a given z */
function ncAt(z: number): { p: P2; t: P2 } {
  let bi = 0, bd = 1e9;
  NC.forEach((q, i) => { const d = Math.abs(q[1] - z); if (d < bd) { bd = d; bi = i; } });
  const a = NC[Math.max(0, bi - 1)], b = NC[Math.min(NC.length - 1, bi + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return { p: NC[bi], t: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] };
}

/* FX: the AI factory is laid into the basin like a processor die. The forge campus is the core. Round it run two
   rings and seven spokes; beyond them the traces turn square: trunks out to a chamfered outer loop, each bend 45°.
   Between the traces lie rectangular fields of units in exact rows, with dark ground between the fields. Traces never
   cross except at a node. (Local coordinates: x east, z south, the forge at the origin.) */
type Unit = { x: number; y: number; z: number; rot: number; type: number; d: number; seed: number };
/** unit types: 0-2 compute block (6, 9, 12 m) · 3 model core · 4 cooling and power block · 5 beacon mast */
const UNIT_LEN = [6, 9, 12, 2.4, 3.2, 1.2];
/** an upright phone or tablet when the page opened (the town's names sit closer to the axis there) */
const TALL0 = typeof window !== 'undefined' && isTallFrame(window.innerWidth / Math.max(1, window.innerHeight));
const ZONES: { name: string; at: P2 }[] = [
  // (all three stand close to the view's axis, so they are in frame together on an upright phone too)
  { name: 'Training', at: [TALL0 ? -21 : -26, -58.5] },
  { name: 'Fine-tuning', at: [TALL0 ? 21 : 26, -58.5] },
  { name: 'Serving', at: TALL0 ? [6.5, 44] : [-8.5, 56] },
];
function cityPlan() {
  const lines: { pts: P2[]; w: number }[] = [];
  const units: Unit[] = [];
  const W = (q: P2): P2 => [BX + q[0], BZ + q[1]];
  const line = (pts: P2[], w: number) => lines.push({ pts: resample(pts.map(W), 2), w });
  const unit = (x: number, z: number, rot: number, type: number) => units.push({ x: BX + x, y: 0, z: BZ + z, rot, type, d: Math.hypot(x, z), seed: (Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1 });
  const T1 = 0.2, T2 = 0.12, T3 = 0.07;
  // two rings, open to the south where the stream runs
  for (const [r, gap] of [[37, 17], [46, 13]] as const) { const pts: P2[] = []; for (let d = gap; d <= 360 - gap; d += 2) { const a = (d * Math.PI) / 180; pts.push([Math.sin(a) * r, Math.cos(a) * r]); } line(pts, T1); }
  // spokes: three square to the campus, four from its corners; the corner spokes run on and fork into two trunks
  for (const [sx, sz] of [[1, 0], [-1, 0], [0, -1]] as const) line([[sx * 25.6, sz * 25.6], [sx * 72, sz * 70]], T1);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    line([[sx * 24.1, sz * 24.1], [sx * 38, sz * 38]], T1);
    line([[sx * 38, sz * 38], [sx * 72, sz * 38]], T1);
    line([[sx * 38, sz * 38], [sx * 38, sz * 70]], T1);
  }
  // the outer loop, its corners cut at 45°, open to the south
  line([[38, 70], [50, 70], [72, 48], [72, -48], [50, -70], [-50, -70], [-72, -48], [-72, 48], [-50, 70], [-38, 70]], T2);
  // fields of units: [x0, x1, z0, z1], block type, and the trunk each is fed from (axis, value)
  const fields: [number, number, number, number, number, 'x' | 'z', number][] = [];
  for (const m of [1, -1]) {
    const X = (a: number, b: number): [number, number] => (m > 0 ? [a, b] : [-b, -a]);
    fields.push([...X(5, 33), -66, -51, 2, 'x', 0]);
    fields.push([...X(43, 62), -54, -43, 0, 'z', -38]);
    fields.push([...X(51, 68), -33, -5, 1, 'z', 0]);
    fields.push([...X(51, 68), 5, 33, 1, 'z', 0]);
    fields.push([...X(43, 62), 43, 54, 0, 'z', 38]);
    fields.push([...X(12, 33), 51, 66, 1, 'x', m * 38]);
  }
  for (const [x0, x1, z0, z1, type, ax, tv] of fields) {
    const alongX = x1 - x0 >= z1 - z0, L = alongX ? x1 - x0 : z1 - z0, D = alongX ? z1 - z0 : x1 - x0;
    const rows = Math.max(2, Math.floor((D + 1.4) / 3.8)), pitch = rows > 1 ? (D - 2.4) / (rows - 1) : 0;
    // the cooling row stands on the side away from the core
    const cmid = alongX ? (z0 + z1) / 2 : (x0 + x1) / 2, flip = cmid < 0;
    for (let r = 0; r < rows; r++) {
      const last = r === rows - 1, t = last ? 4 : type, len = UNIT_LEN[t], gap = last ? 1.5 : 1.6;
      const n = Math.max(1, Math.floor((L + gap) / (len + gap))), span = n * len + (n - 1) * gap;
      const across = (flip ? rows - 1 - r : r) * pitch + 1.2;
      for (let k = 0; k < n; k++) {
        const al = (L - span) / 2 + len / 2 + k * (len + gap);
        if (alongX) unit(x0 + al, z0 + across, 0, t); else unit(x0 + across, z0 + al, Math.PI / 2, t);
      }
    }
    // its outline, and one short feed from the trunk beside it
    const e = 1.7, a0 = x0 - e, a1 = x1 + e, b0 = z0 - e, b1 = z1 + e;
    line([[a0, b0], [a1, b0], [a1, b1], [a0, b1], [a0, b0]], T3);
    if (ax === 'x') { const zc = (z0 + z1) / 2; line([[Math.abs(a0 - tv) < Math.abs(a1 - tv) ? a0 : a1, zc], [tv, zc]], T3); }
    else { const xc = (x0 + x1) / 2; line([[xc, Math.abs(b0 - tv) < Math.abs(b1 - tv) ? b0 : b1], [xc, tv]], T3); }
  }
  // between the rings: short compute blocks, set round the core like pins round a die
  for (let d = 24; d <= 336; d += 9.6) {
    if (Math.abs(((d + 22.5) % 45) - 22.5) < 4.5) continue; // clear of the spokes
    const a = (d * Math.PI) / 180; unit(Math.sin(a) * 41.5, Math.cos(a) * 41.5, a, 0);
  }
  // model cores: seven, each beside a node: where the three square spokes meet the outer ring, where the two northern
  // corner spokes fork, and where the east and west trunks meet the loop
  for (const [sx, sz] of [[1, 0], [-1, 0], [0, -1]] as const) unit(sx * 48.8 + Math.abs(sz) * 2.8, sz * 48.8 + Math.abs(sx) * 2.8, 0, 3);
  for (const sx of [-1, 1]) unit(sx * 40.6, -40.6, 0, 3);
  for (const sx of [-1, 1]) unit(sx * 74.8, 2.8, 0, 3);
  // four beacon masts, on the corners of the core campus
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) unit(sx * 21.4, sz * 21.4, 0, 5);
  const labels = ZONES.map((zn, i) => new THREE.Vector3(BX + zn.at[0], i === 2 ? 1.6 : 4.2, BZ + zn.at[1]));
  return { lines, units, labels };
}
const CITY = FX ? cityPlan() : null;
const CITY_NAMES = ['Model forge', ...ZONES.map((z) => z.name)];

/** FX: the camera path of the factory chapter, travelled as one flowing curve. It leaves the valley past the dome's
 *  eastern side and comes down beside the stream at the foot of the ridge; then it travels up the gully with it, low,
 *  just behind and beside the light, slow at first, quicker on the climb, slowest at the top, the slope filling the
 *  frame. Over the saddle it lifts and tips down as the basin opens, holds the whole town, then runs down the main
 *  street over the nearest fields to the core, and ends on a slow turn round the forge. */
function factoryKeys(): { wide: Key[]; tall: Key[] } {
  type V3 = [number, number, number];
  const gy = (x: number, z: number) => { let m = 0; for (const dx of [-5, 0, 5]) for (const dz of [-7, 0, 7]) m = Math.max(m, rockH(x + dx, z + dz)); return m; };
  /** a free point, never lower than `clear` above the ground under it */
  const A = (x: number, y: number, z: number, clear = 8): V3 => [x, Math.max(y, gy(x, z) + clear), z];
  /** beside the stream at z: `off` east of it, `up` above the ground right there (never under 2.6 over the ground about it) */
  const S = (z: number, off: number, up: number): V3 => {
    // (its line is the stream's, with the bends eased: the light sweeps from side to side under a steadier camera)
    let x = off, g = 0; for (const d of [-12, -6, 0, 6, 12]) x += ncAt(z + d).p[0] / 5;
    for (const dx of [-3, 0, 3]) for (const dz of [-4, 0, 4]) g = Math.max(g, rockH(x + dx, z + dz));
    return [x, Math.max(rockH(x, z) + up, g + 2.6), z];
  };
  /** a point on the stream at z, `up` above it, `dx` to the east */
  const T = (z: number, up: number, dx = 0): V3 => { const q = ncAt(z).p; return [q[0] + dx, rockH(q[0], q[1]) + up, q[1]]; };
  /** a point on a circle round the forge: bearing in degrees east of south, radius, height */
  const O = (deg: number, r: number, y: number): V3 => { const a = (deg * Math.PI) / 180; return [BX + Math.sin(a) * r, y, BZ + Math.cos(a) * r]; };
  const crest = rockH(SADX, RIDGE_Z);
  const start: Key = [0, [0, 70, 186], [0, 0, -22], 46];
  /** where the camera looks on the climb: the middle of the next stretch of stream, so a bend turns the view gently */
  const ahead = (z: number, dx: number): V3 => {
    let x = 0, y = 0, zz = 0;
    for (const d of [14, 24, 36]) { const q = T(Math.max(z - d, RIDGE_Z - 2), 3.4, dx); x += q[0] / 3; y += q[1] / 3; zz += q[2] / 3; }
    return [x, y, zz];
  };
  const path = (tall: boolean): Key[] => {
    const K: Key[] = [start,
      [0.1, A(tall ? 32 : 38, 60, 130), [16, 0, -44], 46],
      [0.2, A(tall ? 56 : 62, 36, 40), [20, 4, -88], 46],
      [0.27, A(ncAt(-50).p[0] + (tall ? 12 : 18), 13, -44, 6), ahead(-62, 4), 46],
    ];
    // the climb: from the foot of the ridge to just under the saddle
    const n = 9, r0 = 0.32, r1 = 0.57, z0 = -78, z1 = -158;
    for (let i = 0; i <= n; i++) {
      const q = i / n, z = lerp(z0, z1, lerp(q, 1 - (1 - q) * (1 - q), 0.45));
      const off = lerp(tall ? 4.5 : 7.5, tall ? 2.2 : 3, Math.pow(q, 0.8)), up = lerp(3.8, 3.3, q);
      K.push([lerp(r0, r1, q), S(z, off, up), ahead(z, lerp(tall ? 0 : 4, 0, q)), 46]);
    }
    if (tall) K.push(
      [0.62, A(SADX + 0.5, crest + 9, RIDGE_Z - 2, 6), [BX, 10, BZ + 70], 50],
      // (the view is tipped up a little: the town sits in the lower two thirds, its title in the sky above it)
      [0.69, A(SADX + 1, crest + 30, RIDGE_Z - 8, 12), [BX, 0, BZ - 34], 56],
      [0.77, A(SADX + 1, crest + 34, RIDGE_Z - 16, 12), [BX, 0, BZ - 40], 56],
      [0.835, [BX + 6, 32, BZ + 102], [BX, 4, BZ + 6], 52],
      [0.91, [BX + 7, 11, BZ + 72], [BX, 9, BZ + 4], 46],
      [0.95, [BX + 2, 26, BZ + 68], [BX, 8, BZ + 4], 44],
      [1, O(-12, 62, 40), [BX, 7, BZ + 4], 42],
    ); else K.push(
      [0.62, A(SADX + 1, crest + 7, RIDGE_Z - 2, 5), [BX, 8, BZ + 64], 45],
      [0.69, A(SADX + 2, crest + 18, RIDGE_Z - 6, 10), [BX - 15, 0, BZ + 24], 42],
      [0.77, A(SADX + 3, crest + 20, RIDGE_Z - 13, 10), [BX - 17, 0, BZ + 16], 41],
      [0.835, [BX + 14, 22, BZ + 100], [BX - 2, 3, BZ + 28], 42],
      [0.895, [BX + 11, 7.5, BZ + 76], [BX - 4, 4, BZ + 8], 43],
      [0.95, [BX - 5, 26, BZ + 71], [BX - 14, 2, BZ + 15], 43],
      // the last words stand in the left third, so the core rides right of centre
      [1, O(-14, 72, 46), [BX - 22, 0, BZ + 20], 42],
    );
    return K;
  };
  return { wide: path(false), tall: path(true) };
}
if (FX) { const k = factoryKeys(); FACTORY_KEYS.wide = k.wide; FACTORY_KEYS.tall = k.tall; }

/* ---------------- FX: the forge, at the heart of the factory. The streams start here: a column of light held in a
   ribbed cage on a stepped plinth, a ring of light at its crown. ---------------- */
function Forge({ level, time }: { level: { value: number }; time: { value: number } }) {
  const m = useMemo(() => {
    const fogU = { uFog: { value: new THREE.Color('#13213d') }, uFogD: { value: RIG.network.fog[1] } };
    const solid = (alb: string) => new THREE.ShaderMaterial({
      fog: false, uniforms: { uAlb: { value: new THREE.Color(alb) }, uL: level, uGlass: { value: 0 }, ...fogU },
      vertexShader: solidVertex, fragmentShader: solidFragment,
    });
    const cage = new THREE.ShaderMaterial({
      fog: false, side: THREE.DoubleSide, uniforms: { uL: level, ...fogU },
      vertexShader: solidVertex,
      fragmentShader: /* glsl */`uniform float uL; uniform vec3 uFog; uniform float uFogD; varying vec3 vN; varying vec3 vW; varying vec2 vUv;
        void main(){
          float rib = abs(fract(vUv.x * 16. + .5) - .5), ring = abs(fract(vUv.y * 5. + .5) - .5);
          float keep = max(1. - smoothstep(.1, .1 + fwidth(vUv.x * 16.), rib), 1. - smoothstep(.05, .05 + fwidth(vUv.y * 5.), ring));
          if (keep < .5) discard;
          vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.);
          float diff = max(dot(n, normalize(vec3(.3, .55, -1.))), 0.);
          float fill = max(dot(n, normalize(vec3(-.4, .8, .5))), 0.);
          vec3 col = vec3(.07, .078, .092) * (vec3(.42, .58, 1.) * diff * 1.1 + vec3(.16, .2, .3) * fill * .35 + .08);
          col += vec3(.05, .28, .9) * uL * (gl_FrontFacing ? .1 : .6);   // the core lights the inside of the cage
          float d = length(cameraPosition - vW), ff = 1. - exp(-(uFogD * d) * (uFogD * d));
          gl_FragColor = vec4(mix(max(col, vec3(0.)), uFog, ff), 1.);
        }`,
    });
    const glowV = `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
    const add = { transparent: true, depthWrite: false, ...ADD, fog: false } as const;
    const core = new THREE.ShaderMaterial({
      ...add, uniforms: { uL: level, uTime: time }, vertexShader: glowV,
      fragmentShader: /* glsl */`uniform float uL; uniform float uTime; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main(){
          float f = abs(dot(normalize(vN), vV)); f *= f;
          float flow = .76 + .24 * sin(vUv.y * 22. + uTime * 2.6);
          float a = (.22 + .78 * f) * flow * uL;
          vec3 col = mix(vec3(.07, .42, 1.3), vec3(.62, .88, 1.5), f);
          gl_FragColor = vec4(min(col * a * 1.25, vec3(2.2)), 1.);
        }`,
    });
    const ring = new THREE.ShaderMaterial({
      ...add, uniforms: { uL: level }, vertexShader: glowV,
      fragmentShader: `uniform float uL; varying vec2 vUv; void main(){ gl_FragColor = vec4(vec3(.36, .72, 1.4) * uL * 1.3, 1.); }`,
    });
    const col = new THREE.ShaderMaterial({
      ...add, side: THREE.DoubleSide, uniforms: { uL: level }, vertexShader: glowV,
      fragmentShader: `uniform float uL; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main(){ float f = abs(dot(normalize(vN), vV)); float a = pow(1. - vUv.y, 2.6) * f * f * uL * .26; gl_FragColor = vec4(min(vec3(.3, .58, 1.3) * a, vec3(3.)), 1.); }`,
    });
    const halo = new THREE.ShaderMaterial({
      ...add, uniforms: { uL: level }, vertexShader: glowV,
      fragmentShader: `uniform float uL; varying vec2 vUv; void main(){ float d = length(vUv - .5) * 2.; float a = (exp(-d * d * 7.) * .18 + exp(-d * 3.) * .04) * uL; gl_FragColor = vec4(vec3(.1, .34, 1.) * a, 1.); }`,
    });
    return { stone: solid('#14171d'), roof: solid('#101318'), dark: solid('#07090d'), cage, core, ring, col, halo };
  }, [level, time]);
  return (
    <group position={[BX, 0, BZ]}>
      <group scale={1.5}>
        <mesh material={m.stone} position={[0, 0.27, 0]}><cylinderGeometry args={[3.5, 3.8, 0.5, 64]} /></mesh>
        <mesh material={m.stone} position={[0, 0.7, 0]}><cylinderGeometry args={[2.55, 2.75, 0.36, 56]} /></mesh>
        <mesh material={m.dark} position={[0, 4.4, 0]}><cylinderGeometry args={[0.5, 0.5, 7.2, 24]} /></mesh>
        <mesh material={m.core} position={[0, 4.4, 0]} renderOrder={4}><cylinderGeometry args={[0.92, 0.92, 7.0, 40, 1, true]} /></mesh>
        <mesh material={m.cage} position={[0, 4.45, 0]}><cylinderGeometry args={[1.8, 1.8, 7.1, 64, 1, true]} /></mesh>
        <mesh material={m.roof} position={[0, 8.2, 0]}><cylinderGeometry args={[1.85, 2.1, 0.42, 56]} /></mesh>
        <mesh material={m.ring} position={[0, 8.46, 0]} rotation-x={Math.PI / 2} renderOrder={4}><torusGeometry args={[1.98, 0.05, 8, 72]} /></mesh>
        <mesh material={m.roof} position={[0, 8.82, 0]}><cylinderGeometry args={[0.5, 1.5, 0.8, 40]} /></mesh>
      </group>
      <mesh material={m.col} position={[0, 13.8 + 14, 0]}><cylinderGeometry args={[0.9, 0.36, 28, 40, 1, true]} /></mesh>
      <mesh material={m.halo} rotation-x={-Math.PI / 2} position={[0, 0.1, 0]}><planeGeometry args={[84, 84]} /></mesh>
    </group>
  );
}

/* ---------------- FX: the town of small units round the heart campus ----------------
   Four unit types, each one merged geometry drawn instanced; one shared material. Dark bodies lit like the halls,
   with their own cyan light (aE.x) on the parts that glow. Each stands on a small pad of light, and from far off
   a point of light marks it, so the whole basin reads as a field of nodes on the routes. */
function unitGeometry(type: number) {
  type Piece = [THREE.BufferGeometry, number, number]; // geometry, own light 0..1, tone
  const box = (sx: number, sy: number, sz: number, x: number, y: number, z: number) => { const g = new THREE.BoxGeometry(sx, sy, sz); g.translate(x, y + sy / 2, z); return g; };
  const cyl = (rt: number, rb: number, h: number, seg: number, y: number, x = 0, z = 0) => { const g = new THREE.CylinderGeometry(rt, rb, h, seg); g.translate(x, y + h / 2, z); return g; };
  const ring = (r: number, t: number, y: number, x = 0, z = 0) => { const g = new THREE.TorusGeometry(r, t, 6, 32); g.rotateX(Math.PI / 2); g.translate(x, y, z); return g; };
  const P: Piece[] = [];
  if (type <= 2) {
    // compute block: a long, low graphite slab. A thin seam of light runs along its foot; a recessed glazed band on
    // each long side shows the racks' lights
    const L = UNIT_LEN[type];
    P.push([box(L, 0.16, 2.5, 0, 0, 0), 0, 0.7]);
    P.push([box(L - 0.2, 1.45, 2.3, 0, 0.16, 0), 0, 1]);
    P.push([box(L - 0.5, 0.05, 2.1, 0, 1.61, 0), 0, 1.25]);
    for (const sz of [-1, 1]) {
      P.push([box(L - 0.3, 0.05, 0.03, 0, 0.19, sz * 1.16), 1, 1]);
      P.push([box(L - 1, 0.46, 0.02, 0, 0.78, sz * 1.152), 0.2, 0.5]);
      const n = Math.floor((L - 1.2) / 0.44);
      for (let k = 0; k < n; k++) if ((k * 7 + type * 3) % 5 !== 0) P.push([box(0.16, 0.26, 0.02, -(n - 1) * 0.22 + k * 0.44, 0.88, sz * 1.163), 0.85, 1]);
    }
  } else if (type === 3) {
    // model core: a slim glass prism on a dark plinth, lit from within (one department's model). Own light 2 marks
    // the glass: the shader gives it an inner glow, brighter at the foot and the cap, and thin bright edges
    P.push([box(2.3, 0.3, 2.3, 0, 0, 0), 0, 0.85]);
    P.push([box(1.5, 0.2, 1.5, 0, 0.3, 0), 0, 1.2]);
    P.push([box(1.16, 0.045, 1.16, 0, 0.5, 0), 1, 1]);
    P.push([box(1.0, 4.0, 1.0, 0, 0.5, 0), 2, 1]);
    P.push([box(1.12, 0.09, 1.12, 0, 4.5, 0), 0, 1.3]);
    P.push([box(0.34, 0.07, 0.34, 0, 4.59, 0), 1, 1]);
  } else if (type === 4) {
    // cooling and power block: low and square, a recessed round intake, fine fins, one small status strip
    P.push([box(3.2, 1.25, 3.2, 0, 0, 0), 0, 1]);
    P.push([cyl(1.12, 1.12, 0.03, 28, 1.25), 0, 0.35]);
    P.push([ring(1.14, 0.045, 1.28), 0, 1.5]);
    P.push([cyl(0.2, 0.2, 0.08, 10, 1.26), 0, 1.3]);
    for (let k = 0; k < 9; k++) for (const sz of [-1, 1]) P.push([box(0.06, 0.8, 0.08, -1.2 + k * 0.3, 0.25, sz * 1.63), 0, 1.4]);
    P.push([box(0.03, 0.06, 0.9, 1.61, 0.95, 0), 1, 1]);
  } else {
    // beacon: a thin mast with one small ring of light
    P.push([cyl(0.34, 0.42, 0.22, 12, 0), 0, 1]);
    P.push([cyl(0.06, 0.1, 8.4, 8, 0.22), 0, 1.25]);
    P.push([ring(0.62, 0.04, 8.1), 1, 1]);
  }
  const pos: number[] = [], nor: number[] = [], em: number[] = [];
  for (const [g0, e, tone] of P) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) { pos.push(p[i], p[i + 1], p[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); em.push(e, tone); }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  out.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  out.setAttribute('aE', new THREE.BufferAttribute(new Float32Array(em), 2));
  return out;
}
function UnitSet({ units, type, mat }: { units: Unit[]; type: number; mat: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => {
    const g = unitGeometry(type);
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(units.map((o) => o.d)), 1));
    return g;
  }, [units, type]);
  useLayoutEffect(() => {
    const im = ref.current; if (!im) return;
    const o = new THREE.Object3D();
    units.forEach((b, i) => { o.position.set(b.x, b.y, b.z); o.rotation.set(0, b.rot, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.instanceMatrix.needsUpdate = true;
  }, [units]);
  return <instancedMesh ref={ref} args={[geo, mat, units.length]} frustumCulled={false} renderOrder={1} />;
}
function City({ level, time, mask, maskB }: { level: { value: number }; time: { value: number }; mask: { value: THREE.Vector3 }; maskB: { value: THREE.Vector3 } }) {
  const city = CITY!;
  const m = useMemo(() => {
    const fogU = { uFog: { value: new THREE.Color('#13213d') }, uFogD: { value: RIG.network.fog[1] } };
    const unit = new THREE.ShaderMaterial({
      fog: false, uniforms: { uL: level, uTime: time, ...fogU },
      vertexShader: /* glsl */`attribute vec2 aE; attribute float aSeed; varying vec3 vN; varying vec3 vW; varying vec3 vL; varying vec2 vE; varying float vS;
        void main(){ vE = aE; vS = aSeed; vL = position; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */`uniform float uL; uniform float uTime; uniform vec3 uFog; uniform float uFogD; varying vec3 vN; varying vec3 vW; varying vec3 vL; varying vec2 vE; varying float vS;
        void main(){
          vec3 n = normalize(vN);
          float diff = max(dot(n, normalize(vec3(.3, .55, -1.))), 0.), fill = max(dot(n, normalize(vec3(-.4, .8, .5))), 0.);
          // dark graphite bodies: what reads from the ridge is their light, not their shape
          vec3 col = vec3(.036, .04, .05) * vE.y * (vec3(.42, .58, 1.) * diff * 1.1 + vec3(.16, .2, .3) * fill * .35 + .06);
          col += vec3(.004, .014, .04) * uL;   // its own light on its body
          // light goes out from the core in waves (vS: distance from the forge): a sharp front, a long tail behind it;
          // each unit flares as the front passes
          float q = fract(uTime * .22 - vS * .028), wave = smoothstep(0., .05, q) * pow(1. - q, 3.2);
          if (vE.x > 1.5) {
            // the glass of a model core
            float h = clamp((vL.y - .5) / 4., 0., 1.), m = min(abs(vL.x), abs(vL.z));
            float edge = smoothstep(.44, .49, m), fil = exp(-m * m * 70.);
            float g = pow(1. - h, 2.6) + pow(h, 5.) * .85;
            float fr = pow(1. - max(dot(n, normalize(cameraPosition - vW)), 0.), 3.);
            col = vec3(.006, .024, .075) + vec3(.03, .09, .26) * fr;
            col += (vec3(.04, .36, 1.3) * (.035 + .95 * g) + vec3(.42, .8, 1.5) * (fil * (.16 + .84 * g) + edge * .5)) * uL * (.75 + .7 * wave);
          } else {
            float e = min(vE.x, 1.);
            col += mix(vec3(.04, .36, 1.3), vec3(.3, .72, 1.5), e * e * .5) * e * uL * (.6 + 1.5 * wave);
          }
          col = min(col, vec3(2.4));
          float d = length(cameraPosition - vW), ff = 1. - exp(-(uFogD * d) * (uFogD * d));
          gl_FragColor = vec4(mix(max(col, vec3(0.)), uFog, ff), 1.);
        }`,
    });
    unit.uniforms.uFogD = { value: 0.0027 };   // the basin's air is clear: the town stays dark and sharp from the ridge
    const add = { transparent: true, depthWrite: false, ...ADD, fog: false } as const;
    // the pad of light each unit stands on: a soft pool with a crisp square edge, like a lit plot seen from the ridge
    const pad = new THREE.ShaderMaterial({
      ...add, uniforms: { uL: level, uTime: time, uFogD: { value: 0.0032 } },
      vertexShader: /* glsl */`attribute float aSeed; uniform float uFogD; uniform float uTime; varying vec2 vUv; varying float vA;
        void main(){ vUv = uv; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); float d = length(cameraPosition - w.xyz);
          float q = fract(uTime * .22 - aSeed * .028), wave = smoothstep(0., .05, q) * pow(1. - q, 3.2);
          vA = exp(-(uFogD * d) * (uFogD * d)) * (1. + 1.1 * smoothstep(40., 150., d)) * (.55 + 1.5 * wave); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */`uniform float uL; varying vec2 vUv; varying float vA;
        void main(){ vec2 q = abs(vUv - .5) * 2.; float r = length(q), sq = max(q.x, q.y);
          float a = exp(-r * r * 3.2) * (1. - smoothstep(.7, 1., sq)) * .27 * vA * uL;
          gl_FragColor = vec4(vec3(.05, .27, 1.) * a, 1.); }`,
    });
    // far off a unit is smaller than a pixel: a point of light holds its place
    const dot = new THREE.ShaderMaterial({
      ...add, uniforms: { uL: level, uDpr: { value: 1 }, uFogD: { value: 0.0032 }, uTime: time, uMask: mask, uMaskB: maskB },
      vertexShader: /* glsl */`attribute float aSeed; uniform float uDpr; uniform float uFogD; uniform float uTime; uniform float uL; uniform vec3 uMask; uniform vec3 uMaskB; varying float vA;
        void main(){ vec4 w = modelMatrix * vec4(position, 1.); float d = length(cameraPosition - w.xyz);
          float q = fract(uTime * .22 - aSeed * .028);
          vA = uL * smoothstep(30., 90., d) * exp(-(uFogD * d) * (uFogD * d)) * (.5 + 1.1 * smoothstep(0., .05, q) * pow(1. - q, 3.2));
          gl_PointSize = uDpr * clamp(150. / d, 1.7, 4.2);
          gl_Position = projectionMatrix * viewMatrix * w;
          float xf = (gl_Position.x / gl_Position.w) * .5 + .5;
          vA *= mix(1., .25 + .75 * smoothstep(uMask.y * .4, uMask.y, xf), uMask.z); }`,
      fragmentShader: /* glsl */`varying float vA; void main(){ vec2 q = gl_PointCoord - .5; float a = exp(-dot(q, q) * 9.) * vA; if (a < .004) discard; gl_FragColor = vec4(vec3(.3, .7, 1.45) * a * .9, 1.); }`,
    });
    // the traces: trunks bright, branches faint; pulses run outward from the core as rings, a sharp head and a tail
    // (the line's width rides in the seed's place, which the town does not use: it sets the tier)
    const route = new THREE.ShaderMaterial({
      ...add, uniforms: { uPx: { value: 0.001 }, uTime: { value: 0 }, uO: { value: 1 }, uFogD: { value: 0.003 } },
      vertexShader: lineVertex.replace('vSeed = aSeed;', 'vSeed = aW;'),
      fragmentShader: /* glsl */`uniform float uTime; uniform float uO; uniform float uFogD;
        varying float vSide; varying float vD; varying float vT; varying float vK; varying float vSeed; varying float vA; varying float vDist;
        void main(){
          float prof = 1. - abs(vSide); prof *= prof;
          float tier = smoothstep(.07, .2, vSeed);
          float q = fract(uTime * .22 - vD * .028);
          float comet = smoothstep(0., .03, q) * pow(1. - q, 5.);
          float I = mix(.2, .78, tier) + comet * mix(1.1, 2.9, tier);
          float a = I * prof * vA * uO * exp(-(uFogD * vDist) * (uFogD * vDist)) * smoothstep(1., 6., vDist);
          vec3 col = mix(vec3(.04, .24, 1.), vec3(.5, .82, 1.5), clamp(comet * .9, 0., 1.));
          gl_FragColor = vec4(min(col * a, vec3(3.)), 1.);
        }`,
    });
    return { unit, pad, dot, route };
  }, [level, time, mask, maskB]);
  const g = useMemo(() => {
    const sets = [0, 1, 2, 3, 4, 5].map((t) => city.units.filter((o) => o.type === t));
    // (every trace shares one clock, and its distance from the forge: the pulses go out as rings, in step with the units)
    const lines: Line[] = city.lines.map((r) => ({ pts: r.pts.map((q) => new THREE.Vector3(q[0], finalH(q[0], q[1]) + ROAD_Y, q[1])), w: r.w, d: r.pts.map((q) => Math.hypot(q[0] - BX, q[1] - BZ)), kind: 0, seed: 0 }));
    const dots = new THREE.BufferGeometry();
    dots.setAttribute('position', new THREE.BufferAttribute(new Float32Array(city.units.flatMap((o) => [o.x, o.y + (o.type === 5 ? 8.1 : o.type === 3 ? 2.6 : 1.2), o.z])), 3));
    dots.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(city.units.map((o) => o.d)), 1));
    dots.boundingSphere = new THREE.Sphere(new THREE.Vector3(), SIZE * 2);
    const plane = new THREE.PlaneGeometry(1, 1); plane.rotateX(-Math.PI / 2);
    plane.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(city.units.map((o) => o.d)), 1));
    return { sets, routes: buildLines(lines), dots, plane };
  }, [city]);
  const pads = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const im = pads.current; if (!im) return;
    const o = new THREE.Object3D();
    city.units.forEach((b, i) => { o.position.set(b.x, b.y + 0.09, b.z); o.rotation.set(0, b.rot, 0); o.scale.set(UNIT_LEN[b.type] + 3.4, 1, b.type === 5 ? 4 : 6); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.instanceMatrix.needsUpdate = true;
  }, [city]);
  useFrame((st) => {
    const cam = st.camera as THREE.PerspectiveCamera;
    m.route.uniforms.uTime.value = time.value;
    m.route.uniforms.uPx.value = (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2)) / Math.max(1, st.size.height * st.viewport.dpr);
    m.route.uniforms.uO.value = level.value * 0.9;
    m.dot.uniforms.uDpr.value = st.viewport.dpr;
  });
  return (
    <group>
      <mesh geometry={g.routes} material={m.route} frustumCulled={false} renderOrder={2} />
      <instancedMesh ref={pads} args={[g.plane, m.pad, city.units.length]} frustumCulled={false} renderOrder={2} />
      {g.sets.map((set, t) => set.length > 0 && <UnitSet key={t} units={set} type={t} mat={m.unit} />)}
      <points geometry={g.dots} material={m.dot} frustumCulled={false} renderOrder={6} />
    </group>
  );
}

/* ---------------- the world ---------------- */
export default function NetworkWorld() {
  const root = useRef<THREE.Group>(null);
  const L = useMemo(() => layout(), []);

  const net = useMemo(() => {
    const R = rng(77);
    const { nodes, edges, districts } = L;
    const paths = edges.map(([a, b]) => ({ a, b, pts: route(nodes[a], nodes[b], R) }));
    const lens = paths.map((p) => arcLen(p.pts));
    // graph distances from the four entries (Dijkstra), then every road vertex gets its distance
    const D = nodes.map((n) => (n.kind === 'entry' ? 0 : Infinity));
    const done = new Set<number>();
    while (done.size < nodes.length) {
      let u = -1; for (let i = 0; i < nodes.length; i++) if (!done.has(i) && (u < 0 || D[i] < D[u])) u = i;
      done.add(u);
      paths.forEach((p, k) => {
        const len = lens[k][lens[k].length - 1];
        if (p.a === u && D[u] + len < D[p.b]) D[p.b] = D[u] + len;
        if (p.b === u && D[u] + len < D[p.a]) D[p.a] = D[u] + len;
      });
    }
    const lines: Line[] = [];
    const v3 = (p: P2, y = ROAD_Y) => new THREE.Vector3(p[0], y, p[1]);
    paths.forEach((p, k) => {
      const s = lens[k], len = s[s.length - 1];
      const dist = s.map((si) => Math.min(D[p.a] + si, D[p.b] + (len - si)));
      const seed = R();
      lines.push({ pts: p.pts.map((q) => v3(q)), w: 0.22, d: dist, kind: 0, seed });
    });
    // district outlines run round as the light arrives
    districts.forEach((n, i) => {
      const pts = roundedRect(n.x, n.z, n.hx - 0.35, n.hz - 0.35, 1.4); const s = arcLen(pts);
      lines.push({ pts: pts.map((q) => v3(q)), w: 0.1, d: s.map((x) => D[i + 1] + x * 0.35), kind: 0, seed: R() });
    });
    const maxD = Math.max(...D.filter((x) => Number.isFinite(x)));
    // FX: the factory's perimeter road
    if (FX) { const pts = roundedRect(BX, BZ, 25, 25, 3.2), sl = arcLen(pts); lines.push({ pts: pts.map((q) => v3(q)), w: 0.13, d: sl.map((x) => maxD - 34 + x * 0.2), kind: 0, seed: R() }); }
    // the hub's two octagonal rings light last, with the brain
    for (const [r, w] of [[10.6, 0.09]] as const) {
      const pts: P2[] = []; for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI * 2 + Math.PI / 8; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
      const rs = resample(pts, 2.5), s = arcLen(rs);
      lines.push({ pts: rs.map((q) => v3(q)), w, d: s.map((x) => maxD + 6 + x * 0.3), kind: 0, seed: R() });
    }
    // arcs from the hub to every district (drawn last, at the overview)
    const arcs: Line[] = districts.map((n) => {
      const a = new THREE.Vector3(0, 4.6, 0), b = new THREE.Vector3(n.x, 0.6, n.z);
      const dist = a.distanceTo(b);
      const c1 = a.clone().lerp(b, 0.3).setY(9 + dist * 0.16), c2 = a.clone().lerp(b, 0.75).setY(6 + dist * 0.12);
      const pts = new THREE.CubicBezierCurve3(a, c1, c2, b).getPoints(64);
      return { pts, w: 0.12, d: pts.map(() => 0), kind: 2, seed: R() };
    });
    const pools = districts.map((n, i) => ({ x: n.x, z: n.z, r2: (Math.max(n.hx, n.hz) + 4) ** 2, d: D[i + 1] }));

    /* ---- the light lines: four trunks in through the passes, and one quiet line on the far ridge ----
       Each is a handful of hair-thin strands laid close, so it reads as one luminous cable with a slight
       braid up close, never as a web of wires. (Groups 4 and 5, the old feeders, are left empty.) */
    const bundles: Bundle[] = [];
    for (let k = 0; k < 4; k++) {
      // FX: the northern trunk is the stream the last chapter rides: thick, and it starts at the factory
      if (FX && k === 0) {
        bundles.push({ c: NC, n: SMALL ? 18 : 40, w: (t) => { const z = NC[Math.round(t * (NC.length - 1))][1]; return lerp(4.0, 2.3, sstep(-106, -122, z) * sstep(RIDGE_Z - 96, RIDGE_Z - 24, z)) * lerp(0.65, 1, sstep(0, 0.05, t)) * lerp(1, 0.16, sstep(N_T1, 1, t)); }, g: 0, lift: 0.55, seed: R(), bright: 1.35, halo: SMALL ? 3.6 : 5 });
        continue;
      }
      const c: P2[] = []; for (let r = STRAND_R0; r >= PLAIN - 1; r -= 1.6) c.push(TR(k, r));
      bundles.push({ c, n: 7, w: (t) => lerp(2.4, 0.6, Math.pow(t, 0.8)), g: k, lift: 0.55, seed: R(), bright: 2.2 });
    }
    if (FX) {
      // the ridge line no longer crosses the stream: it comes in from either side and fades out well short of it
      for (const sg of [-1, 1]) bundles.push({ c: spline([[sg * 205, -46], [sg * 140, -94], [sg * 84, -116], [sg * 58, -121]], 1.8), n: 5, w: (t) => 1.5 * (0.7 + 0.3 * Math.sin(Math.min(1, t * 1.4) * Math.PI)), g: 7, lift: 1.0, seed: R(), bright: 1.7 });
    } else
    // the impact shot: one calm line along the far ridge, behind the campuses
    bundles.push({ c: spline([[-205, -46], [-140, -94], [-70, -118], [0, -125], [70, -118], [140, -94], [205, -46]], 1.8), n: 6, w: (t) => 1.6 * (0.7 + 0.4 * Math.sin(t * Math.PI)), g: 7, lift: 1.2, seed: R(), bright: 1.8 });

    const strands = bundles.flatMap((b) => strandsOf(b, R));
    // sparkles ride just above the strands
    const SP = FX ? (SMALL ? 240 : 420) : 150, sp = new Float32Array(SP * 3), si = new Float32Array(SP * 4);
    for (let i = 0; i < SP; i++) {
      let s = strands[Math.floor(R() * strands.length)]; if (s.b > 5) s = strands[0];
      const k = Math.floor(R() * s.pts.length), p = s.pts[k];
      sp.set([p.x + (R() - 0.5) * 0.8, p.y + 0.15 + R() * R() * 1.2, p.z + (R() - 0.5) * 0.8], i * 3);
      si.set([s.g, k / (s.pts.length - 1), R(), 1.4 + R() * R() * 2], i * 4);
    }
    const spark = new THREE.BufferGeometry();
    spark.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    spark.setAttribute('aInf', new THREE.BufferAttribute(si, 4));
    spark.boundingSphere = new THREE.Sphere(new THREE.Vector3(), SIZE);

    // districts in the order the light reaches them; the list beside the film follows the same order
    const order = districts.map((_, i) => i).sort((a, b) => D[a + 1] - D[b + 1]);
    const rank: number[] = []; order.forEach((d, k) => { rank[d] = k; });
    // perimeter lamps and vapour plumes (eight puffs per plume, each a phase apart)
    const lampG = new THREE.BufferGeometry();
    lampG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(L.lamps.flatMap((l) => [l.p.x, l.p.y, l.p.z])), 3));
    lampG.setAttribute('aInf', new THREE.BufferAttribute(new Float32Array(L.lamps.flatMap((l) => [l.d, l.s])), 2));
    lampG.boundingSphere = new THREE.Sphere(new THREE.Vector3(), SIZE);
    const vp: number[] = [], vi: number[] = [];
    L.vents.forEach((v) => { for (let k = 0; k < 8; k++) { vp.push(v.p.x, v.p.y, v.p.z); vi.push(v.d, v.s, k / 8); } });
    const vapG = new THREE.BufferGeometry();
    vapG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(vp), 3));
    vapG.setAttribute('aInf', new THREE.BufferAttribute(new Float32Array(vi), 3));
    vapG.boundingSphere = new THREE.Sphere(new THREE.Vector3(), SIZE);
    // the light each lamp throws on the ground: one flat quad per lamp, merged into a single mesh
    const pp: number[] = [], pu: number[] = [], pi: number[] = [], px: number[] = [];
    L.lamps.forEach((l, k) => {
      const r = 3.2;
      for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pp.push(l.p.x + cx * r, 0.05, l.p.z + cz * r); pu.push((cx + 1) / 2, (cz + 1) / 2); pi.push(l.d, l.s); }
      px.push(k * 4, k * 4 + 2, k * 4 + 1, k * 4, k * 4 + 3, k * 4 + 2);
    });
    const poolG = new THREE.BufferGeometry();
    poolG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pp), 3));
    poolG.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pu), 2));
    poolG.setAttribute('aInf', new THREE.BufferAttribute(new Float32Array(pi), 2));
    poolG.setIndex(px);
    poolG.boundingSphere = new THREE.Sphere(new THREE.Vector3(), SIZE);
    return { roads: buildLines(lines), arcs: buildLines(arcs), strands: buildStrands(strands), spark, lampG, vapG, poolG, D, maxD, pools, order, rank };
  }, [L]);

  // names follow the order the light reaches each district
  const names = useMemo(() => { const n: string[] = new Array(7); net.order.forEach((d, rank) => { n[d] = DOMAINS[rank]; }); return n; }, [net]);
  const atlas = useMemo(() => labelAtlas(names), [names]);
  useEffect(() => {
    atlas.draw();
    let alive = true;
    document.fonts?.ready.then(() => { if (alive) atlas.draw(); });
    return () => { alive = false; };
  }, [atlas]);

  // FX: names in the town, written the same way: the forge, and the three clusters round it
  const atlasF = useMemo(() => (FX ? labelAtlas(CITY_NAMES, false) : null), []);
  const anchorsF = useMemo(() => (CITY ? [new THREE.Vector3(BX, TALL0 ? 9.5 : 14.2, BZ), ...CITY.labels] : []), []);
  useEffect(() => {
    if (!atlasF) return;
    atlasF.draw();
    let alive = true;
    document.fonts?.ready.then(() => { if (alive) atlasF.draw(); });
    return () => { alive = false; };
  }, [atlasF]);

  const u = useMemo(() => ({
    sink: { value: 0 }, time: { value: 0 }, clock: { value: 0 }, fan: { value: 1 }, lv: { value: new Array(8).fill(0) as number[] }, hub: { value: 0 }, dome: { value: 0 },
    lab: { value: new Array(8).fill(0) as number[] }, labF: { value: new Array(8).fill(0) as number[] }, sky: { value: 0 },
  }), []);
  const terrain = useMemo(() => ({
    geo: terrainGeometry(),
    north: FX ? terrainGeometry(SIZE, SMALL ? 230 : 310, -SIZE, SMALL ? 230 : 310, true) : null,
    mat: new THREE.ShaderMaterial({
      fog: false,
      uniforms: {
        uSink: u.sink, uFog: { value: new THREE.Color('#13213d') }, uFogD: { value: RIG.network.fog[1] }, uGrid: { value: 0 }, uRidge: { value: 0 }, uDome: u.dome, uFB: { value: new THREE.Vector3(BX, BZ, FX ? 1 : 0) },
        uD: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 1, 0)) },
      },
      // (phones: the rock's finest octave and its grain are left out; the strata and the ridged relief stay)
      vertexShader: terrainVertex, fragmentShader: (SMALL ? '#define LITE\n' : '') + terrainFragment,
    }),
  }), [u]);
  const facMat = useMemo(() => facilityMaterial(u.lv, u.sink, u.clock, u.fan), [u]);
  const lampMat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, ...ADD, fog: false,
    uniforms: { uLv: u.lv, uSink: u.sink, uDpr: { value: 1 }, uFogD: { value: 0.0036 } },
    vertexShader: lampVertex, fragmentShader: lampFragment,
  }), [u]);
  const poolMat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, ...ADD, fog: false,
    uniforms: { uLv: u.lv, uFogD: { value: 0.0036 } },
    vertexShader: `attribute vec2 aInf; uniform float uLv[8]; uniform float uFogD; varying vec2 vUv; varying float vA;
      void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); float d = length(cameraPosition - w.xyz);
        float l = uLv[int(aInf.x + .5)]; vA = smoothstep(aInf.y * .5, aInf.y * .5 + .3, l) * exp(-(uFogD * d) * (uFogD * d)); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec2 vUv; varying float vA; void main(){ float d = length(vUv - .5) * 2.; float a = exp(-d * d * 4.) * (1. - smoothstep(.7, 1., d)) * vA * .035; gl_FragColor = vec4(vec3(1., .95, .88) * a, 1.); }`,
  }), [u]);
  const vapMat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, ...ADD, fog: false,
    uniforms: { uLv: u.lv, uClock: u.clock, uDpr: { value: 1 }, uFogD: { value: 0.0036 } },
    vertexShader: vapourVertex, fragmentShader: vapourFragment,
  }), [u]);
  const roadMat = useMemo(() => lineMaterial(), []);
  const arcMat = useMemo(() => lineMaterial(), []);
  const strandMat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, ...ADD, fog: false,
    uniforms: { uPx: { value: 0.001 }, uDraw: { value: new Array(8).fill(1) }, uFire: { value: new Array(8).fill(1.2) }, uO: { value: new Array(8).fill(1) }, uTime: { value: 0 }, uFogD: { value: 0.003 }, uMask: { value: new THREE.Vector3(1, 0, 0) }, uMaskB: { value: new THREE.Vector3(1, 0, 0) }, uFat: { value: FX ? 1 : 0 } },
    vertexShader: strandVertex, fragmentShader: strandFragment,
  }), []);
  const sparkMat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, ...ADD, fog: false,
    uniforms: { uDraw: strandMat.uniforms.uDraw, uFire: strandMat.uniforms.uFire, uO: strandMat.uniforms.uO, uTime: strandMat.uniforms.uTime, uDpr: { value: 1 }, uFogD: { value: 0.003 }, uMask: strandMat.uniforms.uMask, uMaskB: strandMat.uniforms.uMaskB },
    vertexShader: sparkVertex, fragmentShader: sparkFragment,
  }), [strandMat]);
  const hs = useMemo(() => ({ value: 0 }), []);
  const anchors = useMemo(() => {
    const at = (name: string) => { const i = names.indexOf(name); const a = L.anchors[i]; return new THREE.Vector3(a.x, a.y + 1.2, a.z); };
    return [
      { id: 'net-energy', pos: at(DOMAINS[0]) },
      { id: 'net-water', pos: at(DOMAINS[1]) },
      { id: 'net-citizen', pos: at(DOMAINS[6]) },
      { id: 'net-brain', pos: new THREE.Vector3(0, CROWN_TOP + 0.8, 0) },
    ];
  }, [L, names]);
  const vel = useRef(0);
  const fired = useRef(false);

  useFrame((st, dt) => {
    const on = director.world === 'network';
    if (root.current) root.current.visible = on;
    if (!on) return;
    const F = !!director.force;
    const rn = progressOf('network'), ri = progressOf('impact');
    const inFac = director.chapter === 'factory', rf = inFac ? director.r : 0; // FX: the last chapter, still this world
    const inImpact = director.chapter === 'impact' || director.chapter === 'close' || inFac;
    const full = inImpact || F;
    const cam = st.camera as THREE.PerspectiveCamera;
    const px = (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2)) / Math.max(1, st.size.height * st.viewport.dpr);
    vel.current += (Math.min(1, Math.abs(scrollState.v) / 30) - vel.current) * Math.min(1, dt * 3);
    u.time.value += dt * (1 + vel.current * 1.6);
    u.clock.value += Math.min(dt, 0.1);
    lampMat.uniforms.uDpr.value = vapMat.uniforms.uDpr.value = st.viewport.dpr;

    // the rock sinks, south to north; the halls rise behind the front
    u.sink.value = F ? 1 : smooth(0.2, 0.5, rn);
    terrain.mat.uniforms.uGrid.value = full ? 1 : smooth(0.36, 0.6, rn);
    const ridge = F ? 1 : inImpact ? smooth(0.05, 0.5, ri) : 0;
    terrain.mat.uniforms.uRidge.value = ridge;
    u.sky.value = ridge;

    // fibre bundles: laid in from the ridges, then fired into the valley
    const Dw = strandMat.uniforms.uDraw.value as number[], Fi = strandMat.uniforms.uFire.value as number[], Op = strandMat.uniforms.uO.value as number[];
    const fireAt = (a: number) => (full ? 1.2 : lerp(-0.05, 1.2, clamp((rn - a) / 0.1)));
    Dw[1] = full ? 1 : lerp(0.4, 1, smooth(0.0, 0.3, rn));
    Dw[4] = full ? 1 : lerp(0.52, 1, smooth(0.0, 0.24, rn));
    Dw[0] = Dw[2] = Dw[3] = full ? 1 : lerp(0.12, 1, smooth(0.06, 0.44, rn));
    if (FX && !full) Dw[0] = N_T0 + (1 - N_T0) * Dw[0]; // the longer northern trunk reaches the valley when the others do
    Dw[5] = full ? 1 : lerp(0.2, 1, smooth(0.04, 0.42, rn));
    Fi[4] = Fi[5] = fireAt(0.42);
    Fi[0] = Fi[1] = Fi[2] = Fi[3] = fireAt(0.46);
    Dw[6] = F ? 1 : inImpact ? smooth(0.03, 0.42, ri) : 0;
    Dw[7] = F ? 1 : inImpact ? smooth(0.1, 0.52, ri) : 0;
    Fi[6] = Fi[7] = 1.2;
    for (let k = 0; k < 8; k++) Op[k] = 1;
    if (inImpact) { const q = 1 - smooth(0.45, 0.8, ri) * 0.4; Op[0] = Op[1] = Op[2] = Op[3] = q; }
    if (inFac) Op[0] = lerp(Op[0], 1, smooth(0.12, 0.32, rf));
    strandMat.uniforms.uTime.value = u.time.value;
    strandMat.uniforms.uPx.value = px;
    sparkMat.uniforms.uDpr.value = st.viewport.dpr;
    // keep the left rail clear always, and the text column while a side beat is up (wide screens only)
    const textL = inFac ? smooth(0.63, 0.66, rf) * (1 - smooth(0.74, 0.77, rf)) : inImpact ? smooth(0.03, 0.08, ri) * (1 - smooth(0.48, 0.53, ri)) : smooth(0.27, 0.32, rn) * (1 - smooth(0.79, 0.83, rn));
    const wide = st.size.width >= 1024;
    (strandMat.uniforms.uMask.value as THREE.Vector3).set(st.size.width * st.viewport.dpr, lerp(0.09, 0.44, textL), wide && !F ? 0.9 : 0);
    // under centred copy: light in the opening (the south trunk leads the eye there), firmer later
    const textC = F ? 0 : inFac ? (wide ? 0 : 1.25 * smooth(0.89, 0.93, rf)) : inImpact ? 0.85 * smooth(0.53, 0.58, ri) * (1 - smooth(0.94, 0.99, ri)) : 0.7 * smooth(0.02, 0.06, rn) * (1 - smooth(0.25, 0.29, rn)) + 0.65 * smooth(0.81, 0.85, rn);
    (strandMat.uniforms.uMaskB.value as THREE.Vector3).set(st.size.height * st.viewport.dpr, inFac ? 0.5 : 0.4, textC);
    // the four trunks firing is the moment the valley comes alive
    if (!F && !inImpact) {
      if (rn > 0.47 && rn < 0.52 && !fired.current && scrollState.v > 0) { fired.current = true; audio.transition(); }
      if (rn < 0.4) fired.current = false;
    }

    // the light reaches the entries, then runs on through the roads: each district in turn, in step with the list
    const order = net.order;
    const T0 = 0.555, T1 = 0.585, T2 = 0.775;
    let front: number;
    if (full) front = net.maxD + 40;
    else if (rn < T0) front = -20;
    else {
      const keys: [number, number][] = [[T0, 0]];
      order.forEach((d, k) => keys.push([T1 + ((T2 - T1) * k) / 6, net.D[d + 1] + 8]));
      keys.push([0.8, net.maxD + 22]);
      front = keys[keys.length - 1][1];
      for (let k = 0; k < keys.length - 1; k++) if (rn <= keys[k + 1][0]) { const q = (rn - keys[k][0]) / (keys[k + 1][0] - keys[k][0]); front = lerp(keys[k][1], keys[k + 1][1], k === 0 ? q : q * q * q); break; }
    }
    const head = full ? 0 : smooth(0.55, 0.57, rn) * (1 - smooth(0.8, 0.86, rn));
    for (const m of [roadMat, arcMat]) { m.uniforms.uTime.value = u.time.value; m.uniforms.uPx.value = px; }
    roadMat.uniforms.uFront.value = front;
    roadMat.uniforms.uHead.value = head;
    roadMat.uniforms.uBase.value = full ? 1 : smooth(0.3, 0.5, rn);
    arcMat.uniforms.uFront.value = 1e4;
    arcMat.uniforms.uDraw.value = full ? 1 : smooth(0.8, 0.95, rn);
    arcMat.uniforms.uO.value = inImpact ? (1 - smooth(0.1, 0.5, ri) * 0.6) * 0.8 : F ? 1 : smooth(0.8, 0.82, rn);

    // districts power up as the light reaches them; their names appear in the scene
    const uD = terrain.mat.uniforms.uD.value as THREE.Vector4[];
    const labOut = full ? 0 : 1 - smooth(0.8, 0.86, rn);
    net.pools.forEach((p, i) => {
      const l = smooth(0, 14, front - p.d);
      u.lv.value[i] = l;
      uD[i].set(p.x, p.z, p.r2, l);
      // each name appears exactly when its line in the list lights (Steps: from T1 to T2, evenly)
      const tk = T1 + ((T2 - T1) * net.rank[i]) / 6;
      u.lab.value[i] = F ? 1 : full || !wide ? 0 : smooth(tk - 0.007, tk + 0.005, rn) * labOut; // on narrow screens the list itself names them
    });
    const hl = full ? 1 : smooth(0.78, 0.86, rn);
    u.lv.value[HUB] = hl;
    u.hub.value = hl;
    uD[HUB].set(0, 0, 170, hl);
    // the boundary rises over the hub and every campus as the brain links them, and stays through Impact
    u.dome.value = full ? 1 : smooth(0.785, 0.9, rn);

    // FX: the town's names come up one after another as the camera comes down over it, and clear before the last words
    if (FX) for (let i = 0; i < 4; i++) u.labF.value[i] = inFac && !F ? smooth(0.745 + i * 0.01, 0.77 + i * 0.01, rf) * (1 - smooth(TALL0 ? 0.82 : 0.85, TALL0 ? 0.845 : 0.875, rf)) : 0;

    // markers: at the overview, until the camera pulls back
    hs.value = inImpact ? 1 - smooth(0.02, 0.06, ri) : smooth(0.86, 0.9, rn);
  });

  return (
    <group ref={root} visible={false}>
      <Sky k={u.sky} />
      <mesh geometry={terrain.geo} material={terrain.mat} frustumCulled={false} />
      {terrain.north && <mesh geometry={terrain.north} material={terrain.mat} frustumCulled={false} />}
      <mesh geometry={net.roads} material={roadMat} frustumCulled={false} renderOrder={2} />
      <mesh geometry={net.arcs} material={arcMat} frustumCulled={false} renderOrder={3} />
      <Facility parts={L.parts} mat={facMat} />
      <Hub level={u.hub} sink={u.sink} />
      {FX && <Forge level={u.hub} time={u.time} />}
      {FX && <City level={u.hub} time={u.time} mask={strandMat.uniforms.uMask} maskB={strandMat.uniforms.uMaskB} />}
      <Boundary k={u.dome} mask={strandMat.uniforms.uMask} maskB={strandMat.uniforms.uMaskB} />
      <mesh geometry={net.poolG} material={poolMat} frustumCulled={false} renderOrder={2} />
      <points geometry={net.lampG} material={lampMat} frustumCulled={false} renderOrder={6} />
      <points geometry={net.vapG} material={vapMat} frustumCulled={false} renderOrder={7} />
      <mesh geometry={net.strands} material={strandMat} frustumCulled={false} renderOrder={5} />
      <points geometry={net.spark} material={sparkMat} frustumCulled={false} renderOrder={6} />
      <Labels anchors={L.anchors} tex={atlas.tex} lab={u.lab} />
      {atlasF && <Labels anchors={anchorsF} tex={atlasF.tex} lab={u.labF} gain={0.95} />}
      <HotspotAnchors anchors={anchors} opacity={hs} world="network" />
    </group>
  );
}
