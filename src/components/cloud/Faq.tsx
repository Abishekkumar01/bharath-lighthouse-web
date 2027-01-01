'use client';
import { useState, type CSSProperties } from 'react';
import { FAQ } from './data';

/* Buyer's questions as a numbered accordion; one answer open at a time. */
const v = (o: Record<string, string | number>) => o as CSSProperties;

export default function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <div className="cq">
      <ol className="cq-list">
        {FAQ.map((f, i) => {
          const on = open === i;
          return (
            <li key={f.q} className="cq-item" data-on={on ? '1' : '0'} style={v({ '--i': i })}>
              <button className="cq-q" aria-expanded={on} aria-controls={`cq-a-${i}`} onClick={() => setOpen(on ? -1 : i)}>
                <span className="hud hud-ink">{String(i + 1).padStart(2, '0')}</span>
                <span className="cq-text">{f.q}</span>
                <span className="cq-plus" aria-hidden />
              </button>
              <div id={`cq-a-${i}`} className="cq-a" role="region">
                <div><p className="body-c text-[15px]">{f.a}</p></div>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="hud mt-8 !normal-case !tracking-[0.04em] !text-[12px] text-muted">
        AI Cloud is opening in phases. Service terms, rates and availability are confirmed in your agreement.
      </p>
    </div>
  );
}
