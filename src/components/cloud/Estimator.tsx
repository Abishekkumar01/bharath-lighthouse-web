'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { TIERS, rentHref, type TierId } from './data';

/* ──────────────────────────────────────────────────────────────────
   RATES: prices shown by the usage estimator.
   Leave this as `null` and the page says "Rates on request".
   To publish prices, replace null with rupee rates (before tax), e.g.
     { cpu: 0, gpu: 0, node: 0, cluster: 0, storageGbMonth: 0, servingHour: 0 }
   cpu = per CPU server-hour; gpu / node / cluster = per GPU-hour on that tier;
   storageGbMonth = per GB-month; servingHour = per endpoint-hour.
   ────────────────────────────────────────────────────────────────── */
export type Rates = { cpu: number; gpu: number; node: number; cluster: number; storageGbMonth: number; servingHour: number };
export const RATES = null as Rates | null;

const v = (o: Record<string, string | number>) => o as CSSProperties;
const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const fmt = (n: number) => n.toLocaleString('en-IN');

function Slider({ label, value, min, max, step = 1, suffix, onChange, disabled }: { label: string; value: number; min: number; max: number; step?: number; suffix: string; onChange: (n: number) => void; disabled?: boolean }) {
  const f = max === min ? 1 : (value - min) / (max - min);
  return (
    <label className="ce-field" data-disabled={disabled ? '1' : '0'}>
      <span className="flex items-baseline justify-between">
        <span className="hud">{label}</span>
        <span className="ce-val">{value}<em>{suffix}</em></span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} className="ce-range" style={v({ '--f': f })} aria-label={label} />
    </label>
  );
}

export default function Estimator() {
  const [tier, setTier] = useState<TierId>('gpu');
  const [units, setUnits] = useState(1);
  const [hours, setHours] = useState(6);
  const [days, setDays] = useState(10);
  const t = TIERS.find((x) => x.id === tier)!;
  const total = units * hours * days;
  const out = useRef<HTMLSpanElement>(null);
  const shown = useRef(total);

  // the big number rolls to its new value
  useEffect(() => {
    const el = out.current; if (!el) return;
    const from = shown.current; const to = total; const t0 = performance.now();
    let id = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / 520); const e = 1 - Math.pow(1 - k, 3);
      const val = Math.round(from + (to - from) * e);
      el.textContent = fmt(val); shown.current = val;
      if (k < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [total]);

  const pickTier = (id: TierId) => {
    const nt = TIERS.find((x) => x.id === id)!;
    setTier(id);
    setUnits((u) => Math.min(nt.units.max, Math.max(nt.units.min, Math.round(u / nt.units.step) * nt.units.step)));
  };

  const rate = RATES ? RATES[tier] : null;
  const summary = `${t.name}: ${units} ${t.units.label.toLowerCase()} × ${hours} h/day × ${days} days = ${fmt(total)} ${t.unit}`;
  const layers = Math.min(8, tier === 'cluster' ? 8 : units);

  return (
    <div className="ce grid gap-px border border-[var(--line)] bg-[var(--line)] lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <div className="ce-controls bg-[var(--bg)] p-7 lg:p-10">
        <p className="hud">Compute size</p>
        <div className="ce-seg mt-3" role="radiogroup" aria-label="Compute size">
          {TIERS.map((x) => (
            <button key={x.id} role="radio" aria-checked={tier === x.id} data-on={tier === x.id ? '1' : '0'} onClick={() => pickTier(x.id)}>
              <b>{x.size}</b>{x.short}
            </button>
          ))}
        </div>
        <p className="mt-3 text-[13px] text-ink-2">{t.bestFor}.</p>
        <div className="mt-9 grid gap-8">
          <Slider label={t.units.label} value={units} min={t.units.min} max={t.units.max} step={t.units.step} suffix={t.units.label === 'Servers' ? ' servers' : ' GPUs'} onChange={setUnits} disabled={t.units.min === t.units.max} />
          <Slider label="Hours per day" value={hours} min={1} max={24} suffix=" h" onChange={setHours} />
          <Slider label="Days" value={days} min={1} max={30} suffix=" days" onChange={setDays} />
        </div>
      </div>

      <div className="ce-result bg-[var(--bg)] p-7 lg:p-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="hud">Estimated usage</p>
            <p className="ce-big mt-2"><span ref={out}>{fmt(total)}</span><em>{t.unit}</em></p>
          </div>
          <p className="hud text-right">{units} × {hours} h × {days} d</p>
        </div>

        {/* a month of hours: lit where the run is on, one layer per accelerator */}
        <div className="ce-month mt-7" aria-hidden>
          <div className="ce-stack" style={v({ '--n': layers })}>
            {Array.from({ length: layers }, (_, i) => <span key={i} className="ce-layer" style={v({ '--i': i, '--w': days / 30, '--h': hours / 24 })} />)}
            <span className="ce-lit" style={v({ '--w': days / 30, '--h': hours / 24 })}><i className="ce-sweep" /></span>
          </div>
          <div className="ce-axis"><span>Day 1</span><span>Day 30</span></div>
        </div>

        <table className="ce-bill mt-8">
          <thead><tr><th>Line</th><th>Measured as</th><th>Rate</th><th className="text-right">Amount</th></tr></thead>
          <tbody>
            <tr>
              <td>Compute</td><td>{fmt(total)} {t.unit}</td>
              <td>{rate !== null ? `${inr(rate)} / h` : 'On request'}</td>
              <td className="text-right">{rate !== null ? inr(rate * total) : '—'}</td>
            </tr>
            <tr>
              <td>Storage</td><td>Datasets and checkpoints, per GB-month</td>
              <td>{RATES ? inr(RATES.storageGbMonth) : 'On request'}</td><td className="text-right">As used</td>
            </tr>
            <tr>
              <td>Serving</td><td>Private endpoint, per hour live</td>
              <td>{RATES ? inr(RATES.servingHour) : 'On request'}</td><td className="text-right">If deployed</td>
            </tr>
          </tbody>
          <tfoot>
            <tr><td colSpan={2}>Compute estimate</td><td colSpan={2} className="text-right">{rate !== null ? inr(rate * total) : 'Rates on request · priced in rupees with your quote'}</td></tr>
          </tfoot>
        </table>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <a href={rentHref(`Estimate · ${summary}`)} className="btn-cham light"><span className="px" />Send this estimate</a>
          <span className="hud !normal-case !tracking-[0.04em] !text-[12px] text-muted">Billed only while a run or endpoint is active.</span>
        </div>
      </div>
    </div>
  );
}
