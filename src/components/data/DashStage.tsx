import type { CSSProperties } from 'react';
import { cham } from './geo';

/* The AI Dashboards storyline diagram: from source systems to one trusted
   number, a live view that explains and predicts, an assigned follow-up,
   and the roll-up into the State view. data-s = the step that explains each part. */

const v = (o: Record<string, string | number>) => o as CSSProperties;
const PTS = [0.5, 0.55, 0.53, 0.58, 0.62, 0.6, 0.65, 0.68, 0.7, 0.52, 0.62, 0.66];
const FC = [0.69, 0.72, 0.74];
const X0 = 440, DX = 28, Y0 = 286, H = 120;
const px = (i: number) => X0 + i * DX;
const py = (val: number) => Y0 - val * H;
const LINE = PTS.map((val, i) => `${i ? 'L' : 'M'}${px(i)},${py(val).toFixed(1)}`).join(' ');
const last = PTS.length - 1;
const FLINE = `M${px(last)},${py(PTS[last]).toFixed(1)} ` + FC.map((val, i) => `L${px(last + 1 + i)},${py(val).toFixed(1)}`).join(' ');
const FBAND = `M${px(last)},${py(PTS[last]).toFixed(1)} ` + FC.map((val, i) => `L${px(last + 1 + i)},${py(val + 0.05 + i * 0.03).toFixed(1)}`).join(' ') + ' ' + FC.map((val, i) => `L${px(last + 1 + i)},${py(val - 0.05 - i * 0.03).toFixed(1)}`).reverse().join(' ') + ' Z';
const AX = px(9), AY = py(PTS[9]);

const RC = { x: 196, y: 482, r: 84 };
const DEPTS = ['Energy', 'Health', 'Agriculture', 'Education', 'Urban', 'Finance', 'Citizen services'];
const dept = (i: number) => { const a = (i / DEPTS.length) * Math.PI * 2; return { x: RC.x + Math.cos(a) * RC.r, y: RC.y + Math.sin(a) * RC.r, a }; };

export const DASH_FOCUS: [number, number, number, number][] = [
  [20, 30, 380, 320], [150, 60, 400, 320], [380, 20, 500, 300], [380, 140, 500, 280], [380, 20, 500, 300], [380, 300, 500, 220], [10, 340, 420, 260],
];

export default function DashStage() {
  return (
    <svg viewBox="0 0 900 600" className="dt-svg dt-stage-svg" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Source systems feed one trusted number; a live dashboard watches it, explains a dip in plain language, forecasts what comes next and assigns a follow-up; then every department connects into one State view.">
      <defs>
        <pattern id="dstg-dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="rgba(169,214,255,.09)" /></pattern>
        <linearGradient id="dstg-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="rgba(61,139,255,.25)" /><stop offset="1" stopColor="rgba(61,139,255,0)" /></linearGradient>
      </defs>
      <rect width="900" height="600" fill="url(#dstg-dots)" className="dt-dots" />

      {/* 01 connect sources */}
      <g data-s="0" className="dt-part">
        <text x={40} y={36} className="dt-tag">Existing systems · nothing replaced</text>
        {['ERP', 'MIS', 'Billing', 'GIS', 'e-Office'].map((l, i) => (
          <g key={l} className="dt-src st" style={v({ '--k': i })}>
            <path d={cham(40, 52 + i * 60, 120, 40, 7)} className="dt-vocab-box" />
            <circle cx={58} cy={72 + i * 60} r={3} className="dt-node-led" />
            <text x={72} y={76 + i * 60} className="dt-vocab-a">{l}</text>
            <path d={`M160,${72 + i * 60} C186,${72 + i * 60} 186,112 210,112`} pathLength={1} className="dt-st-wire" />
          </g>
        ))}
      </g>

      {/* 02 one trusted number */}
      <g data-s="1" className="dt-part">
        {[['Raw', 'as it arrives'], ['Cleaned', 'standardised, de-duplicated'], ['Trusted', 'validated, governed']].map(([a, b], i) => (
          <g key={a} className="dt-layer st" style={v({ '--k': i })}>
            <path d={cham(210, 92 + i * 60, 160, 40, 7)} className={`dt-layer-box l${i}`} />
            <text x={224} y={110 + i * 60} className="dt-vocab-a">{a}</text>
            <text x={224} y={125 + i * 60} className="dt-node-col">{b}</text>
            {i < 2 && <path d={`M290,${132 + i * 60} V${152 + i * 60}`} pathLength={1} className="dt-st-wire" />}
          </g>
        ))}
        <path d="M290,252 V280" pathLength={1} className="dt-st-wire" />
        <path d={cham(210, 280, 160, 52, 9)} className="dt-ssot" />
        <text x={290} y={302} textAnchor="middle" className="dt-tag ice">Single source</text>
        <text x={290} y={319} textAnchor="middle" className="dt-tag ice">of truth</text>
        <path d="M370,306 C388,306 384,270 400,270" pathLength={1} className="dt-st-wire" />
        <path d="M370,306 C388,306 384,270 400,270" pathLength={1} className="dt-st-flow" />
      </g>

      {/* 03 watch, live */}
      <g data-s="2" className="dt-part">
        <path d={cham(400, 40, 460, 262, 12)} className="dt-panel" />
        <text x={416} y={60} className="dt-tag">Energy · Revenue division</text>
        <circle cx={800} cy={56} r={3} className="dt-led-on dt-blink" />
        <text x={844} y={60} textAnchor="end" className="dt-tag ice">Live</text>
        {[['Collected', '92%'], ['Files pending', '1,284'], ['Service level', '96%']].map(([a, b], i) => (
          <g key={a} className="dt-kt st" style={v({ '--k': i })}>
            <path d={cham(416 + i * 148, 72, 132, 58, 7)} className="dt-tile" />
            <text x={430 + i * 148} y={92} className="dt-tag">{a}</text>
            <text x={430 + i * 148} y={120} className="dt-kpi sm">{b}</text>
          </g>
        ))}
        {[0.5, 0.65, 0.8].map((g) => <path key={g} d={`M430,${py(g).toFixed(1)} H846`} className="dt-grid" />)}
        <path d={`${LINE} L${px(last)},${Y0} L${X0},${Y0} Z`} fill="url(#dstg-area)" className="dt-area st" />
        <path d={LINE} pathLength={1} className="dt-line st" />
        <text x={430} y={152} className="dt-tag">Collections · 12 weeks</text>
      </g>

      {/* 04 explain */}
      <g data-s="3" className="dt-part">
        <circle cx={AX} cy={AY} r={4.5} className="dt-anom-c" />
        <circle cx={AX} cy={AY} r={11} className="dt-anom-r" />
        <circle cx={AX} cy={AY} r={11} className="dt-anom-r r2" />
        <path d={`M${AX},${AY + 11} V320`} pathLength={1} className="dt-st-wire" />
        <path d={cham(400, 320, 460, 86, 12)} className="dt-note" />
        <text x={416} y={341} className="dt-tag ice">AI note · what changed, and why</text>
        <text x={416} y={364} className="dt-note-1 st">Collections fell 8% in Division 4 this week.</text>
        <text x={416} y={386} className="dt-note-2 st">Two large accounts missed their due date. 2 source records.</text>
      </g>

      {/* 05 predict */}
      <g data-s="4" className="dt-part">
        <path d={FBAND} className="dt-fband st" />
        <path d={FLINE} pathLength={1} className="dt-fline st" />
        <g className="dt-risk st">
          <path d={cham(612, 136, 234, 24, 6)} className="dt-risk-box" />
          <text x={729} y={152} textAnchor="middle" className="dt-risk-t">Early warning · Division 7 may miss target</text>
        </g>
      </g>

      {/* 06 act */}
      <g data-s="5" className="dt-part">
        <path d="M630,406 V420" pathLength={1} className="dt-st-wire" />
        <path d={cham(400, 420, 460, 76, 12)} className="dt-panel" />
        <text x={416} y={441} className="dt-tag ice">Follow-up · tracked to closure</text>
        <text x={416} y={463} className="dt-res-l">Division 4 · assigned to the division officer · due Friday</text>
        {['Open', 'In progress', 'Closed'].map((l, i) => (
          <g key={l} className="dt-status st" style={v({ '--k': i })}>
            <path d={cham(416 + i * 112, 472, 100, 16, 4)} className="dt-status-box" />
            <text x={466 + i * 112} y={484} textAnchor="middle" className="dt-status-t">{l}</text>
            {i < 2 && <path d={`M${516 + i * 112},480 h12`} className="dt-ph-link" />}
          </g>
        ))}
      </g>

      {/* 07 roll up to the State */}
      <g data-s="6" className="dt-part">
        <path d={`M400,458 C340,458 ${dept(0).x + 40},${dept(0).y} ${dept(0).x + 8},${dept(0).y}`} pathLength={1} className="dt-st-wire" />
        <circle cx={RC.x} cy={RC.y} r={RC.r} className="dt-ring-orbit" />
        {DEPTS.map((d, i) => {
          const p = dept(i);
          const lx = RC.x + Math.cos(p.a) * (RC.r + 16), ly = RC.y + Math.sin(p.a) * (RC.r + 16);
          const anchor = Math.cos(p.a) > 0.3 ? 'start' : Math.cos(p.a) < -0.3 ? 'end' : 'middle';
          return (
            <g key={d} className="dt-dept st" style={v({ '--k': i })}>
              <path d={`M${RC.x},${RC.y} L${p.x.toFixed(1)},${p.y.toFixed(1)}`} pathLength={1} className="dt-st-wire thin" />
              <circle cx={p.x} cy={p.y} r={i === 0 ? 6 : 4.5} className={`dt-sat ${i === 0 ? 'me' : ''}`} />
              <text x={lx} y={ly + 4} textAnchor={anchor} className="dt-dept-t">{d}</text>
            </g>
          );
        })}
        <circle cx={RC.x} cy={RC.y} r={26} className="dt-core big" />
        <text x={RC.x} y={RC.y - 2} textAnchor="middle" className="dt-core-t">State</text>
        <text x={RC.x} y={RC.y + 11} textAnchor="middle" className="dt-core-t">view</text>
      </g>
    </svg>
  );
}
