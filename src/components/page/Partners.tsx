import Link from 'next/link';
import { Reveal } from './Motion';

/* Partner cards (About): four equal cards in a row. Each carries a lit emblem (the partner's initials inside
   slow rings), what the relationship is, and what we do together. On hover the rings open, the emblem brightens,
   a light sweeps the top edge and the card lifts. Initials only: no partner logos are used. */
export type Partner = { name: string; mark: string; kind: string; body: string; href?: string; cta?: string };

export default function Partners({ items }: { items: Partner[] }) {
  return (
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
        return p.href
          ? <Link key={p.name} href={p.href} className="pt-card ln" style={{ ['--i' as string]: i }}>{inner}</Link>
          : <div key={p.name} className="pt-card ln" style={{ ['--i' as string]: i }}>{inner}</div>;
      })}
    </Reveal>
  );
}
