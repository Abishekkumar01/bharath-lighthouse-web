/* Small geometry helpers shared by the data-page diagrams. */

/** Panel outline with soft rounded corners (radius from `c`). Once a chamfer (two corners cut); the cut corners read
 *  as machine-made, so every data diagram now uses the same rounded panel as the rest of the site. */
export const cham = (x: number, y: number, w: number, h: number, c = 10) => {
  const r = Math.min(c * 0.8, w / 2, h / 2);
  return `M${x + r},${y} H${x + w - r} A${r},${r} 0 0 1 ${x + w},${y + r} V${y + h - r} A${r},${r} 0 0 1 ${x + w - r},${y + h} H${x + r} A${r},${r} 0 0 1 ${x},${y + h - r} V${y + r} A${r},${r} 0 0 1 ${x + r},${y} Z`;
};

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** progress of `t` through the window [a, b] */
export const win = (t: number, a: number, b: number) => clamp01((t - a) / Math.max(1e-6, b - a));
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
export const easeInOut = (t: number) => { const x = clamp01(t); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };

/** Split text into user-perceived characters (keeps Kannada conjuncts whole while typing). */
export function graphemes(s: string): string[] {
  try {
    const Seg = (Intl as unknown as { Segmenter?: new (l: string, o: { granularity: string }) => { segment: (s: string) => Iterable<{ segment: string }> } }).Segmenter;
    if (Seg) return Array.from(new Seg('kn', { granularity: 'grapheme' }).segment(s), (x) => x.segment);
  } catch { /* fall through */ }
  return Array.from(s);
}

export const fmtIN = (n: number) => Math.round(n).toLocaleString('en-IN');

/** Path length, measured once per path (getTotalLength is not free every frame). */
const LEN = new WeakMap<SVGGeometryElement, number>();
export const lenOf = (p: SVGGeometryElement) => { let l = LEN.get(p); if (l === undefined) { l = p.getTotalLength(); LEN.set(p, l); } return l; };
