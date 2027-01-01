'use client';
import { useEffect, useRef, useState } from 'react';
import { audio } from '@/lib/audio';
import { clamp01, pinProgress, prefersReduced, useFrameWhileVisible, useRunWhileVisible } from './loop';
import './flow.css';

/* ==================================================================
   Flow: how work moves through a department, told in four beats.
   Inputs gather into the governed department model, the answer
   passes an officer's review, and only then reaches its outcomes.

   Desktop: a pinned, scroll-driven board. The cards sit in real
   columns (they can never overlap), and the wires are drawn between
   their measured positions, so the drawing fits any screen. Each
   input sends a light into the model, the model works through its
   steps (its ring fills), the officer's chip turns from reviewing to
   approved, and only then do the outcomes light, one by one.
   Phones: a lit vertical chain with the same model and approval chip.
   ================================================================== */

export type FlowItem = { title: string; body: string };
export type FlowDef = {
  eyebrow: string; title: string; intro: string;
  inputs: FlowItem[];
  core: { title: string; body: string; ring: string[] };
  gate: { title: string; body: string };
  outcomes: FlowItem[];
  /** four captions: inputs, model, review, outcomes */
  stages: [string, string, string, string];
  /** optional names for the four beats (defaults: Inputs, Department model, Officer review, Outcomes) */
  labels?: [string, string, string, string];
};

const STAGE_LABEL: [string, string, string, string] = ['Inputs', 'Department model', 'Officer review', 'Outcomes'];

/* the scroll timeline, as fractions of the pinned section */
const T = {
  inA: 0.03, inStep: 0.045, inLen: 0.1,     // each input's wire draws into the model
  coreA: 0.25, coreB: 0.46,                 // the model works: ring fills, its steps light
  midA: 0.46, midB: 0.52,                   // the draft goes to review
  gateA: 0.52, gateOk: 0.585,               // reviewing, then approved
  outA: 0.62, outStep: 0.05, outLen: 0.085, // approved work reaches each outcome
};
const STAGE_AT = [0, T.coreA, T.midB, T.outA, 0.9];
const pad2 = (i: number) => String(i + 1).padStart(2, '0');
const easeIO = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

type Wires = { w: number; h: number; ins: string[]; mid: string; outs: string[] };

export default function Flow({ def, id = 'flow', n }: { def: FlowDef; id?: string; n?: string }) {
  const LB = def.labels ?? STAGE_LABEL;
  const pin = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const chain = useRef<HTMLDivElement>(null);
  useRunWhileVisible(pin, '0px');

  const el = useRef<{
    inC: (HTMLDivElement | null)[]; outC: (HTMLDivElement | null)[];
    core: HTMLDivElement | null; prog: SVGCircleElement | null; chips: (HTMLLIElement | null)[];
    gate: HTMLDivElement | null; tick: SVGPathElement | null;
    wIn: (SVGPathElement | null)[]; wOut: (SVGPathElement | null)[]; wMid: SVGPathElement | null;
    dIn: (SVGCircleElement | null)[]; dOut: (SVGCircleElement | null)[]; dMid: SVGCircleElement | null;
    caps: (HTMLLIElement | null)[]; bars: (HTMLSpanElement | null)[];
  }>({ inC: [], outC: [], core: null, prog: null, chips: [], gate: null, tick: null, wIn: [], wOut: [], wMid: null, dIn: [], dOut: [], dMid: null, caps: [], bars: [] });

  /* ---------- measure the board and draw the wires between the real card positions ---------- */
  const [wires, setWires] = useState<Wires | null>(null);
  useEffect(() => {
    const b = board.current; if (!b) return;
    const measure = () => {
      const br = b.getBoundingClientRect();
      const e = el.current;
      if (!br.width || !e.core || !e.gate) return;
      const rel = (x: Element) => { const r = x.getBoundingClientRect(); return { l: r.left - br.left, r: r.right - br.left, t: r.top - br.top, b: r.bottom - br.top }; };
      const c = rel(e.core); const R = (c.r - c.l) / 2, cx = (c.l + c.r) / 2, cy = (c.t + c.b) / 2;
      const g = rel(e.gate); const gy = (g.t + g.b) / 2;
      const nIn = def.inputs.length;
      const ins = def.inputs.map((_, i) => {
        const card = e.inC[i]; if (!card) return '';
        const q = rel(card); const x1 = q.r + 6, y1 = (q.t + q.b) / 2;
        const a = Math.PI - (nIn === 1 ? 0 : (i / (nIn - 1) - 0.5) * 2 * 0.58);
        const x2 = cx + Math.cos(a) * (R * 0.9), y2 = cy + Math.sin(a) * (R * 0.9);
        const dx = Math.max(24, (x2 - x1) * 0.55);
        return `M${x1.toFixed(1)},${y1.toFixed(1)} C${(x1 + dx).toFixed(1)},${y1.toFixed(1)} ${(x2 - dx * 0.5).toFixed(1)},${y2.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
      });
      const mid = `M${(cx + R * 0.9).toFixed(1)},${cy.toFixed(1)} L${(g.l - 4).toFixed(1)},${gy.toFixed(1)}`;
      const outs = def.outcomes.map((_, i) => {
        const card = e.outC[i]; if (!card) return '';
        const q = rel(card); const x1 = g.r + 4, y1 = gy, x2 = q.l - 6, y2 = (q.t + q.b) / 2;
        const dx = Math.max(24, (x2 - x1) * 0.55);
        return `M${x1.toFixed(1)},${y1.toFixed(1)} C${(x1 + dx * 0.5).toFixed(1)},${y1.toFixed(1)} ${(x2 - dx).toFixed(1)},${y2.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
      });
      setWires({ w: br.width, h: br.height, ins, mid, outs });
    };
    measure();
    const ro = new ResizeObserver(measure); ro.observe(b);
    document.fonts?.ready.then(measure).catch(() => undefined);
    return () => ro.disconnect();
  }, [def]);

  // wire lengths, for the travelling lights
  const lens = useRef<{ ins: number[]; outs: number[]; mid: number }>({ ins: [], outs: [], mid: 0 });
  useEffect(() => {
    const e = el.current;
    lens.current = { ins: e.wIn.map((p) => p?.getTotalLength() ?? 0), outs: e.wOut.map((p) => p?.getTotalLength() ?? 0), mid: e.wMid?.getTotalLength() ?? 0 };
  }, [wires]);

  /* ---------- the scroll-driven beats ---------- */
  const st = useRef({ sp: -1, last: 0, stage: -1 });
  useFrameWhileVisible(pin, (now) => {
    const root = pin.current, e = el.current, s = st.current; if (!root) return;
    const target = pinProgress(root);
    const dt = s.last ? Math.min(0.06, (now - s.last) / 1000) : 0.016; s.last = now;
    // a little damping on top of the page's own smooth scroll, so every beat glides
    s.sp = s.sp < 0 ? target : s.sp + (target - s.sp) * (1 - Math.exp(-dt * 7));
    const p = s.sp;
    const sec = now / 1000;
    const still = prefersReduced();

    const dot = (c: SVGCircleElement | null, path: SVGPathElement | null, len: number, q: number, phase: number) => {
      if (!c || !path || !len) return;
      let u = -1, o = 0;
      if (q > 0 && q < 1) { u = q; o = 1; }
      else if (q >= 1 && !still) { u = (sec * (70 / len) + phase) % 1; o = Math.sin(u * Math.PI) * 0.75; }
      if (u < 0) { c.style.opacity = '0'; return; }
      const pt = path.getPointAtLength(u * len);
      c.setAttribute('cx', pt.x.toFixed(1)); c.setAttribute('cy', pt.y.toFixed(1));
      c.style.opacity = o.toFixed(3);
    };

    // 1. inputs: each card lights and sends its light into the model
    def.inputs.forEach((_, i) => {
      const q = clamp01((p - (T.inA + i * T.inStep)) / T.inLen);
      const card = e.inC[i]; if (card) card.dataset.on = p > T.inA + i * T.inStep - 0.01 ? '1' : '0';
      const w = e.wIn[i]; if (w) w.style.strokeDashoffset = String(1 - easeIO(q));
      dot(e.dIn[i], w, lens.current.ins[i], q, i * 0.27);
    });
    // 2. the model works: its ring fills and its steps light in turn
    const cq = clamp01((p - T.coreA) / (T.coreB - T.coreA));
    if (e.core) e.core.dataset.on = p > T.coreA - 0.03 ? '1' : '0';
    if (e.prog) e.prog.style.strokeDashoffset = String(1 - cq);
    const nc = def.core.ring.length;
    e.chips.forEach((c, k) => { if (c) c.dataset.on = cq > (k + 0.6) / nc ? '1' : '0'; });
    // 3. the draft goes to the officer, who reviews and approves
    const mq = clamp01((p - T.midA) / (T.midB - T.midA));
    if (e.wMid) e.wMid.style.strokeDashoffset = String(1 - easeIO(mq));
    dot(e.dMid, e.wMid, lens.current.mid, mq, 0.5);
    if (e.gate) e.gate.dataset.state = p < T.gateA ? '0' : p < T.gateOk ? 'review' : 'ok';
    if (e.tick) e.tick.style.strokeDashoffset = String(1 - clamp01((p - T.gateOk) / 0.035));
    // 4. only approved work reaches the outcomes
    def.outcomes.forEach((_, i) => {
      const q = clamp01((p - (T.outA + i * T.outStep)) / T.outLen);
      const w = e.wOut[i]; if (w) w.style.strokeDashoffset = String(1 - easeIO(q));
      const card = e.outC[i]; if (card) card.dataset.on = q > 0.85 ? '1' : '0';
      dot(e.dOut[i], w, lens.current.outs[i], q, 0.15 + i * 0.31);
    });

    let stage = -1;
    for (let k = 0; k < 4; k++) if (p >= STAGE_AT[k] + (k === 0 ? 0.02 : 0)) stage = k;
    e.bars.forEach((b, k) => { if (b) b.style.transform = `scaleX(${clamp01((p - STAGE_AT[k]) / (STAGE_AT[k + 1] - STAGE_AT[k])).toFixed(4)})`; });
    if (stage !== s.stage) {
      const prev = s.stage; s.stage = stage;
      root.dataset.stage = String(stage);
      e.caps.forEach((c, k) => { if (c) c.dataset.on = k === stage ? '1' : k < stage ? 'done' : '0'; });
      if (prev > -1 && stage > prev) audio.hover();
    }
  });

  /* ---------- phones: the chain lights as each link reaches the reading line ---------- */
  const mob = useRef<(HTMLDivElement | null)[]>([]);
  const rail = useRef<HTMLSpanElement>(null);
  const mobTick = useRef<SVGPathElement>(null);
  useFrameWhileVisible(chain, () => {
    const line = innerHeight * 0.68;
    mob.current.forEach((b) => { if (b) b.dataset.on = b.getBoundingClientRect().top < line ? '1' : '0'; });
    const first = mob.current[0], last = mob.current[mob.current.length - 1];
    if (first && last && rail.current) {
      const a = first.getBoundingClientRect().top, z = last.getBoundingClientRect().top;
      rail.current.style.transform = `scaleY(${clamp01((line - a) / Math.max(1, z - a)).toFixed(4)})`;
    }
    const g = mob.current[2];
    if (g && mobTick.current) mobTick.current.style.strokeDashoffset = g.dataset.on === '1' ? '0' : '1';
  });

  const heading = (
    <>
      <p className="hud">{n && <span className="hud-ink">{n}</span>} {def.eyebrow}</p>
      <h2 className="title-c mt-5 max-w-[26ch]">{def.title}</h2>
      <p className="body-c mt-6 max-w-[62ch] text-[15px] lg:text-[16px]">{def.intro}</p>
    </>
  );

  const gateIcon = (tickRef: (x: SVGPathElement | null) => void) => (
    <svg viewBox="0 0 40 40" aria-hidden>
      <circle cx="20" cy="20" r="18" className="flx-gi-track" />
      <circle cx="20" cy="20" r="18" pathLength={1} className="flx-gi-scan" />
      <g className="flx-gi-person">
        <circle cx="20" cy="15.5" r="4.6" />
        <path d="M11.5,29 C12.6,23.4 15.8,21.2 20,21.2 C24.2,21.2 27.4,23.4 28.5,29" />
      </g>
      <path ref={tickRef} d="M13,20.5 L18,25.5 L27.5,15" pathLength={1} className="flx-gi-tick" />
    </svg>
  );

  return (
    <section id={id} className="flx relative scroll-mt-16 border-t border-[var(--line)]">
      <div ref={pin} className="flx-pin hidden lg:block" data-stage="-1" style={{ height: '300vh' }}>
        <div className="flx-sticky">
          <div className="flx-veil" aria-hidden />
          <div className="flx-inner">
            <div className="flx-head">{heading}</div>

            <div ref={board} className="flx-board">
              {wires && (
                <svg className="flx-wires" viewBox={`0 0 ${wires.w.toFixed(0)} ${wires.h.toFixed(0)}`} preserveAspectRatio="none" aria-hidden>
                  {wires.ins.map((d, i) => (
                    <g key={`i${i}`}>
                      <path d={d} className="flx-w-base" />
                      <path ref={(x) => { el.current.wIn[i] = x; }} d={d} pathLength={1} className="flx-w-lit" />
                      <circle ref={(x) => { el.current.dIn[i] = x; }} r={3.4} className="flx-w-dot" />
                    </g>
                  ))}
                  <path d={wires.mid} className="flx-w-base" />
                  <path ref={(x) => { el.current.wMid = x; }} d={wires.mid} pathLength={1} className="flx-w-lit flx-w-mid" />
                  <circle ref={(x) => { el.current.dMid = x; }} r={3.6} className="flx-w-dot" />
                  {wires.outs.map((d, i) => (
                    <g key={`o${i}`}>
                      <path d={d} className="flx-w-base" />
                      <path ref={(x) => { el.current.wOut[i] = x; }} d={d} pathLength={1} className="flx-w-lit flx-w-out" />
                      <circle ref={(x) => { el.current.dOut[i] = x; }} r={3.4} className="flx-w-dot flx-w-dot-ok" />
                    </g>
                  ))}
                </svg>
              )}

              <div className="flx-col flx-ins">
                {def.inputs.map((it, i) => (
                  <div key={it.title} ref={(x) => { el.current.inC[i] = x; }} className="flx-card flx-card-in" data-on="0">
                    <p className="flx-ce">Input {pad2(i)}</p>
                    <p className="flx-ct">{it.title}</p>
                    <p className="flx-cb">{it.body}</p>
                    <span className="flx-port" aria-hidden />
                  </div>
                ))}
              </div>

              <div className="flx-stage">
                <div className="flx-coreblock">
                  <div ref={(x) => { el.current.core = x; }} className="flx-core" data-on="0">
                    <svg viewBox="0 0 200 200" className="flx-core-svg" aria-hidden>
                      <defs>
                        <radialGradient id={`flx-g-${id}`} cx="50%" cy="38%" r="70%">
                          <stop offset="0" stopColor="#173a6e" />
                          <stop offset=".62" stopColor="#0b1628" />
                          <stop offset="1" stopColor="#070c16" />
                        </radialGradient>
                      </defs>
                      <circle cx="100" cy="100" r="97" className="flx-orbit" />
                      <circle cx="100" cy="100" r="89" className="flx-track" />
                      <circle ref={(x) => { el.current.prog = x; }} cx="100" cy="100" r="89" pathLength={1} className="flx-prog" transform="rotate(-90 100 100)" />
                      <circle cx="100" cy="100" r="81" fill={`url(#flx-g-${id})`} className="flx-disc" />
                    </svg>
                    <div className="flx-core-txt">
                      <p className="flx-core-e">{LB[1]}</p>
                      <p className="flx-core-t">{def.core.title}</p>
                    </div>
                  </div>
                  <ul className="flx-chips" aria-label={`${LB[1]} steps`}>
                    {def.core.ring.map((c, k) => <li key={c} ref={(x) => { el.current.chips[k] = x; }} data-on="0">{c}</li>)}
                  </ul>
                </div>

                <div ref={(x) => { el.current.gate = x; }} className="flx-gate" data-state="0">
                  <span className="flx-gate-ic">{gateIcon((x) => { el.current.tick = x; })}</span>
                  <span className="flx-gate-txt">
                    <span className="flx-gate-e">{LB[2]}</span>
                    <span className="flx-gate-t">{def.gate.title}</span>
                  </span>
                </div>
              </div>

              <div className="flx-col flx-outs">
                {def.outcomes.map((it, i) => (
                  <div key={it.title} ref={(x) => { el.current.outC[i] = x; }} className="flx-card flx-card-out" data-on="0">
                    <span className="flx-port" aria-hidden />
                    <p className="flx-ce">Outcome {pad2(i)}</p>
                    <p className="flx-ct">{it.title}</p>
                    <p className="flx-cb">{it.body}</p>
                  </div>
                ))}
              </div>
            </div>

            <ol className="flx-steps">
              {def.stages.map((s, i) => (
                <li key={i} ref={(x) => { el.current.caps[i] = x; }} data-on="0">
                  <span className="flx-step-bar"><span ref={(x) => { el.current.bars[i] = x; }} /></span>
                  <p className="flx-step-l"><span>{pad2(i)}</span> {LB[i]}</p>
                  <p className="flx-step-t">{s}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      {/* phones and tablets */}
      <div ref={chain} className="flx-chain px-6 py-16 lg:hidden">
        {heading}
        <div className="flx-m mt-10">
          <span className="flx-m-rail" aria-hidden><span ref={rail} /></span>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} ref={(x) => { mob.current[i] = x; }} className="flx-m-step" data-on="0">
              <span className="flx-m-node" aria-hidden>{pad2(i)}</span>
              <p className="flx-step-l"><span>{pad2(i)}</span> {LB[i]}</p>
              <p className="flx-m-cap">{def.stages[i]}</p>
              {i === 0 && (
                <div className="flx-m-grid">
                  {def.inputs.map((it) => <div key={it.title} className="flx-m-card"><p className="flx-ct">{it.title}</p><p className="flx-cb">{it.body}</p></div>)}
                </div>
              )}
              {i === 1 && (
                <div className="flx-m-model">
                  <div className="flx-m-core"><p className="flx-core-e">{LB[1]}</p><p className="flx-core-t">{def.core.title}</p></div>
                  <div>
                    <p className="flx-cb !mt-0">{def.core.body}</p>
                    <ul className="flx-chips flx-chips-m">{def.core.ring.map((c) => <li key={c} data-on="1">{c}</li>)}</ul>
                  </div>
                </div>
              )}
              {i === 2 && (
                <div className="flx-gate flx-gate-m" data-state="ok">
                  <span className="flx-gate-ic">{gateIcon((x) => { mobTick.current = x; })}</span>
                  <span className="flx-gate-txt">
                    <span className="flx-gate-t">{def.gate.title}</span>
                    <span className="flx-cb !mt-0.5">{def.gate.body}</span>
                  </span>
                </div>
              )}
              {i === 3 && (
                <div className="flx-m-grid">
                  {def.outcomes.map((it) => <div key={it.title} className="flx-m-card flx-m-card-out"><p className="flx-ct">{it.title}</p><p className="flx-cb">{it.body}</p></div>)}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
