/*
 * Satin. Shaded in view space against a small analytic studio, so the gloss is the reflection of real shapes:
 *  - the spotlight above the mark (a broad soft panel), a tall strip softbox front-left, a warm panel front-right,
 *    and cool light behind the mark;
 *  - an anisotropic highlight from the key light (sharp along the threads, spread across them);
 *  - the studio seen in the gloss, blurred across the threads with five taps;
 *  - colour from a four-stop ramp (deep, shadow, body, lit), so the folds fall into rich burnt shadow, never grey;
 *  - folds shaded by their cavity, the duller back face of the weave, a grazing sheen, and light through the thin
 *    cloth where it passes in front of the light behind the mark.
 * Ramp and highlight colours are given already compensated for the film's AgX tone mapping (see agx.ts).
 */

export const SATIN_VERT = /* glsl */ `
attribute vec3 aT;
attribute float aCav;
attribute vec2 aF;
varying vec3 vN; varying vec3 vT; varying vec3 vV; varying vec2 vUv; varying float vCav; varying vec3 vW; varying vec2 vF;
void main(){
  vUv = uv; vCav = aCav; vF = aF;
  vec4 wp = modelMatrix * vec4(position, 1.);
  vW = wp.xyz;
  vec4 mv = viewMatrix * wp;
  vN = normalize(normalMatrix * normal);
  vT = (modelViewMatrix * vec4(aT, 0.)).xyz;
  vV = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

export const SATIN_FRAG = /* glsl */ `
uniform vec3 uC0; uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3;
uniform vec3 uSpec; uniform vec3 uSheen;
uniform float uAlpha; uniform float uGlow;
// the charge: a band of light that runs along the cloth (material distance from the free end) into the mark
uniform float uFlow; uniform float uFlowK;
// leaving: the silk drifts out of the light into the dark (0 … 1)
uniform float uDim;
// the headline's box in the mark's plane (x0, y0, x1, y1): silk passing beneath the words sinks into shadow there
uniform vec4 uMask; uniform float uMaskK;
// the mark (view space) and how brightly it lights the silk from inside the loop
uniform vec3 uMarkV; uniform float uRim;
varying vec3 vN; varying vec3 vT; varying vec3 vV; varying vec2 vUv; varying float vCav; varying vec3 vW; varying vec2 vF;
#define PI 3.14159265
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y);
}
float wrink(vec2 p){ return vnoise(p) * .62 + vnoise(p * vec2(2.3, 1.5) + 4.7) * .26 + vnoise(p * vec2(4.6, .9) + 9.2) * .12; }

// a soft rectangular light seen in direction d (centre c, half sizes in gnomonic units)
float panel(vec3 d, vec3 c, vec3 up, vec2 hs, float soft){
  float w = dot(d, c);
  if (w <= 0.) return 0.;
  vec3 rt = normalize(cross(up, c)); vec3 u2 = cross(c, rt);
  vec2 q = abs(vec2(dot(d, rt), dot(d, u2)) / w);
  vec2 e = 1. - smoothstep(hs * soft, hs, q);
  return e.x * e.y;
}
vec3 studio(vec3 d){
  vec3 c = mix(vec3(.002, .004, .010), vec3(.010, .016, .040), smoothstep(-.6, .9, d.y));
  c += vec3(1., .96, .9) * 2.7 * panel(d, normalize(vec3(0., 1., .3)), vec3(0., 0., -1.), vec2(1.2, .7), .08);
  c += vec3(1.) * 1.35 * panel(d, normalize(vec3(-.62, .18, .76)), vec3(0., 1., 0.), vec2(.26, 1.), .1);
  c += vec3(1., .9, .78) * .8 * panel(d, normalize(vec3(.66, .32, .68)), vec3(0., 1., 0.), vec2(.6, .36), .1);
  // a large soft light from the camera side, a little above: cloth facing the viewer carries a broad satin sheen
  c += vec3(1., .97, .93) * .6 * panel(d, normalize(vec3(.08, .38, .92)), vec3(0., 1., 0.), vec2(.95, .5), .04);
  c += vec3(.28, .48, 1.) * 1.2 * smoothstep(.5, .95, -d.z);
  return c;
}

void main(){
  bool ff = gl_FrontFacing;
  vec3 N = normalize(vN); if (!ff) N = -N;
  vec3 V = normalize(vV);
  // thin sheets at grazing angles can show a normal facing away: lean it back toward the viewer
  float nv = dot(N, V);
  if (nv < .02) { N = normalize(N + V * (.02 - nv)); nv = dot(N, V); }
  vec3 T = vT - N * dot(vT, N);
  T = normalize(T + vec3(1e-6));
  vec3 B = cross(N, T);

  // the small folds a real sheet carries: long soft creases running with the cloth, a few crossing it.
  // They live in the cloth (they travel with it), tilt the surface so the lights break across them,
  // and hold a little shade in their valleys. They fade toward the hems and where they would alias.
  vec2 wq = vec2(vUv.y * 6.5, vF.x * .4);
  float wfade = smoothstep(0., .14, min(vUv.y, 1. - vUv.y)) * (1. - smoothstep(.25, .7, fwidth(wq.x)));
  float w0 = wrink(wq), wu = wrink(wq + vec2(.06, 0.)), ws = wrink(wq + vec2(0., .06));
  vec2 wg = vec2(wu - w0, ws - w0) / .06;
  N = normalize(N - (B * wg.x + T * wg.y * .4) * .15 * wfade);
  nv = dot(N, V);
  if (nv < .02) { N = normalize(N + V * (.02 - nv)); nv = dot(N, V); }
  T = normalize(T - N * dot(T, N)); B = cross(N, T);

  float cav = ff ? vCav : -vCav;
  float ao = 1. - .42 * smoothstep(0., 1.2, cav) + .07 * smoothstep(0., 1.3, -cav);
  ao *= 1. - .24 * wfade * (.55 - w0);
  // contact shade where the silk passes just behind the mark
  float rr = length(vW.xy);
  ao *= 1. - .4 * exp(-pow((rr - 2.9) / .55, 2.)) * smoothstep(.25, -.7, vW.z);

  vec3 Lk = normalize(vec3(-.18, .92, .36)); // the spotlight above
  vec3 Lf = normalize(vec3(.66, .12, .74));  // fill, front right
  vec3 Lr = normalize(vec3(.05, .28, -.96)); // cool light behind the mark
  float nk = dot(N, Lk), nf = dot(N, Lf);
  float l = .72 * pow(clamp(nk * .5 + .5, 0., 1.), 2.6) + .24 * pow(clamp(nf * .6 + .4, 0., 1.), 2.) + .025;
  l *= ao;
  vec3 base = mix(uC0, uC1, smoothstep(0., .36, l));
  base = mix(base, uC2, smoothstep(.2, .72, l));
  base = mix(base, uC3, smoothstep(.58, 1.05, l));

  // anisotropic GGX highlight from the key light
  vec3 H = normalize(Lk + V);
  float hT = dot(H, T), hB = dot(H, B), hN = max(dot(H, N), 0.);
  const float ax = .18, ay = .48;
  float dd = hT * hT / (ax * ax) + hB * hB / (ay * ay) + hN * hN;
  float D = 1. / (PI * ax * ay * dd * dd);
  float fres = .04 + .96 * pow(1. - clamp(nv, 0., 1.), 5.);
  float spec = min(D * max(nk, 0.) * (.06 + fres) * 1.0, 4.);

  // the studio in the gloss, blurred across the threads
  vec3 R = reflect(-V, N);
  vec3 e = studio(R) * .28
         + (studio(normalize(R + B * .22)) + studio(normalize(R - B * .22))) * .23
         + (studio(normalize(R + B * .55)) + studio(normalize(R - B * .55))) * .13;
  vec3 refl = e * (.24 + .76 * fres);

  float graze = pow(1. - clamp(nv, 0., 1.), 3.);
  float thru = pow(max(dot(-N, Lr), 0.), 2.) * .35 + pow(max(dot(V, -Lr), 0.), 8.) * graze * .6;
  // highlights roll off softly instead of blowing out (bloom only kisses them)
  vec3 hl = ff ? (vec3(spec) + refl) : (vec3(spec) * .25 + refl * .3);
  vec2 gq = vec2(vUv.y * 150., vF.x * 2.2);
  float gk = 1. - smoothstep(.35, .9, fwidth(gq.x));
  float grain = vnoise(gq) * .6 + vnoise(gq * vec2(2.3, 1.7) + 7.1) * .4;
  hl *= mix(1., .7 + .6 * grain, gk);
  // and a slow, wide variation in the weave's lustre, so no two stretches of the sheet shine alike
  hl *= .85 + .3 * vnoise(vec2(vUv.y * 3., vF.x * .35) + 3.3);
  // the hems are thinner and catch less light: no glinting hairline along the edges
  hl *= .35 + .65 * smoothstep(0., .16, min(vUv.y, 1. - vUv.y));
  hl = hl / (1. + .34 * hl);
  vec3 col;
  float hemT = 1. - smoothstep(.0, .18, min(vUv.y, 1. - vUv.y));
  if (ff) col = base + uSpec * hl * 1.5 * ao + uSheen * graze * (.12 + .3 * l) + uC3 * thru * .22 + mix(uC2, uC3, .4) * hemT * (.07 + .16 * l);
  // the back of satin is a duller weave
  else col = base * .78 + uSpec * hl * 1.5 * ao + uSheen * graze * .1 + uC3 * thru * .15;
  col *= 1. + uGlow;
  // the mark's light from inside the loop: it rakes across the satin facing it, shines through the thin cloth, and
  // makes the parts turned edge-on glow along their hems (strongest as the mark powers up)
  vec3 toM = uMarkV + vV; float dM = length(toM); vec3 Lm = toM / max(dM, 1e-3);
  float nearM = exp(-pow(max(dM - 3.4, 0.) / 2.1, 2.));
  float rake = pow(max(dot(N, Lm), 0.), 1.5), thruM = pow(max(dot(-N, Lm), 0.), 1.2);
  float rimE = pow(1. - clamp(nv, 0., 1.), 2.);
  col += (uC3 * 1.05 + vec3(.1, .08, .05)) * uRim * nearM * (pow(rake, 3.) * .55 + thruM * .3 + pow(rimE, 1.6) * .45 * rake);

  // the charge runs along the threads: a soft bright band with a warm trail behind it, strongest on the lit face
  float dm = vF.x - uFlow;
  float band = exp(-dm * dm / .9) + .22 * exp(-max(dm, 0.) / 4.) * step(0., dm);
  col += (uSpec * .8 + vec3(.12)) * band * uFlowK * (ff ? 1. : .55) * (.45 + .55 * l);

  // the light falls from above the mark: silk near it glows, silk further out sinks into the night before it fades
  // (the blend is darkness first, transparency after, as in a lit stage)
  float far = max(0., length(vW.xy - vec2(0., .9)) - 7.);
  float lit = exp(-far * far / 12.);
  col *= (.1 + .9 * lit) * (1. - .7 * uDim);
  // beneath the words the silk passes into shadow, so it flows behind them and they stay clear
  // (its position as seen: nearer silk sits further out on screen)
  vec2 pw = vW.xy * (1. + .047 * vW.z);
  vec2 qd = max(uMask.xy - pw, pw - uMask.zw);
  float dOut = length(max(qd, 0.)) + min(max(qd.x, qd.y), 0.);
  col *= 1. - .86 * uMaskK * (1. - smoothstep(-.15, .85, dOut));

  // ends melt into the dark (per vertex, from the cloth), and the long edges are feathered softly
  float edge = smoothstep(0., .05, min(vUv.y, 1. - vUv.y));
  float a = uAlpha * vF.y * edge;
  if (a < .004) discard;
  col *= 1. + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 90.;
  gl_FragColor = vec4(col * a, a);
}`;

/** the soft light that gathers behind the mark while the silk holds it */
export const AURA_VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
export const AURA_FRAG = /* glsl */ `
uniform float uK; uniform vec3 uCore; uniform vec3 uWarm; uniform vec3 uGreen;
varying vec2 vUv;
void main(){
  vec2 p = (vUv - .5) * 18.;
  float r = length(p);
  float core = exp(-pow(r / 4.6, 2.)) * .7;
  float halo = exp(-pow((r - 4.2) / 2.2, 2.)) * .45;
  // the silk's colours, faintly, in the light round it: saffron above, green below
  vec3 tint = mix(uGreen, uWarm, smoothstep(-3., 3., p.y));
  vec3 col = uCore * (core * .8 + halo * .5) + tint * halo * .16;
  col *= uK * (1. - smoothstep(5.5, 8.8, r));
  col *= 1. + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 64.;
  gl_FragColor = vec4(max(col, 0.), 1.);
}`;
