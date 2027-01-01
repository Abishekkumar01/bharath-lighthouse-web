'use client';
import { useMemo } from 'react';
import {
  AdditiveBlending, CanvasTexture, Color, DoubleSide, EdgesGeometry, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace, type BufferGeometry, type Texture,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { poolMat } from './materials';

/* Shared parts for the product miniatures (rack, accelerator sled, sovereign core): one material
   language (graphite, brushed aluminium, smoked glass, small lit parts), a studio light rig and a
   plinth, so every model reads as part of one crafted series. */

export const rbox = (w: number, h: number, d: number, r = 0.02, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2, h / 2, d / 2));

export const mat = {
  graphite: (c = '#171d28') => new MeshStandardMaterial({ color: c, metalness: 0.78, roughness: 0.36 }),
  dark: (c = '#0b0f16') => new MeshStandardMaterial({ color: c, metalness: 0.55, roughness: 0.5 }),
  alu: (c = '#b9c3d0') => new MeshStandardMaterial({ color: c, metalness: 0.92, roughness: 0.27 }),
  steel: (c = '#7d899b') => new MeshStandardMaterial({ color: c, metalness: 0.9, roughness: 0.32 }),
  glass: (c = '#8fbaff', o = 0.07) => new MeshStandardMaterial({ color: c, metalness: 0.2, roughness: 0.08, transparent: true, opacity: o, depthWrite: false, side: DoubleSide }),
  led: (c: string | Color = '#cfe6ff') => new MeshBasicMaterial({ color: c, toneMapped: false }),
  glow: (c: string | Color = '#a9d6ff', o = 1) => new MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: AdditiveBlending, depthWrite: false, toneMapped: false }),
  line: (c: string | Color = '#a9d6ff', o = 0.4) => new LineBasicMaterial({ color: c, transparent: true, opacity: o }),
  /** light theme: satin paint in deep navy. Less metal than the dark theme's parts, so in a bright room the colour
      itself shows (polished metal with nothing dark to reflect would only go grey) */
  satin: (c = '#1b2538', rough = 0.46, metal = 0.38) => new MeshStandardMaterial({ color: c, metalness: metal, roughness: rough }),
};

/** colour of a lit part at a level 0..1: the light's own colour scaled by the level.
    Light theme: the model stays dark, so its lights still sit on dark faces; they run a little stronger and a
    little bluer, because a bright room takes the edge off a glow. */
export function litColor(c: Color, lvl: number, light: boolean, r = 0.66, g = 0.84, b = 1.0) {
  if (!light) return c.setRGB(r * lvl, g * lvl, b * lvl);
  const l = Math.min(1.4, Math.max(0, lvl * 1.35));
  return c.setRGB(0.5 * l, 0.76 * l, 1.0 * l);
}

export const edges = (g: BufferGeometry, c: string | Color = '#a9d6ff', o = 0.35, angle = 30) => new LineSegments(new EdgesGeometry(g, angle), mat.line(c, o));

/** perforated front-panel texture (round holes in a staggered grid), generated once */
let grille: Texture | null = null;
export function grilleTexture() {
  if (grille) return grille;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#3d4757'; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const cx = x * 16 + (y % 2 ? 8 : 0) + 4, cy = y * 16 + 8;
    const r = g.createRadialGradient(cx, cy - 1, 0, cx, cy, 5);
    r.addColorStop(0, '#020305'); r.addColorStop(0.72, '#06080c'); r.addColorStop(1, '#4a5566');
    g.fillStyle = r; g.beginPath(); g.arc(cx, cy, 4.6, 0, Math.PI * 2); g.fill();
  }
  grille = new CanvasTexture(c); grille.colorSpace = SRGBColorSpace; grille.wrapS = grille.wrapT = RepeatWrapping; grille.anisotropy = 4;
  return grille;
}

/** soft contact shadow, generated once */
let shade: Texture | null = null;
function shadowTexture() {
  if (shade) return shade;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 6, 64, 64, 64);
  r.addColorStop(0, 'rgba(0,0,0,.7)'); r.addColorStop(0.55, 'rgba(0,0,0,.32)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  shade = new CanvasTexture(c);
  return shade;
}

/** studio rig: cool sky, warm-white key from the upper left, blue rim from behind, a low blue fill */
export function Studio({ keyLight = 1.35, rim = 1.25, fill = 3.2, light = false }: { keyLight?: number; rim?: number; fill?: number; light?: boolean }) {
  // light theme: a daylight studio around a dark product. A broad warm-white key, a strong bounce off the pale floor
  // (so the undersides are never black), and the same blue rim from behind, kept as the model's signature
  if (light) return (
    <>
      <hemisphereLight args={['#ffffff', '#cfc8ba', 0.7]} />
      <directionalLight position={[-4, 6.5, 5]} intensity={keyLight * 1.1} color="#fff6ea" />
      <directionalLight position={[5, 2.6, -5]} intensity={rim * 1.1} color="#8fb8ff" />
      <directionalLight position={[3.5, 0.6, 5]} intensity={0.75} color="#f3efe8" />
      <pointLight position={[2.4, 0.8, 3.2]} intensity={fill * 0.5} distance={9} color="#4f8fff" />
    </>
  );
  return (
    <>
      <hemisphereLight args={['#cfe0ff', '#05070a', 0.5]} />
      <directionalLight position={[-4, 6.5, 5]} intensity={keyLight} color="#f4f7ff" />
      <directionalLight position={[5, 2.6, -5]} intensity={rim} color="#7fb2ff" />
      <pointLight position={[2.4, 0.8, 3.2]} intensity={fill} distance={9} color="#3d8bff" />
    </>
  );
}

/** a machined display plinth with a lit edge, a contact shadow and a pool of light beneath */
export function Plinth({ w, d, y = 0, h = 0.09, glow = 0.18, light = false }: { w: number; d: number; y?: number; h?: number; glow?: number; light?: boolean }) {
  const r = useMemo(() => {
    const g = rbox(w, h, d, 0.04);
    // light theme: the same dark slab in navy satin, standing in a wide, soft shadow on the pale floor; no pool of light
    const body = new Mesh(g, light ? mat.satin('#0f1624', 0.55, 0.3) : mat.dark('#0a0e15'));
    const top = new Mesh(new PlaneGeometry(w - 0.06, d - 0.06), light ? mat.satin('#141c2e', 0.5, 0.4) : mat.graphite('#121925'));
    top.rotation.x = -Math.PI / 2; top.position.y = h / 2 + 0.001;
    const rim = edges(rbox(w + 0.004, h + 0.004, d + 0.004, 0.04, 1), light ? '#7fb0ff' : '#a9d6ff', light ? 0.34 : 0.22, 40);
    const sh = new Mesh(new PlaneGeometry(w * (light ? 2.5 : 1.7), d * (light ? 2.5 : 1.7)), new MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: light ? 0.62 : 1, color: light ? '#1a1c24' : '#ffffff' }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = -h / 2 - 0.004;
    const pool = new Mesh(new PlaneGeometry(w * 2.3, d * 2.3), poolMat(undefined, glow));
    pool.rotation.x = -Math.PI / 2; pool.position.y = -h / 2 - 0.006; pool.visible = !light;
    return { body, top, rim, sh, pool };
  }, [w, d, h, glow, light]);
  return (
    <group position={[0, y - h / 2, 0]}>
      <primitive object={r.pool} />
      <primitive object={r.sh} />
      <primitive object={r.body} />
      <primitive object={r.top} />
      <primitive object={r.rim} />
    </group>
  );
}

/** a value that rises from 0 to 1 over [a, b] of a repeating cycle of length `len` seconds, then falls over [c, d] */
export function cycle(t: number, len: number, a: number, b: number, c: number, d: number) {
  const x = ((t % len) + len) % len;
  if (x < a || x > d) return 0;
  if (x < b) { const u = (x - a) / (b - a); return u * u * (3 - 2 * u); }
  if (x < c) return 1;
  const u = 1 - (x - c) / (d - c); return u * u * (3 - 2 * u);
}
