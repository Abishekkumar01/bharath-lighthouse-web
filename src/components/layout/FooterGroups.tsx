'use client';
import { useState } from 'react';
import Link from 'next/link';

export type FtLink = { label: string; href: string; ext?: boolean };

/**
 * The footer's link groups. On wide screens each is an open panel. On phones they fold: every group is one
 * compact row showing its name and how many pages it holds, and one opens at a time, so the footer is a short,
 * tidy index instead of a long run of tall cards.
 */
export default function FooterGroups({ groups }: { groups: { title: string; links: FtLink[] }[] }) {
  const [open, setOpen] = useState(0);
  return (
    <>
      {groups.map((g, i) => (
        <nav key={g.title} className="ft-panel" data-light data-open={open === i ? '' : undefined} aria-label={g.title}>
          <button type="button" className="ft-panel-title" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)} data-sfx="none">
            <span>{g.title}</span>
            <span className="ft-fold" aria-hidden><b>{g.links.length}</b><i /></span>
          </button>
          <div className="ft-fold-body"><div>
            <ul className="ft-links">
              {g.links.map((l) => (
                <li key={l.href}>
                  {l.ext
                    ? <a href={l.href} target="_blank" rel="noreferrer" className="ft-link">{l.label}<span className="ft-link-ext" aria-hidden>↗</span></a>
                    : <Link href={l.href} className="ft-link">{l.label}<span className="ft-link-go" aria-hidden>→</span></Link>}
                </li>
              ))}
            </ul>
          </div></div>
        </nav>
      ))}
    </>
  );
}
