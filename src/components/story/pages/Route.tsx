'use client';
import { useMemo, useRef, type ReactNode } from 'react';
import { audio } from '@/lib/audio';
import { bezierLength, clamp01, pinProgress, prefersReduced, smoothPath, useFrameWhileVisible } from './loop';
import { SceneProgress } from '@/components/scene3d/progress';

/* ==================================================================
   Route: a pinned, scroll-driven pathway. A signal travels a drawn
   route through numbered nodes; each node lights as the signal
   reaches it and its story appears in the side panel. Optional
   spurs (partners, alternative paths) branch off a node, and an
   optional chamfered boundary encloses the whole route.
   Desktop: pinned stage. Phones: a vertical spine that fills.
   ================================================================== */

export type RouteNode = {
  id: string; x: number; y: number; tag: string; title: string;
  body?: string; parts?: string[];
  /** where the node's label sits relative to its marker */
  label?: 'top' | 'bottom' | 'left' | 'right';
};
export type RouteBranch = { from: string; node: RouteNode };

type Props = {
  id?: string; n?: string; eyebrow: string; title: ReactNode; intro?: ReactNode;
  nodes: RouteNode[]; branches?: RouteBranch[];
  image?: string; imagePosition?: string;
  /** label for an enclosing boundary, drawn first */
  boundary?: string;
  /** extra content shown in the panel for a node id */
  slots?: Record<string, ReactNode>;
  finale?: { tag: string; title: string; body: ReactNode };
  /** scroll length of the pinned stage, in vh */
  vh?: number;
  /** a pinned 3D scene shown in place of the drawn route (it reads the same progress); nodes then light at even steps */
  scene?: ReactNode;
};

const W = 1200, H = 640;
const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;

export default function Route({ id, n, eyebrow, title, intro, nodes, branches = [], image, imagePosition, boundary, slots, finale, vh = 520, scene }: Props) {
  const pin = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);

  const geo = useMemo(() => {
    const main = smoothPath(nodes.map((nd) => [nd.x, nd.y] as [number, number]));
    const frac = scene ? nodes.map((_, i) => i / Math.max(1, nodes.length - 1)) : main.at.map((a) => a / (main.total || 1));
    const br = branches.map((b) => {
      const from = nodes.find((nd) => nd.id === b.from)!;
      const A: [number, number] = [from.x, from.y], B: [number, number] = [b.node.x, b.node.y];
      const c1: [number, number] = [A[0] + (B[0] - A[0]) * 0.08, A[1] + (B[1] - A[1]) * 0.7];
      const c2: [number, number] = [B[0] - (B[0] - A[0]) * 0.45, B[1]];
      return { d: `M${A[0]},${A[1]} C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${B[0]},${B[1]}`, len: bezierLength(A, c1, c2, B), fromIdx: nodes.indexOf(from) };
    });
    return { d: main.d, frac, br };
  }, [nodes, branches, scene]);

  // ---- desktop: pinned stage ----
  const els = useRef<{
    lit?: SVGPathElement | null; glow?: SVGPathElement | null; trail?: SVGPathElement | null; pulse?: SVGGElement | null;
    edge?: SVGPathElement | null; bg?: HTMLDivElement | null; bar?: HTMLSpanElement | null; count?: HTMLSpanElement | null;
    nodes: (HTMLDivElement | null)[]; panels: (HTMLDivElement | null)[]; blit: (SVGPathElement | null)[]; bnodes: (HTMLDivElement | null)[];
    total: number; ai: number; soft: number;
  }>({ nodes: [], panels: [], blit: [], bnodes: [], total: 0, ai: -2, soft: 1 });

  useFrameWhileVisible(pin, () => {
    const el = pin.current, e = els.current;
    if (!el || (!e.lit && !scene)) return;
    if (e.lit && !e.total) { e.total = e.lit.getTotalLength(); e.soft = prefersReduced() ? 0.35 : 1; }
    const p = pinProgress(el);
    const b = clamp01(p / 0.07);
    const rp = clamp01((p - 0.07) / 0.82);
    e.edge?.style.setProperty('stroke-dashoffset', String(1 - b));
    if (e.lit) e.lit.style.strokeDashoffset = String(1 - rp);
    if (e.glow) e.glow.style.strokeDashoffset = String(1 - rp);
    if (e.trail) { e.trail.style.strokeDashoffset = String(-(rp - 0.05)); e.trail.style.opacity = rp > 0.001 && rp < 0.999 ? '1' : '0'; }
    if (e.pulse && e.lit) {
      const pt = e.lit.getPointAtLength(rp * e.total);
      e.pulse.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
      e.pulse.style.opacity = rp > 0.001 ? '1' : '0';
    }
    let last = -1;
    geo.frac.forEach((f, i) => { const on = rp >= f - 0.002 && p > 0.07; if (on) last = i; const nd = e.nodes[i]; if (nd) nd.dataset.on = on ? '1' : '0'; });
    geo.br.forEach((br, i) => {
      const bp = clamp01((rp - geo.frac[br.fromIdx]) / 0.07);
      const l = e.blit[i]; if (l) l.style.strokeDashoffset = String(1 - bp);
      const bn = e.bnodes[i]; if (bn) bn.dataset.on = bp > 0.97 ? '1' : '0';
    });
    let ai = p < 0.07 ? -1 : last;
    if (finale && p > 0.94) ai = nodes.length;
    if (ai !== e.ai) {
      const prev = e.ai; e.ai = ai;
      e.panels.forEach((pn, k) => { if (pn) pn.dataset.on = k - 1 === ai ? '1' : '0'; });
      e.nodes.forEach((nd, k) => { if (nd) nd.dataset.active = k === ai ? '1' : '0'; });
      if (e.count) e.count.textContent = ai < 0 ? '00' : String(Math.min(ai + 1, nodes.length)).padStart(2, '0');
      if (prev > -2 && ai >= 0 && ai < nodes.length) audio.hover();
      el.dataset.done = finale && ai === nodes.length ? '1' : '0';
    }
    if (e.bar) e.bar.style.transform = `scaleX(${rp.toFixed(4)})`;
    if (e.bg) e.bg.style.transform = `scale(${(1.04 + p * 0.1 * e.soft).toFixed(4)}) translate3d(0, ${(-p * 2.5 * e.soft).toFixed(3)}%, 0)`;
  });

  // ---- phones: vertical spine ----
  const mob = useRef<{ fill?: HTMLSpanElement | null; items: (HTMLLIElement | null)[] }>({ items: [] });
  // the phone scene reads this: the same 0..1 the pinned stage uses, worked out from which layer is being read
  const mprog = useRef(0.03);
  useFrameWhileVisible(list, () => {
    const l = list.current; if (!l) return;
    const r = l.getBoundingClientRect(), line = innerHeight * 0.62;
    const f = clamp01((line - r.top) / Math.max(1, r.height));
    if (mob.current.fill) mob.current.fill.style.transform = `scaleY(${f.toFixed(4)})`;
    mob.current.items.forEach((it) => { if (it) it.dataset.on = it.getBoundingClientRect().top < line ? '1' : '0'; });
    if (scene) {
      const tops: number[] = [];
      mob.current.items.forEach((it, i) => { if (it && i < mobileSpur.current.length && !mobileSpur.current[i]) tops.push(it.getBoundingClientRect().top); });
      const fin = mob.current.items[mobileSpur.current.length];
      const end = fin ? fin.getBoundingClientRect().top : r.bottom;
      let idx = -1;
      for (let i = 0; i < tops.length; i++) if (tops[i] < line) idx = i + clamp01((line - tops[i]) / Math.max(1, (i + 1 < tops.length ? tops[i + 1] : end) - tops[i]));
      const last = Math.max(1, tops.length - 1);
      mprog.current = idx < 0 ? 0.03 : idx >= tops.length - 0.001 && fin ? 0.97 : idx <= last ? 0.075 + 0.815 * (idx / last) : 0.89 + 0.045 * (idx - last);
    }
  });

  const heading = (
    <>
      <p className="hud">{n && <span className="hud-ink">{n}</span>} {eyebrow}</p>
      <h2 className="title-c mt-5">{title}</h2>
      {intro && <div className="body-c mt-6 text-[15px] lg:text-[16px]">{intro}</div>}
    </>
  );

  // phone order: each spur right after the node it branches from
  const mobileItems: { node: RouteNode; spur: boolean }[] = [];
  nodes.forEach((nd) => { mobileItems.push({ node: nd, spur: false }); branches.filter((b) => b.from === nd.id).forEach((b) => mobileItems.push({ node: b.node, spur: true })); });
  const mobileSpur = useRef<boolean[]>([]);
  mobileSpur.current = mobileItems.map((m) => m.spur);

  return (
    <section id={id} className="rt relative scroll-mt-16 border-t border-[var(--line)]">
      {/* desktop */}
      <div ref={pin} className="rt-pin hidden lg:block" style={{ height: `${vh}vh` }} data-done="0" data-pin>
        <div className="rt-sticky">
          {image && !scene && (
            <div ref={(x) => { els.current.bg = x; }} className="rt-bg" aria-hidden>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} alt="" loading="lazy" style={{ objectPosition: imagePosition ?? 'center' }} />
            </div>
          )}
          <div className="rt-veil" aria-hidden />
          <div className="rt-grid">
            <div className="rt-side">
              <div className="rt-panels">
                <div ref={(x) => { els.current.panels[0] = x; }} className="rt-panel" data-on="1">{heading}<p className="hud mt-10 flex items-center gap-3 text-ink-2"><span className="rt-cue" />Scroll to follow the route</p></div>
                {nodes.map((nd, i) => (
                  <div key={nd.id} ref={(x) => { els.current.panels[i + 1] = x; }} className="rt-panel" data-on="0">
                    <p className="hud hud-ink">{nd.tag}</p>
                    <h3 className="rt-ptitle">{nd.title}</h3>
                    {nd.body && <p className="body-c mt-5 text-[15px]">{nd.body}</p>}
                    {nd.parts && <ul className="rt-parts">{nd.parts.map((pt) => <li key={pt}>{pt}</li>)}</ul>}
                    {slots?.[nd.id] && <div className="mt-6">{slots[nd.id]}</div>}
                    {branches.filter((b) => b.from === nd.id).map((b) => (
                      <p key={b.node.id} className="rt-spurnote"><span className="hud hud-ink">{b.node.tag}</span><span>{b.node.title}{b.node.body ? `: ${b.node.body}` : ''}</span></p>
                    ))}
                  </div>
                ))}
                {finale && (
                  <div ref={(x) => { els.current.panels[nodes.length + 1] = x; }} className="rt-panel" data-on="0">
                    <p className="hud hud-ink">{finale.tag}</p>
                    <h3 className="rt-ptitle">{finale.title}</h3>
                    <div className="body-c mt-5 text-[15px]">{finale.body}</div>
                  </div>
                )}
              </div>
              <div className="rt-meter">
                <span className="hud tabular-nums"><span ref={(x) => { els.current.count = x; }} className="hud-ink">00</span> / {String(nodes.length).padStart(2, '0')}</span>
                <span className="rt-bar"><span ref={(x) => { els.current.bar = x; }} /></span>
              </div>
            </div>

            {scene ? <div className="rt-box rt-box-3d">{scene}</div> : (
              <div className="rt-box">
                <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
                  <defs>
                    <linearGradient id={`rtg-${id}`} x1="0" x2="1" y1="0" y2="0">
                      <stop offset="0" stopColor="#3d8bff" /><stop offset="1" stopColor="#cfe6ff" />
                    </linearGradient>
                    <radialGradient id={`rtp-${id}`}>
                      <stop offset="0" stopColor="#ffffff" stopOpacity=".95" /><stop offset=".35" stopColor="#a9d6ff" stopOpacity=".45" /><stop offset="1" stopColor="#3d8bff" stopOpacity="0" />
                    </radialGradient>
                  </defs>
                  {boundary && (
                    <path ref={(x) => { els.current.edge = x; }} pathLength={1} className="rt-edge" d={`M44,14 H${W - 44} L${W - 14},44 V${H - 44} L${W - 44},${H - 14} H44 L14,${H - 44} V44 Z`} />
                  )}
                  <path d={geo.d} className="rt-base" />
                  {geo.br.map((br, i) => <path key={`bb${i}`} d={br.d} className="rt-base" />)}
                  <path ref={(x) => { els.current.glow = x; }} d={geo.d} pathLength={1} className="rt-glow" />
                  {geo.br.map((br, i) => <path key={`bl${i}`} ref={(x) => { els.current.blit[i] = x; }} d={br.d} pathLength={1} className="rt-spur" />)}
                  <path ref={(x) => { els.current.lit = x; }} d={geo.d} pathLength={1} className="rt-lit" stroke={`url(#rtg-${id})`} />
                  <path ref={(x) => { els.current.trail = x; }} d={geo.d} pathLength={1} className="rt-trail" />
                  <g ref={(x) => { els.current.pulse = x; }} style={{ opacity: 0 }}>
                    <circle r="26" fill={`url(#rtp-${id})`} />
                    <circle r="3.6" fill="#fff" />
                  </g>
                </svg>
                {boundary && <span className="rt-boundary hud">{boundary}</span>}
                {nodes.map((nd, i) => (
                  <div key={nd.id} ref={(x) => { els.current.nodes[i] = x; }} className="rt-node" data-label={nd.label ?? 'bottom'} data-on="0" style={{ left: pct(nd.x, W), top: pct(nd.y, H) }}>
                    <span className="rt-ring"><span className="rt-dot" /></span>
                    <span className="rt-lab"><span className="hud">{nd.tag}</span><span className="rt-ltitle">{nd.title}</span></span>
                  </div>
                ))}
                {branches.map((b, i) => (
                  <div key={b.node.id} ref={(x) => { els.current.bnodes[i] = x; }} className="rt-node rt-node-spur" data-label={b.node.label ?? 'right'} data-on="0" style={{ left: pct(b.node.x, W), top: pct(b.node.y, H) }}>
                    <span className="rt-ring"><span className="rt-dot" /></span>
                    <span className="rt-lab"><span className="hud">{b.node.tag}</span><span className="rt-ltitle">{b.node.title}</span></span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* phones and tablets */}
      <div className="px-6 py-20 lg:hidden">
        {heading}
        {scene && (
          <div className="rt-mstage" aria-hidden>
            <SceneProgress.Provider value={mprog}><div className="rt-mbox">{scene}</div></SceneProgress.Provider>
          </div>
        )}
        <div ref={list} className={`relative ${scene ? 'mt-6' : 'mt-12'}`}>
        <span className="rt-list-line" aria-hidden><span ref={(x) => { mob.current.fill = x; }} /></span>
        <ol className="rt-list">
          {mobileItems.map(({ node: nd, spur }, i) => (
            <li key={nd.id} ref={(x) => { mob.current.items[i] = x; }} data-on="0" className={spur ? 'is-spur' : ''}>
              <span className="rt-ring"><span className="rt-dot" /></span>
              <p className="hud hud-ink">{nd.tag}</p>
              <h3 className="mt-2 text-[17px] font-semibold uppercase tracking-[0.02em] text-white">{nd.title}</h3>
              {nd.body && <p className="body-c mt-3 text-[15px]">{nd.body}</p>}
              {nd.parts && <ul className="rt-parts">{nd.parts.map((pt) => <li key={pt}>{pt}</li>)}</ul>}
              {slots?.[nd.id] && <div className="mt-5">{slots[nd.id]}</div>}
            </li>
          ))}
          {finale && (
            <li ref={(x) => { mob.current.items[mobileItems.length] = x; }} data-on="0">
              <span className="rt-ring"><span className="rt-dot" /></span>
              <p className="hud hud-ink">{finale.tag}</p>
              <h3 className="mt-2 text-[17px] font-semibold uppercase tracking-[0.02em] text-white">{finale.title}</h3>
              <div className="body-c mt-3 text-[15px]">{finale.body}</div>
            </li>
          )}
        </ol>
        </div>
      </div>
    </section>
  );
}
