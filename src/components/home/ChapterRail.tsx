'use client';
import { useEffect, useState } from 'react';
import { useApp } from '@/lib/store';
import { FACTORY } from '@/components/three/director';
import { getLenis } from '@/components/providers/SmoothScroll';
import { scrollState } from '@/lib/store';

export const RAIL = [
  { id: 'hero', label: 'Who we are' },
  { id: 'bharat', label: 'Across India' },
  { id: 'foundation', label: 'Mission & vision' },
  { id: 'governance', label: 'How it works' },
  { id: 'compute', label: 'Sovereign compute' },
  { id: 'network', label: 'Every department' },
  { id: 'impact', label: 'Impact' },
  { id: 'close', label: 'Begin with us' },
];

/** The chapter list in use: with the ?factory preview it gains the AI factory before the close. */
const RAIL_FX = [...RAIL.slice(0, 7), { id: 'factory', label: 'AI factory' }, ...RAIL.slice(7)];
export function useRail() {
  const [rail, setRail] = useState(RAIL_FX);
  useEffect(() => { if (!FACTORY) setRail(RAIL); }, []);
  return rail;
}

/** Where a click on a chapter lands (fraction of the chapter): its finished, well-framed moment, with words on
 *  screen, so a visitor who jumps straight in sees the complete picture and not a scene still being drawn.
 *  (Scrolling still plays the whole build.) Chapters not listed land where their first words are fully in. */
const POSTER: Record<string, number> = {
  bharat: 0.47,       // the whole map lit, with the three figures
  foundation: 0.93,   // the Vidhana Soudha complete, under its boundary
  governance: 0.585,  // all six layers assembled and named
  network: 0.9,       // every department connected, under the dome
  impact: 0.3,        // the three figures beside the connected State
  factory: 0.74,      // the factory in its basin, with its first words
  close: 0.7,         // the mark fully formed above the invitation
};

export default function ChapterRail() {
  const chapter = useApp((s) => s.chapter);
  const entered = useApp((s) => s.entered);
  const rail = useRail();
  const go = (id: string) => {
    const s = scrollState.sections.find((x) => x.id === id);
    const lenis = getLenis();
    if (!s || !lenis) return;
    if (id === 'hero') { lenis.scrollTo(0, { duration: 2.2 }); return; }
    // Land where the chapter's first words are fully in, not at its very first pixel: there the world is
    // still fading in under the handover veil and no text has arrived yet, so the screen read as empty.
    const span = Math.max(1, s.height - scrollState.vh);
    let r = 0.08;
    const beats = [...document.querySelectorAll<HTMLElement>(`[data-beat="${id}"]`)];
    if (beats.length) {
      const first = beats.reduce((m, el) => (+el.dataset.from! < +m.dataset.from! ? el : m));
      r = Math.max(0, +first.dataset.from!) + +(first.dataset.fade || 0.07) + 0.02;
    }
    // and always past the veil (the longest handover is 0.21 of a screen)
    r = Math.min(0.9, Math.max(r, (0.21 * scrollState.vh) / span + 0.02));
    if (POSTER[id] !== undefined) r = POSTER[id];
    lenis.scrollTo(s.top + r * span, { duration: 2.2 });
  };
  return (
    <nav className="rail chap-rail hidden lg:flex" aria-label="Chapters" style={{ opacity: entered ? 1 : 0, transition: 'opacity 1s' }}>
      {rail.map((c) => (
        <a key={c.id} href={`#${c.id}`} data-on={chapter === c.id ? 1 : 0} onClick={(e) => { e.preventDefault(); go(c.id); }}>
          <span className="sq" />
          <span className="whitespace-nowrap">{c.label}</span>
        </a>
      ))}
    </nav>
  );
}
