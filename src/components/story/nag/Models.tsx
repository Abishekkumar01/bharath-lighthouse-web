'use client';
import { useRef } from 'react';
import { Scene, Tag } from './Scene';
import { useScrub, el, els, seg, smooth, setStage, stageOf, draw, fade, cham, camera, pathLut, type Box, type Lut, type Shot } from './driver';

/* 04 · How a department model is built (whitepaper p5):
   collect the department's documents → annotate them → structure a knowledge graph
   → train a small model on it → people validate, and it keeps improving. */

const DOCS = ['Act', 'Rule', 'Order', 'Circular', 'Scheme', 'File', 'Report', 'Legacy'];
const TAGS = ['classified', 'entities', 'dates', 'relations', 'metadata', 'tagged', 'entities', 'metadata'];
const DX = 92, DY0 = 96, DSTEP = 47;
const dy = (i: number) => DY0 + i * DSTEP;
const from = DOCS.map((_, i) => ({ x: -150 + ((i * 53) % 70), y: 60 + ((i * 137) % 400) }));
const CHIP_X = 130;
const chipW = (k: string) => k.length * 7 + 16;

// knowledge graph: hierarchy tree, roles, processes
const G = {
  h0: [392, 104], h1: [342, 162], h2: [442, 162],
  l1: [317, 222], l2: [367, 222], l3: [417, 222], l4: [467, 222],
  p1: [317, 318], p2: [367, 318], p3: [417, 318], p4: [467, 318],
} as const;
type NodeKey = keyof typeof G;
const TREE: [NodeKey, NodeKey][] = [['h0', 'h1'], ['h0', 'h2'], ['h1', 'l1'], ['h1', 'l2'], ['h2', 'l3'], ['h2', 'l4'], ['p1', 'p2'], ['p2', 'p3'], ['p3', 'p4']];
const LINKS: [NodeKey, NodeKey][] = [['l1', 'p1'], ['l2', 'p2'], ['l3', 'p3'], ['l4', 'p4']];
const DOC_TO: NodeKey[] = ['h0', 'l1', 'p2', 'h1', 'l3', 'p3', 'p1', 'l4'];
const NODE_KEYS = Object.keys(G) as NodeKey[];
const M = { x: 668, y: 270, s: 96 };
const LOOP = 'M 750 424 C 792 424, 792 270, 716 270';
const WIRE = 'M 482 270 H 620';
const CUTS = [0.04, 0.24, 0.44, 0.62, 0.8];
const FULL: Box = [0, 0, 800, 540];
/* phones: the documents, their tags, the graph, the model, then the officer's review, pulling back as the boundary closes */
const SHOTS: Shot[] = [FULL, [-30, 66, 450, 424], [-6, 66, 450, 424], [150, 46, 420, 370], [380, 110, 420, 320], [[420, 170, 400, 350], FULL]];

export default function Models() {
  const ref = useRef<HTMLElement>(null);
  const geo = useRef<{ wire: Lut; loop: Lut } | null>(null);

  useScrub(ref, (p, t) => {
    const root = ref.current; if (!root) return;
    const st = stageOf(p, CUTS);
    camera(root, p, t, FULL, CUTS, SHOTS);
    setStage(root, st);
    const wire = el<SVGPathElement>(root, '[data-mwire]');
    const loop = el<SVGPathElement>(root, '[data-loop]');
    if (!wire || !loop) return;
    if (!geo.current) geo.current = { wire: pathLut(wire, 8), loop: pathLut(loop, 120) };
    const lut = geo.current;

    // collect: documents arrive from outside and settle in a column
    els<SVGGElement>(root, '[data-doc]').forEach((g, i) => {
      const k = smooth(seg(p, 0.04 + i * 0.022, 0.15 + i * 0.022));
      const x = from[i].x + (DX - from[i].x) * k, y = from[i].y + (dy(i) - from[i].y) * k;
      g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      g.style.opacity = String(Math.min(1, k * 1.6));
    });

    // annotate: a scan passes down the column and leaves a tag on each document
    const sk = seg(p, 0.25, 0.42);
    const sy = DY0 - 14 + sk * (DSTEP * 8 + 4);
    const scan = el<SVGLineElement>(root, '[data-mscan]');
    if (scan) { scan.setAttribute('y1', sy.toFixed(1)); scan.setAttribute('y2', sy.toFixed(1)); scan.style.opacity = sk > 0 && sk < 1 ? '1' : '0'; }
    els(root, '[data-tag]').forEach((c, i) => fade(c, seg(sy, dy(i) - 4, dy(i) + 14)));

    // structure: the graph forms and every document is wired into it
    NODE_KEYS.forEach((_, i) => fade(el(root, `[data-gn="${i}"]`), seg(p, 0.44 + i * 0.008, 0.48 + i * 0.008)));
    els(root, '[data-ge]').forEach((e, i) => draw(e, seg(p, 0.46 + i * 0.006, 0.54 + i * 0.006)));
    els(root, '[data-gl]').forEach((e, i) => draw(e, seg(p, 0.52 + i * 0.01, 0.58 + i * 0.01)));
    els(root, '[data-dw]').forEach((e, i) => {
      draw(e, seg(p, 0.44 + i * 0.01, 0.54 + i * 0.01));
      e.style.opacity = String(1 - 0.6 * seg(p, 0.6, 0.66));
    });
    fade(el(root, '[data-glab]'), seg(p, 0.5, 0.56));

    // train: knowledge flows into the department model, its layers fill
    draw(wire, seg(p, 0.62, 0.66));
    fade(el(root, '[data-model]'), 0.25 + 0.75 * seg(p, 0.6, 0.66));
    els<SVGRectElement>(root, '[data-bar]').forEach((b, i) => b.setAttribute('width', (64 * smooth(seg(p, 0.64 + i * 0.022, 0.7 + i * 0.022))).toFixed(1)));
    fade(el(root, '[data-trained]'), seg(p, 0.76, 0.8));
    const flowOn = st >= 3 ? 1 : 0;
    els<SVGCircleElement>(root, '[data-mdot]').forEach((d, i) => {
      const u = (t * 0.55 + i / 3) % 1;
      const q = lut.wire.at(u);
      d.setAttribute('cx', q.x.toFixed(1)); d.setAttribute('cy', q.y.toFixed(1));
      d.style.opacity = String(flowOn * Math.sin(u * Math.PI));
    });

    // validate: answers go to an officer, each is checked, the loop closes
    draw(el(root, '[data-down]'), seg(p, 0.8, 0.83));
    fade(el(root, '[data-review]'), 0.2 + 0.8 * seg(p, 0.8, 0.84));
    els(root, '[data-row]').forEach((r, i) => fade(r, seg(p, 0.82 + i * 0.02, 0.85 + i * 0.02)));
    els(root, '[data-tick]').forEach((e, i) => draw(e, seg(p, 0.85 + i * 0.025, 0.88 + i * 0.025)));
    draw(loop, seg(p, 0.88, 0.93));
    const ld = el<SVGCircleElement>(root, '[data-ldot]');
    if (ld) {
      const q = lut.loop.at((t * 0.4) % 1);
      ld.setAttribute('cx', q.x.toFixed(1)); ld.setAttribute('cy', q.y.toFixed(1));
      ld.style.opacity = String(seg(p, 0.92, 0.95));
    }
    draw(el(root, '[data-mbound]'), seg(p, 0.86, 0.97));
    fade(el(root, '[data-mblab]'), seg(p, 0.93, 0.97));
  }, { live: true });

  return (
    <Scene ref={ref} id="models" n="04" eyebrow="Department models" title="Small models that know the department" vh={220}
      intro="Each department gets its own small language model, trained on its own Acts, rules, orders, files and decisions, and checked by people before officers rely on it."
      steps={[
        { k: 'Collect', title: 'Gather what the department knows', body: 'Acts, rules, policies, orders, schemes, files, reports and legacy records are brought together.' },
        { k: 'Annotate', title: 'Tag and classify', body: 'Documents are classified and tagged. Entities and relationships are extracted and metadata added.' },
        { k: 'Structure', title: 'Build the knowledge graph', body: 'The hierarchy is mapped, and each process is linked to the roles that own it.' },
        { k: 'Train', title: 'Fine-tune a small model', body: 'A custom small language model learns the department’s own knowledge and workflows.' },
        { k: 'Validate', title: 'People check it, it keeps improving', body: <>Officers review answers, accuracy is checked, and the model improves continuously. <em className="nag-em">Training and review happen inside the boundary.</em></> },
      ]}>
      <svg viewBox="0 0 800 540" className="nag-svg" role="img" aria-label="Department documents are collected, tagged, structured into a knowledge graph, used to train a small model, and checked by an officer">
        <rect data-mbound x={22} y={50} width={756} height={470} rx={14} pathLength={1} className="nag-bound" />
        <g data-mblab style={{ opacity: 0 }}><Tag x={40} y={40} className="nag-t-xs nag-t-ice">Sovereign boundary · no data leaves</Tag></g>

        {/* document → graph wires */}
        {DOCS.map((d, i) => {
          const sx = CHIP_X + chipW(TAGS[i]) + 4, sy = dy(i) + 13;
          const [nx, ny] = G[DOC_TO[i]];
          return <path key={d} data-dw d={`M ${sx} ${sy} C ${sx + 50} ${sy}, ${nx - 60} ${ny}, ${nx - 7} ${ny}`} pathLength={1} className="nag-wire-thin nag-wire-draw" />;
        })}

        {/* knowledge graph */}
        {TREE.map(([a, b]) => <line key={a + b} data-ge x1={G[a][0]} y1={G[a][1]} x2={G[b][0]} y2={G[b][1]} pathLength={1} className="nag-wire" />)}
        {LINKS.map(([a, b]) => <line key={a + b} data-gl x1={G[a][0]} y1={G[a][1]} x2={G[b][0]} y2={G[b][1]} pathLength={1} className="nag-wire nag-wire-soft" />)}
        {NODE_KEYS.map((k, i) => (
          <g key={k} data-gn={i} style={{ opacity: 0 }}>
            {k.startsWith('p')
              ? <path d={cham(G[k][0] - 8, G[k][1] - 8, 16, 16, 4)} className="nag-lnode" />
              : <circle cx={G[k][0]} cy={G[k][1]} r={k === 'h0' ? 8 : 6} className="nag-lnode" />}
          </g>
        ))}
        <g data-glab style={{ opacity: 0 }}>
          <Tag x={392} y={80} anchor="middle" className="nag-t-xs nag-t-dim">hierarchy · roles · powers</Tag>
          <Tag x={392} y={350} anchor="middle" className="nag-t-xs nag-t-dim">processes</Tag>
          <Tag x={392} y={384} anchor="middle" className="nag-t-ice">Knowledge graph</Tag>
        </g>

        {/* the department model */}
        <path d={WIRE} className="nag-track" />
        <path data-mwire d={WIRE} pathLength={1} className="nag-flow" />
        {[0, 1, 2].map((i) => <circle key={i} data-mdot r={3} className="nag-head" style={{ opacity: 0 }} />)}
        <g data-model style={{ opacity: 0.25 }}>
          <circle cx={M.x} cy={M.y} r={66} className="nag-halo" />
          <path d={cham(M.x - M.s / 2, M.y - M.s / 2, M.s, M.s, 14)} className="nag-core" />
          {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={M.x - 32} y={M.y - 30 + i * 13} width={64} height={6} className="nag-ring-bg" />)}
          {[0, 1, 2, 3, 4].map((i) => <rect key={i} data-bar x={M.x - 32} y={M.y - 30 + i * 13} width={0} height={6} className="nag-cell nag-cell-on" />)}
          <Tag x={M.x} y={M.y - 70} anchor="middle" className="nag-t-ink">Department model</Tag>
          <Tag x={M.x} y={M.y - 56} anchor="middle" className="nag-t-xs nag-t-dim">small language model</Tag>
        </g>
        <g data-trained style={{ opacity: 0 }}><Tag x={M.x} y={M.y + 70} anchor="middle" className="nag-t-xs nag-t-ice">trained on department knowledge</Tag></g>

        {/* validation by people */}
        <path data-down d={`M ${M.x} ${M.y + 78} V 370`} pathLength={1} className="nag-wire" />
        <g data-review style={{ opacity: 0.2 }}>
          <path d={cham(590, 370, 160, 112, 10)} className="nag-panel nag-panel-ice" />
          <circle cx={610} cy={390} r={5} className="nag-person" />
          <path d="M600 404 C600 396, 620 396, 620 404" className="nag-person" />
          <Tag x={630} y={396} className="nag-t-xs nag-t-ice">Officer review</Tag>
          {[0, 1, 2].map((i) => (
            <g key={i} data-row style={{ opacity: 0 }}>
              <rect x={604} y={418 + i * 20} width={[96, 80, 104][i]} height={6} className="nag-cell" />
            </g>
          ))}
          {[0, 1, 2].map((i) => <path key={i} data-tick d={`M ${722} ${421 + i * 20} l 4 4 l 8 -9`} pathLength={1} className="nag-tick nag-tick-sm" />)}
        </g>
        <path data-loop d={LOOP} pathLength={1} className="nag-wire nag-wire-soft" />
        <circle data-ldot r={3} className="nag-head" style={{ opacity: 0 }} />
        <Tag x={756} y={506} anchor="end" className="nag-t-xs nag-t-dim">accuracy checks · continuous improvement</Tag>

        {/* documents (drawn last so they pass over the wires) */}
        <line data-mscan x1={30} x2={240} y1={80} y2={80} className="nag-scan" style={{ opacity: 0 }} />
        {DOCS.map((d, i) => (
          <g key={d}>
            <g data-tag style={{ opacity: 0 }} transform={`translate(${CHIP_X} ${dy(i) + 2})`}>
              <path d={cham(0, 0, chipW(TAGS[i]), 22, 5)} className="nag-chip" />
              <Tag x={chipW(TAGS[i]) / 2} y={15} anchor="middle" className="nag-t-xs nag-t-ice">{TAGS[i]}</Tag>
            </g>
            <g data-doc style={{ opacity: 0 }} transform={`translate(${from[i].x} ${from[i].y})`}>
              <path d="M0 0 H16 L22 6 V28 H0 Z" className="nag-doc" />
              <line x1={4} y1={11} x2={16} y2={11} className="nag-doc-l" /><line x1={4} y1={17} x2={16} y2={17} className="nag-doc-l" />
              <Tag x={-10} y={19} anchor="end" className="nag-t-xs nag-t-ink">{d}</Tag>
            </g>
          </g>
        ))}
      </svg>
    </Scene>
  );
}
