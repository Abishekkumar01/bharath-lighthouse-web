'use client';
/* A draggable sphere of photo tiles that settles the nearest one forward.
   Adapted from React Bits' InfiniteMenu (TS-TW) for Bharath Lighthouse:
   chamfered tiles (the site's panel shape), a cool monochrome treatment for every tile but
   the one in focus, an ice rim on the focused tile, and a network of hairline "wires" between
   neighbouring tiles with signals travelling along them, so the gallery reads as one connected
   body of work rather than a pile of photos. Raw WebGL2: two draw calls, DPR capped at 1.5 (2 on phones),
   sleeps when off-screen. */
import React, { useEffect, useRef, useState } from 'react';

export type SphereItem = { tile: string; title?: string };
export type SphereControl = { step: (dir: 1 | -1) => void };
export type SphereLayout = 'side' | 'stacked';

export interface GallerySphereProps<T extends SphereItem> {
  items: T[];
  count?: number;
  tileSize?: number;
  zoom?: number;
  pullBack?: number;
  stretch?: number;
  inertia?: number;
  autoplay?: number;
  dim?: number;
  intro?: boolean;
  /** phones: tiles are laid along one spiral and carry the photos in order, so stepping and autoplay walk through every photo once before any repeats */
  sequence?: boolean;
  /** overlay rendered inside the sphere's root (it can read the --g-tile CSS variable: the focused tile's radius in px) */
  renderOverlay?: (item: T, index: number, moving: boolean, layout: SphereLayout) => React.ReactNode;
  onActiveChange?: (item: T, index: number) => void;
  onItemClick?: (item: T, index: number) => void;
  onMovingChange?: (moving: boolean) => void;
  controlRef?: React.MutableRefObject<SphereControl | null>;
  /** stacked layout: px from the top of the sphere that UI above it occupies (the photo stays clear of it) */
  reserveTop?: () => number;
  className?: string;
  label?: string;
}

const TILE_VS = `#version 300 es
in vec2 aCorner;
in vec4 aTile;
uniform vec4 uOrientation;
uniform mat4 uProjection;
uniform float uCamera;
uniform float uRadius;
uniform float uTileRadius;
uniform vec4 uSpin;
uniform float uStretch;
uniform float uShift;
uniform float uFlat;
out vec2 vUv;
out float vFront;
out float vItem;
vec3 rotate(vec4 q, vec3 v) { vec3 t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
void main() {
  vec3 center = normalize(rotate(uOrientation, aTile.xyz));
  vec3 reference = abs(center.y) > 0.999 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
  vec3 tangent = normalize(cross(reference, center));
  vec3 bitangent = cross(center, tangent);
  float front = max(center.z, 0.0);
  vec3 offset = (tangent * aCorner.x + bitangent * aCorner.y) * uTileRadius * mix(0.5, 1.0, front);
  vec3 motion = cross(uSpin.xyz, center);
  float sweep = length(motion);
  if (sweep > 0.0001) {
    vec3 direction = motion / sweep;
    float amount = min(0.9, uSpin.w * uStretch * 0.12) * sweep;
    offset += direction * dot(offset, direction) * amount;
  }
  vec3 world = normalize(center * uRadius + offset) * uRadius * (1.0 + 0.003 * center.z);
  // phones: each photo is a flat plate resting on the globe, so its edges stay straight and the picture is not bowed
  if (uFlat > 0.0) world = mix(world, center * uRadius + offset, uFlat);
  gl_Position = uProjection * vec4(world.xy, world.z - uCamera, 1.0);
  // flat plates are depth-sorted by their centres, so a tilted neighbour can never cut across the photo in front
  if (uFlat > 0.0) { vec4 c4 = uProjection * vec4(center.xy * uRadius, center.z * uRadius - uCamera, 1.0); gl_Position.z = c4.z / c4.w * gl_Position.w; }
  gl_Position.y += uShift * gl_Position.w;
  vUv = aCorner;
  vFront = center.z;
  vItem = aTile.w;
}`;

const TILE_FS = `#version 300 es
precision highp float;
uniform sampler2D uAtlas;
uniform float uCells;
uniform float uInset;
uniform float uChamfer;
uniform float uRound;
uniform float uDim;
uniform float uReveal;
uniform float uFocus0;
uniform float uFocus1;
uniform vec3 uTone;
uniform vec3 uIce;
in vec2 vUv;
in float vFront;
in float vItem;
out vec4 outColor;
void main() {
  vec2 p = vUv;
  // chamfered square: top-left and bottom-right corners cut, like every panel on the site
  float box = max(abs(p.x), abs(p.y)) - 1.0;
  float tl = ((p.y - p.x) - (2.0 - uChamfer)) * 0.70710678;
  float br = ((p.x - p.y) - (2.0 - uChamfer)) * 0.70710678;
  float d = max(box, max(tl, br));
  // phones: soft rounded corners instead of the chamfer
  if (uRound > 0.0) { vec2 q = abs(p) - (1.0 - uRound); d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRound; }
  float aa = max(fwidth(d), 0.0001);
  float mask = 1.0 - smoothstep(-aa, aa, d);
  float alpha = mask * smoothstep(0.05, 0.45, vFront) * uReveal;
  if (alpha < 0.002) discard;
  vec2 cell = vec2(mod(vItem, uCells), floor(vItem / uCells));
  vec2 local = vec2(p.x, -p.y) * 0.5 + 0.5;
  vec4 s = texture(uAtlas, (cell + uInset + local * (1.0 - 2.0 * uInset)) / uCells);
  vec3 col = mix(vec3(0.045, 0.052, 0.068), s.rgb, s.a);
  float focus = smoothstep(uFocus0, uFocus1, vFront);
  // every tile but the focused one is a cool monochrome, darker towards the sphere's edge
  float g = dot(col, vec3(0.2126, 0.7152, 0.0722));
  vec3 cool = g * vec3(0.70, 0.82, 1.0);
  vec3 base = mix(cool, col, focus);
  float depth = smoothstep(0.12, 0.92, vFront);
  base *= mix(0.3, 1.0, depth);
  base = mix(base, uTone, uDim * (1.0 - focus));
  // hairline rim: faint on every tile, a crisp ice edge on the focused one
  float rim = 1.0 - smoothstep(aa * 0.5, aa * 2.4, -d);
  base = mix(base, uIce, rim * mix(0.2 * depth, 0.95, focus));
  outColor = vec4(base * alpha, alpha);
}`;

const WIRE_VS = `#version 300 es
in vec3 aPos;
in float aT;
in vec3 aEdge;
uniform vec4 uOrientation;
uniform mat4 uProjection;
uniform float uCamera;
uniform float uRadius;
uniform float uShift;
out float vFront;
out float vT;
out vec3 vEdge;
vec3 rotate(vec4 q, vec3 v) { vec3 t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
void main() {
  vec3 c = normalize(rotate(uOrientation, aPos));
  vec3 w = c * uRadius * 0.994;
  gl_Position = uProjection * vec4(w.xy, w.z - uCamera, 1.0);
  gl_Position.y += uShift * gl_Position.w;
  vFront = c.z;
  vT = aT;
  vEdge = aEdge;
}`;

const WIRE_FS = `#version 300 es
precision highp float;
uniform float uTime;
uniform float uReveal;
uniform float uFront;
uniform float uSettle;
uniform vec3 uIce;
in float vFront;
in float vT;
in vec3 vEdge;
out vec4 outColor;
void main() {
  float vis = smoothstep(0.3, 0.9, vFront) * uReveal;
  if (vis < 0.002) discard;
  bool fromA = abs(vEdge.x - uFront) < 0.5;
  bool fromB = abs(vEdge.y - uFront) < 0.5;
  float hot = (fromA || fromB) ? 1.0 : 0.0;
  // signals travel along every wire; from the focused tile they run outwards
  float t = fromB ? 1.0 - vT : vT;
  float head = fract(uTime * mix(0.16, 0.55, hot) + vEdge.z);
  float dd = t - head;
  float pulse = exp(-dd * dd * 160.0);
  float a = vis * (0.09 + 0.4 * pulse + hot * uSettle * (0.32 + 0.68 * pulse));
  outColor = vec4(uIce * a, a);
}`;

const GRID = 10;
const RADIUS = 2;
const FOV = (30 * Math.PI) / 180;
const FRONT = [0, 0, 1];
const WIRE_SEG = 12;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const normalize = (v: number[]) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const qMul = (a: number[], b: number[]) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const qAxis = (axis: number[], angle: number) => { const s = Math.sin(angle / 2); return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(angle / 2)]; };
const qNorm = (q: number[]) => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
const rotate = (q: number[], v: number[]) => {
  const t = cross(q, v).map((x) => x * 2); const u = cross(q, t);
  return [v[0] + q[3] * t[0] + u[0], v[1] + q[3] * t[1] + u[1], v[2] + q[3] * t[2] + u[2]];
};
const sphere = (n: number) => {
  const golden = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: n }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / n; const r = Math.sqrt(1 - y * y); return [Math.cos(golden * i) * r, y, Math.sin(golden * i) * r]; });
};
/** points along one spiral from pole to pole (Saff & Kuijlaars): neighbours in the list are neighbours on the sphere */
const spiral = (n: number) => {
  let phi = 0;
  return Array.from({ length: n }, (_, k) => {
    const h = n > 1 ? -1 + (2 * k) / (n - 1) : 0; const r = Math.sqrt(Math.max(0, 1 - h * h));
    if (k > 0 && k < n - 1) phi += 3.6 / Math.sqrt(n * (1 - h * h)); else if (k === n - 1) phi = 0;
    return [Math.cos(phi) * r, -h, Math.sin(phi) * r];
  });
};
const compile = (gl: WebGL2RenderingContext, type: number, src: string) => {
  const s = gl.createShader(type); if (!s) return null;
  gl.shaderSource(s, src); gl.compileShader(s);
  if (gl.getShaderParameter(s, gl.COMPILE_STATUS)) return s;
  console.warn(gl.getShaderInfoLog(s)); gl.deleteShader(s); return null;
};
const link = (gl: WebGL2RenderingContext, vs: string, fs: string) => {
  const v = compile(gl, gl.VERTEX_SHADER, vs); const f = compile(gl, gl.FRAGMENT_SHADER, fs); const p = gl.createProgram();
  if (!v || !f || !p) return null;
  gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
  gl.deleteShader(v); gl.deleteShader(f);
  return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
};
const uniforms = (gl: WebGL2RenderingContext, p: WebGLProgram, names: string[]) =>
  Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(p, n)])) as Record<string, WebGLUniformLocation | null>;

type Engine = { loadItems: (list: SphereItem[]) => void; wake: () => void };

export default function GallerySphere<T extends SphereItem>({
  items, count = 140, tileSize = 0.62, zoom = 1.1, pullBack = 1, stretch = 0.55, inertia = 0.6, autoplay = 4.5, dim = 0.5, intro = true, sequence = false,
  renderOverlay, onActiveChange, onItemClick, onMovingChange, controlRef, reserveTop, className = '', label = 'Gallery',
}: GallerySphereProps<T>) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const [active, setActive] = useState(0);
  const [moving, setMoving] = useState(true);
  const [layout, setLayout] = useState<SphereLayout>('side');
  const settingsRef = useRef({ count, tileSize, zoom, pullBack, stretch, inertia, autoplay, dim, intro, sequence });
  settingsRef.current = { count: clamp(Math.round(count), sequence ? 6 : 12, 400), tileSize, zoom, pullBack, stretch, inertia, autoplay, dim, intro, sequence };
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const cbRef = useRef({ onActiveChange, onItemClick, onMovingChange, reserveTop });
  cbRef.current = { onActiveChange, onItemClick, onMovingChange, reserveTop };

  useEffect(() => {
    const root = rootRef.current; const canvas = canvasRef.current;
    const gl = canvas?.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'high-performance' });
    if (!root || !canvas || !gl) return undefined;
    // --g-tile / --g-shift go on the parent so sibling UI (the section heading) can read them too
    const host = root.parentElement ?? root;
    const tileProg = link(gl, TILE_VS, TILE_FS);
    const wireProg = link(gl, WIRE_VS, WIRE_FS);
    if (!tileProg || !wireProg) return undefined;
    const tu = uniforms(gl, tileProg, ['uOrientation', 'uProjection', 'uCamera', 'uRadius', 'uTileRadius', 'uSpin', 'uStretch', 'uShift', 'uFlat', 'uAtlas', 'uCells', 'uInset', 'uChamfer', 'uRound', 'uDim', 'uReveal', 'uFocus0', 'uFocus1', 'uTone', 'uIce']);
    const wu = uniforms(gl, wireProg, ['uOrientation', 'uProjection', 'uCamera', 'uRadius', 'uShift', 'uTime', 'uReveal', 'uFront', 'uSettle', 'uIce']);

    // tile quad grid (subdivided so the tiles bend with the sphere)
    const corners: number[] = []; const indices: number[] = [];
    for (let y = 0; y <= GRID; y++) for (let x = 0; x <= GRID; x++) corners.push((x / GRID) * 2 - 1, (y / GRID) * 2 - 1);
    for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) { const i = y * (GRID + 1) + x; indices.push(i, i + 1, i + GRID + 1, i + 1, i + GRID + 2, i + GRID + 1); }
    const tileVao = gl.createVertexArray(); gl.bindVertexArray(tileVao);
    const cornerBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.STATIC_DRAW);
    const locC = gl.getAttribLocation(tileProg, 'aCorner'); gl.enableVertexAttribArray(locC); gl.vertexAttribPointer(locC, 2, gl.FLOAT, false, 0, 0);
    const indexBuf = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
    const tileBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tileBuf);
    const locT = gl.getAttribLocation(tileProg, 'aTile'); gl.enableVertexAttribArray(locT); gl.vertexAttribPointer(locT, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(locT, 1);
    gl.bindVertexArray(null);

    const wireVao = gl.createVertexArray(); gl.bindVertexArray(wireVao);
    const wireBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, wireBuf);
    const STRIDE = 7 * 4;
    const locP = gl.getAttribLocation(wireProg, 'aPos'); gl.enableVertexAttribArray(locP); gl.vertexAttribPointer(locP, 3, gl.FLOAT, false, STRIDE, 0);
    const locWT = gl.getAttribLocation(wireProg, 'aT'); gl.enableVertexAttribArray(locWT); gl.vertexAttribPointer(locWT, 1, gl.FLOAT, false, STRIDE, 12);
    const locE = gl.getAttribLocation(wireProg, 'aEdge'); gl.enableVertexAttribArray(locE); gl.vertexAttribPointer(locE, 3, gl.FLOAT, false, STRIDE, 16);
    gl.bindVertexArray(null);
    let wireVerts = 0;

    const atlasTex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlasTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
    gl.useProgram(tileProg); gl.uniform1i(tu.uAtlas, 0);

    // reduced motion keeps the story (intro spin, autoplay, wire pulses) but softens speed and stretch
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const gentle = reduce ? 0.55 : 1;
    const atlas = { canvas: document.createElement('canvas'), cells: 1, cell: 512, request: 0, dirty: false, pending: 0, uploaded: 0 };
    const drag = { active: false, id: -1, x: 0, y: 0, dx: 0, dy: 0, moved: 0, start: 0 };
    const S = {
      width: 1, height: 1, tiles: [] as number[][], assign: [] as number[], count: 0,
      orientation: qNorm([0.08, -0.3, 0, 1]), axis: [0, 1, 0], speed: settingsRef.current.intro ? 3.2 * gentle : 0,
      camera: 0, target: -1, front: 0, shown: -1, moving: true, reveal: 0, hovered: false, focused: false, idle: 0, settle: 0,
      tilePx: 0, layout: 'side' as SphereLayout, shift: 0, phone: false, seq: false, started: false, reserve: 236, reserveAt: -1e9,
    };
    let raf = 0, timer = 0, last = 0, visible = false, near = false, alive = true, shiftShown = -1;
    let queued: SphereItem[] | null = null;

    const buildWires = () => {
      const n = S.tiles.length; const edges = new Map<string, [number, number]>();
      for (let i = 0; i < n; i++) {
        const near3 = S.tiles.map((o, j) => [j === i ? -2 : dot(S.tiles[i], o), j]).sort((a, b) => b[0] - a[0]).slice(0, 3);
        for (const [, j] of near3) { const a = Math.min(i, j), b = Math.max(i, j); edges.set(`${a}-${b}`, [a, b]); }
      }
      const data = new Float32Array(edges.size * WIRE_SEG * 2 * 7); let o = 0;
      for (const [a, b] of edges.values()) {
        const A = S.tiles[a], B = S.tiles[b]; const ang = Math.acos(clamp(dot(A, B), -1, 1)); const sn = Math.sin(ang) || 1;
        const phase = ((a * 7919 + b * 104729) % 997) / 997;
        const pt = (t: number) => { const wa = Math.sin((1 - t) * ang) / sn, wb = Math.sin(t * ang) / sn; return [A[0] * wa + B[0] * wb, A[1] * wa + B[1] * wb, A[2] * wa + B[2] * wb]; };
        for (let s = 0; s < WIRE_SEG; s++) {
          for (const t of [s / WIRE_SEG, (s + 1) / WIRE_SEG]) { const p = pt(t); data.set([p[0], p[1], p[2], t, a, b, phase], o); o += 7; }
        }
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, wireBuf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      wireVerts = edges.size * WIRE_SEG * 2;
    };

    const layoutTiles = () => {
      const s = settingsRef.current;
      if (s.count === S.count && s.sequence === S.seq) return;
      S.count = s.count; S.seq = s.sequence; S.tiles = s.sequence ? spiral(s.count) : sphere(s.count);
      const n = Math.max(1, itemsRef.current.length); const usage = new Array(n).fill(0);
      S.assign = S.tiles.map(() => -1);
      if (s.sequence) S.assign = S.tiles.map((_, i) => i % n);
      else S.tiles.forEach((tile, i) => {
        const nb = S.tiles.map((o, j) => [j === i ? -2 : dot(tile, o), j]).sort((a, b) => b[0] - a[0]).slice(0, 6).map(([, j]) => S.assign[j]);
        let pick = -1;
        for (let k = 0; k < n; k++) { const c = (i + k) % n; if (nb.includes(c)) continue; if (pick < 0 || usage[c] < usage[pick]) pick = c; }
        if (pick < 0) pick = i % n;
        S.assign[i] = pick; usage[pick] += 1;
      });
      const data = new Float32Array(s.count * 4);
      S.tiles.forEach((t, i) => data.set([t[0], t[1], t[2], S.assign[i]], i * 4));
      gl.bindBuffer(gl.ARRAY_BUFFER, tileBuf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      buildWires();
      S.front = Math.min(S.front, S.count - 1);
      let first = -1, firstZ = -2;
      S.tiles.forEach((t, i) => { const z = rotate(S.orientation, t)[2]; if (S.assign[i] === 0 && z > firstZ) { firstZ = z; first = i; } });
      S.target = first;
    };

    const uploadAtlas = () => {
      atlas.dirty = false; atlas.uploaded = performance.now();
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlasTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas.canvas);
      gl.generateMipmap(gl.TEXTURE_2D);
    };

    const loadItems = (list: SphereItem[]) => {
      if (!near) { queued = list; return; }
      const request = ++atlas.request;
      atlas.cells = Math.ceil(Math.sqrt(Math.max(1, list.length)));
      atlas.cell = clamp(Math.floor(4096 / atlas.cells), 64, 512);
      atlas.canvas.width = atlas.cells * atlas.cell; atlas.canvas.height = atlas.cells * atlas.cell;
      const ctx = atlas.canvas.getContext('2d');
      ctx?.clearRect(0, 0, atlas.canvas.width, atlas.canvas.height);
      // a new set re-forms: fade the tiles in again with a short spin
      if (S.count) { S.reveal = 0; S.started = false; S.speed = 2.2 * gentle; S.axis = normalize([0.25, 1, 0]); }
      S.count = 0; S.shown = -1; layoutTiles();
      atlas.pending = list.length;
      if (!list.length) S.started = true;
      list.forEach((item, index) => {
        const img = new Image(); img.decoding = 'async';
        const done = () => { atlas.pending -= 1; if (atlas.pending <= 0) S.started = true; wake(); };
        img.onload = () => {
          if (!alive || request !== atlas.request || !ctx) return;
          const size = atlas.cell; const sc = Math.max(size / img.naturalWidth, size / img.naturalHeight);
          const w = img.naturalWidth * sc, h = img.naturalHeight * sc;
          const x = (index % atlas.cells) * size, y = Math.floor(index / atlas.cells) * size;
          ctx.save(); ctx.beginPath(); ctx.rect(x, y, size, size); ctx.clip();
          ctx.drawImage(img, x + (size - w) / 2, y + (size - h) / 2, w, h); ctx.restore();
          atlas.dirty = true; done();
        };
        img.onerror = () => { if (!alive || request !== atlas.request) return; done(); };
        img.src = item.tile;
      });
    };

    const tileRadius = () => 0.5 * RADIUS * Math.sqrt((4 * Math.PI) / Math.max(1, S.count)) * settingsRef.current.tileSize;
    // focused-tile radius in CSS px: about a quarter of the height, capped by the width so the
    // heading and caption keep their columns; stacked (narrow) screens get a smaller photo
    const focus = () => {
      const base = 0.46 * settingsRef.current.zoom * Math.min(1, S.width / S.height) * (S.height / 2);
      const side = Math.min(base, 0.13 * S.width);
      const mode: SphereLayout = S.width / 2 - side < 400 ? 'stacked' : 'side';
      return { mode, px: mode === 'side' ? side : S.phone ? Math.min(0.155 * S.height, 0.3 * S.width, 150) : Math.min(base, 0.13 * S.height, 0.3 * S.width) };
    };
    const restDistance = () => RADIUS + (tileRadius() * S.height) / (2 * Math.max(1, focus().px) * Math.tan(FOV / 2));
    const measure = () => {
      const { mode, px } = focus();
      const r = Math.round(px);
      if (r !== S.tilePx) { S.tilePx = r; host.style.setProperty('--g-tile', `${r}px`); }
      if (mode !== S.layout) { S.layout = mode; setLayout(mode); }
    };
    const nearest = () => {
      let best = 0, bz = -2;
      for (let i = 0; i < S.tiles.length; i++) { const z = rotate(S.orientation, S.tiles[i])[2]; if (z > bz) { bz = z; best = i; } }
      return best;
    };
    const neighbor = (from: number, dir: number[]) => {
      const origin = rotate(S.orientation, S.tiles[from]); let best = -1, bs = Infinity;
      for (let i = 0; i < S.tiles.length; i++) {
        if (i === from) continue;
        const c = rotate(S.orientation, S.tiles[i]); if (c[2] < 0) continue;
        const dx = c[0] - origin[0], dy = c[1] - origin[1]; const l = Math.hypot(dx, dy); if (l < 0.0001) continue;
        const align = (dx * dir[0] + dy * dir[1]) / l; if (align < 0.55) continue;
        const score = l * (2.2 - align); if (score < bs) { bs = score; best = i; }
      }
      return best;
    };
    const goTo = (i: number) => { if (i < 0) return; S.target = i; S.speed = 0; S.idle = 0; wake(); };
    // stacked: lift the sphere (up to 40px) so the caption fits below, but keep the lens tag clear of the UI above
    const shiftTarget = () => (S.layout === 'stacked' ? (2 * clamp(S.height / 2 - S.tilePx - 44 - S.reserve, -40, 40)) / S.height : 0);

    const pick = (cx: number, cy: number) => {
      const rect = canvas.getBoundingClientRect(); const aspect = rect.width / rect.height; const span = Math.tan(FOV / 2);
      const x = (((cx - rect.left) / rect.width) * 2 - 1) * aspect; const y = 1 - ((cy - rect.top) / rect.height) * 2 - S.shift;
      const radius = tileRadius(); let best = -1, bd = Infinity;
      for (let i = 0; i < S.tiles.length; i++) {
        const c = rotate(S.orientation, S.tiles[i]); if (c[2] < 0.2) continue;
        const depth = S.camera - c[2] * RADIUS;
        const sx = (c[0] * RADIUS) / (depth * span), sy = (c[1] * RADIUS) / (depth * span);
        const reach = (radius * (0.5 + 0.5 * c[2])) / (depth * span);
        const d = Math.hypot(sx - x, sy - y);
        if (d < reach && d < bd) { bd = d; best = i; }
      }
      return best;
    };
    const activate = (i: number) => {
      const list = itemsRef.current; if (!list.length) return;
      const idx = (S.assign[i] ?? 0) % list.length;
      cbRef.current.onItemClick?.(list[idx] as T, idx);
    };
    const report = () => {
      const list = itemsRef.current; const idx = list.length ? (S.assign[S.front] ?? 0) % list.length : 0;
      if (!S.moving && idx !== S.shown) { S.shown = idx; setActive(idx); if (list[idx]) cbRef.current.onActiveChange?.(list[idx] as T, idx); }
    };

    const projection = new Float32Array(16);
    const render = (now: number) => {
      const s = settingsRef.current; const aspect = S.width / S.height; const f = 1 / Math.tan(FOV / 2); const n = 0.05, fa = 50;
      projection.set([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, (2 * fa * n) / (n - fa), 0]);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
      const [qx, qy, qz, qw] = S.orientation;
      // tiles
      gl.depthMask(true); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(tileProg);
      gl.uniform4f(tu.uOrientation, qx, qy, qz, qw); gl.uniformMatrix4fv(tu.uProjection, false, projection);
      gl.uniform1f(tu.uCamera, S.camera); gl.uniform1f(tu.uRadius, RADIUS); gl.uniform1f(tu.uTileRadius, tileRadius());
      gl.uniform4f(tu.uSpin, S.axis[0], S.axis[1], S.axis[2], S.speed); gl.uniform1f(tu.uStretch, s.stretch * gentle);
      gl.uniform1f(tu.uShift, S.shift); gl.uniform1f(tu.uCells, atlas.cells); gl.uniform1f(tu.uInset, 2 / atlas.cell);
      gl.uniform1f(tu.uChamfer, 0.17); gl.uniform1f(tu.uRound, S.phone ? 0.13 : 0); gl.uniform1f(tu.uFlat, S.phone ? 1 : 0); gl.uniform1f(tu.uDim, s.dim * (0.45 + 0.55 * S.settle)); gl.uniform1f(tu.uReveal, S.reveal);
      const spacing = Math.sqrt((4 * Math.PI) / Math.max(1, S.count));
      gl.uniform1f(tu.uFocus0, Math.cos(spacing * 0.55)); gl.uniform1f(tu.uFocus1, Math.cos(spacing * 0.1));
      gl.uniform3f(tu.uTone, 0.016, 0.02, 0.028); gl.uniform3f(tu.uIce, 0.66, 0.84, 1.0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlasTex);
      gl.bindVertexArray(tileVao);
      gl.drawElementsInstanced(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0, S.tiles.length);
      // wires between neighbouring tiles, drawn after the tiles so the tiles occlude them
      if (wireVerts) {
        gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE);
        gl.useProgram(wireProg);
        gl.uniform4f(wu.uOrientation, qx, qy, qz, qw); gl.uniformMatrix4fv(wu.uProjection, false, projection);
        gl.uniform1f(wu.uCamera, S.camera); gl.uniform1f(wu.uRadius, RADIUS); gl.uniform1f(wu.uShift, S.shift);
        gl.uniform1f(wu.uTime, now / 1000); gl.uniform1f(wu.uReveal, S.reveal);
        gl.uniform1f(wu.uFront, S.front); gl.uniform1f(wu.uSettle, S.settle); gl.uniform3f(wu.uIce, 0.5, 0.74, 1.0);
        gl.bindVertexArray(wireVao); gl.drawArrays(gl.LINES, 0, wireVerts);
        gl.depthMask(true);
      }
      gl.bindVertexArray(null);
    };

    const frame = (now: number) => {
      raf = 0;
      if (!alive || !visible) return;
      const s = settingsRef.current;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60; last = now;
      layoutTiles();
      if (atlas.dirty && (atlas.pending <= 0 || now - atlas.uploaded > (S.phone ? 1100 : 280))) uploadAtlas();
      if (S.started) S.reveal = Math.min(1, S.reveal + dt / (reduce ? 1.1 : 0.8));
      const minSide = Math.min(S.width, S.height);
      if (drag.active) {
        if (drag.dx || drag.dy) {
          const l = Math.hypot(drag.dx, drag.dy); const angle = (l / minSide) * 2.6; const axis = normalize([drag.dy, drag.dx, 0]);
          S.orientation = qNorm(qMul(qAxis(axis, angle), S.orientation));
          const blend = 1 - Math.exp(-dt * 30);
          S.axis = normalize(S.axis.map((v, i) => v + (axis[i] - v) * blend));
          S.speed += (angle / dt - S.speed) * blend; drag.dx = 0; drag.dy = 0;
        } else S.speed *= Math.exp(-dt * 14);
      } else {
        if (S.speed > 0.0005) { S.orientation = qNorm(qMul(qAxis(S.axis, S.speed * dt), S.orientation)); S.speed *= Math.exp(-dt * (6 - 5 * s.inertia)); }
        else S.speed = 0;
        const goal = S.target >= 0 ? S.target : nearest();
        const cur = rotate(S.orientation, S.tiles[goal]);
        const angle = Math.acos(clamp(dot(cur, FRONT), -1, 1)); const pull = clamp(1 - S.speed / 1.4, 0, 1);
        if (angle > 0.0002 && pull > 0) {
          const axis = cross(cur, FRONT); const step = angle * (1 - Math.exp(-dt * (S.target >= 0 ? 6 : 8))) * pull;
          if (Math.hypot(axis[0], axis[1], axis[2]) > 1e-6) S.orientation = qNorm(qMul(qAxis(normalize(axis), step), S.orientation));
        } else if (S.target >= 0 && S.speed === 0) S.target = -1;
        S.front = goal;
      }
      const settled = Math.acos(clamp(rotate(S.orientation, S.tiles[S.front])[2], -1, 1));
      const isMoving = drag.active || S.speed > 0.08 || settled > 0.01;
      if (isMoving !== S.moving) { S.moving = isMoving; setMoving(isMoving); cbRef.current.onMovingChange?.(isMoving); }
      S.settle += ((isMoving ? 0 : 1) - S.settle) * (1 - Math.exp(-dt * (isMoving ? 10 : 3)));
      if (!isMoving) report();
      const rest = restDistance();
      const pullAmt = clamp(drag.active ? 1 : S.speed / 2.2, 0, 1);
      const target = rest + s.pullBack * pullAmt * RADIUS * 1.25 + (1 - S.reveal) * RADIUS * 1.5;
      if (!S.camera) S.camera = target + RADIUS;
      S.camera += (target - S.camera) * (1 - Math.exp(-dt * 4.5));
      if (s.autoplay > 0 && !isMoving && !S.hovered && !S.focused) {
        S.idle += dt;
        if (S.idle >= s.autoplay * (reduce ? 1.3 : 1)) { S.idle = 0; goTo(S.seq ? (S.front + 1) % S.tiles.length : neighbor(S.front, [1, 0])); }
      } else S.idle = 0;
      measure();
      if (S.layout === 'stacked' && now - S.reserveAt > 500) { S.reserveAt = now; S.reserve = cbRef.current.reserveTop?.() ?? 236; }
      S.shift += (shiftTarget() - S.shift) * (1 - Math.exp(-dt * 6));
      const shiftPx = Math.round((S.shift * S.height) / 2);
      if (shiftPx !== shiftShown) { shiftShown = shiftPx; host.style.setProperty('--g-shift', `${shiftPx}px`); }
      render(now);
      const busy = isMoving || Math.abs(target - S.camera) > 0.001 || Math.abs(shiftTarget() - S.shift) > 0.0005 ||
        Math.abs((isMoving ? 0 : 1) - S.settle) > 0.002 || S.reveal < 1 || atlas.dirty || !S.started;
      if (busy) raf = requestAnimationFrame(frame);
      else {
        // at rest the wires keep pulsing at a gentle 30 fps
        timer = window.setTimeout(() => { if (!raf) raf = requestAnimationFrame(frame); }, 30);
      }
    };

    const wake = () => {
      clearTimeout(timer);
      if (raf || !alive || !visible) return;
      raf = requestAnimationFrame(frame);
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      canvas.setPointerCapture?.(e.pointerId);
      Object.assign(drag, { active: true, id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, moved: 0, start: performance.now() });
      S.target = -1; wake();
    };
    const onMove = (e: PointerEvent) => {
      if (!drag.active || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY; drag.dx += dx; drag.dy += dy; drag.moved += Math.hypot(dx, dy); wake();
    };
    const onUp = (e: PointerEvent) => {
      if (!drag.active || e.pointerId !== drag.id) return;
      drag.active = false; canvas.releasePointerCapture?.(e.pointerId);
      const touch = e.pointerType !== 'mouse';
      if (e.type === 'pointerup' && drag.moved < (touch ? 14 : 6) && performance.now() - drag.start < (touch ? 600 : 450)) {
        const i = pick(e.clientX, e.clientY);
        // a finger tap on the photo in front opens it even while the sphere is still easing the last few degrees
        const atFront = i >= 0 && (touch ? i === nearest() && rotate(S.orientation, S.tiles[i])[2] > 0.985 : i === S.front && !S.moving);
        if (atFront) activate(i); else if (i >= 0) goTo(i);
      }
      wake();
    };
    const onKey = (e: KeyboardEvent) => {
      const dirs: Record<string, number[]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
      if (dirs[e.key]) { e.preventDefault(); goTo(neighbor(S.target >= 0 ? S.target : S.front, dirs[e.key])); }
      else if (e.key === 'Enter' && e.target === root) { e.preventDefault(); activate(S.front); }
    };
    const onEnter = () => { S.hovered = true; };
    const onLeave = () => { S.hovered = false; wake(); };
    // focus that arrives while the visitor is using a finger (a tap, or the full-size view handing focus back) is not keyboard focus:
    // autoplay carries on once the finger lifts
    let finger = false;
    const onAnyPointer = (e: PointerEvent) => { finger = e.pointerType !== 'mouse'; if (finger && S.focused) { S.focused = false; wake(); } };
    const onAnyKey = () => { finger = false; };
    const onFocusIn = () => { if (!finger) S.focused = true; };
    const onFocusOut = (e: FocusEvent) => { if (root.contains(e.relatedTarget as Node | null)) return; S.focused = false; wake(); };
    const resize = () => {
      // phones and tablets render at up to 2x so the photo in focus stays sharp; laptops keep 1.5x
      S.phone = window.innerWidth < 1024;
      S.width = Math.max(1, root.clientWidth); S.height = Math.max(1, root.clientHeight);
      // 2x on phones; a tablet's larger canvas is held to about 2.4 megapixels (never below the laptop's 1.5x) so frames stay smooth
      const dpr = Math.min(window.devicePixelRatio || 1, S.phone ? Math.max(1.5, Math.min(2, Math.sqrt(2.4e6 / (S.width * S.height)))) : 1.5);
      canvas.width = Math.round(S.width * dpr); canvas.height = Math.round(S.height * dpr);
      measure(); render(performance.now()); wake();
    };

    engineRef.current = { loadItems, wake };
    if (controlRef) controlRef.current = { step: (dir) => { const from = S.target >= 0 ? S.target : S.front; goTo(S.seq ? (from + dir + S.tiles.length) % S.tiles.length : neighbor(from, [dir, 0])); } };

    canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointercancel', onUp);
    root.addEventListener('keydown', onKey); root.addEventListener('pointerenter', onEnter); root.addEventListener('pointerleave', onLeave);
    document.addEventListener('pointerdown', onAnyPointer, true); document.addEventListener('keydown', onAnyKey, true); root.addEventListener('focusin', onFocusIn); root.addEventListener('focusout', onFocusOut);
    const ro = new ResizeObserver(resize); ro.observe(root);
    const vis = new IntersectionObserver((es) => { visible = es.some((e) => e.isIntersecting); if (visible) { last = 0; wake(); } });
    vis.observe(root);
    // start fetching the photos a screen before the sphere arrives
    const pre = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting) || near) return;
      near = true; pre.disconnect(); loadItems(queued ?? itemsRef.current); queued = null;
    }, { rootMargin: '120% 0px' });
    pre.observe(root);
    layoutTiles(); resize();

    return () => {
      alive = false; cancelAnimationFrame(raf); clearTimeout(timer); engineRef.current = null;
      if (controlRef) controlRef.current = null;
      canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp); canvas.removeEventListener('pointercancel', onUp);
      root.removeEventListener('keydown', onKey); root.removeEventListener('pointerenter', onEnter); root.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('pointerdown', onAnyPointer, true); document.removeEventListener('keydown', onAnyKey, true); root.removeEventListener('focusin', onFocusIn); root.removeEventListener('focusout', onFocusOut);
      ro.disconnect(); vis.disconnect(); pre.disconnect();
      gl.deleteTexture(atlasTex); gl.deleteBuffer(cornerBuf); gl.deleteBuffer(indexBuf); gl.deleteBuffer(tileBuf); gl.deleteBuffer(wireBuf);
      gl.deleteVertexArray(tileVao); gl.deleteVertexArray(wireVao); gl.deleteProgram(tileProg); gl.deleteProgram(wireProg);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { engineRef.current?.loadItems(items); }, [items]);
  useEffect(() => { engineRef.current?.wake(); });

  const current = items.length ? items[active % items.length] : null;
  return (
    <div ref={rootRef} className={`g-sphere ${className}`} tabIndex={0} role="group" aria-roledescription="carousel" aria-label={current?.title ? `${label}: ${current.title}` : label} data-moving={moving} data-layout={layout} data-seq={sequence ? '1' : undefined}>
      <canvas ref={canvasRef} className="g-canvas" />
      {renderOverlay && current && <div className="g-overlay">{renderOverlay(current, active % items.length, moving, layout)}</div>}
    </div>
  );
}
