'use client';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PMREMGenerator, Vector3, type PerspectiveCamera, type Scene, type Texture, type WebGLRenderer } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/* ------------------------------------------------------------------
   Inner-page 3D kit. One small canvas per scene: it mounts a little
   before it scrolls into view (so shaders compile off-screen), renders
   only while visible, and hands its motif a scroll progress, a clock
   and a gentle pointer offset. No post-processing: depth comes from fog,
   an environment map and a few bright edges.
   ------------------------------------------------------------------ */

let tierCache: { integrated: boolean } | null = null;
export function gpuTier() {
  if (tierCache) return tierCache;
  let integrated = true;
  try {
    const c = document.createElement('canvas'); const g = c.getContext('webgl2') || c.getContext('webgl');
    const ext = g?.getExtension('WEBGL_debug_renderer_info');
    const name = ((ext ? g!.getParameter(ext.UNMASKED_RENDERER_WEBGL) : g?.getParameter(g.RENDERER)) as string) || '';
    integrated = /intel|uhd|iris|mali|adreno|powervr|swiftshader|llvmpipe|microsoft basic/i.test(name) || !/nvidia|geforce|rtx|gtx|radeon rx|apple m\d (pro|max|ultra)/i.test(name);
    g?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { /* keep the light default */ }
  tierCache = { integrated };
  return tierCache;
}

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (x: number) => x * x * (3 - 2 * x);
export const ease = (x: number) => 1 - Math.pow(1 - x, 3);

/** How a scene reads the page:
    pin   - progress through the nearest pinned story section (sticky chapter)
    enter - 0 as the canvas enters from below, 1 once it sits in the upper half
    hero  - 0 at the top of the page, 1 once the hero has scrolled away
    Every mode also gets `intro`: seconds since the scene first became visible. */
export type Mode = 'pin' | 'enter' | 'hero';
export type Drive = { p: number; raw: number; t: number; intro: number; px: number; py: number; dt: number };

const DriveCtx = createContext<{ drive: Drive; labels: RefObject<HTMLDivElement | null> } | null>(null);
export const useDrive = () => useContext(DriveCtx)!.drive;
const useLabelsRoot = () => useContext(DriveCtx)!.labels;

function Driver({ mode, host, drive, damp }: { mode: Mode; host: RefObject<HTMLDivElement | null>; drive: Drive; damp: number }) {
  const pinEl = useRef<HTMLElement | null>(null);
  const started = useRef(-1);
  const ptr = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const h = host.current; if (!h) return;
    pinEl.current = h.closest<HTMLElement>('.nag-scene, [data-pin], .ps-wrap');
    const on = (e: PointerEvent) => { ptr.current.x = (e.clientX / innerWidth) * 2 - 1; ptr.current.y = (e.clientY / innerHeight) * 2 - 1; };
    addEventListener('pointermove', on, { passive: true });
    return () => removeEventListener('pointermove', on);
  }, [host]);
  useFrame((state, dt) => {
    const h = host.current; if (!h) return;
    const vh = innerHeight;
    let p = 0;
    if (mode === 'pin' && pinEl.current) { const r = pinEl.current.getBoundingClientRect(); p = clamp(-r.top / Math.max(1, r.height - vh)); }
    else if (mode === 'hero') p = clamp(scrollY / (vh * 0.9));
    else { const r = h.getBoundingClientRect(); p = clamp((vh - r.top) / (vh * 0.55 + r.height * 0.5)); }
    const t = state.clock.elapsedTime;
    // the intro clock starts the first time the scene is actually on screen, not while it warms up off-screen
    if (started.current < 0) { const rr = h.getBoundingClientRect(); if (rr.top < vh * 0.92 && rr.bottom > vh * 0.08) started.current = t; }
    const k = 1 - Math.exp(-dt * damp);
    drive.raw = p;
    drive.p += (p - drive.p) * k;
    drive.t = t; drive.dt = Math.min(dt, 0.05);
    drive.intro = started.current < 0 ? 0 : t - started.current;
    drive.px += (ptr.current.x - drive.px) * (1 - Math.exp(-dt * 2.2));
    drive.py += (ptr.current.y - drive.py) * (1 - Math.exp(-dt * 2.2));
  }, -1);
  return null;
}

/* Canvases further down the page mount one at a time while the reader is not scrolling, so creating
   the context, the environment map and the shaders never lands on a scroll frame. A canvas that comes
   within reach before its turn mounts at once (see SceneCanvas). */
const idleQueue: Array<() => boolean> = [];
let idleBusy = false, lastScroll = 0;
if (typeof window !== 'undefined') addEventListener('scroll', () => { lastScroll = performance.now(); }, { passive: true });
function pumpIdle() {
  if (idleBusy || !idleQueue.length || typeof window === 'undefined') return;
  idleBusy = true;
  const ric: (f: () => void) => void = 'requestIdleCallback' in window
    ? (f) => window.requestIdleCallback(f, { timeout: 2500 }) : (f) => setTimeout(f, 60);
  const step = () => {
    if (performance.now() - lastScroll < 600 || document.readyState !== 'complete') { setTimeout(step, 400); return; }
    ric(() => {
      if (performance.now() - lastScroll < 600) { setTimeout(step, 400); return; }
      let fired = false;
      while (idleQueue.length && !fired) fired = idleQueue.shift()!();
      setTimeout(() => { idleBusy = false; pumpIdle(); }, fired ? 1000 : 0);
    });
  };
  setTimeout(step, 1200);
}

/** soft studio reflections without any light-probe assets; a small probe keeps the one-off cost low */
function makeEnv(gl: WebGLRenderer, scene: Scene, intensity: number) {
  const pm = new PMREMGenerator(gl);
  const env = pm.fromScene(new RoomEnvironment(), 0.04, 0.1, 100, { size: 64 }).texture;
  pm.dispose();
  scene.environment = env;
  scene.environmentIntensity = intensity;
  return env;
}

/** camera that looks at a point, drifts gently with the pointer and lets the motif add its own move */
export function Rig({ pos, target = [0, 0, 0], sway = 0.18, fov }: { pos: [number, number, number]; target?: [number, number, number]; sway?: number; fov?: number }) {
  const drive = useDrive();
  const { camera, size } = useThree();
  const base = useMemo(() => new Vector3(...pos), [pos]);
  const tgt = useMemo(() => new Vector3(...target), [target]);
  const baseFov = useRef<number | null>(null);
  useEffect(() => {
    const c = camera as PerspectiveCamera;
    if (baseFov.current === null) baseFov.current = fov ?? c.fov;
    // tall boxes widen the lens so the subject still fits
    const aspect = size.width / Math.max(1, size.height);
    c.fov = baseFov.current * (aspect < 1.2 ? 1 + (1.2 - aspect) * 0.55 : 1);
    c.updateProjectionMatrix();
  }, [camera, fov, size]);
  useFrame(() => {
    camera.position.set(base.x + drive.px * sway, base.y - drive.py * sway * 0.6, base.z);
    camera.lookAt(tgt);
  });
  return null;
}

/** DOM labels pinned to 3D points; the motif moves them every frame */
export function useLabels(texts: string[], className = '') {
  const root = useLabelsRoot();
  const els = useRef<HTMLSpanElement[]>([]);
  useEffect(() => {
    const r = root.current; if (!r) return;
    els.current = texts.map((t) => { const s = document.createElement('span'); s.className = `s3-label ${className}`; s.textContent = t; s.style.opacity = '0'; r.appendChild(s); return s; });
    return () => { els.current.forEach((s) => s.remove()); els.current = []; };
  }, [root, texts, className]);
  const { camera, size } = useThree();
  const v = useMemo(() => new Vector3(), []);
  const widths = useRef<number[]>([]);
  useEffect(() => { widths.current = []; }, [size.width, texts]);
  /** place label i at world point p with opacity o; anchor: 'l' text to the right of the point, 'r' to the left, 'c' centred.
      The label is kept inside the canvas, so narrow screens never cut a word off; a label whose point has left
      the frame fades out rather than piling up against the edge. */
  return (i: number, p: Vector3, o: number, anchor: 'l' | 'r' | 'c' = 'l', on = false) => {
    const s = els.current[i]; if (!s) return;
    v.copy(p).project(camera);
    const x = (v.x * 0.5 + 0.5) * size.width, y = (-v.y * 0.5 + 0.5) * size.height;
    const out = Math.max(0, -x, x - size.width, -y, y - size.height) / 40; // how far outside, in 40 px steps
    if (v.z > 1 || out >= 1) { s.style.opacity = '0'; return; }
    o *= 1 - out;
    const w = widths.current[i] || (widths.current[i] = s.offsetWidth);
    const left = Math.max(6, Math.min(size.width - w - 6, anchor === 'l' ? x + 10 : anchor === 'r' ? x - w - 10 : x - w / 2));
    s.style.transform = `translate3d(${left.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(0, -50%)`;
    s.style.opacity = o < 0.01 ? '0' : o.toFixed(3);
    s.dataset.on = on ? '1' : '0';
  };
}

/**
 * The canvas shell. `children` are the motif; they read useDrive().
 * Mounts when the box comes within ~1.2 screens, renders while visible (plus a few warm-up frames).
 */
export function SceneCanvas({ children, mode = 'enter', className = '', camera, damp = 5, fog = [7, 15], fogColor = '#05070a', envIntensity = 0.45, label, idleFps = 30 }: {
  children: ReactNode; mode?: Mode; className?: string; camera: { position: [number, number, number]; fov?: number };
  /** fogColor: match the page behind a transparent (hero) canvas, so distant parts fade into it, not to black */
  damp?: number; fog?: [number, number]; fogColor?: string; envIntensity?: number; label?: string;
  /** how often the scene draws while nothing on the page is moving; a scene whose own motion is the point asks for 60 */
  idleFps?: number;
}) {
  const host = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const drive = useRef<Drive>({ p: 0, raw: 0, t: 0, intro: 0, px: 0, py: 0, dt: 0.016 }).current;
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [warm, setWarm] = useState(true);
  const [ready, setReady] = useState(false);
  const envRef = useRef<Texture | null>(null);
  const invalidateRef = useRef<(() => void) | null>(null);
  // frames on demand: every frame while the page scrolls, the pointer moves or the motif is still settling,
  // otherwise the slow ambient motion runs at ~30 fps. Integrated GPUs share their time with the page.
  useEffect(() => {
    if (!ready || !(visible || warm)) return;
    let raf = 0, last = 0, sy = -1, px = -1;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const moved = scrollY !== sy || Math.abs(drive.px - px) > 0.002 || Math.abs(drive.p - drive.raw) > 0.0008;
      if (moved || now - last > 1000 / idleFps - 3) { sy = scrollY; px = drive.px; last = now; invalidateRef.current?.(); }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ready, visible, warm, drive, idleFps]);
  useEffect(() => () => { envRef.current?.dispose(); }, []);
  const [dpr] = useState<[number, number]>(() => {
    if (typeof window === 'undefined') return [1, 1];
    const d = window.devicePixelRatio || 1;
    // phones: small, dense screens; at 2.0 a scene still draws fewer pixels than on a laptop, and it reads sharp
    const phone = window.matchMedia('(hover: none) and (pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
    if (phone) return [1, Math.min(d, 2)];
    return gpuTier().integrated ? [1, Math.min(d, 1.5)] : [1, Math.min(d, 2)];
  });

  useEffect(() => {
    const h = host.current; if (!h) return;
    if (location.search.includes('no3d')) return; // debug: page without its 3D scenes, for A/B timing
    let done = false;
    // a scene inside a hidden box (display: none at this breakpoint) waits until it is shown
    const mount = () => { if (done || !h.getClientRects().length) return false; done = true; setMounted(true); return true; };
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) mount(); }, { rootMargin: '120% 0px' });
    const seen = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '40px 0px' });
    near.observe(h); seen.observe(h);
    idleQueue.push(mount); pumpIdle();
    return () => { done = true; near.disconnect(); seen.disconnect(); const i = idleQueue.indexOf(mount); if (i >= 0) idleQueue.splice(i, 1); };
  }, []);
  // a few frames right after mounting compile the shaders before the scene is on screen
  useEffect(() => { if (!ready) return; const id = setTimeout(() => setWarm(false), 700); return () => clearTimeout(id); }, [ready]);

  return (
    <div ref={host} className={`s3-host ${className}`} role={label ? 'img' : undefined} aria-label={label}>
      {mounted && (
        <Canvas
          frameloop={ready && (visible || warm) ? 'demand' : 'never'}
          // compile every shader in the background (parallel compile where the browser has it) before the first frame,
          // so a scene arriving mid-scroll never stalls the page
          onCreated={(st) => {
            st.gl.debug.checkShaderErrors = false; // see three/Stage.tsx: the check blocks on every program link
            envRef.current = makeEnv(st.gl, st.scene, envIntensity);
            invalidateRef.current = st.invalidate;
            requestAnimationFrame(() => { st.gl.compileAsync(st.scene, st.camera).catch(() => undefined).finally(() => setReady(true)); });
          }}
          dpr={dpr}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', stencil: false }}
          camera={{ position: camera.position, fov: camera.fov ?? 32, near: 0.1, far: 60 }}
          style={{ position: 'absolute', inset: 0 }}
        >
          <DriveCtx.Provider value={{ drive, labels }}>
            <fog attach="fog" args={[fogColor, fog[0], fog[1]]} />
            <Driver mode={mode} host={host} drive={drive} damp={damp} />
            {children}
          </DriveCtx.Provider>
        </Canvas>
      )}
      <div ref={labels} className="s3-labels" aria-hidden />
    </div>
  );
}
