'use client';
import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SceneCanvas, Rig, useDrive, useLabels, clamp } from '../core';
import { CAM, COL, Flows, Ping, Plinth, SpinIn, Studio, V, box, cyl, landed, merge, rbox, useShadows, type FlowPath } from './kit';
import { DK, Deck, ModPad, Packets, flash, glowMat, lit, route, span, type Fire, type Pool } from './DefencePerimeter';

/* Citizen services: people speak or write, on the channels they already use.
   A round model in dark graphite and light. On the left, the four ways in (a
   chat on a phone, a browser, a service app, a handset with a letter), each
   on its own lit pad. At the centre, raised and dominant, the voice orb that
   understands each request in the person's own words: a ring of soft bars
   swells as it listens. On the right, the officers' desks, with a senior desk
   on a raised tier for cases that must go up.
   One request can be followed from end to end: a channel lights and its
   request travels in; the orb flares as it is understood; the issue goes out
   to one desk, which lights; now and then it is sent up, in amber, to the
   senior desk; then the status travels back, in white, to the same channel. */

const RING = 2.45;
const at = (deg: number, r = RING) => { const a = (deg * Math.PI) / 180; return { a, x: Math.cos(a) * r, z: Math.sin(a) * r }; };
const CH = [at(132), at(163), at(194), at(225)];
const DESK = [at(-22), at(14), at(50)];
const SENIOR = { ...at(-62, 2.35), h: 0.3 };
const ORB_Y = 1.16, ORB_R = 0.6;
const N_BARS = 36;
const BLUE = '#5aa2ff', WHITE = '#eef6ff';
const PERIOD = 6.6;

const orbVert = /* glsl */`varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;
const orbFrag = /* glsl */`uniform float uA; uniform float uT; uniform vec3 uC1; uniform vec3 uC2; varying vec3 vN; varying vec3 vV;
  void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0); float w = 0.5 + 0.5 * sin(uT * 1.3);
    vec3 c = mix(uC2, uC1, f); gl_FragColor = vec4(c, (0.1 + f * 0.85) * uA * (0.8 + 0.2 * w)); }`;

const face = (x: number, z: number) => Math.atan2(CAM.pos[0] - x, CAM.pos[2] - z);

let DMM: (ReturnType<typeof DK> & { warm: THREE.Material }) | null = null;
/** device materials: the dark set plus a soft white for the small lit details */
const DM = () => (DMM ??= { ...DK(), warm: lit(WHITE) });
function Channel({ i, scr }: { i: number; scr: THREE.Material }) {
  const m = DM();
  const c = CH[i];
  return (
    <group position={[c.x, 0.06, c.z]} rotation={[0, face(c.x, c.z), 0]} scale={1.35}>
      {i === 0 && (<>
        {/* a phone with a chat: rounded bubbles on its screen */}
        <group rotation={[-0.32, 0, 0]}>
          <mesh geometry={rbox(0.26, 0.48, 0.035, 0.04)} material={m.bodyHi} />
          <mesh geometry={rbox(0.22, 0.42, 0.004, 0.03)} material={m.ink} position={[0, 0.03, 0.018]} />
          <mesh geometry={rbox(0.13, 0.06, 0.004, 0.028)} material={scr} position={[-0.03, 0.31, 0.022]} />
          <mesh geometry={rbox(0.11, 0.06, 0.004, 0.028)} material={m.warm} position={[0.04, 0.22, 0.022]} />
          <mesh geometry={rbox(0.14, 0.06, 0.004, 0.028)} material={scr} position={[-0.02, 0.13, 0.022]} />
        </group>
      </>)}
      {i === 1 && (<>
        {/* a browser: a rounded window on a stand */}
        <mesh geometry={cyl(0.07, 0.09, 0.03, 24)} material={m.bodyHi} />
        <mesh geometry={cyl(0.015, 0.015, 0.14, 10)} material={m.pipe} position={[0, 0.03, 0]} />
        <group position={[0, 0.16, 0]}>
          <mesh geometry={rbox(0.5, 0.32, 0.03, 0.03)} material={m.bodyHi} />
          <mesh geometry={rbox(0.46, 0.24, 0.004, 0.02)} material={scr} position={[0, 0.025, 0.016]} />
          <mesh geometry={rbox(0.3, 0.03, 0.004, 0.012)} material={m.ink} position={[-0.04, 0.275, 0.016]} />
        </group>
      </>)}
      {i === 2 && (<>
        {/* a service app on a tablet, leaning on a cradle */}
        <mesh geometry={rbox(0.36, 0.05, 0.16, 0.025)} material={m.bodyHi} />
        <group position={[0, 0.04, -0.02]} rotation={[-0.42, 0, 0]}>
          <mesh geometry={rbox(0.42, 0.3, 0.03, 0.035)} material={m.bodyHi} />
          <mesh geometry={rbox(0.36, 0.24, 0.004, 0.025)} material={m.ink} position={[0, 0.03, 0.016]} />
          {[0, 1, 2].map((k) => <mesh key={k} geometry={cyl(0.035, 0.035, 0.004, 20)} material={k === 1 ? m.warm : scr} position={[-0.1 + k * 0.1, 0.15, 0.02]} rotation={[Math.PI / 2, 0, 0]} />)}
        </group>
      </>)}
      {i === 3 && (<>
        {/* a handset on its cradle, and a letter beside it */}
        <mesh geometry={rbox(0.3, 0.09, 0.2, 0.04)} material={m.bodyHi} position={[-0.08, 0, 0]} />
        <mesh geometry={rbox(0.32, 0.05, 0.07, 0.03)} material={m.ink} position={[-0.08, 0.1, 0]} />
        <mesh geometry={rbox(0.12, 0.004, 0.08, 0.01)} material={scr} position={[-0.08, 0.092, 0.07]} />
        <group position={[0.2, 0, 0.1]} rotation={[0, -0.4, 0]}>
          <mesh geometry={rbox(0.24, 0.016, 0.16, 0.012)} material={m.pipe} />
          <mesh geometry={box(0.14, 0.004, 0.01)} material={m.warm} position={[0, 0.016, 0.02]} />
        </group>
      </>)}
    </group>
  );
}

function Desk({ x, z, y = 0.06, scr, scale = 1.3 }: { x: number; z: number; y?: number; scr: THREE.Material; scale?: number }) {
  const m = DM();
  return (
    <group position={[x, y, z]} rotation={[0, face(x, z) + Math.PI * 0.08, 0]} scale={scale}>
      <mesh geometry={rbox(0.56, 0.18, 0.3, 0.06)} material={m.bodyHi} />
      <group position={[0, 0.18, -0.07]} rotation={[-0.14, 0, 0]}>
        <mesh geometry={rbox(0.36, 0.23, 0.025, 0.02)} material={m.ink} />
        <mesh geometry={rbox(0.32, 0.18, 0.004, 0.016)} material={scr} position={[0, 0.025, 0.014]} />
      </group>
      {/* the officer's chair: a rounded back */}
      <mesh geometry={cyl(0.07, 0.08, 0.1, 20)} material={m.ink} position={[0, 0, 0.27]} />
      <mesh geometry={rbox(0.16, 0.16, 0.04, 0.02)} material={m.ink} position={[0, 0.1, 0.33]} />
    </group>
  );
}

function World() {
  const dk = DK();
  const drive = useDrive();
  const { size } = useThree();
  const root = useRef<THREE.Group>(null);
  useShadows(root);
  const place = useLabels(useMemo(() => ['Calls, voice notes and letters', 'Understood in English and ಕನ್ನಡ', 'To the officer responsible', 'Escalated when needed', 'Status and callback'], []), 's3-l-sol');

  const mat = useMemo(() => ({
    orb: new THREE.ShaderMaterial({ uniforms: { uA: { value: 0 }, uT: { value: 0 }, uC1: { value: new THREE.Color('#cfe6ff') }, uC2: { value: new THREE.Color('#1f4fae') } }, vertexShader: orbVert, fragmentShader: orbFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
    orbIn: new THREE.MeshStandardMaterial({ color: '#0a1730', roughness: 0.1, metalness: 0.55, envMapIntensity: 1.7, transparent: true, opacity: 0.78 }),
    heart: lit('#e6f3ff', 0.9),
    bars: lit('#9fd0ff'),
    halo: lit(COL.ice, 0.3),
    seams: lit('#bfe0ff', 0),
    beam: glowMat('#7fb6ff', 0),
    chEdge: CH.map(() => lit(COL.ice, 0.24)),
    dkEdge: DESK.map(() => lit(COL.ice, 0.24)),
    srEdge: lit(COL.amber, 0.25),
    chScr: CH.map(() => lit('#2b4f80')),
    dkScr: DESK.map(() => lit('#2b4f80')),
    srScr: lit('#2b4f80'),
  }), []);

  const g = useMemo(() => {
    const orb = new THREE.SphereGeometry(ORB_R, 48, 32);
    const orbIn = new THREE.SphereGeometry(ORB_R * 0.84, 48, 32);
    const bar = new THREE.CapsuleGeometry(0.026, 0.17, 4, 10);
    const ring = (r: number, w = 0.006) => { const t = new THREE.TorusGeometry(r, w, 6, 120); t.rotateX(Math.PI / 2); return t; };
    // the pedestal: three stepped tiers with a light seam under each, narrowing to the orb's cradle
    const ped = merge([[cyl(0.86, 0.94, 0.08, 72), 0, 0, 0], [cyl(0.62, 0.68, 0.12, 72), 0, 0.09, 0], [cyl(0.36, 0.46, 0.16, 56), 0, 0.22, 0], [cyl(0.2, 0.3, ORB_Y - ORB_R - 0.36, 40), 0, 0.39, 0]]);
    const seams = merge([[cyl(0.7, 0.7, 0.012, 72), 0, 0.08, 0], [cyl(0.47, 0.47, 0.012, 56), 0, 0.21, 0], [cyl(0.305, 0.305, 0.012, 40), 0, 0.38, 0]]);
    const beam = new THREE.CylinderGeometry(0.02, 0.07, 1.1, 20, 1, true); beam.translate(0, 0.55, 0);
    return { orb, orbIn, bar, halo: ring(0.9), halo2: ring(1.08, 0.004), ped, seams, beam, heart: new THREE.SphereGeometry(0.17, 24, 16) };
  }, []);
  // the listening ring: soft capsules round the orb, rising and falling with the voice
  const bars = useMemo(() => { const im = new THREE.InstancedMesh(g.bar, mat.bars, N_BARS); im.frustumCulled = false; return im; }, [g, mat]);

  // routes: channel → orb, orb → desk, desk → senior; the status takes the same routes back, a little higher
  const R = useMemo(() => {
    const toOrb = (p: { x: number; z: number; a: number }, y0: number) => [V(p.x - Math.cos(p.a) * 0.3, y0, p.z - Math.sin(p.a) * 0.3), V(p.x * 0.56, ORB_Y * 0.62, p.z * 0.56), V(Math.cos(p.a) * (ORB_R + 0.06), ORB_Y - 0.08, Math.sin(p.a) * (ORB_R + 0.06))];
    const up = (pts: THREE.Vector3[]) => pts.map((q) => q.clone().add(V(0, 0.1, 0)));
    const chP = CH.map((c) => toOrb(c, 0.46)), dkP = DESK.map((d) => toOrb(d, 0.52));
    const escP = DESK.map((d) => [V(d.x, 0.58, d.z), V((d.x + SENIOR.x) / 2 + 0.3, 1.0, (d.z + SENIOR.z) / 2), V(SENIOR.x, SENIOR.h + 0.52, SENIOR.z)]);
    return {
      chP, dkP, escP,
      chIn: chP.map((p) => route(...p)), dkOut: dkP.map((p) => route(...[...p].reverse())), esc: escP.map((p) => route(...p)),
      dkBack: dkP.map((p) => route(...up(p))), chBack: chP.map((p) => route(...up(p).reverse())),
    };
  }, []);
  const paths = useMemo<FlowPath[]>(() => [
    ...R.chP.map((pts) => ({ pts, count: 0 })), ...R.dkP.map((pts) => ({ pts, count: 0 })),
    { pts: R.escP[0], count: 0, color: COL.amber }, { pts: R.escP[2], count: 0, color: COL.amber },
  ], [R]);

  const pools = useMemo<Pool[]>(() => [
    ...CH.map((c) => ({ x: c.x, z: c.z, r: 0.6, c: '#2f6fe0', i: 0.12 })),
    ...DESK.map((d) => ({ x: d.x, z: d.z, r: 0.62, c: '#2f6fe0', i: 0.12 })),
    { x: SENIOR.x, z: SENIOR.z, r: 0.7, c: '#ff9f45', i: 0.06 },
  ], []);
  const deckGain = useRef(0);

  const o = useMemo(() => new THREE.Object3D(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const lo = useMemo(() => new THREE.Color('#2b4f80'), []), hi = useMemo(() => new THREE.Color('#cfe6ff'), []), white = useMemo(() => new THREE.Color(WHITE), []), amber = useMemo(() => new THREE.Color(COL.amber), []), blue = useMemo(() => new THREE.Color(BLUE), []);
  const ping = useRef(0);
  const heart = useRef<THREE.Mesh>(null), h1 = useRef<THREE.Mesh>(null), h2 = useRef<THREE.Mesh>(null);
  // two requests are always on their way, half a period apart
  const req = useRef([0, 1].map(() => ({ tt: -1, ch: 0, desk: 0, esc: false, sb: 3.5 })));
  const lv = useRef({ live: 0 });
  const chL = useMemo(() => CH.map(() => ({ ask: 0, got: 0 })), []), dkL = useMemo(() => DESK.map(() => 0), []);

  useFrame(() => {
    const t = drive.t, it = drive.intro;
    const show = landed(it);
    const live = clamp((it - 2.0) / 0.9);
    lv.current.live = live;
    deckGain.current = clamp((it - 0.6) / 1.6);

    // where each request is in its journey
    chL.forEach((c) => { c.ask = 0; c.got = 0; }); dkL.fill(0);
    let heard = 0, escOn = 0;
    req.current.forEach((r, k) => {
      const since = it - 2.7 - k * (PERIOD / 2);
      if (since < 0) { r.tt = -1; return; }
      const q = Math.floor(since / PERIOD); r.tt = since % PERIOD;
      r.ch = (q + k * 2) % 4; r.desk = (q * 2 + k) % 3; r.esc = k === 0 && q % 2 === 1 && r.desk !== 1; r.sb = r.esc ? 4.3 : 3.5;
      chL[r.ch].ask = Math.max(chL[r.ch].ask, flash(r.tt, 0, 0.9));
      heard = Math.max(heard, flash(r.tt, 1.05, 0.9));
      dkL[r.desk] = Math.max(dkL[r.desk], flash(r.tt, 2.95, 1.0));
      if (r.esc) escOn = Math.max(escOn, flash(r.tt, 4.0, 1.1));
      chL[r.ch].got = Math.max(chL[r.ch].got, flash(r.tt, r.sb + 1.75, 0.9));
    });

    // the orb: brighter and fuller the moment a request is understood
    mat.orb.uniforms.uT.value = t; mat.orb.uniforms.uA.value = (0.4 + 0.6 * live) * (0.8 + 0.5 * heard);
    mat.heart.opacity = (0.55 + 0.25 * Math.sin(t * 1.6) + 0.2 * heard) * (0.4 + 0.6 * live);
    if (heart.current) heart.current.scale.setScalar(1 + 0.35 * heard);
    mat.beam.opacity = live * (0.08 + 0.3 * heard);
    mat.seams.opacity = live * (0.45 + 0.25 * Math.sin(t * 1.3) + 0.3 * heard);
    mat.halo.opacity = 0.2 + 0.25 * live + 0.4 * heard;
    if (h1.current) h1.current.rotation.y = t * 0.25;
    if (h2.current) { h2.current.rotation.y = -t * 0.18; h2.current.scale.setScalar(1 + 0.08 * heard); }
    ping.current = live * (0.25 + 0.6 * heard);
    // voice bars: quiet while idle, a full swell as the orb listens
    const loud = 0.28 + 0.72 * heard;
    for (let k = 0; k < N_BARS; k++) {
      const a = (k / N_BARS) * Math.PI * 2;
      const amp = live * loud * (0.3 + 0.7 * Math.abs(Math.sin(t * 2.8 + k * 0.7) * Math.cos(t * 1.2 + k * 0.33)));
      o.position.set(Math.cos(a) * (ORB_R + 0.26), ORB_Y - 0.3, Math.sin(a) * (ORB_R + 0.26));
      o.rotation.set(0, 0, 0);
      o.scale.set(1, 0.35 + amp * 1.9, 1);
      o.updateMatrix(); bars.setMatrixAt(k, o.matrix);
    }
    bars.instanceMatrix.needsUpdate = true;
    // a channel lights as its request leaves, and again in white when its status is back; a desk lights as an issue lands
    CH.forEach((_, i) => {
      const { ask, got } = chL[i];
      mat.chScr[i].color.copy(lo).lerp(hi, 0.12 + 0.88 * ask * live).lerp(white, got * live);
      mat.chEdge[i].opacity = 0.24 + 0.7 * Math.max(ask, got) * live;
      pools[i].i = 0.12 + 0.4 * Math.max(ask, got) * live;
    });
    DESK.forEach((_, i) => {
      mat.dkScr[i].color.copy(lo).lerp(hi, 0.14 + 0.86 * dkL[i] * live);
      mat.dkEdge[i].opacity = 0.24 + 0.7 * dkL[i] * live;
      pools[4 + i].i = 0.12 + 0.4 * dkL[i] * live;
    });
    mat.srScr.color.copy(lo).lerp(amber, escOn * 0.9 * live);
    mat.srEdge.opacity = 0.25 + 0.65 * escOn * live;
    pools[7].i = 0.06 + 0.4 * escOn * live;

    if (root.current) {
      root.current.rotation.y = -0.06 + Math.sin(t * 0.07) * 0.05 + drive.p * 0.2 + drive.px * 0.05;
      root.current.position.y = -drive.p * 0.5;
      root.current.updateWorldMatrix(true, false);
      const W = root.current.matrixWorld;
      const narrow = size.width < 520;
      { const a = (178 * Math.PI) / 180; v.set(Math.cos(a) * 3.45, 0.1, Math.sin(a) * 3.45).applyMatrix4(W); place(0, v, show, 'c'); }
      v.set(-0.25, ORB_Y + ORB_R + 0.34, 0).applyMatrix4(W); place(1, v, show, 'c');
      v.set(DESK[1].x + 0.2, 0.85, DESK[1].z).applyMatrix4(W); place(2, v, narrow ? 0 : show, 'l');
      v.set(SENIOR.x + 0.62, SENIOR.h + 0.42, SENIOR.z).applyMatrix4(W); place(3, v, show, 'l', escOn > 0.3);
      v.set(Math.cos(1.45) * 1.75, 0.2, Math.sin(1.45) * 1.75).applyMatrix4(W); place(4, v, narrow ? 0 : show, 'c');
    }
  });

  const step = (fire: Fire) => {
    const live = lv.current.live;
    req.current.forEach((r, k) => {
      const { tt } = r; if (tt < 0) return;
      fire(k * 3, R.chIn[r.ch], span(tt, 0, 1.1), blue, 0.19, live);
      fire(k * 3, R.dkOut[r.desk], span(tt, 1.9, 3.0), hi, 0.17, live);
      if (r.esc) fire(k * 3 + 1, R.esc[r.desk], span(tt, 3.15, 4.05), amber, 0.18, live);
      fire(k * 3 + 2, R.dkBack[r.desk], span(tt, r.sb, r.sb + 0.9), white, 0.16, live);
      fire(k * 3 + 2, R.chBack[r.ch], span(tt, r.sb + 0.9, r.sb + 1.8), white, 0.16, live);
    });
  };

  return (
    <SpinIn from={-2.0}>
      <group ref={root}>
        <Plinth w={7.4} d={7.4} round />
        <Deck r={3.62} pools={pools} core={1.55} coreI={0.8} gain={deckGain} />
        {CH.map((c, i) => <ModPad key={`c${i}`} x={c.x} z={c.z} r={0.62} edge={mat.chEdge[i]} />)}
        {DESK.map((d, i) => <ModPad key={`d${i}`} x={d.x} z={d.z} r={0.66} edge={mat.dkEdge[i]} />)}
        <ModPad x={SENIOR.x} z={SENIOR.z} r={0.72} h={SENIOR.h} edge={mat.srEdge} />
        {CH.map((_, i) => <Channel key={i} i={i} scr={mat.chScr[i]} />)}
        {DESK.map((d, i) => <Desk key={i} x={d.x} z={d.z} scr={mat.dkScr[i]} />)}
        <Desk x={SENIOR.x} z={SENIOR.z} y={SENIOR.h} scr={mat.srScr} scale={1.4} />
        {/* the voice orb, raised on its stepped pedestal */}
        <mesh geometry={g.ped} material={dk.body} />
        <mesh geometry={g.seams} material={mat.seams} />
        <mesh geometry={g.orbIn} material={mat.orbIn} position={[0, ORB_Y, 0]} />
        <mesh ref={heart} geometry={g.heart} material={mat.heart} position={[0, ORB_Y, 0]} />
        <mesh geometry={g.orb} material={mat.orb} position={[0, ORB_Y, 0]} />
        <mesh ref={h1} geometry={g.halo} material={mat.halo} position={[0, ORB_Y - 0.3, 0]} />
        <mesh ref={h2} geometry={g.halo2} material={mat.halo} position={[0, ORB_Y - 0.3, 0]} />
        <mesh geometry={g.beam} material={mat.beam} position={[0, ORB_Y + ORB_R, 0]} />
        <primitive object={bars} />
        <Ping position={[0, 0.1, 0]} on={ping} color={COL.ice} radius={1.7} />
        <Flows paths={paths} reveal={1.9} lineOpacity={0.42} />
        <Packets n={6} step={step} />
      </group>
    </SpinIn>
  );
}

export default function ServiceCentre({ className = '' }: { className?: string }) {
  return (
    <SceneCanvas mode="hero" className={className} camera={{ position: CAM.pos, fov: CAM.fov }} fog={[19, 36]} envIntensity={0.55}
      label="A compact model of a service centre: a chat on a phone, a browser, a service app and a handset with a letter feed a voice orb that understands each request in English and Kannada; issues go to the officers' desks, a senior desk on a raised tier takes escalations, and the status goes back, in white, on the channel the person used">
      <Rig pos={CAM.pos} target={CAM.target} sway={0.45} fov={CAM.fov} />
      <Studio span={6} />
      <World />
    </SceneCanvas>
  );
}
