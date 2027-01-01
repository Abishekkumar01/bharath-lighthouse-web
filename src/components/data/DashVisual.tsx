'use client';
import { useRef } from 'react';
import { useFrameWhileVisible } from '@/components/story/pages/loop';
import { cham, easeInOut, easeOut, fmtIN, lenOf, win } from './geo';

/* ==================================================================
   AI Dashboards, shown working (hero loop, 15 s).
   A department dashboard builds itself from wires: tiles fill, the
   trend draws, an unusual dip pulses and a written note wires out of
   it (what changed, why, what to do), a follow-up is assigned and a
   forecast extends the line. Then the dashboard folds into one tile
   among seven departments, and all seven wire into one State view.
   Sample data only.
   ================================================================== */

const T = 15;
// chart: 12 weeks + 3 forecast, x from 70 to 588
const PTS = [0.52, 0.56, 0.55, 0.6, 0.63, 0.61, 0.66, 0.69, 0.7, 0.55, 0.64, 0.68];
const FC = [0.7, 0.73, 0.75];
const CX0 = 70, CDX = 37, CY0 = 380, CH = 140;
const px = (i: number) => CX0 + i * CDX;
const py = (v: number) => CY0 - v * CH;
const LINE = PTS.map((v, i) => `${i ? 'L' : 'M'}${px(i)},${py(v).toFixed(1)}`).join(' ');
const FLINE = [PTS.length - 1, ...FC.map((_, i) => PTS.length + i)].map((i, k) => `${k ? 'L' : 'M'}${px(i)},${py(i < PTS.length ? PTS[i] : FC[i - PTS.length]).toFixed(1)}`).join(' ');
const FBAND = (() => {
  const up = FC.map((v, i) => [px(PTS.length + i), py(v + 0.04 + i * 0.03)] as const);
  const dn = FC.map((v, i) => [px(PTS.length + i), py(v - 0.04 - i * 0.03)] as const).reverse();
  const s = [px(PTS.length - 1), py(PTS[PTS.length - 1])] as const;
  return `M${s[0]},${s[1].toFixed(1)} ${up.map((p) => `L${p[0]},${p[1].toFixed(1)}`).join(' ')} ${dn.map((p) => `L${p[0]},${p[1].toFixed(1)}`).join(' ')} Z`;
})();
const AX = px(9), AY = py(PTS[9]);

const NOTE = [
  'Collections fell 8% in Division 4 this week.',
  'Why: two large accounts missed their due date.',
  'Next: follow-up assigned to the division officer.',
];

const TW = 130, TH = 117, DS = TW / 600;
const TILES = [
  { x: 30, y: 64, name: 'Energy' },
  { x: 180, y: 64, name: 'Health', v: '96%', l: 'service level' },
  { x: 330, y: 64, name: 'Agriculture', v: '3,140', l: 'claims open' },
  { x: 480, y: 64, name: 'Education', v: '88%', l: 'attendance' },
  { x: 105, y: 196, name: 'Urban', v: '412', l: 'works overdue' },
  { x: 255, y: 196, name: 'Finance', v: '71%', l: 'budget used' },
  { x: 405, y: 196, name: 'Citizen services', v: '9,420', l: 'requests' },
];
const SX = 320, SY = 360;
const tileWire = (t: { x: number; y: number }) => {
  const cx = t.x + TW / 2, b = t.y + TH;
  return t.y < 100 ? `M${cx},${b} V300 C${cx},330 ${SX},332 ${SX},${SY}` : `M${cx},${b} C${cx},${b + 28} ${SX},330 ${SX},${SY}`;
};
const ROWS = [['Programme monitoring', 0.82], ['Risk identification', 0.64], ['Resource planning', 0.73], ['Leadership dashboards', 0.9]] as const;

export default function DashVisual() {
  const box = useRef<HTMLDivElement>(null);
  const S = useRef<{ t0: number; els: Record<string, SVGElement[]> | null; last: Record<string, number | string> }>({ t0: 0, els: null, last: {} });

  useFrameWhileVisible(box, (now) => {
    const root = box.current; if (!root) return;
    const s = S.current;
    if (!s.els) {
      s.els = {};
      root.querySelectorAll<SVGElement>('[data-d]').forEach((n) => { (s.els![n.dataset.d!] ??= []).push(n); });
      s.t0 = now;
    }
    const E = s.els;
    const g1 = (k: string) => E[k][0];
    const el = (now - s.t0) / 1000;
    const cyc = Math.floor(el / T), t = el - cyc * T;
    const set = (key: string, v: number | string, apply: () => void) => { if (s.last[key] !== v) { s.last[key] = v; apply(); } };
    const st = (e: SVGElement, prop: string, v: string) => e.style.setProperty(prop, v);

    // live clock (once a second)
    const d = new Date(); const clock = `Live ${d.toTimeString().slice(0, 8)}`;
    set('clock', clock, () => { g1('clock').textContent = clock; });

    // fade in / out of the whole loop
    st(g1('dyn'), 'opacity', (t < 0.4 ? t / 0.4 : t > 14.2 ? Math.max(0, 1 - (t - 14.2) / 0.8) : 1).toFixed(3));

    // ---- A1 tiles fill ----
    const k1 = easeOut(win(t, 0.4, 1.7));
    st(g1('ring'), 'stroke-dashoffset', (1 - 0.92 * k1).toFixed(4));
    set('ringv', Math.round(92 * k1), () => { g1('ringv').textContent = `${Math.round(92 * k1)}%`; });
    set('files', Math.round(1284 * k1), () => { g1('files').textContent = fmtIN(1284 * k1); });
    set('esc', Math.round(37 * k1), () => { g1('esc').textContent = String(Math.round(37 * k1)); });
    E.spark.forEach((b, i) => st(b, 'transform', `scaleY(${easeOut(win(t, 0.5 + i * 0.07, 1.3 + i * 0.07)).toFixed(3)})`));

    // ---- A2 the trend draws, the dip pulses ----
    const k2 = easeInOut(win(t, 1.4, 3.4));
    st(g1('line'), 'stroke-dashoffset', (1 - k2).toFixed(4));
    st(g1('area'), 'opacity', easeOut(win(t, 2.2, 3.8)).toFixed(3));
    const li = Math.min(PTS.length - 1, k2 * (PTS.length - 1));
    const i0 = Math.floor(li), f = li - i0, v = PTS[i0] + ((PTS[Math.min(PTS.length - 1, i0 + 1)] ?? PTS[i0]) - PTS[i0]) * f;
    g1('dot').setAttribute('cx', (CX0 + li * CDX).toFixed(1));
    g1('dot').setAttribute('cy', py(v).toFixed(1));
    st(g1('dot'), 'opacity', k2 > 0 && t < 8.6 ? '1' : '0');
    const ka = win(t, 3.4, 4.0);
    st(g1('anom'), 'opacity', ka.toFixed(3));
    st(g1('awire'), 'stroke-dashoffset', (1 - easeOut(win(t, 4.0, 4.6))).toFixed(4));

    // ---- A3 the written note ----
    const total = NOTE.reduce((a, l) => a + l.length, 0);
    const nk = Math.floor(win(t, 4.6, 6.6) * total);
    set('note', nk, () => {
      let rem = nk;
      E.note.forEach((n, i) => { const c = Math.max(0, Math.min(NOTE[i].length, rem)); rem -= NOTE[i].length; n.textContent = NOTE[i].slice(0, c); });
    });
    g1('assigned').classList.toggle('on', t >= 6.65 && t < 8.7);
    const kf = easeOut(win(t, 6.8, 7.5));
    st(g1('fband'), 'opacity', (kf * 0.9).toFixed(3));
    st(g1('fline'), 'opacity', kf.toFixed(3));

    // ---- B1 fold the dashboard into a tile ----
    const kb = easeInOut(win(t, 8.6, 9.8));
    const sc = 1 + (DS - 1) * kb;
    const tx = (30 - 20 * DS) * kb, ty = (64 - 40 * DS) * kb;
    set('fold', Math.round(kb * 1000), () => g1('dash').setAttribute('transform', `translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${sc.toFixed(4)})`));
    st(g1('afoot'), 'opacity', (1 - win(t, 8.6, 9.0)).toFixed(3));
    st(g1('dept'), 'opacity', (1 - win(t, 8.6, 9.0)).toFixed(3));
    E.tile.forEach((g, i) => {
      const k = easeOut(win(t, 9.4 + i * 0.12, 10.1 + i * 0.12));
      st(g, 'opacity', k.toFixed(3));
      st(g, 'transform', `translateY(${((1 - k) * 14).toFixed(1)}px)`);
    });
    // ---- B2 every department wires into one State view ----
    (E.twire as unknown as SVGGeometryElement[]).forEach((w, i) => {
      const k = easeOut(win(t, 10.2 + i * 0.08, 11.0 + i * 0.08));
      w.style.strokeDashoffset = (1 - k).toFixed(4);
      w.style.opacity = t > 8.6 ? '1' : '0';
      const p = E.tpulse[i];
      if (k >= 1) {
        const L = lenOf(w); const ff = ((t - 11 + i * 0.29) / 1.6) % 1;
        const pt = w.getPointAtLength(ff * L);
        p.setAttribute('cx', pt.x.toFixed(1)); p.setAttribute('cy', pt.y.toFixed(1)); p.style.opacity = Math.sin(ff * Math.PI).toFixed(3);
      } else p.style.opacity = '0';
    });
    const ks = easeOut(win(t, 10.6, 11.3));
    st(g1('state'), 'opacity', ks.toFixed(3));
    st(g1('state'), 'transform', `translateY(${((1 - ks) * 16).toFixed(1)}px)`);
    E.row.forEach((r, i) => st(r, 'transform', `scaleX(${(ROWS[i][1] * easeOut(win(t, 11.2 + i * 0.15, 12.2 + i * 0.15))).toFixed(3)})`));
    g1('brain').setAttribute('transform', `rotate(${((el * 9) % 360).toFixed(2)} 506 462)`);
  });

  return (
    <div ref={box} className="dt-vis dt-dash">
      <svg viewBox="0 0 640 600" className="dt-svg" role="img" aria-label="A department dashboard builds itself: tiles fill, a trend line draws, an unusual dip pulses and a written note explains what changed, why, and the follow-up assigned. The dashboard then folds into one of seven department tiles, which all wire into one State view.">
        <defs>
          <pattern id="dash-dots" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="rgba(169,214,255,.10)" /></pattern>
          <linearGradient id="dash-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="rgba(61,139,255,.28)" /><stop offset="1" stopColor="rgba(61,139,255,0)" /></linearGradient>
        </defs>
        <rect x="0" y="0" width="640" height="600" fill="url(#dash-dots)" className="dt-dots" />
        <text data-d="dept" x={20} y={24} className="dt-ph on">Energy · Revenue division</text>
        <g>
          <circle cx={506} cy={20} r={3} className="dt-led-on dt-blink" />
          <text data-d="clock" x={620} y={24} textAnchor="end" className="dt-tag">Live</text>
        </g>

        <g data-d="dyn">
          {/* ---------- A: one department's dashboard ---------- */}
          <g data-d="dash">
            <path d={cham(20, 40, 600, 540, 14)} className="dt-frame" />
            {['Overview', 'Collections', 'Pending', 'Risks'].map((l, i) => <text key={l} x={40 + i * 96} y={64} className={`dt-tab ${i === 0 ? 'on' : ''}`}>{l}</text>)}
            <path d="M40,70 H104" className="dt-tab-ul" />
            {/* tiles */}
            {[36, 236, 436].map((x) => <path key={x} d={cham(x, 84, 168, 100, 9)} className="dt-tile" />)}
            <text x={52} y={104} className="dt-tag">Collected of demand</text>
            <circle cx={78} cy={145} r={22} className="dt-ring-track" />
            <circle data-d="ring" cx={78} cy={145} r={22} pathLength={1} className="dt-ring" transform="rotate(-90 78 145)" />
            <text data-d="ringv" x={112} y={152} className="dt-kpi">0%</text>
            <text x={252} y={104} className="dt-tag">Files pending</text>
            <text data-d="files" x={252} y={150} className="dt-kpi">0</text>
            {Array.from({ length: 7 }, (_, i) => <rect key={i} data-d="spark" x={330 + i * 9} y={172 - (8 + ((i * 37) % 23))} width={5} height={8 + ((i * 37) % 23)} className="dt-spark" />)}
            <text x={452} y={104} className="dt-tag">Escalations</text>
            <text data-d="esc" x={452} y={150} className="dt-kpi">0</text>
            <text x={452} y={172} className="dt-delta">▼ 5 since Monday</text>
            {/* chart */}
            <path d={cham(36, 198, 568, 196, 9)} className="dt-tile" />
            <text x={52} y={218} className="dt-tag">Collections · last 12 weeks</text>
            {[0.3, 0.5, 0.7, 0.9].map((g) => <path key={g} d={`M60,${py(g).toFixed(1)} H592`} className="dt-grid" />)}
            <path data-d="area" d={`${LINE} L${px(PTS.length - 1)},${CY0} L${CX0},${CY0} Z`} className="dt-area" fill="url(#dash-area)" style={{ opacity: 0 }} />
            <path data-d="fband" d={FBAND} className="dt-fband" />
            <path data-d="fline" d={FLINE} pathLength={1} className="dt-fline" />
            <path data-d="line" d={LINE} pathLength={1} className="dt-line" />
            <circle data-d="dot" r={3.5} className="dt-dot" />
            <g data-d="anom" className="dt-anom">
              <circle cx={AX} cy={AY} r={4.5} className="dt-anom-c" />
              <circle cx={AX} cy={AY} r={10} className="dt-anom-r" />
              <circle cx={AX} cy={AY} r={10} className="dt-anom-r r2" />
              <text x={AX + 14} y={AY + 4} className="dt-anom-t">Unusual dip</text>
            </g>
            <text x={588} y={py(0.83)} textAnchor="end" className="dt-tag">Forecast</text>
            {/* the AI's note, wired to the dip */}
            <path data-d="awire" d={`M${AX},${AY + 10} V398 C${AX},404 ${AX},404 ${AX},410`} pathLength={1} className="dt-wire solid" />
            <path d={cham(36, 410, 568, 120, 9)} className="dt-note" />
            <text x={52} y={432} className="dt-tag ice">AI note · what changed</text>
            <text data-d="note" x={52} y={458} className="dt-note-1" />
            <text data-d="note" x={52} y={482} className="dt-note-2" />
            <text data-d="note" x={52} y={504} className="dt-note-2" />
            <g data-d="assigned" className="dt-assigned">
              <path d={cham(470, 420, 120, 22, 6)} className="dt-approved-box" />
              <text x={530} y={435} textAnchor="middle" className="dt-approved-t">✓ Follow-up assigned</text>
            </g>
            <text data-d="afoot" x={36} y={556} className="dt-tag">Explained from 2 source records · sample data</text>
          </g>

          {/* ---------- B: seven departments, one State view ---------- */}
          {TILES.map((tl, i) => <path key={`w${i}`} data-d="twire" d={tileWire(tl)} pathLength={1} className="dt-wire" style={{ opacity: 0 }} />)}
          {TILES.map((tl, i) => <circle key={`p${i}`} data-d="tpulse" r={2.6} className="dt-pulse" style={{ opacity: 0 }} />)}
          {TILES.slice(1).map((tl) => (
            <g key={tl.name} data-d="tile" style={{ opacity: 0 }}>
              <path d={cham(tl.x, tl.y, TW, TH, 8)} className="dt-tile" />
              <text x={tl.x + 12} y={tl.y + 22} className="dt-tag">{tl.name}</text>
              <text x={tl.x + 12} y={tl.y + 58} className="dt-kpi sm">{tl.v}</text>
              <text x={tl.x + 12} y={tl.y + 76} className="dt-res-l sm">{tl.l}</text>
              <path d={`M${tl.x + 12},${tl.y + 100} l14,-6 l14,3 l14,-9 l14,4 l14,-7 l14,2 l14,-6`} className="dt-mini" />
            </g>
          ))}
          <g data-d="tile" style={{ opacity: 0 }}><text x={42} y={60} className="dt-tag ice">Energy</text></g>
          <g data-d="state" style={{ opacity: 0 }}>
            <path d={cham(60, SY, 520, 200, 14)} className="dt-state" />
            <circle cx={SX} cy={SY} r={4} className="dt-led-on" />
            <text x={84} y={SY + 26} className="dt-tag ice">State view</text>
            <text x={556} y={SY + 26} textAnchor="end" className="dt-tag">7 departments · one governed view</text>
            {ROWS.map(([l], i) => (
              <g key={l}>
                <text x={84} y={SY + 62 + i * 32} className="dt-res-l">{l}</text>
                <rect x={260} y={SY + 54 + i * 32} width={150} height={8} className="dt-track" />
                <rect data-d="row" x={260} y={SY + 54 + i * 32} width={150} height={8} className="dt-rowfill" />
              </g>
            ))}
            <g data-d="brain">
              {Array.from({ length: 7 }, (_, i) => {
                const a = (i / 7) * Math.PI * 2; const x = 506 + Math.cos(a) * 40, y = 462 + Math.sin(a) * 40;
                return <g key={i}><path d={`M506,462 L${x.toFixed(1)},${y.toFixed(1)}`} className="dt-spoke" /><circle cx={x} cy={y} r={3.4} className="dt-sat" /></g>;
              })}
            </g>
            <circle cx={506} cy={462} r={9} className="dt-core" />
            <text x={506} y={SY + 186} textAnchor="middle" className="dt-tag">State Intelligence Brain</text>
          </g>
        </g>
      </svg>
    </div>
  );
}
