'use client';
import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { scrollState } from '@/lib/store';
import { director, updateDirector, smooth, type ChapterId } from '@/components/three/director';

/** Measure every [data-chapter] section into scrollState.sections (document coordinates). */
export function useSections() {
  useEffect(() => {
    const measure = () => {
      scrollState.vh = innerHeight;
      scrollState.sections = [...document.querySelectorAll<HTMLElement>('[data-chapter]')].map((el) => {
        const r = el.getBoundingClientRect();
        return { id: el.dataset.chapter!, top: r.top + scrollY, height: r.height };
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    addEventListener('resize', measure);
    document.fonts?.ready.then(measure);
    return () => { ro.disconnect(); removeEventListener('resize', measure); scrollState.sections = []; };
  }, []);
}

/**
 * One rAF loop drives every beat's --in / --out from its chapter progress.
 * Beats are plain DOM so text stays crisp and accessible.
 */
export function BeatController() {
  useEffect(() => {
    let id = 0;
    const els = () => [...document.querySelectorAll<HTMLElement>('[data-beat]')];
    const stepEls = () => [...document.querySelectorAll<HTMLElement>('[data-at]')];
    let list = els(); let steps = stepEls();
    const mo = new MutationObserver(() => { list = els(); steps = stepEls(); });
    mo.observe(document.body, { childList: true, subtree: true });
    const loop = () => {
      updateDirector();
      for (const el of list) {
        const ch = el.dataset.beat as ChapterId;
        const r = director.rOf[ch] ?? -1;
        const a = +el.dataset.from!, b = +el.dataset.to!, f = +(el.dataset.fade || 0.07);
        const vin = a <= 0 ? 1 : smooth(a, a + f, r);
        // a beat that runs to the chapter's end fades as its chapter slides away under the next one
        const vout = b >= 1 ? smooth(1, 1 + f, r) : smooth(b - f * 0.8, b, r);
        // chapters before/after: hide fully
        const live = r > a - 0.02 && r < (b >= 1 ? 1 + f : b) + 0.02;
        const vi = live ? vin : r < a ? 0 : 1;
        const vo = live ? vout : r > b ? 1 : 0;
        const key = vi.toFixed(3) + vo.toFixed(3);
        if (el.dataset.k !== key) {
          el.dataset.k = key;
          el.style.setProperty('--in', vi.toFixed(3));
          el.style.setProperty('--out', vo.toFixed(3));
          const vis = vi * (1 - vo);
          el.style.visibility = vis < 0.003 ? 'hidden' : 'visible';
          el.style.pointerEvents = vis > 0.6 ? 'auto' : 'none';
        }
      }
      // progressive list items: light up as the chapter passes their mark
      for (const el of steps) {
        const on = (director.rOf[el.dataset.ch as ChapterId] ?? -1) >= +el.dataset.at! ? '1' : '0';
        if (el.dataset.on !== on) el.dataset.on = on;
      }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(id); mo.disconnect(); };
  }, []);
  return null;
}

type BeatProps = { chapter: ChapterId; from: number; to: number; fade?: number; className?: string; style?: CSSProperties; children: ReactNode };
export function Beat({ chapter, from, to, fade, className, style, children }: BeatProps) {
  return (
    <div data-beat={chapter} data-from={from} data-to={to} data-fade={fade} className={`beat ${className ?? ''}`} style={{ visibility: 'hidden', ...style }}>
      {children}
    </div>
  );
}

/** A line that rises in with the beat; i = stagger index */
export function Ln({ i = 0, className, children, as: Tag = 'span' }: { i?: number; className?: string; children: ReactNode; as?: 'span' | 'div' | 'p' | 'h2' | 'h1' }) {
  return <Tag className={`ln ${className ?? ''}`} style={{ ['--i' as string]: i } as CSSProperties}>{children}</Tag>;
}

/** A numbered list whose items light up one by one as the chapter progresses from `from` to `to`. */
export function Steps({ chapter, from, to, items }: { chapter: ChapterId; from: number; to: number; items: [string, string][] }) {
  return (
    <ol className="steps">
      {items.map(([t, d], i) => (
        <li key={t} data-ch={chapter} data-at={(from + ((to - from) * i) / Math.max(1, items.length - 1)).toFixed(3)} data-on="0">
          <span className="hud tabular-nums">{String(i + 1).padStart(2, '0')}</span>
          <span><span className="block text-[15px] font-semibold uppercase tracking-[0.03em] text-white">{t}</span><span className="mt-1 block text-[13.5px] font-light leading-snug text-ink-2">{d}</span></span>
        </li>
      ))}
    </ol>
  );
}
