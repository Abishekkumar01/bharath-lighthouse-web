'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Float32BufferAttribute, Group, InstancedMesh, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, Points, QuadraticBezierCurve3, ShaderMaterial, SphereGeometry, TorusGeometry,
  TubeGeometry, Vector3, CustomBlending, OneFactor, LineSegments, EdgesGeometry, LineBasicMaterial, type PerspectiveCamera,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SceneCanvas, Rig, useDrive, useLabels, seg, smooth, ease, clamp, type Mode } from './core';
import { addMat, flowMat, ICE, poolMat } from './materials';

/* Motif (b): department islands joining one State core.
   One department lights with its records, its own model and its officers; the
   pattern repeats around the State; each department then links into the State
   Intelligence core, which connects them without replacing what each one runs;
   a sovereign boundary closes over the whole. Timeline (a: 0..1) matches the
   "From one department to every department" chapter. */

const DEPTS = ['Energy', 'Water resources', 'Revenue', 'Health', 'Education', 'Agriculture', 'Industries', 'Urban development', 'Transport', 'Rural development', 'Finance', 'Citizen services'];
const N = DEPTS.length;
const RX = 2.9, RZ = 1.95;
const lightAt = (i: number) => (i === 0 ? 0.04 : 0.2 + (i - 1) * 0.034);
const ISL = DEPTS.map((k, i) => {
  const a = (-150 + i * 30) * (Math.PI / 180);
  return { k, a, x: Math.cos(a) * RX, z: Math.sin(a) * RZ, ux: Math.cos(a), uz: Math.sin(a) };
});

/** tubes merged into one mesh, each carrying its index (aI) and position along itself (aU) */
function tubes(curves: QuadraticBezierCurve3[], radius: number) {
  const geos = curves.map((cv, i) => {
    const g = new TubeGeometry(cv, 48, radius, 5, false);
    const uv = g.getAttribute('uv'); const n = uv.count;
    const aU = new Float32Array(n), aI = new Float32Array(n).fill(i);
    for (let j = 0; j < n; j++) aU[j] = uv.getX(j);
    g.setAttribute('aU', new Float32BufferAttribute(aU, 1)); g.setAttribute('aI', new Float32BufferAttribute(aI, 1));
    g.deleteAttribute('normal'); g.deleteAttribute('uv');
    return g;
  });
  return mergeGeometries(geos)!;
}

function World({ mode }: { mode: Mode }) {
  const drive = useDrive();
  const { gl, camera, size } = useThree();
  const root = useRef<Group>(null);
  const place = useLabels(useMemo(() => [...DEPTS, 'State Intelligence', 'Sovereign boundary'], []), 's3-l-dept');

  const r = useMemo(() => {
    const plat = new InstancedMesh(new CylinderGeometry(0.38, 0.34, 0.09, 6), new MeshStandardMaterial({ color: '#ffffff', metalness: 0.8, roughness: 0.32 }), N);
    const under = new InstancedMesh(new ConeGeometry(0.3, 0.42, 6), new MeshStandardMaterial({ color: '#0b1119', metalness: 0.7, roughness: 0.5 }), N);
    const bits = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ color: '#ffffff', metalness: 0.5, roughness: 0.4 }), N * 3);
    const lit = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial({ color: '#ffffff', transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false }), N);
    // rim of every island in one draw: each vertex knows its island
    const rp: number[] = [], ri: number[] = [];
    ISL.forEach((s, i) => { for (let j = 0; j < 6; j++) { const a0 = (j / 6) * Math.PI * 2 + Math.PI / 6, a1 = ((j + 1) / 6) * Math.PI * 2 + Math.PI / 6; rp.push(s.x + Math.cos(a0) * 0.39, 0.048, s.z + Math.sin(a0) * 0.39, s.x + Math.cos(a1) * 0.39, 0.048, s.z + Math.sin(a1) * 0.39); ri.push(i, i); } });
    const rimGeo = new BufferGeometry(); rimGeo.setAttribute('position', new Float32BufferAttribute(rp, 3)); rimGeo.setAttribute('aI', new Float32BufferAttribute(ri, 1));
    const rimMat = new ShaderMaterial({
      uniforms: { uOn: { value: new Array(N).fill(0) } },
      vertexShader: `attribute float aI; varying float vI; void main(){ vI = aI; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying float vI; uniform float uOn[${N}]; void main(){ float o = uOn[int(vI + 0.5)]; float a = 0.14 + 0.7 * o; gl_FragColor = vec4(vec3(0.66, 0.84, 1.0) * a, a); }`,
      transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneFactor,
    });
    const rimLines = new LineSegments(rimGeo, rimMat);

    // links: neighbour to neighbour (reuse what works), then every island to the core
    const ring = ISL.map((s, i) => {
      const p = ISL[(i + N - 1) % N];
      const mid = new Vector3((p.x + s.x) / 2, 0.42, (p.z + s.z) / 2); mid.x *= 1.16; mid.z *= 1.16;
      return new QuadraticBezierCurve3(new Vector3(p.x, 0.06, p.z), mid, new Vector3(s.x, 0.06, s.z));
    });
    const spokes = ISL.map((s) => new QuadraticBezierCurve3(new Vector3(s.x, 0.08, s.z), new Vector3(s.x * 0.45, 1.05, s.z * 0.45), new Vector3(s.ux * 0.42, 0.42, s.uz * 0.42)));
    const ringMesh = new Mesh(tubes(ring, 0.006), flowMat(N));
    const spokeMesh = new Mesh(tubes(spokes, 0.011), flowMat(N));
    ringMesh.frustumCulled = spokeMesh.frustumCulled = false;

    // the State core: a faceted tower, a lit heart, two slow rings
    const core = new Group();
    const towerGeo = new CylinderGeometry(0.42, 0.5, 0.95, 6);
    const tower = new Mesh(towerGeo, new MeshStandardMaterial({ color: '#1a2635', metalness: 0.85, roughness: 0.2, transparent: true, opacity: 0.62 }));
    tower.position.y = 0.45;
    const towerEdges = new LineSegments(new EdgesGeometry(towerGeo), new LineBasicMaterial({ color: '#a9d6ff', transparent: true, opacity: 0.55 }));
    towerEdges.position.y = 0.45;
    const heart = new Mesh(new CylinderGeometry(0.2, 0.2, 1.02, 6), new MeshBasicMaterial({ color: '#9fcbff', transparent: true, opacity: 0.0, blending: AdditiveBlending, depthWrite: false, toneMapped: false }));
    heart.position.y = 0.46;
    const torusMat = new MeshBasicMaterial({ color: '#a9d6ff', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false });
    const t1 = new Mesh(new TorusGeometry(0.78, 0.006, 6, 96), torusMat); t1.rotation.x = Math.PI / 2; t1.position.y = 0.5;
    const t2 = new Mesh(new TorusGeometry(1.0, 0.004, 6, 96), torusMat); t2.rotation.x = Math.PI / 2; t2.position.y = 0.2;
    core.add(heart, tower, towerEdges, t1, t2);

    // glows: one point per island plus the core, in one draw
    const gp: number[] = [], gi: number[] = [];
    ISL.forEach((s, i) => { gp.push(s.x, 0.22, s.z); gi.push(i); });
    gp.push(0, 0.62, 0); gi.push(N);
    const gGeo = new BufferGeometry(); gGeo.setAttribute('position', new Float32BufferAttribute(gp, 3)); gGeo.setAttribute('aI', new Float32BufferAttribute(gi, 1));
    const glowMat = new ShaderMaterial({
      uniforms: { uOn: { value: new Array(N + 1).fill(0) }, uPx: { value: 1 } },
      vertexShader: `attribute float aI; uniform float uOn[${N + 1}]; uniform float uPx; varying float vO;
        void main(){ int i = int(aI + 0.5); vO = uOn[i]; vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = (i == ${N} ? 2.4 : 1.0) * uPx * (0.5 + 0.5 * vO) / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vO; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - d), 2.4) * vO * 0.55; gl_FragColor = vec4(vec3(0.55, 0.78, 1.0) * a, a); }`,
      transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneFactor,
    });
    const glows = new Points(gGeo, glowMat); glows.frustumCulled = false;

    // sovereign boundary: a dome that rises from the ground
    const domeGeo = new SphereGeometry(1, 56, 20, 0, Math.PI * 2, 0, Math.PI / 2);
    const dome = new Mesh(domeGeo, addMat(/* glsl */ `
      varying vec3 vN; varying vec3 vV; varying float vY; uniform float uR; uniform float uO;
      void main(){
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.6);
        float lat = smoothstep(0.985, 1.0, abs(sin(vY * 3.14159 * 6.0))) * 0.35;
        float show = smoothstep(uR, uR - 0.1, vY);
        float edge = exp(-abs(vY - uR) * 60.0) * step(uR, 1.0);
        float a = (f * 0.5 + lat * 0.25 + edge * 0.7) * show * uO;
        gl_FragColor = vec4(vec3(0.42, 0.66, 1.0) * a, a * 0.7);
      }`, { uR: { value: 0 }, uO: { value: 0 } }, /* glsl */ `
      varying vec3 vN; varying vec3 vV; varying float vY;
      void main(){ vY = position.y; vN = normalMatrix * normal; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`, false));
    dome.scale.set(RX + 0.95, 2.1, RZ + 0.85); dome.position.y = -0.05;
    const pool = new Mesh(new PlaneGeometry(6, 4.4), poolMat(undefined, 0.12)); pool.rotation.x = -Math.PI / 2; pool.position.y = -0.3;
    return { plat, under, bits, lit, rimLines, ringMesh, spokeMesh, core, tower, heart, torusMat, t1, t2, glows, dome, pool };
  }, []);

  const o = useMemo(() => new Object3D(), []);
  const c = useMemo(() => new Color(), []);
  const v = useMemo(() => new Vector3(), []);

  useFrame(() => {
    const t = drive.t;
    const a = mode === 'pin' ? drive.p : 0.02 + 0.98 * ease(clamp(drive.intro / 7.5));
    const ons: number[] = [];
    const rimU = (r.rimLines.material as ShaderMaterial).uniforms.uOn.value as number[];
    const glowU = (r.glows.material as ShaderMaterial).uniforms;
    glowU.uPx.value = gl.domElement.height / (2 * Math.tan(((camera as PerspectiveCamera).fov * Math.PI) / 360));
    const ringU = (r.ringMesh.material as ShaderMaterial).uniforms, spokeU = (r.spokeMesh.material as ShaderMaterial).uniforms;
    const hub = smooth(seg(a, 0.62, 0.76)), live = seg(a, 0.74, 0.8), bnd = seg(a, 0.8, 0.92);

    ISL.forEach((s, i) => {
      const k = smooth(seg(a, lightAt(i), lightAt(i) + 0.05)); ons.push(k);
      const bob = Math.sin(t * 0.7 + i * 0.9) * 0.025;
      // platform and its underside
      o.position.set(s.x, bob, s.z); o.rotation.set(0, Math.PI / 6, 0); o.scale.set(1, 1, 1); o.updateMatrix(); r.plat.setMatrixAt(i, o.matrix);
      c.setRGB(0.1 + 0.12 * k, 0.13 + 0.16 * k, 0.18 + 0.24 * k); r.plat.setColorAt(i, c);
      o.position.set(s.x, bob - 0.255, s.z); o.rotation.set(Math.PI, Math.PI / 6, 0); o.updateMatrix(); r.under.setMatrixAt(i, o.matrix);
      // records, model, officers: rise in turn as the department lights
      const tx = -s.uz, tz = s.ux; // tangent
      const items = [
        { d: -0.17, sx: 0.2, sy: 0.05, sz: 0.13, at: 0 },
        { d: 0.02, sx: 0.12, sy: 0.14, sz: 0.12, at: 0.25 },
        { d: 0.19, sx: 0.06, sy: 0.11, sz: 0.06, at: 0.5 },
      ];
      items.forEach((it, j) => {
        const kk = smooth(seg(k, it.at, it.at + 0.5));
        o.position.set(s.x + tx * it.d, bob + 0.045 + (it.sy * kk) / 2, s.z + tz * it.d);
        o.rotation.set(0, -s.a, 0); o.scale.set(it.sx, Math.max(0.0001, it.sy * kk), it.sz); o.updateMatrix();
        r.bits.setMatrixAt(i * 3 + j, o.matrix);
        c.setRGB(0.18 + 0.1 * kk, 0.22 + 0.14 * kk, 0.3 + 0.2 * kk); r.bits.setColorAt(i * 3 + j, c);
      });
      // the department's own model glows on top
      const km = smooth(seg(k, 0.4, 1));
      o.position.set(s.x + tx * 0.02, bob + 0.045 + 0.14 * km + 0.004, s.z + tz * 0.02);
      o.rotation.set(0, -s.a, 0); o.scale.set(0.1, 0.006, 0.1); o.updateMatrix(); r.lit.setMatrixAt(i, o.matrix);
      const pulse = live * (0.5 + 0.5 * Math.sin(t * 2 + i));
      c.copy(ICE).multiplyScalar(km * (0.55 + 0.35 * pulse)); r.lit.setColorAt(i, c);
      rimU[i] = k;
      glowU.uOn.value[i] = k * (0.6 + 0.4 * pulse);
      ringU.uReveal.value[i] = i === 0 ? 0 : seg(a, lightAt(i) - 0.012, lightAt(i) + 0.03);
      spokeU.uReveal.value[i] = seg(a, 0.6 + i * 0.01, 0.68 + i * 0.01);
    });
    glowU.uOn.value[N] = hub * (0.8 + 0.2 * Math.sin(t * 1.4));
    ringU.uT.value = spokeU.uT.value = t;
    ringU.uLive.value = live * 0.4; spokeU.uLive.value = live;
    ringU.uO.value = 0.75; spokeU.uO.value = 1;
    for (const m of [r.plat, r.under, r.bits, r.lit]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }

    // the core forms, its rings turn
    r.core.scale.setScalar(0.6 + 0.4 * hub); r.core.visible = hub > 0.001;
    (r.heart.material as MeshBasicMaterial).opacity = hub * (0.55 + 0.2 * Math.sin(t * 1.4));
    r.torusMat.opacity = hub * 0.45;
    r.t1.rotation.z = t * 0.25; r.t2.rotation.z = -t * 0.16;
    const du = (r.dome.material as ShaderMaterial).uniforms; du.uR.value = 1.06 * ease(bnd); du.uO.value = bnd > 0 ? 1 : 0;

    if (root.current) {
      root.current.rotation.y = Math.sin(t * 0.06) * 0.06 + (mode === 'pin' ? (drive.p - 0.5) * 0.12 : 0);
      root.current.updateMatrixWorld();
      ISL.forEach((s, i) => {
        v.set(s.x + s.ux * 0.5, 0.05, s.z + s.uz * 0.42).applyMatrix4(root.current!.matrixWorld);
        const anchor = s.ux > 0.35 ? 'l' : s.ux < -0.35 ? 'r' : 'c';
        if (anchor === 'c') v.y += s.uz < 0 ? 0.32 : -0.34;
        // narrow boxes (phones) keep only the first department named, so twelve labels never pile up
        const narrow = size.width < 520;
        place(i, v, narrow && i !== 0 ? 0 : 0.25 + 0.75 * ons[i], anchor, ons[i] > 0.5 && (mode !== 'pin' || drive.p < 0.6));
      });
      // on a phone-width box the core's name sits centred over the tower, clear of the islands beside it
      if (size.width < 520) { v.set(0, 1.42, 0).applyMatrix4(root.current.matrixWorld); place(N, v, hub * (1 - smooth(seg(a, 0.84, 0.9))), 'c', true); }
      else { v.set(0.5, 0.95, 0.35).applyMatrix4(root.current.matrixWorld); place(N, v, hub, 'l', true); }
      v.set(0, 2.18, 0).applyMatrix4(root.current.matrixWorld); place(N + 1, v, smooth(seg(a, 0.86, 0.92)) * 0.9, 'c');
    }
  });

  return (
    <group ref={root}>
      <primitive object={r.pool} />
      <primitive object={r.under} />
      <primitive object={r.plat} />
      <primitive object={r.rimLines} />
      <primitive object={r.bits} />
      <primitive object={r.lit} />
      <primitive object={r.ringMesh} />
      <primitive object={r.spokeMesh} />
      <primitive object={r.core} />
      <primitive object={r.glows} />
      <primitive object={r.dome} />
    </group>
  );
}

/* a feature row stacked under its copy (below the desktop layout) brings the camera in, so the ring fills the box */
const CAM_WIDE: [number, number, number] = [0, 5.6, 9.4];
const CAM_NEAR: [number, number, number] = [0, 4.75, 7.95];

/** Department islands linking into one State core. 'pin' follows a pinned chapter; 'enter' plays once it is on screen. */
export default function Islands({ mode = 'enter', className = '' }: { mode?: 'pin' | 'enter'; className?: string }) {
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (mode !== 'enter') return;
    const q = matchMedia('(max-width: 1023px)');
    const on = () => setNear(q.matches);
    on(); q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
  }, [mode]);
  return (
    <SceneCanvas mode={mode} className={className} camera={{ position: CAM_WIDE, fov: 38 }} fog={[9, 18]}
      label="Twelve departments light up one by one, each with its own records, model and officers, then all link into one State Intelligence core inside a sovereign boundary">
      <Rig pos={near ? CAM_NEAR : CAM_WIDE} target={[0, 0.05, 0.2]} sway={0.25} fov={38} />
      <hemisphereLight args={['#b9d6ff', '#05070a', 0.55]} />
      <directionalLight position={[3, 7, 4]} intensity={1.0} color="#dbe9ff" />
      <pointLight position={[0, 1.6, 0]} intensity={5} distance={6} color="#3d8bff" />
      <World mode={mode} />
    </SceneCanvas>
  );
}
