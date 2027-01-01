'use client';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp, director, isTallFrame, progressOf, smooth } from '../director';
import { buildRibbons, rng } from '../util';
import { flowFragment, flowVertex } from '../shaders';
import { MARK_B, MARK_DOTS } from '@/lib/logoData';
import { scrollState } from '@/lib/store';
import { introState } from '@/components/loader/intro';
import { HotspotAnchors } from '../hotspots';

/* ==================================================================
   01 · The signal.
   The Bharath Lighthouse mark, built from its real geometry: the
   white disc with the B cut through it, inside its halftone ring.
   Scroll, and machined segments fly in and lock into a gate ring
   around it; the disc flies ahead to become the light at the end,
   and the camera passes through the gate into a tunnel of rotating
   segmented rings (igloo-style), lit by pulses racing toward you.
   ================================================================== */

const N_T = 22;                 // tunnel rings
const Z0 = -8, ZS = 8;          // first tunnel ring z, spacing
const T_R0 = 6.1, T_R1 = 7.3, T_D = 1.1, T_SEG = 10;
const G_R0 = 3.15, G_R1 = 3.62, G_D = 0.5, G_SEG = 8;
const A_R0 = 5.55, A_R1 = 5.78, A_D = 0.22, A_SEG = 3; // thin inner arcs, counter-rotating

/* ---------- the mark: disc with the B cut through it ---------- */
function useMark() {
  return useMemo(() => {
    const data = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${MARK_B}"/></svg>`);
    const bShapes = data.paths.flatMap((p) => p.toShapes(true));
    const disc = new THREE.Shape(); disc.absarc(0, 0, 1, 0, Math.PI * 2, false);
    const counters: THREE.Shape[] = [];
    for (const sh of bShapes) {
      disc.holes.push(new THREE.Path(sh.getPoints(24)));
      for (const h of sh.holes) counters.push(new THREE.Shape(h.getPoints(24)));
    }
    const discGeo = new THREE.ExtrudeGeometry([disc, ...counters], { depth: 0.2, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 4, curveSegments: 72 });
    discGeo.rotateX(Math.PI); discGeo.translate(0, 0, 0.1);
    const bGeo = new THREE.ExtrudeGeometry(bShapes, { depth: 0.06, bevelEnabled: false, curveSegments: 32 });
    bGeo.rotateX(Math.PI); bGeo.translate(0, 0, -0.03);
    const rimGeo = new THREE.TorusGeometry(1.012, 0.012, 8, 160);
    return { discGeo, bGeo, rimGeo };
  }, []);
}

/* ---------- the halftone ring: flat, softly domed studs, like the printed mark ---------- */
const dotVertex = /* glsl */`
  attribute vec3 aDot; attribute float aSeed;
  uniform float uTime; uniform float uOpen;
  // the opening silk powers the mark up: seconds since its charge arrived (-1: none), and its strength
  uniform float uCharge; uniform float uPower;
  varying vec2 vUv; varying float vGlow; varying float vTone;
  void main(){
    vUv = uv;
    float rr = length(aDot.xy);
    // pulses radiate outward through the ring, like a signal leaving the mark
    float pulse = pow(max(0., sin(rr * 3.4 - uTime * 1.5)), 12.);
    vGlow = pulse * .8 + step(.988, fract(aSeed * 37. + floor(uTime * .6 + aSeed * 3.))) * .45;
    // the charge: a ring of light runs in from the rim to the disc, ring by ring; the disc flares; one wave answers
    // outward; then the dots hold a little brighter until the silk has gone
    float pc = uCharge;
    float charged = 0.;
    if (pc >= 0.) {
      float rin = 3.15 - pc * 4.1;
      float inw = exp(-pow((rr - rin) / .34, 2.)) * (1. - smoothstep(.5, .66, pc));
      float rout = 1. + max(pc - .6, 0.) * 5.2;
      float outw = exp(-pow((rr - rout) / .42, 2.)) * smoothstep(.58, .66, pc) * (1. - smoothstep(1.0, 1.45, pc));
      // dots the inward ring has passed stay lit
      float lit = smoothstep(rin + .4, rin - .2, rr) * (pc < .66 ? 1. : 1. - smoothstep(.66, 1.6, pc) * .55);
      charged = inw * 1.5 + outw * 1.15 + lit * .32;
    }
    vGlow += (charged + .12) * uPower;
    vTone = aSeed;
    // opening: the ring widens so the camera can pass through where the disc was
    vec2 p = aDot.xy * (1. + uOpen * .9);
    float r = aDot.z * .92 * (1. + pulse * .18 + charged * .14 * uPower);
    vec4 mv = modelViewMatrix * vec4(p, uOpen * -.6, 1.);
    mv.xy += position.xy * r * 2.;
    gl_Position = projectionMatrix * mv;
  }`;
const dotFragment = /* glsl */`
  uniform float uDim;
  varying vec2 vUv; varying float vGlow; varying float vTone;
  void main(){
    vec2 q = vUv * 2. - 1.; float d2 = dot(q, q);
    if (d2 > 1.) discard;
    // a low dome, not a ball: mostly facing the viewer, with a crisp lit rim
    vec3 n = normalize(vec3(q * .55, 1.));
    vec3 L = normalize(vec3(.4, .55, .75));
    float diff = max(dot(n, L), 0.);
    float spec = pow(max(dot(reflect(-L, n), vec3(0., 0., 1.)), 0.), 40.);
    float rim = smoothstep(.62, .95, d2);
    vec3 base = mix(vec3(.5, .54, .62), vec3(.64, .68, .76), vTone);   // the logo's own grey
    vec3 col = base * (.35 + .6 * diff) + spec * .35 + rim * vec3(.25, .45, .9) * .35;
    col += vec3(.3, .6, 1.4) * vGlow;
    gl_FragColor = vec4(min(col, vec3(3.)) * uDim, 1.);
  }`;

function MarkDots() {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOpen: { value: 0 }, uDim: { value: 1 }, uCharge: { value: -1 }, uPower: { value: 0 } },
    vertexShader: dotVertex, fragmentShader: dotFragment,
  }), []);
  const geo = useMemo(() => {
    const quad = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv);
    const n = MARK_DOTS.length, dot = new Float32Array(n * 3), seed = new Float32Array(n); const R = rng(29);
    MARK_DOTS.forEach(([x, y, r], i) => { dot[i * 3] = x; dot[i * 3 + 1] = -y; dot[i * 3 + 2] = r; seed[i] = R(); });
    g.setAttribute('aDot', new THREE.InstancedBufferAttribute(dot, 3));
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 1));
    g.instanceCount = n;
    return g;
  }, []);
  useFrame((_, dt) => {
    const r = progressOf('hero');
    mat.uniforms.uTime.value += dt;
    mat.uniforms.uOpen.value = smooth(0.34, 0.46, r);
    mat.uniforms.uDim.value = 1 - smooth(0.36, 0.43, r);
    mat.uniforms.uCharge.value = introState.charge;
    mat.uniforms.uPower.value = introState.power;
  });
  return <mesh geometry={geo} material={mat} frustumCulled={false} />;
}

/** the opening silk's charge reaching the disc: a flare that rises fast and settles slowly (0 … 1) */
function chargeFlare() {
  const pc = introState.charge;
  if (pc < 0) return 0;
  return smooth(0.45, 0.62, pc) * (1 - smooth(0.75, 2.2, pc) * 0.7) * introState.power;
}

/* ---------- machined ring segments ---------- */
/** 'classic' is the round-1 tunnel the client chose to keep (plain graphite segments with glowing inner
 *  edges). 'machined' is the round-2 finish (lathe grooves, engraved ticks, lit seams, wall strips). */
const RING_FINISH = 'classic' as 'classic' | 'machined';

function sectorGeo(r0: number, r1: number, span: number, depth: number, bevel: number) {
  const s = new THREE.Shape();
  s.absarc(0, 0, r1, -span / 2, span / 2, false);
  s.absarc(0, 0, r0, span / 2, -span / 2, true);
  if (RING_FINISH === 'classic') {
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: Math.max(6, Math.round(span * 14)) });
    g.translate(0, 0, -depth / 2);
    g.computeVertexNormals();
    return g;
  }
  // dense arcs so the curved walls never read as polygons up close; a rounded bevel catches the light
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.9, bevelSegments: 2, curveSegments: Math.max(10, Math.round(span * 26)) });
  g.translate(0, 0, -depth / 2);
  // smooth across the curved walls, keep the faces and the bevel steps crisp
  const out = toCreasedNormals(g, 0.5);
  g.dispose();
  return out;
}

/** Graphite metal with light in its seams: inner edge glows, pulses travel down the tunnel. */
function classicMaterial(r0: number, depth: number, tint: string) {
  const m = new THREE.MeshStandardMaterial({ color: '#1b1f27', metalness: 0.88, roughness: 0.34, envMapIntensity: 1.15 });
  const u = { uTime: { value: 0 }, uR0: { value: r0 }, uD: { value: depth }, uGlow: { value: new THREE.Color(tint) }, uLevel: { value: 0 } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLoc; varying float vIZ; varying float vVZ;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n        vVZ = -mvPosition.z;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vLoc = position;
        #ifdef USE_INSTANCING
          vIZ = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).z;
        #else
          vIZ = 0.;
        #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uR0; uniform float uD; uniform vec3 uGlow; uniform float uLevel; varying vec3 vLoc; varying float vIZ; varying float vVZ;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float rr = length(vLoc.xy);
        float inner = 1. - smoothstep(0., .07, rr - uR0);
        float face = smoothstep(uD * .5 - .05, uD * .5 + .02, abs(vLoc.z));
        float pulse = pow(max(0., sin(vIZ * .22 + uTime * 2.6)), 10.);
        float k = inner * (.35 + pulse * 1.6) + inner * face * .8;
        // segments right beside the lens stay dark metal: no flat bright slabs at the frame edge
        float nearK = smoothstep(3., 10., vVZ);
        totalEmissiveRadiance += uGlow * k * uLevel * nearK;
        diffuseColor.rgb *= mix(.35, 1., nearK);`);
  };
  return { m, u };
}

/** Machined graphite: lathe-turned faces (fine concentric grooves that break up the highlight like
 *  brushed metal), engraved index ticks near the outer edge, a recessed seam that carries light on some
 *  segments, and the glowing inner edge with pulses travelling down the tunnel. */
function segmentMaterial(r0: number, r1: number, depth: number, tint: string, perRing: number) {
  const m = new THREE.MeshStandardMaterial({ color: '#1a1e26', metalness: 0.9, roughness: 0.3, envMapIntensity: 1.2 });
  const u = { uTime: { value: 0 }, uR0: { value: r0 }, uR1: { value: r1 }, uD: { value: depth }, uN: { value: perRing }, uGlow: { value: new THREE.Color(tint) }, uLevel: { value: 0 } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLoc; varying float vIZ; varying float vVZ; varying float vInst;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n        vVZ = -mvPosition.z;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vLoc = position;
        #ifdef USE_INSTANCING
          vIZ = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).z;
          vInst = float(gl_InstanceID);
        #else
          vIZ = 0.; vInst = 0.;
        #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uTime; uniform float uR0; uniform float uR1; uniform float uD; uniform float uN; uniform vec3 uGlow; uniform float uLevel;
        varying vec3 vLoc; varying float vIZ; varying float vVZ; varying float vInst;
        float h11(float n) { return fract(sin(n * 91.345) * 47453.53); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float rr = length(vLoc.xy);
        float face = smoothstep(uD * .5 - .05, uD * .5 + .02, abs(vLoc.z));
        float ringId = floor(vInst / uN + .001), segId = vInst - ringId * uN;
        // lathe grooves: bands of slightly different finish, finer than a pixel far away (fwidth fades them)
        float bandW = fwidth(rr * 140.);
        float band = h11(floor(rr * 140.)) * (1. - smoothstep(.35, .9, bandW));
        float groove = (sin(rr * 880.) * .5 + .5) * (1. - smoothstep(.15, .6, fwidth(rr * 140.)));
        roughnessFactor = clamp(roughnessFactor * (.62 + band * .55) + groove * .06 * face, .1, .9);
        diffuseColor.rgb *= mix(1., .86 + band * .26, face);
        // engraved index ticks just inside the outer edge, every 2 degrees, longer every 10
        float deg = atan(vLoc.y, vLoc.x) * 57.29578;
        float dT = abs(fract(deg * .5 + .5) - .5), wT = fwidth(deg * .5) * .9;
        float dM = abs(fract(deg * .1 + .5) - .5), wM = fwidth(deg * .1) * .9;
        float inMinor = step(uR1 - .15, rr) * step(rr, uR1 - .06);
        float inMajor = step(uR1 - .26, rr) * step(rr, uR1 - .05);
        float tick = max((1. - smoothstep(wT * .6, wT * 1.6, dT)) * inMinor, (1. - smoothstep(wM * .6, wM * 1.6, dM)) * inMajor) * face;
        tick *= 1. - smoothstep(.25, .5, wT);  // too fine to draw far away: let them go
        // a recessed seam around the middle of the face
        float rm = mix(uR0, uR1, .44);
        float wS = fwidth(rr);
        float seam = (1. - smoothstep(wS * .8, wS * 2.2, abs(rr - rm))) * face;
        float lip = (1. - smoothstep(wS * 2., wS * 5., abs(rr - rm))) * face;
        diffuseColor.rgb *= 1. - tick * .55 - lip * .35;
        roughnessFactor = mix(roughnessFactor, .75, max(tick, lip * .6));
        float seamOn = step(.58, h11(ringId * 7.13 + segId * 1.37 + 3.1));
        float tickGlow = step(.82, h11(ringId * 3.7 + segId * 11.1));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float inner = 1. - smoothstep(0., .07, rr - uR0);
        float pulse = pow(max(0., sin(vIZ * .22 + uTime * 2.6)), 10.);
        // the inner wall is not a flat lit slab: two light strips run round it, broken into panels
        float wall = inner * (1. - face);
        float zz = vLoc.z / uD + .5, fz = fwidth(zz);
        float strip = max(1. - smoothstep(.035, .035 + fz * 2., abs(zz - .2)), 1. - smoothstep(.035, .035 + fz * 2., abs(zz - .8)));
        float gD = abs(fract(deg / 12. + .5) - .5), gW = fwidth(deg / 12.);
        float gap = smoothstep(gW * .7, gW * 2. + .012, gD);
        float k = wall * gap * (.14 + strip * .9 + pulse * (.25 + strip * 1.3)) + inner * face * (.5 + pulse * .9);
        // light running in the seam, brightening as each pulse passes
        k += seam * seamOn * (.5 + pulse * 1.4) + tick * tickGlow * .35;
        // segments right beside the lens stay dark metal: no flat bright slabs at the frame edge
        float nearK = smoothstep(3., 10., vVZ);
        totalEmissiveRadiance += uGlow * k * uLevel * nearK;
        diffuseColor.rgb *= mix(.35, 1., nearK);`);
  };
  return { m, u };
}

type SegInst = { ring: number; seg: number; span: number; base: number; dir: number; seed: number };
function Segments({ kind }: { kind: 'tunnel' | 'arcs' | 'gate' }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const spec = kind === 'tunnel' ? { r0: T_R0, r1: T_R1, d: T_D, n: T_SEG, gap: 0.05, rings: N_T, tint: '#3d86ff' }
    : kind === 'arcs' ? { r0: A_R0, r1: A_R1, d: A_D, n: A_SEG, gap: 0.9, rings: N_T, tint: '#a9d6ff' }
    : { r0: G_R0, r1: G_R1, d: G_D, n: G_SEG, gap: 0.06, rings: 1, tint: '#5aa0ff' };
  const span = (Math.PI * 2) / spec.n - spec.gap;
  const geo = useMemo(() => sectorGeo(spec.r0, spec.r1, span, spec.d, kind === 'arcs' ? 0.02 : 0.05), [spec.r0, spec.r1, span, spec.d, kind]);
  const { m, u } = useMemo(() => (RING_FINISH === 'classic' ? classicMaterial(spec.r0, spec.d, spec.tint) : segmentMaterial(spec.r0, spec.r1, spec.d, spec.tint, spec.n)), [spec.r0, spec.r1, spec.d, spec.tint, spec.n]);
  const inst = useMemo(() => {
    const R = rng(kind === 'tunnel' ? 3 : kind === 'arcs' ? 5 : 7); const a: SegInst[] = [];
    for (let j = 0; j < spec.rings; j++) for (let k = 0; k < spec.n; k++) a.push({ ring: j, seg: k, span, base: (k / spec.n) * Math.PI * 2 + j * 0.37, dir: (j % 2 ? -1 : 1) * (kind === 'arcs' ? -1 : 1), seed: R() });
    return a;
  }, [kind, spec.rings, spec.n, span]);
  const o = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => { if (ref.current) ref.current.count = inst.length; }, [inst]);
  useFrame((st, dt) => {
    const im = ref.current; if (!im || director.world !== 'ring') return;
    const r = progressOf('hero'); const t = st.clock.elapsedTime;
    const camZ = st.camera.position.z;
    u.uTime.value += dt;
    let last = -1;
    for (let i = 0; i < inst.length; i++) {
      const s = inst[i];
      let e: number, z: number, scale = 1, rot: number, fly = 0;
      if (kind === 'gate') {
        // segments fly in from the dark and lock into a ring around the mark
        e = smooth(0.1 + s.seed * 0.06, 0.24 + s.seed * 0.06, r);
        fly = 1 - e;
        z = -0.35 + fly * (5 + s.seed * 6);
        rot = s.base + t * 0.05 + fly * 1.4;
        scale = 1 + fly * 1.6;
      } else {
        const st0 = 0.28 + s.ring * 0.008;
        e = smooth(st0, st0 + 0.1, r);
        fly = 1 - e;
        z = Z0 - s.ring * ZS - fly * 10;
        rot = s.base + t * 0.04 * s.dir + fly * 0.9 * s.dir;
        scale = 1 + fly * 0.35;
      }
      // rings behind the camera or lost in the fog ahead are skipped entirely
      const hide = e < 0.002 || z > camZ + 1.5 || z < camZ - 115;
      if (!hide) last = i;
      o.position.set(0, 0, z);
      o.rotation.set(0, 0, rot);
      o.scale.setScalar(hide ? 0.0001 : scale);
      o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
    // draw only up to the last visible segment (ring-major order keeps instance ids, and so the seam
    // pattern, stable). Before the tunnel arrives a single collapsed instance stays in the draw so the
    // mesh remains visible to the loader's shader warm-up (compile skips invisible objects).
    im.count = Math.max(1, last + 1);
    u.uLevel.value = kind === 'gate' ? 0.4 + smooth(0.22, 0.34, r) * 1.2 : smooth(0.34, 0.5, r) * (1 - smooth(0.94, 1, r) * 0.8);
  });
  return <instancedMesh ref={ref} args={[geo, m, inst.length]} frustumCulled={false} />;
}

/* ---------- HUD circles: a fine line with tick marks inside every ring (igloo-style instrumentation) ---------- */
function HudRings() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const COUNT = N_T + 1;
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uO: { value: 0 }, uTime: { value: 0 } },
    vertexShader: /* glsl */`varying vec2 vP; varying float vI; varying float vZ;
      void main(){ vP = position.xy; vI = float(gl_InstanceID); vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.); vZ = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */`uniform float uO; uniform float uTime; varying vec2 vP; varying float vI; varying float vZ;
      void main(){
        float r = length(vP); float a = atan(vP.y, vP.x) / 6.2831853 + .5;
        float w = fwidth(r);
        float line = 1. - smoothstep(0., w * 1.4, abs(r - 1.));
        float ticks = (1. - smoothstep(0., w * 1.2, abs(r - .965))) * step(.82, fract(a * 72.));
        float major = (1. - smoothstep(0., w * 1.2, abs(r - .945))) * step(.9, fract(a * 8. + .05));
        float arc = step(fract(a + uTime * .02 * (mod(vI, 2.) < .5 ? 1. : -1.) + vI * .17), .28);
        float k = line * (.25 + arc * .75) + ticks * .5 + major * .9;
        float fade = exp(-vZ * .016) * smoothstep(1., 5., vZ);
        float a2 = k * uO * fade;
        gl_FragColor = vec4(vec3(.45, .72, 1.3) * a2, a2);
      }`,
  }), []);
  const geo = useMemo(() => new THREE.RingGeometry(0.9, 1.06, 192, 1), []);
  const m = useMemo(() => new THREE.Object3D(), []);
  useFrame((_, dt) => {
    const im = ref.current; if (!im || director.world !== 'ring') return;
    const r = progressOf('hero');
    mat.uniforms.uTime.value += dt;
    mat.uniforms.uO.value = Math.max(0, smooth(0.04, 0.16, r) * 0.6 + smooth(0.34, 0.5, r) * 0.4 - smooth(0.92, 1, r));
    for (let j = 0; j < COUNT; j++) {
      if (j === 0) { m.position.set(0, 0, -0.3); m.scale.setScalar(3.95); }
      else { const st0 = 0.28 + (j - 1) * 0.008; const e = smooth(st0, st0 + 0.1, r); m.position.set(0, 0, Z0 - (j - 1) * ZS - (1 - e) * 10); m.scale.setScalar(e > 0.01 ? 5.25 : 0.0001); }
      m.rotation.set(0, 0, j * 0.4); m.updateMatrix(); im.setMatrixAt(j, m.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[geo, mat, COUNT]} frustumCulled={false} />;
}

/* ---------- light streaks racing along the tunnel walls ---------- */
function Streaks() {
  const geo = useMemo(() => {
    const R = rng(64); const lines: THREE.Vector3[][] = [], w: number[] = [], sd: number[] = [], gn: number[] = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2 + R() * 0.08; const rad = 4.6 + R() * 0.8;
      const z0 = -4 - R() * 10, z1 = -190 - R() * 20; const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 60; k++) { const t = k / 60; const z = z0 + (z1 - z0) * t; const aa = a + t * 0.9; pts.push(new THREE.Vector3(Math.cos(aa) * rad, Math.sin(aa) * rad, z)); }
      // built from the far end, so the comets travel toward the camera
      lines.push(pts.reverse()); w.push(0.03 + R() * 0.05); sd.push(R()); gn.push(0.45 + R() * 0.6);
    }
    return buildRibbons(lines, w, sd, (p) => new THREE.Vector3(p.x, p.y, 0).normalize(), gn);
  }, []);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 }, uSpeed: { value: 0.22 }, uColA: { value: new THREE.Color(0.05, 0.2, 0.9) }, uColB: { value: new THREE.Color(0.4, 0.72, 1.6) }, uFogFar: { value: 120 }, uDraw: { value: 1 }, uFaceFade: { value: 0 }, uComet: { value: 2.2 } },
    vertexShader: flowVertex, fragmentShader: flowFragment,
  }), []);
  const vel = useRef(0);
  useFrame((_, dt) => {
    const r = progressOf('hero');
    vel.current += (Math.min(1, Math.abs(scrollState.v) / 30) - vel.current) * Math.min(1, dt * 3);
    mat.uniforms.uTime.value += dt * (1 + vel.current * 2.5);
    mat.uniforms.uOpacity.value = smooth(0.44, 0.54, r) * (1 - smooth(0.9, 1, r)) * (0.5 + vel.current * 0.9);
  });
  return <mesh geometry={geo} material={mat} frustumCulled={false} />;
}

/* ---------- soft aura behind the mark ---------- */
function Aura() {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uO: { value: 1 }, uTime: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: /* glsl */`uniform float uO; uniform float uTime; varying vec2 vUv;
      void main(){ vec2 p = vUv - .5; float d = length(p) * 2.;
        float halo = exp(-d * d * 6.) * .2 + exp(-d * 3.4) * .07;
        float a = halo * uO * (.9 + .1 * sin(uTime * .7)); gl_FragColor = vec4(vec3(.2, .42, 1.) * a, a); }`,
  }), []);
  useFrame((_, dt) => { mat.uniforms.uTime.value += dt; mat.uniforms.uO.value = 1 - smooth(0.3, 0.46, progressOf('hero')); });
  return <mesh material={mat} position={[0, 0, -3]}><planeGeometry args={[22, 22]} /></mesh>;
}

/* ---------- the light at the end: a soft glow that grows as you approach ---------- */
function EndGlow() {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uO: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform float uO; varying vec2 vUv; void main(){ float d = length(vUv - .5) * 2.; float a = (exp(-d * d * 9.) * .5 + exp(-d * 4.) * .12) * uO; gl_FragColor = vec4(vec3(.3, .55, 1.2) * a, a); }`,
  }), []);
  useFrame(() => { const r = progressOf('hero'); mat.uniforms.uO.value = smooth(0.45, 0.7, r) * (1 - smooth(0.95, 1, r)); });
  return <mesh material={mat} position={[0, 0, -236]}><planeGeometry args={[60, 60]} /></mesh>;
}

/* ---------- hotspots around the mark (copy in content/film.ts) ---------- */
const RING_ANCHORS = [
  { id: 'sovereign', pos: new THREE.Vector3(-3.0, 1.55, 0.2) },
  { id: 'custom', pos: new THREE.Vector3(3.05, 1.05, 0.2) },
  { id: 'governed', pos: new THREE.Vector3(-1.4, -2.95, 0.2) },
];

export default function RingWorld() {
  const root = useRef<THREE.Group>(null);
  const mark = useRef<THREE.Group>(null);
  const disc = useRef<THREE.Group>(null);
  const hs = useMemo(() => ({ value: 0 }), []);
  const { discGeo, bGeo, rimGeo } = useMark();
  const mats = useMemo(() => ({
    disc: new THREE.MeshPhysicalMaterial({ color: '#f2f5fb', metalness: 0.02, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 1.25, emissive: new THREE.Color('#9cc4ff'), emissiveIntensity: 0 }),
    b: new THREE.MeshStandardMaterial({ color: '#06080d', metalness: 0.4, roughness: 0.35, emissive: new THREE.Color('#1a4bd6'), emissiveIntensity: 0.25, envMapIntensity: 1 }),
    rim: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.8, 1.6), toneMapped: false, transparent: true, opacity: 0.6 }),
  }), []);
  useFrame((st) => {
    const on = director.world === 'ring';
    if (root.current) root.current.visible = on;
    if (!on) return;
    const r = progressOf('hero');
    const t = st.clock.elapsedTime;
    // phones: the "Who we are" shot is framed for a wide screen with the mark to the right of the text.
    // On a tall screen the text sits on top, so bring the mark back under the camera and a little lower.
    if (root.current) {
      const tall = clamp((1.25 - st.size.width / Math.max(1, st.size.height)) / 0.6);
      const w = smooth(0.12, 0.2, r) * (1 - smooth(0.31, 0.37, r));
      root.current.position.x = director.chapter === 'hero' ? director.target.x * 0.82 * tall : 0;
      // (upright phones have a camera path of their own, with the mark above the words: nothing to shift)
      root.current.position.y = isTallFrame(st.size.width / Math.max(1, st.size.height)) ? 0 : -5.2 * tall * w;
    }
    // idle: the mark hangs in the air and turns a little toward the pointer
    if (mark.current) {
      const still = 1 - smooth(0.3, 0.42, r);
      mark.current.rotation.y = (Math.sin(t * 0.25) * 0.1 + st.pointer.x * 0.16) * still;
      mark.current.rotation.x = (Math.sin(t * 0.21) * 0.04 - st.pointer.y * 0.08) * still;
    }
    // the disc flies ahead down the tunnel and becomes the light at its end
    if (disc.current) {
      const go = smooth(0.36, 0.64, r);
      disc.current.position.z = -232 * Math.pow(go, 1.5);
      disc.current.scale.setScalar(1 + smooth(0.5, 1, r) * 6);
      // the B never rolls: it stays upright and readable all the way down the tunnel
      disc.current.rotation.z = 0;
    }
    // the opening silk powers the mark up: the disc and its B flare as the charge arrives, then glow softly
    const flare = chargeFlare();
    mats.disc.emissiveIntensity = smooth(0.4, 0.62, r) * 0.6 + flare * 0.42;
    mats.b.emissiveIntensity = 0.25 + smooth(0.4, 0.62, r) * 0.8 + flare * 0.9 + introState.power * 0.15;
    mats.rim.opacity = Math.min(1, 0.6 + smooth(0.3, 0.6, r) * 0.4 + flare * 0.4);
    // the rim of the disc rings out brightly for that moment (bloom carries it)
    mats.rim.color.setRGB(0.55, 0.8, 1.6).multiplyScalar(1 + flare * 1.8);
    hs.value = smooth(0.03, 0.08, r) * (1 - smooth(0.17, 0.22, r));
  });
  return (
    <group ref={root}>
      <Aura />
      <group ref={mark}>
        <group ref={disc}>
          <mesh geometry={discGeo} material={mats.disc} />
          <mesh geometry={bGeo} material={mats.b} />
          <mesh geometry={rimGeo} material={mats.rim} />
        </group>
        <MarkDots />
      </group>
      <Segments kind="gate" />
      <Segments kind="tunnel" />
      <Segments kind="arcs" />
      <HudRings />
      <Streaks />
      <EndGlow />
      <HotspotAnchors anchors={RING_ANCHORS} opacity={hs} world="ring" />
    </group>
  );
}
