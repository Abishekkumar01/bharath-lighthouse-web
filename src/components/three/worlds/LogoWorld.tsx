'use client';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { director, smooth } from '../director';
import { MARK_B, MARK_DOTS } from '@/lib/logoData';
import { footerOverlap, scrollState } from '@/lib/store';
import { rng } from '../util';

/* ==================================================================
   Close: the Bharath Lighthouse mark assembles in 3D. Metallic studs
   (the halftone ring) settle into place around the disc, and the B
   is cut through it, exactly as traced from the brand files.
   ================================================================== */

const S = 0.82; // logo scale (disc radius in world units)

function useMarkGeometry() {
  return useMemo(() => {
    const data = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${MARK_B}"/></svg>`);
    const bShapes = data.paths.flatMap((p) => SVGLoader.createShapes(p));
    // disc with the B's outer contour as a hole; the B's counters stay solid
    const disc = new THREE.Shape(); disc.absarc(0, 0, 1, 0, Math.PI * 2, false);
    const counters: THREE.Shape[] = [];
    for (const sh of bShapes) {
      disc.holes.push(new THREE.Path(sh.getPoints(24)));
      for (const h of sh.holes) counters.push(new THREE.Shape(h.getPoints(24)));
    }
    const opts = { depth: 0.22, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 3, curveSegments: 64 };
    const discGeo = new THREE.ExtrudeGeometry([disc, ...counters], opts);
    // SVG is y-down: a half-turn about x flips y without mirroring the winding
    discGeo.rotateX(Math.PI);
    discGeo.translate(0, 0, 0.11);
    const bGeo = new THREE.ExtrudeGeometry(bShapes, { depth: 0.08, bevelEnabled: false, curveSegments: 32 });
    bGeo.rotateX(Math.PI); // recessed: front face sits behind the disc face, a cut letter
    return { discGeo, bGeo };
  }, []);
}

export default function LogoWorld() {
  const root = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const dotsRef = useRef<THREE.InstancedMesh>(null);
  const { discGeo, bGeo } = useMarkGeometry();
  const mats = useMemo(() => ({
    disc: new THREE.MeshPhysicalMaterial({ color: '#f4f7fd', metalness: 0.05, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.6 }),
    b: new THREE.MeshPhysicalMaterial({ color: '#050b1a', metalness: 0.5, roughness: 0.3, emissive: new THREE.Color('#123a99'), emissiveIntensity: 0.35, envMapIntensity: 1.2 }),
    dot: new THREE.MeshStandardMaterial({ color: '#d4dbe6', metalness: 0.9, roughness: 0.25, envMapIntensity: 1.8 }),
  }), []);
  const dots = useMemo(() => {
    const R = rng(8);
    return MARK_DOTS.map(([x, y, r]) => {
      const a = R() * Math.PI * 2, rr = 6 + R() * 10;
      return { x: x * S, y: -y * S, r: r * S, d: Math.hypot(x, y), sx: Math.cos(a) * rr, sy: Math.sin(a) * rr * 0.6, sz: -8 - R() * 18, rot: R() * 6 };
    });
  }, []);
  const m = useMemo(() => new THREE.Object3D(), []);
  useFrame((st) => {
    const on = director.world === 'logo';
    if (root.current) root.current.visible = on;
    if (!on) return;
    const r = director.chapter === 'close' ? director.r : 1;
    const t = st.clock.elapsedTime;
    const im = dotsRef.current;
    if (im) {
      dots.forEach((d, i) => {
        const k = smooth(0.08 + d.d * 0.1, 0.36 + d.d * 0.1, r);
        const e = 1 - Math.pow(1 - k, 3);
        m.position.set(d.sx + (d.x - d.sx) * e, d.sy + (d.y - d.sy) * e, d.sz * (1 - e));
        m.rotation.set(Math.PI / 2 + (1 - e) * d.rot, 0, 0);
        const sc = d.r * (0.3 + 0.7 * e);
        m.scale.set(sc, 0.08 * S, sc);
        m.updateMatrix(); im.setMatrixAt(i, m.matrix);
      });
      im.instanceMatrix.needsUpdate = true;
    }
    const disc = smooth(0.18, 0.48, r);
    if (spin.current) {
      spin.current.scale.setScalar(S * (0.6 + 0.4 * disc));
      spin.current.rotation.y = (1 - disc) * -1.2 + Math.sin(t * 0.4) * 0.12;
      spin.current.rotation.x = Math.sin(t * 0.3) * 0.05;
    }
    mats.disc.opacity = disc; mats.disc.transparent = disc < 1;
    mats.b.opacity = disc; mats.b.transparent = disc < 1;
    // as the footer rises into view, the mark settles smaller in the space left above it
    const f = Math.min(0.6, footerOverlap() / Math.max(1, scrollState.vh));
    if (root.current) {
      root.current.position.y = 1.55 + (1 - disc) * 0.3 - f * 1.1;
      root.current.scale.setScalar(1 - f * 0.78);
    }
  });
  return (
    <group ref={root} visible={false} position={[0, 1.4, 0]}>
      <group ref={spin}>
        <mesh geometry={discGeo} material={mats.disc} />
        <mesh geometry={bGeo} material={mats.b} />
      </group>
      <instancedMesh ref={dotsRef} args={[undefined, mats.dot, dots.length]} frustumCulled={false}>
        <cylinderGeometry args={[1, 1, 1, 18, 1]} />
      </instancedMesh>
    </group>
  );
}
