'use client';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { director, smooth } from '../director';
import { rng } from '../util';
import { HotspotAnchors } from '../hotspots';

/* ==================================================================
   Sovereign compute: a GPU hall walked at eye height (1 unit = 1 m).
   Three cold aisles with glass containment; the camera walks the
   middle one, stops at a rack, and a GPU tray slides out.
   ================================================================== */

const RACK = { w: 0.6, h: 2.2, d: 1.15 };
const AISLES = [-8.4, 0, 8.4];
const ROW_X = 0.9 + RACK.d / 2; // rack centre offset from aisle centre
const Z_RACKS: number[] = [];
for (let i = 0; i < 22; i++) Z_RACKS.push(1.0 - i * (RACK.w + 0.02));
for (let i = 0; i < 22; i++) Z_RACKS.push(-15.0 - i * (RACK.w + 0.02));
export const TRAY_Z = Z_RACKS[10];
/** the middle (walked) aisle's containment doors, just past each run of racks */
const DOOR_Z = [1.42, -13.02, -14.58, -28.92];

/* ---------- rack front textures (servers, GPU nodes, switches, LEDs) ---------- */
function rackFront(seed: number) {
  const W = 256, H = 1024;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
  const e = document.createElement('canvas'); e.width = W; e.height = H; const ge = e.getContext('2d')!;
  ge.fillStyle = '#000'; ge.fillRect(0, 0, W, H);
  g.fillStyle = '#07090d'; g.fillRect(0, 0, W, H);
  // rails
  g.fillStyle = '#1a1e26'; g.fillRect(0, 0, 14, H); g.fillRect(W - 14, 0, 14, H);
  g.fillStyle = '#2a303b'; for (let y = 20; y < H - 20; y += 8) { g.fillRect(4, y, 5, 3); g.fillRect(W - 9, y, 5, 3); }
  const R = rng(seed);
  const U = (H - 40) / 42; let u = 0;
  const led = (x: number, y: number, col: string, r = 2.2) => { ge.fillStyle = col; ge.beginPath(); ge.arc(x, y, r, 0, 7); ge.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, y, r * 0.8, 0, 7); g.fill(); };
  const blue = '#4aa3ff', white = '#e8f2ff', ice = '#9fd4ff';
  while (u < 42) {
    const y = 20 + u * U; const kind = R();
    if (kind < 0.42 && u <= 34) {
      // 8U GPU node: perforated grille, two handles, drive cage, status bar
      const h = 8 * U - 3;
      const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#20252e'); gr.addColorStop(1, '#151920'); g.fillStyle = gr; g.fillRect(16, y + 1, W - 32, h);
      g.fillStyle = '#05070a';
      for (let yy = y + 10; yy < y + h * 0.72; yy += 6) for (let xx = 26 + ((yy / 6) % 2) * 3; xx < W - 26; xx += 6) { g.beginPath(); g.arc(xx, yy, 1.9, 0, 7); g.fill(); }
      // inner glow through the grille
      ge.fillStyle = 'rgba(40,110,255,.10)'; ge.fillRect(26, y + 10, W - 52, h * 0.62);
      g.fillStyle = '#2b313c'; g.fillRect(16, y + h * 0.75, W - 32, h * 0.22);
      for (let k = 0; k < 8; k++) { g.fillStyle = '#0d1015'; g.fillRect(24 + k * 26, y + h * 0.78, 22, h * 0.16); led(35 + k * 26, y + h * 0.9, R() < 0.8 ? blue : white, 1.6); }
      g.fillStyle = '#3a414d'; g.fillRect(18, y + 6, 6, h - 12); g.fillRect(W - 24, y + 6, 6, h - 12);
      led(W - 34, y + 10, white, 2.4); led(W - 44, y + 10, blue, 2.4);
      // thin light bar
      ge.fillStyle = 'rgba(80,160,255,.9)'; ge.fillRect(40, y + h * 0.73, W - 80, 2); g.fillStyle = '#5a8fd6'; g.fillRect(40, y + h * 0.73, W - 80, 2);
      u += 8;
    } else if (kind < 0.62) {
      // 1U switch: port rows with link LEDs
      const h = U - 2;
      g.fillStyle = '#1b1f27'; g.fillRect(16, y + 1, W - 32, h);
      for (let k = 0; k < 24; k++) { const x = 26 + k * 8.6; g.fillStyle = '#05070a'; g.fillRect(x, y + 5, 6, h - 10); if (R() < 0.7) led(x + 3, y + 4, R() < 0.6 ? ice : blue, 1.1); }
      u += 1;
    } else if (kind < 0.8 && u <= 40) {
      // 2U storage: drive sleds
      const h = 2 * U - 2;
      g.fillStyle = '#1e232c'; g.fillRect(16, y + 1, W - 32, h);
      for (let k = 0; k < 12; k++) { const x = 22 + k * 18; g.fillStyle = k % 2 ? '#2a303a' : '#262b35'; g.fillRect(x, y + 4, 15, h - 8); led(x + 7.5, y + h - 6, R() < 0.85 ? blue : white, 1.3); }
      u += 2;
    } else {
      // blanking panel
      g.fillStyle = '#0f1217'; g.fillRect(16, y + 1, W - 32, U - 2);
      g.fillStyle = '#161a21'; g.fillRect(16, y + 1, W - 32, 2);
      u += 1;
    }
  }
  // top status strip of the cabinet
  ge.fillStyle = 'rgba(70,150,255,1)'; ge.fillRect(30, 8, W - 60, 3); g.fillStyle = '#5b95e0'; g.fillRect(30, 8, W - 60, 3);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const em = new THREE.CanvasTexture(e); em.colorSpace = THREE.SRGBColorSpace;
  return { map, em };
}
function floorTiles() {
  const S = 512; const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d')!;
  g.fillStyle = '#5c6270'; g.fillRect(0, 0, S, S);
  const R = rng(9);
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '0,0,0'},${R() * 0.05})`; g.fillRect(R() * S, R() * S, 2, 2); }
  g.strokeStyle = '#1b1f27'; g.lineWidth = 6; g.strokeRect(0, 0, S / 2, S / 2); g.strokeRect(S / 2, 0, S / 2, S / 2); g.strokeRect(0, S / 2, S / 2, S / 2); g.strokeRect(S / 2, S / 2, S / 2, S / 2);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/** Light pooled on the floor under every ceiling bar (baked: no lights, no mirror pass). Floor spans x -24..24, z -38..10. */
function lightPools() {
  const S = 1024; const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d')!;
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
  const px = (x: number, z: number) => [((x + 24) / 48) * S, ((z + 38) / 48) * S];
  g.globalCompositeOperation = 'lighter';
  for (const ax of AISLES) for (let z = 2; z > -31; z -= 2.4) {
    const [X, Y] = px(ax, z);
    const rg = g.createRadialGradient(X, Y, 0, X, Y, S * 0.05);
    rg.addColorStop(0, 'rgba(120,150,200,.55)'); rg.addColorStop(0.45, 'rgba(70,95,150,.18)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(X - S * 0.06, Y - S * 0.06, S * 0.12, S * 0.12);
    // sharp reflection streak of the bar itself
    g.fillStyle = 'rgba(170,195,240,.35)'; g.fillRect(X - S * 0.014, Y - 1.5, S * 0.028, 3);
  }
  // rack LED glow spilling onto the floor along every row
  for (const ax of AISLES) for (const s of [-1, 1]) {
    const [X0] = px(ax + s * 0.95, 0);
    const lg = g.createLinearGradient(X0 - 14, 0, X0 + 14, 0);
    lg.addColorStop(0, 'rgba(40,100,255,0)'); lg.addColorStop(0.5, 'rgba(40,100,255,.16)'); lg.addColorStop(1, 'rgba(40,100,255,0)');
    g.fillStyle = lg; const [, Y0] = px(0, 1.4); const [, Y1] = px(0, -28.9); g.fillRect(X0 - 14, Y1, 28, Y0 - Y1);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false;
  return t;
}

type Inst = { x: number; z: number; ry: number; v: number };
function layout() {
  const racks: Inst[] = [];
  const R = rng(5);
  for (const ax of AISLES) for (const s of [-1, 1]) for (const z of Z_RACKS) racks.push({ x: ax + s * ROW_X, z, ry: s < 0 ? Math.PI / 2 : -Math.PI / 2, v: Math.floor(R() * 3) });
  return racks;
}

function Racks() {
  const racks = useMemo(layout, []);
  const fronts = useMemo(() => [rackFront(11), rackFront(23), rackFront(37)], []);
  const body = useMemo(() => new THREE.MeshStandardMaterial({ color: '#12161d', metalness: 0.75, roughness: 0.42, envMapIntensity: 0.8 }), []);
  const frontMats = useMemo(() => fronts.map((f) => new THREE.MeshStandardMaterial({ map: f.map, emissiveMap: f.em, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.35, metalness: 0.55, roughness: 0.48, envMapIntensity: 0.7 })), [fronts]);
  const bodyGeo = useMemo(() => new THREE.BoxGeometry(RACK.d, RACK.h + 0.05, RACK.w), []);
  const frontGeo = useMemo(() => new THREE.PlaneGeometry(RACK.w - 0.02, RACK.h - 0.02), []);
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const done = useRef(false);
  useFrame(() => {
    if (done.current || !bodyRef.current || refs.current.some((r) => !r)) return;
    const m = new THREE.Object3D(); const counts = [0, 0, 0];
    racks.forEach((r, i) => {
      m.position.set(r.x, RACK.h / 2 + 0.02, r.z); m.rotation.set(0, 0, 0); m.updateMatrix(); bodyRef.current!.setMatrixAt(i, m.matrix);
      const dir = r.ry > 0 ? 1 : -1; // +π/2 faces +x
      m.position.set(r.x + dir * (RACK.d / 2 + 0.004), RACK.h / 2 + 0.03, r.z); m.rotation.set(0, r.ry, 0); m.updateMatrix();
      refs.current[r.v]!.setMatrixAt(counts[r.v]++, m.matrix);
    });
    bodyRef.current.instanceMatrix.needsUpdate = true;
    refs.current.forEach((im, k) => { im!.count = counts[k]; im!.instanceMatrix.needsUpdate = true; });
    done.current = true;
  });
  return (
    <group>
      <instancedMesh ref={bodyRef} args={[bodyGeo, body, racks.length]} frustumCulled={false} />
      {frontMats.map((mat, k) => <instancedMesh key={k} ref={(el) => { refs.current[k] = el; }} args={[frontGeo, mat, racks.length]} frustumCulled={false} />)}
    </group>
  );
}

/** Static parts are merged per material: one draw call each instead of hundreds. */
function boxAt(w: number, h: number, d: number, x: number, y: number, z: number) { return new THREE.BoxGeometry(w, h, d).translate(x, y, z); }
function planeAt(w: number, h: number, x: number, y: number, z: number, rx = 0) { const g = new THREE.PlaneGeometry(w, h); if (rx) g.rotateX(rx); return g.translate(x, y, z); }
const merged = (parts: THREE.BufferGeometry[]) => mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)), false)!;

/** Glass containment over each cold aisle, light bars, cable trays, end doors. */
function HallFabric() {
  const lightBars = useMemo(() => { const p: [number, number, number][] = []; for (const ax of AISLES) for (let z = 2; z > -31; z -= 2.4) p.push([ax, 3.05, z]); return p; }, []);
  // envMapIntensity kept low: a strong studio reflection on the roof glass read as a dark blob overhead
  const glass = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#9fc4ff', roughness: 0.16, metalness: 0, transmission: 0, transparent: true, opacity: 0.08, clearcoat: 1, clearcoatRoughness: 0.22, envMapIntensity: 0.6, depthWrite: false, side: THREE.DoubleSide }), []);
  const frame = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2a313d', metalness: 0.9, roughness: 0.35 }), []);
  const bar = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.6, 3.0), toneMapped: false }), []);
  const tray = useMemo(() => new THREE.MeshStandardMaterial({ color: '#3a414c', metalness: 0.85, roughness: 0.5 }), []);
  const fiber = useMemo(() => new THREE.MeshStandardMaterial({ color: '#1d3f8a', emissive: new THREE.Color('#123a99'), emissiveIntensity: 0.5, roughness: 0.6 }), []);
  const barRef = useRef<THREE.InstancedMesh>(null); const placed = useRef(false);
  // the walked aisle's end doors are real sliding doors: they part as the visitor reaches them (no walking through glass)
  const leaves = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ camera }) => {
    if (director.world === 'compute') DOOR_Z.forEach((z, i) => {
      const open = 1 - smooth(1.4, 4.2, Math.abs(camera.position.z - z));
      const a = leaves.current[i * 2], b = leaves.current[i * 2 + 1];
      if (a) a.position.x = -0.45 - open * 0.84;
      if (b) b.position.x = 0.45 + open * 0.84;
    });
    if (placed.current || !barRef.current) return;
    const m = new THREE.Object3D();
    lightBars.forEach((p, i) => { m.position.set(...p); m.updateMatrix(); barRef.current!.setMatrixAt(i, m.matrix); });
    barRef.current.instanceMatrix.needsUpdate = true; placed.current = true;
  });
  const geo = useMemo(() => {
    const segs: [number, number][] = [[1.4, -13.0], [-14.6, -28.9]];
    const G: THREE.BufferGeometry[] = [], F: THREE.BufferGeometry[] = [], T: THREE.BufferGeometry[] = [], C: THREE.BufferGeometry[] = [];
    for (const ax of AISLES) {
      for (const [z0, z1] of segs) {
        const len = z0 - z1, zc = (z0 + z1) / 2;
        G.push(planeAt(1.8, len, ax, 2.36, zc, -Math.PI / 2));
        F.push(boxAt(0.05, 0.06, len, ax - 0.9, 2.36, zc), boxAt(0.05, 0.06, len, ax + 0.9, 2.36, zc));
        for (let i = 0; i < Math.floor(len / 1.2); i++) F.push(boxAt(1.8, 0.04, 0.04, ax, 2.37, z0 - i * 1.2));
        [z0, z1].forEach((z, j) => {
          const zz = z + (j ? -0.02 : 0.02);
          if (ax !== 0) G.push(planeAt(1.8, 2.34, ax, 1.18, zz)); // the walked aisle gets sliding doors instead (below)
          F.push(boxAt(1.8, 0.06, 0.05, ax, 2.33, zz), boxAt(0.04, 2.34, 0.05, ax - 0.88, 1.17, zz), boxAt(0.04, 2.34, 0.05, ax + 0.88, 1.17, zz));
        });
      }
      for (const sgn of [-1, 1]) {
        const x = ax + sgn * ROW_X;
        T.push(boxAt(0.5, 0.02, 32, x, 2.95, -14), boxAt(0.02, 0.1, 32, x - 0.25, 3.0, -14), boxAt(0.02, 0.1, 32, x + 0.25, 3.0, -14));
        C.push(boxAt(0.36, 0.05, 32, x, 2.995, -14));
      }
    }
    return { glass: merged(G), frame: merged(F), tray: merged(T), fiber: merged(C) };
  }, []);
  return (
    <group>
      <instancedMesh ref={barRef} args={[undefined, bar, lightBars.length]} frustumCulled={false}>
        <boxGeometry args={[1.5, 0.035, 0.07]} />
      </instancedMesh>
      <mesh geometry={geo.frame} material={frame} />
      <mesh geometry={geo.tray} material={tray} />
      <mesh geometry={geo.fiber} material={fiber} />
      <mesh geometry={geo.glass} material={glass} />
      {DOOR_Z.map((z, i) => [-1, 1].map((sd, j) => (
        <group key={`${i}${j}`} ref={(el) => { leaves.current[i * 2 + j] = el; }} position={[sd * 0.45, 1.18, z]}>
          <mesh material={glass}><planeGeometry args={[0.88, 2.3]} /></mesh>
          <mesh material={frame} position={[-sd * 0.43, 0, 0]}><boxGeometry args={[0.025, 2.3, 0.03]} /></mesh>
          <mesh material={frame} position={[-sd * 0.36, 0, 0.02]}><boxGeometry args={[0.012, 0.42, 0.02]} /></mesh>
        </group>
      )))}
      {/* far wall with a lit exit */}
      <mesh position={[0, 3, -33]}><planeGeometry args={[60, 8]} /><meshStandardMaterial color="#0b0f17" roughness={0.9} /></mesh>
      <mesh position={[0, 1.3, -32.95]}><planeGeometry args={[2.2, 2.6]} /><meshBasicMaterial color={new THREE.Color(0.7, 0.92, 1.45)} toneMapped={false} /></mesh>
    </group>
  );
}

/* ---------- GPU tray detail textures ---------- */
function pcbTexture() {
  const W = 1024, H = 512; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
  g.fillStyle = '#071226'; g.fillRect(0, 0, W, H);
  const R = rng(17);
  g.lineCap = 'round';
  for (let k = 0; k < 420; k++) {
    // traces: orthogonal runs with 45-degree jogs, as on a real board
    let x = R() * W, y = R() * H; g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 4; s++) { const d = 20 + R() * 120; if (R() < 0.5) x += (R() < 0.5 ? -d : d); else y += (R() < 0.5 ? -d : d); g.lineTo(x, y); }
    g.strokeStyle = `rgba(70,120,200,${0.12 + R() * 0.18})`; g.lineWidth = R() < 0.85 ? 1 : 2.2; g.stroke();
  }
  for (let k = 0; k < 900; k++) { g.fillStyle = R() < 0.5 ? 'rgba(200,170,90,.55)' : 'rgba(140,170,220,.35)'; g.fillRect(R() * W, R() * H, 2, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function bezelTexture() {
  const W = 512, H = 200; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
  const e = document.createElement('canvas'); e.width = W; e.height = H; const ge = e.getContext('2d')!;
  g.fillStyle = '#1b2029'; g.fillRect(0, 0, W, H); ge.fillStyle = '#000'; ge.fillRect(0, 0, W, H);
  // hex perforation
  g.fillStyle = '#05070a';
  for (let y = 18, row = 0; y < H - 30; y += 9, row++) for (let x = 40 + (row % 2) * 5; x < W - 40; x += 10) { g.beginPath(); for (let a = 0; a < 6; a++) { const t = a / 6 * Math.PI * 2 + Math.PI / 6; g.lineTo(x + Math.cos(t) * 3.6, y + Math.sin(t) * 3.6); } g.fill(); }
  ge.fillStyle = 'rgba(40,110,255,.14)'; ge.fillRect(40, 14, W - 80, H - 48);
  g.fillStyle = '#2c333f'; g.fillRect(0, H - 26, W, 26);
  const led = (x: number, col: string) => { ge.fillStyle = col; ge.fillRect(x, H - 16, 10, 4); g.fillStyle = col; g.fillRect(x, H - 16, 10, 4); };
  for (let k = 0; k < 8; k++) led(60 + k * 22, '#5aa8ff');
  led(W - 90, '#e8f2ff'); led(W - 70, '#5aa8ff');
  g.fillStyle = '#3c4452'; g.fillRect(6, 10, 18, H - 20); g.fillRect(W - 24, 10, 18, H - 20);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const em = new THREE.CanvasTexture(e); em.colorSpace = THREE.SRGBColorSpace;
  return { map, em };
}

const TRAY_ANCHORS = [
  { id: 'gpu-modules', pos: new THREE.Vector3(-0.3, 0.11, -0.1) },
  { id: 'gpu-fabric', pos: new THREE.Vector3(-0.12, 0.03, 0.02) },
  { id: 'gpu-cooling', pos: new THREE.Vector3(0.33, 0.16, -0.17) },
  { id: 'gpu-secure', pos: new THREE.Vector3(0.17, 0.07, 0.12) },
];

/** The GPU tray that slides out of a rack for the close-up: eight finned accelerator modules
 *  on a high-speed fabric, two processors with memory, a fan wall and a perforated bezel.
 *  Local axes: +x is the aisle (front), z is across the rack, y is up. */
function GpuTray() {
  const g = useRef<THREE.Group>(null);
  const finsRef = useRef<THREE.InstancedMesh>(null);
  const dimmRef = useRef<THREE.InstancedMesh>(null);
  const pcb = useMemo(pcbTexture, []);
  const bezel = useMemo(bezelTexture, []);
  const mats = useMemo(() => ({
    chassis: new THREE.MeshStandardMaterial({ color: '#1a1f28', metalness: 0.85, roughness: 0.38 }),
    pcb: new THREE.MeshStandardMaterial({ map: pcb, metalness: 0.25, roughness: 0.6 }),
    plate: new THREE.MeshStandardMaterial({ color: '#8f98a6', metalness: 1, roughness: 0.34, envMapIntensity: 0.8 }),
    fin: new THREE.MeshStandardMaterial({ color: '#7d8694', metalness: 0.95, roughness: 0.42, envMapIntensity: 0.7 }),
    rail: new THREE.MeshStandardMaterial({ color: '#6b7380', metalness: 1, roughness: 0.3, envMapIntensity: 0.8 }),
    module: new THREE.MeshStandardMaterial({ color: '#10151d', metalness: 0.5, roughness: 0.45 }),
    handle: new THREE.MeshStandardMaterial({ color: '#2a313c', metalness: 0.9, roughness: 0.3 }),
    dimm: new THREE.MeshStandardMaterial({ color: '#0f1a2e', metalness: 0.4, roughness: 0.5 }),
    fan: new THREE.MeshStandardMaterial({ color: '#0b0e13', metalness: 0.3, roughness: 0.7 }),
    bezel: new THREE.MeshStandardMaterial({ map: bezel.map, emissiveMap: bezel.em, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.4, metalness: 0.6, roughness: 0.45 }),
    edge: new THREE.LineBasicMaterial({ color: '#7fb8ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
    glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 0.75, 2.0), toneMapped: false, transparent: true, opacity: 0 }),
    slot: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.55, 1.5), toneMapped: false, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
  }), [pcb, bezel]);
  const mid = useRef<THREE.Group>(null);
  const hs = useMemo(() => ({ value: 0 }), []);
  const outline = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(0.9, 0.036, 0.44)), []);
  const gpus = useMemo(() => { const a: [number, number][] = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) a.push([-0.36 + i * 0.118, -0.1 + j * 0.2]); return a; }, []);
  const FINS = 17;
  const trayGeo = useMemo(() => {
    const cyl = (r: number, h: number, seg: number, x: number, y: number, z: number, rz = 0) => { const c = new THREE.CylinderGeometry(r, r, h, seg); if (rz) c.rotateZ(rz); return c.translate(x, y, z); };
    const chassis = [boxAt(0.9, 0.012, 0.44, 0, -0.006, 0), boxAt(0.9, 0.036, 0.008, 0, 0.018, 0.216), boxAt(0.9, 0.036, 0.008, 0, 0.018, -0.216)];
    const pcbG = [boxAt(0.8, 0.006, 0.41, -0.02, 0.003, 0)];
    const module: THREE.BufferGeometry[] = [], plate: THREE.BufferGeometry[] = [], handle: THREE.BufferGeometry[] = [], fan: THREE.BufferGeometry[] = [], glow: THREE.BufferGeometry[] = [];
    for (const [x, z] of gpus) {
      module.push(boxAt(0.11, 0.006, 0.17, x, 0.008, z));
      plate.push(boxAt(0.1, 0.012, 0.152, x, 0.017, z));
      for (const [sx, sz] of [[-0.046, -0.072], [0.046, -0.072], [-0.046, 0.072], [0.046, 0.072]]) handle.push(cyl(0.004, 0.004, 10, x + sx, 0.025, z + sz));
      glow.push(boxAt(0.002, 0.003, 0.11, x + 0.056, 0.012, z));
    }
    for (const dz of [-0.012, 0.012]) glow.push(boxAt(0.46, 0.003, 0.004, -0.18, 0.012, dz));
    for (const z of [-0.1, 0.1]) plate.push(boxAt(0.1, 0.012, 0.1, 0.17, 0.012, z));
    for (let k = 0; k < 6; k++) { const z = -0.18 + k * 0.072; fan.push(boxAt(0.04, 0.14, 0.068, 0.33, 0.075, z)); plate.push(cyl(0.012, 0.002, 24, 0.351, 0.075, z, Math.PI / 2)); }
    for (const z of [-0.2, 0.2]) handle.push(boxAt(0.012, 0.14, 0.022, 0.47, 0.075, z), boxAt(0.03, 0.012, 0.022, 0.458, 0.137, z), boxAt(0.03, 0.012, 0.022, 0.458, 0.013, z));
    return { chassis: merged(chassis), pcb: merged(pcbG), module: merged(module), plate: merged(plate), handle: merged(handle), fan: merged(fan), glow: merged(glow) };
  }, [gpus]);
  useLayoutEffect(() => {
    const m = new THREE.Object3D(); let k = 0;
    if (finsRef.current) {
      for (const [x, z] of gpus) for (let f = 0; f < FINS; f++) { m.position.set(x, 0.062, z - 0.075 + f * (0.15 / (FINS - 1))); m.updateMatrix(); finsRef.current.setMatrixAt(k++, m.matrix); }
      for (const z of [-0.1, 0.1]) for (let f = 0; f < 12; f++) { m.position.set(0.17, 0.052, z - 0.045 + f * (0.09 / 11)); m.scale.set(0.8, 0.75, 1); m.updateMatrix(); finsRef.current.setMatrixAt(k++, m.matrix); m.scale.set(1, 1, 1); }
      finsRef.current.instanceMatrix.needsUpdate = true;
    }
    if (dimmRef.current) {
      let d = 0;
      for (const zc of [-0.1, 0.1]) for (const side of [-1, 1]) for (let s = 0; s < 4; s++) { m.position.set(0.17 + side * (0.075 + s * 0.012), 0.032, zc); m.updateMatrix(); dimmRef.current.setMatrixAt(d++, m.matrix); }
      dimmRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [gpus]);
  useFrame(() => {
    const r = director.chapter === 'compute' ? director.r : 0;
    // a real slide: unlatch, ease out on telescopic rails, settle
    const out = smooth(0.47, 0.6, r) * (1 - smooth(0.72, 0.8, r));
    if (g.current) g.current.position.x = -ROW_X + RACK.d / 2 - 0.45 + out * 0.62;
    if (mid.current) mid.current.position.x = -ROW_X + RACK.d / 2 - 0.45 + out * 0.31;
    mats.edge.opacity = out * 0.35; mats.glow.opacity = 0.2 + out * 0.6; mats.slot.opacity = out * 0.9;
    hs.value = smooth(0.58, 0.61, r) * (1 - smooth(0.7, 0.73, r));
  });
  return (
    <>
    {/* fixed outer rails inside the rack, the telescopic middle rail, and a soft light in the open slot */}
    {[-0.229, 0.229].map((z) => <mesh key={z} material={mats.rail} position={[-ROW_X + RACK.d / 2 - 0.5, 1.236, TRAY_Z + z]}><boxGeometry args={[0.95, 0.03, 0.006]} /></mesh>)}
    <group ref={mid} position={[0, 1.24, TRAY_Z]}>
      {[-0.225, 0.225].map((z) => <mesh key={z} material={mats.rail} position={[0, 0.0, z]}><boxGeometry args={[0.86, 0.022, 0.005]} /></mesh>)}
    </group>
    {[1.222, 1.33].map((y) => <mesh key={y} material={mats.slot} position={[-ROW_X + RACK.d / 2 + 0.003, y, TRAY_Z]} rotation-y={Math.PI / 2}><planeGeometry args={[0.44, 0.006]} /></mesh>)}
    <group ref={g} position={[0, 1.24, TRAY_Z]}>
      {/* static parts merged per material (chassis, board, modules, plates, screws, handles, fans, light strips) */}
      <mesh geometry={trayGeo.chassis} material={mats.chassis} />
      <mesh geometry={trayGeo.pcb} material={mats.pcb} />
      <mesh geometry={trayGeo.module} material={mats.module} />
      <mesh geometry={trayGeo.plate} material={mats.plate} />
      <mesh geometry={trayGeo.handle} material={mats.handle} />
      <mesh geometry={trayGeo.fan} material={mats.fan} />
      <mesh geometry={trayGeo.glow} material={mats.glow} />
      <instancedMesh ref={finsRef} args={[undefined, mats.fin, gpus.length * FINS + 24]} frustumCulled={false}>
        <boxGeometry args={[0.1, 0.075, 0.0022]} />
      </instancedMesh>
      <instancedMesh ref={dimmRef} args={[undefined, mats.dimm, 16]} frustumCulled={false}>
        <boxGeometry args={[0.004, 0.05, 0.13]} />
      </instancedMesh>
      {/* bezel facing the aisle, with ejector handles */}
      <mesh material={mats.bezel} position={[0.451, 0.075, 0]} rotation-y={Math.PI / 2}><planeGeometry args={[0.44, 0.17]} /></mesh>
      <lineSegments geometry={outline} material={mats.edge} position={[0, 0.018, 0]} />
    </group>
    <HotspotAnchors anchors={TRAY_ANCHORS} opacity={hs} world="compute" group={g} />
    </>
  );
}

export default function ComputeWorld() {
  const root = useRef<THREE.Group>(null);
  const tiles = useMemo(() => { const t = floorTiles(); t.repeat.set(40, 40); return t; }, []);
  const pools = useMemo(lightPools, []);
  useFrame(({ scene }) => {
    const on = director.world === 'compute';
    if (root.current) root.current.visible = on;
    // the hall reveals itself out of the haze as you step in
    if (on && scene.fog instanceof THREE.FogExp2 && !director.force) scene.fog.density = director.chapter === 'compute' && director.r < 0.12 ? 0.02 + director.r * 0.25 : 0.05;
  });
  return (
    <group ref={root} visible={false}>
      <Racks />
      <HallFabric />
      <GpuTray />
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -14]}>
        <planeGeometry args={[48, 48]} />
        <meshStandardMaterial map={tiles} emissiveMap={pools} emissive="#ffffff" emissiveIntensity={0.55} color="#7d8594" metalness={0.55} roughness={0.38} envMapIntensity={0.55} />
      </mesh>
    </group>
  );
}
