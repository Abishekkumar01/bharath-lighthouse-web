'use client';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { director, progressOf, smooth } from '../director';
import { rng } from '../util';
import { HotspotAnchors } from '../hotspots';
import { projectLead, setLead } from '../leaders';
import { LAYER_AT0, LAYER_STEP, PATH_AT, PATH_R0, PATH_R1 } from '../govSchedule';

/* ==================================================================
   04 · Neural AI Governance — the six-layer framework as a machine.
   A modular stack, assembled bottom-up:
     L5 knowledge & data  · document blocks on a wide base
     L4 neural AI core    · one compute module per department model
     L3 orchestration     · seven service pods on a ring track
     L2 applications      · the screens departments already use
     L1 user & access     · officer terminals and the review gate
     L6 sovereignty       · a frame and scan plane around all of it
   Then one question travels the governed path: officer → access
   check → department records → model draft → officer review → audit.
   ================================================================== */

const Y = { L5: -6, L4: -2.6, L3: 0.6, L2: 3.6, L1: 6.6 };
const W = { L5: 16, L4: 12.4, L3: 12.4, L2: 12.4, L1: 12.4 };
const CAGE = 9.2, CAGE_Y0 = -7.4, CAGE_Y1 = 9.2;
type LayerKey = keyof typeof Y;
type AnyLayer = LayerKey | 'L6';
const ORDER: LayerKey[] = ['L5', 'L4', 'L3', 'L2', 'L1'];
const lin = (a: number, b: number, x: number) => THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);

/* ---------- graphite module material: crisp lit seams on top edges, optional window strip / screen, ripple highlight ---------- */
type ModU = { uGlow: { value: number }; uRipR: { value: number }; uRipA: { value: number }; uSeam: { value: THREE.Color } };
function moduleMaterial(opts: { color?: string; strip?: boolean; screen?: boolean } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: opts.color ?? '#1a1e25', metalness: 0.82, roughness: 0.36, envMapIntensity: 1 });
  const u: ModU = { uGlow: { value: 0 }, uRipR: { value: -10 }, uRipA: { value: 0 }, uSeam: { value: new THREE.Color('#4f95ff') } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLoc; varying vec3 vLN; varying vec3 vIP;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vLoc = position; vLN = normal;
        #ifdef USE_INSTANCING
          vIP = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz;
        #else
          vIP = (modelMatrix * vec4(0., 0., 0., 1.)).xyz;
        #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGlow; uniform float uRipR; uniform float uRipA; uniform vec3 uSeam; varying vec3 vLoc; varying vec3 vLN; varying vec3 vIP;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec3 aL = abs(vLoc);
        float top = step(.5, vLN.y);
        vec2 fw = vec2(fwidth(vLoc.x), fwidth(vLoc.z)) * 1.6;
        float seam = top * max(smoothstep(.5 - fw.x, .5, aL.x), smoothstep(.5 - fw.y, .5, aL.z));
        float rip = exp(-abs(length(vIP.xz) - uRipR) * 1.4) * uRipA;
        float k = seam * (.35 + uGlow * 1.4 + rip * 2.);
        ${opts.strip ? `
        float front = step(.5, abs(vLN.z));
        float band = 1. - smoothstep(.06, .06 + fwidth(vLoc.y) * 1.5, abs(vLoc.y - .55));
        float cells = step(.35, fract(vLoc.x * 7. + .5));
        k += front * band * cells * (.4 + uGlow * 1.2 + rip * 2.5);` : ''}
        ${opts.screen ? `
        float face = step(.5, vLN.z);
        vec2 q = vec2(vLoc.x + .5, vLoc.y);
        float row = floor(q.y * 9.);
        float rows = step(.55, fract(q.y * 9.)) * step(.08, q.x) * step(q.x, .92 - fract(sin(row * 12.7) * 43758.5) * .45) * step(.1, q.y) * step(q.y, .86);
        float frame = 1. - step(.03, min(min(q.x, 1. - q.x), min(q.y, 1. - q.y)));
        k += face * (rows * .55 + frame * .5 + .06) * (.45 + uGlow * 1.1 + rip * 2.);` : ''}
        totalEmissiveRadiance += uSeam * k;`);
  };
  return { m, u };
}

/* ---------- a layer's platform: slab + a crisp drawn overlay (outline that draws itself, brackets, grid) ---------- */
function platformOverlay() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uO: { value: 0 }, uGlow: { value: 0 }, uHalf: { value: 6 }, uDraw: { value: 0 } },
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */`uniform float uO; uniform float uGlow; uniform float uHalf; uniform float uDraw; varying vec2 vP;
      float ln(float d, float w){ return 1. - smoothstep(w, w + fwidth(d) * 1.5, abs(d)); }
      void main(){
        vec2 p = vP; vec2 ap = abs(p);
        float edge = max(ap.x, ap.y) - uHalf;
        float per = atan(p.x, p.y) / 6.2831853 + .5;
        float outline = (ln(edge, .03) + ln(edge + .45, .012) * .6) * step(per, uDraw);
        float br = step(uHalf - 1.4, ap.x) * step(uHalf - 1.4, ap.y) * ln(edge + .2, .03);
        vec2 g = abs(fract(p + .5) - .5) / fwidth(p);
        float grid = (1. - min(min(g.x, g.y), 1.)) * step(edge, -.45) * .07;
        float a = (outline * (.45 + uGlow * 1.2) + br * (.6 + uGlow) + grid * (1. + uGlow)) * uO;
        gl_FragColor = vec4(min(vec3(.3, .58, 1.2) * a, vec3(3.)), a);
      }`,
  });
}

type Num = { value: number };
function Platform({ k, half, glow, o, draw }: { k: LayerKey; half: number; glow: Num; o: Num; draw: Num }) {
  const ov = useMemo(platformOverlay, []);
  const slab = useMemo(() => new THREE.MeshStandardMaterial({ color: '#0d1014', metalness: 0.7, roughness: 0.4, envMapIntensity: 0.7 }), []);
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (director.world !== 'core') return;
    ov.uniforms.uO.value = o.value; ov.uniforms.uGlow.value = glow.value; ov.uniforms.uHalf.value = half; ov.uniforms.uDraw.value = draw.value;
    if (g.current) { const s = Math.max(0.0001, smooth(0, 0.6, draw.value)); g.current.scale.set(s, 1, s); }
  });
  return (
    <group position={[0, Y[k], 0]}>
      <group ref={g}>
        <mesh material={slab} position={[0, -0.16, 0]}><boxGeometry args={[half * 2, 0.3, half * 2]} /></mesh>
      </group>
      <mesh material={ov} position={[0, 0.006, 0]} rotation-x={-Math.PI / 2}><planeGeometry args={[half * 2 + 0.2, half * 2 + 0.2]} /></mesh>
    </group>
  );
}

/* ---------- instanced modules per layer, assembled with a stagger ---------- */
type Inst = { p: THREE.Vector3; s: THREE.Vector3; ry: number; d: number };
function Modules({ items, geo, mat, asm }: { items: Inst[]; geo: THREE.BufferGeometry; mat: THREE.Material; asm: Num }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const o = useMemo(() => new THREE.Object3D(), []);
  const last = useRef(-1);
  useLayoutEffect(() => { if (ref.current) ref.current.count = items.length; }, [items]);
  useFrame(() => {
    const im = ref.current; if (!im || director.world !== 'core') return;
    const a = asm.value; if (Math.abs(a - last.current) < 1e-4) return; last.current = a;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const e = smooth(it.d * 0.6, it.d * 0.6 + 0.4, a);
      o.position.set(it.p.x, it.p.y + (1 - e) * 2.6, it.p.z);
      o.rotation.set(0, it.ry, 0);
      o.scale.set(it.s.x * (0.55 + 0.45 * e), it.s.y * Math.max(0.0001, e), it.s.z * (0.55 + 0.45 * e));
      o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[geo, mat, items.length]} frustumCulled={false} />;
}

/* ---------- the governed path: a route through the stack with a travelling head ---------- */
const PATH_PTS = [
  [-4.6, Y.L1 + 0.9, 3.2], [-2.2, Y.L1 + 0.9, 1.2], [-0.55, Y.L1 + 0.6, 0.2], [-0.55, Y.L2, 0], [-0.55, Y.L3 + 0.5, 0], [-0.55, Y.L4, 0], [-0.55, Y.L5 + 0.9, 0],
  [0, Y.L5 + 0.55, 0], [0.55, Y.L5 + 0.9, 0], [0.55, Y.L4, 0], [0.55, Y.L3 + 0.5, 0], [0.55, Y.L2, 0], [0.55, Y.L1 + 0.6, 0.2], [2.2, Y.L1 + 1.2, 1.4], [4.2, Y.L1 + 1.3, 2.6],
].map(([x, y, z]) => new THREE.Vector3(x, y, z));
const AUDIT_PTS = [[4.2, Y.L1 + 1.3, 2.6], [6.8, Y.L1 + 2.1, 5.4], [CAGE, CAGE_Y1 - 0.6, CAGE]].map(([x, y, z]) => new THREE.Vector3(x, y, z));

const routeMaterial = (loop = 0) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uHead: { value: 0 }, uO: { value: 0 }, uT: { value: 0 }, uLoop: { value: loop } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: /* glsl */`uniform float uHead; uniform float uO; uniform float uT; uniform float uLoop; varying vec2 vUv;
    void main(){
      float s = vUv.x;
      if (uLoop > .5) {
        // a stream of short packets rising continuously
        float q = fract(s * 5. - uT * .35);
        float pk = smoothstep(0., .04, q) * (1. - smoothstep(.04, .22, q));
        float a = (.08 + pk * .9) * uO;
        gl_FragColor = vec4(min(vec3(.38, .66, 1.25) * a, vec3(3.)), a);
        return;
      }
      float done = step(s, uHead);
      float trail = done * (exp(-(uHead - s) * 7.) * .7 + .22);
      float tip = exp(-abs(s - uHead) * 120.) * step(.001, uHead);
      float w = .5 + .5 * sin(s * 260. - uT * 9.);
      float flow = done * w * w * w * .35;
      float a = (.05 + trail + tip * 2.6 + flow) * uO;
      gl_FragColor = vec4(min(vec3(.42, .7, 1.3) * a, vec3(4.)), a);
    }`,
});

/** Vertical data conduits: light rising from the records to the officers, always. */
function Conduits({ o }: { o: Num }) {
  const geo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    for (const [x, z] of [[-5.6, -5.6], [5.6, -5.6], [-5.6, 5.6], [5.6, 5.6]]) {
      const c = new THREE.LineCurve3(new THREE.Vector3(x, Y.L5, z), new THREE.Vector3(x, Y.L1, z));
      parts.push(new THREE.TubeGeometry(c, 64, 0.035, 6, false));
    }
    let n = 0; parts.forEach((p) => (n += p.attributes.position.count));
    const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx: number[] = []; let off = 0;
    for (const p of parts) {
      pos.set(p.attributes.position.array as Float32Array, off * 3);
      uv.set(p.attributes.uv.array as Float32Array, off * 2);
      for (const i of Array.from(p.index!.array)) idx.push(i + off);
      off += p.attributes.position.count;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    return g;
  }, []);
  const mat = useMemo(() => routeMaterial(1), []);
  useFrame((_, dt) => { if (director.world !== 'core') return; mat.uniforms.uT.value += dt; mat.uniforms.uO.value = o.value * 0.7; });
  return <mesh geometry={geo} material={mat} frustumCulled={false} />;
}

/* ---------- L6: the sovereign frame, with a slow scanning plane ---------- */
function Cage({ o, glow, audit }: { o: Num; glow: Num; audit: Num }) {
  const lines = useMemo(() => {
    const p: number[] = []; const c = CAGE;
    const q = [[-c, -c], [c, -c], [c, c], [-c, c]];
    const rect = (y: number) => { for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; p.push(a[0], y, a[1], b[0], y, b[1]); } };
    for (const y of [CAGE_Y0, ...ORDER.map((k) => Y[k] - 0.3), CAGE_Y1]) rect(y);
    for (const [x, z] of q) p.push(x, CAGE_Y0, z, x, CAGE_Y1, z);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g;
  }, []);
  const lineMat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uO: { value: 0 }, uGlow: { value: 0 }, uAudit: { value: 0 } },
    vertexShader: `varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float uO; uniform float uGlow; uniform float uAudit; varying vec3 vW;
      void main(){ float corner = step(${(CAGE - 0.01).toFixed(2)}, abs(vW.x)) * step(${(CAGE - 0.01).toFixed(2)}, abs(vW.z));
        float run = exp(-abs(vW.y - mix(${CAGE_Y1.toFixed(1)}, ${CAGE_Y0.toFixed(1)}, uAudit)) * 1.2) * step(.001, uAudit) * step(uAudit, .999) * corner;
        // as the record runs down, each level of the frame it passes is stamped: a bright bracket at the front-right corner
        float runY = mix(${CAGE_Y1.toFixed(1)}, ${CAGE_Y0.toFixed(1)}, uAudit);
        float stamp = step(.001, uAudit) * smoothstep(runY - .15, runY + .25, vW.y) * exp(-length(vW.xz - vec2(${CAGE.toFixed(2)})) * 1.4) * (1. - corner);
        float a = (.16 + uGlow * .6 + run * 2. + stamp * 1.6) * uO; gl_FragColor = vec4(min(vec3(.36, .62, 1.2) * a, vec3(3.)), a); }`,
  }), []);
  const scanMat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uO: { value: 0 } },
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float uO; varying vec2 vP;
      void main(){ vec2 a = abs(vP); float e = max(a.x, a.y); float edge = 1. - smoothstep(0., fwidth(e) * 2., abs(e - ${(CAGE - 0.05).toFixed(2)}));
        vec2 q = vP * .5; vec2 g = abs(fract(q + .5) - .5) / fwidth(q); float grid = 1. - min(min(g.x, g.y), 1.);
        float a2 = (edge * .8 + grid * .05 + .012) * uO; gl_FragColor = vec4(vec3(.3, .55, 1.15) * a2, a2); }`,
  }), []);
  const scan = useRef<THREE.Mesh>(null);
  useFrame((st) => {
    if (director.world !== 'core') return;
    lineMat.uniforms.uO.value = o.value; lineMat.uniforms.uGlow.value = glow.value; lineMat.uniforms.uAudit.value = audit.value;
    scanMat.uniforms.uO.value = o.value * (0.35 + glow.value * 0.9);
    if (scan.current) scan.current.position.y = THREE.MathUtils.lerp(CAGE_Y0 + 0.4, CAGE_Y1 - 0.4, 0.5 + 0.5 * Math.sin(st.clock.elapsedTime * 0.35));
  });
  return (
    <group>
      <lineSegments geometry={lines} material={lineMat} />
      <mesh ref={scan} material={scanMat} rotation-x={-Math.PI / 2}><planeGeometry args={[CAGE * 2, CAGE * 2]} /></mesh>
    </group>
  );
}

/* ---------- the review gate: where an officer approves, edits or rejects ---------- */
function Gate({ fill, o, asm }: { fill: Num; o: Num; asm: Num }) {
  const g = useRef<THREE.Group>(null);
  const frame = useMemo(() => new THREE.MeshStandardMaterial({ color: '#1b2029', metalness: 0.85, roughness: 0.3, emissive: new THREE.Color('#3d7dff'), emissiveIntensity: 0.2 }), []);
  const dial = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uFill: { value: 0 }, uO: { value: 0 }, uOk: { value: 0 } },
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */`uniform float uFill; uniform float uO; uniform float uOk; varying vec2 vP;
      float ln(float d, float w){ return 1. - smoothstep(w, w + fwidth(d) * 1.5, abs(d)); }
      float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h); }
      void main(){
        float r = length(vP); float a01 = fract(atan(vP.x, vP.y) / 6.2831853 + 1.);
        float ring = ln(r - .78, .035); float inner = ln(r - .62, .01);
        float ticks = step(.75, fract(a01 * 48.)) * step(.66, r) * step(r, .72);
        float lit = step(a01, uFill);
        // a check mark resolves when the officer approves
        float ck = min(seg(vP, vec2(-.26, .0), vec2(-.07, -.2)), seg(vP, vec2(-.07, -.2), vec2(.3, .22)));
        float check = ln(ck, .035) * uOk;
        float a = (ring * (.2 + lit * 1.2) + inner * .25 + ticks * (.25 + lit * .8) + check * 1.6 + uOk * .08 * (1. - smoothstep(0., .62, r))) * uO;
        gl_FragColor = vec4(min(vec3(.45, .72, 1.3) * a, vec3(3.)), a);
      }`,
  }), []);
  useFrame(() => {
    if (director.world !== 'core') return;
    dial.uniforms.uO.value = o.value; dial.uniforms.uFill.value = Math.min(1, fill.value * 1.25);
    dial.uniforms.uOk.value = smooth(0.8, 1, fill.value);
    frame.emissiveIntensity = 0.2 + smooth(0.8, 1, fill.value) * 0.8;
    if (g.current) g.current.scale.setScalar(Math.max(0.0001, smooth(0.5, 1, asm.value)));
  });
  const w = 2.2, h = 2.6, t = 0.14;
  return (
    <group ref={g} position={[4.6, Y.L1, 2.9]} rotation-y={-0.75}>
      <mesh material={frame} position={[-w / 2, h / 2, 0]}><boxGeometry args={[t, h, t]} /></mesh>
      <mesh material={frame} position={[w / 2, h / 2, 0]}><boxGeometry args={[t, h, t]} /></mesh>
      <mesh material={frame} position={[0, h, 0]}><boxGeometry args={[w + t, t, t]} /></mesh>
      <mesh material={frame} position={[0, 0.06, 0]}><boxGeometry args={[w + 0.6, 0.12, 0.9]} /></mesh>
      <mesh material={dial} position={[0, 1.35, 0]}><planeGeometry args={[1.8, 1.8]} /></mesh>
    </group>
  );
}

/** The ring track that links the seven orchestration services, with pulses circling it. */
function OrchestrationTrack({ o, glow }: { o: Num; glow: Num }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uO: { value: 0 }, uT: { value: 0 }, uGlow: { value: 0 } },
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float uO; uniform float uT; uniform float uGlow; varying vec2 vP;
      void main(){ float r = length(vP); float a01 = fract(atan(vP.y, vP.x) / 6.2831853 + 1.);
        float line = 1. - smoothstep(.03, .03 + fwidth(r) * 1.5, abs(r - 4.4));
        float p1 = exp(-fract(a01 - uT * .12) * 22.), p2 = exp(-fract(a01 - uT * .12 + .5) * 22.);
        float hub = 1. - smoothstep(.02, .02 + fwidth(r) * 1.5, abs(r - 1.5));
        float a = (line * (.35 + (p1 + p2) * 1.6 + uGlow) + hub * (.4 + uGlow)) * uO; gl_FragColor = vec4(min(vec3(.35, .62, 1.25) * a, vec3(3.)), a); }`,
  }), []);
  useFrame((_, dt) => { if (director.world !== 'core') return; mat.uniforms.uO.value = o.value; mat.uniforms.uT.value += dt; mat.uniforms.uGlow.value = glow.value; });
  return <mesh material={mat} position={[0, Y.L3 + 0.02, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[4.8, 128]} /></mesh>;
}

/** Dark floor with a fine grid that fades out with distance. */
function Floor() {
  const grid = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec2 vP; void main(){ vec2 q = vP / 2.; vec2 g = abs(fract(q + .5) - .5) / fwidth(q); float l = 1. - min(min(g.x, g.y), 1.);
      float fade = 1. - smoothstep(14., 48., length(vP)); float fw = 1. - smoothstep(.2, .6, max(fwidth(q.x), fwidth(q.y)));
      float a = l * fade * fw * .09; gl_FragColor = vec4(vec3(.3, .5, 1.) * a, a); }`,
  }), []);
  return (
    <group position={[0, CAGE_Y0 - 0.02, 0]}>
      <mesh rotation-x={-Math.PI / 2}><planeGeometry args={[300, 300]} /><meshStandardMaterial color="#05060a" metalness={0.5} roughness={0.78} envMapIntensity={0.07} /></mesh>
      <mesh material={grid} position={[0, 0.01, 0]} rotation-x={-Math.PI / 2}><planeGeometry args={[110, 110]} /></mesh>
    </group>
  );
}

const CORE_ANCHORS: Record<AnyLayer, { id: string; pos: THREE.Vector3 }[]> = {
  L5: [{ id: 'core-L5', pos: new THREE.Vector3(8, Y.L5 + 0.2, 8) }],
  L4: [{ id: 'core-L4', pos: new THREE.Vector3(6.2, Y.L4 + 1, 6.2) }],
  L3: [{ id: 'core-L3', pos: new THREE.Vector3(6.2, Y.L3 + 0.6, 6.2) }],
  L2: [{ id: 'core-L2', pos: new THREE.Vector3(6.2, Y.L2 + 0.8, 6.2) }],
  L1: [{ id: 'core-L1', pos: new THREE.Vector3(-6.2, Y.L1 + 0.6, 6.2) }],
  L6: [{ id: 'core-L6', pos: new THREE.Vector3(CAGE, CAGE_Y1, CAGE) }], // the frame's top front-right corner (labelled only once the frame is explained)
};
const STEP_ORDER: AnyLayer[] = ['L5', 'L4', 'L3', 'L2', 'L1', 'L6'];
/** where a leader line lands on each layer: the platform corner nearest the text column (front-left from the explaining camera) */
const LAYER_TIPS: Record<AnyLayer, THREE.Vector3> = {
  L5: new THREE.Vector3(-W.L5 / 2 + 0.25, Y.L5 + 0.05, W.L5 / 2 - 0.25),
  L4: new THREE.Vector3(-W.L4 / 2 + 0.25, Y.L4 + 0.05, W.L4 / 2 - 0.25),
  L3: new THREE.Vector3(-W.L3 / 2 + 0.25, Y.L3 + 0.05, W.L3 / 2 - 0.25),
  L2: new THREE.Vector3(-W.L2 / 2 + 0.25, Y.L2 + 0.05, W.L2 / 2 - 0.25),
  L1: new THREE.Vector3(-W.L1 / 2 + 0.25, Y.L1 + 0.05, W.L1 / 2 - 0.25),
  L6: new THREE.Vector3(-CAGE * 0.55, CAGE_Y0, CAGE), // the frame's front bottom edge, right of the list
};
/** centre of the review gate's dial (gate at (4.6, L1, 2.9), dial 1.35 up) */
const GATE_DIAL = new THREE.Vector3(4.6, Y.L1 + 1.35, 2.9);

export default function CoreWorld() {
  const root = useRef<THREE.Group>(null);
  const st = useMemo(() => Object.fromEntries(STEP_ORDER.map((k) => [k, { asm: { value: 0 }, glow: { value: 0 }, o: { value: 0 }, draw: { value: 0 }, hs: { value: 0 } }])) as Record<AnyLayer, { asm: Num; glow: Num; o: Num; draw: Num; hs: Num }>, []);
  const path = useMemo(() => ({ gate: { value: 0 }, audit: { value: 0 } }), []);

  const mats = useMemo(() => ({ data: moduleMaterial({ color: '#20252e' }), model: moduleMaterial({ color: '#232933', strip: true }), pod: moduleMaterial({ color: '#262c36' }), screen: moduleMaterial({ color: '#10141a', screen: true }), desk: moduleMaterial({ color: '#232832' }) }), []);
  const geos = useMemo(() => ({ box: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), pod: new THREE.CylinderGeometry(0.5, 0.5, 1, 8).translate(0, 0.5, 0) }), []);
  const items = useMemo(() => {
    const R = rng(21);
    const data: Inst[] = [];
    for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) {
      const x = -6.75 + i * 1.5, z = -6.75 + j * 1.5; const h = 0.18 + Math.pow(R(), 2) * 0.9;
      data.push({ p: new THREE.Vector3(x, Y.L5, z), s: new THREE.Vector3(1.22, h, 1.22), ry: 0, d: Math.hypot(x, z) / 10 });
    }
    const model: Inst[] = [];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
      const x = -4.5 + i * 1.8, z = -4.5 + j * 1.8;
      if (Math.abs(x) < 1 && Math.abs(z) < 1) continue;
      model.push({ p: new THREE.Vector3(x, Y.L4, z), s: new THREE.Vector3(1.25, 1.15, 1.25), ry: 0, d: (i + j) / 10 });
    }
    const pods: Inst[] = [];
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + 0.3; pods.push({ p: new THREE.Vector3(Math.cos(a) * 4.4, Y.L3, Math.sin(a) * 4.4), s: new THREE.Vector3(1.7, 0.95, 1.7), ry: a, d: i / 7 }); }
    pods.push({ p: new THREE.Vector3(0, Y.L3, 0), s: new THREE.Vector3(2.4, 0.42, 2.4), ry: 0, d: 0 });
    const screens: Inst[] = [];
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; screens.push({ p: new THREE.Vector3(Math.sin(a) * 4.6, Y.L2 + 0.25, Math.cos(a) * 4.6), s: new THREE.Vector3(2.3, 1.45, 0.08), ry: a, d: i / 8 }); }
    const desks: Inst[] = [];
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.2; if (i === 1 || i === 7) continue; desks.push({ p: new THREE.Vector3(Math.sin(a) * 4.8, Y.L1, Math.cos(a) * 4.8), s: new THREE.Vector3(1.1, 0.75, 0.6), ry: a, d: i / 9 }); }
    desks.push({ p: new THREE.Vector3(-4.6, Y.L1, 3.2), s: new THREE.Vector3(1.3, 0.8, 0.7), ry: -0.95, d: 0.1 });
    return { data, model, pods, screens, desks };
  }, []);

  const route = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(PATH_PTS, false, 'centripetal', 0.5);
    const geo = new THREE.TubeGeometry(curve, 420, 0.05, 8, false);
    // arc-length fractions of each event along the route
    const at = (pred: (p: THREE.Vector3) => boolean) => { for (let i = 0; i <= 1000; i++) { const u = i / 1000; if (pred(curve.getPointAt(u))) return u; } return 1; };
    const s = { spine: at((p) => p.x > -0.7), L3: at((p) => p.y < Y.L3 + 0.5), L5: at((p) => p.x > -0.05 && p.y < Y.L5 + 1), L4: at((p) => p.x > 0.4 && p.y > Y.L4) };
    const auditCurve = new THREE.CatmullRomCurve3(AUDIT_PTS, false, 'centripetal');
    const audit = new THREE.TubeGeometry(auditCurve, 80, 0.035, 6, false);
    return { geo, s, audit, curve, auditCurve };
  }, []);
  const routeMat = useMemo(() => routeMaterial(0), []);
  const auditMat = useMemo(() => routeMaterial(0), []);

  const tmp = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3() }), []);
  useFrame((state, dt) => {
    const on = director.world === 'core';
    if (root.current) root.current.visible = on;
    if (!on || director.force) { setLead('gov-layers', 0); setLead('gov-path', 0); }
    if (!on) return;
    const r = progressOf('governance');
    // assembly, bottom-up. Chapters now cut in right after a short blink, so the build is already under way at r = 0:
    // the records layer is drawn and settling, the next ones are arriving.
    ORDER.forEach((k, i) => {
      const L = st[k];
      L.asm.value = lin(-0.07 + i * 0.035, 0.07 + i * 0.035, r);
      L.draw.value = lin(-0.06 + i * 0.035, 0.03 + i * 0.035, r);
      L.o.value = smooth(-0.05 + i * 0.035, -0.01 + i * 0.035, r);
    });
    st.L6.o.value = smooth(0.13, 0.22, r);
    // explanation: one layer at a time, in the order of the list on screen
    STEP_ORDER.forEach((k, i) => {
      const a = LAYER_AT0 + i * LAYER_STEP;
      st[k].glow.value = r > 0.24 && r < 0.62 ? smooth(a - 0.01, a + 0.015, r) * (1 - smooth(a + 0.05, a + 0.07, r)) : 0;
      // each layer's label arrives with its line in the list, and they stay until the explanation ends
      st[k].hs.value = smooth(a - 0.012, a + 0.012, r) * (1 - smooth(0.6, 0.64, r));
    });
    // the governed path: officer → access check → records → model → officer review → audit.
    // PATH_AT marks where each of the six on-screen steps begins (Home.tsx uses the same numbers).
    const p = lin(PATH_R0, PATH_R1, r);
    const S = route.s, A = PATH_AT;
    const seg = (a: number, b: number, s0: number, s1: number) => s0 + (s1 - s0) * lin(a, b, p);
    let head: number;
    if (p < A[1]) head = seg(A[0], A[1], 0, S.spine);                              // the officer's question leaves the desk
    else if (p < A[2]) head = seg(A[1], A[2], S.spine, S.L3);                       // down to the rules engine: access check
    else if (p < A[3]) head = seg(A[2], A[3], S.L3, S.L5);                          // down to the department's records
    else if (p < A[4]) head = seg(A[3], A[4], S.L5, (S.L4 + 1) / 2);                // up through the department model: the draft
    else head = seg(A[4], A[4] + 0.08, (S.L4 + 1) / 2, 1);                          // up to the officer's review gate
    const pathO = smooth(PATH_R0 - 0.02, PATH_R0 + 0.02, r);
    path.gate.value = lin(A[4] + 0.06, A[4] + 0.16, p);                            // the officer reviews; the tick = approved
    path.audit.value = lin(A[5] + 0.06, 1, p);                                     // the record runs down the boundary
    routeMat.uniforms.uHead.value = head; routeMat.uniforms.uO.value = pathO; routeMat.uniforms.uT.value += dt;
    auditMat.uniforms.uHead.value = lin(A[5], A[5] + 0.08, p); auditMat.uniforms.uO.value = pathO * smooth(A[5] - 0.02, A[5], p); auditMat.uniforms.uT.value += dt;
    // what the head touches lights up
    const live = p > 0 && p < 1;
    const near = (s0: number) => (live ? Math.exp(-Math.abs(head - s0) * 18) : 0);
    mats.data.u.uGlow.value = st.L5.glow.value;
    mats.model.u.uGlow.value = st.L4.glow.value + near(S.L4) * 0.8;
    mats.pod.u.uGlow.value = st.L3.glow.value + near(S.L3) * 0.9;
    mats.screen.u.uGlow.value = st.L2.glow.value;
    mats.desk.u.uGlow.value = st.L1.glow.value + (p > 0 && p < A[1] ? 0.8 : 0);
    // retrieval ripples out across the records when the question reaches them; then the models wake
    const rip = lin(A[2] + 0.06, A[3] + 0.05, p);
    mats.data.u.uRipR.value = rip * 13; mats.data.u.uRipA.value = rip > 0 && rip < 1 ? 1 - rip * 0.6 : 0;
    const rip2 = lin(A[3] + 0.03, A[4] + 0.02, p);
    mats.model.u.uRipR.value = rip2 * 9; mats.model.u.uRipA.value = rip2 > 0 && rip2 < 1 ? 1 : 0;

    // leader lines: tie each line of the on-screen lists to the part of the machine it names
    if (director.force) return;
    const { camera, size } = state;
    const layerO = smooth(0.24, 0.27, r) * (1 - smooth(0.6, 0.64, r));
    setLead('gov-layers', layerO);
    if (layerO > 0.001) STEP_ORDER.forEach((k, i) => projectLead('gov-layers', i, LAYER_TIPS[k], camera, size.width, size.height));
    // badge: the approval while the officer decides, then the audit stamp once the record leaves the gate
    setLead('gov-path', pathO * (p > 0 ? 1 : 0), p < A[5] ? smooth(0.8, 1, path.gate.value) : smooth(A[5] + 0.05, A[5] + 0.1, p));
    if (pathO > 0.001) {
      route.curve.getPointAt(Math.min(1, Math.max(0, head)), tmp.a);
      for (let i = 0; i < 4; i++) projectLead('gov-path', i, tmp.a, camera, size.width, size.height);
      projectLead('gov-path', 4, GATE_DIAL, camera, size.width, size.height);
      route.auditCurve.getPointAt(Math.min(1, Math.max(0, auditMat.uniforms.uHead.value)), tmp.b);
      projectLead('gov-path', 5, tmp.b, camera, size.width, size.height);
    }
  });

  return (
    <group ref={root} visible={false}>
      {ORDER.map((k) => <Platform key={k} k={k} half={W[k] / 2} glow={st[k].glow} o={st[k].o} draw={st[k].draw} />)}
      <Modules items={items.data} geo={geos.box} mat={mats.data.m} asm={st.L5.asm} />
      <Modules items={items.model} geo={geos.box} mat={mats.model.m} asm={st.L4.asm} />
      <Modules items={items.pods} geo={geos.pod} mat={mats.pod.m} asm={st.L3.asm} />
      <Modules items={items.screens} geo={geos.box} mat={mats.screen.m} asm={st.L2.asm} />
      <Modules items={items.desks} geo={geos.box} mat={mats.desk.m} asm={st.L1.asm} />
      <OrchestrationTrack o={st.L3.o} glow={st.L3.glow} />
      <Conduits o={st.L1.o} />
      <mesh geometry={route.geo} material={routeMat} frustumCulled={false} />
      <mesh geometry={route.audit} material={auditMat} frustumCulled={false} />
      <Gate fill={path.gate} o={st.L1.o} asm={st.L1.asm} />
      <Cage o={st.L6.o} glow={st.L6.glow} audit={path.audit} />
      <Floor />
      {STEP_ORDER.map((k) => <HotspotAnchors key={k} anchors={CORE_ANCHORS[k]} opacity={st[k].hs} world="core" />)}
    </group>
  );
}
