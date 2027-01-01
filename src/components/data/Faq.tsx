'use client';
import { useId, useState } from 'react';
import { Live } from '@/components/page/Motion';

/* Buyer's-objection FAQ: numbered, one open at a time, wired to a rail. */
export default function Faq({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState(0);
  const base = useId();
  const ld = {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: items.map((it) => ({ '@type': 'Question', name: it.q, acceptedAnswer: { '@type': 'Answer', text: it.a } })),
  };
  return (
    <Live reveal={false} progress={[0.9, 0.3]} className="dt-faq relative">
      <span className="dt-faq-rail" aria-hidden><i /></span>
      <ul className="grid">
        {items.map((it, i) => {
          const on = open === i;
          return (
            <Live as="li" key={it.q} delay={i * 50} className="dt-faq-item" style={{ ['--i' as string]: i }}>
              <div data-open={on ? '1' : '0'} className="dt-faq-box">
                <button type="button" id={`${base}-q${i}`} aria-controls={`${base}-a${i}`} aria-expanded={on} onClick={() => setOpen(on ? -1 : i)} className="dt-faq-q">
                  <span className="dt-faq-node" aria-hidden />
                  <span className="hud hud-ink w-8 shrink-0">{String(i + 1).padStart(2, '0')}</span>
                  <span className="flex-1 text-left text-[16px] font-medium leading-snug text-white lg:text-[18px]">{it.q}</span>
                  <span className="dt-faq-x" aria-hidden><i /><i /></span>
                </button>
                <div id={`${base}-a${i}`} role="region" aria-labelledby={`${base}-q${i}`} className="dt-faq-a">
                  <div><p className="body-c dt-faq-p">{it.a}</p></div>
                </div>
              </div>
            </Live>
          );
        })}
      </ul>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </Live>
  );
}
