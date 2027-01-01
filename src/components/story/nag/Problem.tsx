'use client';
import { useLayoutEffect, useRef } from 'react';
import { Scene, Tag } from './Scene';
import { cham, els, el, fade, forget, seg, setP, setStage, smooth, stageOf, usePhone, useScrub, useVisible } from './driver';

/* 01 · The problem: every department system is an island with its own database.
   The islands float apart, each on its own. Signals leave each system toward its
   neighbours, slow as they reach the break, stall there flickering and die, and the
   break flashes as each one fails. The same record sits in four systems; there is no
   single view; the decision waits, pulsing, for reports that crawl in. */

const H = 64;
const NAMES = ['ERP', 'MIS', 'GIS', 'e-Office', 'Billing', 'Portals', 'Mobile apps'];
/* Two layouts of the same picture. Wide screens: seven islands across 800 units.
   Phones: the same seven drawn again 560 units wide, closer together and with larger names, so all of them, their
   broken links and the waiting decision are on show at once (no camera). */
type Layout = { vb: string; w: number; at: [number, number][]; mid: [number, number]; off: { x: number; y: number }; frame: [number, number, number, number]; note: [number, number] };
const D: Layout = { vb: '0 0 800 540', w: 136, at: [[64, 58], [330, 26], [596, 84], [96, 278], [384, 222], [606, 312], [262, 424]], mid: [400, 270], off: { x: 640, y: 470 }, frame: [28, 6, 744, 528], note: [400, 528] };
const M: Layout = { vb: '0 0 560 548', w: 158, at: [[16, 76], [200, 58], [384, 96], [26, 254], [208, 214], [390, 286], [108, 402]], mid: [280, 270], off: { x: 300, y: 500 }, frame: [6, 4, 548, 538], note: [280, 530] };
const centres = (L: Layout) => L.at.map(([x, y]) => ({ x: x + L.w / 2, y: y + H / 2 }));
const LINKS: [number, number][] = [[0, 1], [1, 2], [0, 3], [3, 4], [1, 4], [4, 5], [2, 5], [4, 6], [3, 6]];
const DUP = [0, 1, 3, 4]; // systems that hold the same record
const GAP = 16; // half the break in each link
const PERIOD = 3.4; // seconds for one signal's try

const CUTS = [0.14, 0.34, 0.54, 0.74, 0.92];
const easeOut = (x: number) => 1 - (1 - x) ** 3;

export default function Problem() {
  const ref = useRef<HTMLElement>(null);
  const phone = usePhone();
  const L = phone ? M : D;
  const lay = useRef({ L, C: centres(L) });
  useLayoutEffect(() => { lay.current = { L, C: centres(L) }; parts.current = null; forget(ref.current); }, [L]);
  useVisible(ref);
  const fail = useRef<boolean[]>(LINKS.map(() => false));
  const parts = useRef<{ l1: SVGLineElement; l2: SVGLineElement; x: SVGGElement | null }[] | null>(null);

  useScrub(ref, (p, t) => {
    const root = ref.current; if (!root) return;
    setP(root, p);
    const st = stageOf(p, CUTS);
    setStage(root, st);
    const { C, L: { mid, off: OFF } } = lay.current;

    // the islands drift apart as the story goes on, and each floats on its own
    const drift = smooth(seg(p, 0.1, 1)) * 0.07;
    const P = C.map((c, i) => ({
      x: c.x + (c.x - mid[0]) * drift + Math.sin(t * 0.5 + i * 1.7) * 2.4,
      y: c.y + (c.y - mid[1]) * drift + Math.sin(t * 0.62 + i * 2.3) * 3.2,
    }));
    els<SVGGElement>(root, '[data-sys]').forEach((g, i) => {
      g.setAttribute('transform', `translate(${(P[i].x - C[i].x).toFixed(1)} ${(P[i].y - C[i].y).toFixed(1)})`);
      g.style.opacity = st === 2 ? '0.45' : '1';
    });

    // broken links follow the islands; signals run in from both ends, slow, stall at the break and die
    const live = st < 4;
    const linkG = els<SVGGElement>(root, '[data-link]');
    // each link's two halves and its cross, found once
    const lp = parts.current ??= linkG.map((g) => { const [l1, l2] = g.querySelectorAll('line'); return { l1, l2, x: g.querySelector<SVGGElement>('[data-x]') }; });
    const pulses = els<SVGCircleElement>(root, '[data-pulse]');
    LINKS.forEach(([a, b], gi) => {
      const A = P[a], B = P[b];
      const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
      const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
      const g = linkG[gi]; if (!g) return;
      g.style.opacity = st >= 2 ? '0.45' : '1';
      const { l1, l2, x } = lp[gi];
      // both halves run from a system toward the break, so their dashes flow the same way
      l1.setAttribute('x1', A.x.toFixed(1)); l1.setAttribute('y1', A.y.toFixed(1)); l1.setAttribute('x2', (mx - ux * GAP).toFixed(1)); l1.setAttribute('y2', (my - uy * GAP).toFixed(1));
      l2.setAttribute('x1', B.x.toFixed(1)); l2.setAttribute('y1', B.y.toFixed(1)); l2.setAttribute('x2', (mx + ux * GAP).toFixed(1)); l2.setAttribute('y2', (my + uy * GAP).toFixed(1));
      x?.setAttribute('transform', `translate(${mx.toFixed(1)} ${my.toFixed(1)})`);

      let stalled = false;
      for (let from = 0; from < 2; from++) {
        const c = pulses[gi * 2 + from]; if (!c) continue;
        const ph = (t / PERIOD + gi * 0.37 + from * 0.5) % 1;
        const reach = L / 2 - GAP - 3;
        let d: number, o: number;
        if (ph < 0.55) { d = easeOut(ph / 0.55) * reach; o = Math.min(1, ph / 0.08); }
        else if (ph < 0.82) { d = reach + Math.sin(t * 38 + gi) * 0.7; o = 0.45 + 0.55 * Math.abs(Math.sin(t * 23 + gi * 3)); stalled = true; }
        else { d = reach - (ph - 0.82) * 14; o = 1 - (ph - 0.82) / 0.18; }
        const s = from ? -1 : 1, O = from ? B : A;
        c.setAttribute('cx', (O.x + s * ux * d).toFixed(1)); c.setAttribute('cy', (O.y + s * uy * d).toFixed(1));
        c.style.opacity = live ? String(o * (st === 0 ? 1 : 0.55)) : '0';
      }
      // the break flashes while a signal dies against it
      const f = live && stalled;
      if (fail.current[gi] !== f) { fail.current[gi] = f; g.dataset.fail = f ? '1' : '0'; }
    });

    // duplicate record: the same form appears inside four systems at once
    const dup = st === 1 ? 1 : st > 1 ? 0.25 : 0;
    els(root, '[data-dup]').forEach((e) => fade(e, dup));
    fade(el(root, '[data-dupnote]'), st === 1 ? 1 : 0);

    // no single view: an empty frame tries to hold everything
    fade(el(root, '[data-view]'), st === 2 ? 1 : st > 2 ? 0.3 : 0);

    // delayed decision: a report clock fills slowly while the decision waits
    const wait = seg(p, 0.74, 0.92);
    fade(el(root, '[data-wait]'), st >= 3 ? 1 : 0);
    const ring = el<SVGCircleElement>(root, '[data-clock]');
    if (ring) ring.style.strokeDashoffset = String(1 - wait * 0.86);
    els<SVGCircleElement>(root, '[data-slow]').forEach((c, j) => {
      const si = [0, 4, 5][j], A = { x: P[si].x, y: P[si].y + H / 2 };
      const ph = (t * 0.12 + j * 0.33) % 1;
      c.setAttribute('cx', (A.x + (OFF.x - A.x) * ph).toFixed(1));
      c.setAttribute('cy', (A.y + (OFF.y - A.y) * ph).toFixed(1));
      c.style.opacity = st === 3 ? String(Math.sin(ph * Math.PI) * 0.9) : '0';
    });

    // the conclusion
    fade(el(root, '[data-quote]'), smooth(seg(p, 0.9, 0.97)));
    el<SVGSVGElement>(root, 'svg')?.style.setProperty('opacity', String(1 - smooth(seg(p, 0.9, 0.97)) * 0.72));
  }, { live: true });

  const W = L.w, OFF = L.off, F = L.frame;
  const SYS = NAMES.map((k, i) => ({ k, x: L.at[i][0], y: L.at[i][1] }));
  return (
    <Scene ref={ref} id="problem" n="01" eyebrow="The problem" title="Digital, but fragmented" vh={220}
      intro="Departments have invested in ERP, MIS, GIS, e-Office, billing, portals and mobile apps, each built for a narrow purpose on a different vendor’s database. Institutional knowledge stays locked in files and in people."
      stepLabel="Symptom"
      steps={[
        { title: 'Limited interoperability', body: 'Systems built at different times cannot share data with each other.' },
        { title: 'Duplicate workflows', body: 'The same processes are repeated across departments and offices.' },
        { title: 'Weak visibility', body: 'There is no unified view of programmes, citizens or performance.' },
        { title: 'Delayed decisions', body: 'Fragmented data slows analysis, so decisions wait for reports.' },
      ]}>
      <svg viewBox={L.vb} className={`nag-svg nag-pb${phone ? ' nag-whole' : ''}`} role="img" aria-label="Seven department systems as separate islands whose links break halfway">
        <defs>
          <linearGradient id="pb-panel" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1a2130" /><stop offset="1" stopColor="#0d1119" />
          </linearGradient>
          <radialGradient id="pb-halo">
            <stop offset="0" stopColor="#3d8bff" stopOpacity=".22" /><stop offset="1" stopColor="#3d8bff" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* "unified view" frame that holds nothing */}
        <g data-view style={{ opacity: 0 }}>
          <path d={cham(F[0], F[1], F[2], F[3], 18)} className="nag-frame-dash nag-pb-frame" />
          <Tag x={F[0] + 18} y={F[1] + 24 + (phone ? 4 : 0)} className="nag-t-dim">Unified view</Tag>
          <Tag x={F[0] + F[2] - 18} y={F[1] + 24 + (phone ? 4 : 0)} anchor="end" className="nag-t-dim">No single picture</Tag>
        </g>

        {/* broken links (positions are written every frame, so they follow the floating islands) */}
        {LINKS.map((_, i) => (
          <g key={i} data-link data-fail="0" className="nag-pb-link" style={{ ['--i' as string]: i }}>
            <line className="nag-broken nag-pb-flow" />
            <line className="nag-broken nag-pb-flow" />
            <g data-x>
              <circle r={9} className="nag-pb-spark" />
              <g transform="rotate(45)" className="nag-x"><line x1={-5} y1={0} x2={5} y2={0} /><line x1={0} y1={-5} x2={0} y2={5} /></g>
            </g>
          </g>
        ))}
        {LINKS.map((_, i) => [0, 1].map((k) => <circle key={`${i}${k}`} data-pulse r={2.6} className="nag-dot nag-pb-pulse" style={{ opacity: 0 }} />))}

        {/* slow reports towards the waiting decision */}
        {[0, 1, 2].map((j) => <circle key={j} data-slow r={2.4} className="nag-dot-dim" style={{ opacity: 0 }} />)}

        {/* the systems */}
        {SYS.map((s, i) => (
          <g key={s.k} data-sys>
            <g className="nag-pb-in" style={{ ['--i' as string]: i }}>
              <ellipse cx={s.x + W / 2} cy={s.y + H / 2 + 6} rx={W * 0.72} ry={H * 0.9} fill="url(#pb-halo)" className="nag-pb-halo" style={{ ['--i' as string]: i }} />
              <path d={cham(s.x, s.y, W, H, 12)} fill="url(#pb-panel)" className="nag-pb-panel" />
              <path d={`M${s.x + 14} ${s.y + 0.5} H${s.x + W - 14}`} className="nag-pb-rim" />
              <Tag x={s.x + 14} y={s.y + 24} className="nag-t-ink">{s.k}</Tag>
              <circle cx={s.x + W - 14} cy={s.y + 18} r={2.6} className="nag-pb-led" style={{ ['--i' as string]: i }} />
              {/* its own database */}
              <g transform={`translate(${s.x + 14} ${s.y + 35})`} className="nag-pb-db">
                <path d="M0 3 V15 A7 2.6 0 0 0 14 15 V3" />
                <path d="M0 9 A7 2.6 0 0 0 14 9" />
                <ellipse cx={7} cy={3} rx={7} ry={2.6} />
              </g>
              <Tag x={s.x + W - 12} y={s.y + 50} anchor="end" className="nag-t-dim nag-t-xs">own database</Tag>
              {DUP.includes(i) && (
                <g data-dup style={{ opacity: 0 }} transform={`translate(${s.x + W - 42} ${s.y + 9})`}>
                  <path d="M0 0 H14 L20 6 V24 H0 Z" className="nag-doc nag-pb-doc" style={{ ['--i' as string]: DUP.indexOf(i) }} />
                  <line x1={4} y1={10} x2={15} y2={10} className="nag-doc-l" /><line x1={4} y1={15} x2={15} y2={15} className="nag-doc-l" /><line x1={4} y1={20} x2={11} y2={20} className="nag-doc-l" />
                </g>
              )}
            </g>
          </g>
        ))}
        <g data-dupnote style={{ opacity: 0 }}>
          <Tag x={L.note[0]} y={L.note[1]} anchor="middle" className="nag-t-ice">The same record, typed into four systems</Tag>
        </g>

        {/* the decision that waits */}
        <g data-wait style={{ opacity: 0 }}>
          <circle cx={OFF.x} cy={OFF.y} r={24} className="nag-pb-sonar" />
          <circle cx={OFF.x} cy={OFF.y} r={24} className="nag-pb-sonar nag-pb-sonar2" />
          <circle cx={OFF.x} cy={OFF.y} r={24} className="nag-ring-bg" />
          <circle cx={OFF.x} cy={OFF.y} r={24} data-clock pathLength={1} className="nag-ring" transform={`rotate(-90 ${OFF.x} ${OFF.y})`} />
          <circle cx={OFF.x} cy={OFF.y} r={4} className="nag-hub-dot nag-pb-wait" />
          <Tag x={OFF.x + 36} y={OFF.y - (phone ? 6 : 4)} className="nag-t-ink">Decision</Tag>
          <Tag x={OFF.x + 36} y={OFF.y + (phone ? 14 : 12)} className="nag-t-dim">waiting for reports</Tag>
        </g>
      </svg>
      <div data-quote className="nag-quote" style={{ opacity: 0 }}>
        <p>“Putting AI directly on fragmented systems will only automate fragmentation.”</p>
        <span className="hud">Neural AI Governance</span>
      </div>
    </Scene>
  );
}
