'use client';
import { useRef } from 'react';
import { Scene, Tag } from './Scene';
import { camera, cham, draw, els, el, fade, pathLut, seg, setP, setStage, smooth, stageOf, useScrub, useVisible, type Box, type Lut, type Shot } from './driver';

/* 06 · AI assists. Officers decide. One question makes the whole journey:
   the officer asks, access is checked, the department's own sources are gathered,
   the model drafts, the officer reviews and approves, and every step is written
   to the audit trail as it happens. */

const ROUTE = 'M 92 112 H 640 C 640 214, 300 196, 300 296';
const STOPS = [{ x: 92, y: 112 }, { x: 262, y: 112 }, { x: 446, y: 112 }, { x: 640, y: 112 }, { x: 300, y: 296 }];
const LOG = [
  ['10:42:03', 'Question received'],
  ['10:42:03', 'Access verified'],
  ['10:42:05', 'Sources cited · 3'],
  ['10:42:08', 'Draft prepared'],
  ['10:44:51', 'Approved by officer'],
  ['10:44:51', 'Record kept for audit'],
];
const CARD = ['Question', 'Access verified', 'Question + 3 sources', 'Draft · 3 sources', 'Draft · in review', 'Approved'];
// p at which the card is at each stop, and when it leaves
const AT = [0.08, 0.2, 0.34, 0.48, 0.62];
const GO = [0.12, 0.27, 0.41, 0.55];
const CUTS = [0.05, 0.2, 0.34, 0.48, 0.62, 0.8];
const FULL: Box = [0, 0, 800, 560];
/* phones: the view follows the question from stop to stop, then down to the officer's review and across to the audit trail */
const SHOTS: Shot[] = [FULL, [-40, 6, 430, 340], [56, 6, 430, 340], [232, 6, 430, 340], [410, 6, 430, 340], [70, 256, 460, 320], [376, 262, 430, 290]];

export default function Trust() {
  const ref = useRef<HTMLElement>(null);
  const geo = useRef<{ lut: Lut; f: number[] } | null>(null);
  useVisible(ref);

  useScrub(ref, (p, t) => {
    const root = ref.current; if (!root) return;
    const path = el<SVGPathElement>(root, '[data-route]'); if (!path) return;
    if (!geo.current) {
      const lut = pathLut(path, 500);
      geo.current = { lut, f: STOPS.map((n) => lut.near(n.x, n.y)) };
    }
    const { lut, f } = geo.current;
    camera(root, p, t, FULL, CUTS, SHOTS);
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
      const k = seg(p, 0.05, 0.09);
      card.setAttribute('transform', `translate(${q.x.toFixed(1)} ${(q.y + 60).toFixed(1)})`);
      card.style.opacity = String(k * (1 - seg(p, 0.57, 0.61)));
      const txt = el<SVGTextElement>(card, 'text');
      const want = CARD[Math.max(0, Math.min(st, 4))];
      if (txt && txt.textContent !== want) txt.textContent = want;
    }

    // stations
    els(root, '[data-stop]').forEach((g, i) => fade(g, 0.3 + 0.7 * seg(p, AT[i] - 0.05, AT[i])));
    const scan = el<SVGLineElement>(root, '[data-scan]');
    if (scan) { const y = 82 + ((t * 0.9) % 1) * 60; scan.setAttribute('y1', y.toFixed(1)); scan.setAttribute('y2', y.toFixed(1)); scan.style.opacity = st === 1 ? '1' : '0'; }
    els(root, '[data-src]').forEach((e, i) => draw(e, seg(p, 0.34 + i * 0.015, 0.39 + i * 0.015) * (1 - seg(p, 0.46, 0.5))));
    fade(el(root, '[data-draft]'), st >= 3 ? 1 : 0);

    // the officer's review: draft lines arrive, then approval
    fade(el(root, '[data-review]'), 0.3 + 0.7 * seg(p, 0.56, 0.62));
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
      <svg viewBox="0 0 800 560" className="nag-svg" role="img" aria-label="A question travels from an officer through an access check, department sources and the model, returns as a draft for the officer to approve, and every step is logged">
        <path d={ROUTE} className="nag-track" />
        <path d={ROUTE} className="nag-tr-run" />
        <path data-route d={ROUTE} pathLength={1} className="nag-flow" />

        {/* officer */}
        <g data-stop>
          <path d={cham(36, 70, 112, 84, 9)} className="nag-panel nag-panel-ice" />
          <circle cx={92} cy={112} r={30} className="nag-tr-halo nag-tr-halo-o" />
          <circle cx={92} cy={98} r={8} className="nag-person" />
          <path d="M76 126 C76 112, 108 112, 108 126" className="nag-person" />
          <Tag x={92} y={44} anchor="middle" className="nag-t-ink">Officer asks</Tag>
        </g>
        {/* access check */}
        <g data-stop style={{ opacity: 0.3 }}>
          <path d={cham(232, 72, 60, 80, 7)} className="nag-panel" />
          <line data-scan x1={238} x2={286} y1={82} y2={82} className="nag-scan" style={{ opacity: 0 }} />
          <path d="M252 100 h20 v18 h-20 z M256 100 v-6 a6 6 0 0 1 12 0 v6" className="nag-lock" />
          <Tag x={262} y={44} anchor="middle" className="nag-t-ink">Access check</Tag>
          <Tag x={262} y={59} anchor="middle" className="nag-t-xs nag-t-dim">role · jurisdiction</Tag>
        </g>
        {/* department knowledge */}
        <g data-stop style={{ opacity: 0.3 }}>
          {['Act', 'Rule', 'Order'].map((d, i) => (
            <g key={d} transform={`translate(${388 + i * 46} ${70 + (i % 2) * 10})`}>
              <path d="M0 0 H18 L24 6 V34 H0 Z" className="nag-doc" />
              <line x1={4} y1={12} x2={18} y2={12} className="nag-doc-l" /><line x1={4} y1={18} x2={18} y2={18} className="nag-doc-l" /><line x1={4} y1={24} x2={13} y2={24} className="nag-doc-l" />
              <Tag x={12} y={52 - (i % 2) * 10} anchor="middle" className="nag-t-xs nag-t-ice">{d}</Tag>
            </g>
          ))}
          <Tag x={446} y={44} anchor="middle" className="nag-t-ink">Department sources</Tag>
        </g>
        {[0, 1, 2].map((i) => <line key={i} data-src x1={400 + i * 46} y1={70 + (i % 2) * 10} x2={446} y2={62} pathLength={1} className="nag-wire-thin nag-wire-draw" />)}
        {/* model */}
        <g data-stop style={{ opacity: 0.3 }}>
          <circle cx={640} cy={112} r={34} className="nag-tr-halo" />
          <g className="nag-tr-spin">
            <rect x={622} y={94} width={36} height={36} transform="rotate(45 640 112)" className="nag-core" />
            <rect x={632} y={104} width={16} height={16} transform="rotate(45 640 112)" className="nag-core-in" />
          </g>
          <Tag x={640} y={44} anchor="middle" className="nag-t-ink">Department model</Tag>
          <g data-draft style={{ opacity: 0 }}><Tag x={640} y={59} anchor="middle" className="nag-t-xs nag-t-ice">drafts · does not decide</Tag></g>
        </g>

        {/* officer review */}
        <g data-review style={{ opacity: 0.3 }}>
          <path d={cham(110, 296, 380, 210, 14)} className="nag-panel nag-panel-ice" />
          <Tag x={130} y={322} className="nag-t-ice">Officer review</Tag>
          <Tag x={470} y={322} anchor="end" className="nag-t-xs nag-t-dim">draft with sources</Tag>
          <line x1={128} y1={334} x2={472} y2={334} className="nag-wire-thin" />
          {[[0, 300], [1, 250], [2, 320], [3, 190]].map(([i, w]) => <rect key={i} data-dline x={130} y={350 + i * 18} width={w} height={7} className="nag-cell" style={{ opacity: 0 }} />)}
          {['Act', 'Rule', 'Order'].map((s, i) => (
            <g key={s} data-dline style={{ opacity: 0 }}><path d={cham(130 + i * 62, 428, 54, 18, 4)} className="nag-chip" /><Tag x={157 + i * 62} y={441} anchor="middle" className="nag-t-xs nag-t-ice">{s}</Tag></g>
          ))}
          {/* decision buttons */}
          <g><path d={cham(130, 466, 100, 28, 6)} className="nag-btn" /><Tag x={180} y={484} anchor="middle" className="nag-t-xs nag-t-dim">Edit</Tag></g>
          <g><path d={cham(242, 466, 112, 28, 6)} className="nag-btn nag-btn-go" /><Tag x={298} y={484} anchor="middle" className="nag-t-xs nag-t-ink">Approve</Tag>
            <path data-press d={cham(242, 466, 112, 28, 6)} className="nag-btn-press" style={{ opacity: 0 }} /></g>
          <circle data-tickring cx={420} cy={466} r={26} pathLength={1} className="nag-tick-ring" transform="rotate(-90 420 466)" />
          <path data-tick d="M407 466 L416 476 L434 455" pathLength={1} className="nag-tick" />
          <g data-decided style={{ opacity: 0 }}><Tag x={300} y={530} anchor="middle" className="nag-t-ink">Approved by the officer</Tag><Tag x={300} y={547} anchor="middle" className="nag-t-xs nag-t-dim">Nothing goes out without a human decision</Tag></g>
        </g>

        {/* audit trail */}
        <g>
          <path d={cham(512, 296, 268, 210, 14)} className="nag-panel" />
          <Tag x={530} y={322} className="nag-t-ice">Audit trail</Tag>
          <line x1={528} y1={334} x2={764} y2={334} className="nag-wire-thin" />
          {LOG.map(([tm, s], i) => (
            <g key={i} data-log style={{ opacity: 0 }}>
              <circle cx={534} cy={354 + i * 24 - 4} r={2.2} className="nag-hub-dot" />
              <Tag x={544} y={354 + i * 24} className="nag-t-xs nag-t-dim">{tm}</Tag>
              <Tag x={606} y={354 + i * 24} className="nag-t-xs nag-t-ink nag-log-t">{s}</Tag>
            </g>
          ))}
          <g data-logseal style={{ opacity: 0 }}><Tag x={764} y={496} anchor="end" className="nag-t-xs nag-t-dim">explainable · auditable</Tag></g>
        </g>

        <g data-card style={{ opacity: 0 }}>
          <path d={cham(-72, -15, 144, 30, 7)} className="nag-card" />
          <text x={0} y={5} textAnchor="middle" className="nag-t nag-t-xs nag-t-ink">Question</text>
        </g>
      </svg>
    </Scene>
  );
}
