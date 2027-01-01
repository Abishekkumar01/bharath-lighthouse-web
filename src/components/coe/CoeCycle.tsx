'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useEnter, useFrameWhileVisible, useRunWhileVisible } from '@/components/story/pages/loop';

/* Centre of Excellence: the lab cycle as a living orbit.
   A light travels the ring, rests at each stage in turn (the stage ignites and a beam joins it to the core),
   then glides on; the lap it has drawn stays faintly lit until the cycle starts again.
   Hovering a stage brings the light to it. Frames run only while the diagram is near the viewport.
   Site policy: this storytelling motion stays on under prefers-reduced-motion (Windows reports it whenever
   "Animation effects" is off); the pointer parallax is only a few pixels. */

const C = 300;          // view-box centre
const R = 176;          // ring radius
const MOVE = 1.7;       // seconds gliding between stages
const DWELL = 1.5;      // seconds resting on a stage
const PERIOD = MOVE + DWELL;
const TAIL = [1, 0.62, 0.36, 0.18, 0.07];          // share of the tail each layer draws (longest first)
const TAIL_W = [1.1, 1.5, 2, 2.5, 3.1];
const TAIL_O = [0.12, 0.24, 0.42, 0.68, 1];

/* a faint dust halo, seeded so server and client draw the same dots */
function seeded(n: number, seed: number, r0: number, r1: number) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: n }, () => {
    const a = rnd() * Math.PI * 2, r = r0 + rnd() * (r1 - r0);
    return { x: +(C + Math.cos(a) * r).toFixed(1), y: +(C + Math.sin(a) * r).toFixed(1), r: +(0.5 + rnd() * 1.2).toFixed(2), o: +(0.08 + rnd() * 0.4).toFixed(2) };
  });
}
const DUST_A = seeded(46, 7, R + 22, R + 74);
const DUST_B = seeded(26, 31, R - 74, R - 44);

const easeIO = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

export default function CoeCycle({ stages, centre }: { stages: string[]; centre: string }) {
  const n = stages.length;
  const root = useRef<HTMLDivElement>(null);
  const head = useRef<SVGGElement>(null);
  const spoke = useRef<SVGGElement>(null);
  const lap = useRef<SVGCircleElement>(null);
  const prev = useRef<SVGCircleElement>(null);
  const bloom = useRef<SVGCircleElement>(null);
  const sweep = useRef<HTMLDivElement>(null);
  const tails = useRef<(SVGCircleElement | null)[]>([]);
  const stageEls = useRef<(HTMLDivElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const st = useRef({ clock: 0, last: 0, s: 0, sPrev: 0, tail: 0.02, hold: -1, heat: new Array(n).fill(0) as number[], active: 0, lapN: 0, lapT: 9 });

  useEnter(root);
  useRunWhileVisible(root);

  useEffect(() => {
    const el = root.current;
    if (!el || !matchMedia('(hover: hover)').matches) return;
    // soft depth: the layers drift apart a little with the pointer
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--px', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
      el.style.setProperty('--py', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
    };
    const leave = () => { el.style.setProperty('--px', '0'); el.style.setProperty('--py', '0'); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
  }, []);

  useFrameWhileVisible(root, (t) => {
    const S = st.current;
    const now = t / 1000;
    const dt = Math.min(0.1, Math.max(0, now - S.last));
    S.last = now;

    // where the light is, in stage units (0 = first stage); it keeps counting up lap after lap
    if (S.hold >= 0) {
      const d = ((((S.hold - S.s) % n) + n + n / 2) % n) - n / 2;   // shortest way round
      S.s += d * (1 - Math.exp(-dt * 5));
    } else {
      S.clock += dt;
      const k = Math.floor(S.clock / PERIOD), tau = S.clock - k * PERIOD;
      S.s = k + (tau < DWELL ? 0 : easeIO((tau - DWELL) / MOVE));
    }
    const v = dt > 0 ? Math.abs(S.s - S.sPrev) / dt : 0;
    S.sPrev = S.s;

    const sm = ((S.s % n) + n) % n;
    const f = sm / n;                                    // 0..1 round the ring
    const a = -Math.PI / 2 + f * Math.PI * 2;
    const hx = C + Math.cos(a) * R, hy = C + Math.sin(a) * R;
    head.current?.setAttribute('transform', `translate(${hx.toFixed(2)} ${hy.toFixed(2)})`);

    // tail stretches while gliding and gathers into the head while it rests
    const tailT = 0.012 + Math.min(0.2, v * 0.19);
    S.tail += (tailT - S.tail) * (1 - Math.exp(-dt * 7));
    tails.current.forEach((c, i) => {
      if (!c) return;
      const l = Math.max(0.002, S.tail * TAIL[i]);
      c.style.strokeDasharray = `${l} ${1 - l}`;
      c.style.strokeDashoffset = String(-(f - l));
    });
    if (bloom.current) {
      const l = Math.max(0.002, S.tail * 0.8);
      bloom.current.style.strokeDasharray = `${l} ${1 - l}`;
      bloom.current.style.strokeDashoffset = String(-(f - l));
    }

    // the lap drawn so far; when a new lap starts the old one fades away
    const lapN = Math.floor(S.s / n);
    if (lapN !== S.lapN) { S.lapN = lapN; S.lapT = 0; }
    S.lapT += dt;
    if (lap.current) lap.current.style.strokeDasharray = `${f} ${1 - f + 0.001}`;
    if (prev.current) prev.current.style.opacity = String(Math.max(0, 1 - S.lapT / 2.2));

    // a soft lighthouse sweep turns with the light, brighter while it glides
    if (sweep.current) {
      sweep.current.style.transform = `rotate(${(f * 360).toFixed(2)}deg)`;
      sweep.current.style.opacity = (0.45 + 0.55 * Math.min(1, v * 1.4)).toFixed(3);
    }

    // beam from the core to the stage the light is resting on
    if (spoke.current) {
      spoke.current.setAttribute('transform', `rotate(${(f * 360).toFixed(2)} ${C} ${C})`);
      spoke.current.style.opacity = String(Math.max(0, 1 - v * 1.8).toFixed(3));
    }

    // stages ignite as the light reaches them and cool slowly after it leaves
    const decay = Math.exp(-dt / 2.4);
    for (let i = 0; i < n; i++) {
      const dist = Math.abs(((sm - i + n + n / 2) % n) - n / 2);
      S.heat[i] = dist < 0.06 ? Math.min(1, S.heat[i] + dt * 6) : S.heat[i] * decay;
      stageEls.current[i]?.style.setProperty('--h', S.heat[i].toFixed(3));
    }
    const act = Math.floor(sm + 0.05) % n;
    if (act !== S.active) {
      stageEls.current[S.active]?.removeAttribute('data-on');
      S.active = act;
      stageEls.current[act]?.setAttribute('data-on', '1');
      setActive(act);
    }
  });

  const hold = (i: number) => { st.current.hold = i; };
  const release = () => {
    const S = st.current;
    if (S.hold < 0) return;
    // carry on from the stage the light was brought to
    const k = Math.round(S.s);
    S.clock = k * PERIOD;
    S.s = S.sPrev = k;
    S.hold = -1;
  };

  return (
    <div
      ref={root}
      className="cc"
      role="img"
      aria-label={`A continuous cycle: ${stages.join(', ')}, then back to ${stages[0]}.`}
    >
      {/* back layer: glow, dust, rings */}
      <div className="cc-layer cc-back" aria-hidden>
        <svg viewBox="0 0 600 600">
          <defs>
            <radialGradient id="cc-depth"><stop offset="0" stopColor="#1f5fff" stopOpacity=".2" /><stop offset=".55" stopColor="#1f5fff" stopOpacity=".07" /><stop offset="1" stopColor="#1f5fff" stopOpacity="0" /></radialGradient>
          </defs>
          <circle cx={C} cy={C} r={290} fill="url(#cc-depth)" />
          <g className="cc-halo">{DUST_A.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} fill="#a9d6ff" opacity={d.o} />)}</g>
          <g className="cc-halo cc-halo-b">{DUST_B.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} fill="#a9d6ff" opacity={d.o * 0.7} />)}</g>
          <circle cx={C} cy={C} r={R + 30} className="cc-ring2" />
          <circle cx={C} cy={C} r={R - 40} className="cc-ring2" />
        </svg>
      </div>

      {/* mid layer: the orbit and the travelling light */}
      <div className="cc-layer cc-mid" aria-hidden>
        <div className="cc-sweep-wrap"><div ref={sweep} className="cc-sweep" /></div>
        <svg viewBox="0 0 600 600">
          <defs>
            <radialGradient id="cc-head"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset=".35" stopColor="#a9d6ff" stopOpacity=".45" /><stop offset="1" stopColor="#3d8bff" stopOpacity="0" /></radialGradient>
            <radialGradient id="cc-core"><stop offset="0" stopColor="#3d8bff" stopOpacity=".3" /><stop offset=".6" stopColor="#1f5fff" stopOpacity=".08" /><stop offset="1" stopColor="#1f5fff" stopOpacity="0" /></radialGradient>
            <linearGradient id="cc-beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#3d8bff" stopOpacity="0" /><stop offset=".7" stopColor="#a9d6ff" stopOpacity=".55" /><stop offset="1" stopColor="#fff" stopOpacity=".9" /></linearGradient>
          </defs>
          <circle cx={C} cy={C} r={R} pathLength={1} className="cc-base" transform={`rotate(-90 ${C} ${C})`} />
          <g className="cc-dyn">
            <circle ref={prev} cx={C} cy={C} r={R} className="cc-lap" style={{ opacity: 0 }} />
            <circle ref={lap} cx={C} cy={C} r={R} pathLength={1} className="cc-lap" transform={`rotate(-90 ${C} ${C})`} style={{ strokeDasharray: '0 1' }} />
            <circle ref={bloom} cx={C} cy={C} r={R} pathLength={1} className="cc-bloom" transform={`rotate(-90 ${C} ${C})`} style={{ strokeDasharray: '0 1' }} />
            {TAIL.map((_, i) => (
              <circle key={i} ref={(e) => { tails.current[i] = e; }} cx={C} cy={C} r={R} pathLength={1} className="cc-tail" transform={`rotate(-90 ${C} ${C})`}
                style={{ strokeWidth: TAIL_W[i], opacity: TAIL_O[i], strokeDasharray: '0 1' }} />
            ))}
            <g ref={spoke}><rect x={C - 0.75} y={C - R + 14} width={1.5} height={R - 14 - 84} rx={0.75} fill="url(#cc-beam)" /></g>
            {/* the core */}
            <circle cx={C} cy={C} r={112} fill="url(#cc-core)" />
            <circle cx={C} cy={C} r={84} className="cc-core-ring cc-breathe" />
            <circle cx={C} cy={C} r={84} className="cc-core-edge" />
            <g ref={head} transform={`translate(${C} ${C - R})`}>
              <circle r={26} fill="url(#cc-head)" />
              <circle r={3.4} fill="#fff" />
            </g>
          </g>
        </svg>
      </div>

      {/* front layer: stages */}
      <div className="cc-layer cc-front">
        {stages.map((s, i) => {
          const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
          const cos = Math.cos(a), sin = Math.sin(a);
          const x = C + cos * R, y = C + sin * R;
          const lx = C + cos * (R + 28), ly = C + sin * (R + 26);
          const pos = (v: number) => `${(v / 6).toFixed(3)}%`;
          const label: CSSProperties = {
            left: pos(lx), top: pos(ly),
            transform: `translate(${(-50 + cos * 50).toFixed(1)}%, ${(-50 + sin * 50).toFixed(1)}%)`,
            textAlign: cos > 0.3 ? 'left' : cos < -0.3 ? 'right' : 'center',
            transitionDelay: `${0.5 + i * 0.18}s`,
          };
          return (
            <div key={s} ref={(e) => { stageEls.current[i] = e; }} className="cc-stage" data-on={i === 0 ? '1' : undefined}
              onPointerEnter={() => hold(i)} onPointerLeave={release} aria-hidden>
              <span className="cc-node" style={{ left: pos(x), top: pos(y), transitionDelay: `${0.4 + i * 0.18}s` }}><i /></span>
              <span className="cc-label" style={label}>
                <b>{String(i + 1).padStart(2, '0')}</b>
                <span>{s}</span>
              </span>
            </div>
          );
        })}
      </div>

      {/* centre: the stage the light rests on */}
      <div className="cc-layer cc-top" aria-hidden>
        <div className="cc-centre">
          <p className="cc-centre-k">{centre}</p>
          <p className="cc-names">{stages.map((s, i) => <span key={s} data-on={i === active ? '1' : undefined}>{s}</span>)}</p>
          <p className="cc-idx">{String(active + 1).padStart(2, '0')} <span>/ {String(n).padStart(2, '0')}</span></p>
        </div>
      </div>
    </div>
  );
}
