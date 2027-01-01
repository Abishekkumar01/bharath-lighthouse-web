'use client';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { director, progressOf, smooth } from '../director';
import { rng } from '../util';
import { HotspotAnchors } from '../hotspots';

/* ==================================================================
   Vidhana Soudha — procedural, to proportion (1 unit ≈ 4.3 m)
   1. the plan is swept onto the podium like an architect's drawing
   2. the blueprint wireframe draws itself in construction order
   3. the building rises module by module in fine layers, each with a
      glowing build front and a hatched section cut
   4. the radiance rings fill like a progress dial; the aura closes over it
   ================================================================== */

const TOP = 17.2; // finial height above podium top

/* ---------- textures ---------- */
function graniteTexture() {
  // read back below: a software canvas, so the read does not stall on the graphics card (over a second on phones)
  const S = 512; const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#bdbab3'; g.fillRect(0, 0, S, S);
  const R = rng(4); const pal = ['#d9d6cf', '#9c9991', '#cbc5ba', '#8e8b85', '#e2ded6'];
  for (let i = 0; i < 2600; i++) { g.globalAlpha = 0.05 + R() * 0.1; g.fillStyle = pal[Math.floor(R() * pal.length)]; g.beginPath(); g.arc(R() * S, R() * S, 1 + R() * 7, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  const im = g.getImageData(0, 0, S, S); const d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    let n = (R() - 0.5) * 34; if (R() < 0.012) n -= 70; if (R() < 0.008) n += 40;
    d[i] += n; d[i + 1] += n; d[i + 2] += n * 0.96;
  }
  g.putImageData(im, 0, 0);
  // faint block joints (ashlar coursing)
  g.strokeStyle = 'rgba(70,66,60,.35)'; g.lineWidth = 1.2;
  for (let y = 0; y <= S; y += 64) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(S, y + 0.5); g.stroke(); }
  for (let y = 0; y < S; y += 64) for (let x = (y / 64) % 2 ? 0 : 64; x <= S; x += 128) { g.beginPath(); g.moveTo(x + 0.5, y); g.lineTo(x + 0.5, y + 64); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function windowTexture(lit: boolean) {
  const W = 128, H = 256; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
  const arch = new Path2D(); arch.moveTo(14, H - 6); arch.lineTo(14, 70); arch.arc(W / 2, 70, W / 2 - 14, Math.PI, 0); arch.lineTo(W - 14, H - 6); arch.closePath();
  const gr = g.createLinearGradient(0, 40, 0, H);
  if (lit) { gr.addColorStop(0, '#dfe9ff'); gr.addColorStop(1, '#8fb2ff'); } else { gr.addColorStop(0, '#16284c'); gr.addColorStop(1, '#070f22'); }
  g.fillStyle = gr; g.fill(arch);
  g.strokeStyle = lit ? 'rgba(20,30,60,.55)' : 'rgba(160,180,220,.18)'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(W / 2, 30); g.lineTo(W / 2, H - 6); g.moveTo(14, 150); g.lineTo(W - 14, 150); g.stroke();
  g.strokeStyle = '#cfcac0'; g.lineWidth = 10; g.stroke(arch);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ---------- geometry helpers ---------- */
const TILE = 2.2;
function box(w: number, h: number, d: number, x: number, y: number, z: number) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / TILE, uv.getY(i) * dims[f][1] / TILE); }
  g.translate(x, y + h / 2, z);
  return g;
}
function cyl(r0: number, r1: number, h: number, x: number, y: number, z: number, seg = 24) {
  const g = new THREE.CylinderGeometry(r1, r0, h, seg, 1);
  const uv = g.attributes.uv as THREE.BufferAttribute; const circ = Math.PI * 2 * Math.max(r0, r1);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * circ / TILE, uv.getY(i) * h / TILE);
  g.translate(x, y + h / 2, z);
  return g;
}
function lathe(profile: [number, number][], x: number, y: number, z: number, seg = 48) {
  const g = new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), seg);
  const uv = g.attributes.uv as THREE.BufferAttribute; const rmax = Math.max(...profile.map((p) => p[0])); const hmax = profile[profile.length - 1][1];
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (Math.PI * 2 * rmax) / TILE, uv.getY(i) * hmax / TILE);
  g.translate(x, y, z);
  return g;
}
const BULB: [number, number][] = [[1, 0], [1.06, 0.12], [1.08, 0.3], [1.02, 0.5], [0.86, 0.68], [0.6, 0.83], [0.32, 0.94], [0.1, 0.99], [0, 1]];
const dome = (r: number, h: number, x: number, y: number, z: number, seg = 48) => lathe(BULB.map(([a, b]) => [a * r, b * h]), x, y, z, seg);

function chhatri(x: number, y: number, z: number, s = 1) {
  const parts: THREE.BufferGeometry[] = [];
  const c = 0.42 * s;
  for (const [dx, dz] of [[-c, -c], [c, -c], [-c, c], [c, c]]) parts.push(cyl(0.07 * s, 0.07 * s, 0.9 * s, x + dx, y, z + dz, 8));
  parts.push(box(1.15 * s, 0.14 * s, 1.15 * s, x, y + 0.9 * s, z));
  parts.push(dome(0.48 * s, 0.6 * s, x, y + 1.04 * s, z, 20));
  parts.push(cyl(0.03 * s, 0.03 * s, 0.25 * s, x, y + 1.62 * s, z, 6));
  return parts;
}

type Win = { x: number; y: number; z: number; ry: number };
function buildSoudha() {
  const P: THREE.BufferGeometry[] = [];
  const wins: Win[] = [];
  const row = (x0: number, x1: number, z: number, ys: number[], step: number, ry = 0) => {
    const n = Math.floor((x1 - x0) / step); const off = (x1 - x0 - n * step) / 2 + step / 2;
    for (const y of ys) for (let i = 0; i < n; i++) wins.push({ x: x0 + off + i * step, y, z, ry });
  };
  const col = (x0: number, x1: number, x: number, ys: number[], step: number, ry: number) => {
    const n = Math.floor((x1 - x0) / step); const off = (x1 - x0 - n * step) / 2 + step / 2;
    for (const y of ys) for (let i = 0; i < n; i++) wins.push({ x, y, z: x0 + off + i * step, ry });
  };

  // plinth
  P.push(box(50, 1.4, 27, 0, 0, -0.5));
  P.push(box(50.8, 0.25, 27.8, 0, 1.4, -0.5));
  // central block
  P.push(box(18, 7, 16, 0, 1.4, 0));
  P.push(box(18.8, 0.35, 16.8, 0, 8.4, 0));       // roof cornice
  P.push(box(18.5, 0.2, 16.5, 0, 4.8, 0));        // floor band
  P.push(box(17, 0.6, 15, 0, 8.75, 0));            // parapet
  // wings
  for (const s of [-1, 1]) {
    P.push(box(11, 6, 12, s * 14.5, 1.4, -1));
    P.push(box(11.6, 0.32, 12.6, s * 14.5, 7.4, -1));
    P.push(box(11.3, 0.18, 12.3, s * 14.5, 4.4, -1));
    P.push(box(10.4, 0.5, 11.4, s * 14.5, 7.72, -1));
    // end pavilions
    P.push(box(4.6, 6.8, 14, s * 22.2, 1.4, -1));
    P.push(box(5.2, 0.34, 14.6, s * 22.2, 8.2, -1));
    P.push(box(4.9, 0.18, 14.3, s * 22.2, 4.8, -1));
    P.push(cyl(1.25, 1.25, 1.0, s * 22.2, 8.54, -1, 32));
    P.push(box(2.9, 0.18, 2.9, s * 22.2, 9.5, -1));
    P.push(dome(1.3, 1.9, s * 22.2, 9.68, -1, 32));
    P.push(cyl(0.05, 0.05, 0.6, s * 22.2, 11.55, -1, 6));
    // pilasters: vertical rhythm between window bays
    for (let x = 9.6; x <= 19.4; x += 2.3) P.push(box(0.34, 5.9, 0.28, s * x, 1.5, 5.12));
    for (const dx of [-2.15, 2.15]) P.push(box(0.42, 6.7, 0.34, s * 22.2 + dx, 1.5, 6.15));
    // chhatris on the wing roofline
    P.push(...chhatri(s * 10, 8.2, 4.2, 0.9), ...chhatri(s * 19, 8.2, 4.2, 0.9));
    // windows: wing fronts and pavilion fronts/sides
    row(s > 0 ? 9.4 : -19.6, s > 0 ? 19.6 : -9.4, 5.03, [2.3, 3.4, 5.4], 1.15);
    row(s * 22.2 - 1.9, s * 22.2 + 1.9, 6.03, [2.3, 3.4, 5.4, 6.9], 1.25);
    col(-7.6, 5.6, s * 24.53, [2.3, 3.4, 5.4, 6.9], 1.3, s * Math.PI / 2);
  }
  // central block: windows behind the portico and on its sides
  row(-8.6, -6.4, 8.03, [2.6, 3.8, 5.7, 7.2], 1.1); row(6.4, 8.6, 8.03, [2.6, 3.8, 5.7, 7.2], 1.1);
  row(-5.8, 5.8, 8.03, [3.6, 5.6], 1.45);
  // corner domes of the central block
  for (const [x, z] of [[-7.6, 6.6], [7.6, 6.6], [-7.6, -6.6], [7.6, -6.6]]) {
    P.push(cyl(0.95, 0.95, 0.8, x, 9.35, z, 28));
    P.push(box(2.2, 0.15, 2.2, x, 10.15, z));
    P.push(dome(1.0, 1.5, x, 10.3, z, 28));
    P.push(cyl(0.04, 0.04, 0.5, x, 11.78, z, 6));
  }
  // portico: stylobate, 12 columns, entablature, attic
  P.push(box(16, 1.2, 5.2, 0, 1.4, 10.6));
  for (let i = 0; i < 12; i++) {
    const x = -6.6 + i * 1.2;
    P.push(box(0.78, 0.35, 0.78, x, 2.6, 12.4));
    P.push(cyl(0.3, 0.27, 5.0, x, 2.95, 12.4, 20));
    P.push(box(0.74, 0.32, 0.74, x, 7.95, 12.4));
  }
  P.push(box(16.4, 0.9, 5.6, 0, 8.27, 10.6));
  P.push(box(16.9, 0.22, 6.0, 0, 9.17, 10.6));
  P.push(box(11, 1.1, 4, 0, 9.39, 10.2));
  P.push(box(11.5, 0.18, 4.4, 0, 10.49, 10.2));
  // grand staircase (ground → stylobate)
  const steps = 14;
  for (let i = 0; i < steps; i++) P.push(box(12.5 - i * 0.05, 2.6 / steps, 7 - i * 0.5, 0, i * (2.6 / steps), 16.2 - i * 0.25));
  // central dome: drum + colonnade + bulb + lantern + finial
  P.push(box(8.6, 0.6, 8.6, 0, 9.35, 0));
  P.push(cyl(3.7, 3.7, 0.45, 0, 9.95, 0, 64));
  P.push(cyl(3.3, 3.3, 1.9, 0, 10.4, 0, 64));
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; P.push(cyl(0.12, 0.12, 1.9, Math.cos(a) * 3.55, 10.4, Math.sin(a) * 3.55, 8)); }
  P.push(cyl(3.85, 3.85, 0.28, 0, 12.3, 0, 64));
  P.push(dome(3.4, 3.9, 0, 12.58, 0, 72));
  P.push(cyl(0.42, 0.5, 0.7, 0, 16.4, 0, 20));
  P.push(dome(0.48, 0.5, 0, 17.0, 0, 20));
  P.push(cyl(0.05, 0.05, 0.55, 0, 17.4, 0, 8));

  const granite = mergeGeometries(P.map((g) => g.index ? g.toNonIndexed() : g), false)!;
  granite.computeVertexNormals();
  return { granite, wins };
}

/* ---------- the construction schedule, shared by stone, windows and blueprint lines ----------
   Every point of the plan belongs to a module; each module rises from y0 to y1 while the
   overall build progress p runs from start to end. Plinth first, then the central block,
   wings, pavilions, portico, and last the domes. */
type Sched = [number, number, number, number];
function sched(x: number, y: number, z: number): Sched {
  const ax = Math.abs(x);
  if (y < 1.66) return [0, 0.1, -0.3, 1.7];
  if (z > 13) return [0.06, 0.2, 1.6, 2.7];
  if (z > 8.1 && ax < 8.7) return [0.34, 0.7, 1.6, 10.7];
  if (ax < 9.45) return y >= 9.4 ? [0.52, 0.92, 9.4, 17.8] : [0.1, 0.5, 1.6, 9.4];
  if (ax < 19.95) return [0.18, 0.55, 1.6, 9.9];
  return [0.26, 0.64, 1.6, 12.3];
}
const BUILD_GLSL = /* glsl */`
  uniform float uProg;
  float bLin(float a, float b, float x){ return clamp((x - a) / (b - a), 0., 1.); }
  // x: current build height at this point of the plan; y: 1 while its module is rising
  vec2 buildH(vec3 w){
    float ax = abs(w.x); float t, y0, y1;
    if (w.y < 1.66) { t = bLin(0., .1, uProg); y0 = -.3; y1 = 1.7; }
    else if (w.z > 13.) { t = bLin(.06, .2, uProg); y0 = 1.6; y1 = 2.7; }
    else if (w.z > 8.1 && ax < 8.7) { t = bLin(.34, .7, uProg); y0 = 1.6; y1 = 10.7; }
    else if (ax < 9.45) {
      if (w.y >= 9.4) { t = bLin(.52, .92, uProg); y0 = 9.4; y1 = 17.8; }
      else { t = bLin(.1, .5, uProg); y0 = 1.6; y1 = 9.4; }
    }
    else if (ax < 19.95) { t = bLin(.18, .55, uProg); y0 = 1.6; y1 = 9.9; }
    else { t = bLin(.26, .64, uProg); y0 = 1.6; y1 = 12.3; }
    return vec2(mix(y0, y1, t), step(.0001, t) * step(t, .999));
  }`;

type BuildU = { uProg: { value: number }; uBand: { value: THREE.Color } };
/** Clip a lit material to the build front; add the glowing front, fine layer lines and a hatched section cut. */
function buildable<T extends THREE.Material>(m: T, u: BuildU, band = 3, section = false): T {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uProg = u.uProg; sh.uniforms.uBand = u.uBand;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBW;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vBW = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;
        #else
          vBW = (modelMatrix * vec4(transformed, 1.)).xyz;
        #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform vec3 uBand; varying vec3 vBW;\n${BUILD_GLSL}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        vec2 bH = buildH(vBW);
        if (vBW.y > bH.x) discard;
        float bD = bH.x - vBW.y;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float bandK = (1. - smoothstep(0., .28, bD)) * bH.y;
        float lq = vBW.y / .11; float ld = abs(fract(lq + .5) - .5);
        float layK = (1. - smoothstep(0., 2.6, bD)) * (1. - smoothstep(0., fwidth(lq) * 1.3, ld)) * bH.y;
        totalEmissiveRadiance += uBand * (bandK * ${band.toFixed(1)} + layK * .5);`)
      .replace('#include <opaque_fragment>', `float upK = mix(1.18, .62, smoothstep(1.5, 15., vBW.y));
        outgoingLight *= upK;
        ${section ? `if (!gl_FrontFacing) {
          float hq = (vBW.x + vBW.z) * 1.1; float hd = abs(fract(hq + .5) - .5);
          float hatch = 1. - smoothstep(0., fwidth(hq) * 1.4, hd);
          outgoingLight = vec3(.035, .075, .17) * (1. + hatch * 2.2) + uBand * bandK * 1.6;
        }` : ''}
        #include <opaque_fragment>`);
  };
  return m;
}

/* ---------- the blueprint wireframe: draws itself in construction order, stays ahead of the stone ---------- */
function Blueprint({ geo, u, draw, show }: { geo: THREE.BufferGeometry; u: BuildU; draw: { value: number }; show: { value: number } }) {
  const lines = useMemo(() => {
    const e = new THREE.EdgesGeometry(geo, 28);
    const p = e.attributes.position as THREE.BufferAttribute;
    const pos: number[] = [], ord: number[] = [];
    const a = new THREE.Vector3(), b = new THREE.Vector3(), q0 = new THREE.Vector3(), q1 = new THREE.Vector3();
    const ordOf = (v: THREE.Vector3) => { const [s0, s1, y0, y1] = sched(v.x, v.y, v.z); return (s0 + (s1 - s0) * THREE.MathUtils.clamp((v.y - y0) / (y1 - y0), 0, 1)) / 0.92; };
    for (let i = 0; i < p.count; i += 2) {
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1);
      // long edges are split so they draw along their length instead of popping in whole
      const n = Math.max(1, Math.ceil(a.distanceTo(b) / 1.6));
      const oa = ordOf(a), ob = ordOf(b);
      for (let k = 0; k < n; k++) {
        q0.lerpVectors(a, b, k / n); q1.lerpVectors(a, b, (k + 1) / n);
        const o = Math.min(oa, ob) + Math.abs(ob - oa) * (k / n) + (k / n) * 0.03;
        pos.push(q0.x, q0.y, q0.z, q1.x, q1.y, q1.z); ord.push(o, o);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aOrd', new THREE.Float32BufferAttribute(ord, 1));
    return g;
  }, [geo]);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uProg: u.uProg, uDraw: draw, uShow: show },
    vertexShader: /* glsl */`attribute float aOrd; varying float vOrd; varying vec3 vW;
      void main(){ vOrd = aOrd; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`uniform float uDraw; uniform float uShow; varying float vOrd; varying vec3 vW;
      ${BUILD_GLSL}
      void main(){
        float since = uDraw - vOrd;
        if (since < 0.) discard;
        float head = exp(-since * 60.);
        vec2 b = buildH(vW);
        float above = smoothstep(b.x - .04, b.x + .18, vW.y);
        float near = exp(-max(vW.y - b.x, 0.) * .7) * b.y;
        float a = (above * (.3 + near * .9) + (1. - above) * .035 + head * 1.3) * uShow;
        gl_FragColor = vec4(min(vec3(.34, .62, 1.2) * a, vec3(3.)), a);
      }`,
  }), [u, draw, show]);
  return <lineSegments geometry={lines} material={mat} frustumCulled={false} />;
}

/* ---------- the plan, swept onto the podium; radiance rings that fill like a dial ---------- */
const PLAN_GLSL = /* glsl */`
  float sdBox(vec2 p, vec2 c, vec2 h){ vec2 d = abs(p - c) - h; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
  float ln(float d, float w){ return 1. - smoothstep(w, w + fwidth(d) * 1.5, abs(d)); }
  float plan(vec2 p){
    float k = 0.;
    k = max(k, ln(sdBox(p, vec2(0., -.5), vec2(25., 13.5)), .05));
    k = max(k, ln(sdBox(p, vec2(0., 0.), vec2(9., 8.)), .05));
    k = max(k, ln(sdBox(vec2(abs(p.x), p.y), vec2(14.5, -1.), vec2(5.5, 6.)), .04));
    k = max(k, ln(sdBox(vec2(abs(p.x), p.y), vec2(22.2, -1.), vec2(2.3, 7.)), .04));
    k = max(k, ln(sdBox(p, vec2(0., 10.6), vec2(8., 2.6)), .04));
    k = max(k, ln(sdBox(p, vec2(0., 16.2), vec2(6.25, 3.5)), .035));
    // stair treads
    float st = (p.y - 12.7) / .5; float inStair = step(abs(p.x), 6.2) * step(12.7, p.y) * step(p.y, 19.7);
    k = max(k, ln(abs(fract(st + .5) - .5) * .5, .012) * inStair * .6);
    // domes and drums
    k = max(k, ln(length(p) - 3.7, .04)); k = max(k, ln(length(p) - 3.3, .025)); k = max(k, ln(length(p) - 1.4, .02));
    k = max(k, ln(length(vec2(abs(p.x), abs(p.y)) - vec2(7.6, 6.6)) - .95, .03));
    k = max(k, ln(length(vec2(abs(p.x), p.y) - vec2(22.2, -1.)) - 1.25, .03));
    // portico columns
    float cx = clamp(floor((p.x + 6.6) / 1.2 + .5), 0., 11.) * 1.2 - 6.6;
    k = max(k, ln(length(p - vec2(cx, 12.4)) - .3, .025));
    // axes and dimension lines with end ticks
    float axis = ln(p.x, .015) * step(abs(p.y), 27.) * step(.5, fract(p.y * .5)) * .55;
    float dimF = ln(p.y - 23., .02) * step(abs(p.x), 25.) + ln(abs(p.x) - 25., .02) * step(abs(p.y - 23.), .8);
    float dimS = ln(p.x + 28., .02) * step(abs(p.y + .5), 13.5) + ln(abs(p.y + .5) - 13.5, .02) * step(abs(p.x + 28.), .8);
    return max(k, max(axis, (dimF + dimS) * .8));
  }`;

function Ground({ u, plan, ring, o }: { u: BuildU; plan: { value: number }; ring: { value: number }; o: { value: number } }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uPlan: plan, uRing: ring, uO: o, uT: { value: 0 }, uProg: u.uProg },
    vertexShader: `varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`uniform float uPlan; uniform float uRing; uniform float uO; uniform float uT; varying vec2 vP;
      ${PLAN_GLSL}
      void main(){
        vec2 p = vP; float r = length(p);
        float a01 = fract(atan(p.x, -p.y) / 6.2831853 + 1.);   // 0 at the front, clockwise from above
        // fine and major grid, faded by screen footprint so it never shimmers
        float fw = max(fwidth(p.x), fwidth(p.y));
        vec2 g1 = abs(fract(p + .5) - .5) / fwidth(p); float grid1 = (1. - min(min(g1.x, g1.y), 1.)) * (1. - smoothstep(.08, .3, fw));
        vec2 p5 = p / 5.; vec2 g5 = abs(fract(p5 + .5) - .5) / fwidth(p5); float grid5 = 1. - min(min(g5.x, g5.y), 1.);
        float disc = 1. - smoothstep(29.3, 29.8, r);
        // the drawing appears behind a sweeping arm
        float da = (uPlan - a01) * 6.2831853 * max(r, 1.);
        float drawn = step(0., da) + step(.999, uPlan);
        float arm = exp(-abs(da) * .9) * step(.001, uPlan) * (1. - step(.999, uPlan)) * (1. - smoothstep(26., 30., r));
        float k = plan(p) * min(drawn, 1.) * 1.1;
        k += (grid1 * .06 + grid5 * .13) * disc * min(drawn, 1.);
        k += arm * .5;
        // radiance rings: concentric guides, a progress dial with ticks, pulses travelling outward
        float rings = ln(abs(fract(r / 2.5 + .5) - .5) * 2.5, .02) * disc * .22;
        float dial = ln(r - 29.45, .07);
        float filled = step(a01, uRing);
        float head = exp(-abs(a01 - uRing) * 6.2831853 * 29.45 * .35) * step(.002, uRing) * step(uRing, .998);
        float ticks = step(.7, fract(a01 * 144.)) * step(28.55, r) * step(r, 28.95);
        float major = step(.85, fract(a01 * 12.)) * step(28.2, r) * step(r, 28.95);
        float pulse = fract(r / 30. - uT * .22); pulse = smoothstep(0., .05, pulse) * (1. - smoothstep(.05, .12, pulse)) * disc;
        k += rings + dial * (.18 + filled * 1.1) + head * 2. + (ticks * .35 + major * .6) * (.35 + filled * .9) + pulse * .35 * uRing;
        float a = k * uO;
        gl_FragColor = vec4(min(vec3(.3, .56, 1.15) * a, vec3(3.)), a);
      }`,
  }), [u, plan, ring, o]);
  useFrame((_, dt) => { mat.uniforms.uT.value += dt; });
  return <mesh material={mat} position={[0, 0.025, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[30, 160]} /></mesh>;
}

/** The three tiers of the podium rise into place; their lit edges fill like loading rings. */
function Podium({ fill }: { fill: { value: number } }) {
  const tiers = useRef<(THREE.Group | null)[]>([]);
  const T = useMemo(() => [{ r: 30, top: 0 }, { r: 34.5, top: -0.9 }, { r: 39, top: -1.8 }], []);
  const stone = useMemo(() => new THREE.MeshStandardMaterial({ color: '#101317', roughness: 0.34, metalness: 0.55, envMapIntensity: 0.8 }), []);
  const edges = useMemo(() => T.map(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uFill: { value: 0 }, uO: { value: 0 } },
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */`uniform float uFill; uniform float uO; varying vec2 vP;
      void main(){
        float a01 = fract(atan(vP.x, vP.y) / 6.2831853 + 1.);
        float seg = smoothstep(0., .04, fract(a01 * 120.)) * (1. - smoothstep(.86, .9, fract(a01 * 120.)));
        float lit = step(a01, uFill);
        float head = exp(-abs(a01 - uFill) * 160.) * step(.002, uFill) * step(uFill, .998);
        float a = (seg * (.16 + lit * .9) + head * 2.) * uO;
        gl_FragColor = vec4(min(vec3(.28, .58, 1.25) * a, vec3(3.)), a);
      }`,
  })), [T]);
  useFrame(() => {
    const r = progressOf('foundation');
    T.forEach((_, i) => { const g = tiers.current[i]; if (g) g.position.y = -3.2 * (1 - smooth(0.02 + i * 0.03, 0.11 + i * 0.03, r)); });
    edges.forEach((m, i) => {
      m.uniforms.uO.value = smooth(0.04 + i * 0.02, 0.12 + i * 0.02, r);
      // inner ring tracks the build itself; the outer two follow, then all close as the aura completes
      m.uniforms.uFill.value = i === 0 ? fill.value : THREE.MathUtils.clamp(fill.value * 1.15 - i * 0.12, 0, 1);
    });
  });
  return (
    <group>
      {T.map((t, i) => (
        <group key={i} ref={(el) => { tiers.current[i] = el; }}>
          <mesh material={stone} position={[0, t.top - 0.45, 0]}><cylinderGeometry args={[t.r, t.r + 0.3, 0.9, 128, 1]} /></mesh>
          <mesh material={edges[i]} position={[0, t.top + 0.01, 0]} rotation-x={-Math.PI / 2}><ringGeometry args={[t.r - 0.16, t.r, 240]} /></mesh>
        </group>
      ))}
    </group>
  );
}

/** Geodesic glass aura that grows over the finished building: the sovereign boundary. */
function Aura({ k }: { k: { value: number } }) {
  const R = 36;
  const edges = useMemo(() => {
    const ico = new THREE.IcosahedronGeometry(R, 4);
    const e = new THREE.EdgesGeometry(ico, 1);
    const p = e.attributes.position as THREE.BufferAttribute; const keep: number[] = [];
    for (let i = 0; i < p.count; i += 2) { if (p.getY(i) > -0.5 && p.getY(i + 1) > -0.5) keep.push(p.getX(i), p.getY(i), p.getZ(i), p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3));
    return g;
  }, []);
  const lineMat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uRise: { value: 0 }, uO: { value: 0 } },
    vertexShader: `varying float vY; void main(){ vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform float uRise; uniform float uO; varying float vY;
      void main(){ if (vY > uRise) discard; float band = exp(-(uRise - vY) * .6); float a = (.13 + band * .9) * uO * (.55 + .45 * smoothstep(0., 30., vY));
        gl_FragColor = vec4(vec3(.3,.58,1.2) * a, a); }`,
  }), []);
  const shellMat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uRise: { value: 0 }, uO: { value: 0 }, uT: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uRise; uniform float uO; uniform float uT; varying vec3 vN; varying vec3 vW;
      void main(){ if (vW.y > uRise) discard;
        vec3 V = normalize(cameraPosition - vW); float f = 1. - abs(dot(normalize(vN), V)); f = f * f * f;
        float s = fract(vW.y / 36. - uT * .08);
        float scan = smoothstep(.0, .02, s) * (1. - smoothstep(.02, .06, s));
        float band = exp(-(uRise - vW.y) * .5);
        float a = (.02 + f * .5 + scan * .1 + band * .3) * uO;
        gl_FragColor = vec4(vec3(.25,.52,1.1) * a, a); }`,
  }), []);
  const pillarMat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uO: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform float uO; varying vec2 vUv; void main(){ float t = clamp(vUv.y, 0., 1.); float x = clamp(1. - abs(vUv.x - .5) * 2., 0., 1.);
      float a = (1. - t) * (1. - t) * x * x * uO; gl_FragColor = vec4(vec3(.35,.62,1.25) * a, a); }`,
  }), []);
  const pillars = useMemo(() => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2 + 0.26; return [Math.cos(a) * 39.6, Math.sin(a) * 39.6] as [number, number]; }), []);
  useFrame((_, dt) => {
    lineMat.uniforms.uRise.value = shellMat.uniforms.uRise.value = -1 + k.value * (R + 2);
    lineMat.uniforms.uO.value = shellMat.uniforms.uO.value = Math.min(1, k.value * 8);
    shellMat.uniforms.uT.value += dt;
    pillarMat.uniforms.uO.value = smooth(0.2, 0.7, k.value) * 0.85;
  });
  return (
    <group>
      <lineSegments geometry={edges} material={lineMat} />
      <mesh material={shellMat}><sphereGeometry args={[R, 96, 48, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      {pillars.map(([x, z], i) => (
        <group key={i} position={[x, -1.8 + 18, z]}>
          <mesh material={pillarMat}><planeGeometry args={[0.9, 36]} /></mesh>
          <mesh material={pillarMat} rotation-y={Math.PI / 2}><planeGeometry args={[0.9, 36]} /></mesh>
        </group>
      ))}
    </group>
  );
}

function NightSky() {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position = p.xyww; }`,
    // linear values: the horizon matches the fog colour exactly, so the plaza never shows an edge
    fragmentShader: `varying vec3 vD; void main(){ float y = vD.y; vec3 fogC = vec3(.0017, .0022, .0035); vec3 c = mix(fogC * 1.6, vec3(.0006, .0007, .001), smoothstep(.0, .55, y)); c = mix(c, fogC, smoothstep(.04, -.04, y)); gl_FragColor = vec4(c, 1.); }`,
  }), []);
  return <mesh material={mat} frustumCulled={false} renderOrder={-10}><sphereGeometry args={[600, 32, 16]} /></mesh>;
}

const SD_ANCHORS = {
  plinth: [{ id: 'sd-plinth', pos: new THREE.Vector3(-25, 1.7, 13) }],
  dome: [{ id: 'sd-dome', pos: new THREE.Vector3(0, 17.6, 0) }],
  aura: [{ id: 'sd-aura', pos: new THREE.Vector3(-25.4, 25.4, 0) }],
};

export default function SoudhaWorld() {
  const root = useRef<THREE.Group>(null);
  const U = useMemo<BuildU>(() => ({ uProg: { value: 0 }, uBand: { value: new THREE.Color('#5aa6ff') } }), []);
  const v = useMemo(() => ({ plan: { value: 0 }, draw: { value: 0 }, show: { value: 0 }, ring: { value: 0 }, ground: { value: 0 }, aura: { value: 0 }, hsP: { value: 0 }, hsD: { value: 0 }, hsA: { value: 0 } }), []);
  const { granite, wins, mats, winGeo } = useMemo(() => {
    const { granite, wins } = buildSoudha();
    const tex = graniteTexture();
    const stone = buildable(new THREE.MeshStandardMaterial({ map: tex, roughnessMap: tex, bumpMap: tex, bumpScale: 0.9, roughness: 0.86, metalness: 0.02, color: '#b4b0a8', envMapIntensity: 0.22, side: THREE.DoubleSide }), U, 3, true);
    const winLit = buildable(new THREE.MeshStandardMaterial({ map: windowTexture(true), emissiveMap: windowTexture(true), emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.75, transparent: true, alphaTest: 0.5, roughness: 0.3 }), U, 1.5);
    const winDark = buildable(new THREE.MeshStandardMaterial({ map: windowTexture(false), transparent: true, alphaTest: 0.5, roughness: 0.15, metalness: 0.4, envMapIntensity: 1.2 }), U, 1.5);
    const winGeo = new THREE.PlaneGeometry(0.62, 1.24);
    return { granite, wins, mats: { stone, winLit, winDark }, winGeo };
  }, [U]);
  const winRefs = useRef<{ lit: THREE.InstancedMesh | null; dark: THREE.InstancedMesh | null }>({ lit: null, dark: null });
  const split = useMemo(() => { const R = rng(77); const lit: Win[] = [], dark: Win[] = []; wins.forEach((w) => (R() < 0.38 ? lit : dark).push(w)); return { lit, dark }; }, [wins]);
  const placed = useRef(false);

  useFrame(() => {
    const on = director.world === 'soudha';
    if (root.current) root.current.visible = on;
    if (!placed.current && winRefs.current.lit && winRefs.current.dark) {
      const m = new THREE.Object3D();
      (['lit', 'dark'] as const).forEach((k) => { const im = winRefs.current[k]!; split[k].forEach((w, i) => { m.position.set(w.x, w.y + 0.62, w.z); m.rotation.set(0, w.ry, 0); m.updateMatrix(); im.setMatrixAt(i, m.matrix); }); im.instanceMatrix.needsUpdate = true; });
      placed.current = true;
    }
    if (!on) return;
    const r = progressOf('foundation');
    const lin = (a: number, b: number) => THREE.MathUtils.clamp((r - a) / (b - a), 0, 1);
    v.plan.value = lin(0.03, 0.14);
    v.ground.value = smooth(0.02, 0.06, r);
    v.draw.value = lin(0.08, 0.26) * 1.04;
    v.show.value = smooth(0.07, 0.1, r) * (1 - smooth(0.7, 0.76, r));
    U.uProg.value = lin(0.22, 0.7);
    v.ring.value = U.uProg.value;
    v.aura.value = lin(0.7, 0.9);
    v.hsP.value = smooth(0.3, 0.34, r) * (1 - smooth(0.44, 0.48, r));
    v.hsD.value = smooth(0.6, 0.64, r) * (1 - smooth(0.72, 0.76, r));
    v.hsA.value = smooth(0.84, 0.88, r) * (1 - smooth(0.97, 1, r));
  });

  return (
    <group ref={root} visible={false}>
      <NightSky />
      <Podium fill={v.ring} />
      <Ground u={U} plan={v.plan} ring={v.ring} o={v.ground} />
      <group>
        <mesh geometry={granite} material={mats.stone} />
        <instancedMesh ref={(el) => { winRefs.current.lit = el; }} args={[winGeo, mats.winLit, split.lit.length]} frustumCulled={false} />
        <instancedMesh ref={(el) => { winRefs.current.dark = el; }} args={[winGeo, mats.winDark, split.dark.length]} frustumCulled={false} />
        <Blueprint geo={granite} u={U} draw={v.draw} show={v.show} />
      </group>
      <Aura k={v.aura} />
      {/* polished plaza */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -2.7, 0]}>
        <planeGeometry args={[600, 600]} />
        <meshStandardMaterial color="#030405" metalness={0.5} roughness={0.55} envMapIntensity={0.12} />
      </mesh>
      <HotspotAnchors anchors={SD_ANCHORS.plinth} opacity={v.hsP} world="soudha" />
      <HotspotAnchors anchors={SD_ANCHORS.dome} opacity={v.hsD} world="soudha" />
      <HotspotAnchors anchors={SD_ANCHORS.aura} opacity={v.hsA} world="soudha" />
    </group>
  );
}
