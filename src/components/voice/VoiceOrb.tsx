'use client';
import '@/styles/duplex.css';
import { useEffect, useRef } from 'react';
import { clamp01, clockText, type Drive, type Who } from './drive';

/* The voice orb: a call drawn as one living instrument, not a diagram.
   At the centre, a sphere of halftone dots (the mark's own language) breathes with whichever voice is
   speaking: pearl for the caller, blue for the assistant. Around it, a ring of frequency bars split in two:
   the left half is the caller's voice, the right half the assistant's. Both halves can move at once,
   which is the point: it listens while it speaks. When the caller cuts in, the assistant's half falls
   silent at once and a ripple leaves the sphere. Beneath, the conversation itself, line by line.
   Plain 2D canvas, drawn only while on screen. Everything is driven by `drive`. */

const PEARL = [232, 238, 248];
const BLUE = [104, 166, 255];
const N_DOTS = 460;
const N_BARS = 150;           // across both halves
const GAP = 0.09;             // radians left open at the top and bottom, between the two halves

// a Fibonacci sphere: evenly spread points, each with a fixed phase for its own shimmer
const SPHERE = (() => {
  const out: { x: number; y: number; z: number; th: number; ph: number; s: number }[] = [];
  const g = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N_DOTS; i++) {
    const y = 1 - (i / (N_DOTS - 1)) * 2, r = Math.sqrt(1 - y * y), a = g * i;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    out.push({ x, y, z, th: Math.atan2(z, x), ph: Math.acos(y), s: (Math.sin(i * 12.9898) * 43758.5453) % 1 });
  }
  return out;
})();

const mixC = (m: number, a = 1) => `rgba(${Math.round(PEARL[0] + (BLUE[0] - PEARL[0]) * m)},${Math.round(PEARL[1] + (BLUE[1] - PEARL[1]) * m)},${Math.round(PEARL[2] + (BLUE[2] - PEARL[2]) * m)},${a.toFixed(3)})`;

function Mic() {
  return <svg viewBox="0 0 20 20" aria-hidden><rect x="7" y="2.6" width="6" height="10" rx="3" /><path d="M4.4 9.6a5.6 5.6 0 0 0 11.2 0M10 15.2v2.4" /></svg>;
}
function Check() {
  return <svg viewBox="0 0 20 20" aria-hidden><circle cx="10" cy="10" r="7.4" /><path d="m6.8 10.2 2.2 2.2 4.4-4.6" /></svg>;
}

type CapEls = { line: HTMLParagraphElement | null; text: HTMLSpanElement | null; caret: HTMLSpanElement | null; gloss: HTMLSpanElement | null };

export default function VoiceOrb({ drive, interactive = false, className = '' }: { drive: Drive; interactive?: boolean; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const stateB = useRef<HTMLElement>(null);
  const stateS = useRef<HTMLSpanElement>(null);
  const meterC = useRef<HTMLElement>(null);
  const meterA = useRef<HTMLElement>(null);
  const toast = useRef<HTMLDivElement>(null);
  const caps = useRef<Record<Who, CapEls>>({
    caller: { line: null, text: null, caret: null, gloss: null },
    assistant: { line: null, text: null, caret: null, gloss: null },
  });

  useEffect(() => {
    const el = root.current, cv = canvas.current; if (!el || !cv) return;
    const ctx = cv.getContext('2d'); if (!ctx) return;
    let W = 0, H = 0, dpr = 1, raf = 0, visible = false, last = 0, t = 0;
    let lvC = 0, lvA = 0, mix = 0, rot = 0, und = 0;
    let wasCut = false, cutAt = -9;
    let px = 0, py = 0, tx = 0, ty = 0;
    let lastState = '', lastClock = '';
    const capKey: Record<Who, string> = { caller: '', assistant: '' };

    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(cv.clientWidth)), h = Math.max(1, Math.round(cv.clientHeight));
      if (w === W && h === H) return;
      W = w; H = h; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    };

    const setCap = (who: Who) => {
      const L = caps.current[who]; const c = drive[who];
      const text = c ? (c.k >= 1 ? c.text : c.text.slice(0, Math.max(1, Math.round(c.text.length * c.k)))) : '';
      const cutDone = !!(c?.cut && c.k >= 1);
      const key = `${text}|${c?.live ? 1 : 0}|${cutDone ? 1 : 0}|${c?.gloss && c.k > 0.55 ? 1 : 0}`;
      if (key === capKey[who]) return;
      capKey[who] = key;
      if (L.text) L.text.textContent = text ? text + (cutDone ? ' —' : '') : (who === 'caller' ? 'The line is open. Say anything.' : '');
      if (L.line) { L.line.dataset.live = c?.live ? '1' : '0'; L.line.dataset.empty = text ? '0' : '1'; L.line.dataset.cut = cutDone ? '1' : '0'; }
      if (L.caret) L.caret.style.display = c && c.live && c.k < 1 ? '' : 'none';
      if (L.gloss) L.gloss.textContent = c?.gloss && c.k > 0.55 ? c.gloss : '';
    };

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const S = Math.min(W, H);
      const cx = W / 2, cy = H / 2;
      const R = S * 0.2, Rr = S * 0.3, Ro = S * 0.43;
      const amp = Math.max(lvC, lvA);

      ctx.globalCompositeOperation = 'lighter';
      // the light the voice throws: one soft pool behind the sphere
      const g = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, Ro * 1.05);
      g.addColorStop(0, mixC(mix, 0.16 + amp * 0.22));
      g.addColorStop(0.45, mixC(mix, 0.05 + amp * 0.07));
      g.addColorStop(1, mixC(mix, 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      // the outer hairline, with a point of light travelling round it
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(190,210,240,.13)';
      ctx.beginPath(); ctx.arc(cx, cy, Ro, 0, Math.PI * 2); ctx.stroke();
      const oa = t * 0.45 - Math.PI / 2;
      ctx.fillStyle = 'rgba(214,230,255,.85)';
      ctx.beginPath(); ctx.arc(cx + Math.cos(oa) * Ro, cy + Math.sin(oa) * Ro, 1.8, 0, Math.PI * 2); ctx.fill();
      // understanding: a fine dashed ring turning just inside the bars
      if (und > 0.02) {
        ctx.save();
        ctx.setLineDash([2, 7]); ctx.lineDashOffset = -t * 26;
        ctx.strokeStyle = `rgba(169,214,255,${(0.42 * und).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(cx, cy, R * 1.22, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      // the ring of bars: left half the caller, right half the assistant (both can move at once)
      const half = N_BARS / 2;
      ctx.lineCap = 'round';
      for (let side = 0; side < 2; side++) {
        const lv = side === 0 ? lvC : lvA;
        ctx.lineWidth = Math.max(1.4, S * 0.0042);
        ctx.strokeStyle = side === 0 ? `rgba(232,238,248,${(0.4 + lv * 0.5).toFixed(3)})` : `rgba(104,166,255,${(0.42 + lv * 0.55).toFixed(3)})`;
        ctx.beginPath();
        for (let i = 0; i < half; i++) {
          const u = (i + 0.5) / half;
          // left half runs from the bottom gap up to the top gap; the right half from the top down
          const a = side === 0 ? Math.PI / 2 + GAP + u * (Math.PI - 2 * GAP) : -Math.PI / 2 + GAP + u * (Math.PI - 2 * GAP);
          const k = side * 97 + i;
          const spec = 0.22 + 0.78 * Math.abs(Math.sin(k * 0.37 + t * 6.1) * Math.sin(k * 0.13 - t * 2.7));
          const taper = Math.pow(Math.sin(Math.PI * u), 0.7);
          const breath = 0.5 + 0.5 * Math.sin(t * 1.6 + i * 0.3);
          const len = S * (0.006 + 0.004 * breath + lv * 0.105 * spec * taper);
          const ca = Math.cos(a), sa = Math.sin(a);
          ctx.moveTo(cx + ca * Rr, cy + sa * Rr);
          ctx.lineTo(cx + ca * (Rr + len), cy + sa * (Rr + len));
        }
        ctx.stroke();
      }

      // the barge-in: a ripple leaves the sphere the moment the caller cuts in
      const age = t - cutAt;
      if (age >= 0 && age < 1.1) {
        const q = age / 1.1;
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = `rgba(169,214,255,${(0.7 * (1 - q) * (1 - q)).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(cx, cy, R * (1.05 + q * 1.5), 0, Math.PI * 2); ctx.stroke();
      }

      // the sphere of dots: it turns, leans toward the pointer and swells with the voice
      const ry = rot + tx * 0.35, rx = -0.32 + ty * 0.22;
      const cyr = Math.cos(ry), syr = Math.sin(ry), cxr = Math.cos(rx), sxr = Math.sin(rx);
      const BUCKETS = 5;
      const paths: Path2D[] = Array.from({ length: BUCKETS }, () => new Path2D());
      const dotR = Math.max(0.9, S * 0.0042);
      for (let i = 0; i < N_DOTS; i++) {
        const p = SPHERE[i];
        const wave = Math.sin(3 * p.th + t * 4.2) * Math.cos(2 * p.ph - t * 2.6);
        const d = 1 + amp * 0.13 * wave + 0.018 * Math.sin(t * 1.3 + p.s * 6.28) + und * 0.02 * Math.sin(p.ph * 9 - t * 7);
        let x = p.x * d, y = p.y * d, z = p.z * d;
        const x1 = x * cyr + z * syr, z1 = -x * syr + z * cyr; x = x1; z = z1;
        const y1 = y * cxr - z * sxr, z2 = y * sxr + z * cxr; y = y1; z = z2;
        const f = 1 / (1.9 - z * 0.45);           // gentle perspective
        const sx = cx + x * R * f * 1.65, sy = cy + y * R * f * 1.65;
        const depth = clamp01((z + 1) / 2);       // 0 back .. 1 front (the swell can push a dot past the unit sphere)
        const b = Math.min(BUCKETS - 1, Math.floor(depth * BUCKETS));
        const r = dotR * (0.45 + depth * 1.05) * (0.8 + 0.35 * amp);
        paths[b].moveTo(sx + r, sy); paths[b].arc(sx, sy, r, 0, Math.PI * 2);
      }
      for (let b = 0; b < BUCKETS; b++) {
        const q = (b + 0.5) / BUCKETS;
        ctx.fillStyle = mixC(mix, 0.12 + q * q * (0.7 + amp * 0.25));
        ctx.fill(paths[b]);
      }
      // a quiet core: the voice's own light at the centre
      const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.9);
      cg.addColorStop(0, mixC(mix, 0.18 + amp * 0.35));
      cg.addColorStop(1, mixC(mix, 0));
      ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy, R * 0.9, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    };

    const frame = (now: number) => {
      raf = 0; if (!visible) return;
      const dt = Math.min(0.1, last ? (now - last) / 1000 : 0.016); last = now; t += dt;
      // voices: a quick attack, a softer release; when the caller cuts in, the assistant falls silent at once
      const tc = clamp01((drive.listen - 0.03) * 1.1), ta = clamp01(drive.speak);
      lvC += (tc - lvC) * (tc > lvC ? 0.45 : 0.14);
      lvA += (ta - lvA) * (ta > lvA ? 0.45 : drive.cut > 0.3 ? 0.6 : 0.14);
      const target = lvA > lvC + 0.04 ? 1 : lvC > lvA + 0.04 ? 0 : mix;
      mix += (target - mix) * 0.06;
      und += (drive.understand - und) * 0.08;
      rot += dt * (0.22 + und * 0.9 + Math.max(lvC, lvA) * 0.5);
      const isCut = drive.cut > 0.5;
      if (isCut && !wasCut) cutAt = t;
      wasCut = isCut;
      tx += (px - tx) * 0.05; ty += (py - ty) * 0.05;
      draw();

      // state, meters, captions, clock: DOM only changes when something changes
      let st = 'listen', label = 'Listening', sub = 'the microphone stays open';
      if (drive.cut > 0.3) { st = 'cut'; label = 'Stops, listens'; sub = 'the caller cut in'; }
      else if (lvA > 0.12 && lvC > 0.16) { st = 'both'; label = 'Speaking and hearing'; sub = 'at the same time'; }
      else if (lvA > 0.12) { st = 'speak'; label = 'Speaking'; sub = 'and still listening'; }
      else if (lvC > 0.16) { st = 'hear'; label = 'Hearing the caller'; sub = 'in English and Kannada'; }
      if (st !== lastState) {
        lastState = st; el.dataset.state = st;
        if (stateB.current) stateB.current.textContent = label;
        if (stateS.current) stateS.current.textContent = sub;
      }
      if (meterC.current) meterC.current.style.transform = `scaleY(${(0.04 + lvC * 0.96).toFixed(3)})`;
      if (meterA.current) meterA.current.style.transform = `scaleY(${(0.04 + lvA * 0.96).toFixed(3)})`;
      setCap('caller'); setCap('assistant');
      if (toast.current) { const v = drive.filed > 0.5 ? '1' : '0'; if (toast.current.dataset.on !== v) toast.current.dataset.on = v; }
      const ct = clockText(drive.clock);
      if (ct !== lastClock && clock.current) { lastClock = ct; clock.current.textContent = ct; }
      const lv = drive.live > 0.5 ? '1' : '0';
      if (el.dataset.live !== lv) el.dataset.live = lv;
      raf = requestAnimationFrame(frame);
    };

    const start = () => { if (!raf && visible) { last = 0; raf = requestAnimationFrame(frame); } };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting && !document.hidden; if (visible) { resize(); start(); } }, { rootMargin: '80px 0px' });
    io.observe(el);
    const onVis = () => { const r = el.getBoundingClientRect(); visible = !document.hidden && r.bottom > 0 && r.top < innerHeight; if (visible) start(); };
    const ro = new ResizeObserver(() => resize()); ro.observe(cv);
    const onMove = (e: PointerEvent) => { px = (e.clientX / innerWidth) * 2 - 1; py = (e.clientY / innerHeight) * 2 - 1; };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pointermove', onMove); };
  }, [drive]);

  return (
    <div ref={root} className={`vo ${className}`} data-live="0" data-state="listen">
      <div className="vo-stage" role="img" aria-label="Illustration: a call in which the caller and the assistant can talk at the same time; the assistant stops the moment the caller cuts in">
        <canvas ref={canvas} className="vo-canvas" aria-hidden />
        <div className="vo-pill" aria-hidden><i />Live call<span className="vo-pill-sep" />English and Kannada<span ref={clock} className="vo-clock">00:00</span></div>
        <div className="vo-side vo-side-l" aria-hidden><span className="vo-track"><b ref={meterC} /></span><span className="vo-side-t">Caller</span></div>
        <div className="vo-side vo-side-r" aria-hidden><span className="vo-track"><b ref={meterA} /></span><span className="vo-side-t">Assistant</span></div>
        <div className="vo-state" aria-hidden><b ref={stateB}>Listening</b><span ref={stateS}>the microphone stays open</span></div>
      </div>
      <div className="vo-caps">
        {(['caller', 'assistant'] as Who[]).map((who) => (
          <p key={who} ref={(e) => { caps.current[who].line = e; }} className="vo-cap" data-who={who} data-live="0" data-empty="1" data-cut="0">
            <span className="vo-who">{who === 'caller' ? 'Caller' : 'Assistant'}</span>
            <span className="vo-line">
              <span ref={(e) => { caps.current[who].text = e; }}>{who === 'caller' ? 'The line is open. Say anything.' : ''}</span>
              <span ref={(e) => { caps.current[who].caret = e; }} className="vo-caret" style={{ display: 'none' }} />
              <span ref={(e) => { caps.current[who].gloss = e; }} className="vo-gloss" />
            </span>
          </p>
        ))}
        <div ref={toast} className="vo-toast" data-on="0"><Check />Filed as urgent for the section officer</div>
      </div>
      {interactive && (
        <div className="vo-foot">
          <p>Try it: cut in while the assistant is talking.</p>
          <button type="button" className="vo-cutin" onClick={() => { drive.request = performance.now(); }} aria-label="Play the moment the caller cuts in">
            <Mic />Cut in
          </button>
        </div>
      )}
    </div>
  );
}
