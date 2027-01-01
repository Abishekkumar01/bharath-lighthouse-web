import * as THREE from 'three';
import { AURA } from './art';

/** the mark's glow as a GLSL function of distance in disc radii, identical to the 2D one (sRGB, additive) */
function auraGLSL() {
  const f = (v: number) => (Number.isInteger(v) ? `${v}.` : String(v));
  let s = 'vec3 aura(float r){\n';
  for (let i = 1; i < AURA.length; i++) {
    const a = AURA[i - 1], b = AURA[i];
    s += `  if (r < ${f(b[0])}) return mix(vec3(${f(a[1])}, ${f(a[2])}, ${f(a[3])}), vec3(${f(b[1])}, ${f(b[2])}, ${f(b[3])}), (r - ${f(a[0])}) / ${f(+(b[0] - a[0]).toFixed(4))}) / 255.;\n`;
  }
  return s + '  return vec3(0.);\n}\n';
}

/*
 * The hand-over, an unveiling: light runs down the loader frame and turns it into a sheet of pearl silk (a mild,
 * cool white with silver-grey folds). Then, like the curtain over a plaque at an inauguration, the silk is drawn
 * aside by a cord toward the headline's side: it gathers into deep folds, the mark and the tricolour are uncovered
 * first, a line of light runs along its edge as it passes over the words, and the gathered cloth is drawn off the
 * screen, sinking into the dark as it goes. On a portrait screen (words below the mark) the silk falls instead.
 * The mark is not on the cloth: an aperture opens over it, so the flat logo turns into the real 3D mark beneath.
 */

const VERT = /* glsl */ `
uniform float uT; uniform float uW; uniform float uAsp; uniform vec2 uPlane;
// uAx 1: drawn aside to the left (split hero); 0: it falls (portrait). uB0: where across the sheet the cord pulls
uniform float uAx; uniform float uB0;
varying vec2 vUv; varying vec3 vN; varying float vFold; varying float vLift; varying float vWash; varying float vGone;
varying vec2 vAB;
#define PI 3.141592653589793
float alongOf(vec2 uv){ return uAx > .5 ? uv.x : uv.y; }
float acrossOf(vec2 uv){ return uAx > .5 ? uv.y : uv.x; }
// how far this part of the sheet has been gathered in: the cloth along the cord leads, the corners follow
float drawCab(float a, float b){
  float x = clamp((uT - pow(abs(b - uB0), 1.5) * .34 - .015 * sin(b * 9. + 1.) - .07 * a) / .62, 0., 1.);
  return x * x * (3. - 2. * x);
}
float drawC(vec2 uv){ return drawCab(alongOf(uv), acrossOf(uv)); }
// then the gathered cloth is drawn off the screen
float goneOf(){ float x = clamp((uT - .58) / .42, 0., 1.); return x * x; }
// the wash: before it is drawn aside, light runs down the sheet from the top centre and the frame becomes silk
float washAt(vec2 uv){
  float ax = (uv.x - .5) * uAsp * .7;
  float dn = clamp(length(vec2(ax, 1. - uv.y)) / length(vec2(.5 * uAsp * .7, 1.)), 0., 1.);
  return smoothstep(0., 1., clamp((uW - dn * .5) / .5, 0., 1.));
}
vec3 disp(vec2 uv){
  float W = uPlane.x, H = uPlane.y;
  bool side = uAx > .5;
  float La = side ? W : H, Lb = side ? H : W;
  float a = alongOf(uv), b = acrossOf(uv);
  float c = drawC(uv), gt = goneOf();
  // along the pull: gathered in toward the near edge, then drawn off past it
  float A = mix(a, a * .1, c) * La - La * (.42 * gt + .03 * c);
  // across: like a curtain on a rail, its edges are never seen. As soon as the cord pulls, the top and bottom
  // edges run out past the window (led by the cord's own pull, so the corners never lag into view), and a
  // ripple runs through the cloth as it is pulled
  float c0 = drawCab(a, uB0);
  float B = b * Lb + Lb * .3 * c0 * (b * b * b - (1. - b) * (1. - b) * (1. - b))
          + Lb * .012 * c * (1. - c) * sin(a * 9. - uT * 9.);
  // as the light reaches it the sheet loosens into soft hanging folds (none at the hand-over, so no jump)
  float w = washAt(uv);
  float xw = uv.x + .025 * sin(uv.y * 3.1 + uv.x * 6.) + .012 * sin(uv.y * 7.3 - uv.x * 11.);
  float z = H * .016 * w * (1. - smoothstep(0., .4, c))
    * (sin(xw * PI * 7. + .8) * .5 + sin(xw * PI * 15. + 2.1) * .28 * (.5 + .5 * (1. - uv.y)) + sin(xw * PI * 3.3 + 1.7) * .3) * (.45 + .55 * uv.y);
  z += H * .006 * w * sin(uv.y * 5. - uT * 6. + uv.x * 3.);
  // gathered, it bunches into soft, uneven folds that lean a little, deeper where it is most bunched
  z += Lb * c * (.024 * sin(a * PI * 13. + b * 1.8 + .7) + .013 * sin(a * PI * 23. - b * 2.6 + 2.1)) * (.75 + .25 * (1. - a));
  // it billows toward the viewer as it moves, most along the cord
  z += Lb * .14 * sin(PI * c) * (1. - .6 * min(1., abs(b - uB0) * 2.));
  vec3 p = side ? vec3(A - W * .5, B - H * .5, z) : vec3(B - W * .5, A - H * .5, z);
  // drawn aside, the gathered cloth sags as it goes
  if (side) p.y -= H * (.05 * c * (1. - a) + .16 * gt) * (1. - .6 * b);
  return p;
}
void main(){
  vUv = uv;
  vec3 p = disp(uv);
  vec2 e = vec2(.5 / 96., .5 / 64.);
  vN = normalize(cross(disp(uv + vec2(e.x, 0.)) - disp(uv - vec2(e.x, 0.)), disp(uv + vec2(0., e.y)) - disp(uv - vec2(0., e.y))));
  float c = drawC(uv);
  vFold = smoothstep(0., .1, c);
  vLift = c;
  vGone = goneOf();
  vWash = washAt(uv);
  vAB = vec2(alongOf(uv), acrossOf(uv));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`;

const FRAG = /* glsl */ `
uniform sampler2D uA; uniform sampler2D uB;
uniform vec2 uRes; uniform vec2 uCS; uniform vec2 uCT; uniform float uHR; uniform float uHF; uniform float uD;
varying vec2 vUv; varying vec3 vN; varying float vFold; varying float vLift; varying float vWash; varying float vGone;
varying vec2 vAB;
${auraGLSL()}
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  // the aperture over the real mark (screen space) and the printed mark lifted off the cloth (cloth space)
  float hs = 1. - smoothstep(uHR - uHF, uHR, distance(gl_FragCoord.xy, uCS));
  float hu = 1. - smoothstep(uHR - uHF, uHR, distance(vUv * uRes, uCT));
  // where the printed mark was, the cloth shows plain cloth lit by the mark's glow where it is now
  vec3 under = texture2D(uB, vUv).rgb + aura(distance(gl_FragCoord.xy, uCS) / uD) + (hash(gl_FragCoord.xy) - .5) / 255.;
  vec3 col = mix(texture2D(uA, vUv).rgb, under, hu);
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  vec3 L = normalize(vec3(-.5, .38, .78));
  float nl = dot(N, L);
  float shade = clamp(.3 + .7 * nl / L.z, .1, 1.5);
  vec3 Hh = normalize(L + vec3(0., 0., 1.));
  float sp = max(pow(max(dot(N, Hh), 0.), 18.) - pow(Hh.z, 18.), 0.);
  float spw = max(pow(max(dot(N, Hh), 0.), 5.) - pow(Hh.z, 5.), 0.);
  // the sheet turns to pearl silk: a mild, cool white in the light, soft silver-grey in the folds, a warm white
  // sheen along the ridges (display-space values: the frame passes straight through)
  // faces turned away from the viewer lie in the folds' own shadow
  float occ = mix(.72, 1., smoothstep(.3, .95, N.z));
  vec3 pearl = mix(vec3(.3, .33, .39), vec3(.76, .78, .82), clamp(.12 + .88 * max(nl, 0.), 0., 1.)) * occ;
  // the studio in the gloss: bright from above, dim below, so every fold carries a soft sheen gradient
  vec3 R = reflect(vec3(0., 0., -1.), N);
  float env = smoothstep(-.35, .85, R.y) * .65 + .35 * smoothstep(.3, 1., dot(R, normalize(vec3(-.55, .45, .7))));
  float fres = .04 + .96 * pow(1. - clamp(N.z, 0., 1.), 5.);
  float spc = max(pow(max(dot(N, Hh), 0.), 46.) - pow(Hh.z, 46.), 0.);
  vec3 silk = pearl * (.72 + .28 * shade) + vec3(1., .985, .96) * (spc * .26 + sp * .1 + spw * .1)
            + vec3(.9, .93, 1.) * env * (.05 + .14 * fres);
  // pearl: the faintest warm and cool shift with the angle of the weave
  silk *= 1. + vec3(.025, .005, -.02) * clamp(N.x * 2.2, -1., 1.);
  // the mark's blue light falls on the satin round the opening
  float dm = distance(gl_FragCoord.xy, uCS) / uD;
  silk *= mix(vec3(1.), vec3(.74, .84, 1.04), exp(-max(dm - uHR / uD, 0.) * 1.1) * .55);
  vec3 backside = pearl * .6 + vec3(.02, .025, .035);
  float turn = max(smoothstep(.02, .38, vLift), vWash);
  vec3 face = gl_FrontFacing ? mix(col * shade, silk, turn) : mix(col * .3 * shade, backside, turn);
  col = mix(col, face, max(vFold, vWash));
  // a line of light along the edge that sweeps across the screen (over the words, as they are unveiled), and a
  // fainter one along the gathered sides
  float fe = fwidth(vAB.x);
  float hem = ((1. - smoothstep(0., fe * 1.8, 1. - vAB.x)) * .7 + (1. - smoothstep(0., fe * 7., 1. - vAB.x)) * .5) * smoothstep(0., .12, vLift);
  float side = (1. - smoothstep(0., fwidth(vAB.y) * 1.4, min(vAB.y, 1. - vAB.y))) * smoothstep(.05, .3, vLift) * .4;
  col += vec3(.5, .72, 1.) * (hem * 1.3 + side) * (1. - .4 * vWash) * (1. - vGone);
  // drawn off, the gathered silk sinks into the dark first, then fades
  col *= 1. - .75 * smoothstep(0., .85, vGone);
  float a = (1. - hs) * (1. - smoothstep(.5, 1., vGone));
  gl_FragColor = vec4(col * a, a);
}`;

export class Cloth {
  canvas: HTMLCanvasElement;
  private r: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam: THREE.PerspectiveCamera;
  private geo: THREE.PlaneGeometry;
  private mat: THREE.ShaderMaterial;
  private tex: THREE.Texture[] = [];
  private H: number;
  private dpr: number;

  constructor(host: HTMLElement, W: number, H: number, dpr: number) {
    const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, premultipliedAlpha: true, stencil: false, powerPreference: 'high-performance' });
    r.setPixelRatio(dpr);
    r.setSize(W, H, false);
    r.outputColorSpace = THREE.LinearSRGBColorSpace; // the frame's pixels pass straight through
    r.toneMapping = THREE.NoToneMapping;
    r.setClearColor(0x000000, 0);
    this.r = r; this.H = H; this.dpr = dpr;
    this.canvas = r.domElement;
    this.canvas.className = 'ld-gl';
    this.canvas.setAttribute('aria-hidden', 'true');
    host.appendChild(this.canvas);
    const fov = 30, dist = 10;
    const ph = 2 * dist * Math.tan((fov * Math.PI) / 360), pw = (ph * W) / H;
    this.cam = new THREE.PerspectiveCamera(fov, W / H, 0.1, 50);
    this.cam.position.set(0, 0, dist);
    this.geo = new THREE.PlaneGeometry(pw, ph, 96, 64);
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG,
      uniforms: {
        uT: { value: 0 }, uW: { value: 0 }, uAsp: { value: W / H }, uPlane: { value: new THREE.Vector2(pw, ph) },
        uA: { value: null }, uB: { value: null },
        uRes: { value: new THREE.Vector2(1, 1) }, uCS: { value: new THREE.Vector2() }, uCT: { value: new THREE.Vector2() },
        uHR: { value: 0 }, uHF: { value: 1 }, uD: { value: 1 },
        uAx: { value: 1 }, uB0: { value: 0.58 },
      },
      side: THREE.DoubleSide, transparent: true, premultipliedAlpha: true, depthTest: true, depthWrite: true,
    });
    const mesh = new THREE.Mesh(this.geo, this.mat);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    // compile off the main thread where the browser can (KHR_parallel_shader_compile)
    r.compileAsync(this.scene, this.cam).catch(() => {});
  }

  /** Upload the frame with (a) and without (b) the mark. */
  load(a: HTMLCanvasElement, b: HTMLCanvasElement) {
    const mk = (c: HTMLCanvasElement) => {
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.NoColorSpace;
      t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.anisotropy = Math.min(4, this.r.capabilities.getMaxAnisotropy());
      this.r.initTexture(t);
      this.tex.push(t);
      return t;
    };
    const u = this.mat.uniforms;
    u.uA.value = mk(a); u.uB.value = mk(b);
    u.uRes.value.set(a.width, a.height);
  }

  /** How the silk is drawn away: aside to the left (true, split hero) or falling (portrait); b0 is where across the
   *  sheet the cord pulls (0..1, bottom to top when drawn aside, left to right when falling). */
  setPull(aside: boolean, b0: number) {
    this.mat.uniforms.uAx.value = aside ? 1 : 0;
    this.mat.uniforms.uB0.value = b0;
  }

  /** tau: 0..1 through the unveiling; wash: 0..1 the sheet turning to silk. Mark centre, aperture and disc radius in CSS px. */
  render(tau: number, cx: number, cy: number, holeR: number, holeF: number, disc: number, wash = 0) {
    const u = this.mat.uniforms;
    u.uW.value = wash;
    const buf = this.r.getDrawingBufferSize(new THREE.Vector2());
    const texH = u.uRes.value.y as number, texS = texH / this.H;
    u.uT.value = tau;
    u.uCS.value.set(cx * this.dpr, buf.y - cy * this.dpr);
    u.uCT.value.set(cx * texS, texH - cy * texS);
    u.uHR.value = holeR * this.dpr;
    u.uHF.value = Math.max(1, holeF * this.dpr);
    u.uD.value = Math.max(1, disc * this.dpr);
    this.r.render(this.scene, this.cam);
  }

  dispose() {
    this.geo.dispose();
    this.mat.dispose();
    for (const t of this.tex) t.dispose();
    this.tex = [];
    // no forceContextLoss(): it stalls the main thread ~100 ms right as the film starts; the context is collected
    this.r.dispose();
    this.canvas.remove();
  }
}
