import Link from 'next/link';
import type { CSSProperties } from 'react';
import { Live } from './Motion';

const v = (o: Record<string, string | number>) => o as CSSProperties;

/**
 * A newswire band: a fixed label and a line of headlines that keeps gliding
 * (pauses on hover and while off screen). Duplicate copies are hidden from
 * assistive tech and the keyboard.
 */
export function Ticker({ label, items, seconds = 64 }: { label: string; items: { text: string; meta?: string; href?: string }[]; seconds?: number }) {
  const copies = 3;
  return (
    <Live reveal={false} progress={[1, 0]} className="kit-ticker relative border-b border-[var(--line)] bg-[rgba(4,5,7,.6)]">
      <div className="mx-auto flex max-w-[1520px] items-stretch">
        <p className="tk-label"><span className="tk-dot" aria-hidden />{label}</p>
        <div className="kit-marquee tk-band min-w-0 flex-1">
          <ul className="km-track tk-track" style={v({ '--c': copies, animationDuration: `${seconds}s` })}>
            {Array.from({ length: copies }).flatMap((_, k) => items.map((it, i) => {
              const inner = <>{it.meta && <span className="tk-meta">{it.meta}</span>}<span className="tk-text">{it.text}</span></>;
              return (
                <li key={`${k}-${i}`} className="tk-cell" aria-hidden={k > 0 ? true : undefined}>
                  {it.href ? <Link href={it.href} tabIndex={k > 0 ? -1 : undefined} className="tk-a">{inner}</Link> : <span className="tk-a">{inner}</span>}
                  <span className="tk-sep" aria-hidden />
                </li>
              );
            }))}
          </ul>
        </div>
      </div>
    </Live>
  );
}
