/* The duplex console is driven by one mutable object, written by a controller (the hero's clock or the
   story's scroll) and read by the console every frame. Nothing here re-renders React. */

export type Who = 'caller' | 'assistant';
/** What one lane is saying right now: `k` is how much of the line has been spoken (0..1). */
export type Cap = { text: string; gloss?: string; k: number; cut?: boolean; live: boolean } | null;

export type Drive = {
  listen: number;     // 0..1 caller's voice level (the microphone never closes, so it never quite reaches 0)
  speak: number;      // 0..1 assistant's voice level
  cut: number;        // 0..1 the moment the assistant yields to the caller
  caller: Cap;        // caption on the caller's lane
  assistant: Cap;     // caption on the assistant's lane
  understand: number; // 0..1 the understanding stage is busy (while the caller talks, and just after)
  filed: number;      // 0..1 the confirmation that the request went to the officer
  clock: number;      // seconds on the call timer
  live: number;       // 0..1 the call is connected (fades the console up)
  /** set by the console's "Cut in" button; the hero clock consumes it */
  request: number;
};

export const makeDrive = (): Drive => ({
  listen: 0, speak: 0, cut: 0, caller: null, assistant: null, understand: 0, filed: 0, clock: 0, live: 0, request: 0,
});

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lin = (a: number, b: number, x: number) => clamp01((x - a) / (b - a));

/** A speech-like level: syllables riding on words, with short gaps between words. */
export function syllables(t: number, seed: number) {
  const s = 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 3.9 + seed);
  const w = 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 1.17 + seed * 2.3) * Math.sin(t * Math.PI * 2 * 0.53 + seed);
  const gate = smooth(0.18, 0.42, w);
  const jitter = 0.85 + 0.15 * Math.sin(t * 37.0 + seed * 5.0);
  return (0.4 + 0.6 * s * s) * (0.28 + 0.72 * gate) * jitter;
}

/** Someone talking between `a` and `b` seconds (soft attack and release). */
export function talk(t: number, a: number, b: number, seed: number) {
  if (t < a - 0.1 || t > b + 0.25) return 0;
  const win = smooth(a - 0.08, a + 0.12, t) * (1 - smooth(b, b + 0.22, t));
  return win * syllables(t - a, seed);
}

/** A hard stop: level falls to nothing in a few frames (barge-in). */
export function talkCut(t: number, a: number, cutAt: number, seed: number) {
  if (t < a - 0.1 || t > cutAt + 0.06) return 0;
  return smooth(a - 0.08, a + 0.12, t) * (1 - smooth(cutAt, cutAt + 0.05, t)) * syllables(t - a, seed);
}

/** mm:ss */
export const clockText = (s: number) => { const v = Math.max(0, Math.floor(s)); return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`; };
