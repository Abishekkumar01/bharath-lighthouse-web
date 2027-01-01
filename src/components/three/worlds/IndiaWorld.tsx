'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { director, lerp, progressOf, smooth } from '../director';
import { assets, loadJSON } from '../assets';
import { HotspotAnchors } from '../hotspots';

/* ==================================================================
   02 · Bharat. Many departments, one nation.
   1  Six departments wait around the frame, each a small node with its
      name: Energy, Water, Agriculture, Health, Education and Citizen
      services. One after another each sends a slim stream of light
      threads on a soft arc over the sea or the hills; the stream fans
      a little in flight and gathers again where it touches the border,
      which flashes once as it lands.
   2  From every landing the light runs both ways along the border,
      so each department powers its own stretch, until the outline is closed: a thin engraved line whose
      weight breathes, bold in places, hairline or almost dark in others.
   3  Bengaluru ignites. From it a quiet network reaches every State
      capital (a minimum spanning tree, so no two links cross); each
      State's border lights as the framework reaches its capital.
   4  The nation dims, Karnataka powers up, and the camera descends to
      Bengaluru, where the Vidhana Soudha draws itself as a clean line
      blueprint. The camera rises to look straight down on it: the
      drawing becomes a plan, and the foundation chapter takes that
      plan and builds it.
   Map frame (public/data/india.json): x = (lon - 79.09)·cos22°,
   y = -(lat - 21.15), one unit = one degree of latitude. The map lies
   on the ground plane: world X = x, world Z = y (north is -Z).
   ================================================================== */

type P2 = [number, number];
type IndiaData = { frame: string; bbox: number[]; outline: P2[][]; states: { name: string; rings: P2[][] }[]; cities: Record<string, P2> };

const KX = Math.cos((22 * Math.PI) / 180);
const proj = (lon: number, lat: number): P2 => [(lon - 79.09) * KX, -(lat - 21.15)];
const BLR = proj(77.594, 12.972);
const Y_LINE = 0.02;

/** State and UT capitals (lon, lat). Punjab and Haryana share Chandigarh. Bengaluru is the root and is added separately. */
const CAPITALS: [string, number, number][] = [
  ['Amaravati', 80.52, 16.51], ['Itanagar', 93.62, 27.08], ['Dispur', 91.79, 26.14], ['Patna', 85.14, 25.59],
  ['Raipur', 81.63, 21.25], ['Panaji', 73.83, 15.49], ['Gandhinagar', 72.65, 23.22], ['Chandigarh', 76.78, 30.73],
  ['Shimla', 77.17, 31.1], ['Ranchi', 85.33, 23.34], ['Thiruvananthapuram', 76.94, 8.52], ['Bhopal', 77.41, 23.26],
  ['Mumbai', 72.88, 19.08], ['Imphal', 93.94, 24.82], ['Shillong', 91.89, 25.58], ['Aizawl', 92.72, 23.73],
  ['Kohima', 94.11, 25.67], ['Bhubaneswar', 85.82, 20.3], ['Jaipur', 75.79, 26.91], ['Gangtok', 88.61, 27.33],
  ['Chennai', 80.27, 13.08], ['Hyderabad', 78.49, 17.39], ['Agartala', 91.28, 23.83], ['Lucknow', 80.95, 26.85],
  ['Dehradun', 78.03, 30.32], ['Kolkata', 88.36, 22.57], ['New Delhi', 77.21, 28.61], ['Srinagar', 74.8, 34.08],
  ['Leh', 77.58, 34.15], ['Port Blair', 92.73, 11.62], ['Daman', 72.83, 20.4], ['Puducherry', 79.81, 11.93],
];

/** The departments that feed the nation. `at`: where the department waits (map units, inside the opening frame and
 *  clear of the text column on the left); `land`: where its stream touches the border (lon, lat); `t0`/`t1`: when the
 *  stream sets out and lands (r; the first two are already on their way when the chapter opens, so the screen is
 *  never empty); `n`: strands; `bow`: which way the arc leans; `label`: which side of the node the name sits.
 *  Sources and landings run round India in the same order, so no two streams cross. */
type Source = { name: string; at: P2; land: [number, number]; t0: number; t1: number; n: number; bow: number; label: 'right' | 'left' | 'top' | 'bottom' };
const SOURCES: Source[] = [
  { name: 'Energy', at: [7.5, -19], land: [79.6, 30.9], t0: -0.075, t1: 0.05, n: 8, bow: -0.08, label: 'left' }, // over the Himalaya to Uttarakhand
  { name: 'Water', at: [23, -18.5], land: [94.6, 27.8], t0: -0.05, t1: 0.075, n: 8, bow: 0.08, label: 'right' }, // to Arunachal
  { name: 'Agriculture', at: [37, 5], land: [86.0, 19.9], t0: -0.015, t1: 0.1, n: 9, bow: 0.06, label: 'top' }, // across the Bay to Odisha
  { name: 'Health', at: [26, 15.5], land: [80.29, 13.08], t0: 0.012, t1: 0.125, n: 8, bow: -0.07, label: 'right' }, // to Chennai
  { name: 'Education', at: [-5.5, 18.5], land: [77.54, 8.09], t0: 0.04, t1: 0.135, n: 7, bow: 0.12, label: 'right' }, // up to Kanyakumari
  { name: 'Citizen services', at: [-24, 13], land: [73.9, 15.4], t0: 0.06, t1: 0.165, n: 8, bow: -0.08, label: 'left' }, // to the Konkan coast
];
const OUTLINE_DONE = 0.24; // r by which the whole national border is powered
const NET0 = 0.335, NET1 = 0.555; // the network spreads from Bengaluru to every capital
const KA0 = 0.57, KA1 = 0.64; // Karnataka powers up
const SOUDHA0 = 0.69, SOUDHA1 = 0.9;
const S = 1.3; // scale of the Vidhana Soudha blueprint

/* ------------------------------------------------------------------
   Screen-space polyline: constant pixel width at any distance, exact
   anti-aliasing, a controlled glow, a drawing head and travelling
   sparks. Each vertex carries a weight (aW) that thins and dims the
   line, so a single border can be bold in one place and a hairline
   in the next. Segments that cross behind the lens are clipped.
   ------------------------------------------------------------------ */
const LINE_V = /* glsl */`
  attribute vec3 aPrev; attribute vec3 aNext; attribute float aSide; attribute float aArr; attribute float aU; attribute float aSeed; attribute float aT; attribute float aW;
  uniform vec2 uRes; uniform float uDpr; uniform float uHalf; uniform float uNear; uniform float uNearFade; uniform vec2 uOff;
  varying float vSide; varying float vArr; varying float vU; varying float vSeed; varying float vFade; varying float vT; varying float vW; varying vec2 vXZ;
  vec3 toNear(vec3 a, vec3 b, float nz){ return mix(a, b, clamp((nz - a.z) / (b.z - a.z), 0., 1.)); }
  void main(){
    vSide = aSide; vArr = aArr; vU = aU; vSeed = aSeed; vT = aT; vW = aW; vXZ = (modelMatrix * vec4(position, 1.)).xz - uOff;
    vec3 c = (modelViewMatrix * vec4(position, 1.)).xyz;
    vec3 p = (modelViewMatrix * vec4(aPrev, 1.)).xyz;
    vec3 n = (modelViewMatrix * vec4(aNext, 1.)).xyz;
    float nz = -uNear;
    vFade = smoothstep(uNear, uNear + uNearFade, -c.z);
    if (c.z > nz) { gl_Position = projectionMatrix * vec4(c, 1.); vFade = 0.; return; }
    if (p.z > nz) p = toNear(c, p, nz);
    if (n.z > nz) n = toNear(c, n, nz);
    vec4 cc = projectionMatrix * vec4(c, 1.), pc = projectionMatrix * vec4(p, 1.), nc = projectionMatrix * vec4(n, 1.);
    vec2 cs = cc.xy / cc.w * uRes, ps = pc.xy / pc.w * uRes, ns = nc.xy / nc.w * uRes;
    vec2 d1 = cs - ps, d2 = ns - cs; float l1 = length(d1), l2 = length(d2);
    vec2 dir = vec2(1., 0.);
    // smooth joins average both segments; sharp ones take the outgoing segment (no spikes)
    if (l1 > 1e-4 && l2 > 1e-4) { vec2 a = d1 / l1, b = d2 / l2; dir = dot(a, b) > .2 ? normalize(a + b) : b; }
    else if (l2 > 1e-4) dir = d2 / l2; else if (l1 > 1e-4) dir = d1 / l1;
    vec2 off = vec2(-dir.y, dir.x) * aSide * uHalf * uDpr * 2. / uRes;
    gl_Position = cc + vec4(off * cc.w, 0., 0.);
  }`;
const LINE_F = /* glsl */`
  uniform float uR; uniform float uTime; uniform float uHalf; uniform float uCore; uniform float uGlow; uniform float uGlowK;
  uniform float uAlpha; uniform float uBase; uniform float uFeather; uniform float uHead; uniform float uHeadLen;
  uniform float uPulse; uniform float uPulseK; uniform float uPulseSpeed; uniform float uPulseSharp; uniform vec3 uColor; uniform vec3 uHot;
  uniform vec3 uHole; uniform float uEndFade; uniform float uWMin; uniform float uBMin; uniform float uDpr; uniform float uDrain;
  varying float vSide; varying float vArr; varying float vU; varying float vSeed; varying float vFade; varying float vT; varying float vW; varying vec2 vXZ;
  void main(){
    float lit = smoothstep(vArr, vArr + uFeather, uR);
    // lines step aside around the blueprint
    lit *= uHole.z > 0. ? smoothstep(uHole.z * .55, uHole.z, length(vXZ - uHole.xy)) : 1.;
    lit *= uEndFade > 0. ? smoothstep(0., uEndFade, 1. - vT) : 1.;
    // a delivered stream drains from its source end once its light has passed, leaving a faint trace
    lit *= uDrain > 0. ? 1. - smoothstep(vArr + uDrain, vArr + uDrain + .07, uR) * .86 : 1.;
    if (lit <= 0. || uAlpha <= 0.) discard;
    float w = clamp(vW, 0., 1.);
    float d = abs(vSide) * uHalf * uDpr;                 // distance from the centre line, device px
    float aa = max(fwidth(d), 1e-3);
    float coreW = uCore * uDpr * mix(uWMin, 1., w);
    float core = clamp((coreW - d) / aa + .5, 0., 1.) * min(1., coreW + .35);
    float gs = uGlow * uDpr * mix(.55, 1., w);
    float glow = exp(-d * d / (gs * gs)) * uGlowK;
    float head = uHead * exp(-max(uR - vArr, 0.) / uHeadLen);
    float ph = fract(vU * uPulseK - uTime * uPulseSpeed + vSeed * 7.31);
    float pulse = uPulse * smoothstep(0., .015, ph) * pow(1. - ph, uPulseSharp);
    float k = (uBase * mix(uBMin, 1., w) + head * 2.2 + pulse) * lit * vFade * uAlpha;
    vec3 col = mix(uColor, uHot, clamp(head * .8 + pulse * .6, 0., 1.));
    // kept at or under ~1.2: the bloom composites with a screen blend, which turns values far above 1 into black
    gl_FragColor = vec4(min(col * (core + glow) * k, vec3(1.2)), 1.);
  }`;

type Strip = { pts: THREE.Vector3[]; arr: number[]; seed?: number; closed?: boolean; w?: number | number[] };
function lineGeometry(strips: Strip[]) {
  let nv = 0, ni = 0;
  for (const s of strips) { const n = s.pts.length + (s.closed ? 1 : 0); nv += n * 2; ni += (n - 1) * 6; }
  const pos = new Float32Array(nv * 3), prev = new Float32Array(nv * 3), next = new Float32Array(nv * 3);
  const side = new Float32Array(nv), arr = new Float32Array(nv), uu = new Float32Array(nv), sd = new Float32Array(nv), tt = new Float32Array(nv), ww = new Float32Array(nv);
  const idx = new Uint32Array(ni);
  let v = 0, k = 0;
  for (const s of strips) {
    const P = s.closed ? [...s.pts, s.pts[0]] : s.pts;
    const A = s.closed ? [...s.arr, s.arr[0]] : s.arr;
    const W = typeof s.w === 'number' || s.w === undefined ? null : s.closed ? [...s.w, s.w[0]] : s.w;
    const wc = typeof s.w === 'number' ? s.w : 1;
    const n = P.length, base = v; let len = 0;
    let total = 0; for (let i = 1; i < n; i++) total += P[i].distanceTo(P[i - 1]);
    for (let i = 0; i < n; i++) {
      if (i > 0) len += P[i].distanceTo(P[i - 1]);
      const pp = i > 0 ? P[i - 1] : s.closed ? P[n - 2] : P[i];
      const nn = i < n - 1 ? P[i + 1] : s.closed ? P[1] : P[i];
      for (const sg of [-1, 1]) {
        pos[v * 3] = P[i].x; pos[v * 3 + 1] = P[i].y; pos[v * 3 + 2] = P[i].z;
        prev[v * 3] = pp.x; prev[v * 3 + 1] = pp.y; prev[v * 3 + 2] = pp.z;
        next[v * 3] = nn.x; next[v * 3 + 1] = nn.y; next[v * 3 + 2] = nn.z;
        side[v] = sg; arr[v] = A[i]; uu[v] = len; sd[v] = s.seed ?? 0; tt[v] = total > 0 ? len / total : 0; ww[v] = W ? W[i] : wc; v++;
      }
      if (i < n - 1) { const q = base + i * 2; idx[k++] = q; idx[k++] = q + 1; idx[k++] = q + 2; idx[k++] = q + 1; idx[k++] = q + 3; idx[k++] = q + 2; }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aPrev', new THREE.BufferAttribute(prev, 3));
  g.setAttribute('aNext', new THREE.BufferAttribute(next, 3));
  g.setAttribute('aSide', new THREE.BufferAttribute(side, 1));
  g.setAttribute('aArr', new THREE.BufferAttribute(arr, 1));
  g.setAttribute('aU', new THREE.BufferAttribute(uu, 1));
  g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1));
  g.setAttribute('aT', new THREE.BufferAttribute(tt, 1));
  g.setAttribute('aW', new THREE.BufferAttribute(ww, 1));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  return g;
}

/** Uniforms every material in this world shares: one update per frame. */
const shared = {
  uR: { value: 0 }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uDpr: { value: 1 },
  /** x, z, radius of the clearing around the blueprint (radius 0 = none) */
  uHole: { value: new THREE.Vector3(0, 0, 0) },
  /** where the map is shifted to on tall screens (world x, z), so shaders can work in map coordinates */
  uOff: { value: new THREE.Vector2(0, 0) },
};
const lin = (hex: string, k = 1) => new THREE.Color(hex).multiplyScalar(k);
/** Additive light that leaves the target's alpha alone. Three's AdditiveBlending also adds alpha, and the
 *  accumulated alpha (far above 1 where lines overlap) makes the bloom's screen blend overshoot into black
 *  blotches around every bright line: the "dark halo". Colour adds, alpha is kept. */
const ADD = {
  transparent: true, depthWrite: false, depthTest: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
} as const;
/** Lines composite by maximum, not by sum: where a line bends back on itself, crosses another or a bundle
 *  converges, the screen-space quads overlap, and a sum would flare into bright beads (and, past the bloom's
 *  screen blend, into dark blotches). The maximum keeps every line exactly as bright as it was drawn. */
const MAXB = {
  transparent: true, depthWrite: false, depthTest: false,
  blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendEquationAlpha: THREE.MaxEquation,
  blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
} as const;

type LineOpts = {
  core: number; glow: number; glowK?: number; base: number; head?: number; headLen?: number; feather?: number;
  pulse?: number; pulseK?: number; pulseSpeed?: number; pulseSharp?: number; color: THREE.Color; hot?: THREE.Color;
  nearFade?: number; hole?: boolean; endFade?: number; wMin?: number; bMin?: number; drain?: number;
};
function lineMaterial(o: LineOpts) {
  return new THREE.ShaderMaterial({
    vertexShader: LINE_V, fragmentShader: LINE_F,
    // the quads are built in screen space, so their winding flips with direction: never cull them
    ...MAXB, side: THREE.DoubleSide,
    uniforms: {
      ...shared,
      uHalf: { value: o.core + o.glow * 2.6 + 1.2 }, uCore: { value: o.core }, uGlow: { value: o.glow }, uGlowK: { value: o.glowK ?? 0.3 },
      uAlpha: { value: 1 }, uBase: { value: o.base }, uFeather: { value: o.feather ?? 0.01 }, uHead: { value: o.head ?? 0 }, uHeadLen: { value: o.headLen ?? 0.01 },
      uPulse: { value: o.pulse ?? 0 }, uPulseK: { value: o.pulseK ?? 0.2 }, uPulseSpeed: { value: o.pulseSpeed ?? 0.3 }, uPulseSharp: { value: o.pulseSharp ?? 9 },
      uColor: { value: o.color }, uHot: { value: o.hot ?? lin('#dbe9ff', 1.15) },
      uNear: { value: 0.1 }, uNearFade: { value: o.nearFade ?? 0.5 },
      uHole: o.hole ? shared.uHole : { value: new THREE.Vector3(0, 0, 0) }, uEndFade: { value: o.endFade ?? 0 },
      uWMin: { value: o.wMin ?? 1 }, uBMin: { value: o.bMin ?? 1 }, uDrain: { value: o.drain ?? 0 },
    },
  });
}

/* ---------- ground: ocean graticule and the land ---------- */
const GROUND_V = /* glsl */`varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const GRID_FN = /* glsl */`
  float gridLine(float g, float wpx){
    float fw = max(fwidth(g), 1e-5);
    float d = abs(fract(g - .5) - .5) / fw;
    return (1. - clamp(d / wpx, 0., 1.)) * (1. - smoothstep(.08, .3, fw));
  }`;
const OCEAN_F = /* glsl */`
  uniform float uO; uniform float uPow; uniform sampler2D uAura; uniform vec4 uBox; uniform vec2 uOff;
  varying vec3 vW;
  ${GRID_FN}
  void main(){
    vec2 p = vW.xz - uOff;
    float lon = p.x / ${KX.toFixed(6)} + 79.09, lat = 21.15 - p.y;
    float g5 = max(gridLine(lon / 5., 1.), gridLine(lat / 5., 1.));
    float g1 = max(gridLine(lon, .7), gridLine(lat, .7));
    float fall = exp(-length(p - vec2(3., 1.)) * .04);
    vec2 uv = (p - uBox.xy) / uBox.zw;
    float inBox = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
    float aura = texture2D(uAura, clamp(uv, 0., 1.)).r * inBox;
    vec3 bg = vec3(.0012, .0015, .0021);
    vec3 col = bg + vec3(.03, .07, .2) * (g5 * .5 + g1 * .13) * fall * uO;
    col += vec3(.02, .06, .22) * aura * uPow * .55;
    col = mix(col, bg, smoothstep(70., 170., length(vW - cameraPosition)));
    gl_FragColor = vec4(col, 1.);
  }`;
const LAND_F = /* glsl */`
  uniform float uO; uniform float uPow; uniform float uDim; uniform sampler2D uAura; uniform vec4 uBox; uniform vec2 uOff;
  varying vec3 vW;
  ${GRID_FN}
  void main(){
    vec2 p = vW.xz - uOff;
    float lon = p.x / ${KX.toFixed(6)} + 79.09, lat = 21.15 - p.y;
    float g1 = max(gridLine(lon, .7), gridLine(lat, .7));
    float g5 = max(gridLine(lon / 5., 1.), gridLine(lat / 5., 1.));
    vec2 uv = clamp((p - uBox.xy) / uBox.zw, 0., 1.);
    float aura = texture2D(uAura, uv).r;
    float fall = exp(-length(p - vec2(3., 1.)) * .04);
    // before it is powered the land reads exactly like the sea (no dark silhouette); once powered it lifts a touch
    vec3 sea = vec3(.0012, .0015, .0021) + vec3(.03, .07, .2) * (g5 * .5 + g1 * .13) * fall;
    vec3 lit = vec3(.0036, .0046, .0068) + vec3(.03, .075, .22) * (g1 * .15 + g5 * .3) + vec3(.012, .035, .12) * aura;
    vec3 col = mix(sea, lit, uPow);
    col *= mix(1., .5, uDim);
    gl_FragColor = vec4(col * uO, 1.);
  }`;
const KA_F = /* glsl */`
  uniform float uO; uniform vec2 uC; uniform vec2 uOff;
  varying vec3 vW;
  ${GRID_FN}
  void main(){
    vec2 p = vW.xz - uOff;
    float g = max(gridLine(p.x * 5., .6), gridLine(p.y * 5., .6));
    float gM = max(gridLine(p.x, .9), gridLine(p.y, .9));
    float r = length(p - uC);
    float glow = exp(-r * 1.1);
    float k = (g * .07 + gM * .14) * (.15 + glow);
    vec3 col = vec3(.07, .18, .6) * k * uO;
    gl_FragColor = vec4(min(col, vec3(2.)), 1.);
  }`;

/* ---------- light wall: the border lifted a little into the air, even and calm ---------- */
const CURTAIN_V = /* glsl */`attribute float aArr; attribute float aV; varying float vArr; varying float vV;
  void main(){ vArr = aArr; vV = aV; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const CURTAIN_F = /* glsl */`uniform float uR; uniform float uO; varying float vArr; varying float vV;
  void main(){
    float lit = smoothstep(vArr + .01, vArr + .06, uR);
    float h = 1. - vV;
    float a = h * h * h * .32 * lit * uO;
    gl_FragColor = vec4(vec3(.09, .26, .9) * a, 1.);
  }`;

/* ---------- capitals: a crisp node (screen-space) and one ripple on the ground when the network reaches it ---------- */
const BEACON_V = /* glsl */`
  attribute vec3 aPos; attribute float aIgn; attribute float aSize; attribute float aSeed;
  uniform vec2 uRes; uniform float uDpr; uniform float uPx; uniform vec3 uHole;
  varying vec2 vQ; varying float vIgn; varying float vSeed; varying float vSize;
  void main(){
    vQ = position.xy * 2.; vIgn = aIgn; vSeed = aSeed; vSize = aSize;
    vec4 cc = projectionMatrix * modelViewMatrix * vec4(aPos, 1.);
    bool hole = uHole.z > 0. && length(aPos.xz - uHole.xy) < uHole.z * .8;
    if (cc.w <= 0. || hole) { gl_Position = vec4(0., 0., 2., 1.); return; }
    gl_Position = cc + vec4(vQ * uPx * aSize * uDpr * 2. / uRes * cc.w, 0., 0.);
  }`;
const BEACON_F = /* glsl */`
  uniform float uR; uniform float uTime; uniform float uO; uniform float uPx; uniform float uDpr;
  varying vec2 vQ; varying float vIgn; varying float vSeed; varying float vSize;
  void main(){
    float lit = smoothstep(vIgn, vIgn + .006, uR);
    if (lit <= 0.) discard;
    float px = uPx * vSize * uDpr;             // quad half-size in device px
    float d = length(vQ) * px;                 // distance from the node centre, device px
    float aa = 1.;
    float core = clamp((1.7 * uDpr - d) / aa + .5, 0., 1.);
    float ring = clamp(1. - abs(d - 5.2 * uDpr * vSize) / (.7 * uDpr), 0., 1.) * .55;
    float glow = exp(-d * d / (16. * uDpr * uDpr)) * .35;
    float since = max(uR - vIgn, 0.);
    float flash = exp(-since / .012);
    float burst = clamp(1. - abs(d - mix(4., px * .95, clamp(since / .02, 0., 1.))) / (.8 * uDpr), 0., 1.) * flash;
    float tw = .88 + .12 * sin(uTime * 1.6 + vSeed * 40.);
    // a department's landing on the border (size < .95) flashes once and lets the border carry on; capitals stay lit
    float stay = vSize < .95 ? flash : 1.;
    float k = ((core * 1.5 + ring * tw + glow) * stay + glow * flash * 1.5 + burst * .9) * lit * uO;
    gl_FragColor = vec4(min(vec3(.55, .78, 1.3) * k, vec3(1.2)), 1.);
  }`;
const RIPPLE_V = /* glsl */`
  attribute vec3 aPos; attribute float aIgn; attribute float aSize; attribute float aSeed;
  uniform float uRad; uniform vec3 uHole;
  varying vec2 vQ; varying float vIgn; varying float vSeed; varying float vLoop;
  void main(){
    vQ = position.xy * 2.; vIgn = aIgn; vSeed = aSeed; vLoop = step(1.1, aSize);
    if (uHole.z > 0. && length(aPos.xz - uHole.xy) < uHole.z * .8) { gl_Position = vec4(0., 0., 2., 1.); return; }
    vec3 w = aPos + vec3(vQ.x, 0., -vQ.y) * uRad * mix(1., 1.5, vLoop);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(w, 1.);
  }`;
const RIPPLE_F = /* glsl */`
  uniform float uR; uniform float uTime; uniform float uO;
  varying vec2 vQ; varying float vIgn; varying float vSeed; varying float vLoop;
  void main(){
    float lit = smoothstep(vIgn, vIgn + .004, uR);
    if (lit <= 0.) discard;
    float d = length(vQ); float fw = max(fwidth(d), 1e-4);
    float k = 0.;
    if (vLoop > .5) {
      // Bengaluru keeps breathing: two slow rings
      for (int i = 0; i < 2; i++) {
        float ph = fract(uTime * .22 + float(i) * .5);
        k += (1. - smoothstep(fw * .5, fw * 1.6, abs(d - ph))) * (1. - ph) * (1. - ph) * smoothstep(0., .1, ph);
      }
    } else {
      // every other capital: a single ring when the network arrives
      float ph = clamp((uR - vIgn) / .04, 0., 1.);
      k = (1. - smoothstep(fw * .5, fw * 1.6, abs(d - ph))) * (1. - ph) * (1. - ph) * step(ph, .999);
    }
    k *= uO * (1. - smoothstep(.9, 1., d));
    gl_FragColor = vec4(vec3(.3, .58, 1.2) * k * .8, 1.);
  }`;

/* ---------- the departments: a small node that waits, sends its stream, and then lets go; its name beside it ---------- */
const NODE_V = /* glsl */`
  attribute vec3 aPos; attribute vec2 aWin; attribute float aSeed;
  uniform vec2 uRes; uniform float uDpr; uniform float uPx;
  varying vec2 vQ; varying vec2 vWin; varying float vSeed;
  void main(){
    vQ = position.xy * 2.; vWin = aWin; vSeed = aSeed;
    vec4 cc = projectionMatrix * modelViewMatrix * vec4(aPos, 1.);
    if (cc.w <= 0.) { gl_Position = vec4(0., 0., 2., 1.); return; }
    gl_Position = cc + vec4(vQ * uPx * uDpr * 2. / uRes * cc.w, 0., 0.);
  }`;
const NODE_F = /* glsl */`
  uniform float uR; uniform float uTime; uniform float uO; uniform float uPx; uniform float uDpr;
  varying vec2 vQ; varying vec2 vWin; varying float vSeed;
  void main(){
    // vWin.x: the stream sets out; vWin.y: the node lets go
    float on = smoothstep(vWin.x - .07, vWin.x - .045, uR) * (1. - smoothstep(vWin.y, vWin.y + .035, uR));
    if (on <= 0.) discard;
    float d = length(vQ) * uPx * uDpr;
    float core = clamp((1.6 * uDpr - d) + .5, 0., 1.);
    float ring = clamp(1. - abs(d - 5. * uDpr) / (.65 * uDpr), 0., 1.) * .5;
    float glow = exp(-d * d / (20. * uDpr * uDpr)) * .3;
    // waiting: a slow breath; setting out: one ring opens outward
    float wait = 1. - smoothstep(vWin.x - .01, vWin.x + .01, uR);
    float br = .8 + .2 * sin(uTime * 2.2 + vSeed * 30.) * wait;
    float since = uR - vWin.x;
    float send = since > 0. ? exp(-since / .014) : 0.;
    float burst = clamp(1. - abs(d - mix(5., uPx * .95, clamp(since / .022, 0., 1.)) * uDpr) / (.8 * uDpr), 0., 1.) * send;
    float k = ((core * 1.4 + ring + glow) * br + glow * send * 1.4 + burst * .8) * on * uO;
    gl_FragColor = vec4(min(vec3(.55, .78, 1.3) * k, vec3(1.2)), 1.);
  }`;
const LABEL_V = /* glsl */`
  attribute vec3 aPos; attribute vec4 aRect; attribute vec2 aSz; attribute vec2 aOff; attribute vec2 aWin;
  uniform vec2 uRes; uniform float uDpr; uniform float uR;
  varying vec2 vUv; varying float vA;
  void main(){
    float a = smoothstep(aWin.x, aWin.x + .025, uR) * (1. - smoothstep(aWin.y, aWin.y + .03, uR));
    vA = a;
    vec4 cc = projectionMatrix * modelViewMatrix * vec4(aPos, 1.);
    if (cc.w <= 0. || a <= 0.) { gl_Position = vec4(0., 0., 2., 1.); return; }
    // a name that would run off the edge of the screen steps out instead of being cut
    vec2 c0 = cc.xy / cc.w + aOff * uDpr * 2. / uRes, hs = aSz * .5 * uDpr * 2. / uRes;
    vA *= 1. - smoothstep(.95, .99, max(abs(c0.x) + hs.x, abs(c0.y) + hs.y));
    vec2 q = position.xy;
    vUv = mix(aRect.xy, aRect.zw, q + .5);
    // the name settles into place as it appears
    vec2 px = (aOff + q * aSz + vec2(0., (1. - a) * -5.)) * uDpr;
    gl_Position = cc + vec4(px * 2. / uRes * cc.w, 0., 0.);
  }`;
const LABEL_F = /* glsl */`
  uniform sampler2D uAtlas; uniform float uO; uniform vec3 uColor;
  varying vec2 vUv; varying float vA;
  void main(){
    float k = texture2D(uAtlas, vUv).a * vA * uO;
    if (k <= .002) discard;
    gl_FragColor = vec4(uColor * k, 1.);
  }`;

/** Department names as one small texture, drawn in the site's own type. Returns each name's rectangle in the atlas
 *  and its size in CSS px. Redrawn once the web fonts are ready, so the names never show in a fallback face. */
const LBL = { scale: 2, size: 13.5, h: 20, pad: 6 };
function drawLabels(cv: HTMLCanvasElement, names: string[]) {
  const ctx = cv.getContext('2d')!;
  const fam = getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif';
  const font = `500 ${LBL.size * LBL.scale}px ${fam}`;
  ctx.font = font;
  const rowH = LBL.h * LBL.scale;
  const widths = names.map((nm) => Math.ceil(ctx.measureText(nm).width / LBL.scale) + LBL.pad * 2);
  const W = 512, H = Math.max(64, 2 ** Math.ceil(Math.log2(rowH * names.length)));
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  ctx.clearRect(0, 0, W, H);
  ctx.font = font; ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle';
  try { (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${0.25 * LBL.scale}px`; } catch { /* older browsers */ }
  return names.map((nm, i) => {
    const y0 = i * rowH;
    ctx.fillText(nm, LBL.pad * LBL.scale, y0 + rowH / 2);
    const w = widths[i];
    // flipY: the canvas top row is v = 1
    return { rect: [0, 1 - (y0 + rowH) / H, (w * LBL.scale) / W, 1 - y0 / H] as [number, number, number, number], w, h: LBL.h };
  });
}

/* ---------- radiance rings around the blueprint: they fill as it builds, like a loader ---------- */
const HALO_V = /* glsl */`varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const HALO_F = /* glsl */`
  uniform float uO; uniform float uBuild; uniform float uS;
  varying vec2 vP;
  float ring(float r, float R, float w){ float fw = max(fwidth(r), 1e-5); return 1. - smoothstep(w * fw, (w + 1.2) * fw, abs(r - R)); }
  void main(){
    vec2 p = vP / uS; float r = length(p); float a = atan(p.x, -p.y) / 6.2831853 + .5;
    float k = 0.;
    // a hairline progress ring that closes as the drawing completes, over a faint full ring
    k += ring(r, .5, .2) * (.1 + step(a, uBuild) * .55);
    // fine survey ticks, only where the progress has reached
    float fwt = fwidth(a * 96.);
    float tick = (1. - smoothstep(.06, .06 + fwt, abs(fract(a * 96.) - .5))) * step(.53, r) * step(r, .555) * step(a, uBuild);
    k += tick * .1 * (1. - smoothstep(.3, .8, fwt));
    k += ring(r, .62, .15) * .08;
    k *= uO * (1. - smoothstep(.66, .7, r));
    gl_FragColor = vec4(vec3(.32, .6, 1.25) * k, 1.);
  }`;

/* ---------- geometry builders ---------- */
const v3 = (p: P2, y = Y_LINE) => new THREE.Vector3(p[0], y, p[1]);
const dist2 = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function dedupe(r: P2[]) { return r.filter((p, i) => i === 0 || dist2(p, r[i - 1]) > 1e-6); }
/** A closed ring resampled at an even spacing, then relaxed: survey zig-zags, creeks and delta channels
 *  narrower than about 2·step·√passes melt away, so the line reads as one clean engraved stroke. */
function smoothRing(r: P2[], step: number, passes: number) {
  const out: P2[] = []; let carry = 0;
  for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length], L = dist2(a, b);
    let t = carry;
    while (t < L) { out.push([a[0] + ((b[0] - a[0]) * t) / L, a[1] + ((b[1] - a[1]) * t) / L]); t += step; }
    carry = t - L;
  }
  let a = out.length > 3 ? out : r;
  for (let k = 0; k < passes; k++) a = a.map((p, i) => { const l = a[(i - 1 + a.length) % a.length], n = a[(i + 1) % a.length]; return [(l[0] + 2 * p[0] + n[0]) / 4, (l[1] + 2 * p[1] + n[1]) / 4] as P2; });
  return a;
}
const perimeter = (r: P2[]) => r.reduce((s, p, i) => s + dist2(p, r[(i + 1) % r.length]), 0);
function nearestIdx(pts: P2[], q: P2) { let bi = 0, bd = Infinity; pts.forEach((p, i) => { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; if (d < bd) { bd = d; bi = i; } }); return bi; }
function inside(ring: P2[], q: P2) {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < ((b[0] - a[0]) * (q[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
/** a deterministic hash in [0,1) */
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** Arrival time (in r) of the light at every vertex of a closed loop, spreading both ways from several sources. */
function spreadTimes(loop: P2[], sources: { i: number; t: number }[], tEnd: number) {
  const s: number[] = [0];
  for (let i = 1; i < loop.length; i++) s[i] = s[i - 1] + dist2(loop[i], loop[i - 1]);
  const P = s[s.length - 1] + dist2(loop[loop.length - 1], loop[0]);
  const at = (speed: number) => loop.map((_, i) => {
    let m = Infinity;
    for (const src of sources) { const d = Math.abs(s[i] - s[src.i]); m = Math.min(m, src.t + Math.min(d, P - d) / speed); }
    return m;
  });
  let lo = 1e-3, hi = 1e5;
  for (let it = 0; it < 48; it++) { const mid = Math.sqrt(lo * hi); if (Math.max(...at(mid)) > tEnd) lo = mid; else hi = mid; }
  return at(hi);
}
/** The weight of an engraved line along its length: slow swells between bold, fine and nearly dark. */
function weights(loop: P2[], seed: number, closed = true) {
  const out: number[] = []; let s = 0;
  for (let i = 0; i < loop.length; i++) {
    if (i) s += dist2(loop[i], loop[i - 1]);
    const n = 0.5 * Math.sin(s * 0.23 + seed) + 0.3 * Math.sin(s * 0.61 + seed * 2.3) + 0.2 * Math.sin(s * 1.47 + seed * 4.1);
    out.push(Math.pow(Math.min(1, Math.max(0, 0.52 + 0.62 * n)), 1.25));
  }
  if (closed && loop.length > 8) {
    // blend the seam so the loop has no step where it closes
    for (let k = 0; k < 6; k++) { const t = k / 6; out[out.length - 1 - k] = out[out.length - 1 - k] * t + out[0] * (1 - t); }
  }
  return out;
}

function bezier(a: P2, b: P2, c: P2, d: P2, n: number) {
  const out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]);
  }
  return out;
}
/** arrival along a strip proportional to its length */
function drawTimes(pts: THREE.Vector3[], t0: number, t1: number) {
  const s = [0]; for (let i = 1; i < pts.length; i++) s[i] = s[i - 1] + pts[i].distanceTo(pts[i - 1]);
  const L = s[s.length - 1] || 1;
  return s.map((x) => t0 + (t1 - t0) * (x / L));
}

/** One department's stream: a few hair-thin strands that leave its node together, fan a little in flight (each
 *  with its own brightness and a slow ripple) and gather again exactly where the stream meets the border. */
function bundleStrips(main: P2[], centre: P2, b: Source, k: number, step: number): { strips: Strip[]; landing: number } {
  const n = main.length;
  const i = nearestIdx(main, proj(...b.land));
  const L = main[i];
  // outward normal of the border at the landing (measured over ±1.2° of shore), so the stream arrives square to it
  const off = Math.max(2, Math.round(1.2 / step));
  const a = main[(i - off + n) % n], c = main[(i + off) % n];
  let nx = -(c[1] - a[1]), nz = c[0] - a[0];
  const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
  if (nx * (L[0] - centre[0]) + nz * (L[1] - centre[1]) < 0) { nx = -nx; nz = -nz; }
  const O = b.at; const D = dist2(O, L);
  const dx = (L[0] - O[0]) / D, dz = (L[1] - O[1]) / D;
  // leave the node leaning a little to one side: a soft arc, never a ruled line
  const C1: P2 = [O[0] + (L[0] - O[0]) * 0.36 - dz * D * b.bow, O[1] + (L[1] - O[1]) * 0.36 + dx * D * b.bow];
  // arrive along a blend of the border normal and the incoming direction, so no stream hooks round to land
  let ax = nx * 0.6 - dx * 0.4, az = nz * 0.6 - dz * 0.4; const al = Math.hypot(ax, az) || 1; ax /= al; az /= al;
  const C2: P2 = [L[0] + ax * D * 0.26, L[1] + az * D * 0.26];
  const N = 180;
  const base = bezier(O, C1, C2, L, N);
  const spread = 0.16 + D * 0.011, lift = D * 0.01;
  const strips: Strip[] = [];
  for (let s = 0; s < b.n; s++) {
    const u = (s / (b.n - 1)) * 2 - 1 + (hash(k * 31 + s) - 0.5) * (1.1 / b.n);
    const phase = k * 1.7 + hash(k * 7 + s * 3) * 6.28;
    // every strand its own brightness: a few bright ones, most fine and faint
    const wS = (0.32 + 0.68 * Math.pow(hash(k * 19 + s * 23), 1.5)) * (1 - Math.abs(u) * 0.3);
    const W: number[] = [];
    const pts = base.map((p, j) => {
      const t = j / N;
      const q = base[Math.min(N, j + 1)], o = base[Math.max(0, j - 1)];
      let tx = q[0] - o[0], tz = q[1] - o[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      // a slim, even fibre: it opens quickly from the node, stays nearly parallel, and gathers at the border
      const env = Math.min(1, Math.sin(Math.PI * t) * 2.2);
      const w = spread * env;
      const lat = u * w * (0.85 + 0.15 * Math.cos(t * 5 + k)) + w * 0.12 * Math.sin(t * 7 + phase);
      const h = lift * Math.sin(Math.PI * t) + Math.abs(u) * w * 0.04;
      // the strands come out of the node softly and land at full strength
      W.push(wS * (0.3 + 0.7 * smooth(0, 0.1, t)));
      return new THREE.Vector3(p[0] - tz * lat, Y_LINE + h, p[1] + tx * lat);
    });
    const j0 = (hash(k * 13 + s * 5) - 0.5) * 0.012, j1 = (hash(k * 17 + s * 11) - 0.5) * 0.008;
    strips.push({ pts, arr: drawTimes(pts, b.t0 + j0, b.t1 + j1), seed: hash(k * 3 + s * 29), w: W });
  }
  return { strips, landing: i };
}

function soudhaStrips(cx: number, cz: number): Strip[] {
  const out: Strip[] = [];
  const P = (x: number, y: number, z: number) => new THREE.Vector3(cx + x * S, Y_LINE + y * S, cz + z * S);
  const span = SOUDHA1 - SOUDHA0;
  const T = (a: number) => SOUDHA0 + span * a;
  const add = (pts: THREE.Vector3[], a0: number, a1: number, closed = false, w = 1) => {
    const arr = drawTimes(closed ? [...pts, pts[0]] : pts, T(a0), T(a1));
    out.push({ pts, arr: closed ? arr.slice(0, -1) : arr, closed, w });
  };
  const rect = (x0: number, x1: number, z0: number, z1: number, y: number, a0: number, a1: number, w = 1) => add([P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)], a0, a1, true, w);
  const seg = (a: [number, number, number], b: [number, number, number], a0: number, a1: number, w = 0.7) => add([P(...a), P(...b)], a0, a1, false, w);
  const circle = (x: number, y: number, z: number, r: number, a0: number, a1: number, n = 48, w = 0.8) => add(Array.from({ length: n }, (_, i) => P(x + Math.cos((i / n) * Math.PI * 2) * r, y, z + Math.sin((i / n) * Math.PI * 2) * r)), a0, a1, true, w);
  const dome = (x: number, y: number, z: number, r: number, hk: number, a0: number, a1: number, meridians: number, lats: number[]) => {
    for (let m = 0; m < meridians; m++) {
      const ang = (m / meridians) * Math.PI * 2; const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 16; i++) { const th = (i / 16) * Math.PI * 0.5; pts.push(P(x + Math.cos(ang) * Math.cos(th) * r, y + Math.sin(th) * r * hk, z + Math.sin(ang) * Math.cos(th) * r)); }
      add(pts, a0 + (a1 - a0) * 0.1 * (m / meridians), a1, false, 0.6);
    }
    lats.forEach((th, i) => circle(x, y + Math.sin(th) * r * hk, z, Math.cos(th) * r, a0 + (a1 - a0) * (0.3 + i * 0.15), a1, 40, 0.55));
  };
  // plinth and the grand steps (the building faces the camera, +z)
  rect(-0.4, 0.4, -0.22, 0.22, 0, 0, 0.08, 1);
  rect(-0.4, 0.4, -0.22, 0.22, 0.022, 0.04, 0.12, 0.8);
  for (const [x, z] of [[-0.4, -0.22], [0.4, -0.22], [0.4, 0.22], [-0.4, 0.22]]) seg([x, 0, z], [x, 0.022, z], 0.04, 0.08);
  for (let i = 0; i < 6; i++) { const z = 0.24 + i * 0.016, y = 0.022 - i * 0.0037; seg([-0.1 - i * 0.006, y, z], [0.1 + i * 0.006, y, z], 0.06 + i * 0.008, 0.11 + i * 0.008, 0.55); }
  // main block
  rect(-0.35, 0.35, -0.17, 0.17, 0.022, 0.1, 0.18, 0.9);
  for (const [x, z] of [[-0.35, -0.17], [0.35, -0.17], [0.35, 0.17], [-0.35, 0.17]]) seg([x, 0.022, z], [x, 0.125, z], 0.14, 0.24, 0.9);
  rect(-0.35, 0.35, -0.17, 0.17, 0.125, 0.24, 0.32, 0.9);
  rect(-0.36, 0.36, -0.18, 0.18, 0.132, 0.28, 0.35, 0.7);
  // floors and bays on the front and the sides
  for (const y of [0.056, 0.09]) { seg([-0.35, y, 0.17], [-0.12, y, 0.17], 0.2, 0.28, 0.45); seg([0.12, y, 0.17], [0.35, y, 0.17], 0.2, 0.28, 0.45); seg([0.35, y, 0.17], [0.35, y, -0.17], 0.22, 0.3, 0.45); seg([-0.35, y, 0.17], [-0.35, y, -0.17], 0.22, 0.3, 0.45); }
  for (let i = 0; i <= 6; i++) { const x = 0.12 + i * (0.23 / 6); const a = 0.18 + i * 0.012; seg([x, 0.022, 0.17], [x, 0.125, 0.17], a, a + 0.06, 0.4); seg([-x, 0.022, 0.17], [-x, 0.125, 0.17], a, a + 0.06, 0.4); }
  for (let i = 1; i < 6; i++) { const z = -0.17 + i * (0.34 / 6); const a = 0.2 + i * 0.01; seg([0.35, 0.022, z], [0.35, 0.125, z], a, a + 0.06, 0.4); seg([-0.35, 0.022, z], [-0.35, 0.125, z], a, a + 0.06, 0.4); }
  // the portico: twelve columns under a deep entablature
  rect(-0.125, 0.125, 0.17, 0.235, 0.022, 0.26, 0.32, 0.8);
  for (let i = 0; i < 12; i++) { const x = -0.115 + i * (0.23 / 11); const a = 0.3 + Math.abs(i - 5.5) * 0.008; seg([x, 0.022, 0.235], [x, 0.122, 0.235], a, a + 0.07, 0.6); }
  rect(-0.125, 0.125, 0.17, 0.235, 0.122, 0.38, 0.44, 0.8);
  rect(-0.13, 0.13, 0.17, 0.24, 0.142, 0.42, 0.48, 0.8);
  seg([-0.13, 0.122, 0.24], [-0.13, 0.142, 0.24], 0.4, 0.44); seg([0.13, 0.122, 0.24], [0.13, 0.142, 0.24], 0.4, 0.44);
  // upper storey and drum
  rect(-0.16, 0.16, -0.1, 0.1, 0.132, 0.46, 0.53, 0.8);
  for (const [x, z] of [[-0.16, -0.1], [0.16, -0.1], [0.16, 0.1], [-0.16, 0.1]]) seg([x, 0.132, z], [x, 0.172, z], 0.5, 0.56);
  rect(-0.16, 0.16, -0.1, 0.1, 0.172, 0.55, 0.61, 0.8);
  circle(0, 0.172, 0, 0.066, 0.6, 0.66);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; seg([Math.cos(a) * 0.066, 0.172, Math.sin(a) * 0.066], [Math.cos(a) * 0.066, 0.212, Math.sin(a) * 0.066], 0.62 + i * 0.003, 0.68 + i * 0.003, 0.45); }
  circle(0, 0.212, 0, 0.066, 0.68, 0.73);
  // four corner domes
  for (const [x, z] of [[-0.29, -0.12], [0.29, -0.12], [0.29, 0.12], [-0.29, 0.12]]) {
    circle(x, 0.132, z, 0.03, 0.62, 0.68, 24, 0.6); circle(x, 0.15, z, 0.03, 0.66, 0.71, 24, 0.6);
    dome(x, 0.15, z, 0.03, 1.2, 0.7, 0.8, 6, [0.6]);
  }
  // the great dome and its finial
  dome(0, 0.212, 0, 0.07, 1.18, 0.74, 0.94, 12, [0.35, 0.75, 1.15]);
  seg([0, 0.212 + 0.07 * 1.18, 0], [0, 0.32, 0], 0.94, 0.99, 0.8);
  circle(0, 0.3, 0, 0.008, 0.96, 1, 12);
  return out;
}

/* ---------- build everything once the map has loaded ---------- */
function useIndia(data: IndiaData | null) {
  return useMemo(() => {
    if (!data) return null;
    const STEP = 0.05;
    const main = smoothRing(dedupe(data.outline[0]), STEP, 14);
    const centre: P2 = main.reduce<P2>((s, p) => [s[0] + p[0] / main.length, s[1] + p[1] / main.length], [0, 0]);

    // 1 · threads from every edge of the frame
    const threads: Strip[] = []; const landings: { i: number; t: number }[] = [];
    SOURCES.forEach((b, k) => { const r = bundleStrips(main, centre, b, k, STEP); threads.push(...r.strips); landings.push({ i: r.landing, t: b.t1 + 0.004 }); });

    // 2 · the national border, powered from every landing, engraved with a breathing weight
    const outArr = spreadTimes(main, landings, OUTLINE_DONE);
    const outline: Strip[] = [{ pts: main.map((p) => v3(p)), arr: outArr, closed: true, w: weights(main, 1.3) }];
    const islands: P2[][] = [];
    data.outline.slice(1).forEach((isl, k) => {
      const r0 = dedupe(isl); if (r0.length < 3 || perimeter(r0) < 0.2) return;
      const r = smoothRing(r0, 0.035, 4);
      if (r.length > 3) { islands.push(r); outline.push({ pts: r.map((p) => v3(p)), arr: r.map(() => OUTLINE_DONE - 0.03 + k * 0.004), closed: true, w: 0.3 }); }
    });

    // the light wall over the national border
    const cN = main.length + 1, cPos = new Float32Array(cN * 2 * 3), cArr = new Float32Array(cN * 2), cV = new Float32Array(cN * 2), cIdx: number[] = [];
    for (let i = 0; i < cN; i++) {
      const p = main[i % main.length], t = outArr[i % main.length];
      for (let j = 0; j < 2; j++) { const v = i * 2 + j; cPos[v * 3] = p[0]; cPos[v * 3 + 1] = j * 0.32; cPos[v * 3 + 2] = p[1]; cArr[v] = t; cV[v] = j; }
      if (i < cN - 1) { const q = i * 2; cIdx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    }
    const curtain = new THREE.BufferGeometry();
    curtain.setAttribute('position', new THREE.BufferAttribute(cPos, 3));
    curtain.setAttribute('aArr', new THREE.BufferAttribute(cArr, 1));
    curtain.setAttribute('aV', new THREE.BufferAttribute(cV, 1));
    curtain.setIndex(cIdx);

    // 3 · the network: a minimum spanning tree rooted at Bengaluru (Euclidean MST edges never cross)
    const nodes: { name: string; p: P2 }[] = [{ name: 'Bengaluru', p: BLR }, ...CAPITALS.map(([name, lon, lat]) => ({ name, p: proj(lon, lat) }))];
    const N = nodes.length; const inT = new Array(N).fill(false); const best = new Array(N).fill(Infinity); const par = new Array(N).fill(-1);
    best[0] = 0;
    const order: number[] = [];
    for (let it = 0; it < N; it++) {
      let u = -1; for (let i = 0; i < N; i++) if (!inT[i] && (u < 0 || best[i] < best[u])) u = i;
      inT[u] = true; order.push(u);
      for (let i = 0; i < N; i++) if (!inT[i]) { const d = dist2(nodes[u].p, nodes[i].p); if (d < best[i]) { best[i] = d; par[i] = u; } }
    }
    const path = new Array(N).fill(0);
    for (const u of order) if (par[u] >= 0) path[u] = path[par[u]] + dist2(nodes[u].p, nodes[par[u]].p);
    const maxPath = Math.max(...path);
    const tOf = (d: number) => NET0 + 0.008 + (NET1 - NET0 - 0.008) * Math.pow(d / maxPath, 0.85);
    const ign = path.map((d, i) => (i === 0 ? NET0 : tOf(d)));
    const arcs: Strip[] = [];
    for (let i = 1; i < N; i++) {
      const a = nodes[par[i]].p, b = nodes[i].p; const d = dist2(a, b); const h = 0.05 + d * 0.045;
      const pts: THREE.Vector3[] = [];
      const M = Math.max(16, Math.round(d * 10));
      for (let j = 0; j <= M; j++) { const t = j / M; pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * t, Y_LINE + 4 * h * t * (1 - t), a[1] + (b[1] - a[1]) * t)); }
      arcs.push({ pts, arr: drawTimes(pts, ign[par[i]], ign[i]), seed: hash(i * 5), w: 0.75 + 0.25 * hash(i * 9) });
    }

    // State borders light as the framework reaches their capital, spreading from the point nearest it
    const states: Strip[] = [];
    let ka: P2[] = [];
    for (const st of data.states) {
      for (const ring of st.rings) {
        const r0 = dedupe(ring); if (r0.length < 3) continue;
        let ci = nodes.findIndex((nd) => inside(r0, nd.p));
        if (ci < 0) { const c = r0.reduce<P2>((s, p) => [s[0] + p[0] / r0.length, s[1] + p[1] / r0.length], [0, 0]); let bd = Infinity; nodes.forEach((nd, i) => { const d = dist2(nd.p, c); if (d < bd) { bd = d; ci = i; } }); }
        const r = smoothRing(r0, 0.06, 9);
        const t0 = ign[ci] + 0.002;
        states.push({ pts: r.map((p) => v3(p, Y_LINE * 0.9)), arr: spreadTimes(r, [{ i: nearestIdx(r, nodes[ci].p), t: t0 }], t0 + 0.03), closed: true, w: weights(r, ci * 0.7, true) });
        if (st.name === 'Karnataka' && r.length > ka.length) ka = r;
      }
    }
    // Karnataka's border powers up from the point nearest Bengaluru
    const karnataka: Strip[] = [{ pts: ka.map((p) => v3(p, Y_LINE * 1.2)), arr: spreadTimes(ka, [{ i: nearestIdx(ka, BLR), t: KA0 }], KA1), closed: true, w: weights(ka, 2.1) }];

    const beacons = [
      ...nodes.map((nd, i) => ({ p: nd.p, ign: ign[i], size: i === 0 ? 1.3 : 1, seed: hash(i * 3.7) })),
      // where each department's stream meets the border: one flash and one ring, then the border carries on
      ...landings.map((l, k) => ({ p: main[l.i], ign: SOURCES[k].t1, size: 0.9, seed: hash(k * 5.3 + 1) })),
    ];
    const beaconAttrs = () => {
      const n = beacons.length, pos = new Float32Array(n * 3), ig = new Float32Array(n), size = new Float32Array(n), seed = new Float32Array(n);
      beacons.forEach((b, i) => { pos[i * 3] = b.p[0]; pos[i * 3 + 1] = Y_LINE; pos[i * 3 + 2] = b.p[1]; ig[i] = b.ign; size[i] = b.size; seed[i] = b.seed; });
      const quad = new THREE.PlaneGeometry(1, 1);
      const g = new THREE.InstancedBufferGeometry();
      g.index = quad.index; g.setAttribute('position', quad.attributes.position);
      g.setAttribute('aPos', new THREE.InstancedBufferAttribute(pos, 3));
      g.setAttribute('aIgn', new THREE.InstancedBufferAttribute(ig, 1));
      g.setAttribute('aSize', new THREE.InstancedBufferAttribute(size, 1));
      g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 1));
      g.instanceCount = n;
      return g;
    };

    // land and Karnataka fills: cut from the same smoothed rings the lines follow, so fill and line always agree
    const shapeOf = (ring: P2[]) => new THREE.Shape(ring.map((p) => new THREE.Vector2(p[0], -p[1])));
    const land = new THREE.ShapeGeometry([main, ...islands].map(shapeOf), 1);
    land.rotateX(-Math.PI / 2);
    const kaFill = new THREE.ShapeGeometry(shapeOf(ka), 1);
    kaFill.rotateX(-Math.PI / 2);

    // soft aura of the border, baked once into a texture (a single smooth falloff, no hard edge)
    const box = { x: 3.42 - 17.5, z: -0.78 - 17.5, s: 35 };
    const cv = document.createElement('canvas'); cv.width = cv.height = 1024;
    const ctx = cv.getContext('2d')!;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 1024, 1024);
    const toPx = (p: P2): P2 => [((p[0] - box.x) / box.s) * 1024, ((p[1] - box.z) / box.s) * 1024];
    const path2 = () => { ctx.beginPath(); for (const r of [main, ...islands]) { r.forEach((p, i) => { const q = toPx(p); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.closePath(); } };
    ctx.strokeStyle = '#fff'; ctx.shadowColor = '#fff'; ctx.lineJoin = 'round';
    for (const [blur, a, w] of [[70, 0.42, 5], [28, 0.4, 2.5]] as const) { ctx.globalAlpha = a; ctx.shadowBlur = blur; ctx.lineWidth = w; path2(); ctx.stroke(); }
    const aura = new THREE.CanvasTexture(cv);
    aura.colorSpace = THREE.NoColorSpace; aura.flipY = false; aura.generateMipmaps = true; aura.minFilter = THREE.LinearMipmapLinearFilter; aura.anisotropy = 4;

    // the departments: their nodes and their names
    const quadOf = (n: number) => {
      const quad = new THREE.PlaneGeometry(1, 1);
      const g = new THREE.InstancedBufferGeometry();
      g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.instanceCount = n;
      return g;
    };
    const ns = SOURCES.length;
    const srcPos = new Float32Array(ns * 3), srcWin = new Float32Array(ns * 2), srcSeed = new Float32Array(ns), lblWin = new Float32Array(ns * 2);
    SOURCES.forEach((src, k) => {
      srcPos.set([src.at[0], Y_LINE, src.at[1]], k * 3);
      srcWin.set([src.t0, src.t1 + 0.05], k * 2); srcSeed[k] = hash(k * 2.9);
      lblWin.set([src.t0 - 0.065, src.t1 + 0.04], k * 2);
    });
    const srcNodes = quadOf(ns);
    srcNodes.setAttribute('aPos', new THREE.InstancedBufferAttribute(srcPos, 3));
    srcNodes.setAttribute('aWin', new THREE.InstancedBufferAttribute(srcWin, 2));
    srcNodes.setAttribute('aSeed', new THREE.InstancedBufferAttribute(srcSeed, 1));
    const lblCanvas = document.createElement('canvas');
    const lblTex = new THREE.CanvasTexture(lblCanvas);
    // plain linear filtering: mipmaps soften small type
    lblTex.colorSpace = THREE.NoColorSpace; lblTex.generateMipmaps = false; lblTex.minFilter = THREE.LinearFilter; lblTex.magFilter = THREE.LinearFilter;
    const lblRect = new THREE.InstancedBufferAttribute(new Float32Array(ns * 4), 4), lblSz = new THREE.InstancedBufferAttribute(new Float32Array(ns * 2), 2), lblOff = new THREE.InstancedBufferAttribute(new Float32Array(ns * 2), 2);
    const layout = () => {
      const L = drawLabels(lblCanvas, SOURCES.map((x) => x.name));
      const gap = 9, nodeR = 6;
      L.forEach((l, k) => {
        lblRect.setXYZW(k, ...l.rect); lblSz.setXY(k, l.w, l.h);
        const side = SOURCES[k].label;
        const ox = side === 'right' ? nodeR + gap + l.w / 2 - LBL.pad : side === 'left' ? -(nodeR + gap + l.w / 2 - LBL.pad) : 0;
        const oy = side === 'top' ? nodeR + gap + l.h / 2 - 3 : side === 'bottom' ? -(nodeR + gap + l.h / 2 - 3) : 0;
        lblOff.setXY(k, ox, oy);
      });
      lblRect.needsUpdate = lblSz.needsUpdate = lblOff.needsUpdate = true; lblTex.needsUpdate = true;
    };
    layout();
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(layout, () => {});
    const srcLabels = quadOf(ns);
    srcLabels.setAttribute('aPos', new THREE.InstancedBufferAttribute(srcPos, 3));
    srcLabels.setAttribute('aWin', new THREE.InstancedBufferAttribute(lblWin, 2));
    srcLabels.setAttribute('aRect', lblRect); srcLabels.setAttribute('aSz', lblSz); srcLabels.setAttribute('aOff', lblOff);

    return {
      srcNodes, srcLabels, lblTex,
      threads: lineGeometry(threads), outline: lineGeometry(outline), states: lineGeometry(states), karnataka: lineGeometry(karnataka),
      arcs: lineGeometry(arcs), soudha: lineGeometry(soudhaStrips(BLR[0], BLR[1])),
      curtain, beacons: beaconAttrs(), land, kaFill, aura, box,
    };
  }, [data]);
}

/** The warm-up must not compile the scene before the map's meshes exist: hold it until they are mounted. */
let gate: (() => void) | null = null;
function holdWarmup() {
  if (gate === null) { let res!: () => void; assets.track(new Promise<void>((r) => (res = r))); gate = res; }
}

/** the centre of India's mainland and of Karnataka, in map units */
const IN_C: P2 = [3.1, -1.3];
const KA_C: P2 = [-2.86, 6.45];
const vd = new THREE.Vector3();

const ANCHORS = {
  // over the Bay of Bengal, clear of the map and of the text on the left
  framework: [{ id: 'in-framework', pos: new THREE.Vector3(8.4, 0.3, 5.4) }],
  // in the Arabian Sea off the Karnataka coast
  karnataka: [{ id: 'in-karnataka', pos: new THREE.Vector3(-7.2, 0.05, 6.2) }],
};

export default function IndiaWorld() {
  holdWarmup();
  const root = useRef<THREE.Group>(null);
  const [data, setData] = useState<IndiaData | null>(null);
  useEffect(() => { let live = true; loadJSON<IndiaData>('/data/india.json').then((d) => { if (live) setData(d); }, () => gate?.()); return () => { live = false; }; }, []);
  const geo = useIndia(data);
  useEffect(() => { if (geo) { const id = requestAnimationFrame(() => gate?.()); return () => cancelAnimationFrame(id); } }, [geo]);

  const hsF = useMemo(() => ({ value: 0 }), []);
  const hsK = useMemo(() => ({ value: 0 }), []);

  const m = useMemo(() => {
    const ice = lin('#8fc0ff');
    return {
      // fine strands with a soft, longer head of light and an occasional spark
      threads: lineMaterial({ core: 0.62, glow: 1.3, glowK: 0.24, base: 0.5, wMin: 0.8, bMin: 0.1, head: 0.85, headLen: 0.009, feather: 0.003, pulse: 0.7, pulseK: 0.045, pulseSpeed: 0.18, pulseSharp: 36, color: lin('#3d7dff'), hot: lin('#d6e6ff', 1.2), nearFade: 2, drain: 0.1 }),
      node: new THREE.ShaderMaterial({ vertexShader: NODE_V, fragmentShader: NODE_F, ...ADD, uniforms: { ...shared, uPx: { value: 16 }, uO: { value: 1 } } }),
      label: new THREE.ShaderMaterial({ vertexShader: LABEL_V, fragmentShader: LABEL_F, ...ADD, uniforms: { ...shared, uAtlas: { value: null as THREE.Texture | null }, uO: { value: 1 }, uColor: { value: new THREE.Color(0.52, 0.62, 0.8) } } }), // kept under the bloom threshold, so the names stay crisp
      outline: lineMaterial({ core: 1.2, glow: 2.2, glowK: 0.28, base: 0.85, wMin: 0.5, bMin: 0.12, head: 0.8, headLen: 0.007, feather: 0.003, pulse: 0.45, pulseK: 0.028, pulseSpeed: 0.12, pulseSharp: 40, color: lin('#5a96ff'), hot: lin('#e2eeff', 1.15), nearFade: 1.5, hole: true }),
      states: lineMaterial({ core: 0.75, glow: 1.3, glowK: 0.22, base: 0.34, wMin: 0.8, bMin: 0.35, head: 0.5, headLen: 0.01, feather: 0.006, color: lin('#6f9fe8'), nearFade: 1.2, hole: true }),
      karnataka: lineMaterial({ core: 1.35, glow: 2.6, glowK: 0.34, base: 1.0, wMin: 0.5, bMin: 0.35, head: 0.5, headLen: 0.008, feather: 0.004, pulse: 0.5, pulseK: 0.06, pulseSpeed: 0.18, pulseSharp: 36, color: ice, nearFade: 0.8, hole: true }),
      arcs: lineMaterial({ core: 0.68, glow: 1.5, glowK: 0.26, base: 0.6, head: 0.9, headLen: 0.005, feather: 0.003, pulse: 1.0, pulseK: 0.07, pulseSpeed: 0.22, pulseSharp: 32, color: lin('#4d8cff'), nearFade: 0.9, hole: true }),
      soudha: lineMaterial({ core: 0.85, glow: 1.6, glowK: 0.3, base: 0.62, wMin: 0.8, bMin: 0.6, head: 0.6, headLen: 0.01, feather: 0.003, color: lin('#8fbcff'), hot: lin('#e8f2ff', 1.1), nearFade: 0.2 }),
      ocean: new THREE.ShaderMaterial({ vertexShader: GROUND_V, fragmentShader: OCEAN_F, uniforms: { uOff: shared.uOff, uO: { value: 0 }, uPow: { value: 0 }, uAura: { value: null as THREE.Texture | null }, uBox: { value: new THREE.Vector4() } } }),
      land: new THREE.ShaderMaterial({ vertexShader: GROUND_V, fragmentShader: LAND_F, side: THREE.DoubleSide, uniforms: { uOff: shared.uOff, uO: { value: 0 }, uPow: { value: 0 }, uDim: { value: 0 }, uAura: { value: null as THREE.Texture | null }, uBox: { value: new THREE.Vector4() } } }),
      ka: new THREE.ShaderMaterial({ vertexShader: GROUND_V, fragmentShader: KA_F, side: THREE.DoubleSide, ...ADD, uniforms: { uOff: shared.uOff, uO: { value: 0 }, uC: { value: new THREE.Vector2(BLR[0], BLR[1]) } } }),
      curtain: new THREE.ShaderMaterial({ vertexShader: CURTAIN_V, fragmentShader: CURTAIN_F, side: THREE.DoubleSide, ...ADD, uniforms: { uR: shared.uR, uO: { value: 0 } } }),
      beacon: new THREE.ShaderMaterial({ vertexShader: BEACON_V, fragmentShader: BEACON_F, ...ADD, uniforms: { ...shared, uPx: { value: 14 }, uO: { value: 1 } } }),
      ripple: new THREE.ShaderMaterial({ vertexShader: RIPPLE_V, fragmentShader: RIPPLE_F, ...ADD, uniforms: { ...shared, uRad: { value: 0.7 }, uO: { value: 1 } } }),
      halo: new THREE.ShaderMaterial({ vertexShader: HALO_V, fragmentShader: HALO_F, ...ADD, uniforms: { uO: { value: 0 }, uBuild: { value: 0 }, uS: { value: S } } }),
    };
  }, []);

  useEffect(() => {
    if (!geo) return;
    for (const mm of [m.ocean, m.land]) { mm.uniforms.uAura.value = geo.aura; mm.uniforms.uBox.value.set(geo.box.x, geo.box.z, geo.box.s, geo.box.s); }
    m.label.uniforms.uAtlas.value = geo.lblTex;
  }, [geo, m]);

  useFrame((st, dt) => {
    const on = director.world === 'india';
    if (root.current) root.current.visible = on;
    if (!on) return;
    const r = director.force === 'india' ? 0.5 : progressOf('bharat');
    // Tall screens: the shots are composed with the subject beside the text. Here the text sits above, so slide
    // the map until its subject (India, then Karnataka, then the Vidhana Soudha) stands under the camera's aim,
    // a little lower than centre and, for the wide views, a little further off so the whole country fits.
    const tall = director.force ? 0 : THREE.MathUtils.clamp((1.25 - st.size.width / Math.max(1, st.size.height)) / 0.6, 0, 1);
    if (root.current) {
      if (tall > 0) {
        const a = smooth(0.56, 0.7, r), b = smooth(0.7, 0.82, r);
        const sx = lerp(lerp(IN_C[0], KA_C[0], a), BLR[0], b), sz = lerp(lerp(IN_C[1], KA_C[1], a), BLR[1], b);
        const dz = lerp(lerp(lerp(0.15, 0, smooth(0.28, 0.36, r)), 0.1, smooth(0.58, 0.66, r)), 0.06, smooth(0.82, 0.88, r));
        const push = lerp(lerp(lerp(0.18, 0.22, smooth(0.28, 0.36, r)), 0, smooth(0.58, 0.66, r)), 0.2, smooth(0.82, 0.9, r));
        const t = director.target, d = director.pos.distanceTo(t);
        vd.copy(t).sub(director.pos).normalize();
        root.current.position.set(t.x + vd.x * push * d - sx, vd.y * push * d, t.z + vd.z * push * d + d * dz - sz).multiplyScalar(tall);
      } else root.current.position.set(0, 0, 0);
      shared.uOff.value.set(root.current.position.x, root.current.position.z);
      // the sea west of Karnataka is off-screen on a tall screen: the Karnataka hotspot moves inland, to the north of the State
      ANCHORS.karnataka[0].pos.set(lerp(-7.2, -2.9, tall), 0.05, lerp(6.2, 4.4, tall));
    }
    st.gl.getDrawingBufferSize(shared.uRes.value);
    shared.uDpr.value = st.viewport.dpr;
    shared.uR.value = r;
    shared.uTime.value += Math.min(dt, 0.05);
    shared.uHole.value.set(BLR[0], BLR[1], smooth(0.64, 0.8, r) * 1.0 * S);

    const focus = smooth(0.555, 0.7, r); // attention moves to Karnataka
    const pow = smooth(0.14, 0.28, r);
    const plan = smooth(0.9, 1, r); // the camera looks straight down: everything but the drawing steps back
    m.ocean.uniforms.uO.value = (0.6 + 0.4 * smooth(0.0, 0.06, r)) * (1 - plan * 0.5);
    m.ocean.uniforms.uPow.value = pow * (1 - focus * 0.7);
    m.land.uniforms.uO.value = (0.6 + 0.4 * smooth(0.0, 0.06, r)) * (1 - plan * 0.5);
    m.land.uniforms.uPow.value = pow;
    m.land.uniforms.uDim.value = focus * 0.4;
    m.threads.uniforms.uAlpha.value = (1 - smooth(0.18, 0.42, r) * 0.78) * (1 - focus);
    // on a tall screen the copy sits over the upper map and the sources fall outside the frame: the streams simply arrive
    m.node.uniforms.uO.value = (1 - focus) * (1 - tall);
    m.label.uniforms.uO.value = (1 - focus) * (1 - tall);
    m.outline.uniforms.uAlpha.value = 1 - focus * 0.68;
    m.states.uniforms.uAlpha.value = 1 - focus * 0.6;
    m.arcs.uniforms.uAlpha.value = (1 - focus * 0.85) * (1 - plan);
    m.curtain.uniforms.uO.value = smooth(0.2, 0.3, r) * (1 - smooth(0.5, 0.62, r));
    m.karnataka.uniforms.uAlpha.value = 1 - smooth(0.84, 0.95, r) * 0.55;
    m.ka.uniforms.uO.value = smooth(KA0, 0.7, r) * (1 - plan * 0.6);
    m.halo.uniforms.uO.value = smooth(0.67, 0.76, r) * (1 - plan * 0.4);
    m.halo.uniforms.uBuild.value = smooth(SOUDHA0, SOUDHA1, r);
    m.beacon.uniforms.uO.value = 1 - smooth(0.6, 0.72, r) * 0.85;
    m.ripple.uniforms.uO.value = 1 - smooth(0.66, 0.76, r);

    hsF.value = smooth(0.39, 0.43, r) * (1 - smooth(0.55, 0.59, r));
    // on tall screens the State's name sits right under the text block: the map speaks for itself there
    hsK.value = smooth(0.68, 0.72, r) * (1 - smooth(0.8, 0.84, r)) * (1 - tall);
  });

  return (
    <group ref={root} visible={false}>
      <mesh material={m.ocean} position={[0, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} frustumCulled={false}>
        <planeGeometry args={[420, 420, 1, 1]} />
      </mesh>
      {geo && (
        <>
          <mesh geometry={geo.land} material={m.land} frustumCulled={false} />
          <mesh geometry={geo.kaFill} material={m.ka} position={[0, 0.004, 0]} renderOrder={1} frustumCulled={false} />
          <mesh geometry={geo.curtain} material={m.curtain} renderOrder={2} frustumCulled={false} />
          <mesh geometry={geo.states} material={m.states} renderOrder={3} frustumCulled={false} />
          <mesh geometry={geo.threads} material={m.threads} renderOrder={4} frustumCulled={false} />
          <mesh geometry={geo.outline} material={m.outline} renderOrder={5} frustumCulled={false} />
          <mesh geometry={geo.karnataka} material={m.karnataka} renderOrder={6} frustumCulled={false} />
          <mesh geometry={geo.beacons} material={m.ripple} renderOrder={7} frustumCulled={false} />
          <mesh geometry={geo.arcs} material={m.arcs} renderOrder={8} frustumCulled={false} />
          <mesh geometry={geo.beacons} material={m.beacon} renderOrder={9} frustumCulled={false} />
          <mesh material={m.halo} position={[BLR[0], Y_LINE * 0.5, BLR[1]]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={10} frustumCulled={false}>
            <planeGeometry args={[2.0 * S, 2.0 * S]} />
          </mesh>
          <mesh geometry={geo.soudha} material={m.soudha} renderOrder={11} frustumCulled={false} />
          <mesh geometry={geo.srcNodes} material={m.node} renderOrder={12} frustumCulled={false} />
          <mesh geometry={geo.srcLabels} material={m.label} renderOrder={13} frustumCulled={false} />
        </>
      )}
      <HotspotAnchors anchors={ANCHORS.framework} opacity={hsF} world="india" group={root} />
      <HotspotAnchors anchors={ANCHORS.karnataka} opacity={hsK} world="india" group={root} />
    </group>
  );
}
