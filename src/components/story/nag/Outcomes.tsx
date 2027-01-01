'use client';
import { useRef } from 'react';
import { els, seg, smooth, useScrub } from './driver';

/* 09 · Outcomes: each programme target is drawn as a range on a dial (the band
   between the low and high target), counting up as it comes into view. */

const GAUGES = [
  { lo: 40, hi: 60, l: 'Reduction in time spent searching for information' },
  { lo: 30, hi: 50, l: 'Faster note and report preparation' },
  { lo: 25, hi: 40, l: 'Improvement in decision accuracy through context' },
];
const R = 52, C = 2 * Math.PI * R, SWEEP = 0.75; // a 270° dial

export default function Outcomes() {
  const ref = useRef<HTMLDivElement>(null);

  useScrub(ref, (p) => {
    const root = ref.current; if (!root) return;
    els<HTMLElement>(root, '[data-g]').forEach((g, i) => {
      const k = smooth(seg(p, 0.15 + i * 0.08, 0.75 + i * 0.08));
      const { lo, hi } = GAUGES[i];
      const band = g.querySelector<SVGCircleElement>('[data-band]');
      if (band) { const a = (lo / 100) * SWEEP, b = (lo + (hi - lo) * k) / 100 * SWEEP; band.style.strokeDasharray = `${((b - a) * C).toFixed(1)} ${C}`; band.style.strokeDashoffset = String((-a * C).toFixed(1)); band.style.opacity = String(seg(k, 0, 0.1)); }
      const fill = g.querySelector<SVGCircleElement>('[data-fill]');
      if (fill) fill.style.strokeDasharray = `${((lo / 100) * SWEEP * C * k).toFixed(1)} ${C}`;
      const v = g.querySelector<HTMLElement>('[data-v]');
      if (v) { const s = `${Math.round(lo * k)}–${Math.round(hi * k)}%`; if (v.textContent !== s) v.textContent = s; }
    });
    const st = els<HTMLElement>(root, '[data-s]');
    st.forEach((e, i) => { e.dataset.on = p > 0.25 + i * 0.035 ? '1' : '0'; });
  }, { mode: 'enter' });

  return (
    <div ref={ref} className="nag-outcomes">
      {GAUGES.map((g) => (
        <div key={g.l} data-g className="nag-gauge">
          <div className="nag-gauge-top">
            <svg viewBox="0 0 140 140" className="nag-gauge-svg" aria-hidden>
              <g transform="rotate(135 70 70)">
                <circle cx={70} cy={70} r={R} className="nag-g-track" style={{ strokeDasharray: `${SWEEP * C} ${C}` }} />
                <circle data-fill cx={70} cy={70} r={R} className="nag-g-fill" style={{ strokeDasharray: `0 ${C}` }} />
                <circle data-band cx={70} cy={70} r={R} className="nag-g-band" style={{ strokeDasharray: `0 ${C}`, opacity: 0 }} />
              </g>
            </svg>
            <p data-v className="nag-gauge-v tabular-nums">{g.lo}–{g.hi}%</p>
          </div>
          <p className="nag-gauge-l">{g.l}</p>
          <p className="hud nag-gauge-k">Programme target</p>
        </div>
      ))}
      <div className="nag-gauge">
        <div className="nag-gauge-top">
          <div className="nag-struct" aria-hidden>
            <div className="nag-struct-row">{[0, 1, 2, 3].map((i) => <span key={i} data-s data-on="0" className="nag-s-dot" />)}</div>
            <div className="nag-struct-row">{[0, 1, 2, 3, 4, 5].map((i) => <span key={i} data-s data-on="0" className="nag-s-bar" />)}</div>
            <div className="nag-struct-row">{[0, 1, 2].map((i) => <span key={i} data-s data-on="0" className="nag-s-chev" />)}</div>
          </div>
          <p className="nag-gauge-v tabular-nums">4 · 6 · 3</p>
        </div>
        <p className="nag-gauge-l">Steps, architecture layers and rollout phases</p>
        <p className="hud nag-gauge-k">Framework structure</p>
      </div>
    </div>
  );
}
