import type { Cap, Drive, Who } from './drive';

/* The illustrative conversation the voice pages play. Plain words, no product name.
   A caller reports a power cut in mixed Kannada and English, interrupts, coughs,
   and the assistant reads back before it files anything. */

export type Line = { who: 'caller' | 'assistant' | 'note'; text: string; gloss?: string; cut?: boolean };

/** The hero's looping exchange (seconds within a 13 s cycle). */
export const HERO_LINES: { at: number; until: number; line: Line }[] = [
  { at: 0.2, until: 2.7, line: { who: 'caller', text: 'Namma street-alli current illa since morning.', gloss: 'No power on our street since morning.' } },
  { at: 2.8, until: 5.15, line: { who: 'assistant', text: 'I can help with that. Let me find your connection and', cut: true } },
  { at: 5.05, until: 6.8, line: { who: 'caller', text: 'The pole near the school is sparking!' } },
  { at: 6.9, until: 10.6, line: { who: 'assistant', text: 'That is a safety risk. I am marking it urgent for the section officer.' } },
  { at: 10.8, until: 11.8, line: { who: 'caller', text: 'Yes, please.' } },
  { at: 11.9, until: 13, line: { who: 'assistant', text: 'Filed. Updates will come on WhatsApp.' } },
];

export type Stage = { id: string; title: string; body: string; lines: (Line & { from: number; to: number })[] };

/** The scroll story: four short stages, each with its own window of the conversation (from/to are local 0..1).
    It shows what it is like to talk to it, not how it is built. */
export const STAGES: Stage[] = [
  {
    id: 'open', title: 'Always listening',
    body: 'Like a person on a phone call, it can hear you while it talks.',
    lines: [],
  },
  {
    id: 'speak', title: 'Speak the way you speak',
    body: 'Kannada, English, or both in one sentence.',
    lines: [{ who: 'caller', text: 'Hello, namma street-alli current illa since morning.', gloss: 'No power on our street since morning.', from: 0.08, to: 0.7 }],
  },
  {
    id: 'interrupt', title: 'Cut in any time',
    body: 'It stops, listens and changes course.',
    lines: [
      { who: 'assistant', text: 'I can help with that. Let me find your connection, and then I will', cut: true, from: 0.02, to: 0.33 },
      { who: 'caller', text: 'Sorry, the pole near the school is sparking!', from: 0.36, to: 0.6 },
      { who: 'assistant', text: 'That is a safety risk. I am marking it urgent first.', from: 0.66, to: 0.96 },
    ],
  },
  {
    id: 'readback', title: 'Nothing filed without a yes',
    body: 'It reads back what it heard, then passes it to the right officer.',
    lines: [
      { who: 'assistant', text: 'No power since morning, and a sparking pole near the school. Shall I file it as urgent?', from: 0.02, to: 0.5 },
      { who: 'caller', text: 'Yes, please.', from: 0.55, to: 0.68 },
      { who: 'assistant', text: 'Filed. Updates will come to you on WhatsApp.', from: 0.72, to: 0.95 },
    ],
  },
];

/* ---------------- what each lane shows at a moment ---------------- */

const k01 = (x: number) => Math.min(1, Math.max(0, x));

/** Captions for the hero's looping exchange at `tt` seconds into the cycle. */
export function heroCaps(tt: number, d: Drive) {
  for (const who of ['caller', 'assistant'] as Who[]) {
    let cap: Cap = null;
    for (const h of HERO_LINES) {
      if (h.line.who !== who || tt < h.at) continue;
      cap = { text: h.line.text, gloss: h.line.gloss, cut: h.line.cut, k: k01((tt - h.at) / (h.until - h.at)), live: tt <= h.until + 0.15 };
    }
    d[who] = cap;
  }
  // understanding runs while the caller talks and for a moment after
  let u = 0;
  for (const h of HERO_LINES) if (h.line.who === 'caller') u = Math.max(u, tt > h.at - 0.1 && tt < h.until + 0.9 ? 1 : 0);
  d.understand += (u - d.understand) * 0.12;
}

/** Captions for the scroll story at stage `s`, local progress `lp`. */
export function storyCaps(s: number, lp: number, d: Drive) {
  for (const who of ['caller', 'assistant'] as Who[]) {
    let cap: Cap = null;
    for (let i = 0; i <= s; i++) {
      for (const l of STAGES[i].lines) {
        if (l.who !== who) continue;
        if (i < s) { cap = { text: l.text, gloss: l.gloss, cut: l.cut, k: 1, live: false }; continue; }
        if (lp < l.from) continue;
        cap = { text: l.text, gloss: l.gloss, cut: l.cut, k: k01((lp - l.from) / (l.to - l.from)), live: lp <= l.to + 0.02 };
      }
    }
    d[who] = cap;
  }
  let u = 0;
  for (const l of STAGES[s].lines) if (l.who === 'caller' && lp > l.from - 0.02 && lp < l.to + 0.1) u = 1;
  d.understand += (u - d.understand) * 0.12;
}
