'use client';
import { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  AdditiveBlending, BoxGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, InstancedMesh,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, QuadraticBezierCurve3, RepeatWrapping, RingGeometry, ShaderMaterial,
  SphereGeometry, Sprite, SpriteMaterial, TorusGeometry, TubeGeometry, Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SceneCanvas, Rig, useDrive, useLabels, clamp, seg, smooth, type Mode } from './core';
import { Studio, mat, rbox } from './kit';
import { addMat, flowMat, haloTexture, poolMat } from './materials';

/* The sovereign boundary as a working enclave, built from modules on one dark deck.
   · the department model: a seamed monolith with light in its joints and two slow rings
   · its Acts, orders and records: a rack of record blades, read one at a time
   · the boundary: a cylinder of energy with a cell pattern that rises from the deck
   · the public path: a lane that runs up to the wall and stops there
   · the outbound gate: a shuttered port in the wall where leaving traffic halts
   · the role check: a portal an officer passes through; each answer adds a plate to the audit log
   · the kill switch: a guarded button outside the wall; pressed, everything holds still
   Light tracks inlaid in the deck join the modules. 'pin' follows the storyline's five steps,
   'hero' plays the first four once and then stays live. */

const R = 1.55, H = 1.32;                         // boundary radius and height
const DECK = 2.32;
const GY = -0.55;
const CORE = new Vector3(-0.08, 0, -0.12);
const REC = new Vector3(-0.98, 0, 0.16);
const LOG = new Vector3(0.86, 0, -0.58);
const onWall = (deg: number, r = R) => new Vector3(Math.sin((deg * Math.PI) / 180) * r, 0, Math.cos((deg * Math.PI) / 180) * r);
const ROLE_A = 16, OUT_A = 96, PUB_A = -58;
const ROLE = onWall(ROLE_A), GATE = onWall(OUT_A), PUB = onWall(PUB_A);
const SWITCH = onWall(54, 1.98);
const NET = 6, OUT = 3, LOGS = 9, BLADES = 11;

const LABELS = ['Department model', 'Acts, orders and records', 'Sovereign boundary', 'Outbound gate', 'Role check', 'Audit log', 'Kill switch', 'No public path'];

const ICE = '#a9d6ff', AMBER = '#ffb35c';
const glow = (c = ICE, o = 1) => mat.glow(c, o);
const body = (c = '#10151f') => new MeshStandardMaterial({ color: c, metalness: 0.84, roughness: 0.33 });

/** the wall: cells of light, brighter at grazing angles, a band riding the rising edge */
function wallMat() {
  return new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
    uniforms: { uH: { value: 0 }, uT: { value: 0 }, uO: { value: 1 }, uHold: { value: 0 } },
    vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `varying vec2 vUv; varying vec3 vN; varying vec3 vV; uniform float uH; uniform float uT; uniform float uO; uniform float uHold;
      float hx(vec2 p){ p = abs(p); return max(dot(p, vec2(.5, .8660254)), p.x); }
      void main(){
        if (vUv.y > uH) discard;
        vec2 q = vec2(vUv.x * 46.0, vUv.y * 6.4);
        vec2 r = vec2(1.0, 1.7320508), h = r * .5;
        vec2 a = mod(q, r) - h, b = mod(q - h, r) - h;
        vec2 g = dot(a, a) < dot(b, b) ? a : b;
        float d = .5 - hx(g);
        float cell = 1.0 - smoothstep(.0, .05, d);
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); f = f * f;
        float band = exp(-(uH - vUv.y) * 16.0) * (1.0 - smoothstep(.97, 1.0, uH));
        float foot = exp(-vUv.y * 9.0);
        float top = exp(-(uH - vUv.y) * 60.0);
        float s = fract(vUv.y * .9 - uT * .09); float scan = smoothstep(.0, .02, s) * (1.0 - smoothstep(.02, .1, s)) * (1.0 - uHold);
        float tw = .75 + .25 * sin(uT * 1.1 + floor(q.x) * 1.7 + floor(q.y) * 2.3);
        float al = (cell * (.3 + f * .6 + scan * .25) * tw + f * .2 + band * .6 + foot * .16 + top * .5 + .028) * uO;
        vec3 c = mix(vec3(.3, .58, 1.15), vec3(.66, .84, 1.0), cell * .6 + top);
        gl_FragColor = vec4(c * al, al);
      }`,
  });
}

/** the deck's inlay: fine rings and a few radial seams, all faint */
function deckInlay() {
  return addMat(/* glsl */ `varying vec2 vUv; uniform float uO; uniform float uR;
    void main(){ vec2 p = (vUv - .5) * 2.0; float r = length(p); if (r > 1.0) discard;
      float rings = 0.0;
      rings += exp(-pow((r - uR) * 150.0, 2.0)) * .9;
      rings += exp(-pow((r - .42) * 220.0, 2.0)) * .16;
      rings += exp(-pow((r - .86) * 220.0, 2.0)) * .2;
      rings += exp(-pow((r - .985) * 160.0, 2.0)) * .45;
      float an = atan(p.y, p.x); float sp = abs(fract(an / 6.2831853 * 24.0) - .5);
      float spoke = (1.0 - smoothstep(.0, .012 / max(r, .05), sp)) * smoothstep(.68, .7, r) * (1.0 - smoothstep(.84, .86, r)) * .12;
      float a = (rings + spoke + .02 * (1.0 - r)) * uO;
      gl_FragColor = vec4(vec3(.42, .68, 1.1) * a, a * .7); }`, { uO: { value: 1 }, uR: { value: R / DECK } }, undefined, false);
}

function shadowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!; const r = g.createRadialGradient(64, 64, 20, 64, 64, 64);
  r.addColorStop(0, 'rgba(0,0,0,.75)'); r.addColorStop(0.6, 'rgba(0,0,0,.4)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}
function dashTex() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 16;
  const g = c.getContext('2d')!; const gr = g.createLinearGradient(0, 0, 64, 0);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.55, 'rgba(255,255,255,.9)'); gr.addColorStop(0.6, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 5, 64, 6);
  const t = new CanvasTexture(c); t.wrapS = RepeatWrapping; t.repeat.set(5, 1);
  return t;
}

/** a portal in the wall: two posts and a lintel in dark metal with a lit inner seam */
function portal(w: number, h: number, seam: MeshBasicMaterial) {
  const g = new Group();
  const m = body('#131a26');
  [-1, 1].forEach((s) => {
    const p = new Mesh(rbox(0.055, h, 0.09, 0.02), m); p.position.set(s * (w / 2 + 0.028), h / 2, 0); g.add(p);
    const l = new Mesh(new BoxGeometry(0.008, h - 0.06, 0.012), seam); l.position.set(s * (w / 2 - 0.002), h / 2, 0.03); g.add(l);
  });
  const top = new Mesh(rbox(w + 0.11, 0.055, 0.09, 0.02), m); top.position.y = h + 0.027; g.add(top);
  const tl = new Mesh(new BoxGeometry(w - 0.04, 0.008, 0.012), seam); tl.position.set(0, h - 0.002, 0.03); g.add(tl);
  return g;
}

function tube(a: Vector3, b: Vector3, i: number, lift = 0) {
  const mid = a.clone().lerp(b, 0.5); mid.y += lift;
  const g = new TubeGeometry(new QuadraticBezierCurve3(a, mid, b), 28, 0.008, 5, false); const uv = g.getAttribute('uv'); const n = uv.count;
  const aU = new Float32Array(n), aI = new Float32Array(n).fill(i); for (let j = 0; j < n; j++) aU[j] = uv.getX(j);
  g.setAttribute('aU', new Float32BufferAttribute(aU, 1)); g.setAttribute('aI', new Float32BufferAttribute(aI, 1)); g.deleteAttribute('normal'); g.deleteAttribute('uv');
  return g;
}

function VaultModel({ mode }: { mode: Mode }) {
  const drive = useDrive();
  const { size } = useThree();
  const place = useLabels(LABELS, 's3-l-tag s3-l-vault');
  const v = useMemo(() => new Vector3(), []);
  const o = useMemo(() => new Object3D(), []);
  const c = useMemo(() => new Color(), []);
  const st = useMemo(() => ({ time: 0, logs: 2, lastTrip: -1 }), []);

  const r = useMemo(() => {
    const root = new Group();
    // ---- the deck
    const deck = new Mesh(new CylinderGeometry(DECK, DECK - 0.05, 0.1, 96), new MeshStandardMaterial({ color: '#090d14', metalness: 0.7, roughness: 0.42 })); deck.position.y = -0.05;
    const deckTop = new Mesh(new CircleGeometry(DECK - 0.03, 96), new MeshStandardMaterial({ color: '#0d121b', metalness: 0.85, roughness: 0.3 })); deckTop.rotation.x = -Math.PI / 2; deckTop.position.y = 0.001;
    const inlay = new Mesh(new PlaneGeometry(DECK * 2, DECK * 2), deckInlay()); inlay.rotation.x = -Math.PI / 2; inlay.position.y = 0.003;
    const sh = new Mesh(new PlaneGeometry(DECK * 3.3, DECK * 3.3), new MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = -0.104;
    const pool = new Mesh(new PlaneGeometry(DECK * 4.4, DECK * 4.4), poolMat(undefined, 0.2)); pool.rotation.x = -Math.PI / 2; pool.position.y = -0.106;
    const inner = new Mesh(new CircleGeometry(R - 0.02, 64), glow('#3d8bff', 0)); inner.rotation.x = -Math.PI / 2; inner.position.y = 0.004;
    root.add(pool, sh, deck, deckTop, inlay, inner);

    // ---- the department model: five seamed tiers over a core of light, a hovering cap, two rings
    const core = new Group(); core.position.copy(CORE); root.add(core);
    const ped = new Mesh(new CylinderGeometry(0.56, 0.6, 0.06, 64), body('#121824')); ped.position.y = 0.03; core.add(ped);
    const pedRing = new Mesh(new RingGeometry(0.5, 0.515, 64), glow(ICE, 0.7)); pedRing.rotation.x = -Math.PI / 2; pedRing.position.y = 0.062; core.add(pedRing);
    const coreMat = glow('#a9d6ff', 1);
    const light = new Mesh(new BoxGeometry(0.5, 0.86, 0.5), coreMat); light.position.y = 0.06 + 0.45; core.add(light);
    const tierMat = body('#0f141d');
    const tierGeo = rbox(0.56, 0.128, 0.56, 0.035, 3);
    for (let k = 0; k < 5; k++) { const t = new Mesh(tierGeo, tierMat); t.position.y = 0.06 + 0.075 + k * 0.176; core.add(t); }
    const cap = new Mesh(rbox(0.5, 0.045, 0.5, 0.02), body('#1a2230')); core.add(cap);
    const capMat = glow('#a9d6ff', 0.5);
    const capGlow = new Mesh(new RingGeometry(0.1, 0.118, 4, 1, Math.PI / 4), capMat); capGlow.rotation.x = -Math.PI / 2; core.add(capGlow);
    const ringA = new Mesh(new TorusGeometry(0.5, 0.005, 6, 96), glow(ICE, 0.55)); ringA.position.y = 0.5; core.add(ringA);
    const ringB = new Mesh(new TorusGeometry(0.58, 0.004, 6, 96), glow('#3d8bff', 0.5)); ringB.position.y = 0.5; core.add(ringB);
    const halo = new Sprite(new SpriteMaterial({ map: haloTexture(), color: '#6fa8ff', transparent: true, opacity: 0.4, blending: AdditiveBlending, depthWrite: false }));
    halo.scale.set(2.2, 2.2, 1); halo.position.y = 0.55; core.add(halo);

    // ---- Acts, orders and records: a rack of blades on a pad, each with a lit top edge
    const rec = new Group(); rec.position.copy(REC); rec.rotation.y = 0.5; root.add(rec);
    const pad = new Mesh(rbox(0.74, 0.04, 0.44, 0.02), body('#121824')); pad.position.y = 0.02; rec.add(pad);
    const blades = new InstancedMesh(rbox(0.036, 0.36, 0.3, 0.008, 1), body('#161d2a'), BLADES);
    const bladeTops = new InstancedMesh(new BoxGeometry(0.02, 0.006, 0.26), mat.led('#ffffff'), BLADES);
    const bladeFaces = new InstancedMesh(new BoxGeometry(0.004, 0.2, 0.004), mat.led('#ffffff'), BLADES);
    rec.add(blades, bladeTops, bladeFaces);

    // ---- the boundary
    const wall = new Mesh(new CylinderGeometry(R, R, H, 120, 1, true), wallMat()); wall.position.y = H / 2; wall.renderOrder = 5; root.add(wall);
    const rim = new Mesh(new TorusGeometry(R, 0.007, 6, 160), glow('#dcecff', 0)); rim.rotation.x = Math.PI / 2; rim.renderOrder = 6; root.add(rim);

    // ---- the public path: a lane on the deck that ends at the wall
    const laneTex = dashTex();
    const lane = new Mesh(new PlaneGeometry(DECK - R - 0.06, 0.17), new MeshBasicMaterial({ map: laneTex, color: '#ffffff', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, toneMapped: false }));
    lane.rotation.x = -Math.PI / 2; lane.position.set(-(DECK + R) / 2 + 0.01, 0.006, 0);
    const laneG = new Group(); laneG.rotation.y = ((PUB_A + 90) * Math.PI) / 180; laneG.add(lane);
    const stop = new Mesh(new BoxGeometry(0.014, 0.012, 0.3), glow(AMBER, 0)); stop.position.set(-R - 0.03, 0.01, 0); laneG.add(stop);
    root.add(laneG);
    const net = new InstancedMesh(new SphereGeometry(0.026, 10, 8), mat.led('#ffffff'), NET); root.add(net);
    const ripples = Array.from({ length: NET }, () => { const s = new Sprite(new SpriteMaterial({ map: haloTexture(), color: AMBER, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false })); root.add(s); return s; });

    // ---- the outbound gate: a shuttered port
    const seamOut = glow(ICE, 0.6);
    const gate = portal(0.4, 0.46, seamOut); gate.position.copy(GATE); gate.rotation.y = (OUT_A * Math.PI) / 180; root.add(gate);
    const shutter = glow(ICE, 0.2);
    for (let k = 0; k < 5; k++) { const b = new Mesh(new BoxGeometry(0.36, 0.014, 0.008), shutter); b.position.set(0, 0.07 + k * 0.085, 0); gate.add(b); }
    const out = new InstancedMesh(new SphereGeometry(0.03, 10, 8), mat.led('#ffffff'), OUT); root.add(out);
    const halt = new Sprite(new SpriteMaterial({ map: haloTexture(), color: AMBER, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false })); halt.position.set(GATE.x - 0.03, 0.26, GATE.z); root.add(halt);

    // ---- the role check: a portal with a reading plane, and the officer who passes it
    const seamRole = glow(ICE, 0.6);
    const role = portal(0.44, 0.52, seamRole); role.position.copy(ROLE); role.rotation.y = (ROLE_A * Math.PI) / 180; root.add(role);
    const reader = new Mesh(new PlaneGeometry(0.42, 0.5), glow('#7fb8ff', 0)); reader.position.set(0, 0.26, 0); (reader.material as MeshBasicMaterial).side = DoubleSide; role.add(reader);
    const officer = new Group(); root.add(officer);
    const oMat = body('#2a3550');
    const ob = new Mesh(new CylinderGeometry(0.05, 0.072, 0.2, 24), oMat); ob.position.y = 0.1;
    const oh = new Mesh(new SphereGeometry(0.048, 24, 16), oMat); oh.position.y = 0.25;
    const oRing = new Mesh(new RingGeometry(0.1, 0.112, 40), glow('#eaf4ff', 0.8)); oRing.rotation.x = -Math.PI / 2; oRing.position.y = 0.008;
    officer.add(ob, oh, oRing);
    const ask = new Mesh(new SphereGeometry(0.034, 14, 10), new MeshBasicMaterial({ color: '#ffffff', toneMapped: false, transparent: true, opacity: 0 })); root.add(ask);
    const askHalo = new Sprite(new SpriteMaterial({ map: haloTexture(), color: '#a9d6ff', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false })); askHalo.scale.set(0.3, 0.3, 1); root.add(askHalo);

    // ---- the audit log: plates added one by one, the newest lit
    const logG = new Group(); logG.position.copy(LOG); logG.rotation.y = 0.42; root.add(logG);
    const logPad = new Mesh(rbox(0.52, 0.04, 0.2, 0.02), body('#121824')); logPad.position.y = 0.02; logG.add(logPad);
    const slab = new Mesh(rbox(0.46, 0.56, 0.045, 0.02), body('#0e131c')); slab.position.y = 0.04 + 0.28; logG.add(slab);
    const slabRim = new Mesh(new BoxGeometry(0.4, 0.006, 0.004), glow(ICE, 0.7)); slabRim.position.set(0, 0.04 + 0.535, 0.024); logG.add(slabRim);
    const logs = new InstancedMesh(new BoxGeometry(1, 0.014, 0.004), mat.led('#ffffff'), LOGS);
    const logEdges = new InstancedMesh(new BoxGeometry(0.02, 0.014, 0.004), mat.led('#ffffff'), LOGS);
    logG.add(logs, logEdges);

    // ---- the kill switch: a guarded button outside the wall
    const sw = new Group(); sw.position.copy(SWITCH); root.add(sw);
    const swBase = new Mesh(new CylinderGeometry(0.15, 0.17, 0.11, 40), body('#141b27')); swBase.position.y = 0.055;
    const guard = new Mesh(new TorusGeometry(0.105, 0.012, 10, 48), body('#39445a')); guard.rotation.x = Math.PI / 2; guard.position.y = 0.118;
    const button = new Mesh(new CylinderGeometry(0.075, 0.075, 0.04, 32), mat.led(AMBER)); button.position.y = 0.128;
    const swRing = new Mesh(new RingGeometry(0.2, 0.212, 48), glow(AMBER, 0)); swRing.rotation.x = -Math.PI / 2; swRing.position.y = 0.006;
    const swHalo = new Sprite(new SpriteMaterial({ map: haloTexture(), color: AMBER, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false })); swHalo.scale.set(0.9, 0.9, 1); swHalo.position.y = 0.16;
    sw.add(swBase, guard, button, swRing, swHalo);

    // ---- light tracks inlaid in the deck: records → model, role check → model, model → log, model → gate
    const y = 0.012;
    const P = (p: Vector3, dx = 0, dz = 0) => new Vector3(p.x + dx, y, p.z + dz);
    const tracks = new Mesh(mergeGeometries([
      tube(P(REC, 0.3, -0.05), P(CORE, -0.5, 0.05), 0),
      tube(P(ROLE, 0, -0.08), P(CORE, 0.2, 0.52), 1),
      tube(P(CORE, 0.5, -0.15), P(LOG, -0.24, 0.02), 2),
      tube(P(CORE, 0.55, 0), P(GATE, -0.1, 0), 3),
    ])!, flowMat(4)); tracks.frustumCulled = false; root.add(tracks);

    return { root, inlay, inner, core, coreMat, cap, capGlow, ringA, ringB, halo, blades, bladeTops, bladeFaces, wall, rim, lane, laneTex, stop, net, ripples, gate, seamOut, shutter, out, halt, role, seamRole, reader, officer, oRing, ask, askHalo, logs, logEdges, sw, button, swRing, swHalo, tracks };
  }, []);

  const A0 = useMemo(() => new Vector3(ROLE.x, 0.3, ROLE.z - 0.08), []);
  const A1 = useMemo(() => new Vector3(CORE.x + 0.12, 0.5, CORE.z + 0.34), []);
  const A2 = useMemo(() => new Vector3(LOG.x, 0.34, LOG.z + 0.05), []);
  const OUT_FROM = useMemo(() => new Vector3(CORE.x + 0.36, 0.3, CORE.z + 0.02), []);

  useFrame(() => {
    const dt = drive.dt;
    let p: number;
    if (mode === 'pin') p = drive.p;
    else p = 0.16 + 0.56 * smooth(clamp((drive.intro - 0.2) / 9));
    const step = (i: number) => smooth(seg(p, i * 0.2 - 0.02, i * 0.2 + 0.1));
    const sClose = step(1), sGate = step(2), sRole = step(3), sKill = mode === 'pin' ? step(4) : 0;
    const arrive = smooth(clamp(drive.intro / 1.6));
    const speed = 1 - sKill;
    st.time += dt * speed;
    const t = st.time;

    // ---- the model breathes; held low and steady when stopped
    const breath = 0.55 + 0.45 * Math.sin(t * 1.4) ** 2;
    const lvl = (0.4 + 0.6 * breath) * (1 - 0.72 * sKill) * arrive;
    r.coreMat.color.setRGB(0.3 * lvl, 0.6 * lvl, 1.2 * lvl);
    (r.halo.material as SpriteMaterial).opacity = (0.16 + 0.3 * lvl) * arrive;
    r.cap.position.y = 0.06 + 0.9 + 0.06 + Math.sin(t * 1.1) * 0.012 * speed; r.capGlow.position.y = r.cap.position.y + 0.024;
    r.ringA.rotation.set(Math.PI / 2 + 0.22, 0, t * 0.5); r.ringB.rotation.set(Math.PI / 2 - 0.3, t * 0.35, 0);
    (r.ringA.material as MeshBasicMaterial).opacity = 0.5 * lvl + 0.08; (r.ringB.material as MeshBasicMaterial).opacity = 0.42 * lvl + 0.06;
    r.core.scale.setScalar(0.0001 + arrive * 0.9999);

    // ---- records: the rack, one blade drawn up and read at a time
    const reading = (t * 0.55) % BLADES, ri = Math.floor(reading), rf = reading - ri;
    for (let k = 0; k < BLADES; k++) {
      const up = k === ri ? Math.sin(rf * Math.PI) : 0;
      const x = (k - (BLADES - 1) / 2) * 0.058;
      o.position.set(x, 0.04 + 0.18 + up * 0.09, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(arrive + 0.0001); o.updateMatrix(); r.blades.setMatrixAt(k, o.matrix);
      o.position.y += 0.182; o.updateMatrix(); r.bladeTops.setMatrixAt(k, o.matrix);
      const e = (0.22 + 1.5 * up + 0.12 * Math.sin(t * 0.8 + k)) * (1 - 0.6 * sKill) * arrive;
      c.setRGB(0.6 * e, 0.8 * e, 1.0 * e); r.bladeTops.setColorAt(k, c);
      o.position.set(x, 0.04 + 0.18 + up * 0.09, 0.152); o.updateMatrix(); r.bladeFaces.setMatrixAt(k, o.matrix);
      const fcol = (0.1 + 1.1 * up) * arrive; c.setRGB(0.5 * fcol, 0.74 * fcol, 1.0 * fcol); r.bladeFaces.setColorAt(k, c);
    }
    for (const m of [r.blades, r.bladeTops, r.bladeFaces]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }

    // ---- the boundary rises from the deck
    const wu = (r.wall.material as ShaderMaterial).uniforms;
    wu.uH.value = sClose; wu.uT.value = t; wu.uO.value = 0.9 + 0.25 * sKill; wu.uHold.value = sKill;
    r.wall.visible = sClose > 0.002;
    r.rim.position.y = H * sClose; (r.rim.material as MeshBasicMaterial).opacity = sClose * (0.4 + 0.3 * sKill);
    (r.inner.material as MeshBasicMaterial).opacity = 0.035 * sClose;
    (r.inlay.material as ShaderMaterial).uniforms.uO.value = arrive * (0.75 + 0.5 * sClose);

    // ---- the public path: traffic runs up the lane, meets the wall and goes no further
    const pubOn = smooth(clamp((sClose - 0.55) / 0.3));
    r.laneTex.offset.x -= dt * 0.5 * speed;
    (r.lane.material as MeshBasicMaterial).opacity = 0.95 * pubOn * (1 - 0.5 * sKill);
    const pa = (PUB_A * Math.PI) / 180, dirx = Math.sin(pa), dirz = Math.cos(pa);
    let hitGlow = 0;
    for (let i = 0; i < NET; i++) {
      const u = ((t * 0.13 + i / NET) % 1);
      const side = ((i * 0.61) % 1 - 0.5) * 0.85, y = 0.07 + ((i * 0.37) % 1) * 0.34;
      const wallR = Math.sqrt(R * R - side * side) + 0.04;
      const k = Math.min(1, u / 0.8);
      const dist = 3.4 + (wallR - 3.4) * k;
      const hit = clamp((u - 0.8) / 0.2);
      const op = pubOn * clamp(u / 0.1) * (1 - hit);
      o.position.set(dirx * dist - dirz * side, y, dirz * dist + dirx * side); o.rotation.set(0, 0, 0); o.scale.setScalar(op < 0.02 ? 0.0001 : 0.7 + 0.3 * op); o.updateMatrix(); r.net.setMatrixAt(i, o.matrix);
      c.setRGB(0.5 * op, 0.56 * op, 0.68 * op); r.net.setColorAt(i, c);
      const rp = r.ripples[i]; rp.position.set(dirx * wallR - dirz * side, y, dirz * wallR + dirx * side); const rs = 0.14 + hit * 0.6; rp.scale.set(rs, rs, 1);
      const ro = pubOn * (u > 0.8 ? (1 - hit) * 0.75 : 0); (rp.material as SpriteMaterial).opacity = ro; hitGlow = Math.max(hitGlow, ro);
    }
    r.net.instanceMatrix.needsUpdate = true; if (r.net.instanceColor) r.net.instanceColor.needsUpdate = true;
    (r.stop.material as MeshBasicMaterial).opacity = pubOn * (0.35 + 0.65 * hitGlow);

    // ---- outbound: packets leave the model for the gate and halt at the shutter
    let haltK = 0;
    for (let i = 0; i < OUT; i++) {
      const u = ((t * 0.2 + i / OUT) % 1);
      const k = Math.min(1, u / 0.7), e = 1 - (1 - k) * (1 - k);
      const gx = GATE.x - 0.12;
      const op = sGate * clamp(u / 0.08) * (1 - clamp((u - 0.78) / 0.22));
      o.position.set(OUT_FROM.x + (gx - OUT_FROM.x) * e, 0.3 - 0.04 * e, OUT_FROM.z + (GATE.z - OUT_FROM.z) * e); o.rotation.set(0, 0, 0); o.scale.setScalar(op < 0.02 ? 0.0001 : 1); o.updateMatrix(); r.out.setMatrixAt(i, o.matrix);
      c.setRGB(0.7 * op, 0.88 * op, 1.4 * op); r.out.setColorAt(i, c);
      if (u > 0.7) haltK = Math.max(haltK, sGate * (1 - clamp((u - 0.7) / 0.3)));
    }
    r.out.instanceMatrix.needsUpdate = true; if (r.out.instanceColor) r.out.instanceColor.needsUpdate = true;
    (r.shutter as MeshBasicMaterial).opacity = 0.16 + 0.5 * sGate; (r.shutter as MeshBasicMaterial).color.set(ICE).lerp(c.set(AMBER), haltK * 0.85);
    (r.halt.material as SpriteMaterial).opacity = haltK * 0.6; const hs = 0.3 + (1 - haltK) * 0.3; r.halt.scale.set(hs, hs, 1);
    (r.seamOut as MeshBasicMaterial).opacity = 0.25 + 0.5 * sGate;

    // ---- the officer: walks up, passes the role check, a question goes to the model, the answer is logged
    const cyc = 7.5, u = ((t / cyc) % 1);
    const walk = smooth(clamp(u / 0.35));
    const ra = (ROLE_A * Math.PI) / 180, od = R + 0.75 - walk * 0.75;
    r.officer.position.set(Math.sin(ra) * od, 0, Math.cos(ra) * od);
    const present = sRole * clamp(u / 0.06) * (1 - clamp((u - 0.42) / 0.07));
    r.officer.scale.setScalar(present < 0.02 ? 0.0001 : present);
    const pass = Math.exp(-Math.pow((u - 0.36) / 0.05, 2));
    (r.reader.material as MeshBasicMaterial).opacity = sRole * (0.05 + pass * 0.5);
    (r.seamRole as MeshBasicMaterial).opacity = 0.25 + sRole * (0.35 + pass * 0.6);
    (r.oRing.material as MeshBasicMaterial).opacity = 0.5 + 0.5 * pass;
    const qa = clamp((u - 0.38) / 0.22), back = clamp((u - 0.62) / 0.2);
    const askOp = sRole * (u > 0.38 && u < 0.84 ? 1 : 0);
    if (u < 0.62) { r.ask.position.lerpVectors(A0, A1, smooth(qa)); r.ask.position.y += Math.sin(qa * Math.PI) * 0.15; }
    else { r.ask.position.lerpVectors(A1, A2, smooth(back)); r.ask.position.y += Math.sin(back * Math.PI) * 0.18; }
    (r.ask.material as MeshBasicMaterial).opacity = askOp; r.askHalo.position.copy(r.ask.position); (r.askHalo.material as SpriteMaterial).opacity = askOp * 0.7;
    const trip = Math.floor(t / cyc);
    if (sRole > 0.5 && speed > 0.5 && u > 0.82 && st.lastTrip !== trip) { st.lastTrip = trip; st.logs = st.logs >= LOGS ? 3 : st.logs + 1; }
    const n = Math.max(2, st.logs);
    const fresh = sRole * Math.max(0, 1 - ((u - 0.84 + 1) % 1) * 2.2);
    for (let i = 0; i < LOGS; i++) {
      // each answer writes one line on the ledger, newest at the bottom of the list and lit
      const w = 0.2 + ((i * 0.37) % 1) * 0.12, y = 0.04 + 0.49 - i * 0.052, on = i < n ? 1 : 0;
      o.rotation.set(0, 0, 0); o.position.set(-0.15 + w / 2, y, 0.025); o.scale.set(on ? w : 0.0001, on ? 1 : 0.0001, 1); o.updateMatrix(); r.logs.setMatrixAt(i, o.matrix);
      o.position.set(-0.185, y, 0.025); o.scale.setScalar(on ? 1 : 0.0001); o.updateMatrix(); r.logEdges.setMatrixAt(i, o.matrix);
      const e = (i === n - 1 ? 0.55 + 1.5 * fresh : 0.3) * (0.45 + 0.55 * Math.max(sRole, 0.2)) * arrive;
      c.setRGB(0.55 * e, 0.76 * e, 1.0 * e); r.logs.setColorAt(i, c);
      c.setRGB(0.9 * e, 0.95 * e, 1.0 * e); r.logEdges.setColorAt(i, c);
    }
    for (const m of [r.logs, r.logEdges]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }

    // ---- tracks in the deck
    const tu = (r.tracks.material as ShaderMaterial).uniforms;
    tu.uReveal.value[0] = arrive; tu.uReveal.value[1] = sRole; tu.uReveal.value[2] = sRole; tu.uReveal.value[3] = sGate;
    tu.uT.value = t; tu.uLive.value = 1 - sKill; tu.uO.value = 0.9;

    // ---- kill switch: the button goes down, amber spreads from it
    r.button.position.y = 0.128 - 0.02 * sKill;
    const kp = 0.22 + sKill * (1.3 + 0.3 * Math.sin(drive.t * 3));
    (r.button.material as MeshBasicMaterial).color.setRGB(1.0 * kp, 0.66 * kp, 0.3 * kp);
    (r.swRing.material as MeshBasicMaterial).opacity = 0.18 + 0.7 * sKill; const sr = 1 + sKill * 0.35 * (0.5 + 0.5 * Math.sin(drive.t * 2)); r.swRing.scale.set(sr, sr, 1);
    (r.swHalo.material as SpriteMaterial).opacity = 0.55 * sKill;

    // ---- labels follow the step being told; the hero keeps three quiet ones
    const vis = mode === 'pin'
      ? [1 - 0.45 * sClose, (1 - step(2) * 0.6) * arrive, sClose * (1 - sGate * 0.7), sGate * (1 - sRole * 0.7), sRole * (1 - sKill * 0.6), sRole * (1 - sKill * 0.6), sKill, sGate * (1 - sRole * 0.7)]
      : [arrive * 0.9, arrive * 0.75, sClose * 0.8, 0, 0, 0, 0, 0];
    // on a phone only the labels of the step being told are shown, so they never crowd
    if (size.width < 520) for (let i = 0; i < vis.length; i++) if (vis[i] < 0.75) vis[i] = 0;
    v.set(CORE.x, 1.22 + GY, CORE.z); place(0, v, vis[0], 'c');
    // on a phone there is no room beside the shelves: their name sits on the deck in front of them, clear of the model
    if (size.width < 520) { v.set(REC.x - 0.45, 0.02 + GY, REC.z + 1.05); place(1, v, vis[1], 'c'); }
    else { v.set(REC.x - 0.3, 0.5 + GY, REC.z + 0.1); place(1, v, vis[1], 'r'); }
    v.set(R * 0.7, H * Math.max(0.3, sClose) + 0.08 + GY, -R * 0.7); place(2, v, vis[2], 'l');
    v.set(GATE.x + 0.08, 0.62 + GY, GATE.z); place(3, v, vis[3], 'l');
    v.set(ROLE.x + 0.3, 0.34 + GY, ROLE.z + 0.05); place(4, v, vis[4], 'l');
    v.set(LOG.x + 0.05, 0.74 + GY, LOG.z); place(5, v, vis[5], 'c');
    v.set(SWITCH.x + 0.24, 0.2 + GY, SWITCH.z); place(6, v, vis[6], 'l', sKill > 0.5);
    v.set(PUB.x * 1.42, 0.05 + GY, PUB.z * 1.42 + 0.12); place(7, v, vis[7], 'r', true);
  });

  return (
    <group position={[0, GY, 0]}>
      <primitive object={r.root} />
    </group>
  );
}

const VAULT_PIN: [number, number, number] = [3.75, 3.05, 5.35];
const VAULT_HERO: [number, number, number] = [3.95, 2.95, 5.6];
const VAULT_TARGET: [number, number, number] = [0.08, -0.4, 0.12];
/** On near-square boxes (phones, small tablets) the camera stands back a little so the whole deck stays in frame;
    boxes 1.3:1 and wider (every desktop layout) keep the authored position. */
function VaultRig({ pos }: { pos: [number, number, number] }) {
  const { size } = useThree();
  const a = size.width / Math.max(1, size.height);
  const k = a < 1.3 ? 1 + (1.3 - a) * 0.9 : 1;
  const p = useMemo<[number, number, number]>(() => [VAULT_TARGET[0] + (pos[0] - VAULT_TARGET[0]) * k, VAULT_TARGET[1] + (pos[1] - VAULT_TARGET[1]) * k, VAULT_TARGET[2] + (pos[2] - VAULT_TARGET[2]) * k], [pos, k]);
  return <Rig pos={p} target={VAULT_TARGET} sway={0.26} />;
}

/** The sovereign boundary, built as a model. mode 'pin' follows the storyline's five steps; 'hero' loops. */
export default function Vault({ mode = 'hero', className = '' }: { mode?: Mode; className?: string }) {
  const pos = mode === 'pin' ? VAULT_PIN : VAULT_HERO;
  return (
    <SceneCanvas mode={mode} className={className} camera={{ position: pos, fov: 30 }} fog={[8, 17]} envIntensity={0.7}
      label="A sovereign boundary: the department's model and its records inside a boundary of light, public traffic stopping at the wall, outbound traffic stopping at a gate, an officer entering through a role check with each answer logged, and a kill switch">
      <VaultRig pos={pos} />
      <Studio keyLight={1.15} rim={1.35} />
      <VaultModel mode={mode} />
    </SceneCanvas>
  );
}
