import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { Reveal, SignalLine } from '@/components/page/Motion';
import { splitWords } from '@/components/page/split';

/* ==================================================================
   Product hero for the data pages (NL to SQL, AI Dashboards).
   Same typographic system as the kit hero (breadcrumb, HUD eyebrow,
   uppercase title that rises word by word), but instead of a photo
   the right half is a live diagram of the product itself, so the
   visitor understands what it does before reading a word.
   ================================================================== */

const v = (o: Record<string, string | number>) => o as CSSProperties;

export default function DataHero({ crumb, eyebrow, title, lede, proof, children, visual }: {
  crumb: string; eyebrow: string; title: ReactNode; lede: ReactNode; proof?: string[]; children?: ReactNode; visual: ReactNode;
}) {
  const t = splitWords(title);
  return (
    <section className="dt-hero relative isolate overflow-hidden">
      <div className="dt-hero-bg" aria-hidden><i /><b /></div>
      <div className="relative mx-auto grid min-h-[100svh] max-w-[1520px] items-center gap-10 px-6 pb-20 pt-32 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:gap-14 lg:px-16 lg:pb-16 lg:pt-28">
        <Reveal className="kit-hero-copy relative z-[1]">
          <nav aria-label="Breadcrumb" className="hud ln flex flex-wrap items-center gap-2" style={v({ '--i': 0 })}>
            <Link href="/" className="hover:text-white">Home</Link>
            <span className="text-[var(--line-2)]">/</span>
            <span>Platform</span>
            <span className="text-[var(--line-2)]">/</span>
            <span className="text-ink-2">{crumb}</span>
          </nav>
          <p className="hud ln mt-9" style={v({ '--i': 1 })}><span className="hud-ink" data-scramble>{eyebrow}</span></p>
          <h1 className="title-xl kit-words mt-5 max-w-[17ch] !text-[clamp(36px,3.9vw,64px)]" style={v({ '--wd': '240ms' })}>{t.node}</h1>
          <p className="lede ln mt-7 max-w-[54ch]" style={v({ '--i': 3 })}>{lede}</p>
          {children && <div className="ln mt-9 flex flex-wrap gap-3" style={v({ '--i': 4 })}>{children}</div>}
          {proof && (
            <ul className="ln dt-proof mt-10 flex flex-wrap" style={v({ '--i': 5 })}>
              {proof.map((p) => <li key={p}><span className="dt-proof-dot" aria-hidden />{p}</li>)}
            </ul>
          )}
        </Reveal>
        <div className="dt-hero-visual relative">{visual}</div>
      </div>
      <div className="pointer-events-none absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 lg:flex">
        <span className="hud !text-[10px]">Scroll</span>
        <span className="block h-10 w-px overflow-hidden bg-[var(--line)]"><span className="block h-4 w-px animate-[scrollcue_2.2s_var(--ease)_infinite] bg-[var(--ice)]" /></span>
      </div>
      <SignalLine />
    </section>
  );
}
