'use client';
import { useLayoutEffect, useRef } from 'react';
import { Scene, Tag } from './Scene';
import { cham, draw, els, el, fade, forget, pathLut, seg, setP, setStage, smooth, stageOf, usePhone, useScrub, type Lut } from './driver';

/* 07 · Rollout as a road: Institutionalise, then Demonstrate on three to five
   high-impact use cases (seven steps ticked off along the way), then Scale, where
   the road branches into reusable State building blocks. */

const CUTS = [0.05, 0.3, 0.66];
const DEMO = ['Discover', 'Master the data', 'Build the single source of truth', 'Annotate', 'Integrate', 'Deliver', 'Measure'];
const DEMO_SHORT = ['Discover', 'Master the data', 'One source of truth', 'Annotate', 'Integrate', 'Deliver', 'Measure'];

/* Two layouts of the same road. Wide screens: 800 units across, each phase with its full card.
   Phones: the road drawn again 560 units wide, steeper, with the first and last phases as short name cards above it
   and the seven-step checklist in the clear corner below, so the whole rollout is on show at once (no camera). */
type Card = { x: number; y: number; w: number; h: number; pin: [number, number, number] };
type Layout = { vb: string; road: string; ms: { x: number; y: number }[]; br: number[]; bx: number; c: [Card, Card, Card]; tick: number; row: number };
const D: Layout = {
  vb: '0 0 800 520', road: 'M 40 458 C 110 458, 128 382, 190 382 C 300 382, 366 262, 470 262 C 560 262, 584 162, 642 162',
  ms: [{ x: 190, y: 382 }, { x: 470, y: 262 }, { x: 642, y: 162 }], br: [70, 118, 166, 214, 262], bx: 768,
  c: [{ x: 40, y: 224, w: 262, h: 112, pin: [190, 364, 336] }, { x: 392, y: 300, w: 300, h: 196, pin: [470, 280, 300] }, { x: 396, y: 30, w: 286, h: 100, pin: [642, 144, 130] }],
  tick: 7.5, row: 18,
};
const M: Layout = {
  vb: '0 0 560 540', road: 'M 14 512 C 70 512, 66 440, 110 440 C 190 440, 200 290, 290 290 C 380 290, 350 120, 430 120',
  ms: [{ x: 110, y: 440 }, { x: 290, y: 290 }, { x: 430, y: 120 }], br: [52, 86, 120, 154, 188], bx: 528,
  c: [{ x: 12, y: 232, w: 216, h: 66, pin: [110, 422, 298] }, { x: 262, y: 330, w: 286, h: 204, pin: [290, 308, 330] }, { x: 238, y: 22, w: 206, h: 66, pin: [430, 102, 88] }],
  tick: 10.5, row: 21,
};

export default function Rollout() {
  const ref = useRef<HTMLElement>(null);
  const geo = useRef<{ lut: Lut; f: number[] } | null>(null);
  const phone = usePhone();
  const L = phone ? M : D;
  const live = useRef(L);
  useLayoutEffect(() => { live.current = L; geo.current = null; forget(ref.current); }, [L]);

  useScrub(ref, (p, t) => {
    const root = ref.current; if (!root) return;
    const path = el<SVGPathElement>(root, '[data-road]'); if (!path) return;
    const { ms: MS, br: BR, bx } = live.current, small = live.current === M;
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

    const reach = p < 0.3 ? f[0] * smooth(seg(p, 0.05, 0.28)) : p < 0.66 ? f[0] + (f[1] - f[0]) * seg(p, 0.3, 0.62) : f[1] + (1 - f[1]) * smooth(seg(p, 0.66, 0.8));
    path.style.strokeDashoffset = String(1 - reach);
    const hp = lut.at(reach);
    const head = el<SVGGElement>(root, '[data-head]');
    if (head) { head.setAttribute('transform', `translate(${hp.x.toFixed(1)} ${hp.y.toFixed(1)})`); head.style.opacity = reach > 0.003 && reach < 0.997 ? '1' : '0'; }

    els(root, '[data-ms]').forEach((g, i) => { fade(g, (small ? 0.5 : 0.25) + (small ? 0.5 : 0.75) * seg(reach, f[i] - 0.02, f[i])); (g as SVGGElement).dataset.on = reach >= f[i] - 0.002 ? '1' : '0'; });
    // phones: the first and last phases are named from the start (the whole road is the subject), and
    // the checklist is on show from the start of its phase, not only at its end, so each step is seen being ticked
    const early = small ? seg(p, 0.34, 0.4) : 0;
    els(root, '[data-card]').forEach((g, i) => fade(g, Math.max(i === 1 ? early : small ? 0.5 : 0, seg(reach, f[i] - 0.03, f[i] + 0.01))));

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
      const x = MS[2].x + (bx + 2 - MS[2].x) * ph, yy = MS[2].y + (y - MS[2].y) * smooth(ph);
      c.setAttribute('cx', x.toFixed(1)); c.setAttribute('cy', yy.toFixed(1));
      c.style.opacity = String(seg(p, 0.9, 0.94) * Math.sin(ph * Math.PI));
    });
  }, { live: true });

  const { road: ROAD, ms: MS, br: BR, bx, c: [C1, C2, C3] } = L;
  return (
    <Scene ref={ref} id="rollout" n="11" eyebrow="Rollout" title="Institutionalise. Demonstrate. Scale." vh={210}
      intro="Adoption is phased, so value is proven before it is scaled."
      stepLabel="Phase"
      steps={[
        { title: 'Institutionalise', body: 'Set up a Neural AI Governance programme and Centre of Excellence, with State standards for architecture, data, integration, AI, annotation, security, model governance and auditability.' },
        { title: 'Demonstrate', body: 'Prove value on three to five high-impact use cases: discover, master the data, build the single source of truth, annotate, integrate, deliver, measure.' },
        { title: 'Scale', body: 'Turn proven components into reusable State building blocks and extend them to each new department, all linked through one State architecture.' },
      ]}>
      <svg viewBox={L.vb} className={`nag-svg${phone ? ' nag-whole' : ''}`} role="img" aria-label="A road from Institutionalise through seven demonstration steps to Scale, where it branches into reusable State building blocks">
        <path d={ROAD} className="nag-road-bed" />
        <path d={ROAD} className="nag-track" />
        <path data-road d={ROAD} pathLength={1} className="nag-flow" />

        {/* branches */}
        {BR.map((y) => <path key={y} data-br d={`M${MS[2].x} ${MS[2].y} C ${MS[2].x + ((bx - MS[2].x) * 58) / 126} ${MS[2].y}, ${MS[2].x + ((bx - MS[2].x) * 70) / 126} ${y}, ${bx} ${y}`} pathLength={1} className="nag-wire nag-wire-draw" />)}
        {BR.map((y) => (
          <g key={y} data-blk style={{ opacity: 0 }}>
            <path d={cham(bx, y - 9, 18, 18, 4)} className="nag-core" />
          </g>
        ))}
        {[0, 1, 2, 3, 4].map((i) => <circle key={i} data-flow r={2.3} className="nag-dot" style={{ opacity: 0 }} />)}
        <g data-blk style={{ opacity: 0 }}>{!phone && <Tag x={786} y={300} anchor="end" className="nag-t-xs nag-t-dim">State building blocks</Tag>}</g>

        {/* demonstration ticks on the road */}
        {DEMO.map((d, i) => (
          <g key={d} data-tk data-on="0" className="nag-tk" style={{ opacity: 0.25 }}>
            <circle r={L.tick} className="nag-tk-c" />
            <text y={phone ? 4.4 : 3.2} textAnchor="middle" className="nag-t nag-t-xxs">{i + 1}</text>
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
          <line x1={C1.pin[0]} y1={C1.pin[1]} x2={C1.pin[0]} y2={C1.pin[2]} className="nag-wire-thin" />
          <path d={cham(C1.x, C1.y, C1.w, C1.h, 12)} className="nag-panel" />
          <Tag x={C1.x + 18} y={C1.y + 26} className="nag-t-xs nag-t-ice">Phase 01</Tag>
          <Tag x={C1.x + 18} y={C1.y + (phone ? 49 : 46)} className="nag-t-ink">Institutionalise</Tag>
          {!phone && ['Programme', 'Centre of Excellence', 'State standards'].map((c, i) => <g key={c}><circle cx={62} cy={292 + i * 15 - 3} r={2} className="nag-hub-dot" /><Tag x={72} y={292 + i * 15} className="nag-t-xs nag-t-dim nag-keep">{c}</Tag></g>)}
        </g>
        <g data-card style={{ opacity: 0 }}>
          <line x1={C2.pin[0]} y1={C2.pin[1]} x2={C2.pin[0]} y2={C2.pin[2]} className="nag-wire-thin" />
          <path d={cham(C2.x, C2.y, C2.w, C2.h, 12)} className="nag-panel" />
          <Tag x={C2.x + 18} y={C2.y + 26} className="nag-t-xs nag-t-ice">{phone ? 'Phase 02 · 3 to 5 use cases' : 'Phase 02 · three to five use cases'}</Tag>
          <Tag x={C2.x + 18} y={C2.y + (phone ? 49 : 46)} className="nag-t-ink">Demonstrate</Tag>
          {(phone ? DEMO_SHORT : DEMO).map((d, i) => (
            <g key={d} data-chk data-on="0" className="nag-chk">
              <path d={cham(C2.x + 18, C2.y + 58 + i * L.row, 11, 11, 2)} className="nag-chk-box" />
              <path d={`M${C2.x + 20} ${C2.y + 64 + i * L.row} l3 3 l5 -6`} className="nag-chk-tick" />
              <Tag x={C2.x + 38} y={C2.y + (phone ? 69 : 67) + i * L.row} className="nag-t-xs">{d}</Tag>
            </g>
          ))}
        </g>
        <g data-card style={{ opacity: 0 }}>
          <line x1={C3.pin[0]} y1={C3.pin[1]} x2={C3.pin[0]} y2={C3.pin[2]} className="nag-wire-thin" />
          <path d={cham(C3.x, C3.y, C3.w, C3.h, 12)} className="nag-panel nag-panel-ice" />
          <Tag x={C3.x + 18} y={C3.y + 26} className="nag-t-xs nag-t-ice">Phase 03</Tag>
          <Tag x={C3.x + 18} y={C3.y + (phone ? 49 : 46)} className="nag-t-ink">Scale</Tag>
          {!phone && <Tag x={414} y={96} className="nag-t-xs nag-t-dim">Reusable State building blocks</Tag>}
          {!phone && <Tag x={414} y={111} className="nag-t-xs nag-t-dim">Federated, department by department</Tag>}
        </g>

        <g data-head style={{ opacity: 0 }}><circle r={11} className="nag-head-halo" /><circle r={3.6} className="nag-head" /></g>
      </svg>
    </Scene>
  );
}
