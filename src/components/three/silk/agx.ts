import * as THREE from 'three';

/*
 * The film is tone mapped with AgX after bloom (see Stage). AgX deliberately desaturates bright, saturated colour, so
 * a plain sRGB saffron comes out of the pipeline as a muddy salmon (#E8711C shows as rgb 203,130,81). agxInput()
 * finds the linear value (wide gamut, so one channel may be slightly negative) that comes out as the wanted display
 * colour. It mirrors three's AgXToneMapping and the sRGB output encoding.
 */

type V3 = [number, number, number];
// matrices as columns, like GLSL mat3(vec3, vec3, vec3)
const S2R: V3[] = [[0.6274, 0.0691, 0.0164], [0.3293, 0.9195, 0.088], [0.0433, 0.0113, 0.8956]];
const INSET: V3[] = [[0.856627153315983, 0.137318972929847, 0.11189821299995], [0.0951212405381588, 0.761241990602591, 0.0767994186031903], [0.0482516061458583, 0.101439036467562, 0.811302368396859]];
const OUTSET: V3[] = [[1.1271005818144368, -0.1413297634984383, -0.14132976349843826], [-0.11060664309660323, 1.157823702216272, -0.11060664309660294], [-0.016493938717834573, -0.016493938717834257, 1.2519364065950405]];
const MIN_EV = -12.47393, MAX_EV = 4.026069;

const mul = (M: V3[], v: V3): V3 => [0, 1, 2].map((i) => M[0][i] * v[0] + M[1][i] * v[1] + M[2][i] * v[2]) as V3;

function inverse(M: V3[]): V3[] {
  const a = M[0][0], b = M[1][0], c = M[2][0], d = M[0][1], e = M[1][1], f = M[2][1], g = M[0][2], h = M[1][2], i = M[2][2];
  const det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  const r = [[(e * i - f * h) / det, (c * h - b * i) / det, (b * f - c * e) / det], [(f * g - d * i) / det, (a * i - c * g) / det, (c * d - a * f) / det], [(d * h - e * g) / det, (b * g - a * h) / det, (a * e - b * d) / det]];
  return [[r[0][0], r[1][0], r[2][0]], [r[0][1], r[1][1], r[2][1]], [r[0][2], r[1][2], r[2][2]]];
}
const R2S = inverse(S2R);

const contrast = (x: number) => { const x2 = x * x, x4 = x2 * x2; return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232; };
const encode = (x: number) => (x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055);
const decode = (x: number) => (x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4));

/** linear sRGB in → displayed sRGB (0–1) out, as the film's pipeline does it */
export function agxDisplay(c: V3): V3 {
  let v = mul(INSET, mul(S2R, c));
  v = v.map((x) => Math.min(1, Math.max(0, (Math.log2(Math.max(x, 1e-10)) - MIN_EV) / (MAX_EV - MIN_EV)))) as V3;
  v = mul(OUTSET, v.map(contrast) as V3);
  v = mul(R2S, v.map((x) => Math.pow(Math.max(0, x), 2.2)) as V3);
  return v.map((x) => encode(Math.min(1, Math.max(0, x)))) as V3;
}

/** the linear input that the film displays as `hex` (Gauss–Newton on the forward curve) */
export function agxInput(hex: string): THREE.Color {
  const t = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255) as V3;
  const x = t.map((v) => decode(v) + 0.01) as V3;
  const res = (p: V3) => agxDisplay(p).map((v, k) => v - t[k]) as V3;
  for (let it = 0; it < 120; it++) {
    const r = res(x);
    if (Math.abs(r[0]) + Math.abs(r[1]) + Math.abs(r[2]) < 1e-6) break;
    const J: number[][] = [[], [], []];
    for (let j = 0; j < 3; j++) {
      const xp = x.slice() as V3; xp[j] += 1e-4;
      const rp = res(xp);
      for (let k = 0; k < 3; k++) J[k][j] = (rp[k] - r[k]) / 1e-4;
    }
    const A = J.map((row, k) => [...row, -r[k]]);
    for (let c = 0; c < 3; c++) {
      let p = c;
      for (let k = c + 1; k < 3; k++) if (Math.abs(A[k][c]) > Math.abs(A[p][c])) p = k;
      [A[c], A[p]] = [A[p], A[c]];
      if (Math.abs(A[c][c]) < 1e-12) continue;
      for (let k = 0; k < 3; k++) if (k !== c) { const m = A[k][c] / A[c][c]; for (let l = c; l < 4; l++) A[k][l] -= m * A[c][l]; }
    }
    for (let j = 0; j < 3; j++) if (Math.abs(A[j][j]) > 1e-12) x[j] += 0.6 * (A[j][3] / A[j][j]);
  }
  return new THREE.Color().setRGB(x[0], x[1], x[2], THREE.LinearSRGBColorSpace);
}
