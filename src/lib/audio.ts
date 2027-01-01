/* Sound design for the site.
   The score is a recording (public/sfx/score.mp3): a slow night-valley ambience in D minor: wide pads, a warm
   beating body, air, a soft pulse, felt-piano phrases, all in a long hall. It is looped with a crossfade and
   coloured by chapter with one filter and one gain. (25 Dec: until now the score was synthesised live, which on
   integrated laptops crackled whenever the 3D was busy; playing a recording costs the audio thread almost nothing.
   The recording is rendered from the same instruments by an offline script, so it can be re-made.)
   Live, and rare: a soft chime while the Vidhana Soudha assembles, the compute hall's room and doors, the tunnel's
   air, and the interface sounds (felt click, glass note, air between menu headings, recorded menu swell and
   the recorded "unlock" when the film returns to its beginning). */
import type { Fx } from './audio/fx';
type ToneNS = typeof import('tone');
type DirectorMod = typeof import('@/components/three/director');

let T: ToneNS | null = null;
let ready = false;
let enabled = false;
let starting: Promise<void> | null = null;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const n: Record<string, any> = {};
let fx: Fx | null = null;
type Layer = 'compute' | 'build' | 'network' | 'tunnel';
const layers: Record<Layer, number> = { compute: 0, build: 0, network: 0, tunnel: 0 };
type Sfx = 'menu' | 'unlock';

// Dm9 → Bbmaj7(#11) → Fmaj9 → C(add9)/E : calm, cinematic, a little nocturnal
const CHORDS = [
  { pad: ['D2', 'A2', 'F3', 'C4', 'E4'], arp: ['D4', 'F4', 'A4', 'C5', 'E5'], root: 'D1' },
  { pad: ['A#1', 'F2', 'D3', 'A3', 'E4'], arp: ['A#3', 'D4', 'F4', 'A4', 'E5'], root: 'A#0' },
  { pad: ['F1', 'C2', 'A2', 'E3', 'G3'], arp: ['F4', 'A4', 'C5', 'E5', 'G5'], root: 'F0' },
  { pad: ['E1', 'C2', 'G2', 'D3', 'E3'], arp: ['C4', 'E4', 'G4', 'D5', 'E5'], root: 'C1' },
];

let velA = -1, velT = 0;
const DEV = process.env.NODE_ENV !== 'production';
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const log: { s: string; ch: string; r: number }[] = [];
/** the compute hall bed's level at full presence: a soft room under the music (24 Dec: it was too loud, and the
 *  music dropped out in the hall; now the score keeps playing over a quiet room) */
const HALL = 0.55;

/* the moods the score leans into, by chapter (0..1 each, changed with slow ramps, never per frame) */
const mood = { map: 0, aura: 0 };

async function build() {
  T = await import('tone');
  const Tn = T;
  // A roomy output buffer: the page renders heavy 3D while you scroll, and nothing here needs tight timing.
  // (dev only: ?alat=0.15 tries another buffer size)
  const alat = DEV ? Number(new URLSearchParams(window.location.search).get('alat')) : 0;
  Tn.setContext(new Tn.Context(new AudioContext({ latencyHint: alat > 0 ? alat : 0.25 })));
  Tn.getContext().lookAhead = 0.15;
  await Tn.start();

  n.master = new Tn.Volume(-Infinity).toDestination();
  n.limiter = new Tn.Limiter(-1.5).connect(n.master);
  // effects bus: nothing below ~65 Hz (laptop drivers rattle), a trim for headroom
  n.trim = new Tn.Gain(0.6).connect(n.limiter);
  n.hp = new Tn.Filter({ type: 'highpass', frequency: 65, rolloff: -24, Q: 0.4 }).connect(n.trim);
  n.reverb = new Tn.Reverb({ decay: 3.2, preDelay: 0.05, wet: 1 }).connect(n.hp);
  await n.reverb.ready;
  n.verbSend = new Tn.Gain(0.44).connect(n.reverb);
  n.dry = new Tn.Gain(0.5).connect(n.hp);
  n.delay = new Tn.FeedbackDelay({ delayTime: 0.6, feedback: 0.3, wet: 1 }).connect(n.verbSend);
  n.delaySend = new Tn.Gain(0.3).connect(n.delay);

  // recorded one-shots (decoded once; playing them costs the audio thread almost nothing)
  n.sfxBus = new Tn.Gain(1).connect(n.limiter);
  const player = (url: string, volume: number) => new Tn.Player({ url, volume, fadeOut: 0.04 }).connect(n.sfxBus);
  n.sfx = {
    menu: [player('/sfx/menu-open.mp3', -4)],
    unlock: [player('/sfx/unlock.mp3', -5)],
  };
  n.sfxNext = { menu: 0, unlock: 0 };

  // the score: one recording, looped with a 3 s crossfade between two players. A single lowpass colours it by
  // chapter (darker in the compute hall, open in the aura) and a gain sets its level; both only ever glide.
  n.bedFilter = new Tn.Filter({ type: 'lowpass', frequency: 9000, Q: 0.2 }).connect(n.limiter);
  n.bedGain = new Tn.Gain(BED_LEVEL).connect(n.bedFilter);
  n.bed = [0, 1].map(() => new Tn.Player({ url: '/sfx/score.mp3', fadeIn: BED_XF, fadeOut: BED_XF }).connect(n.bedGain));

  // interface: a soft glass tick on hover (rounded attack: no click in it)
  n.tick = new Tn.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.006, decay: 0.07, sustain: 0, release: 0.06 } }).connect(n.verbSend);
  n.tick.volume.value = -32;

  // chapter swell + distant boom
  n.swellFilter = new Tn.Filter({ type: 'lowpass', frequency: 1400 }).connect(n.verbSend);
  n.swell = new Tn.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.9, decay: 0.2, sustain: 0.15, release: 2.2 } }).connect(n.swellFilter);
  n.swell.volume.value = -34;
  n.boom = new Tn.MembraneSynth({ pitchDecay: 0.09, octaves: 2.5, envelope: { attack: 0.003, decay: 1.8, sustain: 0, release: 1.4 } }).connect(n.dry);
  n.boom.volume.value = -34;

  // tunnel: rushing air + low rumble that follow the layer level (the sources run only while audible)
  n.tunnelGain = new Tn.Gain(0).connect(n.dry);
  n.tunnelFilter = new Tn.Filter({ type: 'bandpass', frequency: 420, Q: 0.7 }).connect(n.tunnelGain);
  n.tunnelNoise = new Tn.Noise({ type: 'pink', volume: -21 }).connect(n.tunnelFilter);
  n.rumble = new Tn.Oscillator({ frequency: 78, type: 'sine', volume: -28 }).connect(n.tunnelGain);

  // compute hall: a steady, calm room under the music: moving air and a low hum (running only while audible)
  n.fanGain = new Tn.Gain(0).connect(n.dry);
  n.fanFilter = new Tn.Filter({ type: 'lowpass', frequency: 650, Q: 0.4 }).connect(n.fanGain);
  n.fanHp = new Tn.Filter({ type: 'highpass', frequency: 160, Q: 0.5 }).connect(n.fanFilter);
  n.fan = new Tn.Noise({ type: 'pink', volume: -12 }).connect(n.fanHp);
  n.hum1 = new Tn.Oscillator({ frequency: 100, type: 'sine', volume: -30 }).connect(n.fanGain);
  n.hum2 = new Tn.Oscillator({ frequency: 200, type: 'sine', volume: -35 }).connect(n.fanGain);

  // the Soudha assembling: a soft, round chime, mostly reverb
  n.chimeFilter = new Tn.Filter({ type: 'lowpass', frequency: 1800, Q: 0.2 });
  n.chimeFilter.connect(n.verbSend); n.chimeFilter.connect(n.dry);
  n.chime = new Tn.PolySynth(Tn.Synth, { oscillator: { type: 'sine' }, envelope: { attack: 0.02, decay: 0.9, sustain: 0, release: 1.2 } }).connect(n.chimeFilter);
  n.chime.maxPolyphony = 6;
  n.chime.volume.value = -15;

  // story effects (doors, air, the tray) and the soft interface sounds
  fx = (await import('./audio/fx')).createFx(Tn, { dry: n.dry, verb: n.verbSend, delay: n.delaySend });

  // one gentle note at a time, climbing the chord the recording is on, while the building rises
  let chimeStep = 0;
  n.buildTimer = setInterval(() => {
    if (!(enabled && layers.build > 0.05 && building)) { chimeStep = 0; return; }
    if (Math.random() > 0.72) return;
    const c = chordNow(); const note = c.arp[chimeStep % c.arp.length]; chimeStep++;
    n.chime.triggerAttackRelease(Tn.Frequency(note).transpose(12).toNote(), 0.9, Tn.now() + 0.02, (0.3 + Math.random() * 0.14) * Math.min(1, layers.build));
  }, 640);

  await Tn.loaded().catch(() => {});
  ready = true;
  n.story = setInterval(tick, 100);
  n.bedTimer = setInterval(bedLoop, 1000);
  if (DEV) Object.assign(window, { __tone: Tn, __audioNodes: n, __fx: fx, __audioLog: log, __audioMood: mood, __audioSees: () => ({ home: document.documentElement.dataset.home, dir: !!dir, ch: dir?.director.chapter, r: dir?.director.r, force: dir?.director.force, enabled, mood: { ...mood } }) });
}

/* ---------- the recorded score: a 56 s cycle (four chords of 14 s), the file carries 3 s more for the crossfade ---------- */
const BED_CYCLE = 56, BED_XF = 3, BED_LEVEL = 1.25;
let bedNext = -1, bedK = 0, bedT0 = 0;
/** keeps the loop going: each player is started exactly one cycle after the other and fades out under it */
function bedLoop() {
  if (!ready || !enabled || !T) return;
  const [a, b] = n.bed as { loaded: boolean; start: (t: number) => void; stop: (t: number) => void }[];
  if (!a.loaded || !b.loaded) return;
  const t = T.getContext().currentTime;
  if (bedNext < 0 || t > bedNext + BED_CYCLE) {          // first start (or the timer slept through a whole cycle)
    try { a.stop(t); b.stop(t); } catch { /* not playing */ }
    bedK = 0; bedT0 = t + 0.1; n.bed[0].start(bedT0); bedNext = bedT0 + BED_CYCLE;
    return;
  }
  if (t > bedNext - 20) {                                // schedule the next pass well ahead
    const cur = n.bed[bedK], nxt = n.bed[1 - bedK];
    nxt.start(bedNext); cur.stop(bedNext);
    bedK = 1 - bedK; bedT0 = bedNext; bedNext += BED_CYCLE;
  }
}
/** the chord the recording is on right now */
function chordNow() {
  const t = T ? T.getContext().currentTime : 0;
  let u = t - bedT0; if (u < 0) u += BED_CYCLE;
  return CHORDS[Math.floor((u % BED_CYCLE) / 14) % CHORDS.length];
}

// UI sounds play on the audio clock directly (no look-ahead), so clicks land on the click
const now = () => T!.immediate();
let suspendTimer: ReturnType<typeof setTimeout> | null = null;

/** play a recorded effect; returns false when it isn't loaded yet */
function sfx(name: Sfx, duration?: number) {
  const list = n.sfx?.[name] as { loaded: boolean; start: (t?: number, o?: number, d?: number) => void; stop: (t?: number) => void }[] | undefined;
  if (!list) return false;
  const i = n.sfxNext[name] % list.length; n.sfxNext[name]++;
  const p = list[i];
  if (!p.loaded) return false;
  try { if ((p as unknown as { state: string }).state === 'started') p.stop(); } catch { /* not playing */ }
  try { p.start(now(), 0, duration); } catch { return false; }
  return true;
}

/* ---------- beds whose sources run only while audible (CPU the audio thread does not have to spend) ---------- */
const beds: Record<'tunnel' | 'compute', { on: boolean; off: number }> = { tunnel: { on: false, off: 0 }, compute: { on: false, off: 0 } };
function bed(name: 'tunnel' | 'compute', level: number) {
  const b = beds[name];
  const list = name === 'tunnel' ? [n.tunnelNoise, n.rumble] : [n.fan, n.hum1, n.hum2];
  const t = performance.now();
  if (level > 0.001) {
    b.off = 0;
    if (!b.on) { b.on = true; list.forEach((s) => { try { s.start(); } catch { /* running */ } }); }
  } else if (b.on) {
    if (!b.off) b.off = t;
    else if (t - b.off > 3000) { b.on = false; list.forEach((s) => { try { s.stop(); } catch { /* stopped */ } }); }
  }
}

/* ---------- the film → mood and story sounds (10×/s; parameters change only on real changes, with ramps) ---------- */
let dir: DirectorMod | null = null; let dirLoading = false;
let lastT = 0, lastCh = '', lastZ = 0, speed = 0, near = 0, lastFan = -1;
let building = false;
let trayOut = false, prevOut = 0;
const DOORS = [1.42, -13.8, -28.92];         // the walked aisle's sliding doors (the middle pair parts together)
const doorOpen = [false, false, false];
const doorDist = [NaN, NaN, NaN], doorAhead = [NaN, NaN, NaN];
const armed: Record<string, boolean> = {};
/** fires once when v rises through `at` (and only if it lands close by: a big jump skips the moment) */
function cross(key: string, v: number, at: number, hyst = 0.02) {
  if (v < at - hyst) { armed[key] = true; return false; }
  if (armed[key] && v >= at) { armed[key] = false; return v < at + 0.1; }
  return false;
}
function note(s: string, ch: string, r: number) { if (DEV) { log.push({ s, ch, r: +r.toFixed(3) }); if (log.length > 400) log.shift(); } }

function setMood(key: 'map' | 'aura', v: number) {
  if (mood[key] === v) return;
  mood[key] = v;
}
/** the score's colour and level by chapter: darker and a little lower in the compute hall, open and fuller in the
 *  aura. One slow ramp each, only when the target really changes: nothing here can step or zip. */
let bedCut = 9000, bedLvl = BED_LEVEL;
function padGlide() {
  const cut = layers.compute > 0.5 ? 1700 : layers.tunnel > 0.3 ? 2600 : 9000;
  const lvl = BED_LEVEL * (1 - 0.22 * Math.min(1, layers.compute) + 0.16 * mood.aura);
  if (cut !== bedCut) { bedCut = cut; n.bedFilter.frequency.cancelScheduledValues(now()); n.bedFilter.frequency.exponentialRampTo(cut, 3.5); }
  if (Math.abs(lvl - bedLvl) > 0.02) { bedLvl = lvl; n.bedGain.gain.cancelScheduledValues(now()); n.bedGain.gain.rampTo(lvl, 3); }
}

function tick() {
  if (!enabled || !ready || !fx) return;
  const tNow = performance.now(); const dt = Math.min(0.3, (tNow - (lastT || tNow)) / 1000) || 0.1; lastT = tNow;
  bed('tunnel', layers.tunnel); bed('compute', layers.compute);
  padGlide();
  const home = document.documentElement.dataset.home === '1';
  if (home && !dir && !dirLoading) { dirLoading = true; import('@/components/three/director').then((m) => { dir = m; }).catch(() => { dirLoading = false; }); }
  const d = home && dir ? dir.director : null;
  if (!d || d.force) { setMood('map', 0); setMood('aura', 0); building = false; return; }
  const ch = d.chapter, r = d.r, z = d.pos.z;
  setMood('map', ch === 'bharat' && r < 0.94 ? 1 : 0);
  setMood('aura', ch === 'foundation' && r >= 0.7 ? 1 : 0);
  building = ch === 'foundation' && r > 0.24 && r < 0.68;

  if (ch !== lastCh) { lastCh = ch; lastZ = z; speed = 0; prevOut = 0; trayOut = false; doorOpen.fill(false); doorDist.fill(NaN); doorAhead.fill(NaN); }
  speed += (Math.abs(z - lastZ) / dt - speed) * 0.4; lastZ = z;
  const fire = (key: string, at: number, f: () => void) => { if (cross(`${ch}:${key}`, r, at)) { f(); note(key, ch, r); } };

  if (ch === 'foundation') {
    // the aura closes over the Soudha: one shimmer of the chord, high and soft
    fire('aura', 0.7, () => { const c = ['D5', 'F5', 'A5', 'C6', 'E6']; c.forEach((x, k) => n.chime.triggerAttackRelease(x, 2.2, now() + 0.05 + k * 0.16, 0.3 - k * 0.03)); });
  } else if (ch === 'compute') {
    // the sliding doors part as you approach (the leaves start moving at 4.2 m) and close as you move away,
    // whichever way you are scrolling; arriving mid-hall (a jump) just takes the doors' state silently
    DOORS.forEach((dz, k) => {
      const ahead = z - dz, dist = Math.abs(ahead);
      const pDist = doorDist[k], pAhead = doorAhead[k];
      doorDist[k] = dist; doorAhead[k] = ahead;
      if (Number.isNaN(pDist)) { doorOpen[k] = dist < 4.0; return; }
      if (!doorOpen[k] && dist < 4.0) { doorOpen[k] = true; if (dist < pDist) { fx!.door(true); note(`door${k}-open`, ch, r); } }
      else if (doorOpen[k] && dist > 4.6) { doorOpen[k] = false; if (dist > pDist) { fx!.door(false); note(`door${k}-close`, ch, r); } }
      // air going past as you cross the doorway
      if (Math.sign(ahead) !== Math.sign(pAhead) && speed > 0.8) { fx!.whoosh(clamp((speed - 0.5) / 5)); note(`door${k}-pass`, ch, r); }
    });
    // the GPU tray slides out on its rails, then home again
    const out = smooth(0.47, 0.6, r) * (1 - smooth(0.72, 0.8, r));
    if (!trayOut && out > 0.06 && out > prevOut) { trayOut = true; fx.tray(true); note('tray-out', ch, r); }
    else if (trayOut && out < 0.94 && out < prevOut && prevOut >= 0.94) { trayOut = false; fx.tray(false); note('tray-in', ch, r); }
    else if (trayOut && out < 0.02) trayOut = false;
    prevOut = out;
    // inside a run of racks the air handlers are close; in the crossing between runs they fall back
    const inRun = (z < 1.4 && z > -12.6) || (z < -14.6 && z > -28.6) ? 1 : 0;
    near += (inRun - near) * 0.15;
  }

  // the hall bed follows proximity, gently (only real changes reach the audio thread)
  if (layers.compute > 0.001) {
    const fan = layers.compute * HALL * (0.8 + 0.2 * near);
    if (Math.abs(fan - lastFan) > 0.02) { lastFan = fan; n.fanGain.gain.setTargetAtTime(enabled ? fan : 0, now(), 0.8); }
  }
}

export const audio = {
  async enable() {
    if (!starting) starting = build();
    await starting;
    enabled = true;
    if (suspendTimer) { clearTimeout(suspendTimer); suspendTimer = null; }
    await (T!.getContext().rawContext as AudioContext).resume().catch(() => {});
    n.master.volume.cancelScheduledValues(now());
    n.master.volume.rampTo(-3, 2.4);
    (Object.keys(layers) as Layer[]).forEach((k) => audio.setLayer(k, layers[k]));
    bedLoop();
  },
  disable() {
    enabled = false;
    if (!ready) return;
    n.master.volume.rampTo(-Infinity, 0.8);
    // once faded, let the audio thread sleep: no CPU spent on a muted score
    suspendTimer = setTimeout(() => {
      if (enabled) return;
      (T!.getContext().rawContext as AudioContext).suspend().catch(() => {});
    }, 1000);
  },
  get on() { return enabled; },
  hover() {
    if (!enabled || !ready) return;
    n.tick.triggerAttackRelease(1900 + Math.random() * 300, 0.04);
  },
  /** every button and link: a soft felt click */
  click() { if (enabled && ready) fx!.click(); },
  /** the full-screen menu opening (the recorded swell) / closing (one soft glass note) */
  menu(open: boolean) {
    if (!enabled || !ready) return;
    if (open) { if (!sfx('menu', 2.6)) fx!.open(); } else fx!.close();
  },
  /** entering the site, returning to the beginning */
  unlock() {
    if (!enabled || !ready) return;
    if (!sfx('unlock', 3.2)) audio.transition();
  },
  /** a panel, dropdown or hotspot opens: one glass note over a breath of air */
  open() { if (enabled && ready) fx!.open(); },
  slide(dir: number) { if (enabled && ready) fx!.slide(dir); },
  close() { if (enabled && ready) fx!.close(); },
  /** a chapter hands over to the next: a swell of air and a distant boom */
  transition() {
    if (!enabled || !ready) return;
    n.swell.triggerAttackRelease(0.9);
    n.boom.triggerAttackRelease('D2', 1.2, now() + 0.7, 0.45);
  },
  /** px/frame from Lenis: only the tunnel's air follows scroll speed now (the score is a recording and does not) */
  setVelocity(v: number) {
    if (!ready || layers.tunnel <= 0.01) return;
    const a = Math.min(1, Math.abs(v) / 60);
    const t = performance.now();
    if (Math.abs(a - velA) < 0.06 || t - velT < 150) return;
    velA = a; velT = t;
    const T0 = now();
    n.tunnelFilter.frequency.setTargetAtTime(380 + a * 1100, T0, 0.8);
    n.tunnelGain.gain.setTargetAtTime(enabled ? layers.tunnel * (0.2 + a * 0.25) : 0, T0, 0.8);
  },
  setLayer(name: Layer, v: number) {
    const prev = layers[name];
    layers[name] = v;
    if (!ready || (prev === v && name !== 'compute')) return;
    if (name === 'compute') {
      if (v <= 0.001) { n.fanGain.gain.setTargetAtTime(0, now(), 0.4); lastFan = -1; }
      else if (prev <= 0.001) lastFan = -1;
    }
    if (name === 'tunnel') n.tunnelGain.gain.setTargetAtTime(enabled ? v * 0.22 : 0, now(), 0.25);
  },
};
