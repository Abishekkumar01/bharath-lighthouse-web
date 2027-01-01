'use client';
import { useRef } from 'react';
import { Scene, Tag } from './Scene';
import { camera, cham, isPhone, draw, els, el, fade, pathLut, seg, setP, setStage, smooth, stageOf, useScrub, type Box, type Lut, type Shot } from './driver';

/* 07 · Rollout as a road: Institutionalise, then Demonstrate on three to five
   high-impact use cases (seven steps ticked off along the way), then Scale, where
   the road branches into reusable State building blocks. */

const ROAD = 'M 40 458 C 110 458, 128 382, 190 382 C 300 382, 366 262, 470 262 C 560 262, 584 162, 642 162';
const MS = [{ x: 190, y: 382 }, { x: 470, y: 262 }, { x: 642, y: 162 }];
const BR = [70, 118, 166, 214, 262];
const CUTS = [0.05, 0.3, 0.66];
const FULL: Box = [0, 0, 800, 520];
/* phones: each phase's stretch of road with its card; the second travels along the seven steps */
const SHOTS: Shot[] = [FULL, [-10, 196, 410, 310], [[-10, 196, 410, 310], [296, 208, 432, 322]], [376, 6, 440, 310]];
const DEMO = ['Discover', 'Master the data', 'Build the single source of truth', 'Annotate', 'Integrate', 'Deliver', 'Measure'];

export default function Rollout() {
  const ref = useRef<HTMLElement>(null);
  const geo = useRef<{ lut: Lut; f: number[] } | null>(null);

  useScrub(ref, (p, t) => {
    const root = ref.current; if (!root) return;
    const path = el<SVGPathElement>(root, '[data-road]'); if (!path) return;
    if (!geo.current) {
      const lut = pathLut(path, 500);
      const f = MS.map((n) => lut.near(n.x, n.y));
      geo.current = { lut, f };
      // place the seven demonstration ticks along the road, evenly between milestones 1 and 2
      els<SVGGElement>(root, '[data-tk]').forEach((g, i) => {
        const q = lut.at(f[0] + ((i + 1) / 8) * (f[1] - f[0]));
        g.setAttribute('transform', `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)})`);
      });
    }
    const { lut, f } = geo.current;
    setP(root, p);
    setStage(root, stageOf(p, CUTS));
    camera(root, p, t, FULL, CUTS, SHOTS);

    const reach = p < 0.3 ? f[0] * smooth(seg(p, 0.05, 0.28)) : p < 0.66 ? f[0] + (f[1] - f[0]) * seg(p, 0.3, 0.62) : f[1] + (1 - f[1]) * smooth(seg(p, 0.66, 0.8));
    path.style.strokeDashoffset = String(1 - reach);
    const hp = lut.at(reach);
    const head = el<SVGGElement>(root, '[data-head]');
    if (head) { head.setAttribute('transform', `translate(${hp.x.toFixed(1)} ${hp.y.toFixed(1)})`); head.style.opacity = reach > 0.003 && reach < 0.997 ? '1' : '0'; }

    els(root, '[data-ms]').forEach((g, i) => { fade(g, 0.25 + 0.75 * seg(reach, f[i] - 0.02, f[i])); (g as SVGGElement).dataset.on = reach >= f[i] - 0.002 ? '1' : '0'; });
    // phones follow the seven steps in close-up, so their checklist is on show from the start of the phase, not only at its end
    const early = isPhone() ? seg(p, 0.34, 0.4) : 0;
    els(root, '[data-card]').forEach((g, i) => fade(g, Math.max(i === 1 ? early : 0, seg(reach, f[i] - 0.03, f[i] + 0.01))));

    // the seven demonstration steps tick off along the road between the first two milestones
    els<SVGGElement>(root, '[data-tk]').forEach((g, i) => {
      const at = f[0] + ((i + 1) / 8) * (f[1] - f[0]);
      const on = reach >= at;
      g.style.opacity = String(0.25 + 0.75 * seg(reach, at - 0.03, at));
      g.dataset.on = on ? '1' : '0';
    });
    els<SVGGElement>(root, '[data-chk]').forEach((g, i) => { const at = f[0] + ((i + 1) / 8) * (f[1] - f[0]); g.dataset.on = reach >= at ? '1' : '0'; });

    // scale: the road branches into reusable State building blocks
    els(root, '[data-br]').forEach((e, i) => draw(e, seg(p, 0.8 + i * 0.015, 0.88 + i * 0.015)));
    els(root, '[data-blk]').forEach((e, i) => fade(e, seg(p, 0.86 + i * 0.015, 0.9 + i * 0.015)));
    els<SVGCircleElement>(root, '[data-flow]').forEach((c, i) => {
      const ph = (t * 0.4 + i * 0.2) % 1, y = BR[i % BR.length];
      const x = 642 + (770 - 642) * ph, yy = 162 + (y - 162) * smooth(ph);
      c.setAttribute('cx', x.toFixed(1)); c.setAttribute('cy', yy.toFixed(1));
      c.style.opacity = String(seg(p, 0.9, 0.94) * Math.sin(ph * Math.PI));
    });
  }, { live: true });

  return (
    <Scene ref={ref} id="rollout" n="11" eyebrow="Rollout" title="Institutionalise. Demonstrate. Scale." vh={210}
      intro="Adoption is phased, so value is proven before it is scaled."
      stepLabel="Phase"
      steps={[
        { title: 'Institutionalise', body: 'Set up a Neural AI Governance programme and Centre of Excellence, with State standards for architecture, data, integration, AI, annotation, security, model governance and auditability.' },
        { title: 'Demonstrate', body: 'Prove value on three to five high-impact use cases: discover, master the data, build the single source of truth, annotate, integrate, deliver, measure.' },
        { title: 'Scale', body: 'Turn proven components into reusable State building blocks and extend them to each new department, all linked through one State architecture.' },
      ]}>
      <svg viewBox="0 0 800 520" className="nag-svg" role="img" aria-label="A road from Institutionalise through seven demonstration steps to Scale, where it branches into reusable State building blocks">
        <path d={ROAD} className="nag-road-bed" />
        <path d={ROAD} className="nag-track" />
        <path data-road d={ROAD} pathLength={1} className="nag-flow" />

        {/* branches */}
        {BR.map((y, i) => <path key={y} data-br d={`M642 162 C 700 162, 712 ${y}, 768 ${y}`} pathLength={1} className="nag-wire nag-wire-draw" />)}
        {BR.map((y, i) => (
          <g key={y} data-blk style={{ opacity: 0 }}>
            <path d={cham(768, y - 9, 18, 18, 4)} className="nag-core" />
          </g>
        ))}
        {[0, 1, 2, 3, 4].map((i) => <circle key={i} data-flow r={2.3} className="nag-dot" style={{ opacity: 0 }} />)}
        <g data-blk style={{ opacity: 0 }}><Tag x={786} y={300} anchor="end" className="nag-t-xs nag-t-dim">State building blocks</Tag></g>

        {/* demonstration ticks on the road */}
        {DEMO.map((d, i) => (
          <g key={d} data-tk data-on="0" className="nag-tk" style={{ opacity: 0.25 }}>
            <circle r={7.5} className="nag-tk-c" />
            <text y={3.2} textAnchor="middle" className="nag-t nag-t-xxs">{i + 1}</text>
          </g>
        ))}

        {/* milestones */}
        {MS.map((m, i) => (
          <g key={i} data-ms data-on="0" className="nag-ms" style={{ opacity: 0.25 }}>
            <circle cx={m.x} cy={m.y} r={18} className="nag-ms-ring" />
            <circle cx={m.x} cy={m.y} r={6} className="nag-ms-dot" />
          </g>
        ))}

        {/* milestone cards */}
        <g data-card style={{ opacity: 0 }}>
          <line x1={190} y1={364} x2={190} y2={336} className="nag-wire-thin" />
          <path d={cham(40, 224, 262, 112, 12)} className="nag-panel" />
          <Tag x={58} y={250} className="nag-t-xs nag-t-ice">Phase 01</Tag>
          <Tag x={58} y={270} className="nag-t-ink">Institutionalise</Tag>
          {['Programme', 'Centre of Excellence', 'State standards'].map((c, i) => <g key={c}><circle cx={62} cy={292 + i * 15 - 3} r={2} className="nag-hub-dot" /><Tag x={72} y={292 + i * 15} className="nag-t-xs nag-t-dim nag-keep">{c}</Tag></g>)}
        </g>
        <g data-card style={{ opacity: 0 }}>
          <line x1={470} y1={280} x2={470} y2={300} className="nag-wire-thin" />
          <path d={cham(392, 300, 300, 196, 12)} className="nag-panel" />
          <Tag x={410} y={326} className="nag-t-xs nag-t-ice">Phase 02 · three to five use cases</Tag>
          <Tag x={410} y={346} className="nag-t-ink">Demonstrate</Tag>
          {DEMO.map((d, i) => (
            <g key={d} data-chk data-on="0" className="nag-chk">
              <path d={cham(410, 358 + i * 18, 11, 11, 2)} className="nag-chk-box" />
              <path d={`M412 ${364 + i * 18} l3 3 l5 -6`} className="nag-chk-tick" />
              <Tag x={430} y={367 + i * 18} className="nag-t-xs">{d}</Tag>
            </g>
          ))}
        </g>
        <g data-card style={{ opacity: 0 }}>
          <line x1={642} y1={144} x2={642} y2={130} className="nag-wire-thin" />
          <path d={cham(396, 30, 286, 100, 12)} className="nag-panel nag-panel-ice" />
          <Tag x={414} y={56} className="nag-t-xs nag-t-ice">Phase 03</Tag>
          <Tag x={414} y={76} className="nag-t-ink">Scale</Tag>
          <Tag x={414} y={96} className="nag-t-xs nag-t-dim">Reusable State building blocks</Tag>
          <Tag x={414} y={111} className="nag-t-xs nag-t-dim">Federated, department by department</Tag>
        </g>

        <g data-head style={{ opacity: 0 }}><circle r={11} className="nag-head-halo" /><circle r={3.6} className="nag-head" /></g>
      </svg>
    </Scene>
  );
}
