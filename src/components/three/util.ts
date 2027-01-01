import * as THREE from 'three';

/* ---------- 2D simplex noise (deterministic) ---------- */
const grad = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];
const perm = new Uint8Array(512);
{
  const p = new Uint8Array(256); for (let i = 0; i < 256; i++) p[i] = i;
  let s = 1337; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
}
const F2 = 0.5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6;
export function noise2(x: number, y: number) {
  const s = (x + y) * F2; const i = Math.floor(x + s), j = Math.floor(y + s);
  const t = (i + j) * G2; const x0 = x - (i - t), y0 = y - (j - t);
  const i1 = x0 > y0 ? 1 : 0, j1 = x0 > y0 ? 0 : 1;
  const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2, x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2;
  const ii = i & 255, jj = j & 255;
  const c = (gx: number[], dx: number, dy: number) => { const tt = 0.5 - dx * dx - dy * dy; return tt < 0 ? 0 : tt ** 4 * (gx[0] * dx + gx[1] * dy); };
  return 70 * (c(grad[perm[ii + perm[jj]] & 7], x0, y0) + c(grad[perm[ii + i1 + perm[jj + j1]] & 7], x1, y1) + c(grad[perm[ii + 1 + perm[jj + 1]] & 7], x2, y2));
}
export function fbm(x: number, y: number, oct = 5) {
  let a = 0.5, f = 1, v = 0;
  for (let o = 0; o < oct; o++) { v += a * noise2(x * f, y * f); f *= 2.03; a *= 0.5; }
  return v;
}

/** seeded RNG */
export function rng(seed = 7) {
  let s = seed >>> 0 || 1;
  return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909)), ((s ^= s >>> 16) >>> 0) / 4294967296);
}

/**
 * Build one merged ribbon mesh from many polylines.
 * up: the ribbon's face normal direction (Y for ground-hugging streams).
 */
export function buildRibbons(lines: THREE.Vector3[][], widths: number[], seeds: number[], up: THREE.Vector3 | ((p: THREE.Vector3) => THREE.Vector3) = new THREE.Vector3(0, 1, 0), gains?: number[]) {
  // drop consecutive duplicates: a zero-length segment would give a NaN tangent
  lines = lines.map((l) => l.filter((p, i) => i === 0 || p.distanceToSquared(l[i - 1]) > 1e-10));
  let nv = 0, ni = 0;
  for (const l of lines) { nv += l.length * 2; ni += (l.length - 1) * 6; }
  const pos = new Float32Array(nv * 3), at = new Float32Array(nv), side = new Float32Array(nv), sd = new Float32Array(nv), gn = new Float32Array(nv);
  const idx = new Uint32Array(ni);
  const tan = new THREE.Vector3(), sv = new THREE.Vector3();
  let v = 0, k = 0;
  lines.forEach((l, li) => {
    const n = l.length, w = widths[li], base = v;
    for (let i = 0; i < n; i++) {
      const a = l[Math.max(0, i - 1)], b = l[Math.min(n - 1, i + 1)];
      tan.subVectors(b, a);
      if (tan.lengthSq() < 1e-12) tan.set(1, 0, 0); else tan.normalize();
      sv.crossVectors(tan, typeof up === 'function' ? up(l[i]) : up);
      if (sv.lengthSq() < 1e-12) sv.set(0, 0, 1); else sv.normalize();
      sv.multiplyScalar(w * 0.5);
      const p = l[i], t = i / (n - 1);
      for (const s of [-1, 1]) {
        pos[v * 3] = p.x + sv.x * s; pos[v * 3 + 1] = p.y + sv.y * s; pos[v * 3 + 2] = p.z + sv.z * s;
        at[v] = t; side[v] = s; sd[v] = seeds[li]; gn[v] = gains ? gains[li] : 1; v++;
      }
      if (i < n - 1) {
        const q = base + i * 2;
        idx[k++] = q; idx[k++] = q + 1; idx[k++] = q + 2; idx[k++] = q + 1; idx[k++] = q + 3; idx[k++] = q + 2;
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aT', new THREE.BufferAttribute(at, 1));
  g.setAttribute('aSide', new THREE.BufferAttribute(side, 1));
  g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1));
  g.setAttribute('aGain', new THREE.BufferAttribute(gn, 1));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  return g;
}
