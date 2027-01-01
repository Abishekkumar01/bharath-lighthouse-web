'use client';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { director } from './director';
import { audio } from '@/lib/audio';

/**
 * Clickable 3D hotspots (igloo-style): a numbered marker pinned to a point in a world.
 * Click it and a HUD panel opens; its text decodes in like a transmission.
 * Canvas side: <HotspotAnchors> projects points each frame into `hotspotState`.
 * DOM side: <HotspotLayer> positions the markers and owns the panel.
 */
export type HotspotDef = { id: string; n: string; title: string; body: string; meta?: string };
export const hotspotState: Record<string, { x: number; y: number; o: number; vis: boolean }> = {};

const v = new THREE.Vector3();
export function HotspotAnchors({ anchors, opacity, world, group }: { anchors: { id: string; pos: THREE.Vector3 }[]; opacity: { value: number }; world: string; group?: React.RefObject<THREE.Object3D | null> }) {
  const { camera, size } = useThree();
  useFrame(() => {
    const live = director.world === world && !director.force;
    for (const a of anchors) {
      v.copy(a.pos);
      if (group?.current) v.applyMatrix4(group.current.matrixWorld);
      const s = (hotspotState[a.id] ??= { x: 0, y: 0, o: 0, vis: false });
      v.project(camera);
      s.x = (v.x * 0.5 + 0.5) * size.width; s.y = (-v.y * 0.5 + 0.5) * size.height;
      s.o = live ? opacity.value : 0; s.vis = live && opacity.value > 0.02 && v.z < 1 && Math.abs(v.x) < 0.96 && Math.abs(v.y) < 0.9;
    }
  });
  useEffect(() => () => { for (const a of anchors) if (hotspotState[a.id]) hotspotState[a.id].vis = false; }, [anchors]);
  return null;
}

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789/<>[]{}=+*#';
/** Text that resolves from noise into words, left to right. */
export function Decode({ text, delay = 0, speed = 1 }: { text: string; delay?: number; speed?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    let id = 0; const t0 = performance.now() + delay;
    const dur = Math.min(1400, 260 + text.length * 9) / speed;
    const loop = (now: number) => {
      const k = Math.max(0, Math.min(1, (now - t0) / dur));
      const shown = Math.floor(k * text.length);
      let out = text.slice(0, shown);
      const tail = Math.min(text.length - shown, 14);
      for (let i = 0; i < tail; i++) { const c = text[shown + i]; out += c === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0]; }
      el.textContent = now < t0 ? '' : out;
      if (k < 1) id = requestAnimationFrame(loop); else el.textContent = text;
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [text, delay, speed]);
  return <span ref={ref} aria-label={text} />;
}

export function HotspotLayer({ defs }: { defs: HotspotDef[] }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const [open, setOpen] = useState<HotspotDef | null>(null);
  const [at, setAt] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const openRef = useRef<string | null>(null);

  useEffect(() => {
    let id = 0;
    const loop = () => {
      defs.forEach((d, i) => {
        const el = refs.current[i]; const s = hotspotState[d.id];
        if (!el) return;
        const on = !!s && s.vis;
        if (!on) { if (el.dataset.on !== '0') { el.dataset.on = '0'; el.style.opacity = '0'; el.style.pointerEvents = 'none'; } return; }
        el.dataset.on = '1';
        el.style.opacity = String(Math.min(1, s.o));
        el.style.pointerEvents = s.o > 0.5 ? 'auto' : 'none';
        el.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0)`;
      });
      // close the panel once its hotspot has scrolled out of the shot
      if (openRef.current) { const s = hotspotState[openRef.current]; if (!s || !s.vis || s.o < 0.3) { openRef.current = null; setOpen(null); } }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [defs]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  });

  const toggle = (d: HotspotDef) => {
    if (open?.id === d.id) { close(); return; }
    const s = hotspotState[d.id];
    setAt({ x: s?.x ?? 0, y: s?.y ?? 0 });
    openRef.current = d.id; setOpen(d); audio.open();
  };
  const close = () => { openRef.current = null; setOpen(null); audio.close(); };

  // panel sits beside its marker, on whichever side has room
  const W = 360;
  const right = typeof window !== 'undefined' && at.x + 40 + W < innerWidth - 24;
  const px = right ? at.x + 38 : at.x - 38 - W;
  const py = typeof window !== 'undefined' ? Math.max(100, Math.min(innerHeight - 330, at.y - 60)) : at.y;

  return (
    <div className="pointer-events-none fixed inset-0 z-[30]">
      {defs.map((d, i) => (
        <button
          key={d.id}
          ref={(el) => { refs.current[i] = el; }}
          className="hotspot"
          data-id={d.id}
          data-active={open?.id === d.id ? 1 : 0}
          style={{ opacity: 0, pointerEvents: 'none' }}
          onClick={() => toggle(d)}
          aria-label={`${d.title}: open details`}
          aria-expanded={open?.id === d.id}
        >
          <span className="hs-ring"><span className="hs-dot" /></span>
          <span className="hs-label"><span className="hs-n">{d.n}</span>{d.title}</span>
        </button>
      ))}
      {open && (
        <div key={open.id} className="hs-panel pointer-events-auto" style={{ left: px, top: py, width: W }} role="dialog" aria-label={open.title}>
          <div className="hs-panel-line" />
          <div className="flex items-start justify-between gap-4">
            <p className="hs-meta"><span className="hs-n">{open.n}</span>{open.meta ?? 'Detail'}</p>
            <button className="hud -mr-2 -mt-2 px-2 py-2 text-ink-2 hover:text-white" onClick={close} aria-label="Close">✕</button>
          </div>
          <p className="hs-title mt-3 text-[19px] font-semibold leading-snug text-white">{open.title}</p>
          <p className="hs-body mt-2.5 text-[14.5px] leading-[1.65] text-ink-2">{open.body}</p>
        </div>
      )}
    </div>
  );
}
