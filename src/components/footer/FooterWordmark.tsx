'use client';
import { useEffect, useRef } from 'react';
import { WORD_BHARATH, WORD_LIGHTHOUSE } from '@/lib/logoData';

/* The wordmark, set on one line and very large: the official traced letterforms ("bharath" bold,
   "lighthouse" light), in vector so it stays sharp at any size. A slow band of light crosses it,
   and a soft lamp follows the pointer across the letters. Both pause off screen. */

// one line: "lighthouse" moved up beside "bharath" on the same baseline (its ascender line is 82 units lower)
const VB_W = 782, VB_H = 89;
const LH_DX = 356.5, LH_DY = -82;

export default function FooterWordmark() {
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const lamp = useRef<SVGRadialGradientElement>(null);

  useEffect(() => {
    const el = box.current, s = svg.current, g = lamp.current;
    if (!el || !s || !g) return;
    let raf = 0, tx = VB_W / 2, ty = VB_H / 2, x = tx, y = ty, on = false;
    const step = () => {
      raf = 0;
      x += (tx - x) * 0.16; y += (ty - y) * 0.16;
      g.setAttribute('cx', x.toFixed(1)); g.setAttribute('cy', y.toFixed(1));
      if (Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3) raf = requestAnimationFrame(step);
    };
    const move = (e: PointerEvent) => {
      const r = s.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width) * VB_W; ty = ((e.clientY - r.top) / r.height) * VB_H;
      if (!on) { on = true; el.dataset.lamp = '1'; x = tx; y = ty; }
      if (!raf) raf = requestAnimationFrame(step);
    };
    const leave = () => { on = false; el.dataset.lamp = '0'; };
    el.addEventListener('pointermove', move, { passive: true });
    el.addEventListener('pointerleave', leave);
    // the travelling band is an SVG animation: stop it whenever the wordmark is off screen
    const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) s.unpauseAnimations(); else s.pauseAnimations(); });
    io.observe(el);
    return () => { cancelAnimationFrame(raf); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); io.disconnect(); };
  }, []);

  return (
    <div ref={box} className="ft-word" data-lamp="0">
      <svg ref={svg} viewBox={`0 0 ${VB_W} ${VB_H}`} role="img" aria-label="Bharath Lighthouse" preserveAspectRatio="xMidYMax meet">
        <defs>
          <linearGradient id="ftw-base" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#dfe7f2" stopOpacity="0.2" />
            <stop offset="1" stopColor="#dfe7f2" stopOpacity="0.045" />
          </linearGradient>
          <linearGradient id="ftw-band" gradientUnits="userSpaceOnUse" x1="-260" y1="0" x2="0" y2="40">
            <stop offset="0" stopColor="#cfe2ff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#e9f2ff" stopOpacity="0.5" />
            <stop offset="1" stopColor="#cfe2ff" stopOpacity="0" />
            <animateTransform attributeName="gradientTransform" type="translate" values="-120 0; 1160 0; 1160 0" keyTimes="0; 0.62; 1" dur="11s" repeatCount="indefinite" />
          </linearGradient>
          <radialGradient id="ftw-lamp" ref={lamp} gradientUnits="userSpaceOnUse" cx={VB_W / 2} cy={VB_H / 2} r="150">
            <stop offset="0" stopColor="#f2f7ff" stopOpacity="0.9" />
            <stop offset="0.38" stopColor="#a9d6ff" stopOpacity="0.32" />
            <stop offset="1" stopColor="#a9d6ff" stopOpacity="0" />
          </radialGradient>
          <g id="ftw-shape">
            <path d={WORD_BHARATH} fillRule="evenodd" />
            <path d={WORD_LIGHTHOUSE} fillRule="evenodd" transform={`translate(${LH_DX} ${LH_DY})`} />
          </g>
        </defs>
        <use href="#ftw-shape" fill="url(#ftw-base)" />
        <use href="#ftw-shape" fill="url(#ftw-band)" />
        <use href="#ftw-shape" fill="url(#ftw-lamp)" className="ft-word-lamp" />
      </svg>
    </div>
  );
}
