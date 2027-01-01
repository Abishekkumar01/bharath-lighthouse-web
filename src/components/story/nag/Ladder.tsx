'use client';
import { useRef } from 'react';
import { useScrub, els } from './driver';
import { RailMeter } from '../platform/PhoneRail';

/* The engagement ladder: programme setup → first 3–5 use cases → department scale → State.
   Source: the State deck's rollout phases, proposed government actions and State Intelligence Brain slide. */
const RUNGS = [
  { k: 'Programme setup', b: 'Set up the Neural AI Governance programme and Centre of Excellence. Agree State standards for architecture, data, APIs, AI, annotation, security, model governance and auditability.', get: 'A reference architecture and common standards' },
  { k: 'First 3–5 use cases', b: 'Pick high-impact use cases. Discover, master the data, build the single source of truth, annotate, integrate and deliver into one workspace.', get: 'Measured results: efficiency, accuracy, security, decision support' },
  { k: 'Department scale', b: 'Proven components become reusable State building blocks: a unified data layer, reusable AI services and departmental solutions.', get: 'Each new department builds on what is already proven' },
  { k: 'State Intelligence Brain', b: 'Departments connect into one State-level intelligence. It links and coordinates what each department runs; it does not replace it.', get: 'Leadership dashboards, cross-department analysis, programme monitoring' },
];

export default function Ladder() {
  const ref = useRef<HTMLDivElement>(null);
  useScrub(ref, (p) => {
    const root = ref.current; if (!root) return;
    els<HTMLElement>(root, '[data-rung]').forEach((r, i) => {
      const on = p > 0.15 + i * 0.16 ? '1' : '0';
      if (r.dataset.on !== on) r.dataset.on = on;
    });
  }, { mode: 'enter' });

  return (
    <>
    <div ref={ref} className="nag-lad px-rail">
      {RUNGS.map((r, i) => (
        <div key={r.k} className="nag-rung" data-rung data-on="0" style={{ ['--i' as string]: i }}>
          <span className="nag-rung-rail" aria-hidden><i /></span>
          <span className="nag-rung-node" aria-hidden />
          <p className="hud"><span className="hud-ink">{String(i + 1).padStart(2, '0')}</span> · Step {i + 1} of 4</p>
          <h3 className="nag-rung-t">{r.k}</h3>
          <p className="nag-rung-b">{r.b}</p>
          <p className="nag-rung-get"><span className="hud">You get</span>{r.get}</p>
        </div>
      ))}
    </div>
    <RailMeter />
    </>
  );
}
