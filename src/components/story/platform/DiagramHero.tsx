'use client';
import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Product hero: copy on the left, the product's own diagram on the right. On arrival the diagram
    builds itself (its --p runs from 0 to `hold` on a clock), then stays alive: packets keep
    moving and nodes keep pulsing, so the page never sits still. */
export default function DiagramHero({ crumbs, eyebrow, title, accent, lede, children, diagram, hold = 1, build = 5.5, hud, hudR }: {
  crumbs: { label: string; href?: string }[]; eyebrow: string; title: string; accent: string; lede: string; children?: ReactNode;
  diagram: ReactNode; hold?: number; build?: number; hud: string; hudR?: string;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const id0 = requestAnimationFrame(() => setShown(true));
    let raf = 0; const t0 = performance.now() + 450;
    const loop = (now: number) => {
      const x = Math.min(1, Math.max(0, (now - t0) / (build * 1000)));
      const e = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      stage.current?.style.setProperty('--p', (e * hold).toFixed(4));
      if (x < 1) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(id0); cancelAnimationFrame(raf); };
  }, [hold, build]);

  return (
    <section className="dh-hero" data-shown={shown ? '1' : '0'}>
      <div className="dh-glow" aria-hidden />
      <div className="mx-auto w-full max-w-[1520px] px-6 pb-16 pt-36 lg:px-16 lg:pb-20 lg:pt-32">
        <div className="dh-grid">
          <div>
            <nav aria-label="Breadcrumb" className="hud vx-in flex flex-wrap items-center gap-2" style={{ ['--i' as string]: 0 }}>
              <Link href="/" className="hover:text-white">Home</Link>
              {crumbs.map((c) => (
                <span key={c.label} className="flex items-center gap-2"><span className="text-[var(--line-2)]">/</span>{c.href ? <Link href={c.href} className="hover:text-white">{c.label}</Link> : <span className="text-ink-2">{c.label}</span>}</span>
              ))}
            </nav>
            <p className="hud vx-in mt-10" style={{ ['--i' as string]: 1 }}><span className="hud-ink">{eyebrow}</span></p>
            <h1 className="title-xl vx-in mt-5 !text-[clamp(40px,4.6vw,84px)]" style={{ ['--i' as string]: 2 }}>{title} <span className="grad-text">{accent}</span></h1>
            <p className="lede vx-in mt-7 max-w-[48ch]" style={{ ['--i' as string]: 3 }}>{lede}</p>
            {children && <div className="vx-in mt-9 flex flex-wrap gap-3" style={{ ['--i' as string]: 4 }}>{children}</div>}
          </div>
          <div ref={stage} className="ps-stage vx-in" style={{ ['--i' as string]: 3 }} aria-hidden>
            {diagram}
            <span className="hud ps-hud">{hud}</span>
            {hudR && <span className="hud ps-hud-r">{hudR}</span>}
          </div>
        </div>
      </div>
    </section>
  );
}
