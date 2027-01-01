'use client';
import { useContext, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group, IcosahedronGeometry, InstancedMesh, LineSegments, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Object3D, OctahedronGeometry, PlaneGeometry, ShaderMaterial, Sprite, SpriteMaterial, TorusGeometry, Vector3,
} from 'three';
import { SceneCanvas, useDrive, useLabels, clamp, smooth } from './core';
import { Studio, edges, grilleTexture, mat, rbox } from './kit';
import { haloTexture, poolMat } from './materials';
import { SceneProgress } from './progress';
import { buildScreen, buildServers, buildStream, rr, setServers, setStream, type Screen } from './parts';

/* The infrastructure route as a miniature hall in dark glass and metal. Its walls (the sovereign hosting
   environment) rise first; then a request walks the lit aisle past each layer in turn, and every layer
   plays its own short scene while it is the current one:

   01 hosting     the boundary draws itself up, a ring of light running round its top
   02 GPU fabric  four accelerator cabinets wake one after another, load running across their bus;
                  the CPU-first branch lights behind them
   03 storage     drive lights wake array by array and the single source of truth fills
   04 platform    a model is registered, indexed for retrieval, served from its ring, and watched
                  on the monitor: four separate modules, in that order
   05 security    one request is checked at the gate and let through, the next is refused; each is
                  written to the audit log; a personal field is masked; an officer signs off; the
                  boundary holds
   06 quantum     keys turn round the vault under a shield, and the links back to the hall are sealed

   STPI sits outside as a linked partner. Pinned to the Route section (components/story/pages/Route):
   rp = (p − 0.07) / 0.82, layer i lights at rp ≥ i / 5, and after p 0.94 the camera pulls back to the
   whole hall. The layer scenes run on their own clocks (they loop while the visitor reads). */

const HW = 9.7, HD = 3.6, WALL_H = 0.36, AISLE_Z = 0.62;
const PATH_X0 = -4.3, PATH_X1 = 3.8;
const SX = (i: number) => PATH_X0 + (PATH_X1 - PATH_X0) * (i / 5);
const STPI = new Vector3(-3.4, 0, 2.6);
const FOLLOW = new Vector3(1.2, 2.75, 4.0);
const ICE = '#a9d6ff', BLUE = '#3d8bff', AMBER = '#ffb45c';
const o = new Object3D();
const c = new Color();

const body = (col = '#121924') => new MeshStandardMaterial({ color: col, metalness: 0.82, roughness: 0.34 });
const smoked = (col = '#0d1420', op = 0.82) => new MeshStandardMaterial({ color: col, metalness: 0.5, roughness: 0.16, transparent: true, opacity: op });
function darkFront(w: number, h: number) {
  const t = grilleTexture().clone(); t.repeat.set(Math.round(w * 8), Math.round(h * 5)); t.needsUpdate = true;
  return new MeshStandardMaterial({ map: t, color: '#465468', metalness: 0.7, roughness: 0.38 });
}
const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const arc = (out: Vector3, a: Vector3, b: Vector3, u: number, lift: number) => out.copy(a).lerp(b, u).setY(a.y + (b.y - a.y) * u + Math.sin(u * Math.PI) * lift);

const PLATFORM = ['Model registry', 'Retrieval index', 'Secure model serving', 'Monitoring'];
const CONTROLS = ['Role-based access', 'Audit logs', 'Privacy by design', 'Human oversight', 'Data sovereignty'];
const LOG_ROWS: [string, boolean][] = [['Role checked · allowed', true], ['No role · refused', false], ['Personal field masked', true], ['Reviewed by an officer', true], ['Kept inside the boundary', true]];

function Hall({ titles, ext }: { titles: string[]; ext?: { current: number } | null }) {
  const extS = useRef(-1); // smoothed copy of a host-supplied progress
  const drive = useDrive();
  const { camera, size } = useThree();
  const texts = useMemo(() => [...titles, 'CPU-first inference', 'STPI, partner'], [titles]);
  const subs = useMemo(() => [...PLATFORM, ...CONTROLS, 'Single source of truth', 'Quantum-safe keys'], []);
  const place = useLabels(texts, 's3-l-tag s3-l-how');
  const sub = useLabels(subs, 's3-l-tag s3-l-sub');
  const look = useMemo(() => new Vector3(-0.12, 0, 0.6), []);
  const dist = useRef(2.5);
  const act = useRef<number[]>(Array(6).fill(0));
  const clk = useRef<number[]>(Array(6).fill(0));
  const v = useMemo(() => new Vector3(), []);
  const v2 = useMemo(() => new Vector3(), []);
  const lo = useRef<number[]>(Array(19).fill(0)); // phone-width label opacities, eased (6 layers, 2 extras, 11 parts)

  const r = useMemo(() => {
    const root = new Group();
    const X = [0, 1, 2, 3, 4, 5].map(SX);
    // floor: dark, with a fine tile grid and a pool of light under each layer
    const floor = new Mesh(rbox(HW, 0.06, HD, 0.03), mat.dark('#0b1018')); floor.position.y = -0.03; root.add(floor);
    const gp: number[] = [];
    for (let x = -HW / 2 + 0.3; x < HW / 2 - 0.1; x += 0.3) gp.push(x, 0.002, -HD / 2 + 0.05, x, 0.002, HD / 2 - 0.05);
    for (let z = -HD / 2 + 0.3; z < HD / 2 - 0.1; z += 0.3) gp.push(-HW / 2 + 0.05, 0.002, z, HW / 2 - 0.05, 0.002, z);
    const gg = new BufferGeometry(); gg.setAttribute('position', new Float32BufferAttribute(gp, 3));
    root.add(new LineSegments(gg, mat.line(ICE, 0.04)));
    const pools = X.map((x, i) => {
      const m = poolMat(new Color(BLUE), 0);
      const pl = new Mesh(new PlaneGeometry(2.3, 2.3), m); pl.rotation.x = -Math.PI / 2; pl.position.set(x + (i === 0 ? 0.3 : 0), 0.005, i === 0 ? 0.3 : -0.35); pl.renderOrder = 1; root.add(pl);
      return m;
    });

    // walls: the hosting boundary, with an entrance on the left; they rise at the start
    const walls = new Group(); root.add(walls);
    const wallM = mat.glass('#7fb0ff', 0.09), capM = mat.glow(ICE, 0.55);
    const wseg = (x: number, z: number, w: number, d: number) => {
      const m = new Mesh(rbox(w, WALL_H, d, 0.012), wallM); m.position.set(x, WALL_H / 2, z); walls.add(m);
      const cap = new Mesh(new BoxGeometry(w, 0.008, d), capM); cap.position.set(x, WALL_H, z); walls.add(cap);
    };
    const th = 0.05, ex0 = AISLE_Z - 0.3, ex1 = AISLE_Z + 0.3;
    wseg(0, -HD / 2, HW, th); wseg(0, HD / 2, HW, th); wseg(HW / 2, 0, th, HD);
    wseg(-HW / 2, (-HD / 2 + ex0) / 2, th, ex0 + HD / 2); wseg(-HW / 2, (ex1 + HD / 2) / 2, th, HD / 2 - ex1);
    // a light that runs round the top of the boundary (and holds over the gate when sovereignty is shown)
    const runner = new Sprite(new SpriteMaterial({ map: haloTexture(), color: '#dff0ff', transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending })); runner.scale.setScalar(0.5); root.add(runner);
    const holdM = mat.glow(ICE, 0); const hold = new Mesh(new BoxGeometry(2.3, 0.02, 0.07), holdM); hold.position.set(X[4], WALL_H + 0.006, -HD / 2); root.add(hold);
    const sheetM = mat.glow(BLUE, 0); const sheet = new Mesh(new PlaneGeometry(2.3, 0.6), sheetM); sheet.position.set(X[4], WALL_H + 0.3, -HD / 2); root.add(sheet);

    // the aisle path, lit as the request walks it
    const aisle = new Mesh(new BoxGeometry(PATH_X1 - PATH_X0, 0.004, 0.05), mat.glow(ICE, 0.08)); aisle.position.set((PATH_X0 + PATH_X1) / 2, 0.004, AISLE_Z); root.add(aisle);
    const aisleLit = new Mesh(new BoxGeometry(1, 0.006, 0.06), mat.glow('#cfe6ff', 0.9)); aisleLit.position.set(PATH_X0, 0.006, AISLE_Z); root.add(aisleLit);
    const packet = new Mesh(new BoxGeometry(0.07, 0.07, 0.07), mat.glow('#ffffff', 1)); root.add(packet);
    const halo = new Sprite(new SpriteMaterial({ map: haloTexture(), color: ICE, transparent: true, opacity: 0.85, depthWrite: false, blending: AdditiveBlending }));
    halo.scale.setScalar(0.55); root.add(halo);

    // 2 · accelerator cabinets: four in a row, fronts to the aisle; light bars climb as each wakes, load runs along the bus
    const CW = 0.34, CH = 0.95, CD = 0.5, CZ = -0.5;
    const cabX = [0, 1, 2, 3].map((k) => X[1] - 0.57 + k * 0.38);
    const cabs = new InstancedMesh(rbox(CW, CH, CD, 0.02), body('#111823'), 4);
    const fronts = new InstancedMesh(rbox(CW - 0.04, CH - 0.06, 0.012, 0.006), darkFront(CW, CH), 4);
    const bars = new InstancedMesh(new BoxGeometry(CW - 0.1, 0.01, 0.006), mat.glow(ICE, 1), 4 * 6);
    const seams = new InstancedMesh(new BoxGeometry(0.006, CH - 0.08, 0.006), mat.glow(ICE, 1), 4 * 2);
    cabX.forEach((x, k) => {
      o.position.set(x, CH / 2, CZ); o.updateMatrix(); cabs.setMatrixAt(k, o.matrix);
      o.position.set(x, CH / 2, CZ + CD / 2 + 0.007); o.updateMatrix(); fronts.setMatrixAt(k, o.matrix);
      for (let b = 0; b < 6; b++) { o.position.set(x, 0.12 + b * 0.145, CZ + CD / 2 + 0.016); o.updateMatrix(); bars.setMatrixAt(k * 6 + b, o.matrix); }
      [-1, 1].forEach((s, j) => { o.position.set(x + s * (CW / 2 - 0.012), CH / 2, CZ + CD / 2 + 0.012); o.updateMatrix(); seams.setMatrixAt(k * 2 + j, o.matrix); });
    });
    const busM = mat.glow(ICE, 0.1); const bus = new Mesh(new BoxGeometry(1.5, 0.012, 0.03), busM); bus.position.set(X[1], CH + 0.02, CZ + CD / 2 - 0.05); root.add(bus);
    const load = new InstancedMesh(new BoxGeometry(0.06, 0.02, 0.04), mat.glow('#ffffff', 1), 5);
    root.add(cabs, fronts, bars, seams, load);
    // the CPU-first branch: standard servers in the row behind, reached by a spur around the cabinet row
    const cpus = [0, 1, 2].map((k) => {
      const s = buildServers(5, 0.42, 0.42, 0.1); s.group.position.set(X[1] - 0.45 + k * 0.48, 0, -1.32); root.add(s.group);
      s.group.traverse((ob) => { const m = (ob as Mesh).material as MeshStandardMaterial | undefined; if (m && (m as MeshStandardMaterial).map) m.color.set('#465468'); else if (m && m.metalness > 0.9) m.color.set('#56637a'); });
      return s;
    });
    const spur = buildStream(new Vector3(X[1] + 0.95, 0.01, AISLE_Z), new Vector3(X[1] + 0.95, 0.01, -1.32), 0, 3, 0.012);
    root.add(spur.tube, spur.dots);

    // 3 · storage arrays: three cabinets of drive sleds, and the single source of truth they fill
    const stX = [0, 1, 2].map((k) => X[2] - 0.62 + k * 0.38);
    const sCabs = new InstancedMesh(rbox(CW, 0.82, CD, 0.02), body('#111823'), 3);
    const drives = new InstancedMesh(rbox(0.12, 0.05, 0.02, 0.006), body('#2a3445'), 3 * 24);
    const dLeds = new InstancedMesh(new BoxGeometry(0.014, 0.014, 0.006), mat.led('#ffffff'), 3 * 24);
    stX.forEach((x, k) => {
      o.position.set(x, 0.41, CZ); o.updateMatrix(); sCabs.setMatrixAt(k, o.matrix);
      for (let j = 0; j < 24; j++) {
        const col = j % 2, row = Math.floor(j / 2);
        o.position.set(x - 0.07 + col * 0.14, 0.08 + row * 0.062, CZ + CD / 2 + 0.012); o.updateMatrix(); drives.setMatrixAt(k * 24 + j, o.matrix);
        o.position.set(x - 0.02 + col * 0.14, 0.08 + row * 0.062, CZ + CD / 2 + 0.024); o.updateMatrix(); dLeds.setMatrixAt(k * 24 + j, o.matrix);
      }
    });
    root.add(sCabs, drives, dLeds);
    const TR = new Vector3(X[2] + 0.62, 0, -0.42);
    const tBase = new Mesh(new CylinderGeometry(0.17, 0.19, 0.08, 40), body()); tBase.position.set(TR.x, 0.04, TR.z); root.add(tBase);
    const tGlass = new Mesh(new CylinderGeometry(0.13, 0.13, 0.72, 40, 1, true), mat.glass('#8fbaff', 0.1)); tGlass.position.set(TR.x, 0.44, TR.z); root.add(tGlass);
    const tCap = new Mesh(new CylinderGeometry(0.15, 0.15, 0.03, 40), body()); tCap.position.set(TR.x, 0.815, TR.z); root.add(tCap);
    const tFillM = mat.glow(BLUE, 0.5); const tFill = new Mesh(new CylinderGeometry(0.105, 0.105, 0.7, 32), tFillM); tFill.position.set(TR.x, 0.09, TR.z); tFill.geometry.translate(0, 0.35, 0); root.add(tFill);
    const tDisc = new InstancedMesh(new CylinderGeometry(0.118, 0.118, 0.006, 32), mat.glow('#bfdcff', 0.4), 5); root.add(tDisc);
    const feed = buildStream(new Vector3(stX[2] + 0.05, 0.84, CZ), new Vector3(TR.x, 0.84, TR.z), 0.22, 3, 0.01); root.add(feed.tube, feed.dots);

    // 4 · the AI platform: four modules. A registry of models, a retrieval index, a serving ring, a monitor
    const REG = new Vector3(X[3] - 0.62, 0, -0.55), IDX = new Vector3(X[3] - 0.08, 0, -1.08), SRV = new Vector3(X[3] + 0.16, 0, -0.12), MON = new Vector3(X[3] + 0.46, 0, -1.02);
    const regG = rbox(0.46, 0.6, 0.26, 0.025);
    const reg = new Mesh(regG, body('#111823')); reg.position.set(REG.x, 0.3, REG.z); root.add(reg);
    const regEdgeM = mat.line(ICE, 0.25); const regEdge = new LineSegments(edges(regG, ICE, 0.25).geometry, regEdgeM); regEdge.position.copy(reg.position); root.add(regEdge);
    const slotBack = new Mesh(rbox(0.4, 0.54, 0.012, 0.01), smoked('#080c14', 0.95)); slotBack.position.set(REG.x, 0.3, REG.z + 0.132); root.add(slotBack);
    const slots = new InstancedMesh(rbox(0.085, 0.085, 0.05, 0.014), new MeshBasicMaterial({ toneMapped: false }), 9); root.add(slots);
    const slotAt = (j: number, out: Vector3) => out.set(REG.x - 0.125 + (j % 3) * 0.125, 0.13 + Math.floor(j / 3) * 0.165, REG.z + 0.16);
    const idxBase = new Mesh(new CylinderGeometry(0.2, 0.22, 0.1, 40), body()); idxBase.position.set(IDX.x, 0.05, IDX.z); root.add(idxBase);
    const idxSpin = new Group(); idxSpin.position.set(IDX.x, 0.3, IDX.z); root.add(idxSpin);
    const tiles = new InstancedMesh(new BoxGeometry(0.06, 0.3, 0.01), new MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.9 }), 14);
    for (let j = 0; j < 14; j++) { const a = (j / 14) * Math.PI * 2; o.position.set(Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19); o.rotation.set(0, -a + Math.PI / 2, 0); o.updateMatrix(); tiles.setMatrixAt(j, o.matrix); }
    o.rotation.set(0, 0, 0); idxSpin.add(tiles);
    const idxCoreM = mat.glow(BLUE, 0.2); const idxCore = new Mesh(new CylinderGeometry(0.03, 0.03, 0.34, 12), idxCoreM); idxSpin.add(idxCore);
    const regToIdx = buildStream(new Vector3(REG.x + 0.1, 0.62, REG.z), new Vector3(IDX.x, 0.5, IDX.z), 0.2, 3, 0.009); root.add(regToIdx.tube, regToIdx.dots);
    const ped = new Mesh(new CylinderGeometry(0.15, 0.18, 0.2, 40), body()); ped.position.set(SRV.x, 0.1, SRV.z); root.add(ped);
    const pedTopM = mat.glow(ICE, 0.2); const pedTop = new Mesh(new CylinderGeometry(0.13, 0.13, 0.006, 40), pedTopM); pedTop.position.set(SRV.x, 0.204, SRV.z); root.add(pedTop);
    const tokGeo = rbox(0.13, 0.13, 0.13, 0.03);
    const tokM = new MeshStandardMaterial({ color: '#1d3a66', emissive: BLUE, emissiveIntensity: 0.5, metalness: 0.5, roughness: 0.3, transparent: true });
    const token = new Mesh(tokGeo, tokM); const tokEdge = edges(tokGeo, '#dff0ff', 0.7); token.add(tokEdge); root.add(token);
    const ringGeo = new TorusGeometry(0.21, 0.006, 8, 56); ringGeo.rotateX(Math.PI / 2);
    const ringM = mat.glow(ICE, 0.2); const ring = new Mesh(ringGeo, ringM); ring.position.set(SRV.x, 0.36, SRV.z); root.add(ring);
    const ring2 = new Mesh(ringGeo, ringM); ring2.position.copy(ring.position); ring2.scale.setScalar(1.25); root.add(ring2);
    const serve = buildStream(new Vector3(SRV.x, 0.05, SRV.z + 0.18), new Vector3(SRV.x, 0.02, AISLE_Z), 0.08, 3, 0.009); root.add(serve.tube, serve.dots);
    const mon = buildScreen(0.74, 0.44, 512);
    mon.frame.position.set(MON.x, 0.6, MON.z); mon.frame.rotation.set(-0.1, -0.22, 0); root.add(mon.frame);
    const mStand = new Mesh(rbox(0.06, 0.36, 0.06, 0.02), body()); mStand.position.set(MON.x, 0.18, MON.z - 0.04); root.add(mStand);
    const mBase = new Mesh(rbox(0.34, 0.03, 0.22, 0.01), body()); mBase.position.set(MON.x, 0.015, MON.z - 0.04); root.add(mBase);

    // 5 · security: a gate over the aisle, the audit log, a record whose personal field is masked, an officer's sign-off
    const GX = X[4];
    const gate = new Group(); gate.position.set(GX, 0, AISLE_Z); root.add(gate);
    const lampM = mat.glow(ICE, 0.5);
    [-0.32, 0.32].forEach((z) => {
      const p = new Mesh(rbox(0.07, 0.66, 0.07, 0.018), body('#141c29')); p.position.set(0, 0.33, z); gate.add(p);
      const s = new Mesh(new BoxGeometry(0.008, 0.56, 0.008), lampM); s.position.set(-0.037, 0.33, z); gate.add(s);
    });
    const beam = new Mesh(rbox(0.08, 0.07, 0.72, 0.018), body('#141c29')); beam.position.y = 0.69; gate.add(beam);
    const lamp = new Mesh(new BoxGeometry(0.012, 0.022, 0.5), lampM); lamp.position.set(-0.042, 0.69, 0); gate.add(lamp);
    const scanM = mat.glow(ICE, 0); const scan = new Mesh(new BoxGeometry(0.004, 0.6, 0.56), scanM); scan.position.y = 0.32; gate.add(scan);
    const barM = mat.glow(AMBER, 0); const barrier = new Mesh(new BoxGeometry(0.014, 0.02, 0.58), barM); barrier.position.set(-0.03, 0.14, 0); gate.add(barrier);
    const barrier2 = new Mesh(new BoxGeometry(0.014, 0.02, 0.58), barM); barrier2.position.set(-0.03, 0.26, 0); gate.add(barrier2);
    const reqM = [mat.glow('#eaf4ff', 0), mat.glow(AMBER, 0)];
    const reqs = reqM.map((m) => { const q = new Mesh(new BoxGeometry(0.055, 0.055, 0.055), m); root.add(q); return q; });
    const reqHalo = reqM.map((_, i) => { const s = new Sprite(new SpriteMaterial({ map: haloTexture(), color: i ? AMBER : ICE, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending })); s.scale.setScalar(0.34); root.add(s); return s; });
    const LOG = new Vector3(GX - 0.4, 0, -0.86), REC = new Vector3(GX + 0.3, 0, -1.14), OFF = new Vector3(GX + 0.8, 0, -0.4);
    const log = buildScreen(0.66, 0.52, 512);
    log.frame.position.set(LOG.x, 0.62, LOG.z); log.frame.rotation.set(-0.08, 0.16, 0); root.add(log.frame);
    const lStand = new Mesh(rbox(0.06, 0.34, 0.06, 0.02), body()); lStand.position.set(LOG.x, 0.17, LOG.z - 0.04); root.add(lStand);
    const lBase = new Mesh(rbox(0.34, 0.03, 0.22, 0.01), body()); lBase.position.set(LOG.x, 0.015, LOG.z - 0.04); root.add(lBase);
    const logLink = buildStream(new Vector3(GX - 0.04, 0.69, AISLE_Z - 0.34), new Vector3(LOG.x + 0.2, 0.62, LOG.z + 0.03), 0.14, 2, 0.008); root.add(logLink.tube, logLink.dots);
    // the record: a smoked glass card with four lines; the mask slides over the personal one
    const rec = new Group(); rec.position.set(REC.x, 0.46, REC.z); rec.rotation.set(-0.12, 0, 0); root.add(rec);
    const cardG = rbox(0.5, 0.36, 0.02, 0.02); rec.add(new Mesh(cardG, smoked('#0b1220', 0.9)));
    const cardEdgeM = mat.line(ICE, 0.3); const cardEdge = new LineSegments(edges(cardG, ICE, 0.3).geometry, cardEdgeM); rec.add(cardEdge);
    const fieldM = mat.glow('#cfe6ff', 0.55);
    [0.11, 0.04, -0.03, -0.1].forEach((y, j) => { const f = new Mesh(new BoxGeometry([0.3, 0.38, 0.24, 0.34][j], 0.022, 0.004), fieldM); f.position.set(-0.21 + [0.3, 0.38, 0.24, 0.34][j] / 2, y, 0.014); rec.add(f); });
    const maskM = new MeshStandardMaterial({ color: '#1a2c4a', emissive: BLUE, emissiveIntensity: 0.55, metalness: 0.4, roughness: 0.3 });
    const maskG = rbox(0.42, 0.046, 0.016, 0.01); maskG.translate(0.21, 0, 0);
    const mask = new Mesh(maskG, maskM); mask.position.set(-0.23, 0.04, 0.02); rec.add(mask);
    const recStand = new Mesh(rbox(0.05, 0.28, 0.05, 0.02), body()); recStand.position.set(REC.x, 0.14, REC.z - 0.03); root.add(recStand);
    // the officer's desk: a small console; the tick lights when a person has reviewed
    const desk = new Mesh(new CylinderGeometry(0.17, 0.2, 0.26, 40), body()); desk.position.set(OFF.x, 0.13, OFF.z); root.add(desk);
    const deskTopM = mat.glow(ICE, 0.15); const deskTop = new Mesh(new CylinderGeometry(0.15, 0.15, 0.006, 40), deskTopM); deskTop.position.set(OFF.x, 0.264, OFF.z); root.add(deskTop);
    const deskSeam = new Mesh(new TorusGeometry(0.172, 0.004, 6, 56), deskTopM); deskSeam.rotation.x = Math.PI / 2; deskSeam.position.set(OFF.x, 0.2, OFF.z); root.add(deskSeam);
    const tickM = mat.glow('#eaf4ff', 0); const tick = new Group(); tick.position.set(OFF.x, 0.275, OFF.z); tick.rotation.x = -Math.PI / 2; root.add(tick);
    const t1 = new Mesh(new BoxGeometry(0.075, 0.02, 0.004), tickM); t1.position.set(-0.04, -0.02, 0); t1.rotation.z = -Math.PI / 4; tick.add(t1);
    const t2 = new Mesh(new BoxGeometry(0.15, 0.02, 0.004), tickM); t2.position.set(0.03, 0.005, 0); t2.rotation.z = Math.PI / 4; tick.add(t2);
    const offRingG = new TorusGeometry(0.2, 0.005, 8, 56); offRingG.rotateX(Math.PI / 2);
    const offRingM = mat.glow(ICE, 0); const offRing = new Mesh(offRingG, offRingM); offRing.position.set(OFF.x, 0.275, OFF.z); root.add(offRing);

    // 6 · quantum-safe: a vault under a shield, keys turning round its core, sealed links back into the hall
    const VP = new Vector3(X[5] + 0.05, 0.56, -0.38);
    const vault = new Mesh(rbox(0.66, 0.3, 0.66, 0.04), body('#141c29')); vault.position.set(VP.x, 0.15, VP.z); root.add(vault);
    const vSeamM = mat.glow(ICE, 0.2); const vSeam = new Mesh(rbox(0.68, 0.012, 0.68, 0.006), vSeamM); vSeam.position.set(VP.x, 0.2, VP.z); root.add(vSeam);
    const caseG = rbox(0.58, 0.5, 0.58, 0.03);
    const vcase = new Mesh(caseG, mat.glass('#8fbaff', 0.06)); vcase.position.copy(VP); root.add(vcase);
    const vedge = edges(caseG, ICE, 0.3); vedge.position.copy(VP); root.add(vedge);
    const latM = mat.line('#cfe6ff', 0.35);
    const lattice = new LineSegments(new IcosahedronGeometry(0.17, 1), latM); lattice.position.copy(VP); root.add(lattice);
    const coreM = mat.glow(BLUE, 0.2); const core = new Mesh(new IcosahedronGeometry(0.065, 0), coreM); core.position.copy(VP); root.add(core);
    const keyM = mat.glow('#eaf4ff', 0.3); const keys = [0, 1].map(() => { const k2 = new Mesh(new OctahedronGeometry(0.032, 0), keyM); root.add(k2); return k2; });
    const orbG = new TorusGeometry(0.23, 0.003, 6, 64);
    const orbM = mat.glow(ICE, 0.12); const orbs = [0.5, -0.5].map((tilt) => { const m = new Mesh(orbG, orbM); m.position.copy(VP); m.rotation.set(Math.PI / 2 + tilt, 0, tilt * 0.6); root.add(m); return m; });
    const shieldG = new IcosahedronGeometry(0.62, 2);
    const shieldM = mat.line(ICE, 0.05); const shield = new LineSegments(edges(shieldG, ICE, 0.1, 1).geometry, shieldM); shield.position.set(VP.x, 0.02, VP.z); root.add(shield);
    const shieldPoolM = poolMat(new Color(ICE), 0) as ShaderMaterial; const shieldPool = new Mesh(new PlaneGeometry(1.7, 1.7), shieldPoolM); shieldPool.rotation.x = -Math.PI / 2; shieldPool.position.set(VP.x, 0.008, VP.z); root.add(shieldPool);
    const sealed = [
      buildStream(new Vector3(VP.x - 0.34, 0.03, VP.z - 0.15), new Vector3(X[3] + 0.6, 0.03, -1.45), 0, 4, 0.009),
      buildStream(new Vector3(X[3] + 0.6, 0.03, -1.45), new Vector3(X[1] + 0.9, 0.03, -1.5), 0, 5, 0.009),
    ];
    sealed.forEach((s) => root.add(s.tube, s.dots));

    // STPI: a partner building outside the hall, linked to the entrance
    const stpi = new Group(); stpi.position.copy(STPI); root.add(stpi);
    const pad = new Mesh(new CylinderGeometry(0.5, 0.52, 0.04, 48), mat.dark('#0e141e')); pad.position.y = -0.01; stpi.add(pad);
    const bld = new Mesh(rbox(0.5, 0.36, 0.38, 0.03), body('#141c29')); bld.position.y = 0.18; stpi.add(bld);
    const winM = mat.glow(ICE, 0.2);
    for (let k = 0; k < 3; k++) { const w = new Mesh(new BoxGeometry(0.38, 0.02, 0.004), winM); w.position.set(0, 0.1 + k * 0.09, 0.193); stpi.add(w); }
    const link = buildStream(new Vector3(STPI.x + 0.3, 0.03, STPI.z - 0.35), new Vector3(PATH_X0 + 0.15, 0.03, AISLE_Z + 0.1), 0.35, 3, 0.012);
    root.add(link.tube, link.dots);

    return {
      root, X, pools, walls, capM, runner, holdM, sheetM, aisleLit, packet, halo, bars, seams, busM, load, cabX, CH, CZ, CD, cpus, spur, dLeds, tFill, tFillM, tDisc, TR, feed,
      REG, IDX, SRV, MON, regEdgeM, slots, slotAt, idxSpin, tiles, idxCoreM, regToIdx, pedTopM, token, tokM, tokEdge, ring, ring2, ringM, serve, mon,
      GX, lampM, scan, scanM, barM, reqs, reqM, reqHalo, LOG, REC, OFF, log, logLink, cardEdgeM, mask, maskM, deskTopM, tickM, offRing, offRingM,
      VP, vSeamM, lattice, latM, core, coreM, keys, keyM, orbM, orbs, shield, shieldM, shieldPoolM, sealed, winM, link,
    };
  }, []);

  /* ---- the two screens ---- */
  const face = (s: Screen, title: string) => {
    const { ctx, W, H } = s;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#080d16'; rr(ctx, 0, 0, W, H, 20); ctx.fill();
    ctx.fillStyle = 'rgba(169,214,255,.6)'; ctx.font = '600 22px system-ui, sans-serif'; ctx.fillText(title, 28, 44);
    ctx.fillStyle = 'rgba(169,214,255,.14)'; ctx.fillRect(28, 58, W - 56, 2);
  };
  const monDrawn = useRef(-1);
  const drawMon = (live: number, t: number) => {
    const s = r.mon, { ctx, W, H } = s;
    face(s, 'Monitoring');
    const x0 = 28, x1 = W - 28, yb = H - 96, h = 110;
    ctx.strokeStyle = 'rgba(169,214,255,.08)'; ctx.lineWidth = 1;
    for (let k = 0; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(x0, yb - (h * k) / 3); ctx.lineTo(x1, yb - (h * k) / 3); ctx.stroke(); }
    if (live > 0.01) {
      const n = 64, end = Math.floor(n * live);
      const y = (i: number) => yb - h * (0.42 + 0.22 * Math.sin(i * 0.33 + t * 1.6) + 0.14 * Math.sin(i * 0.9 - t * 2.3) + 0.08 * Math.sin(i * 2.1 + t));
      ctx.beginPath(); for (let i = 0; i <= end; i++) { const x = x0 + ((x1 - x0) * i) / n; if (i === 0) ctx.moveTo(x, y(i)); else ctx.lineTo(x, y(i)); }
      ctx.strokeStyle = '#a9d6ff'; ctx.lineWidth = 3; ctx.shadowColor = '#3d8bff'; ctx.shadowBlur = 14; ctx.stroke(); ctx.shadowBlur = 0;
      const xe = x0 + ((x1 - x0) * end) / n; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(xe, y(end), 5, 0, Math.PI * 2); ctx.fill();
    }
    ['Serving', 'Accuracy', 'Health'].forEach((w, i) => {
      const x = x0 + i * ((x1 - x0) / 3), on = live > 0.25 + i * 0.25;
      ctx.fillStyle = on ? '#9fe8c4' : 'rgba(169,214,255,.22)'; ctx.beginPath(); ctx.arc(x + 9, H - 46, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = on ? '#eaf4ff' : 'rgba(234,244,255,.4)'; ctx.font = '500 20px system-ui, sans-serif'; ctx.fillText(w, x + 26, H - 39);
    });
    s.tex.needsUpdate = true;
  };
  const logDrawn = useRef(-1);
  const drawLog = (rows: number) => {
    const s = r.log, { ctx, W, H } = s;
    face(s, 'Audit log');
    const rh = (H - 84) / 5;
    LOG_ROWS.forEach(([text, ok], i) => {
      const y = 76 + i * rh, on = i < rows, last = i === rows - 1;
      ctx.fillStyle = last ? (ok ? 'rgba(61,139,255,.22)' : 'rgba(255,180,92,.16)') : 'rgba(255,255,255,.035)'; rr(ctx, 22, y, W - 44, rh - 10, 12); ctx.fill();
      if (!on) { ctx.fillStyle = 'rgba(169,214,255,.1)'; rr(ctx, 64, y + (rh - 10) / 2 - 5, 190, 10, 5); ctx.fill(); return; }
      const cx = 44, cy = y + (rh - 10) / 2;
      ctx.strokeStyle = ok ? '#9fe8c4' : '#ffb45c'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.beginPath();
      if (ok) { ctx.moveTo(cx - 8, cy); ctx.lineTo(cx - 2, cy + 6); ctx.lineTo(cx + 9, cy - 7); } else { ctx.moveTo(cx - 7, cy - 7); ctx.lineTo(cx + 7, cy + 7); ctx.moveTo(cx + 7, cy - 7); ctx.lineTo(cx - 7, cy + 7); }
      ctx.stroke();
      ctx.fillStyle = ok ? '#eaf4ff' : '#ffd9a8'; ctx.font = '500 23px system-ui, sans-serif'; ctx.fillText(text, 66, cy + 8);
    });
    s.tex.needsUpdate = true;
  };
  useEffect(() => { drawMon(0, 0); drawLog(0); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useFrame(() => {
    const t = drive.t, dt = Math.min(drive.dt, 0.1);
    let p = drive.raw, ps = drive.p;
    if (ext) { p = ext.current; extS.current = extS.current < 0 ? p : extS.current + (p - extS.current) * (1 - Math.exp(-dt * 5)); ps = extS.current; }
    const k = 1 - Math.exp(-dt * 4);
    const b = smooth(clamp(ps / 0.07));
    const rp = clamp((p - 0.07) / 0.82), rps = clamp((ps - 0.07) / 0.82);
    const on = (i: number) => p > 0.07 && rp >= i / 5 - 0.002;
    let cur = -1; for (let i = 0; i < 6; i++) if (on(i)) cur = i;
    const finale = p > 0.94;
    for (let i = 0; i < 6; i++) {
      act.current[i] += ((i === cur && !finale ? 1 : 0) - act.current[i]) * k;
      // each layer's own clock: runs once the request has reached it, rewinds when the visitor scrolls back above it
      clk.current[i] = on(i) ? clk.current[i] + dt : 0;
      (r.pools[i].uniforms.uO as { value: number }).value = (on(i) ? 0.05 : 0) + act.current[i] * 0.2;
    }
    const lit = (i: number) => (on(i) ? 1 : 0);
    const A = act.current, C = clk.current;

    // 1 · the walls rise; a light runs round the top of the boundary while it is the subject
    r.walls.scale.y = Math.max(0.001, b);
    const per = 2 * (HW + HD), q = ((t * 1.5) % per + per) % per;
    if (q < HW) r.runner.position.set(-HW / 2 + q, WALL_H, -HD / 2); else if (q < HW + HD) r.runner.position.set(HW / 2, WALL_H, -HD / 2 + (q - HW));
    else if (q < 2 * HW + HD) r.runner.position.set(HW / 2 - (q - HW - HD), WALL_H, HD / 2); else r.runner.position.set(-HW / 2, WALL_H, HD / 2 - (q - 2 * HW - HD));
    r.runner.position.y = WALL_H * b;
    (r.runner.material as SpriteMaterial).opacity = b * (0.25 + 0.65 * Math.max(A[0], p < 0.075 || finale ? 1 : 0));
    r.capM.opacity = 0.4 + 0.35 * A[0];

    // the request walks the aisle (smoothed for the eye)
    const px = PATH_X0 + (PATH_X1 - PATH_X0) * rps;
    r.packet.position.set(px, 0.09 + 0.02 * Math.sin(t * 5), AISLE_Z); r.halo.position.copy(r.packet.position);
    const vis = ps > 0.07 && ps < 0.95 ? 1 : 0;
    r.packet.scale.setScalar(Math.max(0.001, vis)); (r.halo.material as SpriteMaterial).opacity = 0.8 * vis;
    const len = Math.max(0.001, px - PATH_X0); r.aisleLit.scale.x = len; r.aisleLit.position.x = PATH_X0 + len / 2;

    // 2 · cabinets wake one after another: the light bars climb, then breathe under load; load runs along the bus
    for (let cb = 0; cb < 4; cb++) {
      const w = smooth(span(C[1], cb * 0.45, cb * 0.45 + 0.9));
      for (let j = 0; j < 6; j++) {
        const up = clamp(w * 6.5 - j);
        const pulse = 0.5 + 0.5 * Math.max(0, Math.sin(t * 3.4 - j * 0.8 - cb * 1.3)) ** 2;
        const lv = 0.05 + up * (0.3 + 0.75 * pulse) * (0.75 + 0.25 * A[1]);
        c.setRGB(0.66 * lv, 0.84 * lv, 1.0 * lv); r.bars.setColorAt(cb * 6 + j, c);
      }
      const sv = 0.06 + w * (0.35 + 0.3 * A[1]);
      c.setRGB(0.4 * sv, 0.7 * sv, 1.0 * sv); r.seams.setColorAt(cb * 2, c); r.seams.setColorAt(cb * 2 + 1, c);
    }
    if (r.bars.instanceColor) r.bars.instanceColor.needsUpdate = true;
    if (r.seams.instanceColor) r.seams.instanceColor.needsUpdate = true;
    const awake = smooth(span(C[1], 1.6, 2.4));
    r.busM.opacity = 0.08 + 0.45 * awake;
    for (let j = 0; j < 5; j++) {
      const u = (t * 0.32 + j / 5) % 1;
      o.position.set(r.X[1] - 0.75 + u * 1.5, r.CH + 0.02, r.CZ + r.CD / 2 - 0.05); o.scale.setScalar(Math.max(0.001, awake * Math.sin(u * Math.PI))); o.updateMatrix(); r.load.setMatrixAt(j, o.matrix);
    }
    r.load.instanceMatrix.needsUpdate = true; o.scale.setScalar(1);
    // the CPU-first branch lights a moment after the cabinets
    const br = smooth(clamp((rp - 0.2) / 0.07)) * (p > 0.07 ? 1 : 0);
    r.cpus.forEach((s, j) => setServers(s, br, t + j));
    setStream(r.spur, br, t, 0.45, 1);

    // 3 · storage: drive lights wake array by array, and the single source of truth fills
    for (let j = 0; j < 72; j++) {
      const arr = Math.floor(j / 24), row = Math.floor((j % 24) / 2);
      const w = clamp((C[2] - arr * 0.5) * 3 - row * 0.22);
      const blink = Math.sin(t * (5 + (j % 7)) + j * 1.7) > 0.3 ? 1 : 0.3;
      const lv = 0.1 + w * (0.3 + 0.9 * blink);
      if (j % 5 === 0 && w > 0.5) c.setRGB(1.2 * lv, 0.85 * lv, 0.5 * lv); else c.setRGB(0.5 * lv, 0.8 * lv, 1.5 * lv);
      r.dLeds.setColorAt(j, c);
    }
    if (r.dLeds.instanceColor) r.dLeds.instanceColor.needsUpdate = true;
    const fill = smooth(span(C[2], 0.8, 3.6));
    r.tFill.scale.y = Math.max(0.001, fill); r.tFillM.opacity = 0.22 + 0.3 * fill + 0.1 * Math.sin(t * 2);
    for (let j = 0; j < 5; j++) {
      const u = (t * 0.25 + j / 5) % 1;
      o.position.set(r.TR.x, 0.09 + u * 0.7 * fill, r.TR.z); o.scale.setScalar(Math.max(0.001, fill * Math.sin(u * Math.PI))); o.updateMatrix(); r.tDisc.setMatrixAt(j, o.matrix);
    }
    r.tDisc.instanceMatrix.needsUpdate = true; o.scale.setScalar(1);
    setStream(r.feed, lit(2) * (0.4 + 0.6 * A[2]), t, 0.5, 1);

    // 4 · the platform, in order: register → index → serve → monitor (a 9 s loop while it is read)
    const T4 = on(3) ? C[3] % 9 : 0;
    const first4 = C[3] < 9;
    const s4 = !on(3) ? -1 : T4 < 1.8 ? 0 : T4 < 3.6 ? 1 : T4 < 5.6 ? 2 : 3;
    const regIn = on(3) ? (first4 ? smooth(span(T4, 0.2, 1.2)) : 1) : 0;
    for (let j = 0; j < 9; j++) {
      r.slotAt(j, v2); const isNew = j === 4;
      const sc = isNew ? regIn * (1 - smooth(span(T4, 3.6, 4.0)) * (1 - smooth(span(T4, 8.2, 8.9)))) : 1;
      o.position.copy(v2); o.scale.setScalar(Math.max(0.001, sc)); o.updateMatrix(); r.slots.setMatrixAt(j, o.matrix);
      const lv = isNew ? 0.9 + 0.5 * Math.sin(t * 5) * (s4 === 0 ? 1 : 0) : 0.1 + 0.16 * lit(3) + 0.06 * Math.sin(t * 1.3 + j);
      if (isNew) c.setRGB(0.75 * lv, 0.9 * lv, 1.3 * lv); else c.setRGB(0.25 * lv, 0.5 * lv, 1.0 * lv);
      r.slots.setColorAt(j, c);
    }
    r.slots.instanceMatrix.needsUpdate = true; if (r.slots.instanceColor) r.slots.instanceColor.needsUpdate = true; o.scale.setScalar(1);
    r.regEdgeM.opacity = 0.2 + (s4 === 0 ? 0.6 : 0.1 * lit(3));
    const idxOn = on(3) ? (first4 ? smooth(span(T4, 1.8, 2.6)) : 1) : 0;
    r.idxSpin.rotation.y += dt * (0.25 + idxOn * (s4 === 1 ? 2.4 : 0.7));
    for (let j = 0; j < 14; j++) {
      const sweep = Math.max(0, Math.sin(t * 4 - j * 0.9)) ** 4;
      const lv = 0.07 + idxOn * (0.22 + (s4 === 1 ? 0.9 : 0.25) * sweep);
      c.setRGB(0.55 * lv, 0.8 * lv, 1.2 * lv); r.tiles.setColorAt(j, c);
    }
    if (r.tiles.instanceColor) r.tiles.instanceColor.needsUpdate = true;
    r.idxCoreM.opacity = 0.12 + idxOn * (s4 === 1 ? 0.75 : 0.35);
    setStream(r.regToIdx, s4 === 1 ? 1 : 0.15 * lit(3), t, 0.7, 1);
    // the model leaves the registry for its serving ring
    r.slotAt(4, v); v2.set(r.SRV.x, 0.36, r.SRV.z);
    const fly = smooth(span(T4, 3.6, 4.8)), back = smooth(span(T4, 8.2, 8.9));
    arc(r.token.position, v, v2, on(3) ? fly : 0, 0.42);
    const tokVis = on(3) ? smooth(span(T4, 3.5, 3.8)) * (1 - back) : 0;
    r.token.scale.setScalar(Math.max(0.001, tokVis * (0.65 + 0.35 * fly)));
    r.token.rotation.y = t * 0.9; r.tokM.emissiveIntensity = 0.5 + 0.5 * fly;
    const served = on(3) ? smooth(span(T4, 4.7, 5.3)) * (1 - back) : 0;
    r.ringM.opacity = 0.1 + served * (0.55 + 0.25 * Math.sin(t * 3.4));
    r.ring.rotation.y = t * 0.8; r.ring2.rotation.y = -t * 0.5; r.ring2.scale.setScalar(1.25 + 0.08 * Math.sin(t * 2.2));
    r.pedTopM.opacity = 0.12 + 0.6 * served;
    setStream(r.serve, served, t, 0.8, 1);
    const live = on(3) ? (first4 ? smooth(span(T4, 5.6, 7.4)) : 1) : 0;
    const mk = live <= 0.001 ? 0 : A[3] < 0.2 && !finale ? 1 : Math.floor(t * 9) + 2; // the trace is redrawn nine times a second while it is watched
    if (mk !== monDrawn.current) { monDrawn.current = mk; drawMon(live, t); }

    // 5 · security, in order (a 12.5 s loop): allowed → refused → field masked → officer signs off → the boundary holds
    const T5 = on(4) ? C[4] % 12.5 : 0;
    const first5 = C[4] < 12.5;
    const s5 = !on(4) ? -1 : T5 < 2.7 ? 0 : T5 < 5.6 ? 1 : T5 < 7.6 ? 2 : T5 < 9.6 ? 3 : 4;
    // request one: walks up, is read, passes
    const a1 = span(T5, 0.15, 1.1), a2 = span(T5, 1.7, 2.6);
    const ax = r.GX - 1.1 + smooth(a1) * 0.92 + smooth(a2) * 0.95;
    r.reqs[0].position.set(ax, 0.1, AISLE_Z); r.reqHalo[0].position.copy(r.reqs[0].position);
    const aV = on(4) ? span(T5, 0.1, 0.4) * (1 - span(T5, 2.3, 2.7)) : 0;
    r.reqM[0].opacity = aV; (r.reqHalo[0].material as SpriteMaterial).opacity = aV * 0.7;
    // request two: walks up, is read, the bars close, it turns back
    const b1 = span(T5, 2.9, 3.8), b2 = span(T5, 4.5, 5.5);
    const bx = r.GX - 1.1 + smooth(b1) * 0.92 - smooth(b2) * 0.8;
    r.reqs[1].position.set(bx, 0.1, AISLE_Z); r.reqHalo[1].position.copy(r.reqs[1].position);
    const bV = on(4) ? span(T5, 2.85, 3.15) * (1 - span(T5, 5.1, 5.6)) : 0;
    r.reqM[1].opacity = bV; (r.reqHalo[1].material as SpriteMaterial).opacity = bV * 0.7;
    const readA = on(4) ? span(T5, 1.0, 1.2) * (1 - span(T5, 1.9, 2.3)) : 0, readB = on(4) ? span(T5, 3.7, 3.9) * (1 - span(T5, 5.0, 5.5)) : 0;
    const refuse = on(4) ? span(T5, 4.1, 4.3) * (1 - span(T5, 5.2, 5.6)) : 0;
    const atGate = Math.abs(px - r.GX), passing = atGate < 0.3 && vis ? 1 - atGate / 0.3 : 0;
    r.scan.position.x = readA > 0 ? -0.04 + 0.08 * span(T5, 1.0, 1.8) : readB > 0 ? -0.04 + 0.05 * span(T5, 3.7, 4.2) : 0;
    c.set(refuse > 0.3 ? AMBER : ICE); r.scanM.color.copy(c);
    r.scanM.opacity = Math.max(passing * 0.4, (readA * 0.26 + readB * (0.3 - 0.1 * refuse)) * (0.3 + 0.7 * A[4]), lit(4) * 0.04);
    const lampC = r.lampM.color; lampC.set(ICE); if (refuse > 0) lampC.lerp(c.set(AMBER), refuse); else if (readA > 0 && T5 > 1.5) lampC.lerp(c.set('#b9f5d8'), readA);
    r.lampM.opacity = 0.3 + 0.3 * lit(4) + 0.4 * Math.max(readA, readB);
    r.barM.opacity = refuse * 0.95;
    const rows = !on(4) ? 0 : !first5 && T5 < 1.9 ? 5 : T5 < 1.9 ? 0 : T5 < 4.3 ? 1 : T5 < 6.5 ? 2 : T5 < 8.6 ? 3 : T5 < 10.6 ? 4 : 5;
    const shown = !first5 && T5 < 1.9 ? 5 : rows;
    if (shown !== logDrawn.current) { logDrawn.current = shown; drawLog(shown); }
    const writing = on(4) ? Math.max(span(T5, 1.6, 1.9) * (1 - span(T5, 2.4, 2.8)), span(T5, 4.0, 4.3) * (1 - span(T5, 4.9, 5.3))) : 0;
    setStream(r.logLink, Math.max(writing, 0.12 * lit(4)), t, 1.1, 1);
    // privacy: the mask slides over the personal field
    const masked = !on(4) ? 0 : !first5 && T5 < 5.8 ? 1 - smooth(span(T5, 0.2, 0.8)) : smooth(span(T5, 5.8, 6.7));
    r.mask.scale.x = Math.max(0.001, clamp(masked)); r.maskM.emissiveIntensity = 0.45 + (s5 === 2 ? 0.5 + 0.2 * Math.sin(t * 4) : 0);
    r.cardEdgeM.opacity = 0.22 + (s5 === 2 ? 0.6 : 0.1 * lit(4));
    // human oversight: the officer's tick
    const signed = on(4) ? (first5 ? smooth(span(T5, 7.8, 8.5)) : T5 > 7.8 ? smooth(span(T5, 7.8, 8.5)) : 1 - smooth(span(T5, 0, 0.5))) : 0;
    r.tickM.opacity = signed; r.deskTopM.opacity = 0.22 + 0.2 * lit(4) + (s5 === 3 ? 0.4 : 0);
    const ripple = span(T5, 8.3, 9.5); r.offRing.scale.setScalar(1 + ripple * 0.9); r.offRingM.opacity = on(4) && ripple > 0 && ripple < 1 ? (1 - ripple) * 0.7 : 0;
    // data sovereignty: the boundary behind the gate holds, a sheet of light standing on it for a moment
    const hold = on(4) ? span(T5, 9.7, 10.2) * (1 - span(T5, 11.6, 12.4)) : 0;
    r.holdM.opacity = hold * 0.9; r.sheetM.opacity = hold * (0.1 + 0.04 * Math.sin(t * 6));

    // 6 · keys turn round the vault under its shield; the links back into the hall are sealed
    const g6 = smooth(span(C[5], 0, 1.4));
    r.lattice.rotation.set(t * 0.25, t * 0.4, 0);
    r.latM.opacity = 0.16 + g6 * 0.55; r.coreM.opacity = 0.15 + g6 * (0.6 + 0.25 * Math.sin(t * 2.6));
    r.keys.forEach((km, j) => {
      const a = t * (j ? -0.9 : 1.1) + j * 2, tilt = j ? -0.5 : 0.5;
      km.position.set(r.VP.x + Math.cos(a) * 0.23, r.VP.y + Math.sin(a) * 0.23 * Math.sin(tilt) * (j ? -1 : 1), r.VP.z + Math.sin(a) * 0.23 * Math.cos(tilt));
      km.rotation.set(t, t * 1.3, 0);
    });
    r.keyM.opacity = 0.12 + 0.88 * g6; r.orbM.opacity = 0.06 + 0.3 * g6; r.vSeamM.opacity = 0.15 + 0.6 * g6;
    const sp = (C[5] % 3.2) / 3.2;
    r.shield.rotation.y = t * 0.08; r.shieldM.opacity = 0.03 + g6 * (0.16 + 0.3 * (1 - sp) * (1 - sp));
    (r.shieldPoolM.uniforms.uO as { value: number }).value = g6 * (0.1 + 0.12 * (1 - sp));
    r.sealed.forEach((s) => setStream(s, g6, t, 0.3, -1));

    // STPI is linked as soon as the hall is up
    r.winM.opacity = 0.15 + 0.6 * lit(0);
    setStream(r.link, lit(0), t, 0.35, 1);

    // camera: the whole hall at the start and at the end, otherwise following the request down the aisle
    const narrow = size.width / Math.max(1, size.height) < 1.3;
    const tight = size.width < 520;
    const over = p < 0.075 || finale ? 1 : 0;
    const fx = clamp(px + 0.3, PATH_X0 + 0.9, PATH_X1 - 0.35);
    // while a layer is read the camera rests on that layer's own centre (its modules sit behind the aisle)
    const rest = cur >= 1 && cur <= 4 ? r.X[cur] + (cur === 4 ? 0.05 : 0.08) : fx;
    const settle = cur >= 1 && cur <= 4 ? clamp(1 - Math.abs(px - r.X[cur] - 0.5) / 0.9) : 0;
    const tx = over ? 0.3 : fx + (rest - fx) * settle, tz = over ? 0.55 : -0.2;
    const e = 1 - Math.exp(-dt * 2.2);
    look.x += (tx - look.x) * e; look.z += (tz - look.z) * e; look.y = 0;
    const closeUp = cur === 3 || cur === 4 ? 1.06 : 0.98;
    dist.current += ((over ? 2.5 : closeUp) * (narrow ? 1.32 : 1) - dist.current) * e;
    camera.position.set(look.x + FOLLOW.x * dist.current + drive.px * 0.2, look.y + FOLLOW.y * dist.current - drive.py * 0.1, look.z + FOLLOW.z * dist.current);
    camera.lookAt(look);

    // layer names above each part; the current one lit, done ones readable, later ones quiet
    const LX = [PATH_X0 + 0.2, r.X[1], r.X[2] - 0.24, r.X[3], r.X[4], r.X[5] + 0.05];
    const LY = [WALL_H + 0.18, 1.22, 1.0, 1.12, 1.34, 1.26];
    const LZ = [AISLE_Z, -0.5, -0.5, -1.0, -0.9, -0.38];
    for (let i = 0; i < 6; i++) {
      if (over) v.set(LX[i], 0.75 + (i % 2) * 0.6, -0.6); else v.set(LX[i], LY[i] - 0.25, LZ[i]); // in the overview the names step up and down so neighbours never touch
      const d = Math.abs(LX[i] - look.x);
      const near = clamp(1.5 - d / (narrow ? 1.6 : 2.4));
      // riding above the phone spine the overview is too small for six names: the list beneath already names every layer
      let o2 = over ? (ext ? 0 : 0.8 * b) : (i === cur ? 1 : on(i) ? 0.55 : 0.34) * near;
      // a phone-width stage has room for one name: the layer being read. Its neighbours fade out instead of lying across it.
      if (tight) { lo.current[i] += ((over || i !== cur ? 0 : near) - lo.current[i]) * e; o2 = lo.current[i]; }
      place(i, v, o2, 'c', i === cur && !over);
    }
    v.set(r.X[1] + 1.0, 0.3 - 0.25, -1.2); place(6, v, over ? 0 : 0.85 * clamp(1.5 - Math.abs(r.X[1] - look.x) / 2.4) * br, 'c', br > 0.5 && cur === 1);
    v.set(STPI.x, 0.62 - 0.25, STPI.z); place(7, v, (over ? 0.75 : 0.7 * clamp(1.5 - Math.abs(STPI.x - look.x) / 2.4)) * b, 'c', cur === 0 && !over);

    // the parts of the layer being read, each named where it stands; the one playing is lit
    const subT = (i: number, p: Vector3, o: number, a: 'l' | 'r' | 'c', isOn: boolean) => {
      // phone width: only the part that is playing is named
      if (tight) { const L = lo.current; L[8 + i] += ((isOn ? Math.min(1, o / 0.85) : 0) - L[8 + i]) * e; o = L[8 + i]; }
      sub(i, p, o, a, isOn);
    };
    const y0 = -0.25, a4 = over ? 0 : A[3], a5 = over ? 0 : A[4];
    v.set(r.REG.x, 0.72 + y0, r.REG.z); subT(0, v, a4 * 0.85, 'c', s4 === 0);
    v.set(r.IDX.x, 0.6 + y0, r.IDX.z); subT(1, v, a4 * 0.85, 'c', s4 === 1);
    v.set(r.SRV.x + 0.26, 0.2 + y0, r.SRV.z + 0.1); subT(2, v, a4 * 0.85, 'l', s4 === 2);
    v.set(r.MON.x, 0.94 + y0, r.MON.z); subT(3, v, a4 * 0.85, 'c', s4 === 3);
    v.set(r.GX, 0.93 + y0, AISLE_Z); subT(4, v, a5 * 0.85, 'c', s5 === 0 || s5 === 1);
    v.set(r.LOG.x, 0.98 + y0, r.LOG.z); subT(5, v, a5 * 0.85, 'c', writing > 0.3);
    v.set(r.REC.x, 0.74 + y0, r.REC.z); subT(6, v, a5 * 0.85, 'c', s5 === 2);
    v.set(r.OFF.x + 0.24, 0.3 + y0, r.OFF.z); subT(7, v, a5 * 0.85, 'l', s5 === 3);
    v.set(r.GX + 0.85, WALL_H + 0.42 + y0, -HD / 2); subT(8, v, a5 * (0.5 + 0.5 * hold), 'c', s5 === 4);
    v.set(r.TR.x, 0.96 + y0, r.TR.z); subT(9, v, (over ? 0 : A[2]) * 0.85 * fill, 'c', fill > 0.9);
    v.set(r.VP.x - 0.1, 0.16 + y0, r.VP.z + 0.62); subT(10, v, (over ? 0 : A[5]) * 0.85 * g6, 'c', g6 > 0.9);
  });

  return <group position={[0, -0.25, 0]}><primitive object={r.root} /></group>;
}

/** The infrastructure hall, pinned to a Route section (an element marked data-pin). */
export default function Facility({ titles, className = '' }: { titles: string[]; className?: string }) {
  const ext = useContext(SceneProgress);
  return (
    <SceneCanvas mode="pin" className={className} camera={{ position: [2.6, 5.4, 9.6], fov: 30 }} fog={[12, 30]} fogColor="#0b0f18" envIntensity={0.8}
      label="A miniature hall in dark glass and metal: its walls are the sovereign hosting environment; a request walks the aisle past accelerator cabinets that wake in turn, a CPU-first branch, storage arrays filling a single source of truth, an AI platform that registers, indexes, serves and monitors a model, a security gate that lets one request through and refuses the next while an audit log records both, and a quantum-safe vault under a shield; STPI is linked from outside">
      <Studio keyLight={1.55} rim={1.3} />
      <Hall titles={titles} ext={ext} />
    </SceneCanvas>
  );
}
