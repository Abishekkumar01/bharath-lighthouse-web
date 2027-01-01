/* ==================================================================
   One light rig for every world.

   three.js compiles a separate shader program for every combination
   of light counts in the scene. If each world brought its own lights,
   every world change would force all visible materials to recompile:
   a 1–3 s freeze on integrated graphics. Instead the scene always has
   exactly this rig (1 ambient, 1 hemisphere, 2 directional, 2 point
   lights) and a fog, and each world only retunes colours, intensities
   and positions. All programs are compiled once, behind the loader.
   ================================================================== */

type V3 = [number, number, number];
export type RigSpec = {
  bg: string;
  fog: [string, number]; // FogExp2 colour, density (0 = clear)
  amb: [string, number];
  hemi: [string, string, number]; // sky, ground, intensity
  d1: [string, number, V3];
  d2: [string, number, V3];
  /** point lights: colour, intensity, position, distance; follow = position is relative to the camera */
  p1: [string, number, V3, number, boolean?];
  p2: [string, number, V3, number, boolean?];
  /** environment-map strength multiplier for this world */
  env?: number;
};

export const RIG: Record<string, RigSpec> = {
  ring: {
    bg: '#040507', fog: ['#040507', 0.018], amb: ['#ffffff', 0.08], hemi: ['#a9c4ee', '#05060a', 0.25],
    d1: ['#eef3ff', 2.2, [4, 6, 10]], d2: ['#3d7dff', 1.1, [-6, -3, -4]],
    // p1 travels just ahead of the camera, so every ring is lit as you reach it
    p1: ['#7fb0ff', 15, [0, 0.6, -6], 22, true], p2: ['#cfe2ff', 40, [0, 2, 9], 0, false],
  },
  india: {
    bg: '#040507', fog: ['#040507', 0.006], amb: ['#ffffff', 0.05], hemi: ['#9fb6dd', '#040507', 0.18],
    d1: ['#dfe8ff', 0.7, [-20, 40, 30]], d2: ['#3d7dff', 0.5, [30, 10, -30]],
    p1: ['#4f8fff', 0, [0, 10, 0], 0, false], p2: ['#cfe2ff', 0, [0, 0, 0], 0, false],
  },
  soudha: {
    bg: '#040507', fog: ['#05070b', 0.0065], amb: ['#ffffff', 0.04], hemi: ['#8fb4ff', '#06080c', 0.16],
    d1: ['#e8eeff', 1.3, [-34, 44, 40]], d2: ['#4d8dff', 0.9, [30, 22, -40]],
    p1: ['#d6e4ff', 2200, [0, 16, 46], 0, false], p2: ['#3d86ff', 160, [0, 18, 0], 0, false],
  },
  core: {
    bg: '#040507', fog: ['#040507', 0.008], amb: ['#ffffff', 0.16], hemi: ['#a9c0e6', '#040507', 0.32],
    d1: ['#e3ecff', 1.5, [14, 24, 18]], d2: ['#3d7dff', 0.7, [-16, 6, -12]],
    p1: ['#5aa0ff', 60, [0, 0.6, 0], 0, false], p2: ['#cfe2ff', 0, [0, 0, 0], 0, false],
  },
  compute: {
    bg: '#040507', fog: ['#05070b', 0.05], amb: ['#ffffff', 0.04], hemi: ['#bcd3ff', '#0a0e16', 0.34],
    d1: ['#dfe9ff', 0.5, [2, 10, 4]], d2: ['#6f9bff', 0.25, [-4, 6, -10]],
    // a soft light that walks with the visitor, plus a cool key over the tray
    p1: ['#dfe9ff', 6.5, [0.4, 0.9, 0.6], 11, true], p2: ['#9cc4ff', 2.2, [-0.5, 1.9, -5.0], 3.0, false],
  },
  network: {
    bg: '#0a1222', fog: ['#13213d', 0.0042], amb: ['#ffffff', 0.06], hemi: ['#8fb0e8', '#0a1222', 0.3],
    d1: ['#a9c8ff', 0.6, [-40, 60, 20]], d2: ['#2f6fff', 0.8, [50, 12, -60]],
    p1: ['#3d86ff', 0, [0, 10, 0], 0, false], p2: ['#cfe2ff', 0, [0, 0, 0], 0, false],
  },
  logo: {
    bg: '#040507', fog: ['#040507', 0.0], amb: ['#ffffff', 0.15], hemi: ['#cfdcf5', '#05060a', 0.2],
    d1: ['#eef3ff', 2.4, [3, 5, 9]], d2: ['#3d86ff', 0.6, [-6, -2, 4]],
    p1: ['#3d86ff', 60, [-6, -2, 6], 0, false], p2: ['#cfe2ff', 0, [0, 0, 0], 0, false],
  },
};
