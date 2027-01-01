import { heroKeys, SUBJECT } from '@/components/three/director';
import { MARK_EXTENT } from '@/lib/logoData';

/** Where the hero's 3D mark sits on screen in its opening frame, in CSS px. */
export type MarkLayout = { W: number; H: number; cx: number; cy: number; disc: number; ring: number };

type V3 = [number, number, number];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/**
 * Projects the mark (disc of radius 1 at the origin, facing +z) through the hero's first camera key,
 * using the same framing rules as the Stage rig (portrait re-centring and lens widening).
 * The loader draws its logo here so the hand-over is a match-cut onto the real 3D mark.
 */
export function heroMarkLayout(W: number, H: number): MarkLayout {
  const key = heroKeys(W / Math.max(1, H))[0];
  const pos = key[1] as V3;
  const tgt: V3 = [key[2][0], key[2][1], key[2][2]];
  const fov0 = key[3] ?? 40;
  const asp = W / Math.max(1, H);
  const tall = Math.min(1, Math.max(0, (1.25 - asp) / 0.6));
  const sj = SUBJECT.hero as V3 | undefined;
  if (tall > 0 && sj) {
    tgt[0] += (sj[0] - tgt[0]) * 0.85 * tall;
    tgt[2] += (sj[2] - tgt[2]) * 0.85 * tall;
    tgt[1] += tall * Math.hypot(pos[0] - sj[0], pos[1] - sj[1], pos[2] - sj[2]) * 0.1;
  }
  const fov = asp < 1.25
    ? Math.min(78, (2 * Math.atan(Math.tan((fov0 * Math.PI) / 360) * (1.25 / asp) * 0.82) * 180) / Math.PI)
    : fov0;
  // camera basis, as Object3D.lookAt builds it for a camera
  const z = norm(sub(pos, tgt));
  const x = norm(cross([0, 1, 0], z));
  const y = cross(z, x);
  const f = 1 / Math.tan((fov * Math.PI) / 360);
  const project = (p: V3): [number, number] => {
    const v = sub(p, pos);
    const zv = -dot(v, z);
    const nx = ((dot(v, x) / zv) * f) / asp;
    const ny = (dot(v, y) / zv) * f;
    return [((nx + 1) / 2) * W, ((1 - ny) / 2) * H];
  };
  const c = project([0, 0, 0]);
  const r = project([1, 0, 0]);
  const l = project([-1, 0, 0]);
  const disc = (r[0] - l[0]) / 2;
  return { W, H, cx: c[0], cy: c[1], disc, ring: disc * MARK_EXTENT };
}
