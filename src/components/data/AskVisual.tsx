'use client';
import { useRef } from 'react';
import { useFrameWhileVisible } from '@/components/story/pages/loop';
import { cham, easeOut, fmtIN, graphemes, lenOf, win } from './geo';

/* ==================================================================
   NL to SQL, shown working (hero loop, ~11.5 s per question).
   1 an officer types a question in plain language
   2 the key words light and wire down to the department tables they
     mean; the joins between those tables light
   3 the control layer checks role, jurisdiction and limits
   4 the query the AI wrote appears, approved
   5 the answer assembles, with its source, scope and audit number
   Three questions loop: English, English, Kannada. Sample data only.
   ================================================================== */

type NodeId = 'grievances' | 'districts' | 'divisions' | 'applications' | 'demand' | 'collection';
const NW = 160, NH = 74;
const NODES: { id: NodeId; x: number; y: number; cols: [string, string] }[] = [
  { id: 'grievances', x: 40, y: 150, cols: ['id · status · age_days', 'district_id · officer_id'] },
  { id: 'districts', x: 240, y: 150, cols: ['district_id · name', 'zone · taluks'] },
  { id: 'divisions', x: 440, y: 150, cols: ['division_id · name', 'district_id · officer'] },
  { id: 'applications', x: 40, y: 262, cols: ['id · service · status', 'filed_on · district_id'] },
  { id: 'demand', x: 240, y: 262, cols: ['division_id · month', 'amount_due'] },
  { id: 'collection', x: 440, y: 262, cols: ['division_id · month', 'amount_paid'] },
];
const JOINS: { id: string; d: string }[] = [
  { id: 'j0', d: 'M200,187 H240' },
  { id: 'j1', d: 'M400,187 H440' },
  { id: 'j2', d: 'M200,299 C250,299 290,262 290,224' },
  { id: 'j3', d: 'M350,262 C350,243 490,243 490,224' },
  { id: 'j4', d: 'M560,262 V224' },
  { id: 'j5', d: 'M400,299 H440' },
];

type Result =
  | { kind: 'bars'; head: string; rows: [string, number][] }
  | { kind: 'table'; head: string; rows: [string, number][] }
  | { kind: 'big'; v: number; label: string; delta: string };
type Q = { words: string[]; keys: Record<number, NodeId>; lang: string; sub?: string; nodes: NodeId[]; joins: string[]; query: [string, string]; source: string; scope: string; result: Result };

const QS: Q[] = [
  {
    words: ['Grievances', 'pending', 'over', '30', 'days,', 'by', 'district?'],
    keys: { 1: 'grievances', 3: 'grievances', 6: 'districts' },
    lang: 'EN', nodes: ['grievances', 'districts'], joins: ['j0'],
    query: ['SELECT district, COUNT(*) FROM grievances', "WHERE status = 'open' AND age_days > 30 GROUP BY district"],
    source: 'Grievance register', scope: 'Officer’s own zone',
    result: { kind: 'bars', head: 'Open over 30 days', rows: [['North', 214], ['East', 168], ['South', 121], ['Central', 86]] },
  },
  {
    words: ['Which', 'divisions', 'collected', 'less', 'than', 'demand', 'this', 'month?'],
    keys: { 1: 'divisions', 2: 'collection', 5: 'demand' },
    lang: 'EN', nodes: ['divisions', 'collection', 'demand'], joins: ['j3', 'j4', 'j5'],
    query: ['SELECT division, paid / due AS collected FROM demand', 'JOIN collection USING (division_id, month) WHERE paid < due'],
    source: 'Demand and collection records', scope: 'Circle office',
    result: { kind: 'table', head: 'Collected of demand', rows: [['Division 4', 82], ['Division 7', 88], ['Division 2', 91]] },
  },
  {
    words: ['ಈ', 'ತಿಂಗಳು', 'ಎಷ್ಟು', 'ಅರ್ಜಿಗಳು', 'ಬಾಕಿ', 'ಇವೆ?'],
    keys: { 1: 'applications', 3: 'applications', 4: 'applications' },
    lang: 'ಕನ್ನಡ', sub: '“How many applications are pending this month?”', nodes: ['applications', 'districts'], joins: ['j2'],
    query: ['SELECT COUNT(*) FROM applications', "WHERE status = 'pending' AND filed_on >= month_start"],
    source: 'Service applications register', scope: 'District office',
    result: { kind: 'big', v: 1284, label: 'applications pending', delta: '▲ 6% on last month' },
  },
];

const T = 11.5; // seconds per question
const TX = 102, TY = 81; // question text origin
const PHASES = ['Ask', 'Map', 'Check', 'Query', 'Answer'];

/** wire from a word in the question bar down to the table it refers to */
function route(wx: number, n: { x: number; y: number }) {
  const cx = n.x + NW / 2;
  if (n.y < 200) return `M${wx.toFixed(1)},104 C${wx.toFixed(1)},128 ${cx},124 ${cx},150`;
  const side = n.x < 100 ? 26 : n.x > 400 ? 614 : 220;
  const ex = n.x < 100 ? 40 : n.x > 400 ? 600 : 240;
  return `M${wx.toFixed(1)},104 C${wx.toFixed(1)},124 ${side},116 ${side},140 V285 Q${side},299 ${ex},299`;
}

type Els = {
  dyn: SVGGElement; caret: SVGRectElement; lang: SVGTextElement; sub: SVGTextElement;
  texts: SVGTextElement[]; spans: SVGTSpanElement[][]; ul: (SVGRectElement | null)[][]; wires: (SVGPathElement | null)[][];
  nodes: Record<string, SVGGElement>; joins: Record<string, SVGPathElement>; pulses: Record<string, SVGCircleElement>;
  trunk: SVGPathElement; gates: SVGGElement[]; qq: SVGTextElement[][]; approved: SVGGElement;
  res: SVGGElement[]; bars: (SVGRectElement | null)[][]; vals: (SVGTextElement | null)[][]; big: (SVGTextElement | null)[];
  info: SVGGElement; src: SVGTextElement; scope: SVGTextElement; audit: SVGTextElement; ph: SVGTextElement[];
};
type Run = { q: number; cyc: number; glyphs: string[][]; start: number[]; total: number; typed: number[]; keyAt: Record<number, number>; keyGeo: Record<number, { x: number; w: number }>; nodeAt: Record<string, number>; qTyped: number; phase: number; big: number };

export default function AskVisual() {
  const box = useRef<HTMLDivElement>(null);
  const S = useRef<{ t0: number; els: Els | null; run: Run | null }>({ t0: 0, els: null, run: null });

  useFrameWhileVisible(box, (now) => {
    const root = box.current; if (!root) return;
    const s = S.current;
    if (!s.els) {
      const q1 = <E extends Element>(sel: string) => root.querySelector(sel) as E;
      const qa = <E extends Element>(sel: string) => Array.from(root.querySelectorAll(sel)) as E[];
      s.els = {
        dyn: q1('[data-dyn]'), caret: q1('[data-caret]'), lang: q1('[data-lang]'), sub: q1('[data-sub]'),
        texts: QS.map((_, q) => q1(`[data-qtext="${q}"]`)),
        spans: QS.map((_, q) => qa(`[data-qtext="${q}"] tspan`)),
        ul: QS.map((Q, q) => Q.words.map((__, i) => root.querySelector(`[data-ul="${q}-${i}"]`) as SVGRectElement | null)),
        wires: QS.map((Q, q) => Q.words.map((__, i) => root.querySelector(`[data-wire="${q}-${i}"]`) as SVGPathElement | null)),
        nodes: Object.fromEntries(NODES.map((n) => [n.id, q1(`[data-node="${n.id}"]`)])),
        joins: Object.fromEntries(JOINS.map((j) => [j.id, q1(`[data-join="${j.id}"]`)])),
        pulses: Object.fromEntries(JOINS.map((j) => [j.id, q1(`[data-jp="${j.id}"]`)])),
        trunk: q1('[data-trunk]'), gates: qa('[data-gate]'),
        qq: QS.map((_, q) => [q1(`[data-qq="${q}-0"]`), q1(`[data-qq="${q}-1"]`)]),
        approved: q1('[data-approved]'),
        res: QS.map((_, q) => q1(`[data-res="${q}"]`)),
        bars: QS.map((Q, q) => (Q.result.kind === 'big' ? [] : Q.result.rows.map((__, i) => root.querySelector(`[data-bar="${q}-${i}"]`) as SVGRectElement | null))),
        vals: QS.map((Q, q) => (Q.result.kind === 'big' ? [] : Q.result.rows.map((__, i) => root.querySelector(`[data-val="${q}-${i}"]`) as SVGTextElement | null))),
        big: QS.map((_, q) => root.querySelector(`[data-big="${q}"]`) as SVGTextElement | null),
        info: q1('[data-info]'), src: q1('[data-src]'), scope: q1('[data-scope]'), audit: q1('[data-audit]'),
        ph: qa('[data-ph]'),
      };
      s.t0 = now;
    }
    const E = s.els;
    const el = (now - s.t0) / 1000;
    const cyc = Math.floor(el / T), q = cyc % QS.length, t = el - cyc * T;
    const Q = QS[q];

    // ---- a new question: reset everything dynamic ----
    if (!s.run || s.run.q !== q || s.run.cyc !== cyc) {
      const glyphs = Q.words.map((w, i) => graphemes(i < Q.words.length - 1 ? `${w} ` : w));
      const start: number[] = []; let total = 0;
      glyphs.forEach((g) => { start.push(total); total += g.length; });
      s.run = { q, cyc, glyphs, start, total, typed: Q.words.map(() => -1), keyAt: {}, keyGeo: {}, nodeAt: {}, qTyped: -1, phase: -1, big: -1 };
      E.texts.forEach((tx, k) => tx.style.display = k === q ? '' : 'none');
      E.res.forEach((g, k) => g.style.display = k === q ? '' : 'none');
      E.lang.textContent = Q.lang;
      E.sub.textContent = Q.sub ?? ''; E.sub.style.opacity = '0';
      E.ul.forEach((row) => row.forEach((r) => r?.setAttribute('width', '0')));
      E.wires.forEach((row) => row.forEach((w) => { if (w) { w.style.strokeDashoffset = '1'; w.style.opacity = '0'; } }));
      Object.values(E.nodes).forEach((n) => n.classList.remove('on'));
      Object.values(E.joins).forEach((j) => j.style.strokeDashoffset = '1');
      Object.values(E.pulses).forEach((p) => p.style.opacity = '0');
      E.gates.forEach((g) => g.classList.remove('on'));
      E.qq.forEach((row) => row.forEach((x) => x.textContent = ''));
      E.approved.classList.remove('on');
      E.bars[q].forEach((b) => b?.setAttribute('width', '0'));
      E.vals[q].forEach((v) => { if (v) v.textContent = ''; });
      E.info.style.opacity = '0';
      E.src.textContent = Q.source; E.scope.textContent = Q.scope; E.audit.textContent = `Recorded · Q-${2291 + cyc}`;
    }
    const R = s.run;

    // ---- fade in / out ----
    E.dyn.style.opacity = (t < 0.35 ? t / 0.35 : t > 10.7 ? Math.max(0, 1 - (t - 10.7) / 0.7) : 1).toFixed(3);

    // ---- 1 typing ----
    const k = Math.floor(win(t, 0.45, 2.6) * R.total + 0.0001);
    R.glyphs.forEach((g, i) => {
      const n = Math.max(0, Math.min(g.length, k - R.start[i]));
      if (n !== R.typed[i]) { R.typed[i] = n; E.spans[q][i].textContent = g.slice(0, n).join(''); }
      // a key word is complete: measure it once, then wire it down to its table
      if (Q.keys[i] && n === g.length && R.keyAt[i] === undefined) {
        const bb = E.spans[q][i].getBBox();
        const wTrim = Q.words[i].length / (Q.words[i].length + (i < Q.words.length - 1 ? 1 : 0));
        R.keyAt[i] = Math.max(t, 0.45);
        R.keyGeo[i] = { x: bb.x, w: bb.width * wTrim };
        const node = NODES.find((nd) => nd.id === Q.keys[i])!;
        const w = E.wires[q][i]; if (w) w.setAttribute('d', route(bb.x + (bb.width * wTrim) / 2, node));
        const at = R.keyAt[i] + 0.85;
        R.nodeAt[node.id] = Math.min(R.nodeAt[node.id] ?? 1e9, at);
      }
    });
    const typingOn = t < 2.9;
    const len = E.texts[q].getComputedTextLength();
    E.caret.setAttribute('x', (TX + len + 3).toFixed(1));
    E.caret.style.display = typingOn ? '' : 'none';

    for (const key in R.keyAt) {
      const i = +key, a = R.keyAt[i], g = R.keyGeo[i];
      const ul = E.ul[q][i]; if (ul) { ul.setAttribute('x', g.x.toFixed(1)); ul.setAttribute('width', (g.w * easeOut(win(t, a, a + 0.3))).toFixed(1)); }
      const w = E.wires[q][i];
      if (w) { const p = easeOut(win(t, a + 0.12, a + 0.85)); w.style.strokeDashoffset = (1 - p).toFixed(4); w.style.opacity = p > 0 ? '1' : '0'; }
    }
    // tables that light once their wires arrive (districts lights with the scope join for Q3)
    for (const id of Q.nodes) {
      const at = R.nodeAt[id] ?? 3.45;
      E.nodes[id].classList.toggle('on', t >= at && t < 10.75);
    }
    if (Q.sub) E.sub.style.opacity = win(t, 2.7, 3.2).toFixed(3);

    // ---- 2 joins between the chosen tables ----
    Q.joins.forEach((id, n) => {
      const p = easeOut(win(t, 3.5 + n * 0.12, 4.05 + n * 0.12));
      E.joins[id].style.strokeDashoffset = (1 - p).toFixed(4);
      const pu = E.pulses[id];
      if (p >= 1) {
        const path = E.joins[id]; const L = lenOf(path);
        const f = ((t - 4.1 + n * 0.37) / 1.5) % 1;
        const pt = path.getPointAtLength(f * L);
        pu.setAttribute('cx', pt.x.toFixed(1)); pu.setAttribute('cy', pt.y.toFixed(1));
        pu.style.opacity = (Math.sin(f * Math.PI)).toFixed(3);
      } else pu.style.opacity = '0';
    });

    // ---- 3 checks ----
    E.trunk.style.strokeDashoffset = (1 - easeOut(win(t, 4.1, 4.45))).toFixed(4);
    E.gates.forEach((g, n) => g.classList.toggle('on', t >= 4.45 + n * 0.24 && t < 10.75));

    // ---- 4 the query ----
    const qa = Q.query[0].length, qb = Q.query[1].length;
    const qk = Math.floor(win(t, 5.15, 6.45) * (qa + qb));
    if (qk !== R.qTyped) {
      R.qTyped = qk;
      E.qq[q][0].textContent = Q.query[0].slice(0, Math.min(qa, qk));
      E.qq[q][1].textContent = Q.query[1].slice(0, Math.max(0, qk - qa));
    }
    E.approved.classList.toggle('on', t >= 6.55 && t < 10.75);

    // ---- 5 the answer ----
    const res = Q.result;
    const ra = win(t, 6.45, 6.8);
    E.res[q].style.opacity = (res.kind === 'big' ? ra : 0.35 + 0.65 * ra).toFixed(3);
    if (res.kind === 'big') {
      const v = Math.round(res.v * easeOut(win(t, 6.7, 7.9)));
      if (v !== R.big) { R.big = v; const b = E.big[q]; if (b) b.textContent = fmtIN(v); }
    } else {
      const max = Math.max(...res.rows.map((r) => r[1]));
      res.rows.forEach((r, i) => {
        const p = easeOut(win(t, 6.7 + i * 0.13, 7.55 + i * 0.13));
        const full = res.kind === 'bars' ? (r[1] / max) * 196 : (r[1] / 100) * 150;
        E.bars[q][i]?.setAttribute('width', (full * p).toFixed(1));
        const val = E.vals[q][i];
        if (val) { const txt = p > 0 ? `${Math.round(r[1] * p)}${res.kind === 'table' ? '%' : ''}` : ''; if (val.textContent !== txt) val.textContent = txt; }
      });
    }
    E.info.style.opacity = win(t, 7.9, 8.45).toFixed(3);

    // ---- phase strip ----
    const ph = t < 2.65 ? 0 : t < 4.1 ? 1 : t < 5.1 ? 2 : t < 6.65 ? 3 : 4;
    if (ph !== R.phase) { R.phase = ph; E.ph.forEach((x, n) => x.classList.toggle('on', n === ph)); }
  });

  return (
    <div ref={box} className="dt-vis dt-ask">
      <svg viewBox="0 0 640 600" className="dt-svg" role="img" aria-label="An officer types a question in plain language. Its key words wire down to the department tables they refer to, the control layer checks the officer’s role, jurisdiction and limits, the query appears approved, and the answer is returned with its source and an audit record.">
        <defs>
          <linearGradient id="ask-wire" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#3d8bff" />
          </linearGradient>
          <pattern id="ask-dots" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="rgba(169,214,255,.10)" /></pattern>
        </defs>
        <rect x="0" y="0" width="640" height="600" fill="url(#ask-dots)" className="dt-dots" />

        {/* header: phase strip + sample-data notice */}
        <g className="dt-phases">
          {PHASES.map((p, i) => (
            <g key={p}>
              <text data-ph={i} x={20 + i * 74} y={24} className="dt-ph">{String(i + 1).padStart(2, '0')} {p}</text>
              {i < PHASES.length - 1 && <path d={`M${20 + i * 74 + 56},20 h12`} className="dt-ph-link" />}
            </g>
          ))}
          <text x={620} y={24} textAnchor="end" className="dt-tag">Sample data</text>
        </g>

        {/* question bar */}
        <path d={cham(20, 44, 600, 60, 12)} className="dt-bar" />
        <path d={cham(32, 60, 56, 28, 6)} className="dt-chip-box" />
        <text x={60} y={78} textAnchor="middle" className="dt-chip-t">Ask</text>
        <path d={cham(548, 60, 60, 28, 6)} className="dt-chip-box" />
        <text data-lang x={578} y={78} textAnchor="middle" className="dt-chip-t">EN</text>

        {/* tables and the joins between them */}
        {JOINS.map((j) => <path key={j.id} d={j.d} className="dt-join" />)}
        {NODES.map((n) => (
          <g key={n.id} data-node={n.id} className="dt-node" transform={`translate(${n.x} ${n.y})`}>
            <path d={cham(0, 0, NW, NH, 10)} className="dt-node-box" />
            <path d={`M0,25 H${NW}`} className="dt-node-rule" />
            <text x={12} y={17} className="dt-node-name">{n.id}</text>
            <circle cx={NW - 13} cy={13} r={2.6} className="dt-node-led" />
            <text x={12} y={44} className="dt-node-col">{n.cols[0]}</text>
            <text x={12} y={60} className="dt-node-col">{n.cols[1]}</text>
          </g>
        ))}

        {/* checks */}
        <path d="M320,336 V352" className="dt-join" />
        {[['Role', 40, 120], ['Jurisdiction', 172, 170], ['Limits', 354, 120]].map(([l, x, w], i) => (
          <g key={l as string} data-gate={i} className="dt-gate">
            <path d={cham(x as number, 352, w as number, 28, 7)} className="dt-gate-box" />
            <text x={(x as number) + 14} y={370} className="dt-gate-t">{l}</text>
            <path d={`M${(x as number) + (w as number) - 26},366 l4,4 l8,-9`} className="dt-gate-tick" />
          </g>
        ))}
        <text x={620} y={370} textAnchor="end" className="dt-tag">Controls decide</text>

        {/* query */}
        <text x={20} y={402} className="dt-tag">Query · written by AI</text>
        <g data-approved className="dt-approved">
          <path d={cham(486, 390, 134, 18, 5)} className="dt-approved-box" />
          <text x={553} y={403} textAnchor="middle" className="dt-approved-t">Approved · signed</text>
        </g>

        {/* answer card */}
        <path d={cham(20, 448, 600, 136, 12)} className="dt-card" />
        <path d="M388,462 V570" className="dt-card-rule" />

        {/* ---------- everything below this line is redrawn for each question ---------- */}
        <g data-dyn>
          {QS.map((Q, q) => (
            <text key={q} data-qtext={q} x={TX} y={TY} className={`dt-q ${Q.lang === 'EN' ? '' : 'kn'}`} style={{ display: q ? 'none' : undefined }}>
              {Q.words.map((w, i) => <tspan key={i} className={Q.keys[i] ? 'key' : undefined}>{i < Q.words.length - 1 ? `${w} ` : w}</tspan>)}
            </text>
          ))}
          <rect data-caret x={TX} y={66} width={2} height={20} className="dt-caret" />
          <text data-sub x={102} y={126} className="dt-sub" />
          {QS.map((Q, q) => Object.keys(Q.keys).map((i) => (
            <g key={`${q}-${i}`}>
              <rect data-ul={`${q}-${i}`} x={0} y={92} width={0} height={1.5} className="dt-ul" />
              <path data-wire={`${q}-${i}`} d="M0,0" pathLength={1} className="dt-wire" />
            </g>
          )))}
          {JOINS.map((j) => <path key={j.id} data-join={j.id} d={j.d} pathLength={1} className="dt-join-lit" />)}
          {JOINS.map((j) => <circle key={j.id} data-jp={j.id} r={2.6} className="dt-pulse" />)}
          <path data-trunk d="M320,336 V352" pathLength={1} className="dt-join-lit" />
          {QS.map((Q, q) => (
            <g key={q}>
              <text data-qq={`${q}-0`} x={20} y={421} className="dt-sql" />
              <text data-qq={`${q}-1`} x={20} y={436} className="dt-sql" />
            </g>
          ))}
          {QS.map((Q, q) => (
            <g key={q} data-res={q} style={{ display: q ? 'none' : undefined }}>
              {Q.result.kind === 'big' ? (
                <>
                  <text x={40} y={476} className="dt-tag">Answer</text>
                  <text data-big={q} x={40} y={528} className="dt-big">0</text>
                  <text x={40} y={551} className="dt-res-l">{Q.result.label}</text>
                  <text x={40} y={570} className="dt-delta">{Q.result.delta}</text>
                </>
              ) : (
                <>
                  <text x={40} y={476} className="dt-tag">{Q.result.head}</text>
                  {Q.result.rows.map((r, i) => {
                    const y = Q.result.kind === 'bars' ? 494 + i * 22 : 500 + i * 26;
                    return (
                      <g key={r[0]}>
                        <text x={40} y={y + 4} className="dt-res-l">{r[0]}</text>
                        {Q.result.kind === 'table' && <rect x={124} y={y - 5} width={150} height={10} className="dt-track" />}
                        <rect data-bar={`${q}-${i}`} x={Q.result.kind === 'bars' ? 104 : 124} y={y - 5} width={0} height={10} className={`dt-barfill ${i === 0 ? 'top' : ''}`} />
                        <text data-val={`${q}-${i}`} x={Q.result.kind === 'bars' ? 372 : 292} y={y + 4} textAnchor={Q.result.kind === 'bars' ? 'end' : 'start'} className="dt-res-v" />
                      </g>
                    );
                  })}
                </>
              )}
            </g>
          ))}
          <g data-info>
            <text x={404} y={476} className="dt-tag">Source</text>
            <text data-src x={404} y={494} className="dt-res-l" />
            <text x={404} y={518} className="dt-tag">Scope</text>
            <text data-scope x={404} y={536} className="dt-res-l" />
            <circle cx={408} cy={560} r={3} className="dt-led-on" />
            <text data-audit x={418} y={564} className="dt-audit" />
          </g>
        </g>
      </svg>
    </div>
  );
}
