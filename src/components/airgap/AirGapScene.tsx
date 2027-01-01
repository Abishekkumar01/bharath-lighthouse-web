'use client';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SceneCanvas, useDrive, useLabels, clamp, ease } from '@/components/scene3d/core';
import { Studio, edges, mat, rbox } from '@/components/scene3d/kit';
import { addMat, haloTexture, poolMat } from '@/components/scene3d/materials';
import '@/components/scene3d/scene3d.css';

/* The air gap, as one picture anyone can read.
   Two lands with a deep gap between them.
   Left: the public internet, a turning globe of connections. A bridge runs from it towards the department
   and simply ends at the edge. Requests run along it and fall into the gap; others fly straight across
   and break on the shield.
   Right: the department's AI, under a shield dome: the models at the centre with a beam of light above
   them, officers' terminals around, the department's knowledge and the audit log behind.
   The page chooses what the scene shows (ctl.mode):
     0 no way in       requests from outside fall into the gap or break on the shield
     1 no way out      anything heading out is turned back at the shield
     2 work carries on the traffic inside, at full strength
     3 kill switch     ctl.kill stops everything inside at once
   ctl.probes is a counter the page raises when the visitor sends their own request from outside;
   ctl.yaw is the visitor's drag (radians around the scene). */

export type AirGapCtl = { mode: number; kill: boolean; probes: number; yaw: number; dragging?: boolean; onBlocked?: (byVisitor: boolean) => void };

const GAP = 1.3;                    // half-width of the gap
const IN = 4.75;                    // centre of the department's side (x)
const R = 3.05;                     // shield radius
const GLOBE = new THREE.Vector3(-5.0, 1.54, 0), GR = 1.24;
const DECK = 0.6;                   // height of the bridge
const B0 = -3.85, B1 = -GAP + 0.3;  // the bridge runs from B0 and ends just past the edge
const CORE_TOP = 1.72;
const AMBER = new THREE.Color('#ffb454');
const ICE = new THREE.Color('#a9d6ff');
const WHITE = new THREE.Color('#f2f8ff');
const GREY = new THREE.Color('#9db1cc');

function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** ground: faint grid that dissolves outwards, with a lit edge along the gap */
function groundMat(w: number, d: number, gapOnRight: boolean) {
  return addMat(/* glsl */ `
    varying vec2 vUv; uniform vec2 uS; uniform float uSide; uniform float uO; uniform vec2 uC; uniform float uT;
    void main(){
      vec2 p = (vUv - 0.5) * uS;
      float e = (uSide > 0.5 ? (1.0 - vUv.x) : vUv.x) * uS.x;            // distance from the gap edge
      vec2 g = abs(fract(p / 0.5) - 0.5);
      float grid = (1.0 - smoothstep(0.0, 0.03, min(g.x, g.y))) * 0.075;
      float fade = 1.0 - smoothstep(2.6, 7.2, length(p - uC));
      float edge = exp(-e * 5.0) * 0.75 + exp(-e * 0.9) * 0.1;
      float sweep = exp(-pow((length(p - uC) - mod(uT * 0.7, 9.0)) * 1.6, 2.0)) * 0.05;
      float a = ((grid + sweep) * fade + edge * (1.0 - smoothstep(0.42, 0.5, abs(vUv.y - 0.5)))) * uO;
      gl_FragColor = vec4(vec3(0.42, 0.68, 1.0) * a, a * 0.7);
    }`, { uS: { value: new THREE.Vector2(w, d) }, uSide: { value: gapOnRight ? 1 : 0 }, uO: { value: 1 }, uC: { value: new THREE.Vector2(0, 0) }, uT: { value: 0 } });
}

type Seg = { a: THREE.Vector3; b: THREE.Vector3 };
const TERM_A = [-66, -33, 0, 33, 66].map((d) => (d * Math.PI) / 180);
const CAMS: { p: [number, number, number]; t: [number, number, number] }[] = [
  { p: [-0.7, 3.5, 14.9], t: [-0.15, 1.3, 0] },
  { p: [0.9, 3.3, 13.0], t: [1.5, 1.3, 0] },
  { p: [5.2, 4.3, 11.6], t: [4.0, 1.2, 0] },
  { p: [3.2, 3.4, 11.8], t: [3.7, 1.2, 0.2] },
];
const WIDE = { p: [0.2, 4.4, 15.6] as [number, number, number], t: [0, 1.35, 0] as [number, number, number] };
const MAXP = 420, HITS = 6;
const UP = new THREE.Vector3(0, 1, 0);

/* Phones and tablets: the shared canvas shell draws at 1.5x at most on mobile GPUs, which reads soft on a dense
   phone screen. This scene is small there, so it draws at up to 2x, and goes back to the shell's own value for
   good if frames run slow. From 1024px up nothing is changed. */
function PhoneSharpness() {
  const setDpr = useThree((s) => s.setDpr);
  const st = useRef({ want: 0, base: 0, last: 0, acc: 0, n: 0, skip: 120, slow: 0 });
  useEffect(() => {
    if (matchMedia('(max-width: 1023px)').matches) st.current.want = Math.min(window.devicePixelRatio || 1, 2);
  }, []);
  useFrame((state) => {
    const s = st.current; if (!s.want) return;
    const now = performance.now(), cur = state.viewport.dpr;
    if (!s.base) { s.base = cur; if (s.want <= cur + 0.01) { s.want = 0; return; } }
    // the shell puts its own value back whenever it re-renders (the scene leaving or entering the screen)
    if (Math.abs(cur - s.want) > 0.01) { setDpr(s.want); s.last = 0; return; }
    const dt = now - s.last; s.last = now;
    if (dt <= 0 || dt > 100) return;               // first frame, or the scene was paused
    if (s.skip > 0) { s.skip--; return; }          // shaders compiling, the arrival move
    s.acc += dt;
    if (++s.n < 90) return;
    const avg = s.acc / s.n; s.acc = 0; s.n = 0;
    s.slow = avg > 24 ? s.slow + 1 : 0;            // under about 42 frames a second, twice running
    if (s.slow >= 2) { s.want = 0; setDpr(s.base); }
  });
  return null;
}

function Scene({ ctl }: { ctl: RefObject<AirGapCtl> }) {
  const drive = useDrive();
  const { camera, size, viewport } = useThree();

  const r = useMemo(() => {
    const rand = rng(11);
    const world = new THREE.Group();

    /* ---------- the two lands and the gap ---------- */
    const landMat = mat.dark('#090d14');
    const mkLand = (x0: number, x1: number, d: number, cx: number, right: boolean) => {
      const w = x1 - x0;
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, 3, d), landMat); body.position.set((x0 + x1) / 2, -1.5, 0); world.add(body);
      const gm = groundMat(w, d, right); gm.uniforms.uC.value.set(cx - (x0 + x1) / 2, 0);
      const top = new THREE.Mesh(new THREE.PlaneGeometry(w, d), gm); top.rotation.x = -Math.PI / 2; top.position.set((x0 + x1) / 2, 0.004, 0); world.add(top);
      const ex = right ? x1 : x0;
      const lip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, d * 0.86), mat.led('#8fc0ff')); lip.position.set(ex, 0.0, 0); world.add(lip);
      // the cliff face: light at the top, falling into the dark
      const face = new THREE.Mesh(new THREE.PlaneGeometry(d * 0.86, 3), addMat(/* glsl */ `varying vec2 vUv; void main(){ float a = pow(vUv.y, 5.0) * 0.34 + pow(vUv.y, 1.5) * 0.05; float s = 1.0 - smoothstep(0.4, 0.5, abs(vUv.x - 0.5)); a *= s; gl_FragColor = vec4(vec3(0.3, 0.56, 1.0) * a, a * 0.6); }`, {}));
      face.rotation.y = right ? Math.PI / 2 : -Math.PI / 2; face.position.set(ex + (right ? 0.004 : -0.004), -1.5, 0); world.add(face);
      return gm;
    };
    const gOut = mkLand(-13, -GAP, 10, GLOBE.x, true);
    const gIn = mkLand(GAP, 13, 10, IN, false);
    const mist = new THREE.Mesh(new THREE.PlaneGeometry(GAP * 2 + 2.5, 9), poolMat(new THREE.Color('#2a63ff'), 0.34)); mist.rotation.x = -Math.PI / 2; mist.position.set(0, -2.6, 0); world.add(mist);

    /* ---------- the department's side (built around its own centre; the page turns it into place) ---------- */
    const inside = new THREE.Group();
    // the models: a tapering tower with light between its floors
    const coreLed = mat.led('#a9d6ff');
    const tower = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const w = 1.55 - i * 0.16, g = rbox(w, 0.25, w * 0.78, 0.045);
      const m = new THREE.Mesh(g, mat.graphite('#18202d')); m.position.y = 0.145 + i * 0.33; tower.add(m);
      const e = edges(g, '#a9d6ff', 0.34); e.position.copy(m.position); tower.add(e);
      if (i < 4) { const l = new THREE.Mesh(new THREE.BoxGeometry(w - 0.24, 0.05, w * 0.78 - 0.2), coreLed); l.position.y = 0.31 + i * 0.33; tower.add(l); }
    }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.06, 32), coreLed); cap.position.y = CORE_TOP - 0.1; tower.add(cap);
    inside.add(tower);
    // the beam above the models
    const beamFrag = /* glsl */ `varying vec2 vUv; uniform float uO; uniform vec3 uC; void main(){ float a = pow(1.0 - vUv.y, 1.7) * uO; gl_FragColor = vec4(uC * a, a * 0.5); }`;
    const beamMat = addMat(beamFrag, { uO: { value: 0.5 }, uC: { value: new THREE.Color('#9cc8ff') } });
    const beamSoftMat = addMat(beamFrag, { uO: { value: 0.1 }, uC: { value: new THREE.Color('#6fa8ff') } });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.17, 2.7, 24, 1, true), beamMat); beam.position.y = CORE_TOP + 1.3; inside.add(beam);
    const beamSoft = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.55, 2.3, 24, 1, true), beamSoftMat); beamSoft.position.y = CORE_TOP + 1.1; inside.add(beamSoft);
    const corePoolMat = poolMat(new THREE.Color('#3d8bff'), 0.34);
    const corePool = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), corePoolMat); corePool.rotation.x = -Math.PI / 2; corePool.position.y = 0.01; inside.add(corePool);
    // rings on the floor
    [1.25, 2.15].forEach((rr, i) => { const t = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.006, 6, 96), mat.glow('#a9d6ff', i ? 0.22 : 0.34)); t.rotation.x = Math.PI / 2; t.position.y = 0.012; inside.add(t); });
    const footMat = mat.led('#7fb4ff');
    const foot = new THREE.Mesh(new THREE.TorusGeometry(R, 0.016, 8, 160), footMat); foot.rotation.x = Math.PI / 2; foot.position.y = 0.014; inside.add(foot);
    // officers' terminals, in an arc at the front
    const screens: THREE.MeshBasicMaterial[] = [];
    const paths: Seg[] = [];
    TERM_A.forEach((a) => {
      const t = new THREE.Group(); t.position.set(Math.sin(a) * 2.1, 0, Math.cos(a) * 2.1); t.rotation.y = a;
      const base = new THREE.Mesh(rbox(0.5, 0.05, 0.32, 0.02), mat.graphite()); base.position.y = 0.025; t.add(base);
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.03), mat.steel()); neck.position.set(0, 0.12, -0.06); t.add(neck);
      const back = new THREE.Mesh(rbox(0.5, 0.33, 0.025, 0.012), mat.dark()); back.position.set(0, 0.31, -0.065); back.rotation.x = -0.2; t.add(back);
      const sm = mat.led('#6f9fd6'); screens.push(sm);
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.28), sm); sc.position.set(0, 0.31, -0.05); sc.rotation.x = -0.2; t.add(sc);
      inside.add(t);
      paths.push({ a: new THREE.Vector3(IN + Math.sin(a) * 1.86, 0.035, Math.cos(a) * 1.86), b: new THREE.Vector3(IN + Math.sin(a) * 0.82, 0.035, Math.cos(a) * 0.82) });
    });
    // the department's knowledge: files on a rack
    const shelf = new THREE.Group(); shelf.position.set(-1.55, 0, -1.35); shelf.rotation.y = 0.5;
    const fileLed = mat.led('#7fb2ff');
    for (let i = 0; i < 7; i++) {
      const h = 0.56 + rand() * 0.2, g = rbox(0.1, h, 0.42, 0.012);
      const m = new THREE.Mesh(g, mat.graphite('#1a2230')); m.position.set((i - 3) * 0.15, h / 2, 0); shelf.add(m);
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.01, 0.34), fileLed); l.position.set((i - 3) * 0.15, h + 0.005, 0); shelf.add(l);
    }
    inside.add(shelf);
    // the audit log: a column that fills with amber entries
    const audit = new THREE.Group(); audit.position.set(1.6, 0, -1.3);
    const col = new THREE.Mesh(rbox(0.3, 1.36, 0.3, 0.02), mat.dark('#0d1118')); col.position.y = 0.68; audit.add(col);
    const strips: THREE.MeshBasicMaterial[] = [];
    for (let i = 0; i < 10; i++) { const m = mat.led('#ffb454'); strips.push(m); const s = new THREE.Mesh(new THREE.BoxGeometry(0.314, 0.04, 0.314), m); s.position.y = 0.15 + i * 0.118; audit.add(s); }
    inside.add(audit);
    const pKnow: Seg = { a: new THREE.Vector3(IN - 0.75, 0.035, -0.45), b: new THREE.Vector3(IN - 1.4, 0.035, -1.12) };
    const pAudit: Seg = { a: new THREE.Vector3(IN + 0.75, 0.035, -0.45), b: new THREE.Vector3(IN + 1.5, 0.035, -1.1) };
    // kill switch
    const ks = new THREE.Group(); ks.position.set(-2.0, 0, 1.15);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.42, 28), mat.graphite()); ped.position.y = 0.21; ks.add(ped);
    const ksLed = mat.led('#5f7da3');
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 28), ksLed); btn.position.y = 0.45; ks.add(btn);
    const ksRing = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.009, 8, 40), ksLed); ksRing.rotation.x = Math.PI / 2; ksRing.position.y = 0.425; ks.add(ksRing);
    inside.add(ks);
    // traces on the floor
    const tr: number[] = [];
    [...paths, pKnow, pAudit].forEach((s) => tr.push(s.a.x - IN, 0.02, s.a.z, s.b.x - IN, 0.02, s.b.z));
    inside.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(tr, 3)), mat.line('#a9d6ff', 0.24)));
    // the sealed gate at the edge: where a bridge would land, and nothing does
    const gate = new THREE.Group(); gate.position.set(-IN + GAP + 0.2, 0, 0);
    const slab = new THREE.Mesh(rbox(0.16, 1.0, 1.25, 0.03), mat.graphite('#161d29')); slab.position.y = 0.5; gate.add(slab);
    const ge = edges(rbox(0.16, 1.0, 1.25, 0.03), '#a9d6ff', 0.3); ge.position.y = 0.5; gate.add(ge);
    const lockMat = mat.led('#a9d6ff');
    const lock = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.014, 8, 48), lockMat); lock.rotation.y = Math.PI / 2; lock.position.set(-0.09, 0.56, 0); gate.add(lock);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.9), lockMat); bar.position.set(-0.09, 0.56, 0); gate.add(bar);
    inside.add(gate);
    // the shield
    const domeMat = addMat(/* glsl */ `
      varying vec3 vP; varying vec3 vN; varying vec3 vV; uniform float uT; uniform float uRise; uniform float uO; uniform vec4 uHit[${HITS}];
      float hex(vec2 p){ p.x *= 1.1547; p.y += mod(floor(p.x), 2.0) * 0.5; p = abs(fract(p) - 0.5); return abs(max(p.x * 1.5 + p.y, p.y * 2.0) - 1.0); }
      void main(){
        float h = vP.y / ${R.toFixed(2)};
        if (h > uRise) discard;
        float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.6);
        vec2 q = vec2(atan(vP.z, vP.x) * 5.4, asin(clamp(h, 0.0, 1.0)) * 5.4);
        float cells = (1.0 - smoothstep(0.0, 0.07, hex(q))) * (1.0 - smoothstep(0.55, 0.92, h));
        float footG = exp(-h * 16.0) * 0.6;
        float rim = exp(-(uRise - h) * 30.0) * (1.0 - step(0.995, uRise)) * 0.8;
        float scan = exp(-pow((h - fract(uT * 0.09)) * 7.0, 2.0)) * 0.05;
        float a = fres * 0.5 + cells * 0.05 + footG + rim + scan;
        vec3 c = vec3(0.36, 0.63, 1.0) * a;
        for (int i = 0; i < ${HITS}; i++) {
          float age = uHit[i].w;
          if (age < 0.0) continue;
          float d = distance(vP, uHit[i].xyz);
          float ring = exp(-pow((d - age * 1.7) * 5.0, 2.0)) * exp(-age * 1.7);
          float spot = exp(-d * d * 7.0) * exp(-age * 3.2);
          float lit = exp(-d * d * 0.9) * exp(-age * 1.5) * cells * 1.6;
          float k = ring * 0.7 + spot * 1.2 + lit;
          c += vec3(0.84, 0.93, 1.0) * k; a += k;
        }
        gl_FragColor = vec4(c * uO, a * uO * 0.7);
      }`,
    { uT: { value: 0 }, uRise: { value: 0 }, uO: { value: 1 }, uHit: { value: Array.from({ length: HITS }, () => new THREE.Vector4(0, 0, 0, -1)) } },
    /* glsl */ `varying vec3 vP; varying vec3 vN; varying vec3 vV;
      void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 72, 36, 0, Math.PI * 2, 0, Math.PI / 2), domeMat); dome.renderOrder = 5;
    inside.add(dome);

    /* ---------- the internet's side ---------- */
    const globe = new THREE.Group(); globe.position.copy(GLOBE); globe.rotation.z = 0.32;
    globe.add(new THREE.Mesh(new THREE.SphereGeometry(GR * 0.985, 40, 24), new THREE.MeshBasicMaterial({ color: '#070b12' })));
    const gl: number[] = [];
    for (let i = 1; i < 8; i++) { const la = -Math.PI / 2 + (i / 8) * Math.PI, y = Math.sin(la) * GR, rr = Math.cos(la) * GR; for (let k = 0; k < 64; k++) { const a0 = (k / 64) * Math.PI * 2, a1 = ((k + 1) / 64) * Math.PI * 2; gl.push(Math.cos(a0) * rr, y, Math.sin(a0) * rr, Math.cos(a1) * rr, y, Math.sin(a1) * rr); } }
    for (let i = 0; i < 12; i++) { const lo = (i / 12) * Math.PI * 2; for (let k = 0; k < 40; k++) { const a0 = -Math.PI / 2 + (k / 40) * Math.PI, a1 = -Math.PI / 2 + ((k + 1) / 40) * Math.PI; gl.push(Math.cos(a0) * Math.cos(lo) * GR, Math.sin(a0) * GR, Math.cos(a0) * Math.sin(lo) * GR, Math.cos(a1) * Math.cos(lo) * GR, Math.sin(a1) * GR, Math.cos(a1) * Math.sin(lo) * GR); } }
    const gridMat = new THREE.LineBasicMaterial({ color: '#6f8bb5', transparent: true, opacity: 0, depthWrite: false });
    globe.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(gl, 3)), gridMat));
    const nodes: THREE.Vector3[] = [];
    for (let i = 0; i < 80; i++) { const u = rand() * Math.PI * 2, vv = Math.acos(2 * rand() - 1); nodes.push(new THREE.Vector3(Math.sin(vv) * Math.cos(u), Math.cos(vv), Math.sin(vv) * Math.sin(u)).multiplyScalar(GR)); }
    const nodeMat = new THREE.PointsMaterial({ map: haloTexture(), color: '#b9cdea', size: 0.2, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    globe.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(nodes), nodeMat));
    // links across the globe, each one an arc lifted off the surface
    const arcs: THREE.Vector3[][] = []; const al: number[] = [];
    let guard = 0;
    while (arcs.length < 22 && guard++ < 400) {
      const a = nodes[Math.floor(rand() * nodes.length)], b = nodes[Math.floor(rand() * nodes.length)];
      const ang = a.angleTo(b); if (ang < 0.5 || ang > 2.2) continue;
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 24; k++) { const f = k / 24; pts.push(a.clone().lerp(b, f).normalize().multiplyScalar(GR * (1 + Math.sin(f * Math.PI) * 0.13 * ang))); }
      for (let k = 0; k < 24; k++) al.push(pts[k].x, pts[k].y, pts[k].z, pts[k + 1].x, pts[k + 1].y, pts[k + 1].z);
      arcs.push(pts);
    }
    const arcMat = new THREE.LineBasicMaterial({ color: '#9db8e0', transparent: true, opacity: 0, depthWrite: false });
    globe.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(al, 3)), arcMat));
    const auraMat = addMat(/* glsl */ `varying vec3 vN; varying vec3 vV; uniform float uO; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2) * uO; gl_FragColor = vec4(vec3(0.5, 0.64, 0.86) * f, f * 0.6); }`,
      { uO: { value: 0 } }, /* glsl */ `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`, false);
    globe.add(new THREE.Mesh(new THREE.SphereGeometry(GR * 1.02, 40, 24), auraMat));
    world.add(globe);
    const gPool = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 5.4), poolMat(new THREE.Color('#5a76a8'), 0.26)); gPool.rotation.x = -Math.PI / 2; gPool.position.set(GLOBE.x, 0.01, 0); world.add(gPool);
    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.01, 8, 96), mat.glow('#9db8e0', 0.4)); baseRing.rotation.x = Math.PI / 2; baseRing.position.set(GLOBE.x, 0.014, 0); world.add(baseRing);
    // the bridge: it leaves the globe, crosses the land and ends at the edge
    const len = B1 - B0;
    const deck = new THREE.Mesh(rbox(len, 0.07, 0.42, 0.02), mat.graphite('#1b2330')); deck.position.set((B0 + B1) / 2, DECK, 0); world.add(deck);
    const railMat = mat.led('#6f95c9');
    [-0.19, 0.19].forEach((z) => { const l = new THREE.Mesh(new THREE.BoxGeometry(len, 0.014, 0.014), railMat); l.position.set((B0 + B1) / 2, DECK + 0.045, z); world.add(l); });
    for (let x = B0 + 0.25; x < -GAP - 0.05; x += 0.78) { const py = new THREE.Mesh(new THREE.BoxGeometry(0.07, DECK, 0.26), mat.graphite('#141b26')); py.position.set(x, DECK / 2, 0); world.add(py); }
    const ramp = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(GLOBE.x + 0.45, GLOBE.y - GR + 0.12, 0), new THREE.Vector3(B0 - 0.35, DECK + 0.02, 0), new THREE.Vector3(B0 + 0.05, DECK + 0.02, 0)), 24, 0.035, 10), mat.graphite('#222b3a')); world.add(ramp);
    const endMat = mat.led('#eaf4ff');
    const end = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 0.46), endMat); end.position.set(B1, DECK, 0); world.add(end);
    const rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.009, 8, 56), mat.glow('#eaf4ff', 0)); m.rotation.y = Math.PI / 2; m.position.set(B1 + 0.04, DECK + 0.1, 0); m.visible = false; world.add(m); return { m, age: -1, big: false }; });

    /* ---------- every moving light is one point in a single draw ---------- */
    const pg = new THREE.BufferGeometry();
    const pPos = new Float32Array(MAXP * 3), pS = new Float32Array(MAXP), pC = new Float32Array(MAXP * 4);
    pg.setAttribute('position', new THREE.BufferAttribute(pPos, 3).setUsage(THREE.DynamicDrawUsage));
    pg.setAttribute('aS', new THREE.BufferAttribute(pS, 1).setUsage(THREE.DynamicDrawUsage));
    pg.setAttribute('aC', new THREE.BufferAttribute(pC, 4).setUsage(THREE.DynamicDrawUsage));
    const pm = addMat(/* glsl */ `uniform sampler2D uMap; varying vec4 vC; void main(){ float a = texture2D(uMap, gl_PointCoord).a * vC.a; gl_FragColor = vec4(vC.rgb * a, a); }`,
      { uMap: { value: haloTexture() }, uPx: { value: 600 } },
      /* glsl */ `attribute float aS; attribute vec4 aC; varying vec4 vC; uniform float uPx;
        void main(){ vC = aC; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aS * uPx / -mv.z; gl_Position = projectionMatrix * mv; }`);
    const points = new THREE.Points(pg, pm); points.frustumCulled = false; points.renderOrder = 8;

    // requests that take the bridge, and requests that try to fly straight across
    const road = Array.from({ length: 8 }, (_, i) => ({ off: i / 8 + rand() * 0.06, z: (rand() - 0.5) * 0.24, last: 0 }));
    const fly = Array.from({ length: 4 }, (_, i) => {
      const a = (rand() - 0.5) * 1.5, el = 0.35 + rand() * 0.75;
      const hit = new THREE.Vector3(-Math.cos(el) * Math.cos(a) * R, Math.sin(el) * R, Math.sin(a) * Math.cos(el) * R);
      return { off: i / 4 + rand() * 0.1, hit, from: new THREE.Vector3(GLOBE.x + 0.6, GLOBE.y + 0.5 + rand() * 0.6, (rand() - 0.5) * 1.2), last: 0 };
    });
    const arcOff = arcs.map(() => rand());
    return { world, inside, globe, coreLed, beamMat, beamSoftMat, corePoolMat, footMat, screens, strips, ksLed, lockMat, domeMat, gridMat, nodeMat, arcMat, auraMat, endMat, fileLed, paths, pKnow, pAudit, rings, points, pg, pPos, pS, pC, pm, road, fly, arcs, arcOff, gOut, gIn };
  }, []);

  const S = useRef({
    K: 0, tin: 0, w: [1, 0, 0, 0], logs: 4, lastX: [0, 0, 0, 0, 0], flash: [0, 0, 0, 0, 0], seen: 0,
    probes: [] as { t: number }[], leak: [0, 0, 0], hit: 0, n: 0, yaw: 0, sway: 1, vw: 0, vh: 0,
    cp: new THREE.Vector3(...WIDE.p), ct: new THREE.Vector3(...WIDE.t), init: false,
  }).current;
  const turn = useRef<THREE.Group>(null);
  const v = useMemo(() => new THREE.Vector3(), []);
  const v2 = useMemo(() => new THREE.Vector3(), []);
  const v3 = useMemo(() => new THREE.Vector3(), []);
  const c = useMemo(() => new THREE.Color(), []);

  const place = useLabels(useMemo(() => ['The public internet', 'Air gap', 'Department AI models', 'Officers', 'Audit log', 'Department knowledge', 'Kill switch', 'The bridge ends here', 'Turned back at the shield', 'Sealed gate', 'Shield'], []), 'ag-l');

  const put = (p: THREE.Vector3, s: number, col: THREE.Color, a: number) => {
    if (S.n >= MAXP || a <= 0.003) return;
    const i = S.n++;
    r.pPos[i * 3] = p.x; r.pPos[i * 3 + 1] = p.y; r.pPos[i * 3 + 2] = p.z;
    r.pS[i] = s; r.pC[i * 4] = col.r; r.pC[i * 4 + 1] = col.g; r.pC[i * 4 + 2] = col.b; r.pC[i * 4 + 3] = a;
  };
  const ringAt = (big: boolean) => { const g = r.rings.find((x) => x.age < 0) ?? r.rings[0]; g.age = 0; g.big = big; };
  /** a mark on the shield, in the dome's own coordinates */
  const shieldHit = (p: THREE.Vector3) => { (r.domeMat.uniforms.uHit.value as THREE.Vector4[])[S.hit++ % HITS].set(p.x, p.y, p.z, 0); };
  /** a request on the bridge: u 0..1 covers globe to bridge, the bridge, and the fall into the gap */
  const roadAt = (u: number, z: number, out: THREE.Vector3) => {
    const y0 = GLOBE.y - GR + 0.2;
    if (u < 0.16) { const f = ease(u / 0.16); return out.set(GLOBE.x + 0.45 + (B0 - GLOBE.x - 0.45) * f, y0 + (DECK + 0.13 - y0) * f * f, z * f); }
    if (u < 0.74) return out.set(B0 + (B1 - B0) * ((u - 0.16) / 0.58), DECK + 0.13, z);
    const f = (u - 0.74) / 0.26;
    return out.set(B1 + f * 0.85, DECK + 0.13 - f * f * 3.0, z * (1 + f));
  };

  useFrame(() => {
    const C = ctl.current; if (!C) return;
    const dt = drive.dt, t = drive.t, intro = drive.intro;
    const mode = clamp(C.mode, 0, 3) | 0;
    S.K += ((C.kill ? 1 : 0) - S.K) * (1 - Math.exp(-dt * 5));
    const K = S.K, liveK = 1 - K;
    for (let i = 0; i < 4; i++) S.w[i] += ((mode === i ? 1 : 0) - S.w[i]) * (1 - Math.exp(-dt * 3));
    S.tin += dt * liveK;

    /* arrival: the department's side turns into place, then the shield rises over it */
    const a = ease(clamp(intro / 1.8));
    if (turn.current) { turn.current.rotation.y = (1 - a) * -1.1; turn.current.scale.setScalar(0.88 + 0.12 * a); }
    const rise = ease(clamp((intro - 1.1) / 1.6));
    r.domeMat.uniforms.uRise.value = rise; r.domeMat.uniforms.uT.value = t;
    (r.domeMat.uniforms.uHit.value as THREE.Vector4[]).forEach((h) => { if (h.w >= 0) { h.w += dt; if (h.w > 3) h.w = -1; } });
    const outIn = clamp((intro - 0.2) / 1.5);
    r.gridMat.opacity = 0.2 * outIn; r.nodeMat.opacity = 0.95 * outIn; r.arcMat.opacity = 0.34 * outIn; r.auraMat.uniforms.uO.value = 0.75 * outIn;
    r.globe.rotation.y = t * 0.12;
    r.gOut.uniforms.uT.value = t; r.gIn.uniforms.uT.value = t;
    const live = clamp((intro - 2.3) / 0.9);

    /* camera: a wide establishing view, then the framing for the chosen part; the visitor can swing it */
    const cam = intro < 3.0 ? WIDE : CAMS[mode];
    const aspect = size.width / Math.max(1, size.height);
    const narrow = aspect < 1.25;   // phones: come closer and keep only the labels that matter
    const far = clamp(1.9 / aspect, 1, narrow ? 1.5 : 2.3);
    v.set(...cam.t); v2.set(...cam.p).sub(v).multiplyScalar(far).add(v);
    if (narrow && (mode === 0 || intro < 3.0)) { v.x += 0.45; v2.x += 0.45; }
    if (!S.init) { S.init = true; S.cp.copy(v2); S.ct.copy(v); }
    const ck = 1 - Math.exp(-dt * 1.5);
    S.cp.lerp(v2, ck); S.ct.lerp(v, ck);
    // the visitor's drag swings the finished camera around its target: one light smoothing, applied last, so the
    // view follows the hand directly. The pointer drift is held still while dragging so the two never pull against each other.
    S.yaw += (clamp(C.yaw, -0.6, 0.6) - S.yaw) * (1 - Math.exp(-dt * 16));
    S.sway += ((C.dragging ? 0 : 1) - S.sway) * (1 - Math.exp(-dt * (C.dragging ? 12 : 1.6)));
    v3.copy(S.cp).sub(S.ct).applyAxisAngle(UP, S.yaw).add(S.ct);
    camera.position.set(v3.x + drive.px * 0.5 * S.sway, v3.y - drive.py * 0.28 * S.sway, v3.z);
    camera.lookAt(S.ct);
    // labels are placed from this frame's camera, not the last one drawn, so they stay locked to the scene while it moves
    camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    // the picture sits a little below the middle of the frame, leaving the top for the headline
    if (S.vw !== size.width || S.vh !== size.height) {
      S.vw = size.width; S.vh = size.height;
      const pc = camera as THREE.PerspectiveCamera;
      if (aspect > 1.25) pc.setViewOffset(size.width, size.height, 0, -size.height * (size.width >= 1024 && size.width < 1280 ? 0 : 0.06), size.width, size.height); else pc.clearViewOffset();
    }
    r.pm.uniforms.uPx.value = (size.height * viewport.dpr) / (2 * Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360));

    S.n = 0;
    /* ---------- the internet: traffic running around the globe ---------- */
    r.globe.updateMatrixWorld();
    r.arcs.forEach((pts, i) => {
      const u = (t * 0.22 + r.arcOff[i]) % 1, f = u * 24, k = Math.min(23, f | 0);
      v.lerpVectors(pts[k], pts[k + 1], f - k).applyMatrix4(r.globe.matrixWorld);
      put(v, 0.16, WHITE, 0.8 * outIn * Math.sin(u * Math.PI));
    });
    /* ---------- requests on the bridge: they run out of bridge and fall ---------- */
    const rate = 0.15 + 0.05 * S.w[0];
    r.road.forEach((p) => {
      const u = (t * rate + p.off) % 1;
      if (p.last < 0.74 && u >= 0.74 && live > 0.5) { ringAt(false); C.onBlocked?.(false); }
      p.last = u;
      const fade = u < 0.06 ? u / 0.06 : u > 0.74 ? Math.pow(1 - (u - 0.74) / 0.26, 1.4) : 1;
      for (let k = 0; k < 4; k++) { roadAt(Math.max(0, u - k * 0.012), p.z, v); put(v, 0.36 - k * 0.07, GREY, (0.95 - k * 0.24) * fade * live); }
      roadAt(u, p.z, v); put(v, 0.12, WHITE, fade * live);
    });
    /* ---------- requests that try to fly across: they break on the shield ---------- */
    r.fly.forEach((p) => {
      const u = (t * 0.2 + p.off) % 1, go = clamp(u / 0.72);
      if (p.last < 0.72 && u >= 0.72 && live > 0.5 && rise > 0.9) { shieldHit(p.hit); C.onBlocked?.(false); }
      p.last = u;
      if (u >= 0.72) return;
      v3.copy(p.hit).setX(p.hit.x + IN);
      for (let k = 0; k < 5; k++) {
        const f = Math.max(0, go - k * 0.02), e = f * f * (3 - 2 * f);
        v.lerpVectors(p.from, v3, e); v.y += Math.sin(e * Math.PI) * 1.5;
        put(v, 0.34 - k * 0.055, GREY, (0.9 - k * 0.18) * Math.min(1, u / 0.06) * live * (0.45 + 0.55 * S.w[0]));
      }
    });
    /* ---------- the visitor's own request ---------- */
    while (S.seen < C.probes) { S.seen++; if (S.probes.length < 8) S.probes.push({ t: 0 }); }
    for (let i = S.probes.length - 1; i >= 0; i--) {
      const p = S.probes[i]; const before = p.t; p.t += dt / 2.3;
      if (before < 0.74 && p.t >= 0.74) { ringAt(true); C.onBlocked?.(true); }
      if (p.t >= 1) { S.probes.splice(i, 1); continue; }
      const fade = p.t > 0.74 ? Math.pow(1 - (p.t - 0.74) / 0.26, 1.2) : 1;
      for (let k = 0; k < 9; k++) { const u = p.t - k * 0.011; if (u < 0) break; roadAt(u, 0, v); put(v, 0.8 - k * 0.075, WHITE, (1 - k / 9) * fade); }
    }
    r.rings.forEach((g) => {
      if (g.age < 0) { g.m.visible = false; return; }
      g.age += dt; const d = g.big ? 1.2 : 0.7, f = g.age / d;
      if (f >= 1) { g.age = -1; g.m.visible = false; return; }
      g.m.visible = true; g.m.scale.setScalar(1 + ease(f) * (g.big ? 4.6 : 1.8));
      (g.m.material as THREE.MeshBasicMaterial).opacity = (1 - f) * (g.big ? 1 : 0.4);
    });
    r.endMat.color.copy(WHITE).multiplyScalar(0.7 + 0.3 * Math.sin(t * 2.4));

    /* ---------- inside: ask, look up, answer, log ---------- */
    const gain = (0.62 + 0.38 * S.w[2] + 0.15 * S.w[3]) * live * liveK;
    const LEN = 6;
    for (let k = 0; k < 5; k++) {
      const x = (S.tin + k * 1.2) % LEN, s = r.paths[k];
      if (x < 1.0) for (let j = 0; j < 4; j++) { v.lerpVectors(s.a, s.b, clamp(x - j * 0.05)); put(v, 0.36 - j * 0.07, ICE, (1 - j * 0.24) * gain); if (!j) put(v, 0.11, WHITE, gain); }
      if (x > 1.0 && x < 1.8) { const u = (x - 1.0) / 0.8; v.lerpVectors(r.pKnow.a, r.pKnow.b, 1 - Math.abs(2 * u - 1)); put(v, 0.3, ICE, 0.9 * gain); }
      if (x > 1.1 && x < 1.9) { v.lerpVectors(r.pAudit.a, r.pAudit.b, (x - 1.1) / 0.8); put(v, 0.3, AMBER, gain); }
      if (S.lastX[k] < 1.9 && x >= 1.9 && liveK > 0.5) S.logs++;
      if (x > 1.8 && x < 2.8) for (let j = 0; j < 4; j++) { v.lerpVectors(s.b, s.a, clamp(x - 1.8 - j * 0.05)); put(v, 0.42 - j * 0.08, WHITE, (1 - j * 0.24) * gain); if (!j) put(v, 0.13, WHITE, gain); }
      if (S.lastX[k] < 2.8 && x >= 2.8) S.flash[k] = 1;
      S.lastX[k] = x;
      S.flash[k] = Math.max(0, S.flash[k] - dt * 1.1);
      r.screens[k].color.setRGB(0.3, 0.44, 0.62).multiplyScalar((0.8 + 0.9 * S.flash[k]) * (0.22 + 0.78 * liveK));
    }
    const pulse = 0.74 + 0.26 * Math.sin(t * 1.6);
    r.coreLed.color.copy(ICE).lerp(AMBER, K).multiplyScalar(pulse * (1 - 0.7 * K));
    r.beamMat.uniforms.uO.value = 0.62 * pulse * a * (1 - 0.94 * K);
    r.beamSoftMat.uniforms.uO.value = 0.1 * pulse * a * (1 - 0.94 * K);
    r.corePoolMat.uniforms.uO.value = 0.34 * (0.75 + 0.25 * pulse) * (1 - 0.8 * K) * a;
    v.set(IN, CORE_TOP + 0.02, 0); put(v, 1.5, c.copy(ICE).lerp(AMBER, K), 0.55 * pulse * a * (1 - 0.6 * K));
    r.fileLed.color.set('#7fb2ff').multiplyScalar(0.3 + 0.7 * liveK);
    r.strips.forEach((m, i) => { m.color.copy(AMBER).multiplyScalar(i < S.logs % 11 ? 1 : 0.09); });
    r.ksLed.color.set('#5f7da3').lerp(AMBER, K).multiplyScalar(1 + 0.6 * K * (0.6 + 0.4 * Math.sin(t * 5)) + 0.6 * S.w[3] * (1 - K));
    r.footMat.color.set('#7fb4ff').multiplyScalar(0.8 + 0.2 * pulse);
    r.lockMat.color.copy(ICE).multiplyScalar(0.7 + 0.3 * Math.sin(t * 1.3));

    /* ---------- no way out: whatever heads for the shield is turned back ---------- */
    if (S.w[1] > 0.02) {
      const LK = 2.6;
      for (let k = 0; k < 3; k++) {
        const x = ((S.tin + (k * LK) / 3) % LK) / LK;
        const az = (k - 1) * 0.55, el = 0.3 + k * 0.16;
        v3.set(-Math.cos(el) * Math.cos(az) * R, Math.sin(el) * R, Math.sin(az) * Math.cos(el) * R);
        if (S.leak[k] < 0.5 && x >= 0.5 && liveK > 0.5) shieldHit(v3);
        S.leak[k] = x;
        const go = x < 0.5, f = go ? x / 0.5 : 1 - (x - 0.5) / 0.5;
        for (let j = 0; j < 5; j++) {
          const ff = ease(clamp(f - (go ? 1 : -1) * j * 0.03));
          v.set(IN - 0.5 + (v3.x * 0.985 + 0.5) * ff, 0.9 + (v3.y - 0.9) * ff, v3.z * ff);
          put(v, 0.44 - j * 0.06, c.copy(go ? WHITE : GREY), (go ? 1 : 0.5 * (1 - (x - 0.5) * 2)) * (1 - j / 5) * S.w[1] * live * liveK);
        }
      }
    }

    r.pg.attributes.position.needsUpdate = true; r.pg.attributes.aS.needsUpdate = true; r.pg.attributes.aC.needsUpdate = true;
    r.pg.setDrawRange(0, S.n);

    /* ---------- labels ---------- */
    const L = clamp((intro - 1.8) / 0.9);
    place(0, v.set(GLOBE.x, GLOBE.y - GR - 0.3, 0.6), L * (0.7 + 0.3 * S.w[0]), 'c', mode === 0);
    place(1, v.set(0, narrow ? 2.3 : 1.45, 0), L, 'c', true);
    place(2, narrow ? v.set(IN, CORE_TOP + 1.5, 0) : v.set(IN + 0.75, 1.95, 0), L * (0.75 + 0.25 * S.w[2]), narrow ? 'c' : 'l', mode === 2);
    place(3, v.set(IN - 1.95, 0.62, 1.05), L * S.w[2], 'r', mode === 2);
    place(4, v.set(IN + 1.85, 1.3, -1.3), L * S.w[2], 'l', mode === 2);
    place(5, v.set(IN - 1.75, 1.05, -1.35), L * S.w[2], 'r', mode === 2);
    place(6, v.set(IN - 2.0, 0.74, 1.15), L * S.w[3], 'c', mode === 3);
    place(7, v.set(B1 - 0.1, DECK + 0.5, 0), narrow ? 0 : L * S.w[0], 'r', true);
    place(8, v.set(IN - R * 0.86, R * 0.62, 0), L * S.w[1], 'r', true);
    place(9, v.set(GAP + 0.25, 1.22, 0), narrow ? 0 : L * 0.8 * Math.max(S.w[0], S.w[1]), 'l', false);
    place(10, v.set(IN - R * 0.62, R * 0.84, 0), narrow ? 0 : L * 0.7 * (1 - S.w[2]) * (1 - S.w[1]), 'r', false);
  });

  return (
    <>
      <PhoneSharpness />
      <Studio keyLight={1.25} rim={1.3} fill={2.4} />
      <pointLight position={[IN, 2.3, 1.2]} intensity={7} distance={9} color="#6fa8ff" />
      <pointLight position={[GLOBE.x + 0.8, 2.6, 2.4]} intensity={3.2} distance={8} color="#9fb4d6" />
      <primitive object={r.world} />
      <group ref={turn} position={[IN, 0, 0]}><primitive object={r.inside} /></group>
      <primitive object={r.points} />
    </>
  );
}

export default function AirGapScene({ ctl, className = '' }: { ctl: RefObject<AirGapCtl>; className?: string }) {
  return (
    <SceneCanvas
      mode="enter" className={className} camera={{ position: WIDE.p, fov: 30 }} fog={[20, 46]} fogColor="#06080c" envIntensity={0.5} idleFps={60}
      label="A model of an air-gapped deployment. Two lands are separated by a deep gap. On the left, the public internet, shown as a turning globe, with a bridge that runs to the edge of the gap and ends there. On the right, the department's AI under a shield dome: the models at the centre under a beam of light, officers' terminals, the department's knowledge and the audit log. Requests from the internet fall into the gap or break on the shield; work inside carries on."
    >
      <Scene ctl={ctl} />
    </SceneCanvas>
  );
}
