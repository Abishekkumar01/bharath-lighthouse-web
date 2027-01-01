'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  AdditiveBlending, BoxGeometry, CanvasTexture, Color, Group, InstancedMesh, LineBasicMaterial, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D,
  PlaneGeometry, QuadraticBezierCurve3, ShaderMaterial, SRGBColorSpace, TubeGeometry, Vector3, Float32BufferAttribute,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SceneCanvas, Rig, useDrive, useLabels, seg, smooth } from './core';
import { flowMat, ICE, poolMat, rimMat } from './materials';
import { edges, mat, rbox } from './kit';

/* Motif (c): records being read and cited.
   Three stacks on a dark deck (files, circulars, scanned records): slate leaves with
   lit text, fanned a few degrees each and floating a hair apart. A reading light passes
   over each top leaf; the facts it finds lift off and settle as lines of one answer,
   and a thread stays from every line back to the stack it came from.
   One loop is ~11 s and repeats while the scene is on screen. */

const PILES = [
  { k: 'Files', x: -1.6, n: 14, rot: -0.05 },
  { k: 'Circulars', x: 0, n: 10, rot: 0.04 },
  { k: 'Scanned records', x: 1.6, n: 12, rot: -0.02 },
];
const SH = { w: 0.92, h: 0.012, d: 1.22 };
const PITCH = 0.024, PAD = 0.035; // leaves float a hair apart, on a pad
const CARD = new Vector3(0, 1.62, 0.9);
const LOOP = 11;

function paperTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 340;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0b111b'; g.fillRect(0, 0, 256, 340);
  g.fillStyle = '#a9d6ff';
  g.globalAlpha = 0.9; g.fillRect(22, 24, 120, 10); g.globalAlpha = 0.45; g.fillRect(176, 24, 58, 10);
  for (let i = 0; i < 15; i++) { const w = 150 + ((i * 53) % 60); g.globalAlpha = i % 4 === 1 ? 0.5 : 0.24; g.fillRect(22, 58 + i * 17, i % 5 === 4 ? w * 0.6 : w, 5); }
  g.globalAlpha = 0.5; g.strokeStyle = '#3d8bff'; g.lineWidth = 2; g.beginPath(); g.roundRect(170, 292, 62, 28, 6); g.stroke();
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function Desk() {
  const drive = useDrive();
  const root = useRef<Group>(null);
  const place = useLabels(useMemo(() => [...PILES.map((p) => p.k), 'One answer, every line cited'], []), 's3-l-tag');

  const r = useMemo(() => {
    const total = PILES.reduce((s, p) => s + p.n, 0);
    // printed face on top, plain paper edges on the sides (box faces: +x, -x, +y, -y, +z, -z)
    const ptex = paperTexture();
    const face = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.45, metalness: 0.3, map: ptex, emissive: '#ffffff', emissiveMap: ptex, emissiveIntensity: 0.75 });
    const edge = new MeshStandardMaterial({ color: '#1c2534', roughness: 0.34, metalness: 0.85 });
    const mats = [edge, edge, face, edge, edge, edge];
    const sheets = new InstancedMesh(new BoxGeometry(1, 1, 1), mats, total);
    // lifted top sheet per pile (moves while being read)
    const tops = new InstancedMesh(new BoxGeometry(1, 1, 1), mats, PILES.length);
    // reading light: a bright bar and a soft wash
    const bar = new Mesh(new PlaneGeometry(SH.w * 1.08, 0.03), new MeshBasicMaterial({ color: '#dff0ff', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, toneMapped: false }));
    bar.rotation.x = -Math.PI / 2;
    const wash = new Mesh(new PlaneGeometry(SH.w * 1.1, 0.4), new MeshBasicMaterial({ color: '#3d8bff', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }));
    wash.rotation.x = -Math.PI / 2;
    // facts: small lit chips that travel to the answer
    const chips = new InstancedMesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ color: '#ffffff', transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false, side: 2 }), PILES.length * 3);
    // the answer card: glass with a rim, typed lines, three citation chips
    const card = new Group(); card.position.copy(CARD); card.lookAt(0, 3.2, 5.4);
    const glass = new Mesh(new PlaneGeometry(1.75, 1.0), new MeshBasicMaterial({ color: '#070b12', transparent: true, opacity: 0, side: 2 }));
    const rim = new Mesh(new PlaneGeometry(1.75, 1.0), rimMat(1.75 / 1.0)); rim.position.z = 0.002;
    const lines = new InstancedMesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, toneMapped: false }), 7);
    lines.position.z = 0.004; glass.renderOrder = 1; rim.renderOrder = 2; lines.renderOrder = 3;
    card.add(glass, rim, lines);
    // threads from each pile to its line on the card
    const curves = PILES.map((p, i) => {
      const a = new Vector3(p.x, PAD + p.n * PITCH + 0.06, -0.1);
      const b = new Vector3(-0.55 + i * 0.02, 1.78 - i * 0.2, 0.9);
      return new QuadraticBezierCurve3(a, new Vector3((a.x + b.x) / 2, 1.9 - i * 0.12, 0.3), b);
    });
    const geos = curves.map((cv, i) => {
      const g = new TubeGeometry(cv, 48, 0.006, 5, false); const uv = g.getAttribute('uv'); const n = uv.count;
      const aU = new Float32Array(n), aI = new Float32Array(n).fill(i); for (let j = 0; j < n; j++) aU[j] = uv.getX(j);
      g.setAttribute('aU', new Float32BufferAttribute(aU, 1)); g.setAttribute('aI', new Float32BufferAttribute(aI, 1)); g.deleteAttribute('normal'); g.deleteAttribute('uv');
      return g;
    });
    const threads = new Mesh(mergeGeometries(geos)!, flowMat(PILES.length)); threads.frustumCulled = false;
    const pool = new Mesh(new PlaneGeometry(7, 5), poolMat(undefined, 0.1)); pool.rotation.x = -Math.PI / 2; pool.position.y = -0.11;
    const deck = new Group();
    const dk = new Mesh(rbox(5.1, 0.09, 2.1, 0.04), new MeshStandardMaterial({ color: '#05080d', metalness: 0.3, roughness: 0.7 })); dk.position.y = -0.045;
    const dkRim = edges(rbox(5.104, 0.094, 2.104, 0.04, 1), '#a9d6ff', 0.32, 40); dkRim.position.y = -0.045;
    deck.add(dk, dkRim);
    // a pad under each stack, with a lit rim that brightens while the stack is read
    const pads = new Group();
    const padRims = PILES.map((p) => {
      const g = rbox(SH.w + 0.2, PAD, SH.d + 0.2, 0.03);
      const m = new Mesh(g, mat.graphite('#111723')); m.position.set(p.x, PAD / 2, 0); pads.add(m);
      const e = edges(rbox(SH.w + 0.205, PAD + 0.004, SH.d + 0.205, 0.03, 1), '#a9d6ff', 0.3, 40); e.position.copy(m.position); pads.add(e);
      return e;
    });
    return { total, sheets, tops, bar, wash, chips, card, glass, rim, lines, curves, threads, pool, pads, padRims, deck };
  }, []);

  const o = useMemo(() => new Object3D(), []);
  const c = useMemo(() => new Color(), []);
  const v = useMemo(() => new Vector3(), []);

  // static piles: set once
  useMemo(() => {
    let k = 0;
    PILES.forEach((p, pi) => {
      for (let i = 0; i < p.n; i++) {
        const j = Math.sin(i * 12.9898 + pi * 4.1) * 0.5;
        o.position.set(p.x + j * 0.012, PAD + SH.h / 2 + i * PITCH, j * 0.015);
        o.rotation.set(0, p.rot + (i - p.n / 2) * 0.03 * (pi === 1 ? -1 : 1), 0); o.scale.set(SH.w, SH.h, SH.d); o.updateMatrix();
        r.sheets.setMatrixAt(k, o.matrix);
        const s = 0.55 + 0.45 * (i / p.n); c.setRGB(s, s, s); r.sheets.setColorAt(k, c); k++;
      }
    });
    r.sheets.instanceMatrix.needsUpdate = true;
  }, [r, o, c]);

  useFrame(() => {
    const t = drive.t, L = (drive.intro % LOOP) / LOOP; // 0..1 per loop
    const intro = smooth(seg(drive.intro, 0, 1.2));
    const fadeOut = 1 - smooth(seg(L, 0.92, 1));
    // each pile read in turn over [0.06, 0.52]
    let barOn = 0;
    PILES.forEach((p, i) => {
      const a0 = 0.06 + i * 0.15, a1 = a0 + 0.13;
      const k = seg(L, a0, a1);
      const lift = smooth(seg(L, a0 - 0.03, a0 + 0.02)) * (1 - smooth(seg(L, a1, a1 + 0.05)));
      const y = PAD + SH.h / 2 + p.n * PITCH + lift * 0.2;
      const topRot = p.rot + (p.n / 2) * 0.03 * (i === 1 ? -1 : 1);
      o.position.set(p.x, y, 0); o.rotation.set(-lift * 0.12, topRot, 0); o.scale.set(SH.w, SH.h, SH.d); o.updateMatrix(); r.tops.setMatrixAt(i, o.matrix);
      c.setRGB(1.1 + lift * 0.9, 1.1 + lift * 0.9, 1.1 + lift * 0.9); r.tops.setColorAt(i, c);
      (r.padRims[i].material as LineBasicMaterial).opacity = 0.22 + 0.6 * lift;
      if (k > 0 && k < 1) {
        barOn = 1;
        const z = -SH.d / 2 + k * SH.d;
        r.bar.position.set(p.x, y + SH.h + 0.006, z); r.wash.position.set(p.x, y + SH.h + 0.004, z - 0.15);
        r.bar.rotation.set(-Math.PI / 2 - lift * 0.12, 0, -topRot);
        r.wash.rotation.copy(r.bar.rotation);
      }
      // three facts per pile lift off and fly to the card
      for (let f = 0; f < 3; f++) {
        const s0 = a0 + 0.03 + f * 0.03, s1 = s0 + 0.14;
        const u = smooth(seg(L, s0, s1));
        const born = seg(L, s0 - 0.01, s0 + 0.01);
        const cv = r.curves[i];
        cv.getPoint(u, v);
        const settle = 1 - smooth(seg(L, s1, s1 + 0.04));
        o.position.copy(v); o.position.y += Math.sin(u * Math.PI) * 0.1;
        o.rotation.set(-Math.PI / 2 * (1 - u), 0, 0);
        const sc = born * settle * fadeOut;
        o.scale.set(0.24 * sc + 0.0001, 0.05 * sc + 0.0001, 1); o.updateMatrix(); r.chips.setMatrixAt(i * 3 + f, o.matrix);
        c.copy(ICE).multiplyScalar(0.9); r.chips.setColorAt(i * 3 + f, c);
      }
    });
    (r.bar.material as MeshBasicMaterial).opacity = barOn * 0.95;
    (r.wash.material as MeshBasicMaterial).opacity = barOn * 0.32;

    // the answer card fades in, its lines type themselves as facts arrive
    const cardK = smooth(seg(L, 0.1, 0.22)) * fadeOut * intro;
    (r.glass.material as MeshBasicMaterial).opacity = cardK * 0.9;
    const ru = (r.rim.material as ShaderMaterial).uniforms; ru.uO.value = cardK; ru.uA.value = 0.6 + 0.4 * smooth(seg(L, 0.55, 0.65)); ru.uPass.value = 0.05;
    const rows = [
      { y: 0.36, w: 1.2, at: 0.2, h: 0.05, cite: -1 },
      { y: 0.2, w: 1.4, at: 0.26, h: 0.03, cite: 0 },
      { y: 0.08, w: 1.25, at: 0.38, h: 0.03, cite: -1 },
      { y: -0.04, w: 1.35, at: 0.41, h: 0.03, cite: 1 },
      { y: -0.16, w: 0.9, at: 0.56, h: 0.03, cite: 2 },
      { y: -0.36, w: 0.34, at: 0.66, h: 0.07, cite: 9 },
      { y: -0.36, w: 0.34, at: 0.7, h: 0.07, cite: 9 },
    ];
    rows.forEach((rw, i) => {
      const k = smooth(seg(L, rw.at, rw.at + 0.08)) * fadeOut;
      const x0 = i === 6 ? -0.36 : -0.8;
      o.position.set(x0 + (rw.w * k) / 2, rw.y, 0); o.rotation.set(0, 0, 0); o.scale.set(Math.max(0.0001, rw.w * k), rw.h, 1); o.updateMatrix();
      r.lines.setMatrixAt(i, o.matrix);
      const bright = rw.cite >= 0 && rw.cite < 9 ? 0.75 : rw.cite === 9 ? 0.45 : 0.95;
      c.copy(ICE).multiplyScalar(bright * cardK); r.lines.setColorAt(i, c);
    });
    const tu = (r.threads.material as ShaderMaterial).uniforms;
    PILES.forEach((_, i) => { tu.uReveal.value[i] = smooth(seg(L, 0.2 + i * 0.15, 0.34 + i * 0.15)) * fadeOut; });
    tu.uT.value = t; tu.uLive.value = smooth(seg(L, 0.66, 0.72)) * fadeOut; tu.uO.value = intro;

    for (const m of [r.tops, r.chips, r.lines]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    if (r.sheets.instanceColor) r.sheets.instanceColor.needsUpdate = true;

    if (root.current) {
      root.current.rotation.y = Math.sin(t * 0.1) * 0.06;
      root.current.updateMatrixWorld();
      PILES.forEach((p, i) => { v.set(p.x, -0.02, SH.d / 2 + 0.3).applyMatrix4(root.current!.matrixWorld); place(i, v, intro * 0.9, 'c', seg(L, 0.06 + i * 0.15, 0.19 + i * 0.15) > 0 && seg(L, 0.06 + i * 0.15, 0.19 + i * 0.15) < 1); });
      v.set(CARD.x, CARD.y + 0.7, CARD.z).applyMatrix4(root.current.matrixWorld); place(3, v, cardK * smooth(seg(L, 0.66, 0.74)), 'c', true);
    }
  });

  return (
    <group ref={root}>
      <primitive object={r.pool} />
      <primitive object={r.deck} />
      <primitive object={r.pads} />
      <primitive object={r.sheets} />
      <primitive object={r.tops} />
      <primitive object={r.wash} />
      <primitive object={r.bar} />
      <primitive object={r.chips} />
      <primitive object={r.threads} />
      <primitive object={r.card} />
    </group>
  );
}

/** Records read and cited: the Document Intelligence hero. Loops on its own clock. */
export default function Records({ className = '' }: { className?: string }) {
  return (
    <SceneCanvas mode="enter" className={className} camera={{ position: [0.4, 3.4, 5.6], fov: 34 }} fog={[6, 13]} envIntensity={0.5}
      label="Three piles of records are read in turn; the facts found lift off and form one answer, with a thread from every line back to its source">
      <Rig pos={[0.4, 3.5, 5.8]} target={[0, 0.5, 0.2]} sway={0.25} />
      <hemisphereLight args={['#c9ddff', '#05070a', 0.6]} />
      <directionalLight position={[-3, 6, 4]} intensity={1.1} color="#eef5ff" />
      <pointLight position={[2.5, 1.5, 2]} intensity={4} distance={7} color="#3d8bff" />
      <Desk />
    </SceneCanvas>
  );
}
