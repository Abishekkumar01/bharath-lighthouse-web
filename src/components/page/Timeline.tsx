import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { Live } from './Motion';

export type TimelineItem = {
  id?: string;
  date: string;
  kind?: string;
  title: ReactNode;
  body?: ReactNode;
  links?: { href: string; label: string }[];
  image?: string;
  imageAlt?: string;
};

const v = (o: Record<string, string | number>) => o as CSSProperties;

/**
 * A dated story down one spine. The spine fills with the reading head (62% of the viewport);
 * each entry's node lights exactly as the head reaches it, and its card brightens.
 * Give items ids to pair it with <StoryIndex>.
 */
export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <Live as="ol" reveal={false} progress={[0.62, 0.62]} className="kit-tl relative" style={v({ '--n': items.length })}>
      <span className="tl-spine" aria-hidden><i className="tl-fill" /><b className="tl-head" /></span>
      {items.map((it, i) => (
        <Live as="li" key={it.id ?? i} id={it.id} progress={[0.62, 0.62]} delay={80} className="tl-item scroll-mt-32" style={v({ '--i': i })}>
          <span className="tl-node" aria-hidden><i /></span>
          <span className="tl-link" aria-hidden />
          <div className={`tl-card ${it.image ? 'has-img' : ''}`}>
            <div>
              <p className="tl-meta">
                <span className="tl-date" data-scramble>{it.date}</span>
                {it.kind && <span className={`tl-kind k-${it.kind.toLowerCase()}`}>{it.kind}</span>}
              </p>
              <h3 className="tl-title">{it.title}</h3>
              {it.body && <p className="tl-body body-c">{it.body}</p>}
              {it.links && it.links.length > 0 && (
                <p className="tl-links">
                  {it.links.map((l) => <Link key={l.href} href={l.href} className="hud group/tl flex items-center gap-2 text-ink-2 hover:text-white">{l.label} <span className="arrow text-[var(--ice)]">→</span></Link>)}
                </p>
              )}
            </div>
            {it.image && (
              <span className="tl-thumb media-frame relative block overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={it.image} alt={it.imageAlt ?? ''} loading="lazy" className="h-full w-full object-cover object-top" />
              </span>
            )}
          </div>
        </Live>
      ))}
    </Live>
  );
}
