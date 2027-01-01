'use client';
import { useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, Color, CylinderGeometry, EdgesGeometry, Float32BufferAttribute, Group, InstancedMesh,
  LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, Sprite, SpriteMaterial, Vector3,
} from 'three';
import { SceneCanvas, Rig, useDrive, useLabels, seg, smooth, ease, clamp, type Mode } from './core';
import { haloTexture, ICE, poolMat, rimMat } from './materials';

/* Motif (a): the six-layer governance stack.
   Knowledge & data at the bottom, the department's own models, rules & context,
   applications, the officer's workspace on top, and a sovereign boundary closing
   around all of it. A question then travels down through the layers and comes
   back up with its sources.
   Timeline (a: 0..1) matches the Architecture chapter's captions:
   layer b lands over [0.05 + 0.13b, 0.14 + 0.13b], boundary 0.72–0.86, question from 0.86. */

const W = 3.0, D = 2.0, H = 0.08, S = 0.56;
const LAYERS = ['Layer 05 · Knowledge & data', 'Layer 04 · Neural AI core', 'Layer 03 · Orchestration & intelligence', 'Layer 02 · Application & experience', 'Layer 01 · User & access'];
const BOUND = 'Layer 06 · Sovereignty, security & governance';
/* the hero tells the same stack in plain words: what each tier is, bottom to top */
const HERO_TIERS = ['Acts, rules and records', 'The department’s own models', 'Roles, powers and approvals', 'Drafts, answers and insights', 'Officers decide'];
const HERO_EXTRA = ['Sovereign boundary, in India', 'Records in', 'An answer, with its sources'];
const TOKENS = 5, T_LEN = 8.5;
const STAGES = [0.05, 0.18, 0.31, 0.44, 0.57, 0.72];
/* pinned chapter on a phone: the stack centred in its box (module constants: Rig keeps them by reference) */
const PIN_POS_S: [number, number, number] = [5.8, 3.8, 7.2];
const PIN_TGT_S: [number, number, number] = [0, 0.12, 0];

type Part = { layer: number; x: number; z: number; sx: number; sy: number; sz: number; lit?: boolean; kind: 'box' | 'cyl' };
function buildParts(): Part[] {
  const p: Part[] = [];
  // 05 knowledge: rows of records, like files laid out
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) p.push({ layer: 0, kind: 'box', x: -1.08 + c * 0.43, z: -0.6 + r * 0.4, sx: 0.32, sy: 0.035 + ((r * 7 + c * 3) % 5) * 0.012, sz: 0.11 });
  // 04 models: a grid of small department models, three of them live
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) p.push({ layer: 1, kind: 'box', x: -0.62 + c * 0.62, z: -0.42 + r * 0.42, sx: 0.24, sy: 0.2, sz: 0.24, lit: (r * 3 + c) % 4 === 1 });
  // 03 rules & context: a ring of checks around one engine
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; p.push({ layer: 2, kind: 'cyl', x: Math.cos(a) * 0.66, z: Math.sin(a) * 0.5, sx: 0.07, sy: 0.07, sz: 0.07 }); }
  p.push({ layer: 2, kind: 'cyl', x: 0, z: 0, sx: 0.15, sy: 0.12, sz: 0.15, lit: true });
  // 02 applications: three standing screens
  for (let i = 0; i < 3; i++) p.push({ layer: 3, kind: 'box', x: -0.85 + i * 0.85, z: 0.05, sx: 0.62, sy: 0.4, sz: 0.025, lit: true });
  // 01 workspace: officers around one desk
  [[-0.7, -0.35], [0.7, -0.35], [-0.7, 0.4], [0.7, 0.4]].forEach(([x, z]) => p.push({ layer: 4, kind: 'cyl', x, z, sx: 0.08, sy: 0.16, sz: 0.08 }));
  p.push({ layer: 4, kind: 'box', x: 0, z: 0.02, sx: 0.7, sy: 0.05, sz: 0.38, lit: true });
  return p;
}

function Stack({ mode }: { mode: Mode }) {
  const drive = useDrive();
  const { size, camera } = useThree();
  const root = useRef<Group>(null);
  const parts = useMemo(buildParts, []);
  const place = useLabels(useMemo(() => (mode === 'pin' ? [...LAYERS, BOUND, 'Question · checked against rules', 'Answer · returned with sources'] : [...HERO_TIERS, ...HERO_EXTRA]), [mode]), mode === 'pin' ? 's3-l-stack' : 's3-l-stack s3-l-hero');

  const r = useMemo(() => {
    const slabGeo = new BoxGeometry(W, H, D);
    const edgeGeo = new EdgesGeometry(slabGeo);
    const topGeo = new PlaneGeometry(W * 0.98, D * 0.98); topGeo.rotateX(-Math.PI / 2);
    const slabs = LAYERS.map(() => {
      const m = new Mesh(slabGeo, new MeshStandardMaterial({ color: '#0e1622', metalness: 0.82, roughness: 0.3, transparent: true, opacity: 0 }));
      const e = new LineSegments(edgeGeo, new LineBasicMaterial({ color: ICE, transparent: true, opacity: 0 }));
      const top = new Mesh(topGeo, rimMat(W / D)); top.position.y = H / 2 + 0.002; top.renderOrder = 3;
      const g = new Group(); g.add(m, e, top);
      return { g, m, e, top };
    });
    const boxes = parts.filter((p) => p.kind === 'box');
    const cyls = parts.filter((p) => p.kind === 'cyl');
    const boxMesh = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ color: '#ffffff', metalness: 0.55, roughness: 0.35 }), boxes.length);
    const cylMesh = new InstancedMesh(new CylinderGeometry(1, 1, 1, 20), new MeshStandardMaterial({ color: '#ffffff', metalness: 0.55, roughness: 0.35 }), cyls.length);
    const lits = parts.filter((p) => p.lit);
    const litMesh = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial({ color: '#cfe6ff', transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false }), lits.length);
    // rules ring and spokes on layer 03
    const pts: number[] = [];
    for (let i = 0; i < 7; i++) {
      const a0 = (i / 7) * Math.PI * 2, a1 = ((i + 1) / 7) * Math.PI * 2;
      pts.push(Math.cos(a0) * 0.66, 0, Math.sin(a0) * 0.5, Math.cos(a1) * 0.66, 0, Math.sin(a1) * 0.5);
      pts.push(Math.cos(a0) * 0.66, 0, Math.sin(a0) * 0.5, 0, 0, 0);
    }
    const ringGeo = new BufferGeometry(); ringGeo.setAttribute('position', new Float32BufferAttribute(pts, 3));
    const ring = new LineSegments(ringGeo, new LineBasicMaterial({ color: ICE, transparent: true, opacity: 0 }));
    // sovereign boundary: a glass volume with bright edges and a scan band
    const bGeo = new BoxGeometry(W + 0.7, S * 4 + 1.1, D + 0.6);
    const bound = new LineSegments(new EdgesGeometry(bGeo), new LineBasicMaterial({ color: '#7fb8ff', transparent: true, opacity: 0 }));
    const shell = new Mesh(bGeo, new MeshBasicMaterial({ color: '#3d8bff', transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending }));
    const bandGeo = new EdgesGeometry(new BoxGeometry(W + 0.7, 0.001, D + 0.6));
    const band = new LineSegments(bandGeo, new LineBasicMaterial({ color: '#cfe6ff', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }));
    // the question: a thin column and a travelling light
    const col = new Mesh(new CylinderGeometry(0.006, 0.006, S * 4 + 1.4, 6), new MeshBasicMaterial({ color: '#a9d6ff', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }));
    const dot = new Mesh(new BoxGeometry(0.07, 0.07, 0.07), new MeshBasicMaterial({ color: '#ffffff', toneMapped: false, transparent: true, opacity: 0 }));
    const halo = new Sprite(new SpriteMaterial({ map: haloTexture(), color: '#bfe0ff', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }));
    halo.scale.set(0.6, 0.6, 1);
    const pool = new Mesh(new PlaneGeometry(4.6, 4.6), poolMat(undefined, 0)); pool.rotation.x = -Math.PI / 2;
    // hero: records climb the stack one tier at a time and leave the top as an answer on the officer's desk
    const tokens = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), TOKENS);
    const tokenHalos = Array.from({ length: TOKENS }, () => {
      const h = new Sprite(new SpriteMaterial({ map: haloTexture(), color: '#a9d6ff', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }));
      h.scale.set(0.42, 0.42, 1); return h;
    });
    const trail = new Mesh(new CylinderGeometry(0.004, 0.004, 1, 6), new MeshBasicMaterial({ color: '#a9d6ff', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }));
    return { slabs, boxes, cyls, lits, boxMesh, cylMesh, litMesh, ring, bound, shell, band, col, dot, halo, pool, tokens, tokenHalos, trail };
  }, [parts]);

  // per-frame scratch, allocated once: the loop below creates no arrays or objects, so the garbage collector never has to pause a scroll
  const tok = useMemo(() => Array.from({ length: TOKENS }, () => ({ x: 0, y: 0, z: 0, o: 0, stage: 0, land: 0 })), []);
  const ks = useMemo(() => new Float32Array(LAYERS.length), []);
  const o = useMemo(() => new Object3D(), []);
  const c = useMemo(() => new Color(), []);
  const v = useMemo(() => new Vector3(), []);
  const v2 = useMemo(() => new Vector3(), []);
  const pv = useMemo(() => new Vector3(), []);
  // hero: short leader lines from each tier's outer corner to its label, so no label sits on a tier
  const leaders = useMemo(() => HERO_TIERS.map(() => {
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3));
    return new LineSegments(g, new LineBasicMaterial({ color: '#a9d6ff', transparent: true, opacity: 0, depthWrite: false }));
  }), []);

  useFrame(() => {
    const t = drive.t;
    let a: number, spread: number, wave = -1;
    if (mode === 'pin') { a = drive.p; spread = 1; }
    else {
      // hero: builds itself on arrival, then breathes; scrolling away opens the layers
      a = 0.05 + 0.95 * ease(clamp(drive.intro / 4.6));
      spread = 1 + smooth(drive.p) * 0.55 + Math.sin(t * 0.6) * 0.025;
      wave = (t * 0.22) % 1.6;
    }
    let stage = -1; for (let i = 0; i < STAGES.length; i++) if (a >= STAGES[i]) stage = i;
    const bnd = smooth(seg(a, 0.72, 0.86));
    const q = mode === 'hero' ? 0 : seg(a, 0.86, 0.9);
    // the question goes down then up again, ~6 s per round trip
    const ph = (t * 0.17) % 1, down = ph < 0.5, u = smooth(down ? ph * 2 : (1 - ph) * 2);
    const yTop = 2 * S * spread + 0.55, yBot = -2 * S * spread;
    const qy = yTop + (yBot - yTop) * u;

    // hero flow: each record pauses on top of a tier (lighting it), then rises through the next
    const flowOn = mode === 'hero' ? smooth(seg(a, 0.9, 1)) : 0;
    const TX = 0.42, TZ = 0.66;
    const tierTop = (b: number) => (b - 2) * S * spread + H / 2 + 0.07;
    const nTok = flowOn > 0 ? TOKENS : 0;
    for (let i = 0; i < nTok; i++) {
      const u = (((t + i * (T_LEN / TOKENS)) % T_LEN) + T_LEN) % T_LEN / T_LEN;
      const climb = Math.min(1, u / 0.78);
      const k5 = climb * 5, st = Math.min(4, Math.floor(k5)), f = k5 - st;
      // stair-step: a quick rise, then a rest on the tier
      const rise = smooth(clamp(f / 0.55));
      const y0 = st === 0 ? tierTop(0) - S * spread : tierTop(st - 1);
      let y = y0 + (tierTop(st) - y0) * rise;
      let x = TX, z = TZ, land = 0;
      if (u >= 0.78) { land = smooth(clamp((u - 0.78) / 0.12)); y = tierTop(4) + 0.02 + land * 0.035; x = TX * (1 - land); z = TZ + (0.02 - TZ) * land; }
      const tk = tok[i];
      tk.x = x; tk.y = y; tk.z = z; tk.land = land;
      tk.o = flowOn * clamp(u / 0.04) * (1 - clamp((u - 0.93) / 0.07));
      tk.stage = u >= 0.78 ? 5 : st + (rise > 0.98 ? 1 : 0) - 1;
    }

    for (let b = 0; b < r.slabs.length; b++) {
      const s = r.slabs[b];
      const k = smooth(seg(a, 0.05 + b * 0.13, 0.14 + b * 0.13)); ks[b] = k;
      const y = (b - 2) * S * spread;
      s.g.position.set(0, y + (1 - k) * 0.9, 0);
      s.g.rotation.y = (1 - k) * 0.35;
      const active = mode === 'pin' ? (stage === b ? 1 : stage > 5 ? 0.35 : 0) : Math.max(0, 1 - Math.abs(wave - b * 0.22) * 4) * 0.8;
      let pass = q * Math.exp(-Math.pow((qy - y) / 0.22, 2));
      for (let i = 0; i < nTok; i++) pass = Math.max(pass, tok[i].o * Math.exp(-Math.pow((tok[i].y - (y + H / 2 + 0.07)) / 0.12, 2)) * 0.85);
      // a layer that has not arrived yet is not drawn at all
      s.g.visible = k > 0.002;
      (s.m.material as MeshStandardMaterial).opacity = k * 0.86;
      (s.e.material as LineBasicMaterial).opacity = k * (0.28 + 0.5 * Math.max(active, pass));
      const u2 = (s.top.material as ReturnType<typeof rimMat>).uniforms;
      u2.uO.value = k; u2.uA.value = active; u2.uPass.value = pass;
    }

    // parts follow their layer, landing a beat after it
    const setPart = (mesh: InstancedMesh, i: number, p: Part) => {
      const k = smooth(seg(ks[p.layer], 0.45, 1));
      const ly = (p.layer - 2) * S * spread + (1 - ks[p.layer]) * 0.9;
      const lift = p.layer === 3 ? p.sy / 2 : p.sy / 2;
      o.position.set(p.x, ly + H / 2 + lift * k + (1 - k) * 0.12, p.z);
      o.rotation.set(0, (1 - ks[p.layer]) * 0.35, 0);
      const ka = Math.max(0.0001, smooth(seg(ks[p.layer], 0.3, 0.7)));
      o.scale.set(p.sx * ka, Math.max(0.0001, p.sy * k), p.sz * ka);
      o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
      const base = p.layer === 0 ? 0.32 : p.layer === 1 ? 0.24 : 0.3;
      c.setRGB(base * 0.7, base * 0.85, base * 1.15); mesh.setColorAt(i, c);
    };
    for (let i = 0; i < r.boxes.length; i++) setPart(r.boxMesh, i, r.boxes[i]);
    for (let i = 0; i < r.cyls.length; i++) setPart(r.cylMesh, i, r.cyls[i]);
    r.boxMesh.visible = r.cylMesh.visible = ks[0] > 0.3;
    r.boxMesh.instanceMatrix.needsUpdate = true; r.cylMesh.instanceMatrix.needsUpdate = true;
    if (r.boxMesh.instanceColor) r.boxMesh.instanceColor.needsUpdate = true;
    if (r.cylMesh.instanceColor) r.cylMesh.instanceColor.needsUpdate = true;

    // the live elements glow: lit models, the rules engine, screens and the officer's desk
    for (let i = 0; i < r.lits.length; i++) {
      const p = r.lits[i];
      const k = smooth(seg(ks[p.layer], 0.6, 1));
      const ly = (p.layer - 2) * S * spread + (1 - ks[p.layer]) * 0.9;
      const isScreen = p.layer === 3;
      o.position.set(p.x, ly + H / 2 + (isScreen ? p.sy / 2 : p.sy + 0.004), p.z + (isScreen ? 0.016 : 0));
      o.rotation.set(0, (1 - ks[p.layer]) * 0.35, 0);
      const kv = Math.max(0.0001, k);
      o.scale.set(p.sx * (isScreen ? 0.9 : 0.86) * kv, isScreen ? p.sy * 0.84 * kv : 0.008 * kv, isScreen ? 0.004 : p.sz * 0.86 * kv);
      o.updateMatrix(); r.litMesh.setMatrixAt(i, o.matrix);
      const flick = 0.55 + 0.45 * Math.sin(t * 1.3 + i * 1.7);
      const pass = q * Math.exp(-Math.pow((qy - ly) / 0.25, 2));
      c.copy(ICE).multiplyScalar((0.25 + 0.35 * flick + pass * 0.8) * k); r.litMesh.setColorAt(i, c);
    }
    r.litMesh.visible = ks[1] > 0.6;
    r.litMesh.instanceMatrix.needsUpdate = true; if (r.litMesh.instanceColor) r.litMesh.instanceColor.needsUpdate = true;

    const k2 = ks[2]; r.ring.position.y = (2 - 2) * S * spread + (1 - k2) * 0.9 + H / 2 + 0.03; r.ring.rotation.y = (1 - k2) * 0.35;
    (r.ring.material as LineBasicMaterial).opacity = smooth(seg(k2, 0.5, 1)) * 0.55;
    r.ring.visible = k2 > 0.5;

    // boundary closes, a scan band keeps travelling up through it
    const bh = S * 4 * spread + 1.1;
    r.bound.scale.set(1, bh / (S * 4 + 1.1), 1); r.shell.scale.copy(r.bound.scale);
    r.bound.position.y = r.shell.position.y = 0.1;
    (r.bound.material as LineBasicMaterial).opacity = bnd * 0.5;
    (r.shell.material as MeshBasicMaterial).opacity = bnd * 0.035;
    const by = ((t * 0.12) % 1);
    r.band.position.y = 0.1 - bh / 2 + by * bh;
    (r.band.material as LineBasicMaterial).opacity = bnd * Math.sin(by * Math.PI) * 0.55;
    // nothing that is still fully transparent costs a draw call
    r.bound.visible = r.shell.visible = r.band.visible = bnd > 0.002;
    r.col.visible = r.dot.visible = r.halo.visible = q > 0.002;

    (r.col.material as MeshBasicMaterial).opacity = q * 0.35;
    r.col.scale.y = spread;
    r.dot.position.set(0, qy, 0); r.halo.position.copy(r.dot.position);
    (r.dot.material as MeshBasicMaterial).opacity = q;
    (r.halo.material as SpriteMaterial).opacity = q * 0.9;
    r.pool.position.y = yBot - 0.4;
    (r.pool.material as ReturnType<typeof poolMat>).uniforms.uO.value = 0.1 + 0.16 * ks[0];

    // the records themselves: grey files at the bottom, lit once a model has read them, white as answers
    r.tokens.count = mode === 'hero' ? TOKENS : 0;
    r.tokens.visible = r.trail.visible = nTok > 0;
    for (let i = 0; i < TOKENS; i++) r.tokenHalos[i].visible = nTok > 0 && tok[i].o > 0.01;
    for (let i = 0; i < nTok; i++) {
      const tk = tok[i];
      const asAnswer = tk.stage >= 5;
      o.position.set(tk.x, tk.y, tk.z); o.rotation.set(0, 0, 0);
      const s2 = tk.o < 0.01 ? 0.0001 : 1;
      o.scale.set((asAnswer ? 0.2 + tk.land * 0.06 : 0.16) * s2, 0.018 * s2, (asAnswer ? 0.14 : 0.11) * s2);
      o.updateMatrix(); r.tokens.setMatrixAt(i, o.matrix);
      const lit = tk.stage >= 1 ? 1 : 0.35;
      if (asAnswer) c.setRGB(1.6 * tk.o, 1.7 * tk.o, 1.8 * tk.o); else c.setRGB((0.35 + 0.4 * lit) * tk.o, (0.45 + 0.5 * lit) * tk.o, (0.6 + 0.75 * lit) * tk.o);
      r.tokens.setColorAt(i, c);
      r.tokenHalos[i].position.set(tk.x, tk.y + 0.02, tk.z);
      (r.tokenHalos[i].material as SpriteMaterial).opacity = tk.o * (tk.stage >= 1 ? 0.75 : 0.25) * (asAnswer ? 1.3 : 1);
    }
    if (mode === 'hero') { r.tokens.instanceMatrix.needsUpdate = true; if (r.tokens.instanceColor) r.tokens.instanceColor.needsUpdate = true; }
    // a faint lift shaft the records climb
    const shaftB = tierTop(0) - S * spread, shaftT = tierTop(4);
    r.trail.position.set(TX, (shaftB + shaftT) / 2, TZ); r.trail.scale.y = shaftT - shaftB;
    (r.trail.material as MeshBasicMaterial).opacity = flowOn * 0.28;

    if (root.current) root.current.rotation.y = mode === 'hero' ? -0.25 + Math.sin(t * 0.08) * 0.22 : -0.18 + drive.p * 0.22;

    // labels (pinned chapter only): on the right-hand edge of each slab
    if (mode === 'pin' && root.current && size.width >= 520) {
      root.current.updateMatrixWorld();
      for (let b = 0; b < r.slabs.length; b++) {
        v.set(W / 2, 0, -D / 2).applyMatrix4(r.slabs[b].g.matrixWorld);
        place(b, v, smooth(seg(ks[b], 0.5, 1)) * (stage === b ? 1 : 0.55), 'l', stage === b);
      }
      v.set(W / 2 + 0.35, -(S * 4 * spread + 1.1) / 2 + 0.1, D / 2 + 0.3).applyMatrix4(root.current.matrixWorld);
      place(5, v, smooth(seg(a, 0.78, 0.86)), 'l', stage === 5);
      v.set(0.12, qy + 0.05, 0).applyMatrix4(root.current.matrixWorld);
      place(6, v, q * (down ? 1 : 0), 'l'); place(7, v, q * (down ? 0 : 1), 'l');
    }
    // hero: plain-language tiers on the right of each slab, lit as a record rests on that tier
    if (mode === 'hero' && root.current && size.width >= 520) {
      root.current.updateMatrixWorld();
      for (let b = 0; b < r.slabs.length; b++) {
        const s = r.slabs[b];
        let rest = 0; for (let i = 0; i < nTok; i++) if (tok[i].stage === b) rest = Math.max(rest, tok[i].o);
        // whichever right-hand corner sits further right on screen is the tier's outer edge
        v.set(W / 2, 0, D / 2).applyMatrix4(s.g.matrixWorld);
        v2.set(W / 2, 0, -D / 2).applyMatrix4(s.g.matrixWorld);
        const xa = pv.copy(v).project(camera).x, xb = pv.copy(v2).project(camera).x;
        if (xb > xa) v.copy(v2);
        const on = rest > 0.5;
        const op = smooth(seg(ks[b], 0.6, 1));
        const ln = leaders[b], pos = ln.geometry.attributes.position as Float32BufferAttribute;
        pos.setXYZ(0, v.x + 0.06, v.y, v.z); pos.setXYZ(1, v.x + 0.5, v.y, v.z); pos.needsUpdate = true;
        (ln.material as LineBasicMaterial).opacity = op * (on ? 0.7 : 0.3);
        v.x += 0.5;
        place(b, v, op * (on ? 1 : 0.62), 'l', on);
      }
      v.set(-(W + 0.7) / 2, (S * 4 * spread + 1.1) / 2 + 0.1, D / 2 + 0.3).applyMatrix4(root.current.matrixWorld);
      place(5, v, bnd * 0.8, 'c');
      v.set(TX - 0.08, tierTop(0) - S * spread - 0.02, TZ).applyMatrix4(root.current.matrixWorld);
      place(6, v, flowOn * 0.7, 'r');
      let landing = 0; for (let i = 0; i < nTok; i++) if (tok[i].stage >= 5) landing = Math.max(landing, tok[i].o);
      v.set(0, tierTop(4) + 0.32, 0.02).applyMatrix4(root.current.matrixWorld);
      place(7, v, landing * 0.95, 'c', landing > 0.5);
    }
  });

  return (
    <>
    {mode === 'hero' && leaders.map((l, i) => <primitive key={`ld${i}`} object={l} />)}
    <group ref={root}>
      {r.slabs.map((s, i) => <primitive key={i} object={s.g} />)}
      <primitive object={r.boxMesh} />
      <primitive object={r.cylMesh} />
      <primitive object={r.litMesh} />
      <primitive object={r.ring} />
      <primitive object={r.shell} />
      <primitive object={r.bound} />
      <primitive object={r.band} />
      <primitive object={r.pool} />
      {/* the travelling question belongs to the pinned chapter, the climbing records to the hero: each scene holds only its own */}
      {mode === 'pin' && <><primitive object={r.col} /><primitive object={r.dot} /><primitive object={r.halo} /></>}
      {mode === 'hero' && <><primitive object={r.trail} /><primitive object={r.tokens} /></>}
      {mode === 'hero' && r.tokenHalos.map((h, i) => <primitive key={`th${i}`} object={h} />)}
    </group>
    </>
  );
}

function Lights() {
  return (
    <>
      <hemisphereLight args={['#b9d6ff', '#05070a', 0.5]} />
      <directionalLight position={[4, 6, 3]} intensity={1.1} color="#dbe9ff" />
      <pointLight position={[-3, 1.5, 2.5]} intensity={6} distance={9} color="#3d8bff" />
    </>
  );
}

/** Six layers, one governed system. mode 'hero' builds on arrival and breathes; 'pin' follows a pinned chapter. */
export default function GovStack({ mode = 'hero', className = '' }: { mode?: 'hero' | 'pin'; className?: string }) {
  const hero = mode === 'hero';
  // phones and tablets: the stack's own motion (records climbing, the question travelling) is continuous, and at the
  // default 30 fps between scrolls it visibly stepped on a 90/120 Hz phone screen. It draws at 60 there; no labels
  // stand beside the pinned stack below 520px, so it is framed centred and a little closer.
  const [small] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches);
  const [narrow] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 519px)').matches);
  return (
    // the hero canvas bleeds past its column (scene3d.css .s3-hero), so a slightly wider lens keeps the stack its size;
    // its fog fades into the page's navy rather than to black
    <SceneCanvas mode={mode} className={className} camera={{ position: hero ? [5.6, 3.3, 6.6] : [5.4, 3.6, 6.8], fov: hero ? 34 : 30 }} fog={[7, 16]}
      fogColor={hero ? '#0a1020' : undefined} idleFps={small ? 60 : 30}
      label={hero ? 'Records climb a stack of tiers, from Acts, rules and records through the department’s own models and its roles and approvals, to drafts and answers, and arrive on the officer’s desk as an answer with its sources, all inside a sovereign boundary'
        : 'Six layers stacking from knowledge and data up to the officer’s workspace, enclosed by a sovereign boundary'}>
      <Rig pos={hero ? [5.6, 3.3, 6.6] : narrow ? PIN_POS_S : [6.0, 3.9, 7.4]} target={hero ? [0, 0.15, 0] : narrow ? PIN_TGT_S : [0.85, 0.05, -0.65]} sway={hero ? 0.35 : 0.18} />
      <Lights />
      <Stack mode={mode} />
    </SceneCanvas>
  );
}
