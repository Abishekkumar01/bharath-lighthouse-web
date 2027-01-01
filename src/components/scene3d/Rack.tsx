'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BoxGeometry, Color, CylinderGeometry, Group, InstancedMesh, Mesh, MeshStandardMaterial, Object3D, PlaneGeometry, TorusGeometry, Vector3 } from 'three';
import { SceneCanvas, Rig, useDrive, useLabels, ease, clamp, type Mode } from './core';
import { Plinth, Studio, cycle, grilleTexture, litColor, mat, rbox } from './kit';
import { useTheme } from '@/lib/theme';

/* A compute rack, as a product miniature: eight trays behind perforated bezels with status lights,
   and one accelerator tray that slides out on its rails to show four accelerator modules under
   their heat-sink fins, with the fan wall spinning behind them. Then it slides home again. */

const W = 1.1, D = 1.3, HR = 2.3, N = 8, TH = 0.19, Y0 = 0.24, STEP = 0.255, OPEN = 3;
const trayY = (i: number) => Y0 + i * STEP;
const GY = -1.12; // the model sits this far below the origin (see the root group)

/* Light theme: the same rack as a matte architectural model. Mid-grey and graphite painted parts on a stone
   plinth, lit parts drawn in BLH blue (not added), a soft contact shadow, no glow. `light` re-colours it live. */
function RackModel({ light }: { light: boolean }) {
  const drive = useDrive();
  const fans = useRef<Group[]>([]);
  const place = useLabels(useMemo(() => ['Accelerator tray', 'Status lights'], []), 's3-l-tag');
  const v = useMemo(() => new Vector3(), []);
  const o = useMemo(() => new Object3D(), []);
  const c = useMemo(() => new Color(), []);

  const r = useMemo(() => {
    const graphite = light ? mat.matte('#4d5665', 0.68, 0.18) : mat.graphite();
    const dark = light ? mat.matte('#363e4b', 0.78, 0.1) : mat.dark();
    const alu = light ? mat.matte('#98a2b0', 0.55, 0.3) : mat.alu();
    const glowMat = () => (light ? mat.lit('#ffffff') : mat.glow('#a9d6ff', 1));
    const posts = [-1, 1].flatMap((sx) => [-1, 1].map((sz) => { const m = new Mesh(rbox(0.07, HR, 0.07, 0.012), graphite); m.position.set(sx * W / 2, HR / 2, sz * D / 2); return m; }));
    const cap = new Mesh(rbox(W + 0.1, 0.08, D + 0.1, 0.025), graphite); cap.position.y = HR + 0.04;
    const base = new Mesh(rbox(W + 0.1, 0.1, D + 0.1, 0.025), dark); base.position.y = 0.05;
    const back = new Mesh(new PlaneGeometry(W, HR - 0.1), dark); back.position.set(0, HR / 2, -D / 2 + 0.01);
    const side = new Mesh(new PlaneGeometry(D, HR - 0.1), dark); side.rotation.y = Math.PI / 2; side.position.set(-W / 2 + 0.01, HR / 2, 0);
    // a smoked-glass side door: the trays stay visible behind it, the way a showroom rack is shot
    const door = new Mesh(new PlaneGeometry(D - 0.02, HR - 0.12), new MeshStandardMaterial({ color: light ? '#7f93b3' : '#0a0f18', metalness: light ? 0.1 : 0.35, roughness: light ? 0.25 : 0.12, transparent: true, opacity: light ? 0.2 : 0.55, depthWrite: false }));
    door.rotation.y = Math.PI / 2; door.position.set(W / 2 + 0.036, HR / 2, 0);
    // rails down both front posts, with mounting holes suggested by a fine grille strip
    const railTex = grilleTexture().clone(); railTex.repeat.set(1, 30); railTex.needsUpdate = true;
    const railMat = new MeshStandardMaterial({ map: railTex, color: '#8b97a8', metalness: light ? 0.2 : 0.7, roughness: light ? 0.6 : 0.4 });
    const rails = [-1, 1].map((sx) => { const m = new Mesh(new PlaneGeometry(0.035, HR - 0.12), railMat); m.position.set(sx * (W / 2 - 0.055), HR / 2, D / 2 + 0.037); return m; });

    // static trays: body, bezel, handles, lights
    const statics = Array.from({ length: N }, (_, i) => i).filter((i) => i !== OPEN);
    const bodies = new InstancedMesh(rbox(W - 0.08, TH, D - 0.14, 0.012, 2), graphite, statics.length);
    const bezTex = grilleTexture().clone(); bezTex.repeat.set(9, 1.6); bezTex.needsUpdate = true;
    const bezMat = new MeshStandardMaterial({ map: bezTex, color: light ? '#aeb7c4' : '#e4eaf2', metalness: light ? 0.15 : 0.55, roughness: light ? 0.66 : 0.42 });
    const bezGeo = rbox(W - 0.13, TH - 0.01, 0.03, 0.01, 2);
    const bezels = new InstancedMesh(bezGeo, bezMat, N);
    const handles = new InstancedMesh(rbox(0.035, TH * 0.78, 0.05, 0.01, 2), alu, N * 2);
    const leds = new InstancedMesh(new BoxGeometry(0.026, 0.026, 0.012), mat.led('#ffffff'), N * 3);
    // a thin light bar along the foot of every bezel
    const bars = new InstancedMesh(new BoxGeometry(W - 0.42, light ? 0.011 : 0.007, 0.006), glowMat(), N);

    // the sliding accelerator tray
    const tray = new Group();
    const floor = new Mesh(rbox(W - 0.1, 0.02, D - 0.14, 0.006, 2), dark); floor.position.y = -TH / 2 + 0.01;
    const walls = [-1, 1].map((sx) => { const m = new Mesh(new BoxGeometry(0.012, TH * 0.7, D - 0.14), graphite); m.position.set(sx * (W / 2 - 0.056), -TH / 2 + TH * 0.35, 0); return m; });
    const pcb = new Mesh(new BoxGeometry(W - 0.2, 0.012, D * 0.62), new MeshStandardMaterial({ color: light ? '#27406b' : '#0d1a2c', metalness: light ? 0.1 : 0.4, roughness: light ? 0.7 : 0.55 })); pcb.position.set(0, -TH / 2 + 0.027, 0.08);
    tray.add(floor, ...walls, pcb);
    // four accelerator modules, each a base block under a stack of fins, with a light strip
    const MODS = [[-0.22, 0.28], [0.22, 0.28], [-0.22, -0.14], [0.22, -0.14]];
    const modBase = new InstancedMesh(rbox(0.36, 0.045, 0.36, 0.01, 2), light ? mat.matte('#3f4856', 0.7, 0.15) : mat.graphite('#222a37'), 4);
    const FIN = 15;
    const fins = new InstancedMesh(new BoxGeometry(0.0075, 0.075, 0.34), alu, 4 * FIN);
    const strips = new InstancedMesh(new BoxGeometry(0.3, light ? 0.009 : 0.006, 0.012), glowMat(), 4);
    MODS.forEach(([x, z], m) => {
      o.position.set(x, -TH / 2 + 0.056, z + 0.04); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix(); modBase.setMatrixAt(m, o.matrix);
      for (let f = 0; f < FIN; f++) { o.position.set(x - 0.16 + f * (0.32 / (FIN - 1)), -TH / 2 + 0.116, z + 0.04); o.updateMatrix(); fins.setMatrixAt(m * FIN + f, o.matrix); }
      o.position.set(x, -TH / 2 + 0.082, z + 0.04 + 0.185); o.updateMatrix(); strips.setMatrixAt(m, o.matrix);
    });
    tray.add(modBase, fins, strips);
    // memory row between the modules and the fan wall
    const dimms = new InstancedMesh(new BoxGeometry(0.008, 0.06, 0.15), light ? mat.matte('#56606f', 0.7, 0.12) : mat.graphite('#2b3443'), 10);
    for (let k = 0; k < 10; k++) { o.position.set(-0.3 + k * 0.066, -TH / 2 + 0.063, -0.4); o.updateMatrix(); dimms.setMatrixAt(k, o.matrix); }
    tray.add(dimms);
    // fan wall at the back of the tray
    const fanGeo = { ring: new TorusGeometry(0.072, 0.009, 8, 32), hub: new CylinderGeometry(0.022, 0.022, 0.03, 16), blade: rbox(0.016, 0.062, 0.006, 0.003, 1) };
    const fanFrame = new Mesh(new BoxGeometry(W - 0.12, TH * 0.86, 0.03), dark); fanFrame.position.set(0, 0, -D / 2 + 0.11);
    tray.add(fanFrame);
    const fanGroups: Group[] = [];
    for (let k = 0; k < 4; k++) {
      const g = new Group(); g.position.set(-0.36 + k * 0.24, -0.002, -D / 2 + 0.132);
      const ring = new Mesh(fanGeo.ring, graphite); g.add(ring);
      const rot = new Group();
      const hub = new Mesh(fanGeo.hub, alu); hub.rotation.x = Math.PI / 2; rot.add(hub);
      for (let b = 0; b < 7; b++) { const bl = new Mesh(fanGeo.blade, light ? mat.matte('#6a7585', 0.6, 0.2) : mat.steel('#566275')); const a = (b / 7) * Math.PI * 2; bl.position.set(Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0); bl.rotation.set(0.5, 0, a - Math.PI / 2); rot.add(bl); }
      g.add(rot); fanGroups.push(rot); tray.add(g);
    }
    // the tray's own bezel and handles, so it reads as the same unit as the others
    const tb = new Mesh(bezGeo, bezMat); tb.position.set(0, 0, (D - 0.14) / 2 + 0.015); tray.add(tb);
    [-1, 1].forEach((sx) => { const h = new Mesh(rbox(0.035, TH * 0.78, 0.05, 0.01, 2), alu); h.position.set(sx * (W / 2 - 0.1), 0, (D - 0.14) / 2 + 0.05); tray.add(h); });
    const trayLeds = new InstancedMesh(new BoxGeometry(0.024, 0.024, 0.012), mat.led('#ffffff'), 3);
    for (let k = 0; k < 3; k++) { o.position.set(W / 2 - 0.19 - k * 0.04, 0.05, (D - 0.14) / 2 + 0.033); o.updateMatrix(); trayLeds.setMatrixAt(k, o.matrix); }
    tray.add(trayLeds);
    tray.position.y = trayY(OPEN);
    return { posts, cap, base, back, side, door, rails, statics, bodies, bezels, handles, leds, bars, tray, strips, fanGroups, trayLeds };
  }, [o, light]);
  fans.current = r.fanGroups;

  useFrame(() => {
    const t = drive.t;
    // arrival: trays slide in one after another from the front
    const arrive = (i: number) => ease(clamp((drive.intro - 0.15 - i * 0.12) / 0.9));
    r.statics.forEach((i, k) => {
      const a = arrive(i);
      o.position.set(0, trayY(i), (1 - a) * 1.4); o.rotation.set(0, 0, 0); o.scale.setScalar(a < 0.01 ? 0.0001 : 1); o.updateMatrix();
      r.bodies.setMatrixAt(k, o.matrix);
    });
    for (let i = 0; i < N; i++) {
      const a = arrive(i);
      const zOff = (1 - a) * 1.4;
      const s = a < 0.01 ? 0.0001 : 1;
      o.scale.setScalar(s);
      o.position.set(0, trayY(i), (D - 0.14) / 2 + 0.015 + zOff); o.updateMatrix(); r.bezels.setMatrixAt(i, o.matrix);
      [-1, 1].forEach((sx, j) => { o.position.set(sx * (W / 2 - 0.1), trayY(i), (D - 0.14) / 2 + 0.05 + zOff); o.updateMatrix(); r.handles.setMatrixAt(i * 2 + j, o.matrix); });
      const zBar = i === OPEN ? r.tray.position.z : zOff;
      o.position.set(-0.06, trayY(i) - TH / 2 + 0.022, (D - 0.14) / 2 + 0.033 + zBar); o.updateMatrix(); r.bars.setMatrixAt(i, o.matrix);
      const lvl = (0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t * 0.9 + i * 0.8))) * a;
      litColor(c, light ? lvl / 0.6 : lvl, light); r.bars.setColorAt(i, c);
      for (let k = 0; k < 3; k++) {
        o.position.set(W / 2 - 0.19 - k * 0.04, trayY(i) + 0.05, (D - 0.14) / 2 + 0.033 + zOff);
        if (light && i === OPEN) o.scale.setScalar(0.0001); // on a light ground an unlit (black) light would show: the open tray carries its own
        o.updateMatrix(); r.leds.setMatrixAt(i * 3 + k, o.matrix); o.scale.setScalar(s);
        // power steady, activity flickers, status breathes
        const act = k === 1 ? (Math.sin(t * (7 + i * 1.3) + i * 4.1) > 0.25 ? 1 : 0.15) : k === 2 ? 0.45 + 0.55 * Math.sin(t * 1.2 + i) ** 2 : 0.75;
        const hidden = i === OPEN;
        if (light) { if (k === 2) c.setRGB(0.1 + 0.2 * act, 0.5 + 0.22 * act, 0.42 + 0.1 * act); else litColor(c, k === 0 ? 0.85 : act, true); }
        else if (k === 0) c.setRGB(0.55, 0.85, 1.6); else if (k === 1) c.setRGB(0.6 * act, 1.0 * act, 2.0 * act); else c.setRGB(1.2 * act, 1.25 * act, 1.35 * act);
        if (hidden) c.setRGB(0, 0, 0);
        r.leds.setColorAt(i * 3 + k, c);
      }
    }
    // the open tray hides its slot in the static bezel set
    o.scale.setScalar(0.0001); o.position.set(0, -5, 0); o.updateMatrix(); r.bezels.setMatrixAt(OPEN, o.matrix);
    r.handles.setMatrixAt(OPEN * 2, o.matrix); r.handles.setMatrixAt(OPEN * 2 + 1, o.matrix);
    for (const m of [r.bodies, r.bezels, r.handles, r.leds, r.bars]) m.instanceMatrix.needsUpdate = true;
    if (r.bars.instanceColor) r.bars.instanceColor.needsUpdate = true;
    if (r.leds.instanceColor) r.leds.instanceColor.needsUpdate = true;

    // the accelerator tray: slides out on its rails, holds, slides home
    const a3 = arrive(OPEN);
    const out = cycle(drive.intro, 12, 2.4, 4.6, 8.6, 10.6);
    r.tray.position.z = (1 - a3) * 1.4 + out * 0.88;
    r.tray.scale.setScalar(a3 < 0.01 ? 0.0001 : 1);
    const spin = 4 + out * 10;
    fans.current.forEach((f, k) => { f.rotation.z -= drive.dt * spin * (1 + k * 0.03); });
    for (let m = 0; m < 4; m++) {
      const pulse = 0.35 + 0.65 * Math.max(0, Math.sin(t * 1.6 - m * 0.9)) ** 3;
      litColor(c, pulse * (0.4 + out), light); r.strips.setColorAt(m, c);
    }
    if (r.strips.instanceColor) r.strips.instanceColor.needsUpdate = true;
    for (let k = 0; k < 3; k++) { const on = k === 1 ? (Math.sin(t * 9 + k) > 0 ? 1 : 0.2) : 0.8; if (light) litColor(c, on, true); else c.setRGB(0.6 * on, 1.0 * on, 2.0 * on); r.trayLeds.setColorAt(k, c); }
    if (r.trayLeds.instanceColor) r.trayLeds.instanceColor.needsUpdate = true;

    // two quiet labels: the tray while it is out, the status lights once the rack has arrived
    v.set(W / 2 - 0.05, trayY(OPEN) + 0.02 + GY, r.tray.position.z + 0.1);
    place(0, v, clamp((out - 0.6) / 0.3) * 0.95, 'l');
    v.set(W / 2 - 0.06, trayY(6) + 0.05 + GY, (D - 0.14) / 2 + 0.04);
    place(1, v, clamp((drive.intro - 2.2) / 0.8) * (1 - clamp((out - 0.2) / 0.3)) * 0.85, 'l');
  });

  return (
    <group position={[0, GY, 0]}>
      <Plinth w={1.9} d={2.0} y={0} glow={0.2} light={light} />
      {r.posts.map((m, i) => <primitive key={`p${i}`} object={m} />)}
      <primitive object={r.cap} />
      <primitive object={r.base} />
      <primitive object={r.back} />
      <primitive object={r.side} />
      {r.rails.map((m, i) => <primitive key={`r${i}`} object={m} />)}
      <primitive object={r.bodies} />
      <primitive object={r.bezels} />
      <primitive object={r.handles} />
      <primitive object={r.leds} />
      <primitive object={r.bars} />
      <primitive object={r.door} />
      <primitive object={r.tray} />
    </group>
  );
}

/** A compute rack with an accelerator tray that slides out and home again. */
export default function Rack({ mode = 'enter', className = '' }: { mode?: Mode; className?: string }) {
  const light = useTheme() === 'light';
  return (
    <SceneCanvas mode={mode} className={className} camera={{ position: [3.0, 1.75, 4.7], fov: 30 }} fog={[6, 14]} fogColor={light ? '#e3e6eb' : undefined} envIntensity={0.85}
      label="A compute rack: eight trays with status lights, and an accelerator tray sliding out to show its modules, heat sinks and fans">
      <Rig pos={[3.0, 1.75, 4.7]} target={[0, -0.05, 0.15]} sway={0.22} />
      <Studio keyLight={1.7} rim={1.4} light={light} />
      <RackModel light={light} />
    </SceneCanvas>
  );
}
