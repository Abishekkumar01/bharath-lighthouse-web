'use client';
import { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, Color, Float32BufferAttribute, Group, InstancedMesh, Line, LineBasicMaterial, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Object3D, Sprite, SpriteMaterial, Vector3,
} from 'three';
import { SceneCanvas, Rig, useDrive, useLabels, clamp, smooth, type Mode } from './core';
import { Plinth, Studio, edges, grilleTexture, mat, rbox } from './kit';
import { haloTexture } from './materials';

/* AI Cloud as a working miniature: a boilerplate drops into an accelerator sled, the modules it
   needs light up and train (a loss curve draws itself behind them), the trained model lifts out and
   moves to two standard CPU servers, which start answering requests. Then the next boilerplate. */

const GY = -0.42;
const SLED = new Vector3(-0.72, 0, 0);
const CPU = new Vector3(1.32, 0, 0.05);
const MODS = 8, FIN = 12, REQ = 4, CYCLE = 15;
const RECIPES = ['Small language model', 'Speech recognition', 'NL to SQL adapter'];
const NEED = [8, 4, 6]; // modules each run takes
const FROM = new Vector3(SLED.x, 0.42, SLED.z), TO = new Vector3(CPU.x, 0.52, CPU.z);

function Scene() {
  const drive = useDrive();
  const labels = useMemo(() => [...RECIPES.map((r) => `Boilerplate: ${r}`), 'Train on GPUs', 'Serve on CPUs', 'Billed only while it runs'], []);
  const place = useLabels(labels, 's3-l-tag s3-l-vault');
  const o = useMemo(() => new Object3D(), []);
  const c = useMemo(() => new Color(), []);
  const v = useMemo(() => new Vector3(), []);

  const r = useMemo(() => {
    const graphite = mat.graphite(), dark = mat.dark(), alu = mat.alu();
    // the accelerator sled: an open chassis with eight modules under their fins
    const sled = new Group(); sled.position.copy(SLED);
    const chassis = new Mesh(rbox(1.95, 0.14, 1.22, 0.03), dark); chassis.position.y = 0.07;
    const lip = edges(rbox(1.96, 0.141, 1.221, 0.03, 1), '#a9d6ff', 0.18, 40); lip.position.y = 0.07;
    const front = new Mesh(rbox(1.9, 0.12, 0.03, 0.01), (() => { const t = grilleTexture().clone(); t.repeat.set(14, 1.3); t.needsUpdate = true; return new MeshStandardMaterial({ map: t, color: '#dfe6ef', metalness: 0.55, roughness: 0.42 }); })());
    front.position.set(0, 0.075, 0.62);
    sled.add(chassis, lip, front);
    const pos: [number, number][] = [];
    for (let row = 0; row < 2; row++) for (let k = 0; k < 4; k++) pos.push([-0.69 + k * 0.46, row ? -0.27 : 0.27]);
    const bases = new InstancedMesh(rbox(0.38, 0.05, 0.42, 0.01, 2), mat.graphite('#232b38'), MODS);
    const fins = new InstancedMesh(new BoxGeometry(0.0075, 0.09, 0.38), alu, MODS * FIN);
    const strips = new InstancedMesh(new BoxGeometry(0.3, 0.007, 0.012), mat.glow('#a9d6ff', 1), MODS);
    // a breath of light over the fins of every module that is training
    const tops = new InstancedMesh(new BoxGeometry(0.36, 0.002, 0.4), mat.glow('#3d8bff', 1), MODS);
    pos.forEach(([x, z], m) => {
      o.position.set(x, 0.165, z); o.updateMatrix(); bases.setMatrixAt(m, o.matrix);
      for (let f = 0; f < FIN; f++) { o.position.set(x - 0.16 + f * (0.32 / (FIN - 1)), 0.235, z); o.updateMatrix(); fins.setMatrixAt(m * FIN + f, o.matrix); }
      o.position.set(x, 0.195, z + 0.215); o.updateMatrix(); strips.setMatrixAt(m, o.matrix);
      o.position.set(x, 0.284, z); o.updateMatrix(); tops.setMatrixAt(m, o.matrix);
    });
    sled.add(bases, fins, strips, tops);
    const sledGlow = new Sprite(new SpriteMaterial({ map: haloTexture(), color: '#3d8bff', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }));
    sledGlow.scale.set(2.6, 1.6, 1); sledGlow.position.set(0, 0.35, 0); sled.add(sledGlow);

    // two standard CPU servers, stacked, with perforated bezels and status lights
    const cpu = new Group(); cpu.position.copy(CPU);
    const bez = (() => { const t = grilleTexture().clone(); t.repeat.set(7, 1.3); t.needsUpdate = true; return new MeshStandardMaterial({ map: t, color: '#dfe6ef', metalness: 0.55, roughness: 0.42 }); })();
    const leds = new InstancedMesh(new BoxGeometry(0.026, 0.026, 0.012), mat.led('#ffffff'), 6);
    [0, 1].forEach((k) => {
      const y = 0.09 + k * 0.19;
      const b = new Mesh(rbox(0.98, 0.17, 1.0, 0.02), graphite); b.position.y = y;
      const f = new Mesh(rbox(0.94, 0.15, 0.03, 0.01), bez); f.position.set(0, y, 0.51);
      const h = [-1, 1].map((s) => { const m = new Mesh(rbox(0.03, 0.13, 0.045, 0.01), alu); m.position.set(s * 0.43, y, 0.535); return m; });
      cpu.add(b, f, ...h);
      for (let j = 0; j < 3; j++) { o.position.set(0.3 - j * 0.045, y + 0.035, 0.53); o.updateMatrix(); leds.setMatrixAt(k * 3 + j, o.matrix); }
    });
    cpu.add(leds);

    // the boilerplate card that drops in
    const card = new Group();
    const cardBody = new Mesh(rbox(0.74, 0.03, 0.48, 0.02), new MeshStandardMaterial({ color: '#e6edf5', metalness: 0.15, roughness: 0.4, transparent: true, opacity: 1 }));
    const cardEdge = edges(rbox(0.745, 0.031, 0.485, 0.02, 1), '#a9d6ff', 0.8, 40);
    const cardLines = [0, 1, 2].map((k) => { const m = new Mesh(new BoxGeometry(k ? 0.36 : 0.5, 0.002, 0.026), mat.glow('#3d8bff', 0.9)); m.position.set(-0.08 + (k ? -0.07 : 0), 0.017, -0.12 + k * 0.1); return m; });
    card.add(cardBody, cardEdge, ...cardLines);

    // the loss curve, drawn behind the sled as the run trains
    const P = 72, pts: number[] = [];
    for (let i = 0; i < P; i++) { const x = i / (P - 1); pts.push(-0.85 + x * 1.7, 0.95 - 0.5 * (1 - Math.exp(-x * 4.2)) + 0.025 * Math.sin(x * 37) * (1 - x), -0.7); }
    const curveGeo = new BufferGeometry(); curveGeo.setAttribute('position', new Float32BufferAttribute(pts, 3));
    const curve = new Line(curveGeo, new LineBasicMaterial({ color: '#cfe6ff', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }));
    curve.position.copy(SLED);
    const axisGeo = new BufferGeometry(); axisGeo.setAttribute('position', new Float32BufferAttribute([-0.85, 0.42, -0.7, 0.85, 0.42, -0.7, -0.85, 0.42, -0.7, -0.85, 1.0, -0.7], 3));
    const axis = new Line(axisGeo, new LineBasicMaterial({ color: '#a9d6ff', transparent: true, opacity: 0 })); axis.position.copy(SLED);

    // the trained model, carried from the sled to the servers
    const model = new Mesh(rbox(0.14, 0.14, 0.14, 0.03), new MeshBasicMaterial({ color: '#ffffff', toneMapped: false, transparent: true, opacity: 0 }));
    const modelHalo = new Sprite(new SpriteMaterial({ map: haloTexture(), color: '#bfe0ff', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }));
    modelHalo.scale.set(0.7, 0.7, 1);
    // requests coming to the servers and answers going back
    const req = new InstancedMesh(new BoxGeometry(0.05, 0.05, 0.05), new MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), REQ);
    return { sled, strips, tops, sledGlow, cpu, leds, card, cardBody, cardEdge, curve, axis, model, modelHalo, req };
  }, [o]);

  useFrame(() => {
    const t = drive.intro;
    const n = Math.floor(t / CYCLE), u = t - n * CYCLE, ri = n % RECIPES.length, need = NEED[ri];
    // timeline within a cycle (seconds)
    const drop = smooth(clamp((u - 0.4) / 1.4));
    const alloc = clamp((u - 1.8) / 1.0);
    const train = clamp((u - 2.6) / 5.6);
    const done = smooth(clamp((u - 8.2) / 0.8));
    const carry = smooth(clamp((u - 8.8) / 1.6));
    const serve = smooth(clamp((u - 10.2) / 0.6)) * (1 - smooth(clamp((u - 14.2) / 0.8)));
    const running = alloc > 0 && done < 1 ? 1 - done : 0;

    // the card lands in the sled and is absorbed
    r.card.position.set(SLED.x, 1.55 - drop * 1.2, SLED.z + 0.02);
    r.card.rotation.set(0, -0.12 + drop * 0.12, 0);
    const cardOp = clamp(u / 0.4) * (1 - clamp((u - 2.0) / 0.5));
    r.card.scale.setScalar(cardOp < 0.02 ? 0.0001 : 1);
    (r.cardBody.material as MeshStandardMaterial).opacity = cardOp;

    // the modules this run needs light one after another, then pulse while training
    for (let m = 0; m < 8; m++) {
      const on = m < need ? clamp(alloc * need - m) * (1 - done) : 0;
      const pulse = 0.55 + 0.45 * Math.max(0, Math.sin(u * 3.2 - m * 0.7)) ** 2;
      const k = 0.08 + on * (0.5 + 0.9 * pulse * (train > 0 ? 1 : 0.6));
      c.setRGB(0.66 * k, 0.84 * k, 1.0 * k); r.strips.setColorAt(m, c);
      const g = on * (train > 0 ? 0.16 + 0.22 * pulse : 0.08);
      c.setRGB(0.45 * g, 0.7 * g, 1.0 * g); r.tops.setColorAt(m, c);
    }
    if (r.strips.instanceColor) r.strips.instanceColor.needsUpdate = true;
    if (r.tops.instanceColor) r.tops.instanceColor.needsUpdate = true;
    (r.sledGlow.material as SpriteMaterial).opacity = 0.22 * running * (need / 8);

    // the loss curve draws as the run trains
    r.curve.geometry.setDrawRange(0, Math.max(2, Math.floor(72 * train)));
    const curveOp = clamp(alloc * 2) * (1 - smooth(clamp((u - 12) / 1.5)));
    (r.curve.material as LineBasicMaterial).opacity = 0.9 * curveOp;
    (r.axis.material as LineBasicMaterial).opacity = 0.22 * curveOp;

    // the trained model lifts out and goes to the CPU servers
    const mo = done * (1 - smooth(clamp((u - 10.4) / 0.5)));
    v.lerpVectors(FROM, TO, carry); v.y += Math.sin(carry * Math.PI) * 0.45 + done * 0.1 * (1 - carry);
    r.model.position.copy(v); r.model.rotation.set(u * 0.6, u * 0.9, 0);
    (r.model.material as MeshBasicMaterial).opacity = mo; r.model.scale.setScalar(mo < 0.02 ? 0.0001 : 1);
    r.modelHalo.position.copy(v); (r.modelHalo.material as SpriteMaterial).opacity = mo * 0.85;

    // servers answer requests once the model is on them
    for (let i = 0; i < REQ; i++) {
      const w = ((u * 0.45 + i / REQ) % 1);
      const inbound = w < 0.5, k = inbound ? w * 2 : (w - 0.5) * 2;
      const zz = inbound ? 1.55 - k * 0.98 : 0.57 + k * 0.98;
      o.position.set(CPU.x + (i % 2 ? 0.18 : -0.18), 0.09 + (i % 2) * 0.19, zz); o.rotation.set(0, 0, 0);
      const op = serve * Math.sin(k * Math.PI);
      o.scale.setScalar(op < 0.03 ? 0.0001 : 1); o.updateMatrix(); r.req.setMatrixAt(i, o.matrix);
      c.setRGB((inbound ? 0.6 : 1.3) * op, (inbound ? 0.75 : 1.4) * op, (inbound ? 1.1 : 1.6) * op); r.req.setColorAt(i, c);
    }
    r.req.instanceMatrix.needsUpdate = true; if (r.req.instanceColor) r.req.instanceColor.needsUpdate = true;
    for (let j = 0; j < 6; j++) {
      const act = j % 3 === 1 ? (serve > 0.1 && Math.sin(u * 11 + j * 2) > 0 ? 1 : 0.18) : j % 3 === 2 ? 0.4 + 0.6 * serve : 0.75;
      if (j % 3 === 0) c.setRGB(0.55, 0.85, 1.6); else c.setRGB(0.6 * act, 1.0 * act, 2.0 * act);
      r.leds.setColorAt(j, c);
    }
    if (r.leds.instanceColor) r.leds.instanceColor.needsUpdate = true;

    // labels: the boilerplate while it drops, the two halves, and the meter while it runs
    RECIPES.forEach((_, k) => { v.set(SLED.x + 0.4, r.card.position.y + 0.05 + GY, SLED.z); place(k, v, k === ri ? cardOp * 0.95 : 0, 'l'); });
    const arrive = clamp((t - 0.8) / 1.2);
    v.set(SLED.x - 0.85, 0.05 + GY, SLED.z + 0.7); place(3, v, arrive * (0.55 + 0.45 * running), 'r', running > 0.5);
    v.set(CPU.x + 0.5, 0.42 + GY, CPU.z + 0.5); place(4, v, arrive * (0.55 + 0.45 * serve), 'l', serve > 0.5);
    v.set(SLED.x + 0.05, 1.08 + GY, SLED.z - 0.7); place(5, v, running * clamp((u - 3) / 0.8) * 0.9, 'c');
  });

  return (
    <group position={[0, GY, 0]}>
      <Plinth w={4.05} d={2.3} y={0} glow={0.2} />
      <primitive object={r.sled} />
      <primitive object={r.cpu} />
      <primitive object={r.card} />
      <primitive object={r.axis} />
      <primitive object={r.curve} />
      <primitive object={r.model} />
      <primitive object={r.modelHalo} />
      <primitive object={r.req} />
    </group>
  );
}

/* wide boxes frame the scene from the right; squarer (phone) boxes step back and centre it */
const WIDE = { pos: [3.4, 2.25, 5.0] as [number, number, number], target: [0.5, -0.04, 0.05] as [number, number, number] };
const NARROW = { pos: [3.6, 2.9, 6.3] as [number, number, number], target: [0.3, 0.16, 0.05] as [number, number, number] };
function FitRig() {
  const { size } = useThree();
  const f = size.width / Math.max(1, size.height) < 1.1 ? NARROW : WIDE;
  return <Rig pos={f.pos} target={f.target} sway={0.24} />;
}

/** Train on GPUs, serve on CPUs: a boilerplate run from drop-in to serving. */
export default function TrainServe({ mode = 'hero', className = '' }: { mode?: Mode; className?: string }) {
  return (
    <SceneCanvas mode={mode} className={className} camera={{ position: [3.4, 2.25, 5.0], fov: 30 }} fog={[7, 15]} envIntensity={0.8}
      label="A boilerplate drops into an accelerator sled, the modules it needs light up and train while a loss curve draws, then the trained model moves to two CPU servers that answer requests">
      <FitRig />
      <Studio keyLight={1.6} rim={1.35} />
      <Scene />
    </SceneCanvas>
  );
}
