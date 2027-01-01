'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { makeDrive, lin, smooth, talk, talkCut } from './drive';
import { heroCaps } from './script';
import VoiceOrb from './VoiceOrb';

const CYCLE = 13;
const DEMO_AT = 1.8;     // the call connects as the headline settles
const CUT_FROM = 4.45;   // "Cut in" jumps here: the assistant mid-sentence, half a second before the caller cuts in

/** Voice AI hero: the headline on the left, a live call on the right, drawn as the voice orb. The call loops on its own;
    "Cut in" plays the interruption on demand. */
export default function VoiceHero({ crumbs, eyebrow, title, accent, lede, children }: { crumbs: { label: string; href?: string }[]; eyebrow: string; title: string; accent: string; lede: string; children?: ReactNode }) {
  const drive = useMemo(() => makeDrive(), []);
  const root = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => { const id = requestAnimationFrame(() => setShown(true)); return () => cancelAnimationFrame(id); }, []);

  useEffect(() => {
    let id = 0; let visible = true; const t0 = performance.now();
    let shift = 0, lastReq = 0;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !id) id = requestAnimationFrame(loop); });
    if (root.current) io.observe(root.current);
    const loop = () => {
      id = 0; if (!visible) return;
      const t = (performance.now() - t0) / 1000;
      // "Cut in": move the conversation (not the call clock) to just before the interruption
      if (drive.request > lastReq) {
        lastReq = drive.request;
        const ct = t + shift - DEMO_AT;
        const tt = ct < 0 ? -1 : ct % CYCLE;
        if (!(tt > CUT_FROM - 0.05 && tt < 6.9)) {
          const base = ct < 0 ? 0 : Math.floor(ct / CYCLE) * CYCLE + (tt > CUT_FROM ? CYCLE : 0);
          shift = DEMO_AT + base + CUT_FROM - t;
        }
      }
      const ct = t + shift - DEMO_AT;
      let listen = 0, speak = 0, cut = 0, tt = -1;
      if (ct > 0) {
        tt = ct % CYCLE;
        listen = Math.max(talk(tt, 0.2, 2.6, 1.1), talk(tt, 5.05, 6.6, 4.2), talk(tt, 10.8, 11.6, 7.7) * 0.9, (tt > 8.4 && tt < 8.7 ? Math.sin(((tt - 8.4) / 0.3) * Math.PI) * 0.55 : 0));
        speak = Math.max(talkCut(tt, 2.8, 5.15, 2.7), talk(tt, 6.9, 10.4, 5.9), talk(tt, 11.9, 12.75, 3.3));
        cut = tt > 5.15 && tt < 6.3 ? 1 - lin(5.15, 6.3, tt) : 0;
        heroCaps(tt, drive);
      } else { drive.caller = null; drive.assistant = null; }
      drive.listen = 0.035 + listen * 0.95;
      drive.speak = speak;
      drive.cut = cut;
      drive.filed = tt > 12.15 ? 1 : 0;
      drive.clock = Math.max(0, t - DEMO_AT + 0.4);
      drive.live = smooth(DEMO_AT - 0.8, DEMO_AT - 0.2, t);
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(id); io.disconnect(); };
  }, [drive]);

  return (
    <section ref={root} className="vx-hero relative isolate flex min-h-[100svh] items-center overflow-hidden" data-shown={shown ? '1' : '0'}>
      <div className="vx-hero-bg pointer-events-none absolute inset-0" aria-hidden />
      <div className="relative mx-auto grid w-full max-w-[1520px] items-center gap-8 px-6 pb-14 pt-28 lg:grid-cols-[minmax(0,1fr)_minmax(0,620px)] lg:gap-12 lg:px-16 lg:pb-10 lg:pt-24">
        <div>
          <nav aria-label="Breadcrumb" className="hud vx-in flex flex-wrap items-center gap-2" style={{ ['--i' as string]: 0 }}>
            <Link href="/" className="hover:text-white">Home</Link>
            {crumbs.map((c) => (
              <span key={c.label} className="flex items-center gap-2"><span className="text-[var(--line-2)]">/</span>{c.href ? <Link href={c.href} className="hover:text-white">{c.label}</Link> : <span className="text-ink-2">{c.label}</span>}</span>
            ))}
          </nav>
          <h1 className="title-xl vx-in mt-6 max-w-[13ch] !text-[clamp(40px,4.3vw,80px)]" style={{ ['--i' as string]: 1 }} aria-label={`${eyebrow}: ${title} ${accent}`}>{title} <span className="grad-text">{accent}</span></h1>
          <p className="lede vx-in mt-5 max-w-[52ch]" style={{ ['--i' as string]: 2 }}>{lede}</p>
          {children && <div className="vx-in mt-7 flex flex-wrap gap-3" style={{ ['--i' as string]: 3 }}>{children}</div>}
        </div>
        <div className="vx-in vx-console-slot" style={{ ['--i' as string]: 4 }}>
          <VoiceOrb drive={drive} interactive />
        </div>
      </div>
    </section>
  );
}
