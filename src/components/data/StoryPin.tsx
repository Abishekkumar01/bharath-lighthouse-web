'use client';
import { useRef, type CSSProperties, type ReactNode } from 'react';
import { getLenis } from '@/components/providers/SmoothScroll';
import { pinProgress, useFrameWhileVisible } from '@/components/story/pages/loop';

/* ==================================================================
   A pinned storyline. The diagram (children) stays on screen while
   the steps advance with the scroll; a numbered index of dots with
   progress bars shows where you are, and each step lights its own
   part of the diagram (elements marked data-s="<step>" receive
   data-state = past | on | next). On phones the diagram's camera
   moves to the part being explained (optional `focus` view boxes).
   ================================================================== */

export type PinStep = { k: string; title: string; body: ReactNode };
type Box = [number, number, number, number];
const v = (o: Record<string, string | number>) => o as CSSProperties;

export default function StoryPin({ id, n, eyebrow, title, intro, steps, children, focus, pan, vhPer = 56, view = '0 0 900 600' }: {
  id: string; n?: string; eyebrow: string; title: ReactNode; intro?: ReactNode; steps: PinStep[]; children: ReactNode;
  focus?: Box[]; vhPer?: number; view?: string;
  /** phones only: a step whose part is too wide to read at once is panned across, from the first box to the second, as the step scrolls */
  pan?: ([Box, Box] | null)[];
}) {
  const sec = useRef<HTMLElement>(null);
  const S = useRef<{ step: number; parts: HTMLElement[] | null; items: HTMLElement[]; bars: HTMLElement[]; mbars: HTMLElement[]; texts: HTMLElement[]; stage: HTMLElement | null; svg: SVGSVGElement | null; rail: HTMLElement | null; count: HTMLElement | null; vb: Box | null; vbs: string }>({ step: -1, parts: null, items: [], bars: [], mbars: [], texts: [], stage: null, svg: null, rail: null, count: null, vb: null, vbs: '' });
  const full = view.split(' ').map(Number) as Box;

  useFrameWhileVisible(sec, () => {
    const el = sec.current; if (!el) return;
    const s = S.current;
    if (!s.parts) {
      s.stage = el.querySelector('[data-pin-stage]');
      s.parts = Array.from(el.querySelectorAll<HTMLElement>('[data-pin-stage] [data-s]'));
      s.items = Array.from(el.querySelectorAll<HTMLElement>('[data-pin-item]'));
      s.bars = Array.from(el.querySelectorAll<HTMLElement>('[data-pin-bar]'));
      s.mbars = Array.from(el.querySelectorAll<HTMLElement>('[data-pin-mbar]'));
      s.texts = Array.from(el.querySelectorAll<HTMLElement>('[data-pin-text]'));
      s.svg = el.querySelector('[data-pin-stage] svg');
      s.rail = el.querySelector('[data-pin-rail]');
      s.count = el.querySelector('[data-pin-count]');
    }
    const p = pinProgress(el);
    const N = steps.length;
    const f = Math.min(N - 0.0001, Math.max(0, p * N));
    const step = Math.floor(f), lp = f - step;
    if (step !== s.step) {
      s.step = step;
      s.stage?.setAttribute('data-step', String(step));
      for (const part of s.parts) {
        const k = Number(part.dataset.s);
        part.dataset.state = k < step ? 'past' : k === step ? 'on' : 'next';
      }
      s.items.forEach((it, i) => { it.dataset.state = i < step ? 'past' : i === step ? 'on' : 'next'; });
      s.texts.forEach((it, i) => { it.dataset.state = i === step ? 'on' : 'off'; });
      [s.bars, s.mbars].forEach((list) => list.forEach((b, i) => { if (i !== step) b.style.transform = `scaleX(${i < step ? 1 : 0})`; }));
      if (s.count) s.count.textContent = String(step + 1).padStart(2, '0');
    }
    for (const b of [s.bars[step], s.mbars[step]]) if (b) b.style.transform = `scaleX(${lp.toFixed(3)})`;
    s.rail?.style.setProperty('transform', `scaleY(${p.toFixed(4)})`);
    s.stage?.style.setProperty('--lp', lp.toFixed(3));

    // phones: the diagram's camera follows the part being explained
    if (s.svg) {
      const sweep = innerWidth < 600 ? pan?.[step] : null;
      const e = lp * lp * (3 - 2 * lp);
      const target = sweep ? sweep[0].map((c, i) => c + (sweep[1][i] - c) * e) as Box : focus && innerWidth < 1024 ? focus[step] : full;
      const cur = s.vb ?? target;
      const nb = cur.map((c, i) => c + (target[i] - c) * 0.09) as Box;
      const settled = nb.every((c, i) => Math.abs(c - target[i]) < 0.3);
      s.vb = settled ? target : nb;
      const vbs = s.vb.map((c) => c.toFixed(1)).join(' ');
      if (vbs !== s.vbs) { s.vbs = vbs; s.svg.setAttribute('viewBox', vbs); }
    }
  });

  const go = (i: number) => {
    const el = sec.current; if (!el) return;
    const top = el.getBoundingClientRect().top + scrollY;
    const y = top + ((i + 0.3) / steps.length) * (el.offsetHeight - innerHeight);
    const l = getLenis();
    if (l) l.scrollTo(y, { duration: 1.3 }); else scrollTo({ top: y, behavior: 'smooth' });
  };

  return (
    <section ref={sec} id={id} className="dt-pin relative scroll-mt-0" data-pin style={{ height: `calc(${steps.length * vhPer}vh + 100vh)` }}>
      <div className="dt-pin-sticky sticky top-0 h-[100svh] overflow-hidden">
        <div className="dt-pin-glow" aria-hidden />
        <div className="relative mx-auto grid h-full max-w-[1520px] grid-rows-[auto_minmax(0,1fr)_auto] gap-4 px-6 pb-6 pt-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-1 lg:items-center lg:gap-16 lg:px-16 lg:pb-10 lg:pt-24">
          <div className="dt-pin-copy">
            <p className="hud kit-eyebrow">
              <span className="sig-node" data-sig-node aria-hidden><i /></span>
              {n && <span className="hud-ink">{n}</span>} <span>{eyebrow}</span>
            </p>
            <h2 className="title-c mt-4 !text-[clamp(24px,2.5vw,40px)]">{title}</h2>
            {intro && <p className="body-c dt-pin-intro mt-4 hidden max-w-[48ch] lg:block">{intro}</p>}
            {/* desktop: the full index, the active step opens */}
            <ol className="dt-pin-list mt-8 hidden lg:block">
              <span className="dt-pin-rail" aria-hidden><i data-pin-rail /></span>
              {steps.map((st, i) => (
                <li key={st.k} data-pin-item data-state={i ? 'next' : 'on'} className="dt-pin-item" style={v({ '--i': i })}>
                  <button type="button" onClick={() => go(i)} className="dt-pin-head" aria-label={`Step ${i + 1}: ${st.title}`}>
                    <span className="dt-pin-dot" aria-hidden><i /></span>
                    <span className="hud dt-pin-k">{String(i + 1).padStart(2, '0')}</span>
                    <span className="dt-pin-title">{st.title}</span>
                    <span className="dt-pin-bar" aria-hidden><i data-pin-bar /></span>
                  </button>
                  <div className="dt-pin-body"><div><p className="body-c">{st.body}</p></div></div>
                </li>
              ))}
            </ol>
          </div>
          <div data-pin-stage data-step="0" className="dt-stage relative min-h-0">{children}</div>
          {/* phones: the active step under the diagram */}
          <div className="dt-pin-mobile lg:hidden">
            <div className="flex items-center gap-3">
              <span className="hud hud-ink"><span data-pin-count>01</span> / {String(steps.length).padStart(2, '0')}</span>
              <span className="flex flex-1 gap-1">{steps.map((st) => <span key={st.k} className="dt-pin-mbar"><i data-pin-mbar /></span>)}</span>
            </div>
            <div className="relative mt-3 min-h-[132px]">
              {steps.map((st, i) => (
                <div key={st.k} data-pin-text data-state={i ? 'off' : 'on'} className="dt-pin-mtext">
                  <p className="text-[17px] font-semibold uppercase tracking-[0.02em]">{st.title}</p>
                  <p className="body-c mt-2 !text-[14.5px]">{st.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
