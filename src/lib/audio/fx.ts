/* eslint-disable @typescript-eslint/no-explicit-any */
/* The few synthesised story effects the film needs, and the soft interface sounds.
   Built once, a handful of nodes, re-triggered: nothing runs between uses (noise sources start on the
   trigger and stop after the release), so they cost the audio thread nothing while silent.
   Every envelope is smooth: no fast tremolo, no random ticks, no bright resonant noise. */
type ToneNS = typeof import('tone');
export type Out = { dry: any; verb: any; delay: any };

export function createFx(Tn: ToneNS, out: Out) {
  const now = () => Tn.immediate();
  const ramp = (p: any, a: number, b: number, t: number, d: number) => {
    p.cancelScheduledValues(t); p.setValueAtTime(a, t); p.exponentialRampToValueAtTime(b, t + d);
  };
  const toVerb = (amount: number) => new Tn.Gain(amount).connect(out.verb);

  /* ---------- compute hall ---------- */
  // A glass containment door: a muted latch, a soft pneumatic breath, the leaves gliding on their track, a soft
  // stop. Two voices, so the door closing behind you and the next one opening can overlap.
  const mkDoor = () => {
    const pan = new Tn.Panner(0); pan.connect(out.dry); pan.connect(toVerb(0.32));
    const soft = new Tn.Filter({ type: 'lowpass', frequency: 2600, Q: 0.3 }).connect(pan);
    const breathF = new Tn.Filter({ type: 'bandpass', frequency: 1600, Q: 0.8 }).connect(soft);
    const breath = new Tn.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.07, decay: 0.55, sustain: 0, release: 0.4 } }).connect(breathF);
    breath.volume.value = 4;
    const glideF = new Tn.Filter({ type: 'lowpass', frequency: 420, Q: 0.5 }).connect(pan);
    const glide = new Tn.NoiseSynth({ noise: { type: 'brown' }, envelope: { attack: 0.28, decay: 0.45, sustain: 0.3, release: 0.45 } }).connect(glideF);
    glide.volume.value = 7;
    const latchF = new Tn.Filter({ type: 'lowpass', frequency: 760, Q: 0.4 }).connect(pan);
    const latch = new Tn.MembraneSynth({ pitchDecay: 0.018, octaves: 1.3, envelope: { attack: 0.001, decay: 0.13, sustain: 0, release: 0.05 } }).connect(latchF);
    latch.volume.value = 3;
    return { breath, breathF, glide, glideF, latch, latchF, busy: 0 };
  };
  const doors = [mkDoor(), mkDoor()];

  // passing through a doorway: air moving past, slow in and out, drifting across the stereo field
  const whF = new Tn.Filter({ type: 'bandpass', frequency: 500, Q: 0.7 });
  const whPan = new Tn.Panner(0); whPan.connect(out.dry); whPan.connect(toVerb(0.35));
  const whLp = new Tn.Filter({ type: 'lowpass', frequency: 2000, Q: 0.3 }).connect(whPan); whF.connect(whLp); // airy, not hissy
  const wh = new Tn.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.32, decay: 0.4, sustain: 0, release: 0.6 } }).connect(whF);
  wh.volume.value = 10;

  // the GPU tray on telescopic rails: a smooth, low glide and a soft stop (from the rack on the left)
  const trayPan = new Tn.Panner(-0.3); trayPan.connect(out.dry); trayPan.connect(toVerb(0.2));
  const trayF = new Tn.Filter({ type: 'lowpass', frequency: 620, Q: 0.4 }).connect(trayPan);
  const trayGlide = new Tn.NoiseSynth({ noise: { type: 'brown' }, envelope: { attack: 0.14, decay: 0.4, sustain: 0.4, release: 0.3 } }).connect(trayF);
  trayGlide.volume.value = 9;
  const trayStopF = new Tn.Filter({ type: 'lowpass', frequency: 900 }).connect(trayPan);
  const trayStop = new Tn.MembraneSynth({ pitchDecay: 0.02, octaves: 1.4, envelope: { attack: 0.001, decay: 0.14, sustain: 0, release: 0.05 } }).connect(trayStopF);
  trayStop.volume.value = 3;

  /* ---------- interface: soft, felt, never two-note jingles ---------- */
  const tink = new Tn.FMSynth({ harmonicity: 2, modulationIndex: 0.7, envelope: { attack: 0.002, decay: 0.12, sustain: 0, release: 0.08 }, modulationEnvelope: { attack: 0.002, decay: 0.05, sustain: 0, release: 0.05 } });
  const tinkF = new Tn.Filter({ type: 'lowpass', frequency: 3200 }); tink.connect(tinkF); tinkF.connect(out.dry); tinkF.connect(toVerb(0.25));
  tink.volume.value = -4;
  const tock = new Tn.MembraneSynth({ pitchDecay: 0.008, octaves: 1.2, envelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.03 } }).connect(out.dry);
  tock.volume.value = -4;
  const glass = new Tn.PolySynth(Tn.FMSynth, { harmonicity: 3, modulationIndex: 1.2, envelope: { attack: 0.004, decay: 0.9, sustain: 0, release: 0.8 }, modulationEnvelope: { attack: 0.002, decay: 0.2, sustain: 0, release: 0.2 } });
  const glassF = new Tn.Filter({ type: 'lowpass', frequency: 2600 }); glass.connect(glassF); glassF.connect(toVerb(0.6)); glassF.connect(out.dry);
  glass.maxPolyphony = 4; glass.volume.value = 0;
  const whisperF = new Tn.Filter({ type: 'lowpass', frequency: 500, Q: 0.6 });
  whisperF.connect(out.dry); whisperF.connect(toVerb(0.5));
  const whisper = new Tn.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.08, decay: 0.3, sustain: 0, release: 0.35 } }).connect(whisperF);
  whisper.volume.value = 5;

  // moving between menu headings: a short, clear sweep of air (its own voice, so it can be quick and present)
  const swF = new Tn.Filter({ type: 'bandpass', frequency: 900, Q: 1.1 });
  const swPan = new Tn.Panner(0); swF.connect(swPan); swPan.connect(out.dry); swPan.connect(toVerb(0.4));
  const sw = new Tn.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.05, decay: 0.2, sustain: 0, release: 0.16 } }).connect(swF);
  sw.volume.value = 13;

  const last: Record<string, number> = {};
  const gate = (k: string, ms: number) => { const t = performance.now(); if (t - (last[k] ?? -1e9) < ms) return false; last[k] = t; return true; };

  return {
    /** a sliding glass door; open = parting ahead of you, otherwise closing behind (quieter, duller) */
    door(open: boolean) {
      const t = now() + 0.01;
      const D = doors.find((v) => v.busy < t);
      if (!D) return;
      D.busy = t + 1.5;
      if (open) {
        D.latch.triggerAttackRelease('A2', 0.06, t, 0.3);
        D.latchF.frequency.setValueAtTime(760, t);
        ramp(D.breathF.frequency, 2200, 800, t + 0.03, 0.65); D.breath.triggerAttackRelease(0.35, t + 0.03, 0.7);
        ramp(D.glideF.frequency, 300, 560, t + 0.1, 0.8); D.glide.triggerAttackRelease(0.7, t + 0.1, 0.75);
        D.latch.triggerAttackRelease('E2', 0.08, t + 1.02, 0.18);
      } else {
        D.latchF.frequency.setValueAtTime(520, t);
        ramp(D.glideF.frequency, 520, 300, t, 0.8); D.glide.triggerAttackRelease(0.65, t, 0.42);
        ramp(D.breathF.frequency, 1300, 700, t + 0.3, 0.5); D.breath.triggerAttackRelease(0.2, t + 0.3, 0.3);
        D.latch.triggerAttackRelease('D2', 0.08, t + 0.95, 0.2);
      }
    },
    /** air going past as you pass through a doorway: k 0..1 intensity (walking pace) */
    whoosh(k: number) {
      if (!gate('wh', 1200)) return;
      const t = now() + 0.01; const dir = Math.random() < 0.5 ? -1 : 1;
      whPan.pan.cancelScheduledValues(t); whPan.pan.setValueAtTime(-0.35 * dir, t); whPan.pan.linearRampToValueAtTime(0.35 * dir, t + 1.1);
      whF.frequency.cancelScheduledValues(t); whF.frequency.setValueAtTime(320, t);
      whF.frequency.exponentialRampToValueAtTime(1000 + 500 * k, t + 0.4);
      whF.frequency.exponentialRampToValueAtTime(420, t + 1.1);
      wh.triggerAttackRelease(0.35, t, 0.35 + 0.45 * k);
    },
    /** the GPU tray: out = gliding out, otherwise gliding home */
    tray(outward: boolean) {
      if (!gate('tray', 1500)) return;
      const t = now() + 0.01;
      const [a, b] = outward ? [380, 700] : [700, 360];
      ramp(trayF.frequency, a, b, t, 1.0);
      trayGlide.triggerAttackRelease(0.9, t, 0.6);
      trayStop.triggerAttackRelease(outward ? 'B2' : 'G2', 0.08, t + 1.05, 0.32);
    },
    /* interface */
    click() {
      const t = now();
      tink.triggerAttackRelease('E6', 0.06, t, 0.55); tock.triggerAttackRelease('A3', 0.03, t, 0.5);
    },
    open() {
      const t = now();
      whisperF.frequency.cancelScheduledValues(t); whisperF.frequency.setValueAtTime(420, t); whisperF.frequency.exponentialRampToValueAtTime(1500, t + 0.3);
      whisper.triggerAttackRelease(0.2, t, 1);
      glass.triggerAttackRelease('A5', 0.4, t + 0.04, 0.85);
    },
    close() { glass.triggerAttackRelease('E5', 0.35, now(), 0.4); },
    /** moving from one menu heading to the next: a short breath of air, rising when moving right, falling when moving left */
    slide(dir: number) {
      if (!gate('slide', 110)) return;
      const t = now(); const d = dir >= 0 ? 1 : -1;
      const [f0, f1] = d > 0 ? [520, 2400] : [2200, 560];
      swF.frequency.cancelScheduledValues(t); swF.frequency.setValueAtTime(f0, t); swF.frequency.exponentialRampToValueAtTime(f1, t + 0.24);
      swPan.pan.cancelScheduledValues(t); swPan.pan.setValueAtTime(-0.4 * d, t); swPan.pan.linearRampToValueAtTime(0.4 * d, t + 0.26);
      sw.triggerAttackRelease(0.14, t, 1);
    },
  };
}
export type Fx = ReturnType<typeof createFx>;
