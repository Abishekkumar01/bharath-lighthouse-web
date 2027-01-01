'use client';
import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  BoxGeometry, CylinderGeometry, Group, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, MeshStandardMaterial, TorusGeometry, Vector3,
} from 'three';
import { SceneCanvas, useDrive, useLabels, clamp, smooth } from './core';
import { Plinth, Studio, edges, mat, rbox } from './kit';
import { buildServers, buildSled, lineGeo, setServers, setSled, type Sled } from './parts';

/* How renting works, as one production line: seven stations on a long plinth, read left to right.
   The camera dollies along as the reader scrolls (same mapping as components/cloud/HowStory:
   x = min(6.999, p × 7.4), station = floor(x)). Each station plays its own small mechanism, a glass
   boundary closes around everything after the catalogue, and a light rail along the front shows how far
   the work has come. The readouts and copy stay in the DOM beside it. */

export const HOW_TITLES = ['Pick a boilerplate', 'Bring your data', 'Choose compute', 'Train with live metrics', 'Evaluate before release', 'Deploy or download', 'Pay for the hours used'];
const GAP = 1.3;
const X = (i: number) => (i - 3) * GAP;
const SCORES = [0.86, 0.94, 0.9, 0.97]; // the illustrative scorecard shown in the readout below
const GY = -0.25;
const BOUND_X0 = X(1) - 0.66, BOUND_X1 = X(6) + 0.66, BOUND_D = 1.36, BOUND_H = 1.02;

function Line7() {
  const drive = useDrive();
  const { camera, size } = useThree();
  const place = useLabels(useMemo(() => [...HOW_TITLES, 'Sovereign boundary, in India'], []), 's3-l-tag s3-l-how');
  const act = useRef<number[]>(HOW_TITLES.map(() => 0));
  const look = useMemo(() => new Vector3(X(0), 0.2, 0), []);
  const v = useMemo(() => new Vector3(), []);
  const bound = useRef(0), rail = useRef(0), meter = useRef([0, 0, 0]);

  const r = useMemo(() => {
    const root = new Group();
    // a round pad under each station, its rim lit while the station works
    const padGeo = new CylinderGeometry(0.52, 0.55, 0.035, 48);
    const rimGeo = new TorusGeometry(0.535, 0.007, 6, 64); rimGeo.rotateX(Math.PI / 2);
    const rims: MeshBasicMaterial[] = [];
    const st: Group[] = HOW_TITLES.map((_, i) => {
      const g = new Group(); g.position.set(X(i), 0, 0);
      const pad = new Mesh(padGeo, mat.dark('#121823')); pad.position.y = 0.017;
      const rm = mat.glow('#a9d6ff', 0.15); rims.push(rm);
      const rim = new Mesh(rimGeo, rm); rim.position.y = 0.036;
      g.add(pad, rim); root.add(g);
      return g;
    });

    // 0 · pick: three recipe cards in a stand; the chosen one lifts out
    const cards: Mesh[] = [];
    const cardGeo = rbox(0.34, 0.46, 0.025, 0.02);
    const stand = new Mesh(rbox(0.86, 0.06, 0.22, 0.02), mat.graphite()); stand.position.y = 0.065; st[0].add(stand);
    for (let k = 0; k < 3; k++) {
      const c = new Mesh(cardGeo, mat.graphite(k === 1 ? '#22324a' : '#1a2230'));
      c.position.set((k - 1) * 0.28, 0.3, (k - 1) * -0.02); c.rotation.set(-0.12, (1 - k) * 0.14, 0);
      for (let l = 0; l < 3; l++) { const ln = new Mesh(new BoxGeometry(l === 0 ? 0.22 : 0.16 - l * 0.02, 0.012, 0.002), mat.glow('#a9d6ff', k === 1 ? 0.75 : 0.25)); ln.position.set(-0.03 + (l ? -0.03 : 0), 0.12 - l * 0.06, 0.014); c.add(ln); }
      const ed = edges(cardGeo, '#a9d6ff', k === 1 ? 0.5 : 0.14); c.add(ed);
      cards.push(c); st[0].add(c);
    }

    // 1 · data: pages drop into an encrypted workspace (a glass case with a lock)
    const caseGeo = rbox(0.66, 0.42, 0.52, 0.03);
    const box = new Mesh(caseGeo, mat.glass('#8fbaff', 0.09)); box.position.y = 0.25;
    const boxEdge = edges(caseGeo, '#a9d6ff', 0.4); boxEdge.position.y = 0.25;
    const lockBody = new Mesh(rbox(0.1, 0.08, 0.03, 0.01), mat.alu()); lockBody.position.set(0, 0.22, 0.275);
    const shackle = new Mesh(new TorusGeometry(0.032, 0.008, 8, 24, Math.PI), mat.alu()); shackle.position.set(0, 0.26, 0.275);
    const lockLed = new Mesh(new BoxGeometry(0.02, 0.012, 0.004), mat.glow('#ffd9a8', 0)); lockLed.position.set(0, 0.215, 0.292);
    st[1].add(box, boxEdge, lockBody, shackle, lockLed);
    const pages: Mesh[] = [0, 1, 2].map((k) => { const pg = new Mesh(rbox(0.3, 0.012, 0.38, 0.004), new MeshStandardMaterial({ color: '#dfe7f2', metalness: 0.1, roughness: 0.6 })); st[1].add(pg); pg.userData.k = k; return pg; });

    // 2 · compute: four sizes on a tray (CPU servers, one GPU, a node, a cluster); a light settles on one
    const tray = new Mesh(rbox(1.0, 0.04, 0.5, 0.02), mat.graphite()); tray.position.y = 0.055; st[2].add(tray);
    const cpu = buildServers(2, 0.2, 0.26, 0.07); cpu.group.position.set(-0.36, 0.075, 0); st[2].add(cpu.group);
    const gpu1 = buildSled(1, 1, 0.22, 0.28, 6); gpu1.group.position.set(-0.12, 0.075, 0); gpu1.group.scale.setScalar(0.8); st[2].add(gpu1.group);
    const node = buildSled(2, 2, 0.2, 0.24, 5); node.group.position.set(0.14, 0.075, 0); node.group.scale.setScalar(0.5); st[2].add(node.group);
    const clA = buildSled(2, 2, 0.2, 0.24, 5), clB = buildSled(2, 2, 0.2, 0.24, 5);
    clA.group.position.set(0.38, 0.075, 0); clB.group.position.set(0.38, 0.075 + 0.16, 0); clA.group.scale.setScalar(0.42); clB.group.scale.setScalar(0.42);
    st[2].add(clA.group, clB.group);
    const pick = new Mesh(rbox(0.22, 0.004, 0.34, 0.01), mat.glow('#3d8bff', 0)); pick.position.y = 0.078; st[2].add(pick);
    const sizes: Sled[] = [gpu1, node, clA, clB];

    // 3 · train: a sled at full work, the loss curve drawing on a glass sheet behind it
    const sled = buildSled(4, 2, 0.2, 0.26, 6); sled.group.position.set(0, 0.04, 0.08); st[3].add(sled.group);
    const sheet = new Mesh(rbox(0.9, 0.5, 0.01, 0.02), mat.glass('#8fbaff', 0.06)); sheet.position.set(0, 0.62, -0.26); st[3].add(sheet);
    const sheetEdge = edges(rbox(0.9, 0.5, 0.01, 0.02), '#a9d6ff', 0.22); sheetEdge.position.copy(sheet.position); st[3].add(sheetEdge);
    const N = 48, pts: Vector3[] = [];
    for (let k = 0; k < N; k++) { const u = k / (N - 1); pts.push(new Vector3(-0.38 + u * 0.76, 0.42 + 0.36 * Math.exp(-u * 3.4) + 0.01 * Math.sin(u * 40) * (1 - u), -0.25)); }
    const curve = new Line(lineGeo(pts), new LineBasicMaterial({ color: '#cfe6ff', transparent: true, opacity: 0.95 })); st[3].add(curve);
    const axis = new Line(lineGeo([new Vector3(-0.4, 0.8, -0.25), new Vector3(-0.4, 0.4, -0.25), new Vector3(0.4, 0.4, -0.25)]), new LineBasicMaterial({ color: '#a9d6ff', transparent: true, opacity: 0.3 })); st[3].add(axis);
    const head = new Mesh(new BoxGeometry(0.025, 0.025, 0.025), mat.glow('#ffffff', 0.9)); st[3].add(head);

    // 4 · evaluate: four score columns rising, each closing with a check light
    const bars: Mesh[] = [], checks: MeshBasicMaterial[] = [];
    const base4 = new Mesh(rbox(0.78, 0.05, 0.3, 0.02), mat.graphite()); base4.position.y = 0.06; st[4].add(base4);
    SCORES.forEach((_, k) => {
      const x = -0.27 + k * 0.18;
      const track = new Mesh(rbox(0.09, 0.62, 0.09, 0.015), mat.glass('#8fbaff', 0.05)); track.position.set(x, 0.4, 0); st[4].add(track);
      const b = new Mesh(new BoxGeometry(0.07, 1, 0.07), mat.glow('#3d8bff', 0.55)); b.position.set(x, 0.09, 0); b.scale.y = 0.001; st[4].add(b); bars.push(b);
      const cm = mat.glow('#9fe8c4', 0); checks.push(cm);
      const ck = new Mesh(new BoxGeometry(0.06, 0.012, 0.012), cm); ck.position.set(x, 0.1, 0.16); st[4].add(ck);
    });

    // 5 · deploy: the model on a pedestal inside a live endpoint ring; a copy leaves as a download
    const ped = new Mesh(new CylinderGeometry(0.18, 0.22, 0.2, 40), mat.graphite()); ped.position.y = 0.135; st[5].add(ped);
    const tokGeo = rbox(0.2, 0.2, 0.2, 0.04);
    const token = new Mesh(tokGeo, new MeshStandardMaterial({ color: '#2a4a7a', emissive: '#3d8bff', emissiveIntensity: 0.5, metalness: 0.5, roughness: 0.3 })); token.position.y = 0.38; st[5].add(token);
    token.add(edges(tokGeo, '#cfe6ff', 0.6));
    const ringGeo = new TorusGeometry(0.3, 0.008, 8, 64); ringGeo.rotateX(Math.PI / 2);
    const ringM = mat.glow('#a9d6ff', 0.3); const ring = new Mesh(ringGeo, ringM); ring.position.y = 0.38; st[5].add(ring);
    const copyM = new MeshStandardMaterial({ color: '#2a4a7a', emissive: '#3d8bff', emissiveIntensity: 0.4, metalness: 0.5, roughness: 0.3, transparent: true, opacity: 0 });
    const copy = new Mesh(tokGeo, copyM); copy.scale.setScalar(0.6); st[5].add(copy);

    // 6 · pay: an itemised meter (compute, storage, serving) filling on a tilted panel
    const panel = new Mesh(rbox(0.82, 0.04, 0.52, 0.03), mat.graphite('#1a2130')); panel.position.set(0, 0.24, 0.02); panel.rotation.x = 0.55; st[6].add(panel);
    const leg = new Mesh(rbox(0.5, 0.2, 0.1, 0.02), mat.dark()); leg.position.set(0, 0.12, -0.1); st[6].add(leg);
    const fills: Mesh[] = [];
    for (let k = 0; k < 3; k++) {
      const z = -0.14 + k * 0.14;
      const tr = new Mesh(rbox(0.66, 0.012, 0.07, 0.01), mat.dark('#0b0f16')); tr.position.set(0, 0.026, z); panel.add(tr);
      const f = new Mesh(new BoxGeometry(1, 0.01, 0.05), mat.glow(k === 0 ? '#3d8bff' : k === 1 ? '#a9d6ff' : '#ffd9a8', 0.7)); f.position.set(-0.32, 0.034, z); f.scale.x = 0.001; panel.add(f); fills.push(f);
    }

    // the boundary: glass walls around stations two to seven, rising once data arrives
    const bw = BOUND_X1 - BOUND_X0, bx = (BOUND_X0 + BOUND_X1) / 2;
    const bGeo = new BoxGeometry(bw, BOUND_H, BOUND_D); bGeo.translate(0, BOUND_H / 2, 0);
    const bShell = new Mesh(bGeo, mat.glass('#8fbaff', 0.05)); bShell.position.set(bx, 0.05, 0);
    const bEdge = edges(bGeo, '#a9d6ff', 0.32); bEdge.position.copy(bShell.position);
    const bound = new Group(); bound.add(bShell, bEdge); root.add(bound);

    // the progress rail along the front edge
    const railBase = new Mesh(new BoxGeometry(X(6) - X(0), 0.006, 0.012), mat.glow('#a9d6ff', 0.1)); railBase.position.set(0, 0.1, 0.92); root.add(railBase);
    const railLit = new Mesh(new BoxGeometry(1, 0.008, 0.016), mat.glow('#cfe6ff', 0.85)); railLit.position.set(X(0), 0.1, 0.92); root.add(railLit);
    const dots = HOW_TITLES.map((_, i) => { const d = new Mesh(new BoxGeometry(0.03, 0.03, 0.03), mat.glow('#cfe6ff', 0.2)); d.position.set(X(i), 0.1, 0.92); root.add(d); return d; });

    return { root, st, rims, cards, lockLed, pages, cpu, sizes, pick, sled, curve, head, pts, bars, checks, token, ring, ringM, copy, copyM, fills, bound, railLit, dots };
  }, []);

  useFrame(() => {
    const t = drive.t, dt = drive.dt;
    const xr = Math.min(6.999, drive.raw * 7.4), step = Math.floor(xr), local = xr - step; // in step with the DOM
    const xs = Math.min(6.999, drive.p * 7.4); // smoothed, for the camera
    const k = 1 - Math.exp(-dt * 4);
    HOW_TITLES.forEach((_, i) => { act.current[i] += ((i === step ? 1 : 0) - act.current[i]) * k; });
    const a = act.current;
    // each station keeps the state it reached: done stations stay finished, later ones wait
    const done = (i: number) => (i < step ? 1 : i === step ? smooth(clamp(local * 1.6)) : 0);
    r.rims.forEach((m, i) => { m.opacity = 0.12 + (i < step ? 0.22 : 0) + a[i] * (0.55 + 0.25 * Math.sin(t * 3)); });

    // 0 · the chosen card lifts and turns to face us
    const c0 = done(0);
    r.cards.forEach((c, j) => { if (j === 1) { c.position.y = 0.3 + 0.2 * c0; c.position.z = 0.1 * c0; c.rotation.x = -0.12 + 0.1 * c0; } else c.position.y = 0.3 - 0.03 * c0; });
    // 1 · pages drop into the case, one after another, and the lock lights
    const d1 = done(1);
    r.pages.forEach((pg) => { const j = pg.userData.k as number; const f = smooth(clamp(d1 * 3 - j)); pg.position.set(-0.55 * (1 - f), 0.86 - 0.66 * f + j * 0.025, 0.04 * j); pg.rotation.z = 0.5 * (1 - f); pg.visible = f > 0.002; });
    (r.lockLed.material as MeshBasicMaterial).opacity = d1 > 0.95 ? 0.9 : 0.15;
    // 2 · the light scans the four sizes and settles on one GPU (as the readout shows)
    const scan = step === 2 ? (local < 0.55 ? Math.floor(local * 11) % 4 : 1) : step > 2 ? 1 : -1;
    const at = [-0.36, -0.12, 0.14, 0.38];
    if (scan >= 0) r.pick.position.x += (at[scan] - r.pick.position.x) * (1 - Math.exp(-dt * 12));
    (r.pick.material as MeshBasicMaterial).opacity = scan >= 0 ? 0.55 : 0;
    setServers(r.cpu, scan === 0 ? 1 : 0.1, t);
    r.sizes.forEach((s, j) => setSled(s, () => (scan === (j === 3 ? 3 : j + 1) ? 1 : 0.05), t + j));
    // 3 · training: the sled works, the loss curve draws
    const d3 = done(3);
    setSled(r.sled, () => (step === 3 ? 1 : step > 3 ? 0.25 : 0), t);
    const n = Math.max(2, Math.round(d3 * r.pts.length));
    r.curve.geometry.setDrawRange(0, n);
    r.head.position.copy(r.pts[n - 1]); (r.head.material as MeshBasicMaterial).opacity = step === 3 ? 0.9 : 0;
    // 4 · scores rise, checks light as each lands
    const d4 = done(4);
    r.bars.forEach((b, j) => { const f = smooth(clamp(d4 * 1.6 - j * 0.18)); const h = SCORES[j] * 0.6 * f; b.scale.y = Math.max(0.001, h); b.position.y = 0.09 + h / 2; r.checks[j].opacity = f > 0.98 ? 0.95 : 0.08; });
    // 5 · the model sits in a live ring; a copy leaves as the download
    const d5 = done(5);
    r.token.rotation.y = t * 0.5; r.token.position.y = 0.38 + 0.03 * Math.sin(t * 1.6);
    r.ringM.opacity = 0.12 + d5 * (0.5 + 0.3 * Math.sin(t * 3.4)); r.ring.scale.setScalar(1 + 0.04 * Math.sin(t * 3.4) * d5);
    const cu = (t * 0.45) % 1;
    r.copy.position.set(0.15 + cu * 0.55, 0.38 - cu * 0.2, 0.1 + cu * 0.35); r.copy.rotation.y = t * 0.5;
    r.copyM.opacity = d5 > 0.5 && step >= 5 ? Math.sin(cu * Math.PI) * 0.9 : 0;
    // 6 · the meter fills, line by line, and keeps ticking on the current step
    const d6 = done(6);
    const want = [0.78, 0.36, 0.52].map((w, j) => w * smooth(clamp(d6 * 1.5 - j * 0.2)));
    r.fills.forEach((f, j) => { meter.current[j] += (want[j] - meter.current[j]) * k; const w = Math.max(0.001, meter.current[j] * 0.64); f.scale.x = w; f.position.x = -0.32 + w / 2; });

    // the boundary closes once the data is in; the rail lights up to the current station
    bound.current += ((step >= 1 ? 1 : 0) - bound.current) * (1 - Math.exp(-dt * 2.4));
    r.bound.scale.y = Math.max(0.001, bound.current);
    rail.current += (xr - rail.current) * k;
    const railLen = Math.max(0.001, Math.min(6, rail.current) * GAP);
    r.railLit.scale.x = railLen; r.railLit.position.x = X(0) + railLen / 2;
    r.dots.forEach((d, i) => { (d.material as MeshBasicMaterial).opacity = i <= step ? 0.95 : 0.2; });

    // the camera dollies along the line, a step behind the reader so the next station is in view
    const narrow = size.width / Math.max(1, size.height) < 1.3;
    // it stands a little behind and looks forward along the line, so the stations still to come recede into view
    const fx = Math.min(X(clamp(xs - 0.2, 0, 6)) + (narrow ? 0.2 : 0.6), X(6) - 0.05);
    look.x += (fx - look.x) * (1 - Math.exp(-dt * 3));
    look.y = 0.18; look.z = 0;
    const back = narrow ? 1.4 : 1;
    camera.position.set(look.x - 0.85 * back + drive.px * 0.18, 1.95 * back - drive.py * 0.1, 4.0 * back);
    camera.lookAt(look);

    // station names along the front; the working one is lit, done ones stay readable, later ones fade
    HOW_TITLES.forEach((_, i) => {
      v.set(X(i), 0.02 + GY, 0.62);
      const dist = Math.abs(X(i) - look.x);
      const o = (i === step ? 1 : i < step ? 0.6 : 0.45) * clamp(1.5 - dist / (narrow ? 1.5 : 2.3));
      place(i, v, o, 'c', i === step);
    });
    v.set(Math.max(BOUND_X0 + 0.1, Math.min(look.x - 0.5, BOUND_X1 - 1.6)), 0.05 + BOUND_H * bound.current + 0.1 + GY, -BOUND_D / 2);
    place(7, v, 0.85 * bound.current, 'l');
  });

  return (
    <group position={[0, GY, 0]}>
      <Plinth w={X(6) - X(0) + 1.7} d={2.2} y={0} glow={0.16} />
      <primitive object={r.root} />
    </group>
  );
}

/** The seven-step rental line, pinned: put it inside an element marked data-pin. */
export default function HowLine({ className = '' }: { className?: string }) {
  return (
    <SceneCanvas mode="pin" className={className} camera={{ position: [X(0) - 0.25, 1.95, 4.0], fov: 30 }} fog={[6, 14]} envIntensity={0.8}
      label="A production line in seven stations: pick a boilerplate, bring your data into an encrypted workspace, choose compute, train with live metrics, evaluate, deploy or download, and pay for the hours used, inside a sovereign boundary">
      <Studio keyLight={1.6} rim={1.3} />
      <Line7 />
    </SceneCanvas>
  );
}
