'use client';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import { EffectComposer, EffectGroup, Bloom, Noise, Vignette, ToneMapping, SMAA, FXAA } from '@react-three/postprocessing';
import { ToneMappingMode, BlendFunction, type BloomEffect } from 'postprocessing';
import { CHAPTERS, director, smooth, SUBJECT, TOUCH, updateDirector, WORLD_OF, type WorldId } from './director';
import { RIG } from './rig';
import { assets } from './assets';
import RingWorld from './worlds/RingWorld';
import IndiaWorld from './worlds/IndiaWorld';
import SoudhaWorld from './worlds/SoudhaWorld';
import CoreWorld from './worlds/CoreWorld';
import ComputeWorld from './worlds/ComputeWorld';
import NetworkWorld from './worlds/NetworkWorld';
import LogoWorld from './worlds/LogoWorld';
import IntroSilk from './IntroSilk';
import { useApp, scrollState } from '@/lib/store';
import { introState } from '@/components/loader/intro';
import { audio } from '@/lib/audio';

/** Tall screens: how far (as a share of the height) the picture slides down at this point of a chapter. */
function tallDrop(ch: string, r: number) {
  if (ch === 'governance') return -0.1 * (1 - smooth(0.17, 0.23, r)) + 0.2 * smooth(0.2, 0.27, r);
  if (ch === 'network') return 0.17 * smooth(0.53, 0.6, r) * (1 - smooth(0.78, 0.84, r));
  return 0;
}

/** Camera: follows the director's keyframes with critically damped easing, plus a little pointer parallax. */
function Rig() {
  const { camera, pointer, size } = useThree();
  const pos = useRef(new THREE.Vector3().copy(director.pos));
  const tgt = useRef(new THREE.Vector3().copy(director.target));
  const par = useRef(new THREE.Vector2());
  const last = useRef<string>('');
  const want = useRef(new THREE.Vector3());
  const subj = useRef(new THREE.Vector3());
  const drop = useRef(0);
  useFrame((_, dt) => {
    updateDirector();
    // touch: the film position itself is eased (director), so the camera follows it exactly. A second easing here
    // would let the camera lag behind the worlds' own moves, which shows as a wobble between the two
    const k = TOUCH ? 1 : 1 - Math.exp(-Math.min(dt, 0.05) * 4.2);
    // on tall screens, re-centre shots that were composed off-centre for side text
    const asp = size.width / Math.max(1, size.height);
    const tall = THREE.MathUtils.clamp((1.25 - asp) / 0.6, 0, 1);
    want.current.copy(director.target);
    const sj = SUBJECT[director.chapter];
    if (tall > 0 && sj && !director.force) {
      subj.current.fromArray(sj);
      want.current.x += (subj.current.x - want.current.x) * 0.85 * tall;
      want.current.z += (subj.current.z - want.current.z) * 0.85 * tall;
      // text sits on top, so the subject sits a little lower in the frame
      want.current.y += tall * director.pos.distanceTo(subj.current) * 0.1;
    }
    const jump = last.current !== director.world;
    if (jump) { pos.current.copy(director.pos); tgt.current.copy(want.current); last.current = director.world; }
    pos.current.lerp(director.pos, jump ? 1 : k);
    tgt.current.lerp(want.current, jump ? 1 : k);
    par.current.lerp(pointer, 1 - Math.exp(-Math.min(dt, 0.05) * 2.2));
    const cam = camera as THREE.PerspectiveCamera;
    const d = cam.position.distanceTo(tgt.current);
    const amp = Math.min(1.2, d * 0.018);
    cam.position.set(pos.current.x + par.current.x * amp, pos.current.y + par.current.y * amp * 0.5, pos.current.z);
    cam.lookAt(tgt.current);
    // shots are composed for landscape; on tall screens widen the lens so the subject still fits across
    const aspect = size.width / Math.max(1, size.height);
    // phones: the mark opens (and closes) the film large, filling the width, rather than small in a tall dark frame
    const rh = director.rOf.hero ?? 0;
    // (it eases off exactly as the camera draws in, so the mark holds its size instead of shrinking and growing)
    const big = tall * (director.chapter === 'hero' ? 0.72 * (1 - smooth(0.06, 0.31, rh)) : director.chapter === 'close' ? 0.55 : 0);
    // (less so on shorter phones and tablets, where the words below need the room)
    const fill = 0.82 - 0.34 * big * THREE.MathUtils.clamp((0.66 - asp) / 0.2, 0.35, 1);
    const fov = aspect < 1.25
      ? Math.min(78, (2 * Math.atan(Math.tan((director.fov * Math.PI) / 360) * (1.25 / aspect) * fill) * 180) / Math.PI)
      : director.fov;
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = jump ? fov : cam.fov + (fov - cam.fov) * k; cam.updateProjectionMatrix(); }
    // phones: where a list of copy fills the upper screen, the whole picture slides down so the model stands clear
    // beneath it (a shift of the frame, so nothing is distorted); under a low centred block it lifts a little
    const dropT = director.force ? 0 : tall * tallDrop(director.chapter, director.rOf[director.chapter] ?? 0);
    drop.current = jump ? dropT : drop.current + (dropT - drop.current) * k;
    if (Math.abs(drop.current) > 0.002) cam.setViewOffset(size.width, size.height, 0, -drop.current * size.height, size.width, size.height);
    else if (cam.view && cam.view.enabled) cam.clearViewOffset();
  });
  return null;
}

/** The single, constant light rig. Worlds never add lights; they are retuned here per world. */
function LightRig() {
  const { scene, camera } = useThree();
  const amb = useRef<THREE.AmbientLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const d1 = useRef<THREE.DirectionalLight>(null);
  const d2 = useRef<THREE.DirectionalLight>(null);
  const p1 = useRef<THREE.PointLight>(null);
  const p2 = useRef<THREE.PointLight>(null);
  const fog = useMemo(() => new THREE.FogExp2('#040507', 0.01), []);
  const bg = useMemo(() => new THREE.Color('#040507'), []);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => { scene.fog = fog; scene.background = bg; }, [scene, fog, bg]);
  useFrame(() => {
    const s = RIG[director.world]; if (!s) return;
    bg.set(s.bg); fog.color.set(s.fog[0]); fog.density = s.fog[1];
    scene.environmentIntensity = s.env ?? 1;
    if (amb.current) { amb.current.color.set(s.amb[0]); amb.current.intensity = s.amb[1]; }
    if (hemi.current) { hemi.current.color.set(s.hemi[0]); hemi.current.groundColor.set(s.hemi[1]); hemi.current.intensity = s.hemi[2]; }
    for (const [ref, spec] of [[d1, s.d1], [d2, s.d2]] as const) {
      const l = ref.current; if (!l) continue;
      l.color.set(spec[0]); l.intensity = spec[1]; l.position.set(...spec[2]);
    }
    for (const [ref, spec] of [[p1, s.p1], [p2, s.p2]] as const) {
      const l = ref.current; if (!l) continue;
      l.color.set(spec[0]); l.intensity = spec[1]; l.distance = spec[3];
      if (spec[4]) { tmp.set(...spec[2]).applyQuaternion(camera.quaternion); l.position.copy(camera.position).add(tmp); }
      else l.position.set(...spec[2]);
    }
  });
  return (
    <>
      <ambientLight ref={amb} />
      <hemisphereLight ref={hemi} />
      <directionalLight ref={d1} />
      <directionalLight ref={d2} />
      <pointLight ref={p1} decay={2} />
      <pointLight ref={p2} decay={2} />
    </>
  );
}

/** Studio light baked into an environment map once: gives glass, granite and metal real reflections. */
function Studio() {
  return (
    <Environment resolution={256} frames={1} background={false}>
      <color attach="background" args={['#05070b']} />
      <Lightformer form="rect" intensity={2.4} color="#e6eeff" position={[0, 6, -8]} scale={[14, 2.2, 1]} />
      <Lightformer form="rect" intensity={1.4} color="#6aa6ff" position={[-9, 2, 2]} rotation-y={Math.PI / 2} scale={[10, 3, 1]} />
      <Lightformer form="rect" intensity={1.1} color="#ffffff" position={[9, 3, 1]} rotation-y={-Math.PI / 2} scale={[8, 1.4, 1]} />
      <Lightformer form="ring" intensity={1.6} color="#cfe2ff" position={[0, 9, 2]} rotation-x={Math.PI / 2} scale={4} />
      <Lightformer form="rect" intensity={0.4} color="#2c5fd6" position={[0, -4, 0]} rotation-x={-Math.PI / 2} scale={[20, 20, 1]} />
    </Environment>
  );
}


/**
 * Behind the loader: compile every shader program for every world (in parallel where the
 * driver allows), upload every texture, then render each world once for real. After this,
 * scrolling from one world to the next never stalls.
 */
// renderers that have already compiled and rendered every world (Next keeps the home page alive between visits)
const WARMED = new WeakSet<THREE.WebGLRenderer>();
function Warmup({ onShow, worlds }: { onShow: (on: boolean) => void; worlds: WorldId[] }) {
  const { gl, scene, camera, invalidate } = useThree();
  const setLoaded = useApp((s) => s.setLoaded);
  // behind the loader the film draws only on request: n frames, each asked for
  const wait = useCallback((n = 1) => new Promise<void>((res) => { let k = 0; const f = () => { invalidate(); if (++k >= n) res(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }), [invalidate]);
  useEffect(() => {
    let dead = false;
    // dev-only handle for the performance probes (program counts, draw calls)
    if (process.env.NODE_ENV !== 'production') (window as unknown as { __gl: THREE.WebGLRenderer }).__gl = gl;
    if (WARMED.has(gl)) { setLoaded(1); onShow(true); return () => { onShow(false); }; }
    onShow(false);
    (async () => {
      await wait(3);
      await assets.ready();
      if (dead) return;
      setLoaded(0.35);
      // programs depend on the target they render into: compile as the composer renders (linear, half float)
      const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
      gl.setRenderTarget(rt);
      try { await gl.compileAsync(scene, camera); } catch { /* fall back to compiling on first draw */ }
      gl.setRenderTarget(null); rt.dispose();
      if (dead) return;
      setLoaded(0.6);
      const seen = new Set<THREE.Texture>();
      scene.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        if (!m) return;
        for (const mat of Array.isArray(m) ? m : [m]) {
          for (const v of Object.values(mat)) if (v && (v as THREE.Texture).isTexture) seen.add(v as THREE.Texture);
          const u = (mat as THREE.ShaderMaterial).uniforms;
          if (u) for (const k in u) { const v = u[k]?.value; if (v && v.isTexture) seen.add(v); }
        }
      });
      seen.forEach((t) => { try { gl.initTexture(t); } catch { /* render targets etc. */ } });
      // one real frame per world: uploads geometry and settles anything compiled lazily
      for (let i = 0; i < worlds.length; i++) {
        director.force = worlds[i];
        await wait(2);
        if (dead) return;
        setLoaded(0.6 + 0.38 * ((i + 1) / worlds.length));
      }
      director.force = null;
      await wait(2);
      WARMED.add(gl);
      setLoaded(1);
      onShow(true);
    })();
    return () => { dead = true; director.force = null; onShow(false); };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the list of worlds is fixed for the life of the page
  }, [gl, scene, camera, setLoaded, onShow, wait]);
  return null;
}

/** Bloom is ADDed: the default SCREEN blend goes negative wherever both the frame and the glow exceed 1.0, which
 *  drew dark halos around every bright light (HDR values are normal here, tone mapping comes after).
 *  A bright emitter can also leave a NaN, infinite or negative texel in the frame (grazing-angle clearcoat, stacked additive
 *  light). The mipmap blur smears one such texel into a dark blotch around the light, so the bloom's bright-pass is
 *  sanitised before it is blurred. One tiny shader change, no extra pass. */
function sanitizeBloom(b: BloomEffect | null) {
  if (!b) return;
  const m = b.luminanceMaterial as unknown as THREE.ShaderMaterial & { userData: { safe?: boolean } };
  const src = 'gl_FragColor=texel*mask;';
  if (m.userData.safe || !m.fragmentShader.includes(src)) return;
  m.fragmentShader = m.fragmentShader.replace(src,
    'vec4 t=texel*mask;if(any(isnan(t))||any(isinf(t)))t=vec4(0.0);gl_FragColor=vec4(clamp(t.rgb,0.0,24.0),clamp(t.a,0.0,1.0));');
  m.needsUpdate = true; m.userData.safe = true;
}

/** Dark blend between worlds, plus chapter-change bookkeeping (sound layers, rail state). */
function Veil() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let id = 0; let prevChapter = ''; let lastV = -1; let lastCompute = -1;
    const loop = () => {
      const el = ref.current;
      const v = director.force ? 0 : director.veil;
      if (el && Math.abs(v - lastV) > 0.002) { el.style.opacity = v.toFixed(3); lastV = v; }
      if (!director.force && director.chapter !== prevChapter) {
        if (prevChapter) audio.transition();
        prevChapter = director.chapter;
        useApp.getState().setChapter(director.chapter);
        audio.setLayer('build', director.chapter === 'foundation' ? 1 : 0);
        audio.setLayer('network', director.chapter === 'network' || director.chapter === 'impact' || director.chapter === 'factory' ? 1 : 0);
      }
      // the hall gets louder as you walk into it
      const cv = director.chapter === 'compute' ? 0.35 + 0.65 * Math.min(1, director.r / 0.4) * (1 - Math.max(0, director.r - 0.9) * 6) : 0;
      if (Math.abs(cv - lastCompute) > 0.02) { lastCompute = cv; audio.setLayer('compute', cv); }
      // the tunnel rushes past with scroll speed
      const tv = director.chapter === 'hero' ? Math.max(0, Math.min(1, (director.r - 0.42) / 0.12)) * (1 - Math.max(0, director.r - 0.94) / 0.06) : 0;
      audio.setLayer('tunnel', tv);
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, []);
  return <div ref={ref} className="stage-veil" aria-hidden="true" />;
}

const DBG = typeof window !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
export const debugFlag = (k: string) => DBG.has(k);

/** Integrated GPUs (most laptops) get a lighter start; the monitor then adapts either way. */
function gpuTier() {
  if (typeof window === 'undefined') return { integrated: true, phone: false, max: 1, start: 1, min: 1 };
  let integrated = true;
  try {
    const c = document.createElement('canvas'); const g = c.getContext('webgl2') || c.getContext('webgl');
    const ext = g?.getExtension('WEBGL_debug_renderer_info');
    const name = (ext ? g!.getParameter(ext.UNMASKED_RENDERER_WEBGL) : g?.getParameter(g.RENDERER)) as string || '';
    integrated = /intel|uhd|iris|mali|adreno|powervr|swiftshader|llvmpipe|microsoft basic/i.test(name) || !/nvidia|geforce|rtx|gtx|radeon rx|apple m\d (pro|max|ultra)/i.test(name);
    g?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { /* keep defaults */ }
  const dpr = window.devicePixelRatio || 1;
  // phones: a small, very dense screen. At 1.0 the picture is drawn at a third of the glass and looks soft, and a
  // phone at 2.0 still draws about as many pixels as a laptop at 1.0, so phones start sharp (and step down only
  // if frames drop)
  const phone = window.matchMedia('(hover: none) and (pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
  if (phone) {
    const nav = navigator as Navigator & { deviceMemory?: number };
    const strong = (nav.hardwareConcurrency || 4) >= 8 && (nav.deviceMemory ?? 8) >= 6;
    return { integrated, phone, max: Math.min(dpr, 2), start: Math.min(dpr, strong ? 2 : 1.5), min: Math.min(dpr, 1.25) };
  }
  const max = Math.min(dpr, integrated ? 1.25 : 2);
  return { integrated, phone, max, start: integrated ? Math.min(max, 1) : Math.min(max, 1.75), min: Math.min(max, 1) };
}

/** Everything on the stage, in draw order. `w` names the world a part draws; `late` parts are not needed for the
 *  opening: on phones they are built after the site has opened (see Stage). */
const STAGE_PARTS: { C: React.ComponentType; w?: WorldId; late?: boolean }[] = [
  { C: Studio }, { C: RingWorld, w: 'ring' }, { C: IndiaWorld, w: 'india' },
  { C: SoudhaWorld, w: 'soudha', late: true }, { C: CoreWorld, w: 'core', late: true }, { C: ComputeWorld, w: 'compute', late: true },
  { C: NetworkWorld, w: 'network', late: true }, { C: LogoWorld, w: 'logo', late: true }, { C: IntroSilk },
];
/** phones build the later worlds after opening; laptops build everything behind the loader, as before */
const DEFER = TOUCH && !DBG.has('eager');
const EARLY = STAGE_PARTS.map((p, i) => i).filter((i) => !(DEFER && STAGE_PARTS[i].late));
const LATE = STAGE_PARTS.map((p, i) => i).filter((i) => DEFER && STAGE_PARTS[i].late);

/** A world built after opening: its shaders compile in the background as soon as it is on the stage. */
function LateCompile() {
  const { gl, scene, camera } = useThree();
  useEffect(() => { gl.compileAsync(scene, camera).catch(() => undefined); }, [gl, scene, camera]);
  return null;
}

export default function Stage() {
  const tier = useMemo(gpuTier, []);
  // start sharp on capable GPUs, lighter on integrated ones; step down only if frames drop, recover when they return
  const [dpr, setDpr] = useState(() => tier.start);
  // While the loader covers the screen the film does not run: it draws only the frames its warm-up asks for.
  // Drawing every frame behind an opaque loader took the processor away from the loader itself (and from building
  // the worlds), which is what made the loading screen stutter and run long on phones.
  const [live, setLive] = useState(() => useApp.getState().entered);
  useEffect(() => {
    if (live) return;
    const on = () => setLive(true);
    window.addEventListener('blh-film-live', on);
    const un = useApp.subscribe((st) => { if (st.entered) on(); });
    if (useApp.getState().entered) on();
    return () => { window.removeEventListener('blh-film-live', on); un(); };
  }, [live]);
  const [built, setBuilt] = useState(1);
  useEffect(() => {
    if (built >= EARLY.length) return;
    let b = 0; const a = requestAnimationFrame(() => { b = requestAnimationFrame(() => setBuilt((n) => n + 1)); });
    return () => { cancelAnimationFrame(a); cancelAnimationFrame(b); };
  }, [built]);
  // Phones: the later worlds (Vidhana Soudha onward) are built once the site is open, one at a time, in moments
  // when the page is not being scrolled. A world that is about to be needed is built at once, whatever is going on.
  const [late, setLate] = useState(0);
  useEffect(() => {
    if (!live || late >= LATE.length) return;
    const t0 = performance.now(); let y = scrollState.y, still = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      if (Math.abs(scrollState.y - y) > 2) { y = scrollState.y; still = now; }
      const have = new Set(LATE.slice(0, late).map((i) => STAGE_PARTS[i].w));
      const isLate = (w: WorldId) => LATE.some((i) => STAGE_PARTS[i].w === w);
      const ci = CHAPTERS.indexOf(director.chapter);
      const next = WORLD_OF[CHAPTERS[Math.min(CHAPTERS.length - 1, ci + 1)]];
      const urgent = (isLate(director.world) && !have.has(director.world)) || (director.r > 0.45 && isLate(next) && !have.has(next));
      const calm = (introState.done || now - t0 > 9000) && now - still > 320 && now - t0 > 1200;
      if (urgent || calm) setLate((n) => n + 1);
    }, 160);
    return () => clearInterval(id);
  }, [live, late]);
  // never below the screen's own pixel grid (1.0): a soft picture reads as a fault, a slightly lower frame rate does not
  const minDpr = tier.min;
  const lite = (tier.integrated || DBG.has('fxaa')) && !DBG.has('smaa');
  // Coming back to the home page from another page rebuilds the stage, and the warm-up renders every world once.
  // The loader hides that on a first visit; on a return visit nothing does, so the canvas stays invisible
  // until the warm-up is done and then fades straight in on the hero.
  // (set on the element directly so it takes effect in the same frame, even while React is re-showing the page)
  const stageEl = useRef<HTMLDivElement>(null);
  const onShow = useCallback((on: boolean) => {
    const el = stageEl.current; if (!el) return;
    el.style.transition = on ? 'opacity .7s cubic-bezier(.2,.7,.2,1)' : 'none';
    el.style.opacity = on ? '1' : '0';
  }, []);
  return (
    <div ref={stageEl} className="stage" aria-hidden="true" style={{ opacity: 0 }}>
      <Canvas
        dpr={dpr}
        frameloop={live ? 'always' : 'demand'}
        gl={{ antialias: false, powerPreference: 'high-performance', stencil: false, alpha: false, depth: true }}
        camera={{ fov: 34, near: 0.1, far: 900, position: [0, 0.2, 13] }}
        flat
        onCreated={({ gl }) => {
          gl.setClearColor('#040507');
          // three checks every program for errors the moment it is linked, which waits for the link and so undoes the
          // parallel compile (a quarter of all loading work, measured). The shaders are fixed and tested; ?shaderlog turns it back on
          gl.debug.checkShaderErrors = DBG.has('shaderlog');
        }}
      >
        {/* the resolution governor starts with the film: measuring while the page loads only made it resize the canvas over and over */}
        {!DBG.has('fixdpr') && live && (
          <PerformanceMonitor
            bounds={(r) => (r > 90 ? [55, 85] : [46, 57])}
            flipflops={6}
            onDecline={() => setDpr((d) => Math.max(minDpr, Math.round((d - 0.125) * 1000) / 1000))}
            onIncline={() => setDpr((d) => Math.min(tier.max, Math.round((d + 0.125) * 1000) / 1000))}
            onFallback={() => setDpr(minDpr)}
          />
        )}
        <Rig />
        <LightRig />
        <Suspense fallback={null}>
          {/* the worlds are built one after another, a frame apart, so the loader keeps moving between them
              (built in one go they hold the page still for the whole build, which shows on phones) */}
          {STAGE_PARTS.map((p, i) => {
            const e = EARLY.indexOf(i), l = LATE.indexOf(i);
            return (e >= 0 ? e < built : l < late) ? <p.C key={i} /> : null;
          })}
          {built >= EARLY.length && <Warmup onShow={onShow} worlds={EARLY.map((i) => STAGE_PARTS[i].w).filter(Boolean) as WorldId[]} />}
          {late > 0 && <LateCompile key={late} />}
        </Suspense>
        {!DBG.has('nopost') && (
          <EffectComposer multisampling={0} enableNormalPass={false}>
            {[
              !DBG.has('nobloom') && <Bloom key="b" ref={sanitizeBloom} blendFunction={BlendFunction.ADD} mipmapBlur levels={lite ? 5 : 6} intensity={0.62} luminanceThreshold={0.62} luminanceSmoothing={0.22} radius={0.7} />,
              DBG.has('notm') ? null : <ToneMapping key="t" mode={ToneMappingMode.AGX} />,
              DBG.has('novig') ? null : <Vignette key="v" offset={0.28} darkness={0.7} />,
              // integrated GPUs: FXAA (one pass) and no grain, measured ~40% faster than SMAA on Intel UHD;
              // discrete GPUs keep SMAA and the film grain
              lite ? null : !DBG.has('nonoise') && <Noise key="n" opacity={0.022} blendFunction={BlendFunction.OVERLAY} premultiply />,
              // anti-aliasing gets a pass of its own: merged into the bloom pass, FXAA re-reads the raw scene at every
              // edge it smooths and drops the glow and tone mapping there, which showed as black rings around lights
              DBG.has('noaa') ? null : <EffectGroup key="aa">{lite ? <FXAA /> : <SMAA />}</EffectGroup>,
            ].filter(Boolean) as React.ReactElement[]}
          </EffectComposer>
        )}
      </Canvas>
      <Veil />
    </div>
  );
}
