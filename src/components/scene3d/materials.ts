import { AdditiveBlending, CanvasTexture, Color, CustomBlending, DoubleSide, FrontSide, OneFactor, ShaderMaterial, SRGBColorSpace, type Texture } from 'three';

export const ICE = new Color('#a9d6ff');
export const BLUE = new Color('#3d8bff');
export const WHITE = new Color('#eaf4ff');

/** soft round glow, generated once */
let halo: Texture | null = null;
export function haloTexture() {
  if (halo) return halo;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(200,228,255,.75)');
  r.addColorStop(0.45, 'rgba(110,170,255,.22)'); r.addColorStop(1, 'rgba(61,139,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  halo = new CanvasTexture(c); halo.colorSpace = SRGBColorSpace;
  return halo;
}

/** premultiplied additive: colour adds, alpha never stacks past what one layer would give */
export function addMat(fragment: string, uniforms: Record<string, { value: unknown }>, vertex?: string, double = true) {
  return new ShaderMaterial({
    uniforms,
    vertexShader: vertex ?? /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: fragment,
    transparent: true, depthWrite: false, side: double ? DoubleSide : FrontSide,
    blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneFactor,
  });
}

/** a slab top: rounded rim of light, faint inner grid; uA lifts the rim for the active layer */
export function rimMat(aspect: number) {
  return addMat(/* glsl */ `
    varying vec2 vUv; uniform float uO; uniform float uA; uniform float uPass; uniform vec3 uC; uniform float uAspect;
    float rr(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
    void main(){
      vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
      float d = rr(p, vec2(uAspect * 0.5 - 0.03, 0.47), 0.06);
      float rim = exp(-abs(d) * 110.0);
      float inside = step(d, 0.0);
      vec2 g = abs(fract(p * 7.0) - 0.5);
      float grid = (1.0 - smoothstep(0.0, 0.025, min(g.x, g.y))) * 0.045 * inside;
      float fill = inside * (0.025 + 0.11 * uPass) * smoothstep(0.0, -0.35, d);
      float a = (rim * (0.32 + 0.68 * max(uA, uPass)) + grid + fill) * uO;
      gl_FragColor = vec4(uC * a, a * 0.85);
    }`, { uO: { value: 0 }, uA: { value: 0 }, uPass: { value: 0 }, uC: { value: ICE.clone() }, uAspect: { value: aspect } });
}

/** a radial pool of light on the floor */
export function poolMat(color = BLUE, strength = 0.22) {
  return addMat(/* glsl */ `
    varying vec2 vUv; uniform float uO; uniform vec3 uC;
    void main(){ float d = length(vUv - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - d), 2.2) * uO; gl_FragColor = vec4(uC * a, a * 0.6); }`,
  { uO: { value: strength }, uC: { value: color.clone() } });
}

/** a line or tube that draws itself along aU (0..1) per index aI, with pulses running along it */
export const flowVertex = /* glsl */ `
  attribute float aU; attribute float aI; varying float vU; varying float vI;
  void main(){ vU = aU; vI = aI; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
export function flowMat(count: number, color = ICE) {
  return addMat(/* glsl */ `
    varying float vU; varying float vI; uniform float uReveal[${count}]; uniform float uLive; uniform float uT; uniform vec3 uC; uniform float uO;
    void main(){
      int i = int(vI + 0.5);
      float r = uReveal[i];
      if (vU > r) discard;
      float tip = exp(-(r - vU) * 40.0) * step(r, 0.999);
      float ph = fract(uT * 0.32 + vI * 0.137);
      float pulse = exp(-pow((vU - ph) * 14.0, 2.0)) * uLive;
      float a = (0.22 + tip * 0.9 + pulse * 0.95) * uO;
      gl_FragColor = vec4(uC * a, a * 0.8);
    }`, { uReveal: { value: new Array(count).fill(0) }, uLive: { value: 0 }, uT: { value: 0 }, uC: { value: color.clone() }, uO: { value: 1 } }, flowVertex);
}

export { AdditiveBlending };
