'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  AdditiveBlending, BoxGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Object3D, PlaneGeometry, ShaderMaterial, TubeGeometry, Vector3,
} from 'three';
import { SceneCanvas, Rig, useDrive, useLabels, seg, smooth } from './core';
import { flowMat, ICE, poolMat, rimMat } from './materials';

/* Motif (d): a question turns rows of records into an answer.
   A field of records lies on the department's data plate. A light passes over
   it and picks out the rows that match; they lift, regroup and stack into the
   answer as columns, a trend line draws across their tops, then the field
   settles back and the next question begins. ~10 s per loop. */

const COLS = 12, ROWS = 7, N = COLS * ROWS;
const BARS = [3, 5, 4, 6, 5, 7, 8];
const CUBE = 0.15, GAP = 0.06;
const LOOP = 10;

type C = { fx: number; fz: number; fy: number; pick: number; bx: number; by: number; bz: number };

function layout(): C[] {
  const cubes: C[] = [];
  // the answer needs this many picked cubes
  const need = BARS.reduce((s, b) => s + b, 0);
  const slots: { bx: number; by: number; bz: number }[] = [];
  BARS.forEach((h, b) => { for (let j = 0; j < h; j++) slots.push({ bx: (b - (BARS.length - 1) / 2) * (CUBE + GAP) * 1.55, by: CUBE / 2 + j * (CUBE + 0.012), bz: 0.55 }); });
  // a deterministic scatter of picks across the field
  const order = Array.from({ length: N }, (_, i) => i).sort((a, b) => Math.sin(a * 78.233) - Math.sin(b * 78.233));
  const picked = new Map<number, number>(); order.slice(0, need).forEach((id, k) => picked.set(id, k));
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const id = r * COLS + c;
    const k = picked.get(id);
    const s = k !== undefined ? slots[k] : { bx: 0, by: 0, bz: 0 };
    cubes.push({ fx: (c - (COLS - 1) / 2) * (CUBE + GAP), fz: (r - (ROWS - 1) / 2) * (CUBE + GAP) - 0.25, fy: CUBE / 2, pick: k === undefined ? -1 : k, ...s });
  }
  return cubes;
}

function Field() {
  const drive = useDrive();
  const root = useRef<Group>(null);
  const cubes = useMemo(layout, []);
  const place = useLabels(useMemo(() => ['Question · pending files by district', 'Answer · with its query and source'], []), 's3-l-tag');

  const r = useMemo(() => {
    const mat = new MeshStandardMaterial({ color: '#ffffff', metalness: 0.55, roughness: 0.32, emissive: '#5a9cff', emissiveIntensity: 1 });
    // picked cubes glow: emissive follows each cube's own colour
    mat.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_INSTANCING_COLOR\n totalEmissiveRadiance *= max(vColor.b - 0.42, 0.0) * 0.9;\n#endif');
    };
    const mesh = new InstancedMesh(new BoxGeometry(CUBE, CUBE, CUBE), mat, N);
    const plate = new Mesh(new BoxGeometry(COLS * (CUBE + GAP) + 0.5, 0.06, ROWS * (CUBE + GAP) + 1.4), new MeshStandardMaterial({ color: '#0d141e', metalness: 0.85, roughness: 0.3 }));
    plate.position.set(0, -0.03, 0.08);
    const rim = new Mesh(new PlaneGeometry(COLS * (CUBE + GAP) + 0.46, ROWS * (CUBE + GAP) + 1.36), rimMat((COLS * (CUBE + GAP) + 0.46) / (ROWS * (CUBE + GAP) + 1.36)));
    rim.rotation.x = -Math.PI / 2; rim.position.set(0, 0.002, 0.08);
    const scan = new Mesh(new PlaneGeometry(0.05, ROWS * (CUBE + GAP) + 0.2), new MeshBasicMaterial({ color: '#dff0ff', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, toneMapped: false }));
    scan.rotation.x = -Math.PI / 2; scan.position.y = 0.01;
    const wash = new Mesh(new PlaneGeometry(0.6, ROWS * (CUBE + GAP) + 0.2), new MeshBasicMaterial({ color: '#3d8bff', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }));
    wash.rotation.x = -Math.PI / 2; wash.position.y = 0.006;
    // trend across the bar tops
    const tops = BARS.map((h, b) => new Vector3((b - (BARS.length - 1) / 2) * (CUBE + GAP) * 1.55, h * (CUBE + 0.012) + 0.12, 0.55));
    const curve = new CatmullRomCurve3(tops, false, 'catmullrom', 0.3);
    const g = new TubeGeometry(curve, 96, 0.008, 5, false); const uv = g.getAttribute('uv'); const n = uv.count;
    const aU = new Float32Array(n); for (let j = 0; j < n; j++) aU[j] = uv.getX(j);
    g.setAttribute('aU', new Float32BufferAttribute(aU, 1)); g.setAttribute('aI', new Float32BufferAttribute(new Float32Array(n), 1)); g.deleteAttribute('normal'); g.deleteAttribute('uv');
    const trend = new Mesh(g, flowMat(1)); trend.frustumCulled = false;
    const pool = new Mesh(new PlaneGeometry(6, 5), poolMat(undefined, 0.16)); pool.rotation.x = -Math.PI / 2; pool.position.y = -0.07;
    return { mesh, plate, rim, scan, wash, trend, tops, pool };
  }, []);

  const o = useMemo(() => new Object3D(), []);
  const c = useMemo(() => new Color(), []);
  const v = useMemo(() => new Vector3(), []);

  useFrame(() => {
    const t = drive.t, L = (drive.intro % LOOP) / LOOP;
    const intro = smooth(seg(drive.intro, 0, 1.2));
    // 0.06–0.26 the light passes; 0.28–0.5 picks lift and stack; 0.5–0.62 trend; hold; 0.86–0.98 settle back
    const sx = seg(L, 0.06, 0.26);
    const half = (COLS * (CUBE + GAP)) / 2;
    const scanX = -half + sx * half * 2;
    const scanOn = sx > 0 && sx < 1 ? 1 : 0;
    r.scan.position.x = scanX; r.wash.position.x = scanX - 0.25;
    (r.scan.material as MeshBasicMaterial).opacity = scanOn * 0.9;
    (r.wash.material as MeshBasicMaterial).opacity = scanOn * 0.28;
    const back = smooth(seg(L, 0.86, 0.98));

    cubes.forEach((q, i) => {
      const touched = scanX > q.fx - 0.02 ? 1 : 0;
      let x = q.fx, y = q.fy, z = q.fz, b = 0.32;
      const idle = Math.sin(t * 1.2 + i * 0.7) * 0.004;
      if (q.pick >= 0) {
        const sel = touched && L < 0.86 ? smooth(seg(L, 0.06 + ((q.fx + half) / (half * 2)) * 0.2, 0.09 + ((q.fx + half) / (half * 2)) * 0.2)) : 0;
        const start = 0.28 + (q.pick / 42) * 0.12;
        const m = smooth(seg(L, start, start + 0.12)) * (1 - back);
        x = q.fx + (q.bx - q.fx) * m; z = q.fz + (q.bz - q.fz) * m;
        y = q.fy + (q.by - q.fy) * m + Math.sin(m * Math.PI) * 0.45;
        b = 0.32 + 0.3 * Math.max(sel * (1 - back), m) + 0.12 * sel * (1 - back);
      } else {
        const dim = smooth(seg(L, 0.3, 0.42)) * (1 - back);
        b = 0.32 - dim * 0.16;
        y = q.fy - dim * 0.04;
      }
      o.position.set(x, y + idle, z); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix();
      r.mesh.setMatrixAt(i, o.matrix);
      c.setRGB(b * 0.55, b * 0.7, Math.min(1, b * 1.0)); r.mesh.setColorAt(i, c);
    });
    r.mesh.instanceMatrix.needsUpdate = true; if (r.mesh.instanceColor) r.mesh.instanceColor.needsUpdate = true;

    const tu = (r.trend.material as ShaderMaterial).uniforms;
    tu.uReveal.value[0] = smooth(seg(L, 0.5, 0.62)) * (1 - back); tu.uLive.value = seg(L, 0.62, 0.66) * (1 - back); tu.uT.value = t; tu.uO.value = intro;
    const ru = (r.rim.material as ShaderMaterial).uniforms; ru.uO.value = intro; ru.uA.value = 0.35 + 0.65 * scanOn; ru.uPass.value = 0.2;

    if (root.current) {
      root.current.rotation.y = -0.35 + Math.sin(t * 0.09) * 0.1;
      root.current.updateMatrixWorld();
      v.set(-half + 0.1, 0.62, -1.05).applyMatrix4(root.current.matrixWorld);
      place(0, v, intro * Math.min(1, 0.3 + 0.7 * (1 - smooth(seg(L, 0.3, 0.4)) + smooth(seg(L, 0.9, 1)))), 'l', scanOn > 0);
      v.copy(r.tops[BARS.length - 1]).add({ x: 0.1, y: 0.18, z: 0 } as Vector3).applyMatrix4(root.current.matrixWorld);
      place(1, v, intro * smooth(seg(L, 0.6, 0.68)) * (1 - back), 'r', true);
    }
  });

  return (
    <group ref={root}>
      <primitive object={r.pool} />
      <primitive object={r.plate} />
      <primitive object={r.rim} />
      <primitive object={r.wash} />
      <primitive object={r.scan} />
      <primitive object={r.mesh} />
      <primitive object={r.trend} />
    </group>
  );
}

/** Records resolving into an answer: the NL to SQL hero. Loops on its own clock. */
export default function DataCubes({ className = '' }: { className?: string }) {
  return (
    <SceneCanvas mode="enter" className={className} camera={{ position: [2.6, 3.0, 4.6], fov: 34 }} fog={[5.5, 12]} envIntensity={0.3}
      label="A light passes over rows of records, the matching ones lift and stack into columns, and a trend line draws across the answer">
      <Rig pos={[2.6, 3.0, 4.6]} target={[0, 0.45, 0.15]} sway={0.25} />
      <hemisphereLight args={['#c9ddff', '#05070a', 0.55]} />
      <directionalLight position={[-3, 6, 4]} intensity={0.85} color="#eef5ff" />
      <pointLight position={[2, 1.4, 2]} intensity={4} distance={7} color="#3d8bff" />
      <Field />
    </SceneCanvas>
  );
}
