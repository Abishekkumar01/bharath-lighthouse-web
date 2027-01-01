'use client';
import { useLayoutEffect, useRef } from 'react';
import { Scene, Tag } from './Scene';
import { cham, clamp, draw, els, el, fade, forget, pathLut, seg, setP, setStage, smooth, stageOf, usePhone, useScrub, useVisible, type Lut } from './driver';

/* 06 · AI assists. Officers decide. One question makes the whole journey:
   the officer asks, access is checked, the department's own sources are gathered,
   the model drafts, the officer reviews and approves, and every step is written
   to the audit trail as it happens. */

const LOG = [
  ['10:42:03', 'Question received', 'Question asked'],
  ['10:42:03', 'Access verified', 'Access verified'],
  ['10:42:05', 'Sources cited · 3', '3 sources cited'],
  ['10:42:08', 'Draft prepared', 'Draft prepared'],
  ['10:44:51', 'Approved by officer', 'Officer approved'],
  ['10:44:51', 'Record kept for audit', 'Kept for audit'],
];
// p at which the card is at each stop, and when it leaves
const AT = [0.08, 0.2, 0.34, 0.48, 0.62];
const GO = [0.12, 0.27, 0.41, 0.55];
const CUTS = [0.05, 0.2, 0.34, 0.48, 0.62, 0.8];

/* Two layouts of the same picture. Wide screens: four stops across 800 units, the review and the audit trail below.
   Phones: the same structure drawn again 560 units wide, so the whole journey is on show at once and its labels
   still read at 10px and up (no camera: the steps light the picture in place). */
type Layout = {
  vb: string; vw: number; route: string; cx: number[]; end: { x: number; y: number };
  card: { w: number; text: string[] };
  R: { x: number; y: number; w: number; h: number; btn: [number, number, number, number]; tick: [number, number, number]; chip: [number, number, number, number]; note: number };
  A: { x: number; y: number; w: number; h: number; tx: number; row: number; y0: number };
  base: number;
};
const D: Layout = {
  vb: '0 0 800 560', vw: 800, route: 'M 92 112 H 640 C 640 214, 300 196, 300 296', cx: [92, 262, 446, 640], end: { x: 300, y: 296 },
  card: { w: 144, text: ['Question', 'Access verified', 'Question + 3 sources', 'Draft · 3 sources', 'Draft · in review', 'Approved'] },
  R: { x: 110, y: 296, w: 380, h: 210, btn: [100, 12, 112, 28], tick: [310, 170, 26], chip: [54, 62, 18, 13], note: 234 },
  A: { x: 512, y: 296, w: 268, h: 210, tx: 94, row: 24, y0: 58 },
  base: 0.3,
};
const M: Layout = {
  vb: '0 0 560 492', vw: 560, route: 'M 70 112 H 490 C 490 204, 162 166, 162 240', cx: [70, 203, 346, 490], end: { x: 162, y: 240 },
  card: { w: 190, text: ['Question', 'Access verified', '+ 3 sources', 'Draft · 3 sources', 'In review', 'Approved'] },
  R: { x: 12, y: 240, w: 300, h: 214, btn: [84, 8, 104, 30], tick: [262, 168, 22], chip: [66, 74, 24, 17], note: 240 },
  A: { x: 322, y: 240, w: 226, h: 214, tx: 34, row: 27, y0: 64 },
  base: 0.5,
};
const DCX = [92, 262, 446, 640]; // where each stop is drawn; the layout moves it from there
const LABELS = [['Officer', 'asks'], ['Access', 'check'], ['Department', 'sources'], ['Department', 'model']];

export default function Trust() {
  const ref = useRef<HTMLElement>(null);
  const geo = useRef<{ lut: Lut; f: number[] } | null>(null);
  const phone = usePhone();
  const L = phone ? M : D;
  const live = useRef(L);
  useLayoutEffect(() => { live.current = L; geo.current = null; forget(ref.current); }, [L]);
  useVisible(ref);

  useScrub(ref, (p, t) => {
    const root = ref.current; if (!root) return;
    const path = el<SVGPathElement>(root, '[data-route]'); if (!path) return;
    const Lc = live.current;
    if (!geo.current) {
      const lut = pathLut(path, 500);
      geo.current = { lut, f: [...Lc.cx.map((x) => lut.near(x, 112)), lut.near(Lc.end.x, Lc.end.y)] };
    }
    const { lut, f } = geo.current;
    setP(root, p);
    const st = stageOf(p, CUTS);
    setStage(root, st);

    // where the card is on its journey
    let u = 0;
    for (let i = 0; i < GO.length; i++) if (p >= GO[i]) u = f[i] + (f[i + 1] - f[i]) * smooth(seg(p, GO[i], AT[i + 1]));
    path.style.strokeDashoffset = String(1 - u);
    const q = lut.at(u);
    const card = el<SVGGElement>(root, '[data-card]');
    if (card) {
      const k = seg(p, 0.05, 0.09), half = Lc.card.w / 2 + 6;
      card.setAttribute('transform', `translate(${clamp(q.x, half, Lc.vw - half).toFixed(1)} ${(q.y + 60).toFixed(1)})`);
      card.style.opacity = String(k * (1 - seg(p, 0.57, 0.61)));
      const txt = el<SVGTextElement>(card, 'text');
      const want = Lc.card.text[Math.max(0, Math.min(st, 4))];
      if (txt && txt.textContent !== want) txt.textContent = want;
    }

    // stations (on a phone the whole picture is the subject, so what has not been reached yet stays legible)
    const b = Lc.base;
    els(root, '[data-stop]').forEach((g, i) => fade(g, i === 0 && b > 0.3 ? 1 : b + (1 - b) * seg(p, AT[i] - 0.05, AT[i])));
    const scan = el<SVGLineElement>(root, '[data-scan]');
    if (scan) { const y = 82 + ((t * 0.9) % 1) * 60; scan.setAttribute('y1', y.toFixed(1)); scan.setAttribute('y2', y.toFixed(1)); scan.style.opacity = st === 1 ? '1' : '0'; }
    els(root, '[data-src]').forEach((e, i) => draw(e, seg(p, 0.34 + i * 0.015, 0.39 + i * 0.015) * (1 - seg(p, 0.46, 0.5))));
    fade(el(root, '[data-draft]'), st >= 3 ? 1 : 0);

    // the officer's review: draft lines arrive, then approval
    fade(el(root, '[data-review]'), b + (1 - b) * seg(p, 0.56, 0.62));
    els(root, '[data-dline]').forEach((e, i) => fade(e, seg(p, 0.62 + i * 0.012, 0.66 + i * 0.012)));
    const ap = seg(p, 0.68, 0.76);
    fade(el(root, '[data-press]'), ap > 0 ? 1 : 0);
    draw(el(root, '[data-tick]'), smooth(ap));
    draw(el(root, '[data-tickring]'), smooth(seg(p, 0.66, 0.74)));
    fade(el(root, '[data-decided]'), seg(p, 0.74, 0.79));

    // the audit trail writes itself as each step completes
    els(root, '[data-log]').forEach((r, i) => fade(r, i <= st ? 1 : 0));
    fade(el(root, '[data-logseal]'), seg(p, 0.84, 0.9));
  }, { live: true });

  const { R, A } = L;
  const mv = (i: number) => (L.cx[i] === DCX[i] ? undefined : `translate(${L.cx[i] - DCX[i]} 0)`);
  /** a stop's name: one line on wide screens, two short lines on a phone */
  const name = (i: number) => phone
    ? LABELS[i].map((w, k) => <Tag key={w} x={DCX[i]} y={38 + k * 18} anchor="middle" className="nag-t-ink">{w}</Tag>)
    : <Tag x={DCX[i]} y={44} anchor="middle" className="nag-t-ink">{LABELS[i].join(' ')}</Tag>;
  const by = R.y + 170 + (phone ? 2 : 0); // the buttons' top edge

  return (
    <Scene ref={ref} id="trust" n="08" eyebrow="Governance & trust" title="AI assists. Officers decide." vh={230}
      intro="Every response is explainable, auditable and reviewed by people. Here is one question, start to finish."
      steps={[
        { title: 'An officer asks', body: 'The question starts inside the officer’s own workspace.' },
        { title: 'Access is checked', body: 'Access follows each officer’s role, designation, jurisdiction and delegated powers.' },
        { title: 'Answered from department knowledge', body: 'Acts, rules, orders and records are gathered, so every answer comes with its sources.' },
        { title: 'The model drafts', body: 'The department’s own model prepares a draft. It assists; it does not decide.' },
        { title: 'The officer decides', body: 'The officer reads the draft and its sources, then approves or edits it. Nothing goes out without a human decision.' },
        { title: 'Everything is recorded', body: 'Each step is written to the audit trail, so a reviewer can later see who asked, what was cited and who approved.' },
      ]}>
      <svg viewBox={L.vb} className={`nag-svg${phone ? ' nag-whole' : ''}`} role="img" aria-label="A question travels from an officer through an access check, department sources and the model, returns as a draft for the officer to approve, and every step is logged">
        <path d={L.route} className="nag-track" />
        <path d={L.route} className="nag-tr-run" />
        <path data-route d={L.route} pathLength={1} className="nag-flow" />

        {/* officer */}
        <g data-stop transform={mv(0)}>
          <path d={cham(36, 70, 112, 84, 9)} className="nag-panel nag-panel-ice" />
          <circle cx={92} cy={112} r={30} className="nag-tr-halo nag-tr-halo-o" />
          <circle cx={92} cy={98} r={8} className="nag-person" />
          <path d="M76 126 C76 112, 108 112, 108 126" className="nag-person" />
          {name(0)}
        </g>
        {/* access check */}
        <g data-stop style={{ opacity: 0.3 }} transform={mv(1)}>
          <path d={cham(232, 72, 60, 80, 7)} className="nag-panel" />
          <line data-scan x1={238} x2={286} y1={82} y2={82} className="nag-scan" style={{ opacity: 0 }} />
          <path d="M252 100 h20 v18 h-20 z M256 100 v-6 a6 6 0 0 1 12 0 v6" className="nag-lock" />
          {name(1)}
          {!phone && <Tag x={262} y={59} anchor="middle" className="nag-t-xs nag-t-dim">role · jurisdiction</Tag>}
        </g>
        {/* department knowledge */}
        <g data-stop style={{ opacity: 0.3 }} transform={mv(2)}>
          {['Act', 'Rule', 'Order'].map((d, i) => (
            <g key={d} transform={`translate(${388 + i * 46} ${70 + (i % 2) * 10})`}>
              <path d="M0 0 H18 L24 6 V34 H0 Z" className="nag-doc" />
              <line x1={4} y1={12} x2={18} y2={12} className="nag-doc-l" /><line x1={4} y1={18} x2={18} y2={18} className="nag-doc-l" /><line x1={4} y1={24} x2={13} y2={24} className="nag-doc-l" />
              {!phone && <Tag x={12} y={52 - (i % 2) * 10} anchor="middle" className="nag-t-xs nag-t-ice">{d}</Tag>}
            </g>
          ))}
          {name(2)}
        </g>
        <g transform={mv(2)}>{[0, 1, 2].map((i) => <line key={i} data-src x1={400 + i * 46} y1={70 + (i % 2) * 10} x2={446} y2={62} pathLength={1} className="nag-wire-thin nag-wire-draw" />)}</g>
        {/* model */}
        <g data-stop style={{ opacity: 0.3 }} transform={mv(3)}>
          <circle cx={640} cy={112} r={34} className="nag-tr-halo" />
          <g className="nag-tr-spin">
            <rect x={622} y={94} width={36} height={36} transform="rotate(45 640 112)" className="nag-core" />
            <rect x={632} y={104} width={16} height={16} transform="rotate(45 640 112)" className="nag-core-in" />
          </g>
          {name(3)}
          <g data-draft style={{ opacity: 0 }}>{!phone && <Tag x={640} y={59} anchor="middle" className="nag-t-xs nag-t-ice">drafts · does not decide</Tag>}</g>
        </g>

        {/* officer review */}
        <g data-review style={{ opacity: 0.3 }}>
          <path d={cham(R.x, R.y, R.w, R.h, 14)} className="nag-panel nag-panel-ice" />
          <Tag x={R.x + 20} y={R.y + 26} className="nag-t-ice">Officer review</Tag>
          <Tag x={R.x + R.w - 20} y={R.y + 26} anchor="end" className="nag-t-xs nag-t-dim">draft with sources</Tag>
          <line x1={R.x + 18} y1={R.y + 38} x2={R.x + R.w - 18} y2={R.y + 38} className="nag-wire-thin" />
          {[[0, 300], [1, 250], [2, 320], [3, 190]].map(([i, w]) => <rect key={i} data-dline x={R.x + 20} y={R.y + 54 + i * 18} width={(w * (R.w - 60)) / 320} height={7} className="nag-cell" style={{ opacity: 0 }} />)}
          {['Act', 'Rule', 'Order'].map((s, i) => (
            <g key={s} data-dline style={{ opacity: 0 }}><path d={cham(R.x + 20 + i * R.chip[1], R.y + 132 - (R.chip[2] - 18), R.chip[0], R.chip[2], 4)} className="nag-chip" /><Tag x={R.x + 20 + i * R.chip[1] + R.chip[0] / 2} y={R.y + 132 - (R.chip[2] - 18) + R.chip[3]} anchor="middle" className="nag-t-xs nag-t-ice">{s}</Tag></g>
          ))}
          {/* decision buttons */}
          <g><path d={cham(R.x + 20, by, R.btn[0], R.btn[3], 6)} className="nag-btn" /><Tag x={R.x + 20 + R.btn[0] / 2} y={by + R.btn[3] / 2 + (phone ? 5 : 4)} anchor="middle" className={`nag-t-xs ${phone ? 'nag-t-ink' : 'nag-t-dim'}`}>Edit</Tag></g>
          <g><path d={cham(R.x + 20 + R.btn[0] + R.btn[1], by, R.btn[2], R.btn[3], 6)} className="nag-btn nag-btn-go" /><Tag x={R.x + 20 + R.btn[0] + R.btn[1] + R.btn[2] / 2} y={by + R.btn[3] / 2 + (phone ? 5 : 4)} anchor="middle" className="nag-t-xs nag-t-ink">Approve</Tag>
            <path data-press d={cham(R.x + 20 + R.btn[0] + R.btn[1], by, R.btn[2], R.btn[3], 6)} className="nag-btn-press" style={{ opacity: 0 }} /></g>
          <circle data-tickring cx={R.x + R.tick[0]} cy={R.y + R.tick[1]} r={R.tick[2]} pathLength={1} className="nag-tick-ring" transform={`rotate(-90 ${R.x + R.tick[0]} ${R.y + R.tick[1]})`} />
          <path data-tick d="M-13 0 L-4 10 L14 -11" transform={`translate(${R.x + R.tick[0]} ${R.y + R.tick[1]})`} pathLength={1} className="nag-tick" />
          <g data-decided style={{ opacity: 0 }}><Tag x={R.x + R.w / 2} y={R.y + R.note} anchor="middle" className="nag-t-ink">Approved by the officer</Tag><Tag x={R.x + R.w / 2} y={R.y + R.note + 17} anchor="middle" className="nag-t-xs nag-t-dim">Nothing goes out without a human decision</Tag></g>
        </g>

        {/* audit trail */}
        <g>
          <path d={cham(A.x, A.y, A.w, A.h, 14)} className="nag-panel" />
          <Tag x={A.x + 18} y={A.y + 26} className="nag-t-ice">Audit trail</Tag>
          <line x1={A.x + 16} y1={A.y + 38} x2={A.x + A.w - 16} y2={A.y + 38} className="nag-wire-thin" />
          {LOG.map(([tm, s, short], i) => (
            <g key={i} data-log style={{ opacity: 0 }}>
              <circle cx={A.x + 22} cy={A.y + A.y0 + i * A.row - 4} r={2.2} className="nag-hub-dot" />
              <Tag x={A.x + 32} y={A.y + A.y0 + i * A.row} className="nag-t-xs nag-t-dim">{tm}</Tag>
              <Tag x={A.x + A.tx} y={A.y + A.y0 + i * A.row} className="nag-t-xs nag-t-ink nag-log-t">{phone ? short : s}</Tag>
            </g>
          ))}
          <g data-logseal style={{ opacity: 0 }}><Tag x={A.x + A.w - 16} y={A.y + A.h - 10} anchor="end" className="nag-t-xs nag-t-dim">explainable · auditable</Tag></g>
        </g>

        <g data-card style={{ opacity: 0 }}>
          <path d={cham(-L.card.w / 2, -15, L.card.w, 30, 7)} className="nag-card" />
          <text x={0} y={5} textAnchor="middle" className="nag-t nag-t-xs nag-t-ink">Question</text>
        </g>
      </svg>
    </Scene>
  );
}
