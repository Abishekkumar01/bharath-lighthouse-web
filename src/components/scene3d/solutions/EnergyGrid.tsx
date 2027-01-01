'use client';
import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SceneCanvas, Rig, useDrive, useLabels, clamp } from '../core';
import { Beam, COL, Flows, Glow, GridLines, GroundRing, Ping, Plinth, Pool, Rise, SpinIn, Studio, landed, V, box, cycle, cyl, mats, merge, rbox, sag, useShadows, win, type FlowHandle, type FlowPath, CAM } from './kit';

/* Energy & utilities: a distribution network as a working miniature.
   Dark, lit modules on a surveyed table. A substation (two power
   transformers, control room, gantry) stands in its own pool of light and
   feeds three lines on poles; pole transformers serve clusters of metered
   premises; one rooftop array pushes power back in. Now and then one transformer on the third
   feeder draws an unauthorised load: it is flagged in amber, then settles. */

const FEEDERS = [-1.75, -0.1, 1.5];
const POLES = [-1.55, -0.35, 0.85, 2.05, 3.25];
const TX = [1, 3]; // pole indices carrying a transformer
const ARM_Y = 0.78;

function Homes({ x, z, side, at, rot = 0 }: { x: number; z: number; side: number; at: number; rot?: number }) {
  const m = mats();
  const spots = [-0.36, 0.04, 0.44];
  return (
    <>
      {spots.map((dx, i) => {
        const turn = (i + (rot ? 1 : 0)) % 2 ? Math.PI / 2 : 0;
        return (
          <Rise key={i} at={at + i * 0.07} position={[x + dx, 0, z + side * (0.62 + (i % 2) * 0.12)]} rotation={[0, turn, 0]}>
            <mesh geometry={rbox(0.3, 0.24, 0.26, 0.02)} material={m.shell} />
            <mesh geometry={box(0.16, 0.008, 0.13)} material={m.dim} position={[0, 0.24, 0]} />
            <mesh geometry={box(0.07, 0.06, 0.004)} material={m.warm} position={[-0.06, 0.08, 0.131]} />
            <mesh geometry={box(0.07, 0.06, 0.004)} material={m.warm} position={[0.07, 0.08, 0.131]} />
          </Rise>
        );
      })}
    </>
  );
}

function World() {
  const m = mats();
  const drive = useDrive();
  const { size } = useThree();
  const root = useRef<THREE.Group>(null);
  useShadows(root);
  const place = useLabels(useMemo(() => ['Substation', 'Feeders', 'Homes', 'Rooftop solar', 'Unauthorised load flagged'], []), 's3-l-sol');

  const g = useMemo(() => {
    // one pole with its cross-arm, merged; one row of poles per feeder
    const poleRow = merge(POLES.flatMap((x) => [[cyl(0.022, 0.032, ARM_Y, 12), x, 0, 0], [rbox(0.04, 0.03, 0.36, 0.008), x, ARM_Y - 0.02, 0]] as Array<[THREE.BufferGeometry, number, number, number]>));
    // substation fence: thin posts round the yard
    const fp: Array<[THREE.BufferGeometry, number, number, number]> = [];
    const fx0 = -3.95, fx1 = -2.05, fz0 = -1.38, fz1 = 1.38, step = 0.24;
    for (let x = fx0; x <= fx1 + 1e-3; x += step) { fp.push([cyl(0.009, 0.009, 0.24, 6), x, 0, fz0], [cyl(0.009, 0.009, 0.24, 6), x, 0, fz1]); }
    for (let z = fz0 + step; z < fz1 - 1e-3; z += step) fp.push([cyl(0.009, 0.009, 0.24, 6), fx0, 0, z], [cyl(0.009, 0.009, 0.24, 6), fx1, 0, z]);
    const fence = merge(fp);
    const railPts = [V(fx0, 0.22, fz0), V(fx1, 0.22, fz0), V(fx1, 0.22, fz1), V(fx0, 0.22, fz1)];
    const rail = new THREE.BufferGeometry().setFromPoints(railPts);
    // transformer: tank, radiator plates both sides, three bushings
    const tparts: Array<[THREE.BufferGeometry, number, number, number]> = [[rbox(0.5, 0.42, 0.62, 0.04), 0, 0, 0]];
    for (const sx of [-1, 1]) for (const dz of [-0.19, 0, 0.19]) tparts.push([rbox(0.05, 0.34, 0.13, 0.012), sx * 0.29, 0.02, dz]);
    const tank = merge(tparts);
    const bush = merge([-0.16, 0, 0.16].map((dz) => [cyl(0.026, 0.034, 0.2, 10), 0.05, 0.42, dz] as [THREE.BufferGeometry, number, number, number]));
    // gantry: two posts and a beam that the feeders leave from
    // one small bay (two posts and a beam) where each feeder leaves the yard
    const gantry = merge(FEEDERS.flatMap((z) => [[cyl(0.024, 0.032, 0.98, 10), 0, 0, z - 0.22], [cyl(0.024, 0.032, 0.98, 10), 0, 0, z + 0.22], [rbox(0.05, 0.045, 0.56, 0.01), 0, 0.94, z]] as Array<[THREE.BufferGeometry, number, number, number]>));
    // solar array: panels on a tilted frame
    const panels = merge([-0.13, 0, 0.13].flatMap((dx) => [[rbox(0.12, 0.012, 0.15, 0.004), dx, 0, -0.08], [rbox(0.12, 0.012, 0.15, 0.004), dx, 0, 0.08]] as Array<[THREE.BufferGeometry, number, number, number]>));
    return { poleRow, fence, rail, tank, bush, gantry, panels };
  }, []);
  const railMat = useMemo(() => new THREE.LineBasicMaterial({ color: COL.steel, transparent: true, opacity: 0.5 }), []);

  // routes: the three feeders, service drops to each home cluster, and solar feeding back
  const paths = useMemo<FlowPath[]>(() => {
    const out: FlowPath[] = [];
    FEEDERS.forEach((z) => {
      const pts = [V(-2.3, 0.94, z)];
      const all = [-2.3, ...POLES];
      for (let i = 1; i < all.length; i++) {
        const a = V(all[i - 1], i === 1 ? 0.94 : ARM_Y, z), b = V(all[i], ARM_Y, z);
        pts.push(...sag(a, b, 0.07, 6).slice(1));
      }
      out.push({ pts, count: 4, speed: 0.75, size: 0.16 });
    });
    FEEDERS.forEach((z, f) => {
      const side = f === 0 ? -1 : 1;
      TX.forEach((pi) => {
        const x = POLES[pi];
        [-0.36, 0.04, 0.44].forEach((dx, i) => {
          const hz = z + side * (0.62 + (i % 2) * 0.12);
          out.push({ pts: sag(V(x, 0.58, z + side * 0.06), V(x + dx, 0.27, hz), 0.05, 6), count: 1, speed: 0.3, size: 0.09, phase: i * 0.33 + pi * 0.1 });
        });
      });
    });
    // rooftop solar back into the first feeder's last span
    out.push({ pts: [V(3.62, 0.34, -2.55), V(3.5, 0.62, -2.15), V(3.25, ARM_Y, -1.75), V(2.65, ARM_Y - 0.06, -1.75), V(2.05, ARM_Y, -1.75)], color: '#ffd38a', count: 3, speed: 0.4, size: 0.15 });
    return out;
  }, []);
  const ctl = useRef<FlowHandle | null>(null);
  const alertK = useRef(0);
  const txGlow = useRef(0.9);
  const subK = useRef(0);
  const amber = useMemo(() => new THREE.Color(COL.amber), []);
  const alarmMat = useMemo(() => new THREE.MeshBasicMaterial({ color: COL.ice, toneMapped: false }), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const iceC = useMemo(() => new THREE.Color(COL.ice), []);

  useFrame(() => {
    const t = drive.t;
    const c = cycle(drive.intro, 4.2, 11);
    const k = win(c, 3.2, 7.4, 0.6);
    alertK.current = k;
    txGlow.current = 0.75 + 0.25 * Math.sin(t * 1.6);
    subK.current = landed(drive.intro) * (0.85 + 0.15 * Math.sin(t * 1.6));
    alarmMat.color.copy(iceC).lerp(amber, k);
    const h = ctl.current;
    if (h) { h.tint[2] = k > 0.02 ? iceC.clone().lerp(amber, k) : null; }
    if (root.current) {
      root.current.rotation.y = -0.14 + Math.sin(t * 0.07) * 0.035 + drive.p * 0.2;
      root.current.position.y = -drive.p * 0.5;
      root.current.updateWorldMatrix(true, false);
      const W = root.current.matrixWorld;
      const narrow = size.width < 520;
      const show = landed(drive.intro);
      v.set(-3.0, 1.12, -1.1).applyMatrix4(W); place(0, v, show, 'c');
      v.set(POLES[4] + 0.15, ARM_Y + 0.12, FEEDERS[1]).applyMatrix4(W); place(1, v, narrow ? 0 : show * 0.85, 'l');
      v.set(POLES[1] + 0.05, 0.5, FEEDERS[2] + 0.95).applyMatrix4(W); place(2, v, narrow ? 0 : show * (1 - k) * 0.85, 'c');
      v.set(3.62, 0.62, -2.55).applyMatrix4(W); place(3, v, clamp((drive.intro - 2.4) / 0.8), 'l');
      v.set(POLES[3] + 0.1, 0.95, FEEDERS[2]).applyMatrix4(W); place(4, v, k, 'l', true);
    }
  });

  return (
    <SpinIn>
    <group ref={root} scale={0.85}>
      <Plinth w={8.8} d={6.0} />
      <GridLines w={8.5} d={5.7} step={0.55} opacity={0.055} />
      <Pool position={[-3.0, 0.034, 0]} r={2.1} opacity={0.6} k={subK} />
      <GroundRing position={[-3.4, 0.036, -0.62]} r={0.52} opacity={0.5} k={subK} />
      <GroundRing position={[-3.4, 0.036, 0.62]} r={0.52} opacity={0.5} k={subK} />
      <Beam position={[-2.62, 0.5, -1.0]} h={2.2} r0={0.04} r1={0.26} opacity={0.45} k={subK} />
      {FEEDERS.flatMap((z, f) => TX.map((pi) => <Pool key={`p${f}${pi}`} position={[POLES[pi] + 0.04, 0.012, z + (f === 0 ? -0.6 : 0.6)]} r={0.85} opacity={f === 2 && pi === 3 ? 0 : 0.3} color={COL.blue} />))}
      <Pool position={[POLES[3] + 0.04, 0.012, FEEDERS[2] + 0.6]} r={0.9} opacity={0.55} color={COL.amber} k={alertK} />
      <Pool position={[3.62, 0.012, -2.55]} r={0.7} opacity={0.4} color={'#ffcf8a'} />
      {/* service roads along each feeder: faint, give the table a plan */}
      {FEEDERS.map((z, f) => <Rise key={`r${z}`} at={0.6 + f * 0.05} position={[0.85, 0, z + (f === 0 ? -0.3 : 0.3)]}><mesh geometry={rbox(5.2, 0.006, 0.16, 0.003)} material={m.pad} /></Rise>)}
      {/* substation yard */}
      <Rise at={0.05} position={[-3.0, 0, 0]}><mesh geometry={rbox(2.02, 0.03, 2.9, 0.02)} material={m.pad} /></Rise>
      <Rise at={0.15} position={[0, 0, 0]}><mesh geometry={g.fence} material={m.steel} /><lineLoop geometry={g.rail} material={railMat} /></Rise>
      {[-0.62, 0.62].map((z, i) => (
        <Rise key={z} at={0.25 + i * 0.1} position={[-3.4, 0.03, z]}>
          <mesh geometry={g.tank} material={m.graphite} />
          <mesh geometry={g.bush} material={m.shell} />
        </Rise>
      ))}
      <Rise at={0.45} position={[-2.62, 0.03, -1.0]}>
        <mesh geometry={rbox(0.66, 0.4, 0.46, 0.03)} material={m.shell} />
        <mesh geometry={rbox(0.74, 0.04, 0.54, 0.012)} material={m.shell2} position={[0, 0.4, 0]} />
        <mesh geometry={box(0.46, 0.06, 0.004)} material={m.warm} position={[0, 0.24, 0.232]} />
      </Rise>
      <Rise at={0.55} position={[-2.3, 0, 0]}><mesh geometry={g.gantry} material={m.shell} /></Rise>
      <Glow position={[-3.35, 0.72, -0.62]} size={0.28} intensity={txGlow} />
      <Glow position={[-3.35, 0.72, 0.62]} size={0.28} intensity={txGlow} />

      {/* feeders: poles, pole transformers, homes */}
      {FEEDERS.map((z, f) => (
        <group key={z}>
          <Rise at={0.7 + f * 0.1} position={[0, 0, z]}><mesh geometry={g.poleRow} material={m.shell} /></Rise>
          {TX.map((pi) => {
            const alarm = f === 2 && pi === 3;
            return (
              <Rise key={pi} at={0.95 + f * 0.1} position={[POLES[pi], 0.44, z + (f === 0 ? -0.07 : 0.07)]}>
                <mesh geometry={cyl(0.065, 0.065, 0.17, 18)} material={m.graphite} />
                <mesh geometry={cyl(0.067, 0.067, 0.02, 18)} material={alarm ? alarmMat : m.lit} position={[0, 0.17, 0]} />
              </Rise>
            );
          })}
          {TX.map((pi) => <Homes key={`h${pi}`} x={POLES[pi]} z={z} side={f === 0 ? -1 : 1} at={1.2 + f * 0.12 + pi * 0.04} rot={pi === 3 ? 1 : 0} />)}
        </group>
      ))}

      {/* rooftop solar: a flat-roofed house with an array, feeding back */}
      <Rise at={1.8} position={[3.62, 0, -2.55]}>
        <mesh geometry={rbox(0.56, 0.26, 0.44, 0.02)} material={m.shell} />
        <group position={[0, 0.3, 0]} rotation={[-0.32, 0, 0]}>
          <mesh geometry={rbox(0.44, 0.012, 0.36, 0.004)} material={m.steel} position={[0, -0.012, 0]} />
          <mesh geometry={g.panels} material={m.solar} />
        </group>
        <mesh geometry={box(0.09, 0.07, 0.004)} material={m.warm} position={[-0.14, 0.1, 0.221]} />
        <mesh geometry={box(0.09, 0.07, 0.004)} material={m.warm} position={[0.12, 0.1, 0.221]} />
      </Rise>

      <Flows paths={paths} ctl={ctl} reveal={1.5} lineOpacity={0.55} />
      <Ping position={[POLES[3], 0.01, FEEDERS[2] + 0.07]} on={alertK} radius={0.75} />
    </group>
    </SpinIn>
  );
}

export default function EnergyGrid({ className = '' }: { className?: string }) {
  return (
    <SceneCanvas mode="hero" className={className} camera={{ position: CAM.pos, fov: CAM.fov }} fog={[19, 36]} envIntensity={0.5}
      label="A miniature power network: a substation feeds three lines on poles to homes, a rooftop solar array feeds power back, and an unauthorised load on one transformer is flagged in amber, then settles">
      <Rig pos={CAM.pos} target={CAM.target} sway={0.45} fov={CAM.fov} />
      <Studio span={6} />
      <World />
    </SceneCanvas>
  );
}
