import {
  BoxGeometry, BufferGeometry, CanvasTexture, Color, CubicBezierCurve3, Float32BufferAttribute, Group, InstancedMesh, LinearFilter, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, SRGBColorSpace, TubeGeometry, Vector3, type Curve,
} from 'three';
import { edges, grilleTexture, mat, rbox } from './kit';

/* Reusable machine parts for the product miniatures: an accelerator sled (modules under heat-sink
   fins, each with a light strip), a stack of standard servers behind perforated bezels, a lit
   screen whose face is drawn on a canvas, and light that travels along a tube. */

const o = new Object3D();
const c = new Color();

export type Sled = { group: Group; strips: InstancedMesh; tops: InstancedMesh; count: number; pos: [number, number][] };
/** an open chassis with cols × rows accelerator modules; strips/tops are lit per module with setSled */
export function buildSled(cols = 4, rows = 2, pitchX = 0.46, pitchZ = 0.54, fin = 12): Sled {
  const g = new Group();
  const w = cols * pitchX + 0.12, d = rows * pitchZ + 0.1;
  const chassis = new Mesh(rbox(w, 0.14, d, 0.03), mat.dark()); chassis.position.y = 0.07;
  const lip = edges(rbox(w + 0.01, 0.141, d + 0.01, 0.03, 1), '#a9d6ff', 0.18, 40); lip.position.y = 0.07;
  const ft = grilleTexture().clone(); ft.repeat.set(Math.round(w * 7), 1.3); ft.needsUpdate = true;
  const front = new Mesh(rbox(w - 0.05, 0.12, 0.03, 0.01), new MeshStandardMaterial({ map: ft, color: '#dfe6ef', metalness: 0.55, roughness: 0.42 }));
  front.position.set(0, 0.075, d / 2 + 0.005);
  g.add(chassis, lip, front);
  const n = cols * rows, pos: [number, number][] = [];
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) pos.push([-(cols - 1) * pitchX / 2 + k * pitchX, -(rows - 1) * pitchZ / 2 + r * pitchZ]);
  const bases = new InstancedMesh(rbox(pitchX - 0.08, 0.05, pitchZ - 0.12, 0.01, 2), mat.graphite('#232b38'), n);
  const fins = new InstancedMesh(new BoxGeometry(0.0075, 0.09, pitchZ - 0.16), mat.alu(), n * fin);
  const strips = new InstancedMesh(new BoxGeometry(pitchX - 0.16, 0.007, 0.012), mat.glow('#a9d6ff', 1), n);
  const tops = new InstancedMesh(new BoxGeometry(pitchX - 0.1, 0.002, pitchZ - 0.14), mat.glow('#3d8bff', 1), n);
  const fw = pitchX - 0.14;
  pos.forEach(([x, z], m) => {
    o.position.set(x, 0.165, z); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix(); bases.setMatrixAt(m, o.matrix);
    for (let f = 0; f < fin; f++) { o.position.set(x - fw / 2 + f * (fw / (fin - 1)), 0.235, z); o.updateMatrix(); fins.setMatrixAt(m * fin + f, o.matrix); }
    o.position.set(x, 0.195, z + (pitchZ - 0.12) / 2 + 0.005); o.updateMatrix(); strips.setMatrixAt(m, o.matrix);
    o.position.set(x, 0.284, z); o.updateMatrix(); tops.setMatrixAt(m, o.matrix);
  });
  g.add(bases, fins, strips, tops);
  setSled({ group: g, strips, tops, count: n, pos }, () => 0, 0);
  return { group: g, strips, tops, count: n, pos };
}
/** light the modules: level(m) in 0..1 per module, t for the pulse */
export function setSled(s: Sled, level: (m: number) => number, t: number) {
  for (let m = 0; m < s.count; m++) {
    const on = level(m);
    const pulse = 0.55 + 0.45 * Math.max(0, Math.sin(t * 3.2 - m * 0.7)) ** 2;
    const k = 0.08 + on * (0.55 + 0.8 * pulse);
    c.setRGB(0.66 * k, 0.84 * k, 1.0 * k); s.strips.setColorAt(m, c);
    const g = on * (0.12 + 0.24 * pulse);
    c.setRGB(0.45 * g, 0.7 * g, 1.0 * g); s.tops.setColorAt(m, c);
  }
  if (s.strips.instanceColor) s.strips.instanceColor.needsUpdate = true;
  if (s.tops.instanceColor) s.tops.instanceColor.needsUpdate = true;
}

export type Servers = { group: Group; leds: InstancedMesh; bars: InstancedMesh; units: number };
/** `units` standard servers stacked, w × d footprint, each with a bezel, handles, three lights and a light bar */
export function buildServers(units = 2, w = 0.98, d = 1.0, uh = 0.17): Servers {
  const g = new Group();
  const bt = grilleTexture().clone(); bt.repeat.set(Math.round(w * 7.5), 1.3); bt.needsUpdate = true;
  const bez = new MeshStandardMaterial({ map: bt, color: '#dfe6ef', metalness: 0.55, roughness: 0.42 });
  const leds = new InstancedMesh(new BoxGeometry(0.026, 0.026, 0.012), mat.led('#ffffff'), units * 3);
  const bars = new InstancedMesh(new BoxGeometry(w * 0.55, 0.006, 0.006), mat.glow('#a9d6ff', 1), units);
  for (let k = 0; k < units; k++) {
    const y = uh / 2 + 0.005 + k * (uh + 0.02);
    const b = new Mesh(rbox(w, uh, d, 0.02), mat.graphite()); b.position.y = y;
    const f = new Mesh(rbox(w - 0.04, uh - 0.02, 0.03, 0.01), bez); f.position.set(0, y, d / 2 + 0.01);
    g.add(b, f);
    [-1, 1].forEach((s) => { const h = new Mesh(rbox(0.03, uh * 0.76, 0.045, 0.01), mat.alu()); h.position.set(s * (w / 2 - 0.05), y, d / 2 + 0.035); g.add(h); });
    for (let j = 0; j < 3; j++) { o.position.set(w * 0.3 - j * 0.045, y + uh * 0.2, d / 2 + 0.03); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix(); leds.setMatrixAt(k * 3 + j, o.matrix); }
    o.position.set(-w * 0.12, y - uh / 2 + 0.018, d / 2 + 0.03); o.updateMatrix(); bars.setMatrixAt(k, o.matrix);
  }
  g.add(leds, bars);
  const s = { group: g, leds, bars, units };
  setServers(s, 0, 0);
  return s;
}
/** busy in 0..1: activity lights flicker and the bars brighten with it */
export function setServers(s: Servers, busy: number, t: number) {
  for (let k = 0; k < s.units; k++) {
    for (let j = 0; j < 3; j++) {
      const act = j === 1 ? (busy > 0.1 && Math.sin(t * (9 + k) + k * 2.1) > 0 ? 1 : 0.15) : j === 2 ? 0.35 + 0.65 * busy : 0.75;
      if (j === 0) c.setRGB(0.55, 0.85, 1.6); else c.setRGB(0.6 * act, 1.0 * act, 2.0 * act);
      s.leds.setColorAt(k * 3 + j, c);
    }
    const lv = 0.12 + 0.5 * busy * (0.7 + 0.3 * Math.sin(t * 1.3 + k));
    c.setRGB(0.66 * lv, 0.84 * lv, 1.0 * lv); s.bars.setColorAt(k, c);
  }
  if (s.leds.instanceColor) s.leds.instanceColor.needsUpdate = true;
  if (s.bars.instanceColor) s.bars.instanceColor.needsUpdate = true;
}

export type Screen = { mesh: Mesh; ctx: CanvasRenderingContext2D; tex: CanvasTexture; W: number; H: number; frame: Group };
/** a thin lit panel whose face is a canvas (redraw with draw(ctx), then tex.needsUpdate = true) */
export function buildScreen(w: number, h: number, px = 512): Screen {
  const W = px, H = Math.round(px * h / w);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d')!;
  const tex = new CanvasTexture(cv); tex.colorSpace = SRGBColorSpace; tex.minFilter = LinearFilter; tex.anisotropy = 4;
  const frame = new Group();
  const body = new Mesh(rbox(w + 0.05, h + 0.05, 0.035, 0.018), mat.graphite('#141a24'));
  const mesh = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true }));
  mesh.position.z = 0.019;
  frame.add(body, mesh);
  return { mesh, ctx, tex, W, H, frame };
}

/** rounded rectangle path on a 2D canvas */
export function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

export type Stream = { tube: Mesh; curve: Curve<Vector3>; dots: InstancedMesh; n: number };
/** a soft cable from a to b (sagging or arching by `lift`) with `n` lights that run along it */
export function buildStream(a: Vector3, b: Vector3, lift = 0.3, n = 3, radius = 0.012): Stream {
  const m1 = a.clone().lerp(b, 0.33); m1.y += lift; const m2 = a.clone().lerp(b, 0.66); m2.y += lift;
  const curve = new CubicBezierCurve3(a, m1, m2, b);
  const tube = new Mesh(new TubeGeometry(curve, 40, radius, 8, false), new MeshStandardMaterial({ color: '#1e2633', metalness: 0.6, roughness: 0.4 }));
  const dots = new InstancedMesh(new BoxGeometry(0.035, 0.035, 0.035), new MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), n);
  return { tube, curve, dots, n };
}
const tmp = new Vector3();
/** run the lights: on in 0..1, speed in loops per second, dir 1 forward / -1 back */
export function setStream(s: Stream, on: number, t: number, speed = 0.35, dir = 1) {
  for (let i = 0; i < s.n; i++) {
    let u = ((t * speed + i / s.n) % 1); if (dir < 0) u = 1 - u;
    s.curve.getPoint(u, tmp);
    o.position.copy(tmp); o.rotation.set(0, 0, 0);
    const k = on * Math.sin(u * Math.PI);
    o.scale.setScalar(k < 0.03 ? 0.0001 : 0.6 + 0.4 * k); o.updateMatrix(); s.dots.setMatrixAt(i, o.matrix);
    c.setRGB(0.8 * k + 0.05, 0.95 * k + 0.05, 1.5 * k + 0.08); s.dots.setColorAt(i, c);
  }
  s.dots.instanceMatrix.needsUpdate = true; if (s.dots.instanceColor) s.dots.instanceColor.needsUpdate = true;
  (s.tube.material as MeshStandardMaterial).emissive.setRGB(0.05 * on, 0.12 * on, 0.3 * on);
}

/** a flat lit line strip (for loss curves, forecasts) built from points, drawn up to a fraction */
export function lineGeo(pts: Vector3[]) {
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pts.flatMap((p) => [p.x, p.y, p.z]), 3));
  return g;
}
