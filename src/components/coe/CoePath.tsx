'use client';
import { useEffect, useRef } from 'react';
import { bezierLength, clamp01, useEnter, useFrameWhileVisible } from '@/components/story/pages/loop';

/* Centre of Excellence: the seven-step project path.
   A light draws the path by itself once the row is on screen; each step's node ignites as the line reaches it.
   Once the path is complete, a calm pulse keeps running from the problem statement to deployment.
   Across on wide screens (a gentle wave through the nodes), down the left on phones.
   Site policy: this storytelling motion stays on under prefers-reduced-motion. */

type Pt = [number, number];
const DRAW = 4.2;   // seconds for the light to travel from the first step to the last

export default function CoePath({ items }: { items: { title: string; body: string }[] }) {
  const root = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const paths = useRef<(SVGPathElement | null)[]>([]);   // base, glow, lit, pulse glow, pulse
  const grad = useRef<SVGLinearGradientElement>(null);
  const head = useRef<SVGGElement>(null);
  const steps = useRef<(HTMLLIElement | null)[]>([]);
  const geo = useRef({ L: 0, at: [] as number[], ok: false, vertical: false, y0: 0, y1: 0 });
  const st = useRef({ cur: 0, auto: 0, go: false, last: 0, pulse: 0, flare: [] as number[], headOn: false });

  useEnter(root);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const build = () => {
      const rb = el.getBoundingClientRect();
      if (!rb.width) return;
      const pts: Pt[] = steps.current.map((li) => {
        const r = li!.querySelector('.cp-node')!.getBoundingClientRect();
        return [+(r.left + r.width / 2 - rb.left).toFixed(1), +(r.top + r.height / 2 - rb.top).toFixed(1)];
      });
      const first = pts[0], last = pts[pts.length - 1];
      const vertical = Math.abs(last[1] - first[1]) > Math.abs(last[0] - first[0]);
      const amp = vertical ? 0 : 15;
      let d = `M${first[0]},${first[1]}`, total = 0;
      const at = [0];
      for (let i = 0; i < pts.length - 1; i++) {
        const p1 = pts[i], p2 = pts[i + 1];
        const dx = p2[0] - p1[0], dy = p2[1] - p1[1], len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len, sg = i % 2 ? 1 : -1;
        const c1: Pt = [p1[0] + dx / 3 + nx * amp * sg, p1[1] + dy / 3 + ny * amp * sg];
        const c2: Pt = [p1[0] + (dx * 2) / 3 + nx * amp * sg, p1[1] + (dy * 2) / 3 + ny * amp * sg];
        d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0]},${p2[1]}`;
        total += bezierLength(p1, c1, c2, p2);
        at.push(total);
      }
      svg.current?.setAttribute('viewBox', `0 0 ${rb.width.toFixed(1)} ${rb.height.toFixed(1)}`);
      paths.current.forEach((p) => p?.setAttribute('d', d));
      [paths.current[1], paths.current[2]].forEach((p) => { if (p) p.style.strokeDasharray = `${total} ${total + 2}`; });
      if (grad.current) {
        grad.current.setAttribute('x1', String(first[0])); grad.current.setAttribute('y1', String(first[1]));
        grad.current.setAttribute('x2', String(last[0])); grad.current.setAttribute('y2', String(last[1]));
      }
      geo.current = { L: total, at, ok: true, vertical, y0: first[1], y1: last[1] };
    };
    build();
    const ro = new ResizeObserver(build);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useFrameWhileVisible(root, (t) => {
    const g = geo.current, S = st.current, el = root.current;
    if (!g.ok || !el) return;
    const now = t / 1000;
    const dt = Math.min(0.1, Math.max(0, now - S.last));
    S.last = now;

    // the path draws itself once the row is on screen (it does not wait for more scrolling), and stays drawn;
    // on phones, where the path runs down the page, it also keeps ahead of the reading line
    const top = el.getBoundingClientRect().top, vh = innerHeight;
    if (!S.go && top < vh * 0.86 && top > -el.offsetHeight) S.go = true;
    if (S.go) S.auto = Math.min(1, S.auto + dt / DRAW);
    const follow = g.vertical ? clamp01((vh * 0.64 - top - g.y0) / Math.max(1, g.y1 - g.y0)) : 0;
    const target = Math.max(S.auto, follow);
    S.cur += (target - S.cur) * (1 - Math.exp(-dt / 0.12));
    if (Math.abs(target - S.cur) < 0.0004) S.cur = target;
    const len = S.cur * g.L;
    const off = String(g.L - len);
    if (paths.current[1]) paths.current[1].style.strokeDashoffset = off;
    if (paths.current[2]) paths.current[2].style.strokeDashoffset = off;

    // the drawing light, while the path is still being drawn
    const on = S.cur > 0.003 && S.cur < 0.992;
    if (head.current) {
      if (on) {
        const p = paths.current[2]!.getPointAtLength(len);
        head.current.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
      }
      if (on !== S.headOn) { S.headOn = on; head.current.style.opacity = on ? '1' : '0'; }
    }

    steps.current.forEach((li, i) => {
      if (!li) return;
      const lit = len >= g.at[i] - 1 ? '1' : '0';
      if (li.dataset.lit !== lit) li.dataset.lit = lit;
    });

    // a calm pulse along the finished path; nodes flare as it passes
    let pos = -1e4;
    const PL = 90;
    if (S.cur > 0.985) {
      S.pulse += dt;
      const TRAVEL = 3.2, REST = 1.1;
      const ph = (S.pulse % (TRAVEL + REST)) / TRAVEL;
      if (ph <= 1) pos = (ph < 0.5 ? 2 * ph * ph : 1 - Math.pow(-2 * ph + 2, 2) / 2) * (g.L + PL);
    } else S.pulse = 0;
    const live = pos > -1e3;
    [paths.current[3], paths.current[4]].forEach((p) => {
      if (!p) return;
      p.style.visibility = live ? 'visible' : 'hidden';
      if (live) { p.style.strokeDasharray = `${PL} ${g.L + 400}`; p.style.strokeDashoffset = String(-(pos - PL)); }
    });
    steps.current.forEach((li, i) => {
      if (!li) return;
      const fl = Math.max(0, 1 - Math.abs(pos - PL * 0.3 - g.at[i]) / 80);
      if (Math.abs(fl - (S.flare[i] ?? -1)) > 0.01) { S.flare[i] = fl; li.style.setProperty('--f', fl.toFixed(3)); }
    });
  });

  return (
    <div ref={root} className="cp">
      <svg ref={svg} className="cp-svg" aria-hidden preserveAspectRatio="none">
        <defs>
          <linearGradient ref={grad} id="cp-grad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#1f5fff" />
            <stop offset=".55" stopColor="#6fb0ff" />
            <stop offset="1" stopColor="#cfe6ff" />
          </linearGradient>
          <radialGradient id="cp-headg"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset=".35" stopColor="#a9d6ff" stopOpacity=".5" /><stop offset="1" stopColor="#3d8bff" stopOpacity="0" /></radialGradient>
        </defs>
        <path ref={(e) => { paths.current[0] = e; }} className="cp-base" />
        <path ref={(e) => { paths.current[1] = e; }} className="cp-glow" />
        <path ref={(e) => { paths.current[2] = e; }} className="cp-lit" />
        <path ref={(e) => { paths.current[3] = e; }} className="cp-pulse-g" style={{ visibility: 'hidden' }} />
        <path ref={(e) => { paths.current[4] = e; }} className="cp-pulse" style={{ visibility: 'hidden' }} />
        <g ref={head} className="cp-head" style={{ opacity: 0 }}>
          <circle r={22} fill="url(#cp-headg)" />
          <circle r={3.2} fill="#fff" />
        </g>
      </svg>
      <ol className="cp-steps" style={{ ['--n' as string]: items.length }}>
        {items.map((s, i) => (
          <li key={s.title} ref={(e) => { steps.current[i] = e; }} className={`cp-step${i === items.length - 1 ? ' is-end' : ''}`} data-lit="0" style={{ ['--i' as string]: i }}>
            <span className="cp-node" aria-hidden><i /></span>
            <p className="cp-num">Step {String(i + 1).padStart(2, '0')}</p>
            <h3 className="cp-title">{s.title}</h3>
            <p className="cp-body">{s.body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
