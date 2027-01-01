'use client';
import { useRef, type CSSProperties, type ReactNode } from 'react';
import { useEnter, useRunWhileVisible } from './loop';

/* ==================================================================
   Hero diagrams made for each solution: what the department's work
   looks like, drawn as live wiring. Draws in once, then keeps
   running (flows, pulses) while the hero is on screen. SVG + CSS.
   ================================================================== */

export type HeroVizKind = 'state' | 'grid' | 'perimeter' | 'canal' | 'estate' | 'grievance';

const at = (s: number, extra?: CSSProperties) => ({ ['--d' as string]: `${s}s`, ...extra }) as CSSProperties;

function Wire({ p, d = 0, flow = true, slow, strong }: { p: string; d?: number; flow?: boolean; slow?: boolean; strong?: boolean }) {
  return (
    <>
      <path d={p} className="hv-base" />
      <path d={p} pathLength={1} className={`hv-draw${strong ? ' strong' : ''}`} style={at(d)} />
      {flow && <path d={p} className={`hv-flow${slow ? ' slow' : ''}`} style={at(d + 0.9)} />}
    </>
  );
}
function T({ x, y, children, ink, a = 'start', d = 0, s }: { x: number; y: number; children: ReactNode; ink?: boolean; a?: 'start' | 'middle' | 'end'; d?: number; s?: number }) {
  return <text x={x} y={y} textAnchor={a} className={`hv-t${ink ? ' ink' : ''}`} style={at(d, s ? { fontSize: s } : undefined)}>{children}</text>;
}
function Dia({ x, y, r = 6, d = 0, hot }: { x: number; y: number; r?: number; d?: number; hot?: boolean }) {
  return (
    <g className="hv-pop" style={at(d)}>
      {hot && <circle cx={x} cy={y} r={r * 2.4} className="hv-pulse" />}
      <rect x={x - r} y={y - r} width={r * 2} height={r * 2} transform={`rotate(45 ${x} ${y})`} className={`hv-node${hot ? ' hot' : ''}`} />
    </g>
  );
}
const cham = (cx: number, cy: number, w: number, h: number, c: number) => {
  const l = cx - w / 2, r = cx + w / 2, t = cy - h / 2, b = cy + h / 2;
  return `M${l + c},${t} H${r - c} L${r},${t + c} V${b - c} L${r - c},${b} H${l + c} L${l},${b - c} V${t + c} Z`;
};
const ring = (cx: number, cy: number, r: number) => `M${cx - r},${cy} a${r},${r} 0 1,1 ${2 * r},0 a${r},${r} 0 1,1 ${-2 * r},0`;

/* ---------------- Government: departments wired into one State brain */
function State() {
  const C = { x: 300, y: 262 }, R = 182;
  const deps = ['Energy', 'Agriculture', 'Health', 'Education', 'Urban', 'Finance', 'Citizen services'];
  const pts = deps.map((n, i) => { const a = (-90 + (i * 360) / deps.length) * (Math.PI / 180); return { n, a, x: C.x + Math.cos(a) * R, y: C.y + Math.sin(a) * R }; });
  return (
    <>
      <path id="hv-bnd" d={ring(C.x, C.y, 240)} fill="none" />
      <circle cx={C.x} cy={C.y} r={240} className="hv-orbit" />
      <text className="hv-t hv-ringtext" style={at(1.6)}><textPath href="#hv-bnd" startOffset="6%">GOVERNMENT-CONTROLLED · INDIA</textPath></text>
      <Wire p={ring(C.x, C.y, R)} d={0.2} slow />
      {pts.map((p, i) => <Wire key={p.n} p={`M${p.x.toFixed(1)},${p.y.toFixed(1)} L${(C.x + Math.cos(p.a) * 54).toFixed(1)},${(C.y + Math.sin(p.a) * 54).toFixed(1)}`} d={0.5 + i * 0.08} />)}
      <circle cx={C.x} cy={C.y} r={50} className="hv-pulse slow" />
      <rect x={C.x - 40} y={C.y - 40} width="80" height="80" transform={`rotate(45 ${C.x} ${C.y})`} className="hv-node core hv-pop" style={at(0.3)} />
      <rect x={C.x - 22} y={C.y - 22} width="44" height="44" className="hv-spin" style={{ transformOrigin: `${C.x}px ${C.y}px` }} />
      <T x={C.x} y={C.y + 4} a="middle" ink d={0.9} s={10}>STATE</T>
      {pts.map((p, i) => {
        const c = Math.cos(p.a), s = Math.sin(p.a);
        const a = c > 0.3 ? 'start' : c < -0.3 ? 'end' : 'middle';
        return (
          <g key={p.n}>
            <Dia x={p.x} y={p.y} r={6} d={0.6 + i * 0.08} hot={i === 6} />
            <T x={p.x + c * 18} y={p.y + s * 18 + (s > 0.5 ? 10 : s < -0.5 ? -4 : 4)} a={a} d={0.9 + i * 0.08}>{p.n.toUpperCase()}</T>
          </g>
        );
      })}
      <T x={300} y={548} a="middle" ink d={1.8}>SEVEN DEPARTMENTS · ONE STATE INTELLIGENCE BRAIN</T>
    </>
  );
}

/* ---------------- Energy: substation, feeders, transformers, homes */
function Grid() {
  const F = [120, 280, 440], DT = [262, 392, 522];
  return (
    <>
      <path d={cham(76, 280, 72, 104, 10)} className="hv-node core hv-pop" style={at(0)} />
      {[62, 76, 90].map((x) => <path key={x} d={`M${x},246 V314`} className="hv-bus" />)}
      <T x={76} y={214} a="middle" ink d={0.4}>SUBSTATION</T>
      {F.map((y, i) => (
        <g key={y}>
          <Wire p={`M112,280 H140 V${y} H572`} d={0.3 + i * 0.15} strong />
          <T x={152} y={y - 12} d={0.8 + i * 0.1}>{`FEEDER 0${i + 1}`}</T>
          {DT.map((x, k) => {
            const hot = i === 2 && k === 1;
            return (
              <g key={x}>
                <Wire p={`M${x},${y} V${y + 40}`} d={0.9 + i * 0.12 + k * 0.08} slow />
                <Dia x={x} y={y} r={6} d={0.8 + i * 0.12 + k * 0.08} hot={hot} />
                {[-16, 0, 16].map((o) => <rect key={o} x={x + o - 5} y={y + 44} width="10" height="10" className="hv-home" style={at(1.2 + i * 0.1 + k * 0.06 + (o + 16) / 200)} />)}
              </g>
            );
          })}
        </g>
      ))}
      {/* rooftop solar feeding back into feeder 01 */}
      <g className="hv-pop" style={at(1.3)}>
        <path d="M452,40 H500 L488,66 H440 Z" className="hv-solar" />
        <path d="M468,40 L456,66 M484,40 L472,66 M446,53 H494" className="hv-solar-l" />
      </g>
      <Wire p="M470,68 C470,92 392,92 392,114" d={1.4} />
      <T x={510} y={52} d={1.5}>SOLAR</T>
      <T x={510} y={64} d={1.5}>ROOFTOP</T>
      <T x={404} y={502} ink d={1.9}>ALERT · UNAUTHORISED LOAD</T>
      <T x={300} y={548} a="middle" ink d={1.8}>SUBSTATION · FEEDERS · TRANSFORMERS · HOMES</T>
    </>
  );
}

/* ---------------- Defence: air-gapped perimeter, no public path */
function Perimeter() {
  const logs = ['REQUEST LOGGED', 'ROLE CHECKED', 'SOURCE CITED', 'OUTBOUND HELD', 'ACCESS VERIFIED', 'ANSWER LOGGED'];
  return (
    <>
      <path d={cham(300, 262, 500, 440, 42)} pathLength={1} className="hv-draw edge" style={at(0)} />
      <path d={cham(300, 262, 352, 300, 30)} className="hv-base dashed" />
      <T x={70} y={34} ink d={0.6}>AIR-GAPPED PERIMETER</T>
      <path d={cham(300, 262, 132, 132, 16)} className="hv-node core hv-pop" style={at(0.4)} />
      <circle cx={300} cy={262} r={84} className="hv-pulse slow" />
      <T x={300} y={258} a="middle" ink d={1} s={10}>SOVEREIGN</T>
      <T x={300} y={272} a="middle" ink d={1} s={10}>MODEL</T>
      {[
        { x: 156, y: 150, n: 'DOCUMENTS', p: 'M162,156 C200,190 220,220 234,236' },
        { x: 156, y: 378, n: 'TEAMS', p: 'M162,372 C200,340 220,306 234,290' },
        { x: 300, y: 452, n: 'MISSION DATA', p: 'M300,446 V328' },
      ].map((s, i) => (
        <g key={s.n}>
          <Wire p={s.p} d={0.7 + i * 0.12} />
          <Dia x={s.x} y={s.y} r={6} d={0.6 + i * 0.12} />
          <T x={s.x} y={s.y + (i === 2 ? 26 : i === 0 ? -14 : 24)} a="middle" d={1 + i * 0.12}>{s.n}</T>
        </g>
      ))}
      <T x={196} y={204} d={1.4} s={9}>MASKED</T>
      {/* audit trail, written continuously */}
      <Wire p="M366,232 C396,200 408,170 418,160" d={1.2} />
      <g className="hv-pop" style={at(1.3)}>
        <path d={cham(468, 150, 100, 70, 8)} className="hv-node" />
        <clipPath id="hv-logclip"><rect x="422" y="122" width="92" height="56" /></clipPath>
        <g clipPath="url(#hv-logclip)"><g className="hv-ticker">
          {[...logs, ...logs].map((l, i) => <text key={i} x={428} y={136 + i * 12} className="hv-log">{l}</text>)}
        </g></g>
      </g>
      <T x={468} y={104} a="middle" ink d={1.4}>AUDIT LOG</T>
      {/* the public path that does not exist */}
      <path d="M550,300 H596" className="hv-cut" />
      <path d="M566,292 L580,308 M580,292 L566,308" className="hv-x hv-pop" style={at(1.6)} />
      <T x={596} y={330} a="end" d={1.7}>NO PUBLIC PATH</T>
      <g className="hv-pop" style={at(1.8)}>
        <rect x="282" y="506" width="36" height="16" rx="8" className="hv-switch" />
        <circle cx="309" cy="514" r="5" className="hv-knob" />
      </g>
      <T x={330} y={518} d={1.9}>KILL SWITCH</T>
    </>
  );
}

/* ---------------- Water: barrage, reservoir, canals, village tanks */
function Canal() {
  const tanks = [
    { x: 462, y: 352, p: 'M322,268 C376,282 404,330 456,348' },
    { x: 226, y: 452, p: 'M286,288 C300,356 262,400 230,444' },
    { x: 548, y: 448, p: 'M324,280 C404,306 470,416 542,444' },
    { x: 112, y: 404, p: 'M276,340 C230,360 170,372 118,400' },
    { x: 382, y: 482, p: 'M300,292 C330,370 352,430 378,476' },
  ];
  return (
    <>
      {[0, 1, 2, 3].map((k) => <path key={k} d={`M0,${150 + k * 110} C120,${120 + k * 110} 220,${190 + k * 110} 340,${150 + k * 110} S520,${120 + k * 110} 600,${160 + k * 110}`} className="hv-contour" />)}
      <path d="M44,68 H120" className="hv-dam" />
      {[56, 70, 84, 98, 112].map((x) => <path key={x} d={`M${x},60 V76`} className="hv-bus" />)}
      <T x={44} y={46} ink d={0.3}>BARRAGE</T>
      <Wire p="M82,76 C110,150 60,196 150,236 S228,260 224,262" d={0.3} strong />
      <ellipse cx={270} cy={264} rx={56} ry={30} className="hv-node core hv-pop" style={at(0.6)} />
      <ellipse cx={270} cy={264} rx={56} ry={30} className="hv-water" />
      <T x={270} y={222} a="middle" ink d={0.9}>RESERVOIR</T>
      {tanks.map((t, i) => (
        <g key={i}>
          <Wire p={t.p} d={0.9 + i * 0.12} />
          <g className="hv-pop" style={at(1.1 + i * 0.12)}>
            {i === 2 && <circle cx={t.x} cy={t.y} r={20} className="hv-pulse" />}
            <circle cx={t.x} cy={t.y} r={9} className={`hv-node${i === 2 ? ' hot' : ''}`} />
            <circle cx={t.x} cy={t.y} r={4} className="hv-tank" style={at(i * 0.5)} />
          </g>
        </g>
      ))}
      <T x={474} y={340} d={1.4}>VILLAGE TANK</T>
      <T x={548} y={478} a="middle" ink d={1.6}>ALERT</T>
      <Wire p="M318,248 L522,128" d={1.2} slow />
      <path d={cham(536, 120, 34, 26, 6)} className="hv-node hv-pop" style={at(1.4)} />
      <T x={414} y={164} d={1.5} s={9}>RISING MAIN</T>
      <T x={536} y={96} a="middle" d={1.5}>HILL TANK</T>
      <T x={300} y={548} a="middle" ink d={1.8}>BARRAGE · RESERVOIR · CANALS · VILLAGE TANKS</T>
    </>
  );
}

/* ---------------- Industry: estate plots, ledgers, one platform */
function Estate() {
  const plots: { x: number; y: number; k: number }[] = [];
  const order = [3, 9, 14, 0, 6, 12, 5, 15, 1, 10, 7, 2, 13, 4, 11, 8];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) plots.push({ x: 36 + c * 70, y: 104 + r * 62, k: order[r * 4 + c] });
  const outs = ['ACCOUNTS', 'PAYROLL', 'INVENTORY', '100+ REPORTS'];
  const ledger = ['JOURNAL · POSTED', 'BANK · RECONCILED', 'ALLOTMENT · RECORDED', 'PAYROLL · RUN', 'DEMAND · FORECAST', 'PAYMENT · CLEARED'];
  return (
    <>
      <T x={36} y={88} ink d={0.2}>INDUSTRIAL ESTATE · PLOTS</T>
      {plots.map((p, i) => <rect key={i} x={p.x} y={p.y} width="62" height="54" className="hv-plot hv-pop" style={at(0.2 + i * 0.03, { ['--k' as string]: `${p.k * 0.5}s` })} />)}
      {[131, 193, 255, 317].map((y, i) => <Wire key={y} p={`M318,${y} C350,${y} 352,262 384,262`} d={0.9 + i * 0.1} />)}
      <path d={cham(424, 262, 84, 96, 12)} className="hv-node core hv-pop" style={at(0.7)} />
      <circle cx={424} cy={262} r={62} className="hv-pulse slow" />
      <T x={424} y={258} a="middle" ink d={1.1} s={10}>ONE</T>
      <T x={424} y={272} a="middle" ink d={1.1} s={10}>PLATFORM</T>
      {outs.map((o, i) => {
        const y = 170 + i * 62;
        return (
          <g key={o}>
            <Wire p={`M466,262 C482,262 484,${y} 500,${y}`} d={1.2 + i * 0.1} />
            <Dia x={504} y={y} r={4} d={1.3 + i * 0.1} />
            <T x={516} y={y + 4} d={1.4 + i * 0.1} s={9.5}>{o}</T>
          </g>
        );
      })}
      <g className="hv-pop" style={at(1.5)}>
        <path d={cham(178, 442, 284, 70, 8)} className="hv-node" />
        <clipPath id="hv-ledclip"><rect x="44" y="412" width="268" height="60" /></clipPath>
        <g clipPath="url(#hv-ledclip)"><g className="hv-ticker">
          {[...ledger, ...ledger].map((l, i) => <text key={i} x={52} y={426 + i * 12} className="hv-log">{l}</text>)}
        </g></g>
      </g>
      <T x={36} y={498} d={1.6}>RECORDS · LIVE</T>
      <T x={300} y={548} a="middle" ink d={1.8}>PLOTS, ACCOUNTS AND PEOPLE IN ONE SYSTEM</T>
    </>
  );
}

/* ---------------- Citizen services: speak, understand, route, escalate, update */
function Grievance() {
  const ch = [{ n: 'WHATSAPP', y: 140 }, { n: 'WEB', y: 220 }, { n: 'APP', y: 300 }, { n: 'PHONE', y: 380 }];
  const L = [{ n: 'L1 OFFICER', y: 380 }, { n: 'L2', y: 270 }, { n: 'L3', y: 160 }];
  return (
    <>
      <T x={300} y={44} a="middle" ink d={0.2}>SPEAK · UNDERSTAND · ROUTE · ESCALATE · UPDATE</T>
      {ch.map((c, i) => (
        <g key={c.n}>
          <Dia x={150} y={c.y} r={6} d={0.3 + i * 0.08} />
          <T x={134} y={c.y + 4} a="end" d={0.5 + i * 0.08}>{c.n}</T>
          <Wire p={`M158,${c.y} C190,${c.y} 186,262 214,262`} d={0.5 + i * 0.08} />
        </g>
      ))}
      <g className="hv-pop" style={at(0.9)}>
        {Array.from({ length: 9 }, (_, i) => <rect key={i} x={218 + i * 7} y={244} width="3" height="36" className="hv-bar" style={at(i * 0.11)} />)}
      </g>
      <T x={250} y={312} a="middle" d={1}>EN · ಕನ್ನಡ</T>
      <Wire p="M284,262 H316" d={1} />
      <circle cx={350} cy={262} r={34} className="hv-node core hv-pop" style={at(1)} />
      <circle cx={350} cy={262} r={46} className="hv-orbit2" />
      <circle cx={350} cy={262} r={40} className="hv-pulse slow" />
      <T x={350} y={266} a="middle" ink d={1.2} s={9.5}>MODEL</T>
      <T x={350} y={320} a="middle" d={1.3}>UNDERSTAND</T>
      <Wire p="M384,262 C424,262 432,380 474,380" d={1.3} strong />
      <T x={414} y={350} d={1.5} s={9}>ROUTE</T>
      {L.map((l, i) => (
        <g key={l.n}>
          {i > 0 && <Wire p={`M480,${L[i - 1].y - 8} V${l.y + 8}`} d={1.6 + i * 0.15} slow />}
          <Dia x={480} y={l.y} r={7} d={1.5 + i * 0.15} hot={i === 0} />
          <T x={496} y={l.y + 4} ink={i === 0} d={1.6 + i * 0.15}>{l.n}</T>
        </g>
      ))}
      <T x={496} y={222} d={2} s={9}>ESCALATE</T>
      <Wire p="M476,392 C456,520 190,530 154,392" d={2} />
      <T x={330} y={500} a="middle" ink d={2.2}>STATUS · CALLBACK</T>
    </>
  );
}

const SCENES: Record<HeroVizKind, () => ReactNode> = { state: State, grid: Grid, perimeter: Perimeter, canal: Canal, estate: Estate, grievance: Grievance };

export default function HeroViz({ kind, className }: { kind: HeroVizKind; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEnter(ref, '0px');
  useRunWhileVisible(ref);
  const Scene = SCENES[kind];
  return (
    <div ref={ref} className={`hv ${className ?? ''}`} aria-hidden>
      <svg viewBox="0 0 600 560" className="h-full w-full overflow-visible">
        <Scene />
      </svg>
    </div>
  );
}
