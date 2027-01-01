'use client';
import { useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/* ==================================================================
   The centrepiece of "every department": the State Intelligence
   Brain gets a crown, and the whole network a boundary.

   HubCrown: the hub's drum is finished like the Vidhana Soudha: a
   ring of columns, a cornice, the bulb dome, a lantern and finial;
   a soft rim of light traces the dome once the brain wakes.

   Boundary: a geodesic hemisphere over the hub and all seven
   campuses (the same sovereign boundary that grows over the Soudha
   earlier in the film). It draws itself from the ground up as the
   brain links the campuses, a light band riding the rising edge,
   then settles to a faint shell whose outline holds the eye on the
   centre. It respects the film's text masks so copy stays clear.
   ================================================================== */

const ADD = {
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  blendEquationAlpha: THREE.AddEquation, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
} as const;

const BULB: [number, number][] = [[1, 0], [1.06, 0.12], [1.08, 0.3], [1.02, 0.5], [0.86, 0.68], [0.6, 0.83], [0.32, 0.94], [0.1, 0.99], [0, 1]];
const lathe = (profile: [number, number][], y: number, seg = 64) => {
  const g = new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), seg);
  g.translate(0, y, 0);
  return g;
};
const cyl = (r0: number, r1: number, h: number, x: number, y: number, z: number, seg = 24) => {
  const g = new THREE.CylinderGeometry(r1, r0, h, seg, 1);
  g.translate(x, y + h / 2, z);
  return g;
};

/** the drum top is at y = 3.9 (see Hub in NetworkWorld); the finial ends near y = 10.4 */
export const CROWN_TOP = 10.4;

export function HubCrown({ solid, level }: { solid: THREE.Material; level: { value: number } }) {
  const geo = useMemo(() => {
    const P: THREE.BufferGeometry[] = [];
    P.push(cyl(3.78, 3.78, 0.22, 0, 3.9, 0, 64));                 // cornice over the glass drum
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; P.push(cyl(0.09, 0.09, 1.25, Math.cos(a) * 3.15, 4.12, Math.sin(a) * 3.15, 8)); }
    P.push(cyl(2.95, 2.95, 1.25, 0, 4.12, 0, 64));                // the inner drum behind the colonnade
    P.push(cyl(3.4, 3.4, 0.2, 0, 5.37, 0, 64));                   // second cornice
    P.push(lathe(BULB.map(([a, b]) => [a * 2.9, b * 3.3]), 5.57, 72)); // the bulb
    P.push(cyl(0.34, 0.4, 0.6, 0, 8.85, 0, 20));                  // lantern
    P.push(lathe(BULB.map(([a, b]) => [a * 0.38, b * 0.42]), 9.45, 20));
    P.push(cyl(0.04, 0.04, 0.55, 0, 9.85, 0, 8));                 // finial
    const g = mergeGeometries(P.map((x) => (x.index ? x.toNonIndexed() : x)), false)!;
    g.deleteAttribute('uv'); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.computeVertexNormals();
    return g;
  }, []);
  const rimGeo = useMemo(() => lathe(BULB.map(([a, b]) => [a * 2.98, b * 3.38]), 5.55, 72), []);
  const rimMat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, ...ADD, fog: false,
    uniforms: { uL: level, uT: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vW; varying float vY; void main(){ vY = position.y; vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uL; uniform float uT; varying vec3 vN; varying vec3 vW; varying float vY;
      void main(){ vec3 V = normalize(cameraPosition - vW); float f = 1. - abs(dot(normalize(vN), V)); f = f * f * f;
        float rib = pow(abs(cos(atan(vW.z, vW.x) * 8.)), 60.) * .6;           // sixteen ribs catch the light
        float up = smoothstep(5.6, 8.9, vY);
        float breathe = .85 + .15 * sin(uT * 1.3);
        float a = (f * 1.1 + rib * (.25 + .75 * up) * .5 + up * up * .12) * uL * breathe;
        gl_FragColor = vec4(vec3(.42, .68, 1.25) * a, 1.); }`,
  }), [level]);
  useFrame((_, dt) => { rimMat.uniforms.uT.value += Math.min(dt, 0.1); });
  return (
    <group>
      <mesh geometry={geo} material={solid} />
      <mesh geometry={rimGeo} material={rimMat} renderOrder={4} />
    </group>
  );
}

export function Boundary({ k, mask, maskB, R = 58 }: { k: { value: number }; mask: { value: THREE.Vector3 }; maskB: { value: THREE.Vector3 }; R?: number }) {
  const edges = useMemo(() => {
    const ico = new THREE.IcosahedronGeometry(R, 3);
    const e = new THREE.EdgesGeometry(ico, 1);
    const p = e.attributes.position as THREE.BufferAttribute; const keep: number[] = [];
    for (let i = 0; i < p.count; i += 2) { if (p.getY(i) > -0.5 && p.getY(i + 1) > -0.5) keep.push(p.getX(i), p.getY(i), p.getZ(i), p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3));
    ico.dispose(); e.dispose();
    return g;
  }, [R]);
  const common = /* glsl */`
    uniform float uRise; uniform float uO; uniform float uT; uniform vec3 uMask; uniform vec3 uMaskB; uniform float uR;
    float masks(){
      float xf = gl_FragCoord.x / uMask.x, yf = gl_FragCoord.y / uMaskB.x;
      return mix(1., .05 + .95 * smoothstep(uMask.y * .4, uMask.y, xf), uMask.z) * mix(1., .2 + .8 * smoothstep(uMaskB.y * .45, uMaskB.y, yf), uMaskB.z);
    }`;
  const lineMat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, ...ADD, fog: false,
    uniforms: { uRise: { value: 0 }, uO: { value: 0 }, uT: { value: 0 }, uMask: mask, uMaskB: maskB, uR: { value: R } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${common} varying vec3 vW;
      void main(){ if (vW.y > uRise) discard;
        vec3 n = normalize(vW); vec3 V = normalize(cameraPosition - vW); float f = 1. - abs(dot(n, V));
        float band = exp(-(uRise - vW.y) * .35);
        float s = fract(vW.y / uR * 1.4 - uT * .05); float scan = smoothstep(0., .03, s) * (1. - smoothstep(.03, .09, s));
        float a = (.022 + f * f * f * .4 + band * .9 * (1. - smoothstep(uR * .8, uR, uRise)) + scan * .07) * uO * masks();
        gl_FragColor = vec4(vec3(.3, .58, 1.2) * a, 1.); }`,
  }), [mask, maskB, R]); // eslint-disable-line react-hooks/exhaustive-deps
  const shellMat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, ...ADD, side: THREE.DoubleSide, fog: false,
    uniforms: { uRise: { value: 0 }, uO: { value: 0 }, uT: { value: 0 }, uMask: mask, uMaskB: maskB, uR: { value: R } },
    vertexShader: `varying vec3 vN; varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${common} varying vec3 vN; varying vec3 vW;
      void main(){ if (vW.y > uRise) discard;
        vec3 V = normalize(cameraPosition - vW); float f = 1. - abs(dot(normalize(vN), V)); f = f * f * f * f * f;
        float band = exp(-(uRise - vW.y) * .3) * (1. - smoothstep(uR * .7, uR, uRise));
        float foot = exp(-max(vW.y, 0.) * .25);                         // light pools where the shell meets the ground
        float a = (.003 + f * .26 + band * .12 + foot * .02) * uO * masks();
        gl_FragColor = vec4(vec3(.22, .48, 1.1) * a, 1.); }`,
  }), [mask, maskB, R]); // eslint-disable-line react-hooks/exhaustive-deps
  const ringMat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, ...ADD, fog: false,
    uniforms: { uO: { value: 0 }, uT: { value: 0 }, uMask: mask, uMaskB: maskB, uRise: { value: 0 }, uR: { value: R } },
    vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${common} varying vec2 vUv; varying vec3 vW;
      void main(){ float r = length(vW.xz); float d = abs(r - uR);
        float a = (exp(-d * d * 2.2) * .5 + exp(-d * .5) * .06);
        float run = .6 + .4 * pow(.5 + .5 * sin(atan(vW.z, vW.x) * 3. - uT * .6), 6.);  // a slow light runs round the foot
        gl_FragColor = vec4(vec3(.3, .6, 1.25) * a * run * uO * masks(), 1.); }`,
  }), [mask, maskB, R]); // eslint-disable-line react-hooks/exhaustive-deps

  useFrame((_, dt) => {
    const t = Math.min(dt, 0.1);
    const rise = -1 + k.value * (R + 3);
    const o = Math.min(1, k.value * 6);
    for (const m of [lineMat, shellMat, ringMat]) { m.uniforms.uRise.value = rise; m.uniforms.uO.value = o; m.uniforms.uT.value += t; }
  });
  return (
    <group>
      <mesh material={shellMat} renderOrder={4}><sphereGeometry args={[R, 96, 32, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <lineSegments geometry={edges} material={lineMat} renderOrder={4} />
      <mesh material={ringMat} rotation-x={-Math.PI / 2} position={[0, 0.15, 0]} renderOrder={3}><ringGeometry args={[R - 6, R + 6, 160, 1]} /></mesh>
    </group>
  );
}
