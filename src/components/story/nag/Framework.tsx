'use client';
import { useLayoutEffect, useRef } from 'react';
import { Scene, Tag } from './Scene';
import { cham, draw, els, el, fade, forget, seg, setP, setStage, smooth, stageOf, usePhone, useScrub, useVisible } from './driver';

/* 02 · The framework: the same systems, untouched, in a row. An intelligence layer
   settles above them, wires down to each one (connect), a sovereign boundary closes
   around everything (govern), and answers, drafts and insight rise to officers
   (make intelligent). */

const SYS = ['ERP', 'MIS', 'GIS', 'e-Office', 'Billing', 'Portals', 'Apps'];
const LAYER_H = 66;
/* Two layouts of the same picture. Wide screens: the seven systems in one row, 800 units across.
   Phones: the picture drawn again 560 units wide with the systems in two staggered rows, so every name fits inside
   its own box at a readable size and the whole structure is on show at once (no camera). */
type Layout = {
  vb: string; vw: number; bw: number; sx: number[]; cx: number[]; ry: number[]; layerX: number; layerW: number; layerY: number;
  out: { k: string; x: number }[]; outY: number; bound: [number, number, number, number]; tagY: number; footY: [number, number]; topY: number;
};
const D: Layout = (() => {
  const bw = 92, gap = 14, x0 = (800 - (SYS.length * bw + (SYS.length - 1) * gap)) / 2;
  const sx = SYS.map((_, i) => x0 + i * (bw + gap));
  return { vb: '0 0 800 540', vw: 800, bw, sx, cx: sx.map((x) => x + bw / 2), ry: SYS.map(() => 418), layerX: x0 - 8, layerW: 800 - 2 * (x0 - 8), layerY: 214,
    out: [{ k: 'Answers', x: 190 }, { k: 'Drafts', x: 400 }, { k: 'Insight', x: 610 }], outY: 56, bound: [14, 136, 772, 382], tagY: 160, footY: [506, 506], topY: 36 };
})();
const M: Layout = (() => {
  const bw = 118, cx = SYS.map((_, i) => 70 + i * 70);
  return { vb: '0 0 560 530', vw: 560, bw, sx: cx.map((x) => x - bw / 2), cx, ry: SYS.map((_, i) => (i % 2 ? 386 : 310)), layerX: 12, layerW: 536, layerY: 182,
    out: [{ k: 'Answers', x: 100 }, { k: 'Drafts', x: 280 }, { k: 'Insight', x: 460 }], outY: 44, bound: [4, 112, 552, 412], tagY: 488, footY: [464, 510], topY: 24 };
})();
// small line glyphs for the three outputs: a reply, a page, a rising chart
const GLYPH = [
  'M-7 -5 H7 V3 H-1 L-5 7 V3 H-7 Z',
  'M-5 -7 H2 L6 -3 V7 H-5 Z M-2 -1 H3 M-2 2 H3',
  'M-7 6 H7 M-5 6 V1 M-1 6 V-3 M3 6 V-6',
];
const CUTS = [0.3, 0.5, 0.7];

export default function Framework() {
  const ref = useRef<HTMLElement>(null);
  const phone = usePhone();
  const L = phone ? M : D;
  const live = useRef(L);
  useLayoutEffect(() => { live.current = L; forget(ref.current); }, [L]);
  useVisible(ref);

  useScrub(ref, (p, t) => {
    const root = ref.current; if (!root) return;
    setP(root, p);
    const st = stageOf(p, CUTS);
    setStage(root, st);
    const { cx: CX, ry: RY, layerY: LAYER_Y, out: OUT, outY } = live.current;

    // systems are already there (they rise in as the scene arrives); the layer descends and settles
    const land = smooth(seg(p, 0.06, 0.28));
    const layer = el<SVGGElement>(root, '[data-layer]');
    if (layer) { layer.setAttribute('transform', `translate(0 ${((1 - land) * -150).toFixed(1)})`); layer.style.opacity = String(seg(p, 0.06, 0.16)); }

    // connect: wires drop to every system, the layer's nodes join up
    const sysG = els<SVGGElement>(root, '[data-sys]');
    els(root, '[data-wire]').forEach((w, i) => {
      const k = seg(p, 0.3 + i * 0.018, 0.4 + i * 0.018);
      draw(w, k);
      // each system lights up as its wire reaches it, and the wire starts to carry data
      const on = k >= 0.98 ? '1' : '0';
      const g = sysG[i]; if (g && g.dataset.on !== on) g.dataset.on = on;
      if ((w as SVGElement).dataset.on !== on) (w as SVGElement).dataset.on = on;
    });
    draw(el(root, '[data-spine]'), seg(p, 0.33, 0.47));
    els(root, '[data-lnode]').forEach((n, i) => fade(n, 0.35 + 0.65 * seg(p, 0.3 + i * 0.018, 0.36 + i * 0.018)));
    const up = els<SVGCircleElement>(root, '[data-up]');
    up.forEach((c, j) => {
      const i = j % SYS.length, k = Math.floor(j / SYS.length);
      const ph = (t * 0.55 + i * 0.13 + k * 0.5) % 1;
      c.setAttribute('cx', String(CX[i]));
      c.setAttribute('cy', (RY[i] - ph * (RY[i] - LAYER_Y - LAYER_H)).toFixed(1));
      c.style.opacity = String(seg(p, 0.42, 0.5) * Math.sin(ph * Math.PI));
    });

    // govern: the sovereign boundary draws around everything
    draw(el(root, '[data-bound]'), seg(p, 0.5, 0.64));
    els(root, '[data-gtag]').forEach((g, i) => fade(g, seg(p, 0.56 + i * 0.03, 0.62 + i * 0.03)));

    // make intelligent: the layer lights; answers, drafts and insight rise to officers
    fade(el(root, '[data-glow]'), smooth(seg(p, 0.7, 0.8)));
    const lit = p >= 0.72 ? '1' : '0';
    if (root.dataset.lit !== lit) root.dataset.lit = lit;
    els(root, '[data-outw]').forEach((w, i) => draw(w, seg(p, 0.72 + i * 0.03, 0.8 + i * 0.03)));
    els(root, '[data-out]').forEach((g, i) => fade(g, seg(p, 0.78 + i * 0.03, 0.84 + i * 0.03)));
    els<SVGCircleElement>(root, '[data-rise]').forEach((c, i) => {
      const ph = (t * 0.5 + i * 0.31) % 1, o = OUT[i % 3];
      c.setAttribute('cx', String(o.x));
      c.setAttribute('cy', (LAYER_Y - ph * (LAYER_Y - outY - 40)).toFixed(1));
      c.style.opacity = String(seg(p, 0.82, 0.88) * Math.sin(ph * Math.PI));
    });
    fade(el(root, '[data-keep]'), seg(p, 0.86, 0.94));
  }, { live: true });

  const { sx: SX, cx: CX, ry: RY, bw: BW, layerX: LAYER_X, layerW: LAYER_W, layerY: LAYER_Y, out: OUT, outY, bound: B } = L;
  return (
    <Scene ref={ref} id="framework" n="02" eyebrow="The framework" title="An intelligence layer, not another application" vh={220}
      intro="Neural AI Governance sits above existing systems. Custom-built small language models, trained on each department’s own Acts, rules, orders, files and decisions, form a layer of intelligence that knows each department’s context."
      stepLabel="Principle"
      steps={[
        { k: 'Connect', title: 'Do not replace existing systems', body: 'Existing IT investments keep running. The layer connects to each of them and gives officers one place for answers, drafts and insight.' },
        { k: 'Govern', title: 'Inside a sovereign boundary', body: 'Department models run on government-controlled infrastructure in India, with controlled access, full auditability and privacy by design.' },
        { k: 'Make intelligent', title: 'Shaped around how government works', body: 'Acts and rules, workflows, hierarchies, schemes, roles and permissions shape the answers. Government should not adapt to software.' },
      ]}>
      <svg viewBox={L.vb} className={`nag-svg${phone ? ' nag-whole' : ''}`} role="img" aria-label="An intelligence layer settles above seven existing systems and wires down to each one">
        <defs>
          <linearGradient id="fw-layer" x1="0" x2="1">
            <stop offset="0" stopColor="#1f5fff" stopOpacity=".05" /><stop offset=".5" stopColor="#3d8bff" stopOpacity=".32" /><stop offset="1" stopColor="#1f5fff" stopOpacity=".05" />
          </linearGradient>
          <linearGradient id="fw-sweep" x1="0" x2="1">
            <stop offset="0" stopColor="#a9d6ff" stopOpacity="0" /><stop offset=".5" stopColor="#d6ebff" stopOpacity=".28" /><stop offset="1" stopColor="#a9d6ff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="fw-panel" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1a2130" /><stop offset="1" stopColor="#0d1119" />
          </linearGradient>
          <clipPath id="fw-clip"><path d={cham(LAYER_X, LAYER_Y, LAYER_W, LAYER_H, 14)} /></clipPath>
        </defs>

        {/* sovereign boundary */}
        <path data-bound d={cham(B[0], B[1], B[2], B[3], 20)} pathLength={1} className="nag-bound" />
        <g data-gtag style={{ opacity: 0 }}><Tag x={B[0] + 20} y={L.tagY} className="nag-t-ice">Sovereign boundary · India</Tag></g>
        <g data-gtag style={{ opacity: 0 }}>{!phone && <Tag x={B[0] + B[2] - 20} y={L.tagY} anchor="end" className="nag-t-dim">Role-based access</Tag>}</g>
        <g data-gtag style={{ opacity: 0 }}><Tag x={phone ? B[0] + 20 : B[0] + B[2] - 20} y={L.footY[1]} anchor={phone ? 'start' : 'end'} className="nag-t-dim">Audit logs · privacy by design</Tag></g>

        {/* outputs to officers */}
        {OUT.map((o) => <line key={o.k} data-outw x1={o.x} y1={LAYER_Y} x2={o.x} y2={outY + 40} pathLength={1} className="nag-wire" />)}
        {OUT.map((o) => (
          <g key={o.k} data-out style={{ opacity: 0 }}>
            <path d={cham(o.x - 66, outY, 132, 40, 12)} className="nag-panel nag-panel-ice nag-fw-out" />
            <path d={GLYPH[OUT.indexOf(o)]} transform={`translate(${o.x - (phone ? 48 : 40)} ${outY + 20})`} className="nag-fw-glyph" />
            <Tag x={o.x + (phone ? 11 : 8)} y={outY + (phone ? 26 : 24)} anchor="middle" className="nag-t-ink">{o.k}</Tag>
          </g>
        ))}
        <g data-out style={{ opacity: 0 }}><Tag x={L.vw / 2} y={L.topY} anchor="middle" className="nag-t-dim">To officers, in their daily work</Tag></g>
        {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} data-rise r={2.6} className="nag-dot" style={{ opacity: 0 }} />)}

        {/* wires down to each system */}
        {CX.map((x, i) => (
          <g key={i}>
            <line data-wire x1={x} y1={LAYER_Y + LAYER_H} x2={x} y2={RY[i]} pathLength={1} className="nag-wire" />
            <line x1={x} y1={RY[i]} x2={x} y2={LAYER_Y + LAYER_H} className="nag-fw-data" style={{ ['--i' as string]: i }} />
          </g>
        ))}
        {CX.flatMap((_, i) => [0, 1].map((k) => <circle key={`${i}-${k}`} data-up r={2.3} className="nag-dot" style={{ opacity: 0 }} />))}

        {/* the intelligence layer */}
        <g data-layer style={{ opacity: 0 }}>
          <path d={cham(LAYER_X, LAYER_Y, LAYER_W, LAYER_H, 14)} className="nag-panel nag-layer" />
          <path data-glow d={cham(LAYER_X, LAYER_Y, LAYER_W, LAYER_H, 14)} fill="url(#fw-layer)" style={{ opacity: 0 }} />
          {/* once live, a slow band of light keeps moving along the layer */}
          <g clipPath="url(#fw-clip)"><rect x={LAYER_X - 220} y={LAYER_Y} width={220} height={LAYER_H} fill="url(#fw-sweep)" className="nag-fw-sweep" style={{ ['--fw-run' as string]: `${LAYER_W + 220}px` }} /></g>
          <Tag x={LAYER_X + 16} y={LAYER_Y + (phone ? 24 : 20)} className="nag-t-ice">Intelligence layer</Tag>
          {!phone && <Tag x={LAYER_X + LAYER_W - 16} y={LAYER_Y + 20} anchor="end" className="nag-t-dim">department models · rules · context</Tag>}
          <line data-spine x1={CX[0]} y1={LAYER_Y + 44} x2={CX[CX.length - 1]} y2={LAYER_Y + 44} pathLength={1} className="nag-wire" />
          {CX.map((x, i) => (
            <g key={i}>
              <circle cx={x} cy={LAYER_Y + 44} r={9} className="nag-fw-halo" style={{ ['--i' as string]: i }} />
              <circle data-lnode cx={x} cy={LAYER_Y + 44} r={5} className="nag-lnode" style={{ opacity: 0.35 }} />
            </g>
          ))}
        </g>

        {/* existing systems, untouched */}
        {SYS.map((s, i) => (
          <g key={s} data-sys data-on="0" className="nag-fw-sys">
            <g className="nag-pb-in" style={{ ['--i' as string]: i }}>
              <path d={cham(SX[i], RY[i], BW, 54, 11)} fill="url(#fw-panel)" className="nag-pb-panel nag-fw-sysp" />
              <circle cx={SX[i] + BW - 11} cy={RY[i] + 11} r={2.4} className="nag-fw-led" />
              <Tag x={CX[i]} y={RY[i] + 24} anchor="middle" className="nag-t-ink">{s}</Tag>
              <g transform={`translate(${CX[i] - 7} ${RY[i] + 31})`} className="nag-pb-db">
                <path d="M0 3 V13 A7 2.6 0 0 0 14 13 V3" /><path d="M0 8 A7 2.6 0 0 0 14 8" /><ellipse cx={7} cy={3} rx={7} ry={2.6} />
              </g>
            </g>
          </g>
        ))}
        <g data-keep style={{ opacity: 0 }}><Tag x={B[0] + 20} y={L.footY[0]} className="nag-t-dim">Existing systems keep running</Tag></g>
      </svg>
    </Scene>
  );
}
