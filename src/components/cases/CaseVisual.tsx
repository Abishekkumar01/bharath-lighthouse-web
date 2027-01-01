'use client';
/* Case-study vignettes: one small, live-looking scene per delivered system, drawn in SVG.
   Each shows what the system does for its users (a dashboard, an application tracker, an
   estate plan, a performance grid, a job match, a canal network), never a decorative map.
   Figures shown are only the ones published in content/cases.ts. Motion runs only on screen. */
import '@/styles/cases.css';
import { useEffect, useRef, useState, type ReactNode } from 'react';

function useOnScreen<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { el.dataset.on = e.isIntersecting ? '1' : '0'; }, { rootMargin: '80px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}

const T = ({ x, y, children, cls = 'csv-t', anchor }: { x: number; y: number; children: ReactNode; cls?: string; anchor?: 'start' | 'middle' | 'end' }) =>
  <text x={x} y={y} className={cls} textAnchor={anchor}>{children}</text>;

/* Every scene is drawn twice: the wide 320 × 180 plate, and a compact 240 × 190 plate with the
   same content re-set in larger type. cases.css shows the compact one wherever the frame is too
   narrow for the wide plate's labels to stay readable (phones, two-up tablet cards). */
type V = { c?: boolean };
const box = (c?: boolean) => ({ viewBox: c ? '0 0 240 190' : '0 0 320 180', className: `csv-svg ${c ? 'csv-c' : 'csv-w'}` });

/* ---------- BESCOM · one view of operations ---------- */
function Mis({ c }: V) {
  const tiles = [
    { l: 'Distribution', d: 'M0 26 C10 22 18 24 28 18 S46 10 58 14 76 8 92 10 108 4 120 6' },
    { l: 'Unauthorised load', d: 'M0 14 C12 18 22 10 34 16 S54 24 66 18 84 22 96 16 110 18 120 18' },
    { l: 'Streetlights', d: 'M0 20 C14 20 20 12 32 12 S52 18 64 14 82 8 96 12 108 10 120 8' },
    { l: 'Accidents', d: 'M0 10 C12 12 22 20 36 18 S58 22 70 24 88 20 100 24 110 22 120 22' },
  ];
  if (c) return (
    <svg {...box(c)}>
      <T x={12} y={22} cls="csv-h">Operations today</T>
      <g className="csv-live"><circle cx={203} cy={18} r={3} /><T x={210} y={21.5} cls="csv-t">Live</T></g>
      {tiles.map((t, i) => {
        const x = 12 + (i % 2) * 112, y = 32 + Math.floor(i / 2) * 60;
        return (
          <g key={t.l} transform={`translate(${x} ${y})`}>
            <rect width={104} height={54} rx={9} className="csv-tile" />
            <T x={9} y={17}>{t.l}</T>
            <g transform="translate(9 26) scale(.64)">
              <path d={t.d} className="csv-spark-area" />
              <path d={t.d} className="csv-spark" pathLength={1} style={{ animationDelay: `${i * 0.35}s` }} />
            </g>
            <circle cx={94.5} cy={37} r={2.6} className={i === 1 ? 'csv-dot-warn' : 'csv-dot'} />
          </g>
        );
      })}
      <g className="csv-toast">
        <rect x={37} y={153} width={191} height={28} rx={14} />
        <circle cx={52} cy={167} r={4} className="csv-dot-warn" />
        <T x={62} y={170.5} cls="csv-t csv-strong">Theft alert, sent to the section</T>
      </g>
    </svg>
  );
  return (
    <svg {...box()}>
      <T x={16} y={22} cls="csv-h">Operations today</T>
      <g className="csv-live"><circle cx={281} cy={18} r={3} /><T x={289} y={22} cls="csv-t">Live</T></g>
      {tiles.map((t, i) => {
        const x = 16 + (i % 2) * 148, y = 34 + Math.floor(i / 2) * 68;
        return (
          <g key={t.l} transform={`translate(${x} ${y})`}>
            <rect width={140} height={60} rx={10} className="csv-tile" />
            <T x={12} y={18}>{t.l}</T>
            <g transform="translate(10 26)">
              <path d={t.d} className="csv-spark-area" />
              <path d={t.d} className="csv-spark" pathLength={1} style={{ animationDelay: `${i * 0.35}s` }} />
            </g>
            <circle cx={126} cy={14} r={3} className={i === 1 ? 'csv-dot-warn' : 'csv-dot'} />
          </g>
        );
      })}
      <g className="csv-toast">
        <rect x={150} y={136} width={156} height={30} rx={15} />
        <circle cx={166} cy={151} r={4} className="csv-dot-warn" />
        <T x={178} y={155} cls="csv-t csv-strong">Theft alert, sent to the section</T>
      </g>
    </svg>
  );
}

/* ---------- BESCOM · solar rooftop applications ---------- */
function Solar({ c }: V) {
  const steps = ['Applied', 'Processed', 'Paid online', 'Approved'];
  // wide / compact geometry: house origin + scale, tracker x, first step y, step pitch, ping pill x + width
  const g = c ? { hx: 8, hy: 50, hs: 0.84, tx: 104, y0: 50, dy: 31, px: 78, pw: 46 } : { hx: 24, hy: 40, hs: 1, tx: 152, y0: 52, dy: 34, px: 98, pw: 54 };
  const y1 = g.y0 + g.dy * 3;
  return (
    <svg {...box(c)}>
      {/* a rooftop with panels, under a slow sun */}
      <g transform={`translate(${g.hx} ${g.hy}) scale(${g.hs})`}>
        <circle cx={30} cy={6} r={10} className="csv-sun" />
        <path d="M0 64 L44 34 L88 64" className="csv-roof" />
        <rect x={8} y={64} width={72} height={46} rx={3} className="csv-house" />
        <g transform="translate(22 41) skewY(-34)" className="csv-panels">
          {[0, 1, 2].map((col) => [0, 1].map((r) => <rect key={`${col}${r}`} x={col * 12} y={r * 9} width={10.5} height={7.5} rx={1} style={{ animationDelay: `${(col + r) * 0.25}s` }} />))}
        </g>
      </g>
      <T x={c ? 94 : 140} y={c ? 26 : 30} cls="csv-h">Application</T>
      <T x={c ? 12 : 24} y={c ? 176 : 170} cls="csv-t">Updates by SMS and email at every step</T>
      <line x1={g.tx} y1={g.y0} x2={g.tx} y2={y1} className="csv-track" />
      <line x1={g.tx} y1={g.y0} x2={g.tx} y2={y1} className="csv-track-fill" pathLength={1} />
      {steps.map((s, i) => (
        <g key={s} transform={`translate(${g.tx} ${g.y0 + i * g.dy})`} className="csv-step" style={{ animationDelay: `${i * 1.6}s` }}>
          <circle r={7} className="csv-step-o" />
          <circle r={3} className="csv-step-i" />
          <T x={c ? 15 : 18} y={c ? 3.5 : 4} cls="csv-t csv-strong">{s}</T>
          <g className="csv-ping"><rect x={g.px} y={-9} width={g.pw} height={18} rx={9} /><T x={g.px + g.pw / 2} y={c ? 3.5 : 4} cls="csv-t" anchor="middle">Update</T></g>
        </g>
      ))}
    </svg>
  );
}

/* ---------- KSSIDC · industrial estates and allotments ---------- */
function Estate({ c }: V) {
  // a fixed allotment order, so the plan fills like a ledger being worked through
  const order = [3, 12, 21, 5, 30, 14, 0, 26, 9, 33, 17, 7, 24, 1, 19, 28, 11, 35, 4, 22, 15, 31, 8, 25];
  if (c) {
    const cols = 7, rows = 5;
    return (
      <svg {...box(c)}>
        <T x={12} y={22} cls="csv-h">Industrial estate</T>
        <T x={12} y={37} cls="csv-t">6,000+ allotments managed digitally</T>
        <g transform="translate(12 46)">
          <rect width={216} height={120} rx={10} className="csv-tile" />
          <line x1={0} y1={51} x2={216} y2={51} className="csv-road" />
          <line x1={94} y1={0} x2={94} y2={120} className="csv-road" />
          {Array.from({ length: cols * rows }, (_, k) => {
            const col = k % cols, r = Math.floor(k / cols);
            const x = 9 + col * 28 + (col >= 3 ? 10 : 0), y = 8 + r * 21 + (r >= 2 ? 8 : 0);
            const at = order.indexOf(k);
            return <rect key={k} x={x} y={y} width={20} height={14} rx={2.5} className={at >= 0 ? 'csv-shed csv-shed-on' : 'csv-shed'} style={at >= 0 ? { animationDelay: `${at * 0.28}s` } : undefined} />;
          })}
        </g>
        <g transform="translate(12 182)">
          <rect width={8} height={8} rx={2} className="csv-key-on" y={-7.5} /><T x={13} y={0}>Allotted</T>
          <rect x={70} width={8} height={8} rx={2} className="csv-key" y={-7.5} /><T x={83} y={0}>Available</T>
        </g>
      </svg>
    );
  }
  const cols = 9, rows = 4;
  return (
    <svg {...box()}>
      <T x={16} y={22} cls="csv-h">Industrial estate</T>
      <T x={304} y={22} cls="csv-t" anchor="end">6,000+ allotments managed digitally</T>
      <g transform="translate(16 34)">
        <rect width={288} height={112} rx={10} className="csv-tile" />
        <line x1={0} y1={56} x2={288} y2={56} className="csv-road" />
        <line x1={144} y1={0} x2={144} y2={112} className="csv-road" />
        {Array.from({ length: cols * rows }, (_, k) => {
          const col = k % cols, r = Math.floor(k / cols);
          const x = 10 + col * 30 + (col >= 4 ? 8 : 0), y = 9 + r * 24 + (r >= 2 ? 8 : 0);
          const at = order.indexOf(k);
          return <rect key={k} x={x} y={y} width={22} height={14} rx={2.5} className={at >= 0 ? 'csv-shed csv-shed-on' : 'csv-shed'} style={at >= 0 ? { animationDelay: `${at * 0.28}s` } : undefined} />;
        })}
      </g>
      <g transform="translate(16 164)">
        <rect width={8} height={8} rx={2} className="csv-key-on" y={-7} /><T x={13} y={0}>Allotted</T>
        <rect x={68} width={8} height={8} rx={2} className="csv-key" y={-7} /><T x={81} y={0}>Available</T>
      </g>
    </svg>
  );
}

/* ---------- BESCOM · KPIs for 121 subdivisions ---------- */
function Kpi({ c }: V) {
  const n = 11;
  const lvl = (k: number) => { const v = Math.sin(k * 12.9898) * 43758.5453; return v - Math.floor(v); };
  const grid = (
    <>
      {Array.from({ length: n * n }, (_, k) => {
        const col = k % n, r = Math.floor(k / n), v = lvl(k);
        return <rect key={k} x={col * 12.6} y={r * 12.6} width={10.4} height={10.4} rx={2} className={v > 0.86 ? 'csv-kpi csv-kpi-low' : 'csv-kpi'} style={{ opacity: Math.round((0.18 + v * 0.7) * 100) / 100, animationDelay: `${(col + r) * 0.09}s` }} />;
      })}
      <rect x={5 * 12.6 - 2} y={3 * 12.6 - 2} width={14.4} height={14.4} rx={3.5} className="csv-kpi-ring" />
    </>
  );
  const rank = (w0: number) => [0.92, 0.81, 0.74, 0.62, 0.48].map((w, i) => (
    <g key={i} transform={`translate(${c ? 9 : 12} ${(c ? 33 : 32) + i * (c ? 14 : 14)})`}>
      <rect width={w0} height={6} rx={3} className="csv-bar-bg" />
      <rect width={w0 * w} height={6} rx={3} className="csv-bar" style={{ animationDelay: `${i * 0.18}s` }} />
    </g>
  ));
  if (c) return (
    <svg {...box(c)}>
      <T x={12} y={23} cls="csv-h">Subdivision performance</T>
      <T x={12} y={39} cls="csv-t">121 subdivisions · 17 parameters</T>
      <g transform="translate(12 54) scale(.76)">{grid}</g>
      <g transform="translate(124 54)">
        <rect width={104} height={105} rx={9} className="csv-tile" />
        <T x={8} y={20}>Ranking, this month</T>
        {rank(86)}
      </g>
    </svg>
  );
  return (
    <svg {...box()}>
      <T x={16} y={22} cls="csv-h">Subdivision performance</T>
      <T x={304} y={22} cls="csv-t" anchor="end">121 subdivisions · 17 parameters</T>
      <g transform="translate(16 32)">{grid}</g>
      <g transform="translate(166 40)">
        <rect width={138} height={104} rx={10} className="csv-tile" />
        <T x={12} y={20}>Ranking, this month</T>
        {rank(114)}
      </g>
    </svg>
  );
}

/* ---------- Ministry of MSME · msme.jobs ---------- */
function Jobs({ c }: V) {
  const people = [{ i: 'A', s: 'CNC operator' }, { i: 'R', s: 'Welder' }, { i: 'M', s: 'Accounts' }];
  if (c) return (
    <svg {...box(c)}>
      <T x={12} y={22} cls="csv-h">Verified candidates</T>
      {people.map((p, k) => (
        <g key={p.i} transform={`translate(12 ${31 + k * 26})`} className="csv-cand" style={{ animationDelay: `${k * 2}s` }}>
          <rect width={216} height={22} rx={8} className="csv-tile" />
          <circle cx={14} cy={11} r={7.5} className="csv-avatar" />
          <T x={14} y={14.3} cls="csv-t csv-strong" anchor="middle">{p.i}</T>
          <T x={29} y={14.3} cls="csv-t csv-strong">{p.s}</T>
          <g transform="translate(202 11)" className="csv-tick"><circle r={5.5} /><path d="M-2.4 0 L-.8 2 L2.8 -2" /></g>
        </g>
      ))}
      <g transform="translate(12 111)">
        <rect width={216} height={72} rx={11} className="csv-tile csv-tile-hi" />
        <T x={11} y={18} cls="csv-t">An MSME is hiring</T>
        <T x={11} y={35} cls="csv-h">CNC operator</T>
        <T x={11} y={50} cls="csv-t">Near the enterprise</T>
        <g className="csv-match"><rect x={124} y={13} width={81} height={24} rx={12} /><T x={164.5} y={28.5} cls="csv-t csv-strong" anchor="middle">Matched</T></g>
        <T x={11} y={64} cls="csv-t csv-dim">Alert by SMS and email</T>
      </g>
    </svg>
  );
  return (
    <svg {...box()}>
      <T x={16} y={22} cls="csv-h">Verified candidates</T>
      {people.map((p, k) => (
        <g key={p.i} transform={`translate(16 ${34 + k * 42})`} className="csv-cand" style={{ animationDelay: `${k * 2}s` }}>
          <rect width={150} height={34} rx={10} className="csv-tile" />
          <circle cx={18} cy={17} r={10} className="csv-avatar" />
          <T x={18} y={21} cls="csv-t csv-strong" anchor="middle">{p.i}</T>
          <T x={36} y={21} cls="csv-t csv-strong">{p.s}</T>
          <g transform="translate(130 17)" className="csv-tick"><circle r={7} /><path d="M-3 0 L-1 2.5 L3.5 -2.5" /></g>
        </g>
      ))}
      <g transform="translate(182 34)">
        <rect width={122} height={118} rx={12} className="csv-tile csv-tile-hi" />
        <T x={14} y={22} cls="csv-t">An MSME is hiring</T>
        <T x={14} y={42} cls="csv-h">CNC operator</T>
        <T x={14} y={60} cls="csv-t">Near the enterprise</T>
        <g className="csv-match"><rect x={14} y={74} width={94} height={22} rx={11} /><T x={61} y={89} cls="csv-t csv-strong" anchor="middle">Matched</T></g>
        <T x={14} y={110} cls="csv-t csv-dim">Alert by SMS and email</T>
      </g>
    </svg>
  );
}

/* ---------- CNNL · water from barrage to village tank ---------- */
function Canal({ c }: V) {
  const main = 'M18 46 C70 40 92 70 132 72 S196 58 222 86 S270 128 304 132';
  const branches = ['M96 64 C100 92 88 112 92 136', 'M150 70 C160 44 178 36 190 30', 'M200 74 C206 104 196 124 200 146', 'M250 108 C262 84 276 74 292 64'];
  const tanks: [number, number][] = [[92, 140], [194, 28], [200, 150], [296, 62], [304, 134]];
  const water = (
    <>
      <path d={main} className="csv-river" />
      <path d={main} className="csv-flow" />
      {branches.map((d, i) => <g key={i}><path d={d} className="csv-canal" /><path d={d} className="csv-flow csv-flow-s" style={{ animationDelay: `${0.4 + i * 0.5}s` }} /></g>)}
      <rect x={11} y={39} width={14} height={14} rx={3} className="csv-barrage" />
      <circle cx={132} cy={72} r={7} className="csv-res" />
      {tanks.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={4.5} className="csv-tank" style={{ animationDelay: `${1 + i * 0.6}s` }} />)}
    </>
  );
  if (c) return (
    <svg {...box(c)}>
      <T x={12} y={22} cls="csv-h">Water movement · live</T>
      <g transform="translate(3 30) scale(.73)">{water}</g>
      <T x={8} y={83}>Barrage</T>
      <T x={100} y={102} anchor="middle">Reservoir</T>
      <T x={228} y={157} anchor="end">Village tanks</T>
      <T x={12} y={177} cls="csv-t csv-strong">14 km of rising mains monitored</T>
    </svg>
  );
  return (
    <svg {...box()}>
      <T x={16} y={22} cls="csv-h">Water movement · live</T>
      {water}
      <T x={11} y={70}>Barrage</T>
      <T x={132} y={60} anchor="middle">Reservoir</T>
      <T x={224} y={172} cls="csv-t">Village tanks</T>
      <T x={16} y={172} cls="csv-t csv-strong">14 km of rising mains monitored</T>
    </svg>
  );
}

const VISUALS: Record<string, (p: V) => ReactNode> = {
  'utility-mis': Mis,
  'solar-rooftop': Solar,
  'msme-erp': Estate,
  'power-kpi': Kpi,
  'msme-job-portal': Jobs,
  'gis-project-tracking': Canal,
};

export default function CaseVisual({ slug, className = '' }: { slug: string; className?: string }) {
  const ref = useOnScreen<HTMLDivElement>();
  const V = VISUALS[slug];
  if (!V) return null;
  return <div ref={ref} className={`csv ${className}`} data-on="0" aria-hidden><V /><V c /></div>;
}

/** The case-studies hero: the delivered systems, one after another, each with its client. */
export function CaseReel({ items }: { items: { slug: string; client: string; title: string }[] }) {
  const ref = useOnScreen<HTMLDivElement>();
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => { if (ref.current?.dataset.on === '1' && !document.hidden) setI((k) => (k + 1) % items.length); }, 5200);
    return () => clearInterval(id);
  }, [items.length, ref]);
  return (
    <div ref={ref} className="csv-reel" data-on="0">
      <div className="csv-reel-stage">
        {items.map((it, k) => (
          <div key={it.slug} className="csv-reel-slide" data-show={k === i ? '1' : '0'}>
            <CaseVisual slug={it.slug} />
          </div>
        ))}
      </div>
      <div className="csv-reel-cap">
        <span className="csv-reel-client">{items[i].client}</span>
        <span className="csv-reel-title">{items[i].title}</span>
      </div>
      <div className="csv-reel-dots">{items.map((it, k) => <button key={it.slug} type="button" aria-label={`Show ${it.title}`} data-on={k === i ? '1' : '0'} onClick={() => setI(k)} />)}</div>
    </div>
  );
}
