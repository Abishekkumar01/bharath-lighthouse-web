'use client';
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useDrive, clamp } from '../core';

/* ==================================================================
   Solutions miniatures: a shared kit.
   Dark graphite-navy bodies on a graphite plinth. Each body carries
   its own light: a cool rim where its surface turns away from you,
   thin lit seams up its walls, a faint glow on its roof. Brighter
   light is kept for what is live: power, water, requests, records.
   Everything here is procedural.
   ================================================================== */

export const COL = {
  shell: '#101826', shell2: '#182334', steel: '#5a6b82', graphite: '#2a323d', ink: '#161c24',
  plinth: '#10151c', top: '#141a22', ice: '#a9d6ff', blue: '#3d8bff', amber: '#ffb35c', warm: '#ffe4b8', water: '#0d2a4d',
};

/* ---------- the lit body: a dark standard material that adds its own rim, wall seams and roof glow ---------- */
export function litBody(color: string, roughness: number, metalness: number, o: { rim?: number; seam?: number; seamK?: number; top?: number; tint?: string } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 1.25 });
  const u = { uRimC: { value: new THREE.Color(o.tint ?? '#5fa2ff') }, uRimK: { value: o.rim ?? 0.75 }, uSeam: { value: o.seam ?? 0.15 }, uSeamK: { value: o.seamK ?? 0.75 }, uTopK: { value: o.top ?? 0.1 } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLp; varying vec3 vWN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLp = position; vWN = normalize(mat3(modelMatrix) * normal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLp; varying vec3 vWN; uniform vec3 uRimC; uniform float uRimK; uniform float uSeam; uniform float uSeamK; uniform float uTopK;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {
          float lbF = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 3.4);
          float lbWall = 1. - smoothstep(.2, .6, abs(vWN.y));
          float lbD = abs(fract(vLp.y / uSeam + .5) - .5) * uSeam;
          float lbW = max(fwidth(vLp.y), .0015);
          float lbLine = (1. - smoothstep(lbW * .6, lbW * 1.8, lbD)) * (1. - smoothstep(.006, .02, lbW));
          float lbTop = smoothstep(.8, .98, vWN.y);
          totalEmissiveRadiance += uRimC * (lbF * uRimK + lbLine * lbWall * uSeamK + lbTop * uTopK);
        }`);
  };
  m.customProgramCacheKey = () => 'litBody';
  return m;
}

/* ---------- materials: one set, shared by every miniature (three keeps per-renderer state itself) ---------- */
function makeMats() {
  const std = (color: string, roughness: number, metalness: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  return {
    shell: litBody(COL.shell, 0.4, 0.5),
    shell2: litBody(COL.shell2, 0.34, 0.6, { rim: 0.7, seamK: 0.3 }),
    /** a body with no seams: small parts, machinery */
    body: litBody('#18212f', 0.4, 0.55, { seamK: 0 }),
    steel: std(COL.steel, 0.3, 0.8),
    graphite: std(COL.graphite, 0.42, 0.55),
    ink: std(COL.ink, 0.5, 0.35),
    plinth: std(COL.plinth, 0.48, 0.45),
    top: std('#0e131a', 0.55, 0.35),
    pad: std('#222b36', 0.7, 0.2),
    glass: std('#2a4c78', 0.1, 0.3, { transparent: true, opacity: 0.62, envMapIntensity: 1.6 }),
    solar: std('#14295a', 0.16, 0.65, { envMapIntensity: 1.8 }),
    lit: new THREE.MeshBasicMaterial({ color: COL.ice, toneMapped: false }),
    warm: new THREE.MeshBasicMaterial({ color: COL.warm, toneMapped: false }),
    dim: new THREE.MeshBasicMaterial({ color: '#3a5f8f', toneMapped: false }),
    terrain: std('#1b2431', 0.85, 0.1),
    crop: new THREE.MeshBasicMaterial({ color: '#2a6f9a', toneMapped: false }),
    field: std('#26302c', 0.9, 0.05),
  };
}
let MATS: ReturnType<typeof makeMats> | null = null;
export const mats = () => (MATS ??= makeMats());

/* ---------- geometry, cached; every building piece stands on y = 0 so it can rise from the ground ---------- */
const GEO = new Map<string, THREE.BufferGeometry>();
function cached(key: string, make: () => THREE.BufferGeometry) {
  let g = GEO.get(key);
  if (!g) { g = make(); GEO.set(key, g); }
  return g;
}
/** rounded box standing on the ground */
export const rbox = (w: number, h: number, d: number, r = 0.03) => cached(`rb${w},${h},${d},${r}`, () => {
  const g = new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3));
  g.translate(0, h / 2, 0); return g;
});
/** plain box standing on the ground */
export const box = (w: number, h: number, d: number) => cached(`b${w},${h},${d}`, () => { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); return g; });
/** cylinder standing on the ground */
export const cyl = (rt: number, rb: number, h: number, s = 24) => cached(`c${rt},${rb},${h},${s}`, () => { const g = new THREE.CylinderGeometry(rt, rb, h, s); g.translate(0, h / 2, 0); return g; });
/** gable roof: a prism across x, ridge along z */
export const gable = (w: number, d: number, h: number) => cached(`g${w},${d},${h}`, () => {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); g.computeVertexNormals(); return g;
});
/** factory sawtooth roof: n teeth across x */
export const sawtooth = (w: number, d: number, h: number, n: number) => cached(`s${w},${d},${h},${n}`, () => {
  const s = new THREE.Shape(); const tw = w / n;
  s.moveTo(-w / 2, 0);
  for (let i = 0; i < n; i++) { const x0 = -w / 2 + i * tw; s.lineTo(x0, h); s.lineTo(x0 + tw, 0); }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); g.computeVertexNormals(); return g;
});
/** a tube along points (smooth), for pipes and wires */
export function tube(pts: THREE.Vector3[], r: number, seg = 64, radial = 8) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.2), seg, r, radial, false);
}
/** a hanging wire between two points */
export function sag(a: THREE.Vector3, b: THREE.Vector3, depth: number, n = 10) {
  const out: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * depth; out.push(p); }
  return out;
}
export { mergeGeometries };
/** merge copies of cached pieces into one geometry: [geometry, x, y, z, rotY?, rotX?, rotZ?] */
export function merge(parts: Array<[THREE.BufferGeometry, number, number, number, number?, number?, number?]>) {
  const gs = parts.map(([g, x, y, z, ry = 0, rx = 0, rz = 0]) => {
    let c = g.index ? g.toNonIndexed() : g.clone();
    if (!c.getAttribute('uv')) c.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(c.getAttribute('position').count * 2), 2));
    if (rx) c.rotateX(rx); if (rz) c.rotateZ(rz); if (ry) c.rotateY(ry);
    c.translate(x, y, z);
    for (const k of Object.keys(c.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') c.deleteAttribute(k);
    c = c as THREE.BufferGeometry;
    return c;
  });
  return mergeGeometries(gs)!;
}
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* ---------- the plinth: a satin graphite slab with a lit edge, the miniature's table ---------- */
export function Plinth({ w, d, h = 0.32, r = 0.22, round }: { w: number; d: number; h?: number; r?: number; round?: boolean }) {
  const m = mats();
  const { slab, top, edge } = useMemo(() => {
    let slab: THREE.BufferGeometry, top: THREE.BufferGeometry;
    let edgePts: THREE.Vector3[];
    if (round) {
      slab = new THREE.CylinderGeometry(w / 2, w / 2 + 0.08, h, 96); slab.translate(0, -h / 2, 0);
      top = new THREE.CircleGeometry(w / 2 - 0.06, 96); top.rotateX(-Math.PI / 2); top.translate(0, 0.002, 0);
      edgePts = Array.from({ length: 129 }, (_, i) => { const a = (i / 128) * Math.PI * 2; return V(Math.cos(a) * (w / 2 - 0.03), 0.004, Math.sin(a) * (w / 2 - 0.03)); });
    } else {
      slab = new RoundedBoxGeometry(w, h, d, 4, r); slab.translate(0, -h / 2, 0);
      const s = new THREE.Shape(); const hw = w / 2 - 0.06, hd = d / 2 - 0.06, rr = r * 0.8;
      s.moveTo(-hw + rr, -hd); s.lineTo(hw - rr, -hd); s.quadraticCurveTo(hw, -hd, hw, -hd + rr); s.lineTo(hw, hd - rr); s.quadraticCurveTo(hw, hd, hw - rr, hd);
      s.lineTo(-hw + rr, hd); s.quadraticCurveTo(-hw, hd, -hw, hd - rr); s.lineTo(-hw, -hd + rr); s.quadraticCurveTo(-hw, -hd, -hw + rr, -hd);
      top = new THREE.ShapeGeometry(s, 12); top.rotateX(-Math.PI / 2); top.translate(0, 0.002, 0);
      edgePts = s.getSpacedPoints(160).map((p) => V(p.x, 0.004, p.y));
    }
    const edge = new THREE.BufferGeometry().setFromPoints(edgePts);
    return { slab, top, edge };
  }, [w, d, h, r, round]);
  const edgeMat = useMemo(() => new THREE.LineBasicMaterial({ color: COL.ice, transparent: true, opacity: 0.32, toneMapped: false }), []);
  return (
    <group>
      <mesh geometry={slab} material={m.plinth} receiveShadow />
      <mesh geometry={top} material={m.top} receiveShadow />
      <lineLoop geometry={edge} material={edgeMat} />
    </group>
  );
}

/* ---------- studio light: soft key with real shadows, a cool rim, a faint fill ---------- */
export function Studio({ span = 6, keyPos = [-3.6, 8.5, 2.6] as [number, number, number], rim = 0.9, hemi = 0.42, keyI = 2.3 }: { span?: number; keyPos?: [number, number, number]; rim?: number; hemi?: number; keyI?: number }) {
  const { gl } = useThree();
  // set before the first compile (the canvas compiles shaders a frame after it is created)
  useLayoutEffect(() => { gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; }, [gl]);
  const key = useMemo(() => {
    const l = new THREE.DirectionalLight('#f4f7ff', keyI);
    l.position.set(...keyPos);
    l.castShadow = true;
    l.shadow.mapSize.set(1024, 1024);
    const c = l.shadow.camera; c.left = -span; c.right = span; c.top = span; c.bottom = -span; c.near = 1; c.far = 30;
    l.shadow.bias = -0.0006; l.shadow.normalBias = 0.025; l.shadow.radius = 3;
    return l;
  }, [span, keyPos, keyI]);
  return (
    <>
      <hemisphereLight args={['#d6e4ff', '#06080c', hemi]} />
      <primitive object={key} />
      <directionalLight position={[-6, 3.5, -6]} intensity={rim} color="#6aa6ff" />
      <directionalLight position={[-4, 2.5, 6]} intensity={0.25} color="#ffffff" />
    </>
  );
}

/** every mesh under the group casts and receives the key light's shadow, except light-only parts */
export function useShadows(root: React.RefObject<THREE.Object3D | null>) {
  useEffect(() => {
    root.current?.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.Material;
      const lightOnly = (mat as THREE.MeshBasicMaterial).isMeshBasicMaterial || (mat as THREE.ShaderMaterial).isShaderMaterial || mat.transparent;
      mesh.castShadow = !lightOnly;
      mesh.receiveShadow = !(mat as THREE.MeshBasicMaterial).isMeshBasicMaterial && !(mat as THREE.ShaderMaterial).isShaderMaterial;
    });
  });
}

/* ---------- build-in: pieces rise out of the plinth in turn, once, when the scene first shows ---------- */
const easeBack = (x: number) => { const c = 1.25; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
/** inside a SpinIn the whole model turns into place, so its pieces stand at full height from the start */
const SpinCtx = createContext(false);
export function Rise({ at = 0, dur = 0.8, children, position, rotation, scale = 1 }: { at?: number; dur?: number; children: ReactNode; position?: [number, number, number]; rotation?: [number, number, number]; scale?: number }) {
  const g = useRef<THREE.Group>(null);
  const drive = useDrive();
  const spun = useContext(SpinCtx);
  useFrame(() => {
    if (spun) return;
    const k = clamp((drive.intro - at) / dur);
    const e = k >= 1 ? 1 : easeBack(k);
    if (g.current) { g.current.scale.set(scale, Math.max(0.0001, e * scale), scale); g.current.visible = k > 0; }
  });
  if (spun) return <group position={position} rotation={rotation} scale={scale}>{children}</group>;
  return <group ref={g} position={position} rotation={rotation} scale={[scale, 0.0001, scale]} visible={false}>{children}</group>;
}

/* ---------- flows: dim lit path plus travelling pulses, in two draws per flow group ---------- */
export type FlowPath = { pts: THREE.Vector3[]; color?: string; speed?: number; count?: number; size?: number; phase?: number; reverse?: boolean; line?: number };
const pulseVert = /* glsl */`
  attribute float aSize; attribute vec3 aColor; attribute float aA; uniform float uPx;
  varying vec3 vC; varying float vA;
  void main(){ vC = aColor; vA = aA; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * uPx / -mv.z; gl_Position = projectionMatrix * mv; }`;
const pulseFrag = /* glsl */`
  varying vec3 vC; varying float vA;
  void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float core = smoothstep(0.32, 0.0, d); float halo = pow(max(0.0, 1.0 - d), 2.6);
    float a = (core * 0.9 + halo * 0.55) * vA; gl_FragColor = vec4(vC * a + core * vA * 0.35, a); }`;

export type FlowHandle = {
  /** per-path gain 0..1 (the path line and its pulses) */
  gain: number[];
  /** per-path colour override (null keeps the path colour) */
  tint: (THREE.Color | null)[];
};

/** Lit routes with pulses moving along them. `ctl` lets the motif dim, recolour or pause a path. */
export function Flows({ paths, ctl, reveal = 0.6, lineOpacity = 0.32, gainRef }: { paths: FlowPath[]; ctl?: React.MutableRefObject<FlowHandle | null>; reveal?: number; lineOpacity?: number; gainRef?: React.MutableRefObject<number> }) {
  const drive = useDrive();
  const { gl, camera } = useThree();
  const built = useMemo(() => {
    const curves = paths.map((p) => new THREE.CatmullRomCurve3(p.pts, false, 'catmullrom', 0.15));
    const lens = curves.map((c) => c.getLength());
    // lines: one geometry, colour per vertex, each vertex knows its path and how far along it is
    const pos: number[] = [], col: number[] = [], u: number[] = [], pi: number[] = [];
    const c = new THREE.Color();
    curves.forEach((cv, i) => {
      const n = Math.max(8, Math.round(lens[i] * 24));
      const pts = cv.getSpacedPoints(n);
      c.set(paths[i].color ?? COL.ice);
      for (let j = 0; j < n; j++) {
        const a = pts[j], b = pts[j + 1];
        pos.push(a.x, a.y, a.z, b.x, b.y, b.z); col.push(c.r, c.g, c.b, c.r, c.g, c.b);
        u.push(j / n, (j + 1) / n); pi.push(i, i);
      }
    });
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    lg.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
    lg.setAttribute('aU', new THREE.Float32BufferAttribute(u, 1));
    lg.setAttribute('aI', new THREE.Float32BufferAttribute(pi, 1));
    const lineMat = new THREE.ShaderMaterial({
      uniforms: { uGain: { value: new Array(paths.length).fill(1) }, uReveal: { value: 0 }, uO: { value: lineOpacity } },
      vertexShader: `attribute vec3 aColor; attribute float aU; attribute float aI; varying vec3 vC; varying float vU; varying float vI;
        void main(){ vC = aColor; vU = aU; vI = aI; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec3 vC; varying float vU; varying float vI; uniform float uGain[${paths.length}]; uniform float uReveal; uniform float uO;
        void main(){ if (vU > uReveal) discard; float g = uGain[int(vI + 0.5)]; float a = uO * (0.35 + 0.65 * g); gl_FragColor = vec4(vC * a, a); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    });
    const lines = new THREE.LineSegments(lg, lineMat); lines.frustumCulled = false;
    // pulses
    const slots: { path: number; off: number }[] = [];
    paths.forEach((p, i) => { const n = p.count ?? 3; for (let k = 0; k < n; k++) slots.push({ path: i, off: k / n + (p.phase ?? 0) }); });
    const pg = new THREE.BufferGeometry();
    const pp = new Float32Array(slots.length * 3), ps = new Float32Array(slots.length), pc = new Float32Array(slots.length * 3), pa = new Float32Array(slots.length);
    slots.forEach((s, k) => { const p = paths[s.path]; ps[k] = p.size ?? 0.09; c.set(p.color ?? COL.ice); pc[k * 3] = c.r; pc[k * 3 + 1] = c.g; pc[k * 3 + 2] = c.b; });
    pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    pg.setAttribute('aSize', new THREE.BufferAttribute(ps, 1));
    pg.setAttribute('aColor', new THREE.BufferAttribute(pc, 3));
    pg.setAttribute('aA', new THREE.BufferAttribute(pa, 1));
    const pm = new THREE.ShaderMaterial({ uniforms: { uPx: { value: 600 } }, vertexShader: pulseVert, fragmentShader: pulseFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const points = new THREE.Points(pg, pm); points.frustumCulled = false;
    const base = paths.map((p) => new THREE.Color(p.color ?? COL.ice));
    return { curves, lens, lines, points, slots, base };
  }, [paths, lineOpacity]);

  useEffect(() => {
    if (ctl) ctl.current = { gain: paths.map(() => 1), tint: paths.map(() => null) };
  }, [ctl, paths]);
  useEffect(() => () => { built.lines.geometry.dispose(); (built.lines.material as THREE.Material).dispose(); built.points.geometry.dispose(); (built.points.material as THREE.Material).dispose(); }, [built]);

  const tmp = useMemo(() => new THREE.Vector3(), []);
  const tc = useMemo(() => new THREE.Color(), []);
  useFrame(() => {
    const { lines, points, slots, curves, lens, base } = built;
    const lm = lines.material as THREE.ShaderMaterial;
    const g = gainRef ? gainRef.current : 1;
    const rv = clamp((drive.intro - reveal) / 1.4);
    lm.uniforms.uReveal.value = rv;
    const h = ctl?.current;
    for (let i = 0; i < paths.length; i++) lm.uniforms.uGain.value[i] = (h ? h.gain[i] : 1) * g;
    lm.uniforms.uO.value = lineOpacity * g;
    const pm = points.material as THREE.ShaderMaterial;
    pm.uniforms.uPx.value = gl.domElement.height / (2 * Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360));
    const pos = points.geometry.getAttribute('position') as THREE.BufferAttribute;
    const al = points.geometry.getAttribute('aA') as THREE.BufferAttribute;
    const co = points.geometry.getAttribute('aColor') as THREE.BufferAttribute;
    const live = clamp((drive.intro - reveal - 1.0) / 0.8);
    for (let k = 0; k < slots.length; k++) {
      const s = slots[k]; const p = paths[s.path];
      const speed = (p.speed ?? 0.55) / Math.max(0.6, lens[s.path]);
      let u = (s.off + drive.t * speed) % 1;
      if (p.reverse) u = 1 - u;
      curves[s.path].getPointAt(u, tmp);
      pos.setXYZ(k, tmp.x, tmp.y, tmp.z);
      // fade in at the start of the route and out at its end
      const edge = Math.min(1, u / 0.08, (1 - u) / 0.08);
      const gain = h ? h.gain[s.path] : 1;
      al.setX(k, edge * live * gain * g);
      const tint = h?.tint[s.path];
      tc.copy(tint ?? base[s.path]); co.setXYZ(k, tc.r, tc.g, tc.b);
    }
    pos.needsUpdate = true; al.needsUpdate = true; co.needsUpdate = true;
  });
  return (<><primitive object={built.lines} /><primitive object={built.points} /></>);
}

/* ---------- a soft glow point (status light, beacon) ---------- */
export function Glow({ position, color = COL.ice, size = 0.5, intensity }: { position: [number, number, number]; color?: string; size?: number; intensity?: React.MutableRefObject<number> }) {
  const { gl, camera } = useThree();
  const pts = useMemo(() => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute('aSize', new THREE.Float32BufferAttribute([size], 1));
    const c = new THREE.Color(color); g.setAttribute('aColor', new THREE.Float32BufferAttribute([c.r, c.g, c.b], 3));
    g.setAttribute('aA', new THREE.Float32BufferAttribute([1], 1));
    const m = new THREE.ShaderMaterial({ uniforms: { uPx: { value: 600 } }, vertexShader: pulseVert, fragmentShader: pulseFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
  }, [position, color, size]);
  useFrame(() => {
    (pts.material as THREE.ShaderMaterial).uniforms.uPx.value = gl.domElement.height / (2 * Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360));
    if (intensity) { const a = pts.geometry.getAttribute('aA') as THREE.BufferAttribute; a.setX(0, intensity.current); a.needsUpdate = true; }
  });
  return <primitive object={pts} />;
}

/** an expanding ring on the ground: detection / attention */
export function Ping({ position, color = COL.amber, radius = 0.6, on }: { position: [number, number, number]; color?: string; radius?: number; on: React.MutableRefObject<number> }) {
  const drive = useDrive();
  const m = useMemo(() => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide }), [color]);
  const g = useMemo(() => { const r = new THREE.RingGeometry(0.86, 1, 64); r.rotateX(-Math.PI / 2); return r; }, []);
  const a = useRef<THREE.Mesh>(null), b = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const k = on.current;
    [a.current, b.current].forEach((mesh, i) => {
      if (!mesh) return;
      const ph = (drive.t * 0.8 + i * 0.5) % 1;
      mesh.scale.setScalar(radius * (0.3 + ph));
      (mesh.material as THREE.MeshBasicMaterial).opacity = k * (1 - ph) * 0.7;
      mesh.visible = k > 0.01;
    });
  });
  return (<group position={position}><mesh ref={a} geometry={g} material={m} /><mesh ref={b} geometry={g} material={m.clone()} /></group>);
}

/** loop clock: seconds since the scene first showed, wrapped to a cycle that starts after the build */
export const cycle = (intro: number, start: number, period: number) => (intro < start ? -1 : (intro - start) % period);
/** a soft on/off window inside a cycle */
export const win = (t: number, a: number, b: number, f = 0.5) => (t < 0 ? 0 : clamp(Math.min((t - a) / f, (b - t) / f)));

/* ---------- a small house: walls, gable roof, two lit windows ---------- */
export function House({ w = 0.3, h = 0.2, d = 0.26, roof = 0.12 }: { w?: number; h?: number; d?: number; roof?: number }) {
  const m = mats();
  return (
    <>
      <mesh geometry={rbox(w, h + roof * 0.5, d, 0.02)} material={m.shell} />
      <mesh geometry={box(w * 0.5, 0.008, d * 0.5)} material={m.dim} position={[0, h + roof * 0.5, 0]} />
      <mesh geometry={box(w * 0.23, h * 0.3, 0.004)} material={m.warm} position={[-w * 0.2, h * 0.4, d / 2 + 0.002]} />
      <mesh geometry={box(w * 0.23, h * 0.3, 0.004)} material={m.warm} position={[w * 0.22, h * 0.4, d / 2 + 0.002]} />
    </>
  );
}

/* ---------- water: deep blue with slow moving light; strips flow along their length (uv.x) ---------- */
export function waterMat(opts: { flow?: number; len?: number; world?: boolean; deep?: string; mid?: string } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uT: { value: 0 }, uFlow: { value: opts.flow ?? 1 }, uLen: { value: opts.len ?? 4 }, uWorld: { value: opts.world ? 1 : 0 },
      uDeep: { value: new THREE.Color(opts.deep ?? '#0a2547') }, uMid: { value: new THREE.Color(opts.mid ?? '#1e5aa0') }, uHi: { value: new THREE.Color('#bfe0ff') },
    },
    vertexShader: /* glsl */`varying vec2 vUv; varying vec3 vW; varying vec3 vV; varying vec3 vN;
      void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`varying vec2 vUv; varying vec3 vW; varying vec3 vV; varying vec3 vN;
      uniform float uT; uniform float uFlow; uniform float uLen; uniform float uWorld; uniform vec3 uDeep; uniform vec3 uMid; uniform vec3 uHi;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
      void main(){
        vec2 p = uWorld > .5 ? vW.xz * 6.0 + vec2(uT * .09, uT * .05) : vec2(vUv.x * uLen * 5.0 - uT * .9 * uFlow, vUv.y * 3.0);
        float r = n(p * 1.3) * .55 + n(p * 3.7 + vec2(uT * .31, -uT * .23)) * .45;
        float glint = smoothstep(.74, .95, r);
        float fres = pow(1. - clamp(dot(normalize(vN), normalize(vV)), 0., 1.), 3.);
        vec3 c = mix(uDeep, uMid, .28 + r * .3) + uHi * (glint * .22 + fres * .3);
        gl_FragColor = vec4(c, 1.);
      }`,
  });
}

/** shared framing for the hero miniatures: the whole plinth sits inside the box with room for labels */
export const CAM = { pos: [6.7, 10.5, 15.6] as [number, number, number], target: [0.05, -0.2, 0.3] as [number, number, number], fov: 23.2 };

/** a round strut between two points (pylon legs, braces) */
export function strut(a: THREE.Vector3, b: THREE.Vector3, r: number) {
  const d = b.clone().sub(a); const len = d.length();
  const g = new THREE.CylinderGeometry(r, r, len, 8); g.translate(0, len / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  g.applyQuaternion(q); g.translate(a.x, a.y, a.z);
  return g;
}

/* ---------- entrance: the whole miniature turns into place, nothing pops out of the ground ---------- */
/** A confident start easing into a long settle (cubic out), a slight tip that levels as it lands,
    and the canvas fading in beneath it. Frames run at full rate while it moves. `turn` adds a slow
    continuous turn afterwards (radians per second). */
export function SpinIn({ children, dur = 2.9, from = -2.1, tip = 0.15, lift = -0.5, grow = 0.12, turn = 0 }: { children: ReactNode; dur?: number; from?: number; tip?: number; lift?: number; grow?: number; turn?: number }) {
  const g = useRef<THREE.Group>(null);
  const drive = useDrive();
  const { gl, invalidate } = useThree();
  const spun = useRef(0);
  useFrame(() => {
    const it = drive.intro;
    const k = clamp(it / dur), r = Math.pow(1 - k, 3);
    if (k < 1 && it > 0) invalidate();
    gl.domElement.style.opacity = String(clamp(it / 0.6));
    if (turn) spun.current += drive.dt * turn * clamp((it - dur * 0.8) / 1.2);
    const o = g.current; if (!o) return;
    o.rotation.set(tip * r, from * r + spun.current, -tip * 0.45 * r);
    o.position.y = lift * r * r;
    o.scale.setScalar(1 - grow * r);
  });
  return <SpinCtx.Provider value={true}><group ref={g}>{children}</group></SpinCtx.Provider>;
}
/** 0 → 1 as the entrance settles: use it to hold labels and live motion until the model has landed */
export const landed = (intro: number, dur = 2.9, after = 0.72, over = 0.7) => clamp((intro - dur * after) / over);


/* ---------- light that belongs to the ground and the air: pools, beams, rings ---------- */
let POOL_TEX: THREE.Texture | null = null;
function poolTex() {
  if (POOL_TEX) return POOL_TEX;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d')!; const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.42)'); g.addColorStop(0.7, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  POOL_TEX = new THREE.CanvasTexture(c); return POOL_TEX;
}
const POOL_GEO = () => cached('pool', () => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); return g; });
/** a soft pool of light on the ground under a module; `k` (a ref) scales it live */
export function Pool({ position, r = 1, color = COL.blue, opacity = 0.5, k }: { position: [number, number, number]; r?: number; color?: string; opacity?: number; k?: React.MutableRefObject<number> }) {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: poolTex(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), [color, opacity]);
  useFrame(() => { if (k) mat.opacity = opacity * k.current; });
  return <mesh geometry={POOL_GEO()} material={mat} position={position} scale={[r * 2, 1, r * 2]} renderOrder={2} />;
}
/** a column of light rising from a point and fading as it climbs */
export function Beam({ position, h = 3, r0 = 0.08, r1 = 0.3, color = COL.ice, opacity = 0.5, k }: { position: [number, number, number]; h?: number; r0?: number; r1?: number; color?: string; opacity?: number; k?: React.MutableRefObject<number> }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color(color) }, uO: { value: opacity } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uC; uniform float uO; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ float f = abs(dot(normalize(vN), vV)); float a = pow(1. - vUv.y, 2.2) * f * f * uO; gl_FragColor = vec4(uC * a, a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
  }), [color, opacity]);
  const geo = useMemo(() => { const g = new THREE.CylinderGeometry(r1, r0, h, 32, 1, true); g.translate(0, h / 2, 0); return g; }, [h, r0, r1]);
  useFrame(() => { if (k) mat.uniforms.uO.value = opacity * k.current; });
  return <mesh geometry={geo} material={mat} position={position} renderOrder={3} />;
}
/** a thin lit ring lying on the ground (a module's pad, an orbit) */
export function GroundRing({ position, r, w = 0.012, color = COL.ice, opacity = 0.45, k }: { position: [number, number, number]; r: number; w?: number; color?: string; opacity?: number; k?: React.MutableRefObject<number> }) {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), [color, opacity]);
  const geo = useMemo(() => { const g = new THREE.RingGeometry(r - w, r, 96); g.rotateX(-Math.PI / 2); return g; }, [r, w]);
  useFrame(() => { if (k) mat.opacity = opacity * k.current; });
  return <mesh geometry={geo} material={mat} position={position} renderOrder={2} />;
}
/** a faint lit survey grid on a rectangular plinth: gives the table a plan */
export function GridLines({ w, d, step = 0.5, opacity = 0.07, y = 0.006 }: { w: number; d: number; step?: number; opacity?: number; y?: number }) {
  const obj = useMemo(() => {
    const pts: number[] = []; const hw = w / 2, hd = d / 2;
    for (let x = -Math.floor(hw / step) * step; x <= hw + 1e-3; x += step) pts.push(x, y, -hd, x, y, hd);
    for (let z = -Math.floor(hd / step) * step; z <= hd + 1e-3; z += step) pts.push(-hw, y, z, hw, y, z);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: COL.ice, transparent: true, opacity, depthWrite: false, toneMapped: false }));
    l.frustumCulled = false; return l;
  }, [w, d, step, opacity, y]);
  return <primitive object={obj} />;
}
