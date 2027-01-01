'use client';
import { useLayoutEffect, useRef } from 'react';
import { Scene, Tag } from './Scene';
import { cham, els, el, fade, forget, pathLut, seg, setP, setStage, smooth, stageOf, usePhone, useScrub, r2, type Lut } from './driver';

/* 03 · Four repeatable steps, as one living pipeline. Department records flow in raw
   and scattered, come out refined and in order, settle into one trusted source,
   pick up the department's Acts and rules, branch into use cases and arrive in one
   officer workspace. */

/* Two layouts of the same line. Wide screens: one bend, 800 units across.
   Phones: the line drawn again 560 units wide with two bends (four stops, then two, then the workspace), so the whole
   pipeline is on show at once and every name still reads at 10px and up (no camera). */
type Layout = {
  vb: string; path: string; nodes: { x: number; y: number }[];
  chips: { k: string; dx: number; dy: number }[]; chipW: (k: string) => number; chipH: number;
  leaves: { k: string; dx: number; dy: number }[]; ws: { dx: number; w: number };
};
const D: Layout = {
  vb: '0 0 800 540', path: 'M 76 132 H 660 C 752 132, 752 396, 660 396 H 150',
  nodes: [{ x: 76, y: 132 }, { x: 268, y: 132 }, { x: 460, y: 132 }, { x: 652, y: 132 }, { x: 600, y: 396 }, { x: 380, y: 396 }, { x: 150, y: 396 }],
  chips: [{ k: 'Acts', dx: -78, dy: 46 }, { k: 'Hierarchy', dx: 0, dy: 48 }, { k: 'Circulars', dx: 108, dy: 46 }, { k: 'Rules', dx: -44, dy: 84 }, { k: 'Orders', dx: 44, dy: 84 }],
  chipW: (k) => k.length * 8 + 20, chipH: 22,
  leaves: [{ k: 'Ask data', dx: -110, dy: -50 }, { k: 'Documents', dx: 100, dy: -50 }, { k: 'Officer briefs', dx: -110, dy: 50 }, { k: 'Predictive', dx: 80, dy: 50 }],
  ws: { dx: -92, w: 150 },
};
const M: Layout = {
  vb: '0 0 560 530', path: 'M 60 120 H 470 C 550 120, 550 300, 470 300 H 100 C 40 300, 40 460, 100 460 H 230',
  nodes: [{ x: 60, y: 120 }, { x: 200, y: 120 }, { x: 340, y: 120 }, { x: 470, y: 120 }, { x: 436, y: 300 }, { x: 190, y: 300 }, { x: 230, y: 460 }],
  chips: [{ k: 'Acts', dx: -82, dy: 52 }, { k: 'Rules', dx: -9, dy: 52 }, { k: 'Orders', dx: 79, dy: 52 }, { k: 'Hierarchy', dx: -62, dy: 86 }, { k: 'Circulars', dx: 62, dy: 86 }],
  chipW: (k) => k.length * 10.2 + 22, chipH: 26,
  leaves: [{ k: 'Ask data', dx: -96, dy: -56 }, { k: 'Documents', dx: 96, dy: -56 }, { k: 'Briefs', dx: -60, dy: 52 }, { k: 'Predictive', dx: 76, dy: 52 }],
  ws: { dx: -40, w: 196 },
};
const RAW = Array.from({ length: 22 }, (_, i) => { const a = i * 2.39996, r = 10 + ((i * 37) % 23); return { x: r2(Math.cos(a) * r), y: r2(Math.sin(a) * r * 0.8), s: r2(1.2 + ((i * 13) % 5) * 0.45) }; });
const N = 20;

type Geo = { lut: Lut; f: number[] };
const CUTS = [0.04, 0.36, 0.56, 0.76];

export default function Pipeline() {
  const ref = useRef<HTMLElement>(null);
  const geo = useRef<Geo | null>(null);
  const phone = usePhone();
  const L = phone ? M : D;
  const live = useRef(L);
  useLayoutEffect(() => { live.current = L; geo.current = null; forget(ref.current); }, [L]);

  useScrub(ref, (p, t) => {
    const root = ref.current; if (!root) return;
    const path = el<SVGPathElement>(root, '[data-main]'); if (!path) return;
    if (!geo.current) {
      // where each node sits along the path, found once
      const lut = pathLut(path, 600);
      geo.current = { lut, f: live.current.nodes.map((n) => lut.near(n.x, n.y)) };
    }
    const { lut, f } = geo.current;
    setP(root, p);
    setStage(root, stageOf(p, CUTS));
    const dim = live.current === M ? 0.45 : 0.22; // on a phone the whole line is the subject, so what is still ahead stays legible

    // how far the signal has travelled
    const reach =
      p < 0.36 ? f[3] * smooth(seg(p, 0.04, 0.34)) :
      p < 0.56 ? f[3] + (f[4] - f[3]) * smooth(seg(p, 0.36, 0.52)) :
      p < 0.76 ? f[4] + (f[5] - f[4]) * smooth(seg(p, 0.56, 0.72)) :
      f[5] + (f[6] - f[5]) * smooth(seg(p, 0.76, 0.92));
    path.style.strokeDashoffset = String(1 - reach);
    const hp = lut.at(reach);
    const head = el<SVGGElement>(root, '[data-head]');
    if (head) { head.setAttribute('transform', `translate(${hp.x.toFixed(1)} ${hp.y.toFixed(1)})`); head.style.opacity = reach > 0.002 && reach < f[6] - 0.002 ? '1' : '0'; }

    // stations light as the signal reaches them
    els(root, '[data-node]').forEach((g, i) => fade(g, i === 0 ? 0.55 + 0.45 * seg(p, 0, 0.06) : dim + (1 - dim) * seg(reach, f[i] - 0.03, f[i])));
    els(root, '[data-chip]').forEach((c, i) => fade(c, seg(reach, f[4] - 0.01 + i * 0.004, f[4] + 0.03 + i * 0.006)));
    els(root, '[data-chipw]').forEach((c, i) => fade(c, 0.6 * seg(reach, f[4] + i * 0.004, f[4] + 0.03 + i * 0.006)));
    els(root, '[data-leaf]').forEach((c, i) => fade(c, seg(reach, f[5] - 0.005 + i * 0.006, f[5] + 0.03 + i * 0.006)));
    els(root, '[data-row]').forEach((c, i) => fade(c, seg(reach, f[6] - 0.02 + i * 0.004, f[6] - 0.002 + i * 0.004)));

    // records in motion: scattered before refining, in step after
    els<SVGCircleElement>(root, '[data-rec]').forEach((c, i) => {
      const u = ((t * 0.045 + i / N) % 1) * reach;
      const q = lut.at(u);
      const messy = u < f[2] ? 1 - seg(u, f[2] - 0.05, f[2]) : 0;
      const j = Math.sin(t * 2.1 + i * 7.3) * 9 * messy;
      c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', (q.y + j).toFixed(1));
      c.setAttribute('r', (messy > 0.5 ? 1.4 + (i % 3) * 0.8 : 2.1).toFixed(1));
      c.style.opacity = reach > 0.01 ? String((0.35 + 0.65 * (1 - messy)) * seg(u, 0, 0.01) * (1 - seg(u, reach - 0.02, reach))) : '0';
    });
  }, { live: true });

  const { path: PATH, nodes: NODES, chips: CHIPS, leaves: LEAVES, ws: WS } = L;
  return (
    <Scene ref={ref} id="steps" n="03" eyebrow="How it works" title="Four repeatable steps" vh={230}
      intro="Data, then context, then intelligence, then action. The same four steps repeat in every department."
      steps={[
        { title: 'Single source of truth', body: 'Department records are joined up and de-duplicated, moving from raw to refined to trusted. Capture once, govern correctly, reuse securely.' },
        { title: 'Knowledge & context', body: <>Acts, rules, government orders, circulars, hierarchy and delegation of powers are captured so the AI understands the department. <em className="nag-em">AI must understand government before it supports government.</em></> },
        { title: 'Practical AI use cases', body: 'Plain-language questions on government data, document intelligence, officer briefs, forecasting and workflow support.' },
        { title: 'One officer workspace', body: 'A single login reaches every department system, and each officer sees only what their role, designation and jurisdiction allow.' },
      ]}>
      <svg viewBox={L.vb} className={`nag-svg${phone ? ' nag-whole' : ''}`} role="img" aria-label="Records flow from department systems through raw, refined and trusted stages, gain context, branch into use cases and reach one officer workspace">
        <path d={PATH} className="nag-track" />
        <path data-main d={PATH} pathLength={1} className="nag-flow" />

        {/* knowledge chips and use-case leaves */}
        {CHIPS.map((c) => <line key={c.k} data-chipw x1={NODES[4].x} y1={NODES[4].y} x2={NODES[4].x + c.dx} y2={NODES[4].y + c.dy} className="nag-wire-thin" style={{ opacity: 0 }} />)}
        {CHIPS.map((c) => (
          <g key={c.k} data-chip style={{ opacity: 0 }} transform={`translate(${NODES[4].x + c.dx} ${NODES[4].y + c.dy})`}>
            <path d={cham(-L.chipW(c.k) / 2, -L.chipH / 2, L.chipW(c.k), L.chipH, 5)} className="nag-chip" />
            <Tag x={0} y={phone ? 5.5 : 4} anchor="middle" className="nag-t-xs nag-t-ice">{c.k}</Tag>
          </g>
        ))}
        {LEAVES.map((c) => (
          <g key={c.k} data-leaf style={{ opacity: 0 }}>
            <line x1={NODES[5].x} y1={NODES[5].y} x2={NODES[5].x + c.dx * 0.62} y2={NODES[5].y + c.dy * 0.62} className="nag-wire-thin" />
            <circle cx={NODES[5].x + c.dx * 0.62} cy={NODES[5].y + c.dy * 0.62} r={3} className="nag-hub-dot" />
            <Tag x={NODES[5].x + c.dx} y={NODES[5].y + c.dy + (c.dy < 0 ? -2 : 12)} anchor="middle" className="nag-t-xs nag-t-ink">{c.k}</Tag>
          </g>
        ))}

        {/* stations */}
        <g data-node>
          {[0, 1, 2].map((k) => <path key={k} d={cham(NODES[0].x - 34 + k * 5, NODES[0].y - 30 + k * 12, 58, 20, 5)} className="nag-panel" />)}
          <Tag x={NODES[0].x - 34} y={NODES[0].y + (phone ? 62 : 58)} className="nag-t-ink">Department</Tag>
          <Tag x={NODES[0].x - 34} y={NODES[0].y + (phone ? 80 : 72)} className="nag-t-ink">systems</Tag>
        </g>
        <g data-node style={{ opacity: 0.22 }} transform={`translate(${NODES[1].x} ${NODES[1].y})`}>
          <circle r={36} className="nag-ring-bg" />
          {RAW.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.s} className="nag-dot-dim" />)}
          <Tag x={0} y={62} anchor="middle" className="nag-t-ink">Raw</Tag>
          <Tag x={0} y={77} anchor="middle" className="nag-t-dim nag-t-xs">captured as it is</Tag>
        </g>
        <g data-node style={{ opacity: 0.22 }} transform={`translate(${NODES[2].x} ${NODES[2].y})`}>
          <circle r={36} className="nag-ring-bg" />
          {Array.from({ length: 16 }, (_, i) => <rect key={i} x={-17 + (i % 4) * 10} y={-17 + Math.floor(i / 4) * 10} width={5} height={5} className="nag-cell" />)}
          <Tag x={0} y={62} anchor="middle" className="nag-t-ink">Refined</Tag>
          <Tag x={0} y={77} anchor="middle" className="nag-t-dim nag-t-xs">cleaned · de-duplicated</Tag>
        </g>
        <g data-node style={{ opacity: 0.22 }} transform={`translate(${NODES[3].x} ${NODES[3].y})`}>
          <circle r={44} className="nag-halo" />
          <path d={cham(-26, -26, 52, 52, 10)} className="nag-core" />
          <path d={cham(-14, -14, 28, 28, 6)} className="nag-core-in" />
          {phone
            ? <><Tag x={78} y={-78} anchor="end" className="nag-t-ice">Trusted</Tag><Tag x={78} y={-58} anchor="end" className="nag-t-ink nag-t-xs">one source of truth</Tag></>
            : <><Tag x={0} y={-72} anchor="middle" className="nag-t-ice">Trusted</Tag><Tag x={0} y={-56} anchor="middle" className="nag-t-ink nag-t-xs">single source of truth</Tag></>}
        </g>
        <g data-node style={{ opacity: 0.22 }} transform={`translate(${NODES[4].x} ${NODES[4].y})`}>
          <circle r={22} className="nag-core" />
          <circle r={9} className="nag-core-in" />
          {phone ? <Tag x={70} y={-34} anchor="end" className="nag-t-ink">Knowledge & context</Tag> : <Tag x={0} y={-34} anchor="middle" className="nag-t-ink">Knowledge & context</Tag>}
        </g>
        <g data-node style={{ opacity: 0.22 }} transform={`translate(${NODES[5].x} ${NODES[5].y})`}>
          <rect x={-14} y={-14} width={28} height={28} transform="rotate(45)" className="nag-core" />
          <Tag x={0} y={-30} anchor="middle" className="nag-t-ink" >Use cases</Tag>
        </g>
        <g data-node style={{ opacity: 0.22 }} transform={`translate(${NODES[6].x + WS.dx} ${NODES[6].y - 58})`}>
          <path d={cham(0, 0, WS.w, 112, 10)} className="nag-panel nag-panel-ice" />
          <line x1={10} y1={22} x2={WS.w - 10} y2={22} className="nag-wire-thin" />
          <circle cx={18} cy={12} r={2.5} className="nag-hub-dot" />
          <Tag x={28} y={phone ? 17 : 16} className="nag-t-xs nag-t-ice nag-ws-tag">Officer workspace</Tag>
          {[0, 1, 2, 3].map((r) => <rect key={r} data-row x={12} y={34 + r * 17} width={([110, 84, 120, 66][r] * WS.w) / 150} height={7} className="nag-cell" style={{ opacity: 0 }} />)}
          {phone
            ? <Tag x={WS.w + 16} y={62} className="nag-t-ink">One login</Tag>
            : <><Tag x={75} y={140} anchor="middle" className="nag-t-ink">One login</Tag><Tag x={75} y={155} anchor="middle" className="nag-t-dim nag-t-xs">scoped by role</Tag></>}
        </g>

        {Array.from({ length: N }, (_, i) => <circle key={i} data-rec r={2} className="nag-dot" style={{ opacity: 0 }} />)}
        <g data-head style={{ opacity: 0 }}><circle r={11} className="nag-head-halo" /><circle r={3.6} className="nag-head" /></g>
      </svg>
    </Scene>
  );
}
