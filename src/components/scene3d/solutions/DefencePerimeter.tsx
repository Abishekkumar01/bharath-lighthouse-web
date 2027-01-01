'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SceneCanvas, Rig, useDrive, useLabels, clamp } from '../core';
import { CAM, COL, Flows, Plinth, SpinIn, Studio, V, box, cyl, landed, merge, rbox, useShadows, type FlowPath } from './kit';

/* Defence & strategic: a sealed, air-gapped enclave under a dome of light.
   The dark sovereign-model stack breathes at the centre; operators' pods send
   their requests to it; every request is written to the audit column, record
   by record, in amber. Outside, the public road runs up to the dome and stops:
   each attempt lands on the boundary as a soft rose ripple and goes no further.
   The platform turns into place and the dome draws itself up from the ground. */

/* ------------------------------------------------------------------
   Local kit for the three dark miniatures (Defence, Water, Citizen
   services): graphite-navy bodies, a night deck that carries soft pools
   of light under each module, lit pad edges, and packets of light that
   travel a route on cue, so a sequence of events can be read.
   ------------------------------------------------------------------ */
function makeDK() {
  const std = (color: string, roughness: number, metalness: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  return {
    body: std('#141c28', 0.32, 0.72),
    bodyHi: std('#1d2838', 0.28, 0.78),
    // matte, with no specular floor: a pad should sit just above black so its lit edge does the talking
    pad: new THREE.MeshLambertMaterial({ color: '#070b12' }),
    ink: std('#0a0e15', 0.45, 0.5),
    pipe: std('#1a2430', 0.3, 0.85),
    glass: std('#0d1c33', 0.1, 0.4, { transparent: true, opacity: 0.55, envMapIntensity: 1.6, depthWrite: false }),
  };
}
let DKM: ReturnType<typeof makeDK> | null = null;
export const DK = () => (DKM ??= makeDK());
export const lit = (color: string, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, toneMapped: false });
export const glowMat = (color: string, opacity = 0) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide });

export type Pool = { x: number; z: number; r: number; c: string; i: number };
const MAXP = 12;
/** The night deck: a near-black disc over the plinth with a glow at its heart, faint survey rings, and a soft pool of
    light under each module (pool.i can be changed every frame: a module lights its own ground). */
export function Deck({ r, pools, core = 1.5, coreI = 0.5, ringStep = 0.62, gain }: { r: number; pools: Pool[]; core?: number; coreI?: number; ringStep?: number; gain?: React.MutableRefObject<number> }) {
  const geo = useMemo(() => { const g = new THREE.CircleGeometry(r, 96); g.rotateX(-Math.PI / 2); return g; }, [r]);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uR: { value: r }, uCore: { value: core }, uCoreI: { value: coreI }, uStep: { value: ringStep }, uG: { value: 1 }, uT: { value: 0 },
      uP: { value: Array.from({ length: MAXP }, () => new THREE.Vector4(0, 0, 1, 0)) },
      uPC: { value: Array.from({ length: MAXP }, () => new THREE.Color('#3d8bff')) },
    },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform float uR; uniform float uCore; uniform float uCoreI; uniform float uStep; uniform float uG; uniform float uT;
      uniform vec4 uP[${MAXP}]; uniform vec3 uPC[${MAXP}];
      varying vec3 vP;
      void main(){
        float rr = length(vP.xz);
        vec3 c = mix(vec3(.052, .068, .098), vec3(.026, .033, .05), smoothstep(0., uR, rr));
        // the heart of the model lights the deck round it
        c += vec3(.10, .26, .62) * exp(-rr * rr / (uCore * uCore)) * uCoreI * uG;
        // survey rings, drawn thin; a slow brightness runs outward along them
        float d = abs(fract(rr / uStep - .5) - .5) * uStep;
        float line = 1. - smoothstep(0., .013, d);
        float run = .5 + .5 * sin(rr * 2.4 - uT * .7);
        c += vec3(.34, .6, 1.) * line * (.07 + .1 * run * uG) * (1. - smoothstep(uR * .82, uR, rr));
        for (int i = 0; i < ${MAXP}; i++) { vec2 q = vP.xz - uP[i].xy; c += uPC[i] * uP[i].w * exp(-dot(q, q) / (uP[i].z * uP[i].z)) * uG; }
        c *= 1. - .35 * smoothstep(uR * .9, uR, rr);
        gl_FragColor = vec4(c, 1.);
      }`,
    toneMapped: false,
  }), [r, core, coreI, ringStep]);
  const drive = useDrive();
  useFrame(() => {
    const u = mat.uniforms;
    u.uT.value = drive.t; u.uG.value = gain ? gain.current : 1;
    for (let i = 0; i < MAXP; i++) {
      const p = pools[i];
      if (p) { (u.uP.value[i] as THREE.Vector4).set(p.x, p.z, p.r, p.i); (u.uPC.value[i] as THREE.Color).set(p.c); } else (u.uP.value[i] as THREE.Vector4).w = 0;
    }
  });
  return <mesh geometry={geo} material={mat} position={[0, 0.007, 0]} />;
}

/** a module's pad: a low dark disc with a lit edge */
export function ModPad({ x, z, r, y = 0, h = 0.06, edge }: { x: number; z: number; r: number; y?: number; h?: number; edge: THREE.Material }) {
  const g = useMemo(() => { const t = new THREE.TorusGeometry(r, 0.012, 6, 96); t.rotateX(Math.PI / 2); return t; }, [r]);
  const d = DK();
  return (
    <group position={[x, y, z]}>
      <mesh geometry={cyl(r, r + 0.045, h, 72)} material={d.pad} />
      <mesh geometry={g} material={edge} position={[0, h + 0.002, 0]} />
    </group>
  );
}

/** Packets of light fired on cue. Each packet is a head with a short tail; call `fire` inside `step` every frame
    for each packet that is on its way (u 0 → 1 along the curve). */
export type Fire = (i: number, curve: THREE.Curve<THREE.Vector3>, u: number, color: THREE.Color, size?: number, gain?: number) => void;
export function Packets({ n, step }: { n: number; step: (fire: Fire) => void }) {
  const { gl, camera } = useThree();
  const TAIL = 4;
  const pts = useMemo(() => {
    const g = new THREE.BufferGeometry(); const k = n * TAIL;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(k * 3), 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(k), 1));
    g.setAttribute('aColor', new THREE.BufferAttribute(new Float32Array(k * 3), 3));
    g.setAttribute('aA', new THREE.BufferAttribute(new Float32Array(k), 1));
    const m = new THREE.ShaderMaterial({
      uniforms: { uPx: { value: 600 } },
      vertexShader: `attribute float aSize; attribute vec3 aColor; attribute float aA; uniform float uPx; varying vec3 vC; varying float vA;
        void main(){ vC = aColor; vA = aA; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * uPx / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec3 vC; varying float vA;
        void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float core = smoothstep(0.34, 0.0, d); float halo = pow(max(0.0, 1.0 - d), 2.4);
          float a = (core * 0.95 + halo * 0.6) * vA; gl_FragColor = vec4(vC * a + core * vA * 0.4, a); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    });
    const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 5; return p;
  }, [n]);
  useEffect(() => () => { pts.geometry.dispose(); (pts.material as THREE.Material).dispose(); }, [pts]);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    (pts.material as THREE.ShaderMaterial).uniforms.uPx.value = gl.domElement.height / (2 * Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360));
    const pos = pts.geometry.getAttribute('position') as THREE.BufferAttribute, al = pts.geometry.getAttribute('aA') as THREE.BufferAttribute;
    const co = pts.geometry.getAttribute('aColor') as THREE.BufferAttribute, sz = pts.geometry.getAttribute('aSize') as THREE.BufferAttribute;
    for (let k = 0; k < n * TAIL; k++) al.setX(k, 0);
    step((i, curve, u, color, size = 0.15, gain = 1) => {
      if (u <= 0 || u >= 1) return;
      const edge = Math.min(1, u / 0.07, (1 - u) / 0.07);
      for (let j = 0; j < TAIL; j++) {
        const uu = u - j * 0.035; if (uu <= 0) break;
        curve.getPointAt(uu, tmp);
        const k = i * TAIL + j;
        pos.setXYZ(k, tmp.x, tmp.y, tmp.z); co.setXYZ(k, color.r, color.g, color.b);
        sz.setX(k, size * 1.75 * (1 - j * 0.2)); al.setX(k, edge * gain * (1 - j * 0.27));
      }
    });
    pos.needsUpdate = al.needsUpdate = co.needsUpdate = sz.needsUpdate = true;
  });
  return <primitive object={pts} />;
}
/** a smooth route through points */
export const route = (...pts: THREE.Vector3[]) => new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.2);
/** 0 → 1 while t runs from a to b (clamped), else outside */
export const span = (t: number, a: number, b: number) => (t - a) / (b - a);
/** a short flash that starts at a and decays over d */
export const flash = (t: number, a: number, d: number) => (t < a ? 0 : Math.max(0, 1 - (t - a) / d));

const D = { x: 0.45, z: -0.12 };
const R = 2.55;
const POD_A = [48, 96, 142].map((d) => (d * Math.PI) / 180);
const PODS = POD_A.map((a) => ({ a, x: D.x + Math.cos(a) * 1.6, z: D.z + Math.sin(a) * 1.6 }));
const AUD = { x: D.x + Math.cos(-0.55) * 1.55, z: D.z + Math.sin(-0.55) * 1.55 };
const KILL = { x: D.x + Math.cos(3.75) * 1.45, z: D.z + Math.sin(3.75) * 1.45 };
const ROAD_Z = 0.36;
const ROAD_END = D.x - Math.sqrt(R * R - (ROAD_Z - D.z) ** 2);
const N_REC = 9;
const ROSE = '#ff7d8a';

const domeVert = /* glsl */`
  varying vec3 vP; varying vec3 vN; varying vec3 vV;
  void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;
const domeFrag = /* glsl */`
  uniform float uT; uniform float uA; uniform float uBuild; uniform float uHit; uniform float uR;
  uniform vec3 uHitP; uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uHitC;
  varying vec3 vP; varying vec3 vN; varying vec3 vV;
  void main(){
    float h = vP.y / uR;
    if (h > uBuild) discard;
    float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.3);
    float scan = smoothstep(0.08, 0.0, abs(h - fract(uT * 0.085))) * (1.0 - h * 0.6);
    float front = smoothstep(0.035, 0.0, abs(h - uBuild)) * step(uBuild, 0.995);
    float foot = smoothstep(0.14, 0.0, h);
    float hit = uHit * smoothstep(0.95, 0.0, distance(vP, uHitP));
    vec3 c = mix(uC1, uC2, h * 0.8) * (0.05 + f * 0.75 + scan * 0.4 + foot * 0.5) + uC1 * front * 1.4 + uHitC * hit;
    float a = clamp((0.035 + f * 0.48 + scan * 0.22 + foot * 0.35 + front * 0.9) * uA + hit * 0.75, 0.0, 1.0);
    gl_FragColor = vec4(c, a);
  }`;

const T_REQ = 1.7;

function World() {
  const dk = DK();
  const drive = useDrive();
  const { size } = useThree();
  const root = useRef<THREE.Group>(null);
  useShadows(root);
  const place = useLabels(useMemo(() => ['Air-gapped perimeter', 'Sovereign model', 'Audit log', 'No public path'], []), 's3-l-sol');

  const g = useMemo(() => {
    const dome = new THREE.SphereGeometry(R, 72, 28, 0, Math.PI * 2, 0, Math.PI / 2);
    const foot = new THREE.TorusGeometry(R, 0.022, 10, 160); foot.rotateX(Math.PI / 2);
    const inner = new THREE.TorusGeometry(R - 0.16, 0.008, 6, 160); inner.rotateX(Math.PI / 2);
    const orbit = new THREE.TorusGeometry(0.8, 0.007, 8, 120);
    const orbit2 = new THREE.TorusGeometry(1.0, 0.005, 8, 120);
    // the sovereign-model stack: four dark drums parted by light seams, on a base, under a cap
    const drums = merge([[cyl(0.66, 0.72, 0.1, 64), 0, 0, 0], ...[0, 1, 2, 3].map((k) => [cyl(0.47, 0.47, 0.19, 64), 0, 0.12 + k * 0.23, 0] as [THREE.BufferGeometry, number, number, number]), [cyl(0.3, 0.47, 0.12, 64), 0, 1.04, 0]]);
    const seam = cyl(0.474, 0.474, 0.028, 64);
    // audit column: record plates
    const plates = merge(Array.from({ length: N_REC }, (_, i) => [rbox(0.5, 0.036, 0.36, 0.012), 0, 0.03 + i * 0.066, 0] as [THREE.BufferGeometry, number, number, number]));
    const ripple = new THREE.RingGeometry(0.82, 1, 48);
    const dashes = merge(Array.from({ length: 4 }, (_, i) => [rbox(0.16, 0.006, 0.026, 0.003), -3.38 + i * 0.3, 0.012, ROAD_Z] as [THREE.BufferGeometry, number, number, number]));
    // the sealed perimeter: emitter posts round the foot of the dome, each with a lit cap
    const posts: Array<[THREE.BufferGeometry, number, number, number]> = [], caps: Array<[THREE.BufferGeometry, number, number, number]> = [];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.31; const x = Math.cos(a) * (R + 0.02), z = Math.sin(a) * (R + 0.02); posts.push([cyl(0.034, 0.05, 0.17, 16), x, 0, z]); caps.push([cyl(0.036, 0.036, 0.022, 16), x, 0.17, z]); }
    const ring = (r: number) => { const t = new THREE.TorusGeometry(r, 0.009, 6, 72); t.rotateX(Math.PI / 2); return t; };
    const beam = new THREE.CylinderGeometry(0.018, 0.06, 1.25, 20, 1, true); beam.translate(0, 0.625, 0);
    return { dome, foot, inner, orbit, orbit2, drums, seam, plates, ripple, dashes, posts: merge(posts), caps: merge(caps), podRing: ring(0.4), audRing: ring(0.46), killRing: ring(0.24), beam };
  }, []);

  const mat = useMemo(() => ({
    dome: new THREE.ShaderMaterial({
      uniforms: {
        uT: { value: 0 }, uA: { value: 0 }, uBuild: { value: 0 }, uHit: { value: 0 }, uR: { value: R },
        uHitP: { value: new THREE.Vector3(ROAD_END - D.x, 0.25, ROAD_Z - D.z) },
        uC1: { value: new THREE.Color('#8fc8ff') }, uC2: { value: new THREE.Color('#3d6dff') }, uHitC: { value: new THREE.Color(ROSE) },
      },
      vertexShader: domeVert, fragmentShader: domeFrag,
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
    }),
    foot: lit(COL.ice, 0),
    inner: lit(COL.ice, 0),
    caps: lit('#bfe0ff', 0),
    orbit: lit('#bfe0ff', 0),
    seams: [0, 1, 2, 3].map(() => lit('#bfe0ff', 0.5)),
    heart: lit('#e6f3ff'),
    beam: glowMat('#7fb6ff', 0),
    rose: glowMat(ROSE, 0),
    stop: lit(ROSE),
    kill: lit('#ff9c6b'),
    killRing: lit('#ff9c6b', 0.3),
    audRing: lit(COL.amber, 0.25),
    floor: new THREE.MeshLambertMaterial({ color: '#0a1019' }),
    screens: POD_A.map(() => lit('#2b4f80')),
    podRings: POD_A.map(() => lit(COL.ice, 0.2)),
  }), []);

  // audit records: an amber strip on each plate, written one by one
  const recs = useMemo(() => {
    const im = new THREE.InstancedMesh(box(0.34, 0.014, 0.004), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), N_REC);
    const o = new THREE.Object3D();
    for (let i = 0; i < N_REC; i++) { o.position.set(0, 0.041 + i * 0.066, 0.182); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, new THREE.Color('#33281c')); }
    return im;
  }, []);

  const ROAD_SPEED = 0.42;
  const wires = useMemo(() => {
    const pod = PODS.map((p) => [V(p.x - Math.cos(p.a) * 0.12, 0.46, p.z - Math.sin(p.a) * 0.12), V((p.x + D.x) / 2, 0.7, (p.z + D.z) / 2), V(D.x + Math.cos(p.a) * 0.56, 0.72, D.z + Math.sin(p.a) * 0.56)]);
    const aud = [V(D.x + Math.cos(-0.55) * 0.56, 0.86, D.z + Math.sin(-0.55) * 0.56), V((D.x + AUD.x) / 2, 1.1, (D.z + AUD.z) / 2), V(AUD.x, 0.9, AUD.z)];
    return { pod, aud, podC: pod.map((p) => route(...p)), audC: route(...aud) };
  }, []);
  const paths = useMemo<FlowPath[]>(() => [
    ...wires.pod.map((pts) => ({ pts, count: 0 })),
    { pts: wires.aud, count: 0, color: COL.amber },
    // the public road: traffic reaches the boundary and goes no further
    { pts: [V(-3.55, 0.1, ROAD_Z), V(-2.7, 0.1, ROAD_Z), V(ROAD_END - 0.02, 0.1, ROAD_Z)], count: 1, speed: ROAD_SPEED, size: 0.13, color: '#d5dce6' },
  ], [wires]);
  const roadLen = useMemo(() => new THREE.CatmullRomCurve3(paths[paths.length - 1].pts).getLength(), [paths]);

  const pools = useMemo<Pool[]>(() => [
    { x: D.x, z: D.z, r: 1.15, c: '#2f6fe0', i: 0.5 },
    { x: AUD.x, z: AUD.z, r: 0.5, c: '#ffb35c', i: 0.1 },
    { x: ROAD_END, z: ROAD_Z, r: 0.55, c: ROSE, i: 0 },
    ...PODS.map((p) => ({ x: p.x, z: p.z, r: 0.42, c: '#3d8bff', i: 0.12 })),
  ], []);
  const deckGain = useRef(0);

  const o1 = useRef<THREE.Mesh>(null), o2 = useRef<THREE.Mesh>(null), rip = useRef<THREE.Mesh>(null);
  const v = useMemo(() => new THREE.Vector3(), []);
  const amberC = useMemo(() => new THREE.Color(COL.amber), []), dim = useMemo(() => new THREE.Color('#33281c'), []), tc = useMemo(() => new THREE.Color(), []);
  const iceC = useMemo(() => new THREE.Color('#bfe0ff'), []);
  const scrLo = useMemo(() => new THREE.Color('#2b4f80'), []), scrHi = useMemo(() => new THREE.Color('#d6ebff'), []);
  const seq = useRef({ tt: -1, pod: 0, live: 0 });

  useFrame(() => {
    const t = drive.t, it = drive.intro;
    const show = landed(it);
    const live = clamp((it - 2.0) / 0.9);
    deckGain.current = clamp((it - 0.6) / 1.6);
    // the dome draws itself up from the ground while the platform turns in
    const b = clamp((it - 0.5) / 1.9);
    const u = mat.dome.uniforms;
    u.uT.value = t; u.uBuild.value = b < 1 ? 1 - Math.pow(1 - b, 2.2) : 1.01; u.uA.value = 0.6 + 0.4 * live;
    mat.foot.opacity = clamp((it - 0.4) / 0.8) * (0.7 + 0.2 * Math.sin(t * 1.2));
    mat.inner.opacity = 0.35 * clamp((it - 0.8) / 0.8);
    mat.caps.opacity = clamp((it - 0.9) / 0.8) * (0.7 + 0.3 * Math.sin(t * 1.2 + 1));
    mat.orbit.opacity = 0.55 * live;
    if (o1.current) o1.current.rotation.set(Math.PI / 2 + 0.18 * Math.sin(t * 0.4), 0, t * 0.3);
    if (o2.current) o2.current.rotation.set(Math.PI / 2 - 0.12, 0.1 * Math.sin(t * 0.3), -t * 0.18);
    // each attempt on the public road lands on the boundary as a rose ripple
    const ph = (t * (ROAD_SPEED / Math.max(0.6, roadLen))) % 1;
    const hit = live * (ph < 0.3 ? Math.pow(1 - ph / 0.3, 1.6) : 0);
    u.uHit.value = hit;
    if (rip.current) { rip.current.scale.setScalar(0.12 + (1 - hit) * 0.45); rip.current.visible = hit > 0.01; }
    mat.rose.opacity = hit * 0.85;
    pools[2].i = hit * 0.55;

    // one request at a time, in order: a pod sends, the model reads it (its seams light bottom to top),
    // the answer's record travels to the audit column and is written
    const since = it - 2.6;
    const q = since < 0 ? 0 : Math.floor(since / T_REQ), tt = since < 0 ? -1 : since % T_REQ;
    const pod = q % 3;
    seq.current.tt = tt; seq.current.pod = pod; seq.current.live = live;
    let read = 0;
    mat.seams.forEach((sm, k) => { const f = tt < 0 ? 0 : flash(tt, 0.52 + k * 0.08, 0.5); read = Math.max(read, f); sm.opacity = (0.3 + 0.2 * Math.sin(t * 1.5 + k)) * (0.35 + 0.65 * live) + 0.55 * f; });
    mat.beam.opacity = live * (0.1 + 0.3 * read);
    pools[0].i = 0.42 + 0.3 * read;
    POD_A.forEach((_, i) => {
      const f = tt >= 0 && pod === i ? flash(tt, 0, 0.7) : 0;
      mat.screens[i].color.copy(scrLo).lerp(scrHi, 0.14 + 0.86 * f * live);
      mat.podRings[i].opacity = 0.2 + 0.7 * f * live;
      pools[3 + i].i = 0.1 + 0.4 * f * live;
    });
    const n = q % N_REC, wrote = tt >= 1.28;
    const wf = tt < 0 ? 0 : flash(tt, 1.28, 0.42);
    for (let i = 0; i < N_REC; i++) {
      const on = since >= 0 && (i < n || (i === n && wrote)) ? 1 : 0;
      tc.copy(dim).lerp(amberC, on * 0.85); if (i === n && wf > 0) tc.multiplyScalar(1 + wf * 0.9);
      recs.setColorAt(i, tc);
    }
    if (recs.instanceColor) recs.instanceColor.needsUpdate = true;
    mat.audRing.opacity = 0.22 + 0.6 * wf;
    pools[1].i = 0.1 + 0.4 * wf;
    mat.killRing.opacity = 0.25 + 0.12 * Math.sin(t * 0.9);

    if (root.current) {
      root.current.rotation.y = -0.08 + Math.sin(t * 0.08) * 0.06 + drive.p * 0.2 + drive.px * 0.05;
      root.current.position.y = -drive.p * 0.5;
      root.current.updateWorldMatrix(true, false);
      const W = root.current.matrixWorld;
      const narrow = size.width < 520;
      v.set(D.x + Math.cos(0.62) * R, 0.1, D.z + Math.sin(0.62) * R).applyMatrix4(W); place(0, v, show, 'l');
      v.set(D.x, 2.05, D.z).applyMatrix4(W); place(1, v, show, 'c');
      v.set(AUD.x, 1.08, AUD.z).applyMatrix4(W); place(2, v, narrow ? 0 : show, 'c');
      v.set(-2.85, 0.22, ROAD_Z + 0.5).applyMatrix4(W); place(3, v, show, 'c', hit > 0.35);
    }
  });

  const step = (fire: Fire) => {
    const { tt, pod, live } = seq.current; if (tt < 0) return;
    fire(0, wires.podC[pod], span(tt, 0, 0.56), iceC, 0.17, live);
    fire(1, wires.audC, span(tt, 0.82, 1.3), amberC, 0.16, live);
  };

  return (
    <SpinIn from={-2.0}>
      <group ref={root}>
        <Plinth w={7.6} d={7.6} round />
        <Deck r={3.72} pools={pools} core={1.9} coreI={0.28} gain={deckGain} />
        {/* the public road, ending at the boundary, with its closed bollards */}
        <mesh geometry={rbox(ROAD_END + 3.6, 0.014, 0.44, 0.006)} material={dk.pad} position={[(-3.6 + ROAD_END) / 2, 0.004, ROAD_Z]} />
        <mesh geometry={g.dashes} material={dk.bodyHi} position={[0, 0.006, 0]} />
        {[-0.17, 0.17].map((dz) => (
          <group key={dz} position={[ROAD_END - 0.2, 0, ROAD_Z + dz]}>
            <mesh geometry={cyl(0.035, 0.04, 0.2, 16)} material={dk.bodyHi} />
            <mesh geometry={cyl(0.036, 0.036, 0.02, 16)} material={mat.stop} position={[0, 0.16, 0]} />
          </group>
        ))}
        {/* the enclave floor and its boundary */}
        <group position={[D.x, 0, D.z]}>
          <mesh geometry={cyl(R - 0.02, R + 0.04, 0.05, 128)} material={mat.floor} />
          <mesh geometry={g.foot} material={mat.foot} position={[0, 0.05, 0]} />
          <mesh geometry={g.inner} material={mat.inner} position={[0, 0.054, 0]} />
          <mesh geometry={g.posts} material={dk.bodyHi} />
          <mesh geometry={g.caps} material={mat.caps} />
          {/* the sovereign model: a dark stack whose seams light as it reads, two slow rings, a lit heart */}
          <group position={[0, 0.05, 0]} scale={1.12}>
            <mesh geometry={cyl(0.86, 0.92, 0.05, 72)} material={dk.pad} />
            <group position={[0, 0.05, 0]}>
              <mesh geometry={g.drums} material={dk.body} />
              {mat.seams.map((sm, k) => <mesh key={k} geometry={g.seam} material={sm} position={[0, 0.312 + k * 0.23, 0]} />)}
              <mesh geometry={cyl(0.12, 0.12, 0.05, 32)} material={mat.heart} position={[0, 1.16, 0]} />
              <mesh geometry={g.beam} material={mat.beam} position={[0, 1.2, 0]} />
            </group>
          </group>
          <mesh ref={o1} geometry={g.orbit} material={mat.orbit} position={[0, 0.86, 0]} scale={1.1} />
          <mesh ref={o2} geometry={g.orbit2} material={mat.orbit} position={[0, 0.52, 0]} scale={1.1} />
          <mesh geometry={g.dome} material={mat.dome} position={[0, 0.05, 0]} />
        </group>
        {/* operators' pods, each on its own lit ring, facing the core */}
        {PODS.map((p, i) => (
          <group key={i} position={[p.x, 0.05, p.z]}>
            <mesh geometry={g.podRing} material={mat.podRings[i]} position={[0, 0.006, 0]} />
            <group rotation={[0, Math.PI / 2 - p.a, 0]} scale={1.25}>
              <mesh geometry={rbox(0.5, 0.2, 0.3, 0.06)} material={dk.bodyHi} />
              <group position={[0, 0.2, 0.02]} rotation={[-0.4, 0, 0]}>
                <mesh geometry={rbox(0.44, 0.24, 0.03, 0.012)} material={dk.ink} />
                <mesh geometry={box(0.38, 0.18, 0.004)} material={mat.screens[i]} position={[0, 0.03, 0.017]} />
              </group>
            </group>
          </group>
        ))}
        {/* the kill switch: a small pedestal with a warm button */}
        <group position={[KILL.x, 0.05, KILL.z]}>
          <mesh geometry={g.killRing} material={mat.killRing} position={[0, 0.006, 0]} />
          <group scale={1.2}>
            <mesh geometry={cyl(0.13, 0.15, 0.16, 32)} material={dk.bodyHi} />
            <mesh geometry={cyl(0.07, 0.07, 0.03, 32)} material={mat.kill} position={[0, 0.16, 0]} />
          </group>
        </group>
        {/* the audit column */}
        <group position={[AUD.x, 0.05, AUD.z]}>
          <mesh geometry={g.audRing} material={mat.audRing} position={[0, 0.006, 0]} scale={1.25} />
          <group rotation={[0, 0.4, 0]} scale={1.25}>
            <mesh geometry={cyl(0.36, 0.4, 0.03, 40)} material={dk.bodyHi} />
            <mesh geometry={g.plates} material={dk.body} position={[0, 0.03, 0]} />
            <group position={[0, 0.03, 0]}><primitive object={recs} /></group>
          </group>
        </group>
        {/* where the public road meets the boundary */}
        <mesh ref={rip} geometry={g.ripple} material={mat.rose} position={[ROAD_END + 0.02, 0.32, ROAD_Z]} rotation={[0, -Math.PI / 2 + 0.22, 0]} visible={false} />
        <Flows paths={paths} reveal={1.9} lineOpacity={0.4} />
        <Packets n={2} step={step} />
      </group>
    </SpinIn>
  );
}

export default function DefencePerimeter({ className = '' }: { className?: string }) {
  return (
    <SceneCanvas mode="hero" className={className} camera={{ position: CAM.pos, fov: CAM.fov }} fog={[19, 36]} envIntensity={0.55}
      label="A sealed air-gapped enclave under a dome of light: a dark sovereign-model stack at the centre takes requests from operators' pods, every request is written to an amber audit column, and the public road stops at the boundary">
      <Rig pos={CAM.pos} target={CAM.target} sway={0.45} fov={CAM.fov} />
      <Studio span={6} />
      <World />
    </SceneCanvas>
  );
}
