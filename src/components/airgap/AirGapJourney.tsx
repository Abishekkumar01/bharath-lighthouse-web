/* "Two journeys of the same question": one lane for a public AI service, one for an air-gapped deployment.
   A light travels each lane and the stops light up as it passes. On the public lane the light turns amber
   the moment it leaves the department; on the air-gapped lane it never leaves the boundary.
   Pure CSS motion (styles/airgap.css), so it costs nothing while off screen.
   On phones the two lanes share one card: a two-way switch shows one journey at a time (both stay in the page). */
'use client';
import { useState, type ReactNode } from 'react';

const I = {
  officer: <><circle cx="12" cy="8" r="3.4" /><path d="M5 20c.6-3.8 3.4-6 7-6s6.4 2.2 7 6" /></>,
  door: <><path d="M6 20V5.500A1.5 1.5 0 0 1 7.5 4H14v16" /><path d="M14 8l4 1.500V20" /><path d="M4 20h16M11 12.500v.01" /></>,
  globe: <><circle cx="12" cy="12" r="8" /><path d="M4 12h16M12 4c2.6 2.4 3.8 5 3.8 8s-1.2 5.6-3.8 8c-2.6-2.4-3.8-5-3.8-8S9.4 6.4 12 4z" /></>,
  server: <><rect x="4.5" y="4.5" width="15" height="6" rx="1.6" /><rect x="4.5" y="13.5" width="15" height="6" rx="1.6" /><path d="M8 7.500h.01M8 16.500h.01M12 7.500h4M12 16.500h4" /></>,
  check: <><path d="M12 3.500l7 2.600v5.400c0 4.3-2.9 7.6-7 9-4.1-1.4-7-4.7-7-9V6.100l7-2.600z" /><path d="M8.8 12.200l2.3 2.3 4.2-4.6" /></>,
  model: <><path d="M12 3.500l8 4-8 4-8-4 8-4z" /><path d="M4 12l8 4 8-4M4 16.500l8 4 8-4" /></>,
  files: <><path d="M7 3.500h7l4 4V19a1.5 1.5 0 0 1-1.5 1.500h-9.500A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.500z" /><path d="M14 3.500V8h4M9 12.500h6M9 16h6" /></>,
  log: <><rect x="4.5" y="4" width="15" height="16" rx="2" /><path d="M8.5 9h7M8.5 12.500h7M8.5 16h4" /></>,
};
const Icon = ({ d }: { d: ReactNode }) => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{d}</svg>;

type Stop = { icon: ReactNode; title: string; note: string; out?: boolean };
const PUBLIC: Stop[] = [
  { icon: I.officer, title: 'An officer asks', note: 'A question, and the records behind it' },
  { icon: I.door, title: 'It leaves the building', note: 'Out of the department’s own network', out: true },
  { icon: I.globe, title: 'Across the public internet', note: 'Possibly across borders', out: true },
  { icon: I.server, title: 'Someone else’s servers', note: 'Outside your control', out: true },
];
const GAPPED: Stop[] = [
  { icon: I.officer, title: 'An officer asks', note: 'The same question' },
  { icon: I.check, title: 'Access is checked', note: 'Each officer sees only what their role permits' },
  { icon: I.model, title: 'Department models answer', note: 'On infrastructure the government controls' },
  { icon: I.files, title: 'From department knowledge', note: 'Acts, rules, orders and records' },
  { icon: I.log, title: 'Written to the audit log', note: 'Every request and response' },
];

function Lane({ kind, tag, title, stops, verdict, points }: { kind: 'out' | 'in'; tag: string; title: string; stops: Stop[]; verdict: string; points: string[] }) {
  return (
    <article id={`agj-${kind}`} className={`agj-lane ${kind}`} style={{ ['--n' as string]: stops.length }}>
      <header className="agj-head">
        <p className="agj-tag">{tag}</p>
        <h3>{title}</h3>
      </header>
      <div className="agj-track">
        <span className="agj-rail" aria-hidden />
        {kind === 'in' && <span className="agj-wall" aria-hidden><b>Boundary</b></span>}
        <span className="agj-light" aria-hidden />
        <ol>
          {stops.map((s, i) => (
            <li key={s.title} className={s.out ? 'agj-stop is-out' : 'agj-stop'} style={{ ['--i' as string]: i }}>
              <span className="agj-ic"><Icon d={s.icon} /></span>
              <strong>{s.title}</strong>
              <span className="agj-note">{s.note}</span>
            </li>
          ))}
        </ol>
      </div>
      <aside className="agj-verdict">
        <p className="agj-v">{verdict}</p>
        <ul>{points.map((p) => <li key={p}>{p}</li>)}</ul>
      </aside>
    </article>
  );
}

const TAGS = { out: 'A public AI service', in: 'Air-gapped' } as const;

export default function AirGapJourney() {
  const [lane, setLane] = useState<'out' | 'in'>('out');
  return (
    <div className="agj" data-lane={lane}>
      <div className="agj-switch" role="group" aria-label="Choose a journey">
        <span className="agj-thumb" aria-hidden />
        {(['out', 'in'] as const).map((k) => (
          <button key={k} type="button" className={`agj-opt ${k}`} aria-pressed={lane === k} aria-controls={`agj-${k}`} onClick={() => setLane(k)}><i aria-hidden />{TAGS[k]}</button>
        ))}
      </div>
      <div className="agj-lanes">
        <Lane kind="out" tag={TAGS.out} title="The question leaves the building" stops={PUBLIC} verdict="Leaves your control"
          points={['Information may be accessed across borders', 'No way to call records back', 'Little explanation or audit control']} />
        <Lane kind="in" tag={TAGS.in} title="Nothing crosses the boundary" stops={GAPPED} verdict="Stays inside"
          points={['No public path to the models', 'Nothing leaves unless explicitly allowed', 'Every answer can be traced and defended']} />
      </div>
    </div>
  );
}
