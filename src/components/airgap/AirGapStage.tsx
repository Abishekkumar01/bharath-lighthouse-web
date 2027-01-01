'use client';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { audio } from '@/lib/audio';
import AirGapScene, { type AirGapCtl } from './AirGapScene';

/* The interactive stage around the air-gap scene: four parts the visitor can step through (they also play
   by themselves until the visitor takes over), a button that sends a request from outside, and the kill switch.
   The counters describe this demonstration only: they count what happens in the model on screen. */

const PARTS = [
  { title: 'No way in', body: 'The AI is not connected to the internet. A request from outside has no bridge to cross.' },
  { title: 'No way out', body: 'Nothing leaves unless it is explicitly allowed. Models, data and logs stay inside.' },
  { title: 'Work carries on', body: 'Inside, officers ask and the department’s own AI answers. Every request is recorded.' },
  { title: 'A switch you hold', body: 'If anything looks wrong, the department can stop the service instantly.' },
];
const HOLD = 9; // seconds each part plays before the next, while the stage runs by itself

export default function AirGapStage() {
  const ctl = useRef<AirGapCtl>({ mode: 0, kill: false, probes: 0, yaw: 0 });
  const [mode, setMode] = useState(0);
  const [kill, setKill] = useState(false);
  const [auto, setAuto] = useState(true);
  const host = useRef<HTMLDivElement>(null);
  const tries = useRef<HTMLSpanElement>(null);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const st = useRef({ n: 0, t: 0, seen: false });

  useEffect(() => { ctl.current.mode = mode; }, [mode]);
  useEffect(() => { ctl.current.kill = kill; }, [kill]);
  useEffect(() => {
    let off = 0;
    ctl.current.onBlocked = (byVisitor) => {
      st.current.n++;
      if (tries.current) tries.current.textContent = String(st.current.n);
      if (!byVisitor) return;
      // the visitor's own request: say what happened to it
      const el = host.current; if (!el) return;
      el.dataset.hit = '0'; void el.offsetWidth; el.dataset.hit = '1';
      clearTimeout(off); off = window.setTimeout(() => { el.dataset.hit = '0'; }, 2200);
      audio.click();
    };
    return () => clearTimeout(off);
  }, []);

  // plays by itself while on screen, until the visitor chooses a part
  useEffect(() => {
    const el = host.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { st.current.seen = e.isIntersecting; }, { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!auto) { bars.current.forEach((b) => b?.style.setProperty('--p', '0')); return; }
    let last = performance.now(), raf = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (!st.current.seen || document.hidden) return;
      const s = st.current; s.t += dt;
      const m = ctl.current.mode;
      bars.current.forEach((b, i) => b?.style.setProperty('--p', i === m ? Math.min(1, s.t / HOLD).toFixed(3) : '0'));
      if (m === 3) { const want = s.t > 1.8 && s.t < HOLD - 1.6; if (want !== ctl.current.kill) { ctl.current.kill = want; setKill(want); } }
      if (s.t >= HOLD) { s.t = 0; ctl.current.kill = false; setKill(false); setMode((m + 1) % PARTS.length); }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [auto]);

  const pick = useCallback((i: number) => { setAuto(false); setMode(i); ctl.current.yaw = 0; if (i !== 3) setKill(false); }, []);
  // drag left or right to swing the view; it eases back when a part is chosen
  const drag = useRef<{ x: number; yaw: number } | null>(null);
  const onDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault(); // no text selection or image drag while swinging the view
    drag.current = { x: e.clientX, yaw: ctl.current.yaw }; ctl.current.dragging = true;
    e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.dataset.drag = '1';
    setAuto(false);
  }, []);
  const onMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => { const d = drag.current; if (!d) return; ctl.current.yaw = Math.max(-0.6, Math.min(0.6, d.yaw - (e.clientX - d.x) / 760)); }, []);
  const onUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => { drag.current = null; ctl.current.dragging = false; e.currentTarget.dataset.drag = '0'; }, []);

  const probe = useCallback(() => {
    ctl.current.probes++;
    audio.slide(1);
    if (ctl.current.mode !== 0) { setAuto(false); setMode(0); setKill(false); }
  }, []);
  const toggleKill = useCallback(() => {
    setAuto(false); setMode(3);
    setKill((k) => { if (k) audio.open(); else audio.close(); return !k; });
  }, []);

  const scene = useMemo(() => <AirGapScene ctl={ctl} className="s3-fill" />, []);

  return (
    <div ref={host} className="ag-stage" data-kill={kill ? '1' : '0'}>
      <div className="ag-view" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>{scene}</div>
      <div className="ag-foot">
        <div className="ag-line">
          <p className="ag-cap" key={mode} aria-live="polite">
            <b aria-hidden>{String(mode + 1).padStart(2, '0')}</b>
            <strong>{PARTS[mode].title}</strong>
            <span>{PARTS[mode].body}</span>
          </p>
          <dl className="ag-hud">
            <div><dt>Requests from outside</dt><dd><span ref={tries}>0</span></dd></div>
            <div><dt>Reached the models</dt><dd>0</dd></div>
            <div className="ag-status"><dt>Service</dt><dd><i aria-hidden />{kill ? 'Stopped by the department' : 'Running'}</dd></div>
          </dl>
        </div>
        <div className="ag-ctrl">
          <ol className="ag-rail">
            {PARTS.map((p, i) => (
              <li key={p.title}>
                <button type="button" className="ag-part" aria-pressed={mode === i} onClick={() => pick(i)}>
                  <span className="ag-bar" aria-hidden><span ref={(e) => { bars.current[i] = e; }} /></span>
                  <span className="ag-n" aria-hidden>{String(i + 1).padStart(2, '0')}</span>
                  <span className="ag-t">{p.title}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="ag-actions">
            <button type="button" className="ag-btn" onClick={probe}><i aria-hidden />Send a request from outside</button>
            <button type="button" className="ag-btn ag-kill" aria-pressed={kill} onClick={toggleKill}><i aria-hidden />{kill ? 'Start the service again' : 'Use the kill switch'}</button>
          </div>
        </div>
        <p className="ag-toast" role="status"><i aria-hidden />Your request fell into the gap. It never reached the models.</p>
        <p className="ag-hud-note">The counters describe this demonstration.</p>
      </div>
    </div>
  );
}
