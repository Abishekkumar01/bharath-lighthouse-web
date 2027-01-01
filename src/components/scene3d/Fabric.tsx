'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { SceneCanvas, useDrive, useLabels, type Mode } from './core';
import { Plinth, Studio, mat, rbox } from './kit';
import { buildServers, buildSled, buildStream, setServers, setSled, setStream, type Servers, type Sled, type Stream } from './parts';

/* The compute fabric as a miniature: a back row of standard CPU servers, and four accelerator nodes
   in a 2 × 2 block around one network switch, cabled to it overhead. The part a tier rents lights up
   (the CPU row, one accelerator, one node, or every node with light running on the network) and the
   camera drifts to it. Driven by the tier picker in components/cloud/Compute. */

export type Tier = 'cpu' | 'gpu' | 'node' | 'cluster';
const GY = -0.18;
const NX = 0.84, NZ0 = -0.08, NZ1 = 0.98;
const NODE_AT: [number, number][] = [[-NX, NZ0], [NX, NZ0], [-NX, NZ1], [NX, NZ1]];
const FRONT = 3; // the node nearest the camera: the one a single GPU or a single node rents
const FRONT_MODULE = 7; // its front-right module
const CPU_AT = [-1.06, 0, 1.06];
const CPU_Z = -1.02;
const SWITCH = new Vector3(0, 0, (NZ0 + NZ1) / 2);
// where the camera looks for each tier (model coordinates), and how far it stands back
const FOCUS: Record<Tier, { t: [number, number, number]; d: number }> = {
  cpu: { t: [-0.06, 0.16, -0.2], d: 0.98 },
  gpu: { t: [0.84, 0.12, 0.92], d: 0.7 },
  node: { t: [0.62, 0.1, 0.8], d: 0.8 },
  cluster: { t: [0, 0.12, 0.2], d: 0.92 },
};
const BASE = new Vector3(3.6, 3.4, 5.0);
const LABELS = ['CPU servers', 'Accelerator nodes', 'Network switch'];

function FabricModel({ tier }: { tier: Tier }) {
  const drive = useDrive();
  const { camera, size } = useThree();
  const tierRef = useRef(tier);
  useEffect(() => { tierRef.current = tier; }, [tier]);
  const place = useLabels(LABELS, 's3-l-tag s3-l-fab');
  const look = useMemo(() => new Vector3(0, 0.1 + GY, 0.18), []);
  const dist = useRef(1);
  const lv = useRef<number[][]>(NODE_AT.map(() => Array(8).fill(0)));
  const busy = useRef(0), net = useRef(0);
  const lo = useRef([0.92, 0.92, 0.85]); // label opacities, eased
  const v = useMemo(() => new Vector3(), []);
  const goal = useMemo(() => new Vector3(), []);

  const r = useMemo(() => {
    const nodes: Sled[] = NODE_AT.map(([x, z]) => { const s = buildSled(4, 2, 0.3, 0.36, 9); s.group.position.set(x, 0, z); return s; });
    const cpus: (Servers & { glow: Mesh })[] = CPU_AT.map((x) => {
      const s = buildServers(3, 0.86, 0.5, 0.12); s.group.position.set(x, 0, CPU_Z);
      // the stack's lid glows while the CPU tier is the one being rented
      const glow = new Mesh(rbox(0.7, 0.004, 0.36, 0.002), mat.glow('#3d8bff', 0)); glow.position.y = 0.408; // just on the top unit's lid
      s.group.add(glow);
      return Object.assign(s, { glow });
    });
    const sw = new Group(); sw.position.copy(SWITCH);
    // a small tower standing in the crossing of the aisles, taller than the sleds so it reads as the hub
    const swBody = new Mesh(rbox(0.2, 0.44, 0.16, 0.025), mat.graphite('#1f2734')); swBody.position.y = 0.22;
    const swTop = new Mesh(rbox(0.13, 0.004, 0.09, 0.002), mat.glow('#a9d6ff', 0)); swTop.position.y = 0.443;
    const swPorts = new Mesh(rbox(0.004, 0.3, 0.1, 0.002), mat.glow('#a9d6ff', 0)); swPorts.position.set(0.101, 0.24, 0);
    sw.add(swBody, swTop, swPorts);
    // network cables: from the switch up over to the inner edge of each node
    const streams: Stream[] = NODE_AT.map(([x, z]) => {
      const a = new Vector3(SWITCH.x + Math.sign(x) * 0.05, 0.42, SWITCH.z + Math.sign(z - SWITCH.z) * 0.04);
      const b = new Vector3(x - Math.sign(x) * 0.42, 0.29, z);
      return buildStream(a, b, 0.16, 3, 0.01);
    });
    return { nodes, cpus, sw, swTop, swPorts, streams };
  }, []);

  useFrame(() => {
    const t = drive.t, dt = drive.dt, tr = tierRef.current;
    const k = 1 - Math.exp(-dt * 3.2);
    // light exactly what the tier rents, easing between tiers
    r.nodes.forEach((s, n) => {
      const l = lv.current[n];
      for (let m = 0; m < 8; m++) {
        const want = tr === 'cluster' ? 1 : tr === 'node' ? (n === FRONT ? 1 : 0) : tr === 'gpu' ? (n === FRONT && m === FRONT_MODULE ? 1 : 0) : 0;
        l[m] += (want - l[m]) * k;
      }
      setSled(s, (m) => l[m], t + n * 0.7);
    });
    busy.current += ((tr === 'cpu' ? 1 : 0.1) - busy.current) * k;
    r.cpus.forEach((s, i) => {
      setServers(s, busy.current, t + i);
      (s.glow.material as MeshBasicMaterial).opacity = busy.current * (0.3 + 0.12 * Math.sin(t * 2.2 + i * 1.7));
    });
    net.current += ((tr === 'cluster' ? 1 : 0) - net.current) * k;
    r.streams.forEach((s, i) => setStream(s, net.current, t + i * 0.25, 0.5, i % 2 ? -1 : 1));
    (r.swTop.material as MeshBasicMaterial).opacity = 0.12 + 0.8 * net.current * (0.6 + 0.4 * Math.sin(t * 4));
    (r.swPorts.material as MeshBasicMaterial).opacity = 0.08 + 0.6 * net.current * (0.65 + 0.35 * Math.sin(t * 7));

    // the camera drifts to the rented part, with a little pointer sway
    const f = FOCUS[tr];
    const e = 1 - Math.exp(-dt * 1.5);
    goal.set(f.t[0], f.t[1] + GY, f.t[2]); look.lerp(goal, e);
    // a box squarer than the desktop one (phones, tablets) steps the camera back so the fabric keeps its full width
    const asp = size.width / Math.max(1, size.height);
    dist.current += (f.d * (asp < 1.38 ? 1.4 / asp : 1) - dist.current) * e;
    camera.position.set(look.x + BASE.x * dist.current + drive.px * 0.22, look.y + BASE.y * dist.current - drive.py * 0.12, look.z + BASE.z * dist.current);
    camera.lookAt(look);

    // part names; the rented part's name is lit
    // on a phone-width stage only the rented part is named, so no quiet name lies across the model
    const tight = size.width < 520, L = lo.current;
    const onL = [tr === 'cpu', tr === 'gpu' || tr === 'node', tr === 'cluster'];
    for (let i = 0; i < 3; i++) L[i] += ((tight ? (onL[i] ? 1 : 0) : i === 2 ? 0.85 : 0.92) - L[i]) * (tight ? k : 1);
    v.set(CPU_AT[0], 0.62 + GY, CPU_Z); place(0, v, L[0], 'c', onL[0]);
    v.set(-NX, 0.02 + GY, NZ1 + 0.62); place(1, v, L[1], 'c', onL[1]);
    v.set(SWITCH.x, 0.74 + GY, SWITCH.z); place(2, v, L[2], 'c', onL[2]);
  });

  return (
    <group position={[0, GY, 0]}>
      <group position={[0, 0, 0.06]}><Plinth w={3.75} d={3.15} y={0} glow={0.18} /></group>
      {r.nodes.map((s, i) => <primitive key={`n${i}`} object={s.group} />)}
      {r.cpus.map((s, i) => <primitive key={`c${i}`} object={s.group} />)}
      <primitive object={r.sw} />
      {r.streams.map((s, i) => <group key={`s${i}`}><primitive object={s.tube} /><primitive object={s.dots} /></group>)}
    </group>
  );
}

/** The compute fabric, lighting the part the chosen tier rents. */
export default function Fabric({ tier = 'cpu', mode = 'enter', className = '' }: { tier?: Tier; mode?: Mode; className?: string }) {
  return (
    <SceneCanvas mode={mode} className={className} camera={{ position: [3.6, 3.4 + GY, 5.2], fov: 30 }} fog={[8, 17]} envIntensity={0.8}
      label="A compute fabric: a row of CPU servers behind four accelerator nodes cabled to one network switch; the part being rented lights up">
      <Studio keyLight={1.6} rim={1.35} />
      <FabricModel tier={tier} />
    </SceneCanvas>
  );
}
