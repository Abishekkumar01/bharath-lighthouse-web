'use client';
import { usePathname } from 'next/navigation';
import { MARK_DOTS, MARK_EXTENT } from '@/lib/logoData';
import { requestReturn } from './LoopReturn';

const E = MARK_EXTENT + 0.05;
// the mark's ring, ordered clockwise from the top so it can charge on hover like the loop-back ring
const RING = MARK_DOTS.map(([x, y, r]) => ({ x, y, r, a: ((Math.atan2(x, -y) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) }));

/**
 * "Back to the beginning": the same transition as scrolling past the end (LoopReturn: the page is drawn up,
 * the film rewinds under cover, Lenis is stopped and restarted). A footer module: the ring charges on hover.
 */
export default function FooterReturn() {
  const home = usePathname() === '/';
  return (
    <button type="button" onClick={() => requestReturn('button')} className="ft-return" data-light data-sfx="none">
      <span className="ft-return-ring" aria-hidden>
        <svg viewBox={`${-E} ${-E} ${2 * E} ${2 * E}`}>
          <g>{RING.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} style={{ ['--a' as string]: d.a.toFixed(3) }} />)}</g>
          <circle className="ft-return-disc" cx={0} cy={0} r={1} />
          <path className="ft-return-arrow" d="M0 0.48 L0 -0.46 M-0.36 -0.12 L0 -0.48 L0.36 -0.12" />
        </svg>
      </span>
      <span className="ft-return-text">
        <span className="ft-return-title">{home ? 'Back to the beginning' : 'Back to the top'}</span>
        <span className="ft-return-sub">{home ? 'The film plays again from the first frame' : 'Return to the start of this page'}</span>
      </span>
    </button>
  );
}
