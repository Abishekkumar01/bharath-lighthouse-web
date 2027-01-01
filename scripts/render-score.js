// renders the site's score once, offline, into a loopable recording (59 s: a 56 s cycle + 3 s of overlap for the crossfade)
const puppeteer = require('puppeteer-core'); const enter = require('./enter'); const fs = require('fs'); const sleep = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', protocolTimeout: 900000, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--window-size=900,600', '--autoplay-policy=no-user-gesture-required'] });
  const p = (await b.pages())[0]; await p.setViewport({ width: 900, height: 600 });
  p.on('pageerror', e => console.log('ERR', e.message.slice(0, 200)));
  await p.goto('http://127.0.0.1:3100/?intro=classic', { waitUntil: 'domcontentloaded', timeout: 240000 }); await enter(p); await sleep(3000);
  await p.mouse.move(600, 640); await p.mouse.click(600, 640); 
  for (let i = 0; i < 40; i++) { if (await p.evaluate(() => !!window.__tone)) break; await sleep(500); }
  const res = await p.evaluate(async () => {
    const Tn = window.__tone;
    const CH = [
      { pad: ['D2', 'A2', 'F3', 'C4', 'E4'], arp: ['D4', 'F4', 'A4', 'C5', 'E5'], root: 'D2' },
      { pad: ['A#1', 'F2', 'D3', 'A3', 'E4'], arp: ['A#3', 'D4', 'F4', 'A4', 'E5'], root: 'A#1' },
      { pad: ['F1', 'C2', 'A2', 'E3', 'G3'], arp: ['F4', 'A4', 'C5', 'E5', 'G5'], root: 'F2' },
      { pad: ['E1', 'C2', 'G2', 'D3', 'E3'], arp: ['C4', 'E4', 'G4', 'D5', 'E5'], root: 'C2' },
    ];
    const CY = 56, BAR = 14, LEN = CY * 2 + 6, SR = 44100;
    const up = (x, s = 12) => Tn.Frequency(x).transpose(s).toNote();
    const buf = await Tn.Offline(async ({ transport }) => {
      const at = (t, f) => transport.schedule((time) => f(time), Math.max(0, t));
      const out = new Tn.Gain(1).toDestination();
      const hp = new Tn.Filter({ type: 'highpass', frequency: 65, rolloff: -24, Q: 0.4 }).connect(out);
      const reverb = new Tn.Reverb({ decay: 7, preDelay: 0.06, wet: 1 }).connect(hp); await reverb.ready;
      const verb = new Tn.Gain(0.5).connect(reverb);
      const dry = new Tn.Gain(0.5).connect(hp);
      const delay = new Tn.PingPongDelay({ delayTime: 0.6087, feedback: 0.36, wet: 1 }).connect(verb);
      const dly = new Tn.Gain(0.3).connect(delay);
      const lfo = (f, min, max) => new Tn.LFO({ frequency: f, min, max }).start(0);
      // pad
      const padF = new Tn.Filter({ type: 'lowpass', frequency: 700, Q: 0.3 }); padF.connect(dry); padF.connect(verb);
      lfo(1 / CY, 420, 1250).connect(padF.frequency);
      const pad = new Tn.PolySynth(Tn.Synth, { oscillator: { type: 'fatsawtooth', count: 3, spread: 24 }, envelope: { attack: 6, decay: 2, sustain: 0.8, release: 11 } }).connect(padF);
      pad.volume.value = -28; pad.maxPolyphony = 24;
      const choir = new Tn.PolySynth(Tn.Synth, { oscillator: { type: 'sine' }, envelope: { attack: 7, decay: 1, sustain: 0.9, release: 10 } }).connect(verb);
      choir.volume.value = -27; choir.maxPolyphony = 16;
      // the warm, slowly beating body under everything: root and fifth, each as a close pair, breathing
      const bodyG = new Tn.Gain(1); bodyG.connect(dry); bodyG.connect(verb);
      lfo(4 / CY, 0.72, 1).connect(bodyG.gain);
      const body = new Tn.PolySynth(Tn.Synth, { oscillator: { type: 'fatsine', count: 2, spread: 7 }, envelope: { attack: 5, decay: 1, sustain: 1, release: 9 } }).connect(bodyG);
      body.volume.value = -27; body.maxPolyphony = 12;
      // pulse
      const pulseF = new Tn.Filter({ type: 'lowpass', frequency: 950, Q: 1.0 }); pulseF.connect(dry); pulseF.connect(dly); pulseF.connect(verb);
      const pulse = new Tn.PolySynth(Tn.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: 0.012, decay: 0.34, sustain: 0, release: 0.4 } }).connect(pulseF);
      pulse.volume.value = -30; pulse.maxPolyphony = 12;
      // felt piano + bell
      const pianoF = new Tn.Filter({ type: 'lowpass', frequency: 2200, Q: 0.2 }); pianoF.connect(dry); pianoF.connect(verb); pianoF.connect(dly);
      const piano = new Tn.PolySynth(Tn.FMSynth, { harmonicity: 1.001, modulationIndex: 1.3, oscillator: { type: 'sine' }, modulation: { type: 'triangle' }, envelope: { attack: 0.008, decay: 2.8, sustain: 0, release: 2.6 }, modulationEnvelope: { attack: 0.004, decay: 0.5, sustain: 0, release: 0.6 } }).connect(pianoF);
      piano.volume.value = -21; piano.maxPolyphony = 16;
      const bell = new Tn.FMSynth({ harmonicity: 3.01, modulationIndex: 6, envelope: { attack: 0.006, decay: 1.8, sustain: 0, release: 2 }, modulationEnvelope: { attack: 0.002, decay: 0.35, sustain: 0, release: 0.5 } }).connect(dly);
      bell.volume.value = -34;
      // air
      const airF = new Tn.Filter({ type: 'bandpass', frequency: 2000, Q: 0.6 }).connect(verb);
      new Tn.Noise({ type: 'pink', volume: -43 }).connect(airF).start(0);
      lfo(2 / CY, 1200, 3400).connect(airF.frequency);

      const PAT = [0, 2, 1, 3, 2, 4, 3, 1, 0, null, 2, 3, null, 4, 2, null];
      const STEP = BAR / 34;            // 34 soft eighths a chord (≈ 73 bpm)
      for (let cy = 0; cy < 3; cy++) for (let k = 0; k < 4; k++) {
        const t = cy * CY + k * BAR; if (t >= LEN - 1) continue;
        const c = CH[k];
        at(t + 0.05, (T) => pad.triggerAttackRelease(c.pad, BAR, T, 0.5));
        at(t + 0.4, (T) => choir.triggerAttackRelease(c.pad.slice(2).map((x) => up(x)), BAR - 0.4, T, 0.3));
        at(t + 0.1, (T) => body.triggerAttackRelease([c.root, up(c.root, 7), up(c.root, 12)], BAR, T, 0.4));
        // the pulse plays the first and third chord of the cycle in eighths, the others in quarters: it breathes
        for (let s = 0; s < 34; s++) {
          const idx = PAT[s % 16]; if (idx === null) continue;
          if (k % 2 === 1 && s % 2 === 1) continue;
          const ts = t + s * STEP; if (ts >= LEN - 1) continue;
          at(ts, (T) => pulse.triggerAttackRelease(c.arp[idx], 0.18, T, s % 8 === 0 ? 0.4 : 0.24 + ((s * 7) % 5) * 0.016));
        }
        const at2 = at; const P = (i, at, v, len = 1.9, oct = 12) => { if (t + at < LEN - 3) at2(t + at, (T) => piano.triggerAttackRelease(up(c.arp[i], oct), len, T, v)); };
        if (k === 0) { P(2, 5.0, 0.3); P(4, 9.4, 0.24); }
        if (k === 1) { P(1, 4.2, 0.28); P(2, 4.62, 0.32); P(4, 10.2, 0.2, 2.4, 0); }
        if (k === 2) { [0, 2, 3, 4, 3, 2].forEach((i, q) => P(i, 2.4 + q * 1.647, [0.24, 0.22, 0.26, 0.3, 0.24, 0.2][q], 2.6, 0)); }
        if (k === 3) { P(3, 3.6, 0.3); P(1, 8.2, 0.24); if (t + 9.6 < LEN - 3) at(t + 9.6, (T) => bell.triggerAttackRelease(up(c.arp[4]), 0.4, T, 0.2)); }
      }
      transport.start(0);
    }, LEN, 2, SR);
    const a = buf.getChannelData(0), c2 = buf.getChannelData(1);
    const i0 = Math.round(CY * SR), nS = Math.round(59 * SR);
    let pk = 0, sq = 0; for (let i = 0; i < nS; i++) { const l = a[i0 + i], r = c2[i0 + i]; pk = Math.max(pk, Math.abs(l), Math.abs(r)); sq += l * l + r * r; }
    const rms = Math.sqrt(sq / (2 * nS));
    const g = Math.min(0.5 / pk, 0.1 / rms);       // about −20 dBFS RMS, peaks under −6
    const pcm = new Int16Array(nS * 2);
    for (let i = 0; i < nS; i++) { pcm[2 * i] = Math.round(a[i0 + i] * g * 32767); pcm[2 * i + 1] = Math.round(c2[i0 + i] * g * 32767); }
    const u8 = new Uint8Array(pcm.buffer); let s = ''; const parts = [];
    for (let i = 0; i < u8.length; i += 30000) parts.push(btoa(String.fromCharCode.apply(null, u8.subarray(i, i + 30000))));
    return { pk, rms, g, parts };
  });
  console.log('peak', res.pk.toFixed(3), 'rms', res.rms.toFixed(4), 'gain', res.g.toFixed(2));
  fs.writeFileSync('../bed.pcm', Buffer.concat(res.parts.map(x => Buffer.from(x, 'base64'))));
  await b.close();
})();
