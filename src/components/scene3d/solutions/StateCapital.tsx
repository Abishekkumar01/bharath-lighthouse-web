'use client';
import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SceneCanvas, Rig, useDrive, useLabels, clamp } from '../core';
import { Beam, CAM, COL, Flows, GroundRing, Plinth, Pool, Studio, V, box, cyl, gable, mats, merge, mergeGeometries, rbox, strut, useShadows, type FlowPath } from './kit';

/* Government & public sector: seven departments round one State intelligence.
   Each department is a dark, lit module with its own silhouette (a pylon for
   energy, a silo and fields for agriculture, a hospital, a school with its
   tower, the city's towers, a colonnaded treasury, a citizen service pavilion)
   standing on its own ring of light. The core is the hero: a tall glass
   column with a bright heart, floating rings and a beam. Records flow in,
   decisions flow back, each department's pad brightens as its turn comes,
   and now and then a wave runs out from the core across the whole State. */

const DEPTS = ['Energy', 'Agriculture', 'Health', 'Education', 'Urban development', 'Finance', 'Citizen services'];
const R = 2.62;
const POS = DEPTS.map((k, i) => { const a = (-100 + i * (360 / 7)) * (Math.PI / 180); return { k, a, x: Math.cos(a) * R, z: Math.sin(a) * R }; });

type P = [THREE.BufferGeometry, number, number, number, number?, number?, number?];

function useDeptGeos() {
  return useMemo(() => {
    // energy: a lattice pylon with two cross-arms and a small transformer
    const legs: THREE.BufferGeometry[] = [];
    const b = 0.2, tp = 0.05, H = 1.0;
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    corners.forEach(([sx, sz]) => legs.push(strut(V(sx * b, 0, sz * b), V(sx * tp, H, sz * tp), 0.014)));
    for (let k = 0; k < 4; k++) {
      const y0 = k * 0.22 + 0.05, y1 = y0 + 0.22; const w0 = b - (b - tp) * (y0 / H), w1 = b - (b - tp) * (y1 / H);
      for (let s = 0; s < 4; s++) { const [ax, az] = corners[s], [bx, bz] = corners[(s + 1) % 4]; legs.push(strut(V(ax * w0, y0, az * w0), V(bx * w1, y1, bz * w1), 0.007)); }
    }
    const pyl = mergeGeometries([...legs.map((g) => g.toNonIndexed()), merge([[rbox(0.62, 0.035, 0.05, 0.01), 0, 0.78, 0], [rbox(0.44, 0.035, 0.05, 0.01), 0, 0.92, 0]])].map((g) => { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g; }))!;
    // agriculture: silo, barn, crop rows
    const rows: P[] = []; for (let k = 0; k < 6; k++) rows.push([rbox(0.5, 0.03, 0.035, 0.012), 0.12, 0.01, 0.12 + k * 0.07]);
    const crop = merge(rows);
    // health: an H-plan hospital
    const hosp = merge([[rbox(0.42, 0.34, 0.26, 0.02), 0, 0, 0], [rbox(0.18, 0.46, 0.5, 0.02), -0.27, 0, 0], [rbox(0.18, 0.46, 0.5, 0.02), 0.27, 0, 0]]);
    // education: a long school and its clock tower
    const school = merge([[rbox(0.7, 0.24, 0.3, 0.02), 0, 0, 0], [rbox(0.15, 0.56, 0.15, 0.015), 0.2, 0, -0.02]]);
    // urban: four towers
    const towers = merge([[rbox(0.18, 0.9, 0.18, 0.02), -0.12, 0, -0.1], [rbox(0.16, 0.62, 0.16, 0.02), 0.14, 0, -0.14], [rbox(0.2, 0.48, 0.2, 0.02), 0.12, 0, 0.16], [rbox(0.15, 0.72, 0.15, 0.02), -0.16, 0, 0.17]]);
    const towerLit = merge([[box(0.006, 0.7, 0.04), -0.12 + 0.092, 0.12, -0.1], [box(0.006, 0.44, 0.04), 0.14 + 0.082, 0.12, -0.14], [box(0.006, 0.3, 0.05), 0.12 + 0.102, 0.12, 0.16], [box(0.006, 0.52, 0.04), -0.16 + 0.077, 0.12, 0.17]]);
    // finance: podium, colonnade, entablature
    const cols: P[] = []; for (let k = 0; k < 6; k++) cols.push([cyl(0.022, 0.026, 0.3, 14), -0.25 + k * 0.1, 0.07, 0.17]);
    const fin = merge([[rbox(0.72, 0.07, 0.5, 0.012), 0, 0, 0], [rbox(0.6, 0.3, 0.3, 0.02), 0, 0.07, -0.06], ...cols, [rbox(0.7, 0.05, 0.46, 0.012), 0, 0.37, 0]]);
    // citizen services: a canopy on four posts over a counter
    const pav = merge([[rbox(0.7, 0.035, 0.5, 0.02), 0, 0.42, 0], ...[[-0.3, -0.2], [0.3, -0.2], [-0.3, 0.2], [0.3, 0.2]].map(([x, z]) => [cyl(0.018, 0.018, 0.42, 10), x, 0, z] as P), [rbox(0.42, 0.18, 0.16, 0.02), 0, 0, -0.04]]);
    return { pyl, crop, hosp, school, towers, towerLit, fin, pav };
  }, []);
}

function Dept({ i, g, k }: { i: number; g: ReturnType<typeof useDeptGeos>; k: React.MutableRefObject<number> }) {
  const m = mats();
  const p = POS[i];
  // each building turns to face the core
  const rot = -p.a - Math.PI / 2;
  return (
    <group position={[p.x, 0, p.z]} rotation={[0, rot, 0]} scale={1.3}>
      <mesh geometry={cyl(0.5, 0.53, 0.04, 40)} material={m.pad} />
      <GroundRing position={[0, 0.043, 0]} r={0.5} w={0.014} opacity={0.75} k={k} />
      <Pool position={[0, 0.046, 0]} r={0.62} opacity={0.55} k={k} />
      {i === 0 && (<>
        <mesh geometry={g.pyl} material={m.steel} />
        <mesh geometry={rbox(0.18, 0.14, 0.14, 0.015)} material={m.graphite} position={[0.3, 0.04, 0.2]} />
        <mesh geometry={box(0.03, 0.03, 0.03)} material={m.lit} position={[0, 1.02, 0]} />
        {[-0.3, 0.3].map((x) => <mesh key={x} geometry={box(0.022, 0.05, 0.022)} material={m.lit} position={[x, 0.73, 0]} />)}
        {[-0.21, 0.21].map((x) => <mesh key={x} geometry={box(0.022, 0.05, 0.022)} material={m.lit} position={[x, 0.87, 0]} />)}
      </>)}
      {i === 1 && (<>
        <mesh geometry={cyl(0.13, 0.13, 0.5, 24)} material={m.shell} position={[-0.2, 0.04, -0.12]} />
        <mesh geometry={getDome()} material={m.shell2} position={[-0.2, 0.54, -0.12]} />
        <mesh geometry={rbox(0.26, 0.2, 0.22, 0.015)} material={m.shell} position={[0.12, 0.04, -0.16]} />
        <mesh geometry={gable(0.3, 0.26, 0.1)} material={m.shell2} position={[0.12, 0.24, -0.16]} />
        <group position={[-0.25, 0.04, -0.08]}><mesh geometry={g.crop} material={m.crop} /></group>
      </>)}
      {i === 2 && (<>
        <mesh geometry={g.hosp} material={m.shell} position={[0, 0.04, 0]} />
        <mesh geometry={box(0.36, 0.03, 0.004)} material={m.warm} position={[0, 0.27, 0.132]} />
        <mesh geometry={box(0.36, 0.03, 0.004)} material={m.warm} position={[0, 0.17, 0.132]} />
        <mesh geometry={getRing(0.07)} material={m.lit} position={[-0.27, 0.505, 0]} />
      </>)}
      {i === 3 && (<>
        <mesh geometry={g.school} material={m.shell} position={[0, 0.04, 0]} />
        <mesh geometry={gable(0.74, 0.34, 0.1)} material={m.shell2} position={[0, 0.28, 0]} />
        <mesh geometry={getCap()} material={m.shell2} position={[0.2, 0.6, -0.02]} />
        <mesh geometry={getDisc(0.045)} material={m.warm} position={[0.2, 0.5, 0.057]} />
        <mesh geometry={box(0.5, 0.04, 0.004)} material={m.warm} position={[-0.05, 0.16, 0.152]} />
      </>)}
      {i === 4 && (<>
        <mesh geometry={g.towers} material={m.shell} position={[0, 0.04, 0]} />
        <mesh geometry={g.towerLit} material={m.warm} position={[0, 0.04, 0]} />
      </>)}
      {i === 5 && <mesh geometry={g.fin} material={m.shell} position={[0, 0.04, 0]} />}
      {i === 6 && (<>
        <mesh geometry={g.pav} material={m.shell} position={[0, 0.04, 0]} />
        <mesh geometry={box(0.3, 0.1, 0.004)} material={m.dim} position={[0, 0.17, 0.042]} />
      </>)}
    </group>
  );
}
let DOME: THREE.BufferGeometry | null = null, CAP: THREE.BufferGeometry | null = null;
const RINGS = new Map<number, THREE.BufferGeometry>(), DISCS = new Map<number, THREE.BufferGeometry>();
function getDome() { return (DOME ??= new THREE.SphereGeometry(0.13, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2)); }
function getCap() { return (CAP ??= (() => { const g = new THREE.ConeGeometry(0.12, 0.14, 4); g.rotateY(Math.PI / 4); g.translate(0, 0.07, 0); return g; })()); }
function getRing(r: number) { let g = RINGS.get(r); if (!g) { g = new THREE.RingGeometry(r * 0.75, r, 32); g.rotateX(-Math.PI / 2); RINGS.set(r, g); } return g; }
function getDisc(r: number) { let g = DISCS.get(r); if (!g) { g = new THREE.CircleGeometry(r, 24); DISCS.set(r, g); } return g; }

/* The entrance: the whole platform turns into place like a model set down on a turntable, no piece pops up.
   A confident start that eases into a long settle (cubic out), a slight tip that levels off as it lands,
   and the canvas fades in underneath it. After that the platform keeps a slow turn of its own. */
const SPIN = { dur: 2.9, from: -2.2, tip: 0.16, lift: -0.55, grow: 0.12 };
const spinEase = (x: number) => 1 - Math.pow(1 - x, 3);

function World() {
  const m = mats();
  const drive = useDrive();
  const { size, gl, invalidate } = useThree();
  const root = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const wave = useRef<THREE.Mesh>(null);
  const turn = useRef(0);
  useShadows(root);
  const place = useLabels(useMemo(() => [...DEPTS, 'State intelligence'], []), 's3-l-sol');
  const g = useDeptGeos();

  const core = useMemo(() => {
    const tower = new THREE.CylinderGeometry(0.4, 0.52, 2.3, 6); tower.translate(0, 1.23, 0);
    const edges = new THREE.EdgesGeometry(tower);
    const ring = new THREE.RingGeometry(2.02, 2.2, 128); ring.rotateX(-Math.PI / 2);
    const waveG = new THREE.RingGeometry(0.94, 1, 96); waveG.rotateX(-Math.PI / 2);
    const plate = new THREE.CylinderGeometry(0.62, 0.62, 0.035, 6); const plateE = new THREE.EdgesGeometry(plate);
    return { tower, edges, ring, waveG, plate, plateE, t1: new THREE.TorusGeometry(0.82, 0.009, 8, 96), t2: new THREE.TorusGeometry(1.06, 0.007, 8, 96), t3: new THREE.TorusGeometry(0.66, 0.007, 8, 96) };
  }, []);
  const waveMat = useMemo(() => new THREE.MeshBasicMaterial({ color: COL.ice, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), []);
  const edgeMat = useMemo(() => new THREE.LineBasicMaterial({ color: COL.ice, transparent: true, opacity: 0.6, toneMapped: false }), []);
  const ringMat = useMemo(() => new THREE.MeshBasicMaterial({ color: COL.ice, transparent: true, opacity: 0.55, toneMapped: false }), []);
  const heartMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#bfe0ff', transparent: true, opacity: 0.85, toneMapped: false }), []);

  const paths = useMemo<FlowPath[]>(() => {
    const out: FlowPath[] = [];
    POS.forEach((p, i) => {
      const ux = Math.cos(p.a), uz = Math.sin(p.a);
      const pts = [V(p.x - ux * 0.6, 0.24, p.z - uz * 0.6), V(ux * 1.5, 0.85, uz * 1.5), V(ux * 0.5, 1.45, uz * 0.5)];
      out.push({ pts, count: 1, speed: 0.38, size: 0.15, phase: i * 0.14 });
      out.push({ pts: pts.map((q) => q.clone().add(V(0, 0.08, 0))), count: 1, speed: 0.34, size: 0.14, phase: 0.5 + i * 0.14, reverse: true, color: '#ffe2b0' });
    });
    return out;
  }, []);

  const t1 = useRef<THREE.Mesh>(null), t2 = useRef<THREE.Mesh>(null), t3 = useRef<THREE.Mesh>(null);
  const plates = useRef<THREE.Group>(null);
  const liveK = useRef(0), coreK = useRef(0);
  const deptK = useMemo(() => DEPTS.map(() => ({ current: 0.35 })), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const t = drive.t;
    const it = drive.intro;
    // the spin-in, drawn at full frame rate while it runs (the canvas otherwise settles to ~30 fps)
    const k = clamp(it / SPIN.dur), e = spinEase(k), r = 1 - e;
    if (k < 1 && it > 0) invalidate();
    gl.domElement.style.opacity = String(clamp(it / 0.6));
    if (spin.current) {
      spin.current.rotation.set(SPIN.tip * r, SPIN.from * r, -SPIN.tip * 0.45 * r);
      spin.current.position.y = SPIN.lift * r * r;
      spin.current.scale.setScalar(1 - SPIN.grow * r);
    }
    // as it lands, and every few seconds after, a soft wave runs out from the core across the plinth
    const since = it - SPIN.dur * 0.62;
    const wv = clamp((since < 0 ? -1 : since % 7.5) / 1.6);
    if (wave.current) { wave.current.scale.setScalar(0.85 + wv * 2.95); wave.current.visible = wv > 0 && wv < 1; }
    waveMat.opacity = 0.55 * Math.sin(wv * Math.PI) * (1 - wv * 0.4);
    // then a slow turn of its own (about two minutes a revolution), only once it has settled
    turn.current += drive.dt * 0.05 * clamp((it - SPIN.dur * 0.8) / 1.2);
    const live = clamp((it - 1.8) / 0.8);
    if (t1.current) t1.current.rotation.set(Math.PI / 2, 0, t * 0.25);
    if (t2.current) t2.current.rotation.set(Math.PI / 2 + 0.08 * Math.sin(t * 0.3), 0, -t * 0.16);
    if (t3.current) t3.current.rotation.set(Math.PI / 2 - 0.1 * Math.sin(t * 0.23), 0, t * 0.3);
    if (plates.current) { plates.current.rotation.y = t * 0.12; plates.current.children.forEach((c, j) => { c.position.y = 2.62 + j * 0.2 + 0.03 * Math.sin(t * 0.9 + j * 1.3); }); }
    liveK.current = live; coreK.current = live * (0.82 + 0.18 * Math.sin(t * 1.4));
    // each department's pad brightens in turn (the pulse that has just arrived), and all of them as the wave passes
    const turnI = Math.floor(t / 1.4) % DEPTS.length, turnF = (t / 1.4) % 1;
    deptK.forEach((d, i) => { const on = i === turnI ? Math.sin(turnF * Math.PI) : 0; const w = Math.max(0, 1 - Math.abs(wv * 3.8 - R) / 0.7) * (wv > 0 && wv < 1 ? 1 : 0); d.current += ((0.34 + 0.66 * Math.max(on, w)) * live - d.current) * 0.2; });
    ringMat.opacity = 0.5 * live;
    heartMat.opacity = (0.55 + 0.25 * Math.sin(t * 1.4)) * (0.4 + 0.6 * live);
    if (root.current) {
      root.current.rotation.y = turn.current + drive.p * 0.25;
      root.current.position.y = -drive.p * 0.5;
      spin.current?.updateMatrixWorld();
      root.current.updateMatrixWorld();
      const W = root.current.matrixWorld;
      const narrow = size.width < 520;
      const show = clamp((it - SPIN.dur * 0.72) / 0.7);
      POS.forEach((p, i) => {
        const ux = Math.cos(p.a), uz = Math.sin(p.a);
        const tall = (i === 0 ? 1.2 : i === 4 ? 1.1 : 0.75) * 1.3;
        void tall;
        // a department passing behind the core lets its name fade, so no label ever sits on the column
        v.set(p.x, 0, p.z).applyMatrix4(W);
        const back = clamp((-(v.x * 0.39 + v.z * 0.92) / R - 0.55) / 0.3);
        v.set(p.x + ux * 0.95, 0.12, p.z + uz * 0.95).applyMatrix4(W);
        place(i, v, narrow ? 0 : show * 0.92 * (1 - back), 'c');
      });
      // the core's own label stays in front of the core whichever way the platform has turned
      v.set(0, 3.45, 0).applyMatrix4(W); place(DEPTS.length, v, show, 'c');
    }
  });

  return (
    <group ref={spin}>
    <group ref={root}>
      <Plinth w={7.6} d={7.6} round />
      <mesh ref={wave} geometry={core.waveG} material={waveMat} position={[0, 0.012, 0]} visible={false} />
      <mesh geometry={core.ring} material={m.pad} position={[0, 0.004, 0]} />
      {POS.map((_, i) => <Dept key={i} i={i} g={g} k={deptK[i]} />)}
      <Pool position={[0, 0.01, 0]} r={2.6} opacity={0.8} k={coreK} />
      <GroundRing position={[0, 0.009, 0]} r={1.42} w={0.01} opacity={0.3} k={liveK} />
      <GroundRing position={[0, 0.009, 0]} r={R + 0.95} w={0.008} opacity={0.2} k={liveK} />
      {/* the State core: a glass tower with a lit heart and two slow rings */}
      <group>
        <mesh geometry={cyl(0.78, 0.84, 0.08, 64)} material={m.graphite} />
        <mesh geometry={core.tower} material={m.glass} />
        <lineSegments geometry={core.edges} material={edgeMat} />
        <mesh geometry={cyl(0.13, 0.15, 2.2, 24)} material={heartMat} position={[0, 0.12, 0]} />
        <mesh geometry={cyl(0.42, 0.42, 0.04, 6)} material={m.shell} position={[0, 2.38, 0]} />
        <mesh geometry={cyl(0.6, 0.66, 0.1, 6)} material={m.shell2} position={[0, 0.08, 0]} />
        {/* three plates float above the column, turning slowly: the State's layers of intelligence */}
        <group ref={plates}>
          {[0.62, 0.46, 0.3].map((sc, j) => (
            <group key={j} position={[0, 2.62 + j * 0.2, 0]} scale={[sc / 0.62, 1, sc / 0.62]}>
              <mesh geometry={core.plate} material={m.glass} />
              <lineSegments geometry={core.plateE} material={edgeMat} />
            </group>
          ))}
        </group>
      </group>
      <Beam position={[0, 3.05, 0]} h={3.4} r0={0.07} r1={0.5} opacity={0.95} k={coreK} />
      <mesh ref={t1} geometry={core.t1} material={ringMat} position={[0, 1.35, 0]} />
      <mesh ref={t2} geometry={core.t2} material={ringMat} position={[0, 0.5, 0]} />
      <mesh ref={t3} geometry={core.t3} material={ringMat} position={[0, 2.05, 0]} />
      <Flows paths={paths} reveal={SPIN.dur * 0.7} lineOpacity={0.34} />
    </group>
    </group>
  );
}

export default function StateCapital({ className = '' }: { className?: string }) {
  return (
    <SceneCanvas mode="hero" className={className} camera={{ position: CAM.pos, fov: CAM.fov }} fog={[19, 36]} envIntensity={0.5}
      label="Seven departments, each with its own building, around one State intelligence core: their records flow in and decisions flow back out to each department">
      <Rig pos={CAM.pos} target={[0, -0.3, 0.2]} sway={0.45} fov={CAM.fov} />
      <Studio span={6} />
      <World />
    </SceneCanvas>
  );
}
