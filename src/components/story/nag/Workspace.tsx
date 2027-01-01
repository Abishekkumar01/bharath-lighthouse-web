'use client';
import { useEffect, useRef, useState } from 'react';

/* 06 · One officer workspace, scoped by role, designation, jurisdiction and delegated powers.
   The view cycles through four officers on its own while it is on screen; a click picks one. */

const TILES = [
  { k: 'files', t: 'Files with references', b: 'Find any file, order or circular, with its references.' },
  { k: 'draft', t: 'Draft notes', b: 'Prepare notes and replies from rules and past files.' },
  { k: 'ask', t: 'Ask department data', b: 'Ask in plain language. Answers come from department data.' },
  { k: 'dash', t: 'Dashboards', b: 'Views built on the single source of truth.' },
  { k: 'audit', t: 'Audit trail', b: 'Every question, source and decision, recorded.' },
] as const;
type TileKey = (typeof TILES)[number]['k'];

const PROFILES: { role: string; gets: string; tiles: TileKey[] }[] = [
  { role: 'Policy maker', gets: 'Data-driven insight', tiles: ['dash', 'ask'] },
  { role: 'Department officer', gets: 'Context, rules and precedents, faster', tiles: ['files', 'ask'] },
  { role: 'Section officer', gets: 'Help with drafting', tiles: ['draft', 'files'] },
  { role: 'Audit authority', gets: 'Visibility and audit trails', tiles: ['audit', 'dash'] },
];
const SCOPE = ['Role', 'Designation', 'Jurisdiction', 'Delegated powers'];
const SYSTEMS = ['ERP', 'MIS', 'GIS', 'e-Office', 'Billing', 'Portals'];
const CYCLE = 5200;

export default function Workspace() {
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  const seen = useRef(false);

  // advance on a timer only while visible; a click pauses the cycle for a while
  useEffect(() => {
    const node = root.current; if (!node) return;
    const io = new IntersectionObserver(([e]) => { seen.current = e.isIntersecting; node.dataset.live = e.isIntersecting ? '1' : '0'; }, { threshold: 0.25 });
    io.observe(node);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!auto) { const id = setTimeout(() => setAuto(true), 16000); return () => clearTimeout(id); }
    const id = setInterval(() => { if (seen.current) setActive((a) => (a + 1) % PROFILES.length); }, CYCLE);
    return () => clearInterval(id);
  }, [auto]);

  const prof = PROFILES[active];
  return (
    <div ref={root} className="nag-ws" data-live="0" data-auto={auto ? '1' : '0'}>
      <div className="nag-ws-tabs" role="tablist" aria-label="Choose an officer">
        {PROFILES.map((p, i) => (
          <button key={p.role} type="button" role="tab" aria-selected={i === active} data-on={i === active ? '1' : '0'} className="nag-ws-tab"
            onClick={() => { setActive(i); setAuto(false); }}>
            <span className="hud nag-ws-tab-k">Officer {String(i + 1).padStart(2, '0')}</span>
            <span className="nag-ws-tab-t">{p.role}</span>
            <span className="nag-ws-tab-b">{p.gets}</span>
            <span className="nag-ws-prog" key={i === active ? `on-${active}` : 'off'}><i /></span>
          </button>
        ))}
      </div>

      <div className="nag-ws-stage">
        <div className="nag-ws-win" role="tabpanel" aria-label={`What a ${prof.role.toLowerCase()} sees`}>
          <div className="nag-ws-bar">
            <span className="nag-ws-dot" />
            <span className="hud hud-ink">Officer workspace</span>
            <span className="hud nag-ws-login">One login · {prof.role}</span>
          </div>
          <div className="nag-ws-scope" key={`s-${active}`}>
            {SCOPE.map((s, i) => (
              <span key={s} className="nag-ws-chip" style={{ animationDelay: `${120 + i * 140}ms` }}>
                <svg viewBox="0 0 12 12" aria-hidden><path d="M2 6.5 L5 9 L10 3" /></svg>{s}
              </span>
            ))}
            <span className="hud nag-ws-scope-l">access checked</span>
          </div>
          <div className="nag-ws-tiles">
            {TILES.map((t) => {
              const on = prof.tiles.includes(t.k);
              return (
                <div key={t.k} className="nag-ws-tile" data-k={t.k} data-on={on ? '1' : '0'}>
                  <span className="nag-ws-glyph" aria-hidden><i /><i /><i /></span>
                  <span className="nag-ws-tile-t">{t.t}</span>
                  <span className="nag-ws-tile-b">{t.b}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="nag-ws-feed" aria-hidden>
          <svg viewBox="0 0 600 60" preserveAspectRatio="none">
            {SYSTEMS.map((_, i) => {
              const x = 50 + i * 100;
              const cx = 300 + (x - 300) * 0.55;
              return <path key={i} d={`M ${x} 60 C ${x} 30, ${cx} 30, ${cx} 0`} className="nag-ws-wire" style={{ animationDelay: `${i * -0.37}s` }} />;
            })}
          </svg>
        </div>
        <div className="nag-ws-sys">
          {SYSTEMS.map((s) => <span key={s} className="nag-ws-sys-i">{s}</span>)}
        </div>
        <p className="hud nag-ws-cap">Existing department systems keep running underneath</p>
      </div>
    </div>
  );
}
