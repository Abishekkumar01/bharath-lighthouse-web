'use client';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

/**
 * Leader lines: tie a line of on-screen text to the exact place in the 3D scene it describes,
 * like the callouts on a technical drawing. The active item of a list (the last <li data-on="1">
 * inside [data-leader="key"]) gets a hairline that draws itself from the text to a projected 3D point.
 * Canvas side: a world calls projectLead() each frame. DOM side: <LeaderLayer> draws, one rAF, no React renders.
 */
type Pt = { x: number; y: number; vis: boolean };
export const leadState: Record<string, { pts: Pt[]; o: number; badge: number }> = {};

const v = new THREE.Vector3();
export function projectLead(key: string, i: number, p: THREE.Vector3, camera: THREE.Camera, w: number, h: number) {
  const s = (leadState[key] ??= { pts: [], o: 0, badge: 0 });
  const q = (s.pts[i] ??= { x: 0, y: 0, vis: false });
  v.copy(p).project(camera);
  q.x = (v.x * 0.5 + 0.5) * w; q.y = (-v.y * 0.5 + 0.5) * h;
  q.vis = v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02;
}
export function setLead(key: string, o: number, badge = 0) {
  const s = (leadState[key] ??= { pts: [], o: 0, badge: 0 });
  s.o = o; s.badge = badge;
}

export type LeadDef = {
  key: string;
  /** which edge of the text the line leaves from: the list sits left of the subject → 'right', right of it → 'left' */
  edge: 'left' | 'right';
  /** optional badges, each shown while its item is the active one, faded by leadState.badge.
   *  `pt` anchors the badge to another projected point than the line's target; `place: 'above'` lifts it over the anchor. */
  badges?: { at: number; text: string; sub?: string; pt?: number; place?: 'side' | 'above' }[];
};

const easeOut = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

export function LeaderLayer({ leads }: { leads: LeadDef[] }) {
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const glows = useRef<(SVGPathElement | null)[]>([]);
  const rings = useRef<(SVGGElement | null)[]>([]);
  const starts = useRef<(SVGCircleElement | null)[]>([]);
  const badges = useRef<(HTMLDivElement | null)[]>([]);
  const flat = useMemo(() => leads.flatMap((L, i) => (L.badges ?? []).map((b) => ({ i, b }))), [leads]);

  useEffect(() => {
    let id = 0;
    const st = leads.map(() => ({ act: -1, t0: 0, shown: false }));
    const hide = (i: number) => {
      if (!st[i].shown) return; st[i].shown = false; st[i].act = -1;
      for (const el of [paths.current[i], glows.current[i], rings.current[i], starts.current[i]]) if (el) el.style.opacity = '0';
      flat.forEach((f, j) => { const b = badges.current[j]; if (f.i === i && b) b.style.opacity = '0'; });
    };
    const loop = (now: number) => {
      leads.forEach((L, i) => {
        const s = leadState[L.key];
        const box = document.querySelector<HTMLElement>(`[data-leader="${L.key}"]`);
        if (!s || !box || innerWidth < 1024 || s.o < 0.01) return hide(i);
        const beat = box.closest<HTMLElement>('[data-beat]');
        const bv = beat ? (+beat.style.getPropertyValue('--in') || 0) * (1 - (+beat.style.getPropertyValue('--out') || 0)) : 1;
        const items = box.querySelectorAll<HTMLElement>('li');
        let act = -1; items.forEach((li, k) => { if (li.dataset.on === '1') act = k; });
        const t = act >= 0 ? s.pts[act] : undefined;
        const o = bv * s.o;
        if (o < 0.02 || !t || !t.vis) return hide(i);
        if (act !== st[i].act) { st[i].act = act; st[i].t0 = now; }
        st[i].shown = true;
        const k = easeOut((now - st[i].t0) / 650);
        const r = items[act].getBoundingClientRect();
        const left = L.edge === 'left';
        const x0 = left ? r.left - 16 : r.right + 16;
        const y0 = r.top + 11;
        // a short stub away from the text, unless the target sits back over it (then go straight)
        const xe = (left ? x0 - t.x : t.x - x0) > 60 ? x0 + (left ? -34 : 34) : x0;
        const d = `M${x0.toFixed(1)},${y0.toFixed(1)} H${xe.toFixed(1)} L${t.x.toFixed(1)},${t.y.toFixed(1)}`;
        const p = paths.current[i], g = glows.current[i], ring = rings.current[i], sc = starts.current[i];
        if (p) { p.setAttribute('d', d); p.style.strokeDashoffset = String(1 - k); p.style.opacity = String(o); }
        if (g) { g.setAttribute('d', d); g.style.strokeDashoffset = String(1 - k); g.style.opacity = String(o * 0.5); }
        if (sc) { sc.setAttribute('cx', x0.toFixed(1)); sc.setAttribute('cy', y0.toFixed(1)); sc.style.opacity = String(o); }
        if (ring) { ring.setAttribute('transform', `translate(${t.x.toFixed(1)} ${t.y.toFixed(1)})`); ring.style.opacity = String(o * easeOut((k - 0.55) / 0.45)); }
        flat.forEach((f, j) => {
          const b = badges.current[j]; if (f.i !== i || !b) return;
          const a = f.b.pt !== undefined ? s.pts[f.b.pt] : t;
          const bo = act === f.b.at && a?.vis ? o * s.badge : 0;
          b.style.opacity = bo.toFixed(3);
          if (bo > 0.001 && a) b.style.transform = f.b.place === 'above'
            ? `translate3d(${(a.x + (left ? 40 : -40)).toFixed(1)}px, ${(a.y - 44).toFixed(1)}px, 0) translate(${left ? '-100%' : '0'}, -100%)`
            : `translate3d(${(a.x + (left ? -22 : 22)).toFixed(1)}px, ${a.y.toFixed(1)}px, 0) translate(${left ? '-100%' : '0'}, -50%)`;
        });
      });
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [leads, flat]);

  return (
    <div className="pointer-events-none fixed inset-0 z-[29]" aria-hidden>
      <svg className="absolute inset-0 h-full w-full overflow-visible">
        {leads.map((L, i) => (
          <g key={L.key}>
            <path ref={(el) => { glows.current[i] = el; }} className="lead-glow" pathLength={1} />
            <path ref={(el) => { paths.current[i] = el; }} className="lead-line" pathLength={1} />
            <circle ref={(el) => { starts.current[i] = el; }} className="lead-start" r={2} />
            <g ref={(el) => { rings.current[i] = el; }} className="lead-ring">
              <circle className="lead-pulse" r={7} />
              <circle className="lead-halo" r={7} />
              <circle className="lead-core" r={2.4} />
            </g>
          </g>
        ))}
      </svg>
      {flat.map(({ i, b }, j) => (
        <div key={`${i}-${b.at}`} ref={(el) => { badges.current[j] = el; }} className="lead-badge" style={{ opacity: 0 }}>
          <span className="lead-badge-tick" aria-hidden>
            <svg viewBox="0 0 16 16" width="12" height="12"><path d="M3 8.4l3.1 3L13 4.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
          <span>
            <span className="lead-badge-t">{b.text}</span>
            {b.sub && <span className="lead-badge-s">{b.sub}</span>}
          </span>
        </div>
      ))}
    </div>
  );
}
