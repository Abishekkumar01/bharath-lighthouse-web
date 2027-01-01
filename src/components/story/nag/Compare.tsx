'use client';
import { useRef } from 'react';
import { useScrub, els } from './driver';
import { RailMeter } from '../platform/PhoneRail';

/* "Neural AI Governance vs the usual way". Each "usual way" cell restates a risk named
   in the whitepaper (p2, public AI services) or the State deck (fragmentation slide). */
const ROWS: { k: string; ours: string; usual: string; partial?: boolean }[] = [
  { k: 'Where data and models run', ours: 'Government-controlled infrastructure in India. No data leaves the sovereign boundary.', usual: 'Public AI services: sensitive information may leave controlled environments.' },
  { k: 'Starting point', ours: 'A single source of truth first. Capture once, govern correctly, reuse securely.', usual: 'AI placed straight onto fragmented systems, which only automates fragmentation.' },
  { k: 'What the AI knows', ours: 'Small models trained on the department’s own Acts, rules, orders and decisions.', usual: 'One generic model that does not know the department’s rules or hierarchy.' },
  { k: 'Existing systems', ours: 'Keep running. The layer connects to them instead of replacing them.', usual: 'A new standalone software project, separate from the systems officers already use.' },
  { k: 'One version of the record', ours: 'Integrated, de-duplicated and governed records.', usual: 'Data silos with conflicting versions of the same record.' },
  { k: 'Explainability', ours: 'Every answer comes with its sources and is auditable.', usual: 'Limited explainability and governance control.', partial: true },
  { k: 'Across departments', ours: 'One repeatable framework and common State standards.', usual: 'Different AI approaches adopted independently.' },
  { k: 'The whole picture', ours: 'Cross-department intelligence for leadership, under the same governance.', usual: 'Hard to get a complete, real-time view of government.' },
];

export default function Compare() {
  const ref = useRef<HTMLDivElement>(null);
  useScrub(ref, (p) => {
    const root = ref.current; if (!root) return;
    els<HTMLElement>(root, '[data-row]').forEach((r, i) => {
      const on = p > 0.12 + i * 0.07 ? '1' : '0';
      if (r.dataset.on !== on) r.dataset.on = on;
    });
  }, { mode: 'enter' });

  return (
    <>
    <div ref={ref} className="nag-cmp px-rail" role="table" aria-label="Neural AI Governance compared with the usual way">
      <div className="nag-cmp-head" role="row" data-rail-skip>
        <span role="columnheader" className="hud">Question</span>
        <span role="columnheader" className="hud hud-ink">Neural AI Governance</span>
        <span role="columnheader" className="hud">The usual way</span>
      </div>
      {ROWS.map((r) => (
        <div key={r.k} className="nag-cmp-row" role="row" data-row data-on="0">
          <span role="rowheader" className="nag-cmp-k">{r.k}</span>
          <span role="cell" className="nag-cmp-c nag-cmp-ours">
            <svg viewBox="0 0 16 16" className="nag-cmp-i" aria-label="Yes"><circle cx="8" cy="8" r="7" /><path d="M4.6 8.4 L7 10.6 L11.6 5.6" pathLength={1} /></svg>
            {r.ours}
          </span>
          <span role="cell" className="nag-cmp-c nag-cmp-usual">
            {r.partial
              ? <svg viewBox="0 0 16 16" className="nag-cmp-i nag-cmp-p" aria-label="Partly"><circle cx="8" cy="8" r="7" /><path d="M4.5 8 H11.5" pathLength={1} /></svg>
              : <svg viewBox="0 0 16 16" className="nag-cmp-i nag-cmp-x" aria-label="No"><circle cx="8" cy="8" r="7" /><path d="M5.5 5.5 L10.5 10.5 M10.5 5.5 L5.5 10.5" pathLength={1} /></svg>}
            {r.usual}
          </span>
        </div>
      ))}
    </div>
    <RailMeter />
    </>
  );
}
