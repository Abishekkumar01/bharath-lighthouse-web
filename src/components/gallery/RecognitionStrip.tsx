'use client';
import { useState } from 'react';
import { Reveal } from '@/components/page/Motion';
import Lightbox from './Lightbox';
import { MOMENTS, RECOGNITION_IDS } from './data';

/** The honours behind "Recognition": photos on a wired rail, each opening full size. */
export default function RecognitionStrip() {
  const items = RECOGNITION_IDS.map((id) => MOMENTS.find((m) => m.id === id)!).filter(Boolean);
  const [lb, setLb] = useState<number | null>(null);
  return (
    <Reveal className="rec-strip">
      <ul className="grid gap-x-5 gap-y-12 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((m, i) => (
          <li key={m.id} className="rec-item ln" style={{ ['--i' as string]: i }}>
            <span className="rec-node" aria-hidden />
            <button className="rec-card group" onClick={() => setLb(i)} aria-label={`Open: ${m.title}`}>
              <span className="rec-media">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.src} alt="" loading="lazy" width={m.w} height={m.h} />
                <span className="rec-open hud">View ↗</span>
              </span>
              <span className="hud mt-5 block"><span className="hud-ink">{m.date ?? 'Recognition'}</span> · {m.place}</span>
              <span className="mt-3 block text-[16.5px] font-semibold uppercase leading-snug tracking-[0.02em] text-white">{m.title}</span>
            </button>
          </li>
        ))}
      </ul>
      <Lightbox items={items} index={lb} onIndex={setLb} onClose={() => setLb(null)} />
    </Reveal>
  );
}
