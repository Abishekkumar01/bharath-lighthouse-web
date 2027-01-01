import { MARK_B, MARK_DOTS, MARK_EXTENT, WORD_BHARATH, WORD_H, WORD_LIGHTHOUSE, WORD_W } from '@/lib/logoData';

type MarkProps = {
  size?: number;
  disc?: string;
  letter?: string;
  dots?: string;
  className?: string;
  title?: string;
};

/** The official Bharath Lighthouse mark (traced from the brand files): halftone ring + "B" disc. */
export function LogoMark({ size = 40, disc = '#eef2fa', letter = '#090b0f', dots = '#eef2fa', className, title = 'Bharath Lighthouse' }: MarkProps) {
  const e = MARK_EXTENT + 0.05;
  return (
    <svg width={size} height={size} viewBox={`${-e} ${-e} ${2 * e} ${2 * e}`} className={className} role="img" aria-label={title} shapeRendering="geometricPrecision">
      <g fill={dots}>
        {MARK_DOTS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}
      </g>
      <circle cx={0} cy={0} r={1} fill={disc} />
      <path d={MARK_B} fill={letter} fillRule="evenodd" />
    </svg>
  );
}

type WordProps = { height?: number; bharath?: string; lighthouse?: string; className?: string };

/** "bharath lighthouse" wordmark (traced letterforms). */
export function LogoWord({ height = 26, bharath = '#eef2fa', lighthouse = '#9098A8', className }: WordProps) {
  return (
    <svg height={height} viewBox={`0 0 ${WORD_W} ${WORD_H}`} className={className} aria-hidden="true" shapeRendering="geometricPrecision">
      <path d={WORD_BHARATH} fill={bharath} fillRule="evenodd" />
      <path d={WORD_LIGHTHOUSE} fill={lighthouse} fillRule="evenodd" />
    </svg>
  );
}

export function LogoLockup({ height = 34, className }: { height?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-3 ${className ?? ''}`}>
      <LogoMark size={height} />
      <LogoWord height={height * 0.78} />
    </span>
  );
}
