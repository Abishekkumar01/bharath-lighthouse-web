'use client';
import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SceneCanvas, Rig, useDrive, useLabels, clamp } from '../core';
import { Beam, CAM, COL, Flows, GridLines, GroundRing, Plinth, Pool, Rise, SpinIn, Studio, landed, V, box, cyl, mats, merge, rbox, sawtooth, useShadows, type FlowPath } from './kit';

/* Industry & MSME: an industrial estate and a working line, on one platform.
   Plots on the estate are allotted one after another and sheds rise on them.
   In front, a small production line runs: raw stock leaves the yard, a press
   forms each part, an inspection gate scans it, finished parts roll off.
   Every allotment and every finished part is a record sent to the platform,
   whose ring counts them in light. */

const PLOTS = [-3.45, -2.4, -1.35].flatMap((x, c) => [-2.05, -1.05, -0.05].map((z, r) => ({ x, z, at: 0.6 + (c * 3 + r) * 0.07, late: (c * 3 + r) % 3 === 1 ? 2.2 + c * 0.9 + r * 0.4 : 0 })));
const HUB = { x: 0.35, z: -1.55 };
const LINE_Z = 1.45, X0 = -0.85, X1 = 3.75;
const PRESS_X = 0.75, GATE_X = 2.15;
const N_ITEMS = 9, RING = 28;

function World() {
  const m = mats();
  const drive = useDrive();
  const { size } = useThree();
  const root = useRef<THREE.Group>(null);
  useShadows(root);
  const place = useLabels(useMemo(() => ['Industrial estate', 'Production line', 'Raw materials', 'One platform'], []), 's3-l-sol');

  const g = useMemo(() => {
    const shed = merge([[rbox(0.66, 0.26, 0.5, 0.02), 0, 0, 0]]);
    const roof = sawtooth(0.66, 0.5, 0.12, 3);
    // conveyor: frame legs and end rollers
    const legs: Array<[THREE.BufferGeometry, number, number, number]> = [];
    for (let x = X0 + 0.2; x < X1; x += 0.7) legs.push([rbox(0.05, 0.22, 0.05, 0.01), x, 0, LINE_Z - 0.16], [rbox(0.05, 0.22, 0.05, 0.01), x, 0, LINE_Z + 0.16]);
    const legGeo = merge(legs);
    // press: two posts and a head
    const press = merge([[rbox(0.1, 0.72, 0.12, 0.015), -0.24, 0, -0.26], [rbox(0.1, 0.72, 0.12, 0.015), 0.24, 0, -0.26], [rbox(0.1, 0.72, 0.12, 0.015), -0.24, 0, 0.26], [rbox(0.1, 0.72, 0.12, 0.015), 0.24, 0, 0.26], [rbox(0.62, 0.14, 0.66, 0.03), 0, 0.7, 0]]);
    // inspection gate: an arch
    const gate = merge([[rbox(0.08, 0.56, 0.08, 0.015), 0, 0, -0.27], [rbox(0.08, 0.56, 0.08, 0.015), 0, 0, 0.27], [rbox(0.14, 0.08, 0.62, 0.02), 0, 0.54, 0]]);
    // raw stock: coils lying in a rack
    const coils = merge([[-0.18, 0.0], [0.18, 0.0], [0, 0.17]].map(([dx, dy]) => [cyl(0.13, 0.13, 0.22, 24), dx, 0.13 + dy, 0, 0, Math.PI / 2] as [THREE.BufferGeometry, number, number, number, number, number]));
    // belt surface with moving stripes
    const tex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 8; const x = c.getContext('2d')!; x.fillStyle = '#20262f'; x.fillRect(0, 0, 64, 8); x.fillStyle = '#323b47'; for (let i = 0; i < 64; i += 8) x.fillRect(i, 0, 3, 8); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(18, 1); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const beltMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, metalness: 0.2 });
    const belt = new THREE.BoxGeometry(X1 - X0, 0.04, 0.34); belt.translate((X0 + X1) / 2, 0.24, LINE_Z);
    return { shed, roof, legGeo, press, gate, coils, beltMat, belt, tex };
  }, []);

  const items = useMemo(() => {
    const im = new THREE.InstancedMesh(rbox(0.16, 0.1, 0.16, 0.02), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), N_ITEMS);
    im.castShadow = true;
    return im;
  }, []);
  const ring = useMemo(() => {
    const im = new THREE.InstancedMesh(rbox(0.07, 0.03, 0.03, 0.008), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), RING);
    const o = new THREE.Object3D();
    for (let i = 0; i < RING; i++) { const a = (i / RING) * Math.PI * 2; o.position.set(HUB.x + Math.cos(a) * 0.52, 0.06, HUB.z + Math.sin(a) * 0.52); o.rotation.set(0, -a + Math.PI / 2, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, new THREE.Color('#1f2c3e')); }
    return im;
  }, []);
  const plotLines = useMemo(() => PLOTS.map(() => new THREE.LineBasicMaterial({ color: COL.ice, transparent: true, opacity: 0.2, toneMapped: false })), []);
  const plotGeo = useMemo(() => new THREE.BufferGeometry().setFromPoints([V(-0.45, 0.02, -0.4), V(0.45, 0.02, -0.4), V(0.45, 0.02, 0.4), V(-0.45, 0.02, 0.4)]), []);
  const scanMat = useMemo(() => new THREE.MeshBasicMaterial({ color: COL.ice, transparent: true, opacity: 0.9, toneMapped: false }), []);

  const paths = useMemo<FlowPath[]>(() => [
    ...PLOTS.filter((_, i) => i % 2 === 0).map((p, i) => ({ pts: [V(p.x + 0.2, 0.32, p.z), V((p.x + HUB.x) / 2, 0.75, (p.z + HUB.z) / 2), V(HUB.x - 0.2, 0.85, HUB.z)], count: 1, speed: 0.4, size: 0.09, phase: i * 0.21 })),
    { pts: [V(GATE_X, 0.6, LINE_Z), V((GATE_X + HUB.x) / 2, 1.0, (LINE_Z + HUB.z) / 2), V(HUB.x + 0.15, 0.9, HUB.z + 0.2)], count: 2, speed: 0.5, size: 0.11 },
  ], []);

  const ram = useRef<THREE.Mesh>(null), scan = useRef<THREE.Mesh>(null);
  const hubK = useRef(0);
  const sheds = useRef<(THREE.Group | null)[]>([]);
  const o = useMemo(() => new THREE.Object3D(), []);
  const c = useMemo(() => new THREE.Color(), []);
  const raw = useMemo(() => new THREE.Color('#31465f'), []), part = useMemo(() => new THREE.Color('#5f9be8'), []), done = useMemo(() => new THREE.Color('#d6ebff'), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const ringOn = useMemo(() => new THREE.Color(COL.ice), []), ringOff = useMemo(() => new THREE.Color('#1f2c3e'), []);

  useFrame(() => {
    const t = drive.t;
    const run = clamp((drive.intro - 2.0) / 0.6);
    hubK.current = landed(drive.intro) * (0.85 + 0.15 * Math.sin(t * 1.5));
    // belt and items
    g.tex.offset.x -= drive.dt * run * (0.05 * (X1 - X0 - 0.24)) / ((X1 - X0) / 18); // belt surface moves with the parts
    const L = X1 - X0;
    for (let i = 0; i < N_ITEMS; i++) {
      const u = ((i / N_ITEMS) + t * 0.05 * run) % 1;
      const x = X0 + 0.12 + u * (L - 0.24);
      // squeeze as it passes under the press
      const under = Math.max(0, 1 - Math.abs(x - PRESS_X) / 0.12);
      o.position.set(x, 0.26, LINE_Z); o.scale.set(1, 1 - under * 0.35, 1); o.rotation.set(0, 0, 0);
      const edge = Math.min(1, u / 0.04, (1 - u) / 0.04);
      o.scale.multiplyScalar(Math.max(0.001, edge * clamp((drive.intro - 1.6) / 0.5)));
      o.updateMatrix(); items.setMatrixAt(i, o.matrix);
      c.copy(x < PRESS_X ? raw : x < GATE_X ? part : done); items.setColorAt(i, c);
    }
    items.instanceMatrix.needsUpdate = true; if (items.instanceColor) items.instanceColor.needsUpdate = true;
    // press stroke and scanner sweep
    if (ram.current) ram.current.position.y = 0.42 + 0.14 * (0.5 + 0.5 * Math.cos(t * 3.1)) * run + 0.14 * (1 - run);
    if (scan.current) { scan.current.position.z = Math.sin(t * 2.2) * 0.22; scanMat.opacity = 0.45 + 0.45 * run; }
    // plots: the late ones are allotted after the line starts, their outline flashes as the shed rises
    PLOTS.forEach((p, i) => {
      const at = p.late ? p.late : p.at;
      const k = clamp((drive.intro - at) / 0.8);
      const e = k >= 1 ? 1 : 1 + 2.25 * Math.pow(k - 1, 3) + 1.25 * Math.pow(k - 1, 2);
      const s = sheds.current[i]; if (s) { s.scale.set(1, Math.max(0.0001, e), 1); s.visible = k > 0; }
      const flash = p.late ? Math.max(0, 1 - Math.abs(drive.intro - at - 0.2) / 0.9) : 0;
      plotLines[i].opacity = (0.16 + 0.24 * (k > 0 ? 1 : 0) + 0.6 * flash) * clamp(drive.intro / 0.6);
    });
    // platform ring: one more segment per record, then a fresh count
    const count = Math.floor(Math.max(0, drive.intro - 2.4) / 0.9) % (RING + 1);
    for (let i = 0; i < RING; i++) { c.copy(i < count ? ringOn : ringOff); if (i === count - 1) c.multiplyScalar(1.4); ring.setColorAt(i, c); }
    if (ring.instanceColor) ring.instanceColor.needsUpdate = true;
    if (root.current) {
      root.current.rotation.y = -0.14 + Math.sin(t * 0.07) * 0.035 + drive.p * 0.2;
      root.current.position.y = -drive.p * 0.5;
      root.current.updateWorldMatrix(true, false);
      const W = root.current.matrixWorld;
      const narrow = size.width < 520;
      const show = landed(drive.intro);
      v.set(narrow ? -1.95 : -2.4, 0.62, -2.5).applyMatrix4(W); place(0, v, show, narrow ? 'r' : 'c'); // on phones it reads leftwards, clear of the hub label
      v.set(GATE_X + 0.65, 0.62, LINE_Z + 0.1).applyMatrix4(W); place(1, v, show, 'l');
      v.set(X0 - 0.45, 0.55, LINE_Z + 0.25).applyMatrix4(W); place(2, v, narrow ? 0 : show * 0.9, 'c');
      v.set(HUB.x, 1.55, HUB.z).applyMatrix4(W); place(3, v, show, 'c');
    }
  });

  return (
    <SpinIn>
    <group ref={root} scale={0.85}>
      <Plinth w={8.8} d={6.0} />
      <GridLines w={8.5} d={5.7} step={0.55} opacity={0.055} />
      <Pool position={[HUB.x, 0.012, HUB.z]} r={1.9} opacity={0.65} k={hubK} />
      <GroundRing position={[HUB.x, 0.014, HUB.z]} r={0.82} w={0.01} opacity={0.4} k={hubK} />
      <GroundRing position={[HUB.x, 0.014, HUB.z]} r={1.1} w={0.008} opacity={0.22} k={hubK} />
      <Beam position={[HUB.x, 1.3, HUB.z]} h={2.6} r0={0.05} r1={0.34} opacity={0.55} k={hubK} />
      <Pool position={[-2.4, 0.012, -1.05]} r={2.2} opacity={0.28} k={hubK} />
      <Pool position={[PRESS_X, 0.012, LINE_Z]} r={0.9} opacity={0.4} k={hubK} />
      <Pool position={[GATE_X, 0.012, LINE_Z]} r={0.8} opacity={0.4} k={hubK} />
      {/* the estate: plots, allotted sheds */}
      {PLOTS.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]}>
          <Rise at={0.3 + i * 0.03}><mesh geometry={rbox(0.92, 0.014, 0.82, 0.02)} material={m.pad} /></Rise>
          <lineLoop geometry={plotGeo} material={plotLines[i]} />
          <group ref={(el) => { sheds.current[i] = el; }} visible={false}>
            <mesh geometry={g.shed} material={m.shell} />
            <mesh geometry={g.roof} material={m.shell2} position={[0, 0.26, 0]} />
            <mesh geometry={rbox(0.22, 0.17, 0.01, 0.004)} material={m.graphite} position={[0, 0, 0.252]} />
            <mesh geometry={box(0.5, 0.035, 0.004)} material={m.warm} position={[0, 0.2, 0.252]} />
          </group>
        </group>
      ))}
      {/* the estate road */}
      <Rise at={0.25} position={[-2.4, 0, 0.62]}><mesh geometry={rbox(3.4, 0.008, 0.28, 0.004)} material={m.pad} /></Rise>
      {/* one platform: a glass column with a lit core, its counting ring */}
      <Rise at={0.5} position={[HUB.x, 0, HUB.z]}>
        <mesh geometry={cyl(0.62, 0.66, 0.05, 48)} material={m.graphite} />
        <mesh geometry={rbox(0.46, 1.22, 0.46, 0.08)} material={m.glass} position={[0, 0.05, 0]} />
        <mesh geometry={cyl(0.07, 0.07, 1.1, 16)} material={m.lit} position={[0, 0.1, 0]} />
        <mesh geometry={rbox(0.5, 0.04, 0.5, 0.012)} material={m.shell} position={[0, 1.27, 0]} />
      </Rise>
      <primitive object={ring} />
      {/* production line */}
      <Rise at={0.8}>
        <mesh geometry={g.legGeo} material={m.steel} />
        <mesh geometry={g.belt} material={g.beltMat} />
        <mesh geometry={rbox(X1 - X0 + 0.1, 0.05, 0.06, 0.015)} material={m.shell} position={[(X0 + X1) / 2, 0.22, LINE_Z - 0.2]} />
        <mesh geometry={rbox(X1 - X0 + 0.1, 0.05, 0.06, 0.015)} material={m.shell} position={[(X0 + X1) / 2, 0.22, LINE_Z + 0.2]} />
      </Rise>
      <Rise at={1.0} position={[PRESS_X, 0, LINE_Z]}>
        <mesh geometry={g.press} material={m.shell} />
        <mesh ref={ram} geometry={rbox(0.3, 0.16, 0.3, 0.02)} material={m.graphite} position={[0, 0.48, 0]} />
      </Rise>
      <Rise at={1.1} position={[GATE_X, 0, LINE_Z]}>
        <mesh geometry={g.gate} material={m.shell} />
        <mesh ref={scan} geometry={box(0.02, 0.012, 0.1)} material={scanMat} position={[0, 0.53, 0]} />
        <mesh geometry={box(0.012, 0.3, 0.5)} material={m.dim} position={[0.03, 0.24, 0]} />
      </Rise>
      <Rise at={1.2} position={[X0 - 0.45, 0, LINE_Z]}>
        <mesh geometry={rbox(0.62, 0.04, 0.44, 0.01)} material={m.graphite} />
        <group position={[0, 0.04, 0]}><mesh geometry={g.coils} material={m.steel} /></group>
      </Rise>
      {/* finished parts stacked at the end */}
      <Rise at={1.3} position={[X1 + 0.38, 0, LINE_Z]}>
        <mesh geometry={rbox(0.5, 0.06, 0.42, 0.01)} material={m.graphite} />
        {[[-0.1, 0, -0.09], [0.1, 0, -0.09], [-0.1, 0, 0.09], [0.1, 0, 0.09], [0, 0.1, 0]].map(([x, y, z], i) => <mesh key={i} geometry={rbox(0.16, 0.1, 0.16, 0.02)} material={m.lit} position={[x, 0.06 + y, z]} />)}
      </Rise>
      {/* dispatch: a warehouse with a truck at its dock */}
      <Rise at={1.4} position={[2.75, 0, -1.05]}>
        <mesh geometry={rbox(1.3, 0.46, 0.86, 0.03)} material={m.shell} />
        <mesh geometry={rbox(1.36, 0.05, 0.92, 0.015)} material={m.shell2} position={[0, 0.46, 0]} />
        {[-0.36, 0, 0.36].map((x) => <mesh key={x} geometry={rbox(0.24, 0.24, 0.01, 0.004)} material={m.graphite} position={[x, 0, 0.432]} />)}
        <mesh geometry={box(1.0, 0.04, 0.004)} material={m.warm} position={[0, 0.34, 0.432]} />
      </Rise>
      <Rise at={1.55} position={[2.75 + 0.36, 0, -1.05 + 0.95]}>
        <mesh geometry={rbox(0.26, 0.26, 0.56, 0.02)} material={m.shell2} position={[0, 0.05, -0.04]} />
        <mesh geometry={rbox(0.24, 0.2, 0.16, 0.03)} material={m.graphite} position={[0, 0.03, 0.31]} />
        <mesh geometry={box(0.18, 0.06, 0.004)} material={m.dim} position={[0, 0.16, 0.392]} />
        {[[-0.12, -0.2], [0.12, -0.2], [-0.12, 0.3], [0.12, 0.3]].map(([x, z], i) => <mesh key={i} geometry={cyl(0.04, 0.04, 0.03, 14)} material={m.ink} position={[x, 0.04, z]} rotation={[0, 0, Math.PI / 2]} />)}
      </Rise>
      <primitive object={items} />
      <Flows paths={paths} reveal={1.8} lineOpacity={0.3} />
    </group>
    </SpinIn>
  );
}

export default function EstateLine({ className = '' }: { className?: string }) {
  return (
    <SceneCanvas mode="hero" className={className} camera={{ position: CAM.pos, fov: CAM.fov }} fog={[19, 36]} envIntensity={0.5}
      label="A miniature industrial estate: plots are allotted and sheds rise, a production line forms and inspects parts, and every allotment and finished part is counted on one platform">
      <Rig pos={CAM.pos} target={CAM.target} sway={0.45} fov={CAM.fov} />
      <Studio span={6} />
      <World />
    </SceneCanvas>
  );
}
