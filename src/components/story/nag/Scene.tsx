'use client';
import type { ReactNode, Ref } from 'react';

export type StepItem = { k?: string; title: string; body: ReactNode };

/**
 * A pinned story chapter: a tall section whose inner frame sticks to the screen
 * while its picture builds. Copy on the left, the picture on the right; the
 * caption list follows the stage the picture has reached.
 */
export function Scene({ ref, id, n, eyebrow, title, intro, steps, vh = 280, children, foot, stepLabel = 'Step' }: {
  ref: Ref<HTMLElement>; id: string; n: string; eyebrow: string; title: ReactNode; intro?: ReactNode;
  steps: StepItem[]; vh?: number; children: ReactNode; foot?: ReactNode; stepLabel?: string;
}) {
  return (
    <section ref={ref} id={id} data-stage="-1" className="nag-scene relative" style={{ height: `${vh}vh` }}>
      <div className="nag-sticky">
        <div className="nag-grid">
          <div className="nag-copy">
            <p className="hud"><span className="hud-ink">{n}</span> {eyebrow}</p>
            <h2 className="title-c nag-title mt-4">{title}</h2>
            {intro && <div className="nag-intro body-c mt-5">{intro}</div>}
            <ol className="nag-steps mt-7">
              {steps.map((s, i) => (
                <li key={s.title} data-step={i} data-on="0" data-done="0">
                  <span className="nag-step-k hud">{s.k ?? `${stepLabel} ${String(i + 1).padStart(2, '0')}`}</span>
                  <span className="nag-step-t">{s.title}</span>
                  <span className="nag-step-b"><span>{s.body}</span></span>
                </li>
              ))}
            </ol>
            {foot}
          </div>
          <div className="nag-visual">{children}</div>
        </div>
        <div className="nag-progress" aria-hidden><span /></div>
      </div>
    </section>
  );
}

/** mono label in SVG */
export function Tag({ x, y, children, anchor = 'start', className = '' }: { x: number; y: number; children: ReactNode; anchor?: 'start' | 'middle' | 'end'; className?: string }) {
  return <text x={x} y={y} textAnchor={anchor} className={`nag-t ${className}`}>{children}</text>;
}
