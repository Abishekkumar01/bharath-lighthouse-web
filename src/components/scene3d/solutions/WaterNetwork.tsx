'use client';
import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SceneCanvas, Rig, useDrive, useLabels, clamp } from '../core';
import { CAM, COL, Flows, Ping, Plinth, SpinIn, Studio, V, box, cycle, cyl, landed, merge, rbox, tube, useShadows, waterMat, win, type FlowPath } from './kit';
import { DK, Deck, ModPad, Packets, glowMat, lit, route, span, type Fire, type Pool } from './DefencePerimeter';

/* Water & infrastructure: every barrage, main and tank on one live map.
   A modular model in dark graphite and light: each part of the network
   stands on its own lit pad (barrage, reservoir, pump house, hill tank,
   three village tanks, the irrigated fields), joined by canals and mains
   with water moving through them. At the centre, raised above everything,
   the live map mirrors the network: each station reports to it and its node
   lights. Then the beat the page is about: a village tank runs low, turns
   amber, its alert travels to the map, the map flags it, water is sent down
   the mains and the tank refills. */

/** a flat strip that follows points on the ground, uv.x along its length */
function ribbon(pts: THREE.Vector3[], width: number, y: number) {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.3);
  const n = 48; const P = curve.getSpacedPoints(n);
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)];
    const tx = b.x - a.x, tz = b.z - a.z; const l = Math.hypot(tx, tz) || 1;
    const nx = -tz / l, nz = tx / l;
    pos.push(P[i].x + nx * width / 2, y, P[i].z + nz * width / 2, P[i].x - nx * width / 2, y, P[i].z - nz * width / 2);
    uv.push(i / n, 0, i / n, 1);
    if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const nn = g.getAttribute('normal'); for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0);
  return { g, len: curve.getLength(), curve };
}

const RING = 2.6;
const at = (deg: number, r = RING) => { const a = (deg * Math.PI) / 180; return { x: Math.cos(a) * r, z: Math.sin(a) * r }; };
const ST = {
  barrage: { ...at(190), r: 1.0 },
  reservoir: { ...at(242.5), r: 1.0 },
  pump: { ...at(288.9), r: 0.72 },
  hill: { ...at(334.2), r: 0.95 },
  v1: { ...at(18.3), r: 0.67 },
  v2: { ...at(56.2), r: 0.67 },
  v3: { ...at(94.1), r: 0.67 },
  fields: { ...at(138.2), r: 0.95 },
};
type Key = keyof typeof ST;
const KEYS = Object.keys(ST) as Key[];
const VILLAGES: Key[] = ['v1', 'v2', 'v3'];
const MAP_Y = 0.86, MAP_R = 1.08, MAP_S = 0.36;
const MINT = '#dcecff';
/** points along the ring from one angle to another (degrees), rising from y0 to y1 */
function arc(d0: number, d1: number, r: number, y0: number, y1: number, n: number) {
  if (d1 < d0 && d0 - d1 > 180) d1 += 360;
  return Array.from({ length: n }, (_, i) => { const t = i / (n - 1); const a = ((d0 + (d1 - d0) * t) * Math.PI) / 180; return V(Math.cos(a) * r, y0 + (y1 - y0) * t * t, Math.sin(a) * r); });
}

function VillageTank({ k, level, alarm }: { k: Key; level: React.MutableRefObject<number>; alarm?: React.MutableRefObject<number> }) {
  const dk = DK();
  const s = ST[k];
  const col = useRef<THREE.Mesh>(null);
  const colMat = useMemo(() => lit('#5fa4f2'), []);
  const winMat = useMemo(() => lit('#9cc9ff'), []);
  const ghost = useMemo(() => lit('#5fa4f2', 0.14), []);
  const ice = useMemo(() => new THREE.Color('#5fa4f2'), []), amber = useMemo(() => new THREE.Color(COL.amber), []);
  const legs = useMemo(() => merge([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [cyl(0.014, 0.02, 0.4, 8), a * 0.1, 0, b * 0.1] as [THREE.BufferGeometry, number, number, number])), []);
  const face = Math.atan2(CAM.pos[0] - s.x, CAM.pos[2] - s.z);
  useFrame(() => {
    if (!col.current) return;
    col.current.scale.set(1, clamp(level.current, 0.05, 1), 1);
    colMat.color.copy(ice).lerp(amber, alarm ? alarm.current : 0);
  });
  return (
    <group position={[s.x, 0.06, s.z]} rotation={[0, face, 0]} scale={1.3}>
      {/* an overhead tank in dark glass: the lit column inside is the water it holds */}
      <group position={[-0.1, 0, -0.04]}>
        <mesh geometry={legs} material={dk.pipe} />
        <mesh geometry={cyl(0.2, 0.2, 0.025, 32)} material={dk.bodyHi} position={[0, 0.39, 0]} />
        <mesh ref={col} geometry={cyl(0.15, 0.15, 0.3, 32)} material={colMat} position={[0, 0.415, 0]} />
        <mesh geometry={cyl(0.148, 0.148, 0.3, 32)} material={ghost} position={[0, 0.415, 0]} />
        <mesh geometry={cyl(0.19, 0.19, 0.31, 32)} material={dk.glass} position={[0, 0.41, 0]} />
        <mesh geometry={cyl(0.194, 0.194, 0.012, 32)} material={colMat} position={[0, 0.405, 0]} />
        <mesh geometry={cyl(0.194, 0.194, 0.008, 32)} material={winMat} position={[0, 0.712, 0]} />
        <mesh geometry={cyl(0.05, 0.205, 0.07, 32)} material={dk.body} position={[0, 0.72, 0]} />
      </group>
      {/* two homes it serves */}
      <group position={[0.25, 0, 0.16]}>
        <mesh geometry={rbox(0.2, 0.13, 0.17, 0.035)} material={dk.bodyHi} />
        <mesh geometry={box(0.11, 0.035, 0.004)} material={winMat} position={[0, 0.06, 0.086]} />
      </group>
      <group position={[0.17, 0, -0.2]} rotation={[0, 0.5, 0]}>
        <mesh geometry={rbox(0.17, 0.11, 0.15, 0.03)} material={dk.bodyHi} />
        <mesh geometry={box(0.09, 0.03, 0.004)} material={winMat} position={[0, 0.05, 0.076]} />
      </group>
    </group>
  );
}

function World() {
  const dk = DK();
  const drive = useDrive();
  const { size } = useThree();
  const root = useRef<THREE.Group>(null);
  useShadows(root);
  const place = useLabels(useMemo(() => ['Barrage', 'Reservoir', 'Rising main', 'Hill tank', 'Village tanks', 'Low level alert', 'Irrigation', 'One live map'], []), 's3-l-sol');

  const w = useMemo(() => {
    const pond = waterMat({ world: true });
    const resW = waterMat({ world: true, mid: '#2465b0' });
    const canalMats: THREE.ShaderMaterial[] = [];
    const strip = (pts: THREE.Vector3[], width: number, flow = 1) => { const r = ribbon(pts, width, 0.072); const mat = waterMat({ len: r.len, flow }); canalMats.push(mat); return { ...r, mat }; };
    // barrage: a curved wall with lit gates, the river standing behind it
    const dam = new THREE.CylinderGeometry(0.62, 0.62, 0.34, 64, 1, true, Math.PI * 0.62, Math.PI * 0.76); dam.translate(0, 0.17, 0);
    const damTop = new THREE.TorusGeometry(0.62, 0.035, 8, 64, Math.PI * 0.76); damTop.rotateX(Math.PI / 2); damTop.rotateY(Math.PI * 0.88); damTop.translate(0, 0.34, 0);
    const gates: Array<[THREE.BufferGeometry, number, number, number, number]> = [];
    for (let i = 0; i < 5; i++) { const a = Math.PI * 0.62 + Math.PI * 0.76 * ((i + 0.5) / 5); gates.push([box(0.07, 0.16, 0.006), Math.sin(a) * 0.6, 0.07, Math.cos(a) * 0.6, a]); }
    const gateGeo = merge(gates);
    const river = new THREE.CircleGeometry(0.6, 48, Math.PI * 0.12, Math.PI * 0.76); river.rotateX(-Math.PI / 2);
    // reservoir basin
    const basin = new THREE.CylinderGeometry(0.66, 0.7, 0.18, 72, 1, true); basin.translate(0, 0.09, 0);
    const rim = new THREE.TorusGeometry(0.67, 0.032, 8, 96); rim.rotateX(Math.PI / 2); rim.translate(0, 0.18, 0);
    const disk = new THREE.CircleGeometry(0.66, 72); disk.rotateX(-Math.PI / 2);
    // the hill under the hill tank
    const mound = new THREE.SphereGeometry(1, 40, 18, 0, Math.PI * 2, 0, Math.PI / 2);
    // conduits: canal from barrage to reservoir and to the fields; pipes from reservoir to pump, up to the hill, out to the villages
    // every conduit follows the ring between neighbouring pads, so the layout stays a clean circle
    const canal = strip(arc(207, 225, RING, 0, 0, 6), 0.17, 1.3);
    const toFields = strip(arc(173, 155, RING, 0, 0, 6), 0.14, 1.0);
    const feedPts = arc(261, 277, RING, 0.13, 0.13, 6);
    const risePts = arc(301, 327, RING, 0.15, 0.58, 8);
    const mainsPts = [arc(342, 8, RING, 0.36, 0.13, 7), arc(30, 45, RING, 0.13, 0.13, 6), arc(68, 83, RING, 0.13, 0.13, 6)];
    const feed = tube(feedPts, 0.03, 32), rising = tube(risePts, 0.034, 48);
    const mains = mainsPts.map((p) => tube(p, 0.022, 40));
    // irrigated fields: crop rows clipped to the round pad
    const rows: Array<[THREE.BufferGeometry, number, number, number, number]> = [];
    for (let k = 0; k < 9; k++) { const z = -0.62 + k * 0.155; const half = Math.sqrt(Math.max(0, 0.74 * 0.74 - z * z)); if (half < 0.15) continue; rows.push([rbox(half * 2 - 0.08, 0.035, 0.05, 0.02), 0, 0.06, z, 0]); }
    const rowGeo = merge(rows);
    const chans: Array<[THREE.BufferGeometry, number, number, number, number]> = [];
    for (let k = 0; k < 8; k++) { const z = -0.62 + (k + 0.5) * 0.155; const half = Math.sqrt(Math.max(0, 0.74 * 0.74 - z * z)); if (half < 0.15) continue; chans.push([box(half * 2 - 0.1, 0.006, 0.018), 0, 0.064, z, 0]); }
    const chanGeo = merge(chans);
    // the hill's contour lines, and the map's pedestal seams and light cone
    const contours = merge([0.07, 0.15, 0.23, 0.3].map((y) => { const rr = 0.72 * Math.sqrt(1 - (y / 0.36) ** 2) + 0.004; const tg = new THREE.TorusGeometry(rr, 0.006, 6, 72); tg.rotateX(Math.PI / 2); return [tg, 0, y, 0, 0] as [THREE.BufferGeometry, number, number, number, number]; }));
    const cone = new THREE.CylinderGeometry(MAP_R * 0.94, 0.2, MAP_Y - 0.16, 64, 1, true); cone.translate(0, (MAP_Y - 0.16) / 2 + 0.1, 0);
    const pedSeams = merge([0.2, 0.38, 0.56].map((y) => { const rr = 0.42 - (y / (MAP_Y - 0.06)) * 0.16 + 0.004; return [cyl(rr, rr, 0.014, 48), 0, y, 0, 0] as [THREE.BufferGeometry, number, number, number, number]; }));
    // the live map: the network drawn small, in light
    const mp = (k: Key) => V(ST[k].x * MAP_S, 0, ST[k].z * MAP_S);
    const links: [Key, Key][] = [['barrage', 'reservoir'], ['reservoir', 'pump'], ['pump', 'hill'], ['hill', 'v1'], ['hill', 'v2'], ['hill', 'v3'], ['barrage', 'fields']];
    const lp: number[] = [];
    links.forEach(([a, b]) => { const p = mp(a), q = mp(b); lp.push(p.x, 0, p.z, q.x, 0, q.z); });
    const mapLines = new THREE.BufferGeometry(); mapLines.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    const mapRim = new THREE.TorusGeometry(MAP_R, 0.014, 8, 128); mapRim.rotateX(Math.PI / 2);
    const mapRim2 = new THREE.TorusGeometry(MAP_R * 0.62, 0.005, 6, 96); mapRim2.rotateX(Math.PI / 2);
    const sweep = new THREE.CircleGeometry(MAP_R * 0.97, 48, 0, 0.7); sweep.rotateX(-Math.PI / 2);
    const node = new THREE.SphereGeometry(0.052, 16, 10);
    return { pond, resW, canalMats, dam, damTop, gateGeo, river, basin, rim, disk, mound, canal, toFields, feed, rising, mains, feedPts, risePts, mainsPts, rowGeo, chanGeo, contours, cone, pedSeams, mapLines, mapRim, mapRim2, sweep, node, mp };
  }, []);

  const mat = useMemo(() => ({
    wall: new THREE.MeshStandardMaterial({ color: '#172130', roughness: 0.34, metalness: 0.7, side: THREE.DoubleSide }),
    mapGlass: new THREE.MeshStandardMaterial({ color: '#060d19', roughness: 0.3, metalness: 0.4, transparent: true, opacity: 0.94, envMapIntensity: 0.9 }),
    mapLine: new THREE.LineBasicMaterial({ color: COL.ice, transparent: true, opacity: 0, toneMapped: false }),
    rim: lit(COL.ice, 0),
    sweep: glowMat('#6fb2ff', 0),
    cone: glowMat('#3d8bff', 0),
    seams: lit('#bfe0ff', 0),
    gates: lit('#bfe0ff'),
    contour: lit(COL.ice, 0.22),
    chan: lit('#4f9bf5', 0.5),
    padRings: KEYS.map(() => lit(COL.ice, 0.3)),
    nodes: KEYS.map(() => lit(COL.ice)),
    crop: new THREE.MeshLambertMaterial({ color: '#0a1614' }),
    terrain: new THREE.MeshLambertMaterial({ color: '#0b111a' }),
  }), []);

  const paths = useMemo<FlowPath[]>(() => {
    const water: FlowPath[] = [
      { pts: w.canal.curve.getSpacedPoints(10).map((p) => p.clone().setY(0.1)), count: 2, speed: 0.42, size: 0.1 },
      { pts: w.toFields.curve.getSpacedPoints(10).map((p) => p.clone().setY(0.1)), count: 2, speed: 0.36, size: 0.09, phase: 0.4 },
      { pts: w.feedPts.map((p) => p.clone().setY(p.y + 0.04)), count: 2, speed: 0.4, size: 0.1 },
      { pts: w.risePts.map((p) => p.clone().setY(p.y + 0.045)), count: 3, speed: 0.48, size: 0.12 },
      ...w.mainsPts.map((ps, i) => ({ pts: ps.map((p) => p.clone().setY(p.y + 0.03)), count: 2, speed: 0.38, size: 0.09, phase: i * 0.3 })),
    ];
    // each station reports to the live map (in mint, so readings never read as water)
    const report: FlowPath[] = KEYS.map((k, i) => {
      const s = ST[k]; const q = w.mp(k);
      const top = k === 'hill' ? 0.95 : k.startsWith('v') ? 0.85 : 0.5;
      return { pts: [V(s.x * 0.86, top, s.z * 0.86), V(s.x * 0.6, MAP_Y + 0.45, s.z * 0.6), V(q.x, MAP_Y + 0.08, q.z)], count: 1, speed: 0.36, size: 0.09, phase: i * 0.125, color: MINT };
    });
    return [...water, ...report];
  }, [w]);

  // the alert's route to the map, and the mains the refill runs down
  const cues = useMemo(() => {
    const s3 = ST.v3, q = w.mp('v3');
    const alert = route(V(s3.x * 0.9, 0.95, s3.z * 0.9), V(s3.x * 0.62, MAP_Y + 0.55, s3.z * 0.62), V(q.x, MAP_Y + 0.07, q.z));
    const mains = w.mainsPts.map((ps) => route(...ps.map((p) => p.clone().setY(p.y + 0.03))));
    return { alert, mains };
  }, [w]);
  const pools = useMemo<Pool[]>(() => KEYS.map((k) => ({ x: ST[k].x, z: ST[k].z, r: ST[k].r * 0.95, c: '#2f6fe0', i: 0.12 })), []);
  const deckGain = useRef(0);
  const seq = useRef({ c: -1, live: 0 });
  const amberC = useMemo(() => new THREE.Color(COL.amber), []), iceC = useMemo(() => new THREE.Color('#cfe6ff'), []);

  const levels = useMemo(() => VILLAGES.map(() => ({ current: 0.2 }) as React.MutableRefObject<number>), []);
  const alarm = useRef(0);
  const disk = useRef<THREE.Mesh>(null), sweep = useRef<THREE.Mesh>(null);
  const v = useMemo(() => new THREE.Vector3(), []);
  const ice = useMemo(() => new THREE.Color(COL.ice), []), amber = useMemo(() => new THREE.Color(COL.amber), []), mint = useMemo(() => new THREE.Color(MINT), []);

  useFrame(() => {
    const t = drive.t, it = drive.intro;
    for (const mt of [w.pond, w.resW, ...w.canalMats]) mt.uniforms.uT.value += drive.dt;
    const show = landed(it);
    const live = clamp((it - 2.0) / 0.9);
    // tanks fill once the network is live; the third runs low each cycle, is flagged, then refills
    const fill = clamp((it - 2.8) / 4);
    const c = cycle(it, 6.5, 12);
    const low = win(c, 2.0, 8.2, 1.2);
    const a = win(c, 3.0, 8.4, 0.5);
    // the map learns of it only once the alert has arrived
    const flagged = win(c, 4.3, 8.6, 0.4);
    alarm.current = a;
    seq.current.c = c; seq.current.live = live;
    deckGain.current = clamp((it - 0.6) / 1.6);
    levels.forEach((lv, i) => { lv.current = 0.2 + 0.62 * fill + 0.05 * Math.sin(t * 0.4 + i * 2) - (i === 2 ? 0.66 * low : 0); });
    if (disk.current) disk.current.position.y = 0.1 + 0.02 * Math.sin(t * 0.25);
    // the map: its rim and lines come up as the model lands; a slow sweep reads the network
    mat.rim.opacity = 0.9 * live; mat.mapLine.opacity = 0.85 * live;
    mat.sweep.opacity = 0.2 * live;
    mat.cone.opacity = live * (0.07 + 0.03 * Math.sin(t * 0.8));
    mat.seams.opacity = live * (0.5 + 0.3 * Math.sin(t * 1.3));
    mat.chan.opacity = 0.22 + 0.3 * live * (0.5 + 0.5 * Math.sin(t * 1.1));
    if (sweep.current) sweep.current.rotation.y = -t * 0.6;
    // a station's pad ring and its map node brighten as its reading arrives
    KEYS.forEach((k, i) => {
      const ph = (t * (0.36 / 1.9) + i * 0.125) % 1;
      const ping = live * (ph > 0.86 ? (ph - 0.86) / 0.14 : ph < 0.12 ? 1 - ph / 0.12 : 0);
      const isAlarm = k === 'v3' ? a : 0;
      mat.padRings[i].opacity = 0.3 + 0.55 * ping + 0.5 * isAlarm;
      mat.padRings[i].color.copy(ice).lerp(amber, isAlarm);
      mat.nodes[i].color.copy(ice).lerp(mint, ping * 0.7).lerp(amber, k === 'v3' ? flagged : 0);
      pools[i].i = 0.12 + 0.3 * ping + 0.35 * isAlarm; pools[i].c = isAlarm > 0.4 ? '#ff9f45' : '#2f6fe0';
    });
    if (root.current) {
      root.current.rotation.y = -0.1 + Math.sin(t * 0.07) * 0.05 + drive.p * 0.2 + drive.px * 0.05;
      root.current.position.y = -drive.p * 0.5;
      root.current.updateWorldMatrix(true, false);
      const W = root.current.matrixWorld;
      const narrow = size.width < 520;
      const L = (k: Key, y: number) => v.set(ST[k].x, y, ST[k].z).applyMatrix4(W);
      place(0, L('barrage', 0.75), show, 'c');
      place(1, L('reservoir', 0.55), show, 'c');
      { const a = (305 * Math.PI) / 180; place(2, v.set(Math.cos(a) * 1.7, 0.12, Math.sin(a) * 1.7).applyMatrix4(W), narrow ? 0 : show * 0.9, 'c'); }
      place(3, L('hill', 1.3), show, 'c');
      { const a = (18.3 * Math.PI) / 180; place(4, v.set(Math.cos(a) * 3.5, 0.1, Math.sin(a) * 3.5).applyMatrix4(W), narrow ? 0 : show, 'c'); }
      place(5, L('v3', 1.3), a, 'c', true);
      { const a = (150 * Math.PI) / 180; place(6, v.set(Math.cos(a) * 3.5, 0.1, Math.sin(a) * 3.5).applyMatrix4(W), narrow ? 0 : show * 0.9, 'c'); }
      place(7, v.set(0, MAP_Y + 0.16, MAP_R * 1.02).applyMatrix4(W), narrow ? show * (1 - a) : show, 'c');
    }
  });

  const step = (fire: Fire) => {
    const { c, live } = seq.current; if (c < 0) return;
    // the alert goes up to the map; then water is sent down the mains, one after another, to the low tank
    fire(0, cues.alert, span(c, 3.1, 4.3), amberC, 0.19, live);
    cues.mains.forEach((cv, i) => fire(1 + i, cv, span(c, 5.0 + i * 0.75, 5.9 + i * 0.75), iceC, 0.17, live));
  };

  const B = ST.barrage, Rv = ST.reservoir, P = ST.pump, H = ST.hill, F = ST.fields;
  return (
    <SpinIn from={-2.1}>
      <group ref={root}>
        <Plinth w={7.8} d={7.8} round />
        <Deck r={3.82} pools={pools} core={1.5} coreI={0.75} gain={deckGain} />
        {KEYS.map((k, i) => <ModPad key={k} x={ST[k].x} z={ST[k].z} r={ST[k].r} edge={mat.padRings[i]} />)}

        {/* barrage */}
        <group position={[B.x, 0.06, B.z]} rotation={[0, 1.4, 0]} scale={1.3}>
          <mesh geometry={w.river} material={w.pond} position={[0, 0.012, 0]} />
          <mesh geometry={w.dam} material={mat.wall} />
          <mesh geometry={w.damTop} material={dk.bodyHi} />
          <mesh geometry={w.gateGeo} material={mat.gates} />
        </group>
        {/* reservoir */}
        <group position={[Rv.x, 0.06, Rv.z]} scale={1.3}>
          <mesh geometry={w.basin} material={mat.wall} />
          <mesh geometry={w.rim} material={dk.bodyHi} />
          <mesh ref={disk} geometry={w.disk} material={w.resW} position={[0, 0.1, 0]} />
        </group>
        {/* pump house */}
        <group position={[P.x, 0.06, P.z]} scale={1.35}>
          <mesh geometry={cyl(0.27, 0.3, 0.3, 48)} material={dk.bodyHi} />
          <mesh geometry={cyl(0.18, 0.27, 0.1, 48)} material={dk.body} position={[0, 0.3, 0]} />
          <mesh geometry={cyl(0.274, 0.274, 0.03, 48)} material={mat.gates} position={[0, 0.2, 0]} />
          <mesh geometry={cyl(0.274, 0.274, 0.012, 48)} material={mat.gates} position={[0, 0.1, 0]} />
        </group>
        {/* hill tank: a dark rise drawn in contour lines, the tank on its crown */}
        <group position={[H.x, 0.06, H.z]} scale={1.25}>
          <group scale={[0.72, 0.36, 0.72]}><mesh geometry={w.mound} material={mat.terrain} /></group>
          <mesh geometry={w.contours} material={mat.contour} />
          <mesh geometry={cyl(0.25, 0.25, 0.3, 40)} material={dk.bodyHi} position={[0, 0.34, 0]} />
          <mesh geometry={cyl(0.04, 0.26, 0.1, 40)} material={dk.body} position={[0, 0.64, 0]} />
          <mesh geometry={cyl(0.254, 0.254, 0.025, 40)} material={mat.gates} position={[0, 0.48, 0]} />
        </group>
        {/* irrigated fields: dark beds, water shining in the channels between them */}
        <group position={[F.x, 0, F.z]} rotation={[0, 0.5, 0]} scale={[1.2, 1, 1.2]}>
          <mesh geometry={w.rowGeo} material={mat.crop} />
          <mesh geometry={w.chanGeo} material={mat.chan} />
        </group>
        {/* conduits */}
        <mesh geometry={w.canal.g} material={w.canal.mat} />
        <mesh geometry={w.toFields.g} material={w.toFields.mat} />
        <mesh geometry={w.feed} material={dk.pipe} />
        <mesh geometry={w.rising} material={dk.pipe} />
        {w.mains.map((g, i) => <mesh key={i} geometry={g} material={dk.pipe} />)}
        {VILLAGES.map((k, i) => <VillageTank key={k} k={k} level={levels[i]} alarm={i === 2 ? alarm : undefined} />)}

        {/* the live map at the centre, raised over the network on a lit pedestal */}
        <group>
          <mesh geometry={cyl(0.5, 0.58, 0.07, 64)} material={dk.bodyHi} />
          <mesh geometry={cyl(0.26, 0.42, MAP_Y - 0.06, 48)} material={dk.body} />
          <mesh geometry={w.pedSeams} material={mat.seams} />
          <mesh geometry={w.cone} material={mat.cone} />
          <mesh geometry={cyl(MAP_R, MAP_R - 0.03, 0.05, 96)} material={mat.mapGlass} position={[0, MAP_Y - 0.06, 0]} />
          <mesh geometry={w.mapRim} material={mat.rim} position={[0, MAP_Y, 0]} />
          <mesh geometry={w.mapRim2} material={mat.rim} position={[0, MAP_Y, 0]} />
          <lineSegments geometry={w.mapLines} material={mat.mapLine} position={[0, MAP_Y + 0.006, 0]} />
          <mesh ref={sweep} geometry={w.sweep} material={mat.sweep} position={[0, MAP_Y + 0.004, 0]} />
          {KEYS.map((k, i) => { const q = w.mp(k); return <mesh key={k} geometry={w.node} material={mat.nodes[i]} position={[q.x, MAP_Y + 0.02, q.z]} />; })}
        </group>
        <Flows paths={paths} reveal={1.9} lineOpacity={0.4} />
        <Packets n={4} step={step} />
        <Ping position={[ST.v3.x, 0.07, ST.v3.z]} on={alarm} radius={0.75} />
      </group>
    </SpinIn>
  );
}

export default function WaterNetwork({ className = '' }: { className?: string }) {
  return (
    <SceneCanvas mode="hero" className={className} camera={{ position: CAM.pos, fov: CAM.fov }} fog={[19, 36]} envIntensity={0.55}
      label="A modular water network around one live map: a barrage, a reservoir, a pump house and rising main to a hill tank, three village tanks and irrigated fields, each on its own lit pad and each reporting to the map; when a village tank runs low its alert travels to the map, water is sent down the mains and the tank refills">
      <Rig pos={CAM.pos} target={CAM.target} sway={0.45} fov={CAM.fov} />
      <Studio span={6} />
      <World />
    </SceneCanvas>
  );
}
