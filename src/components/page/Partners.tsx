'use client';
import Link from 'next/link';
import { useState, type MouseEvent } from 'react';
import { Reveal } from './Motion';

/* Partner cards (About): four equal cards in a row. Each carries a lit emblem (the partner's initials inside
   slow rings), what the relationship is, and what we do together. On hover the rings open, the emblem brightens,
   a light sweeps the top edge and the card lifts. Initials only: no partner logos are used.

   Phones (below 600px): the four partners become a two-by-two board of compact tiles (emblem, name, relationship).
   Tapping a tile lights it and shows that partner's story and link in one panel under the board, so the whole
   section fits a single screen instead of four long cards. */
export type Partner = { name: string; mark: string; kind: string; body: string; href?: string; cta?: string };

const PHONE = '(max-width: 599px)';

export default function Partners({ items }: { items: Partner[] }) {
  const [sel, setSel] = useState(0);
  const cur = items[sel] ?? items[0];
  const choose = (i: number) => (e: MouseEvent) => {
    if (!window.matchMedia(PHONE).matches) return;
    e.preventDefault(); setSel(i);
  };
  return (
    <>
      <Reveal className="pt-grid">
        {items.map((p, i) => {
          const inner = (
            <>
              <span className="pt-top">
                <span className="pt-emblem" aria-hidden><i /><i /><b>{p.mark}</b></span>
                <span className="pt-kind">{p.kind}</span>
              </span>
              <span className="pt-name">{p.name}</span>
              <span className="pt-body">{p.body}</span>
              {p.href && <span className="pt-more">{p.cta ?? 'Learn more'}<span className="pt-arrow" aria-hidden>→</span></span>}
            </>
          );
          const on = i === sel ? '1' : '0';
          return p.href
            ? <Link key={p.name} href={p.href} className="pt-card ln" data-on={on} style={{ ['--i' as string]: i }} onClick={choose(i)}>{inner}</Link>
            : <div key={p.name} className="pt-card ln" data-on={on} style={{ ['--i' as string]: i }} onClick={choose(i)}>{inner}</div>;
        })}
      </Reveal>
      {/* phones only: the chosen partner's story */}
      {cur && (
        <div className="pt-detail" aria-live="polite">
          <div className="pt-detail-in" key={cur.name}>
            <p className="pt-detail-head"><span className="pt-detail-name">{cur.name}</span><span className="pt-kind">{cur.kind}</span></p>
            <p className="pt-detail-body">{cur.body}</p>
            {cur.href && <Link href={cur.href} className="pt-detail-more">{cur.cta ?? 'Learn more'}<span className="pt-arrow" aria-hidden>→</span></Link>}
          </div>
        </div>
      )}
    </>
  );
}
