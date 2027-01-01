'use client';
import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Live } from './Motion';
import { CardWires } from './wires';

export type RailArticle = { slug: string; title: string; date: string; topics: string[]; image: string; excerpt: string; minutes: number };

const v = (o: Record<string, string | number>) => o as CSSProperties;
const AUTO_MS = 5200;

/**
 * The article library: topic chips filter a horizontal rail of cards. The rail moves on its
 * own while in view (pausing on hover, focus or touch), can be dragged with a mouse or swiped,
 * and has arrow buttons plus a progress line. Scroll-time updates write to the DOM directly.
 */
export default function InsightsRail({ articles, topics }: { articles: RailArticle[]; topics: { t: string; n: number }[] }) {
  const [topic, setTopic] = useState('All');
  const [gen, setGen] = useState(0);
  const list = topic === 'All' ? articles : articles.filter((a) => a.topics.includes(topic));

  const root = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLElement>(null);
  const range = useRef<HTMLSpanElement>(null);
  const chips = useRef<HTMLDivElement>(null);
  const ind = useRef<HTMLSpanElement>(null);

  const step = () => {
    const r = rail.current; if (!r) return 1;
    const c = r.children;
    return c.length > 1 ? (c[1] as HTMLElement).offsetLeft - (c[0] as HTMLElement).offsetLeft : r.clientWidth;
  };
  const go = (dir: 1 | -1) => {
    const r = rail.current; if (!r) return;
    const max = r.scrollWidth - r.clientWidth;
    if (dir > 0 && r.scrollLeft >= max - 4) r.scrollTo({ left: 0, behavior: 'smooth' });
    else if (dir < 0 && r.scrollLeft <= 4) r.scrollTo({ left: max, behavior: 'smooth' });
    else r.scrollBy({ left: dir * step(), behavior: 'smooth' });
  };

  // the sliding indicator under the active chip
  useEffect(() => {
    const box = chips.current; const i = ind.current; if (!box || !i) return;
    const place = () => {
      const on = box.querySelector<HTMLElement>('[aria-pressed="true"]'); if (!on) return;
      i.style.width = `${on.offsetWidth}px`;
      i.style.transform = `translate3d(${on.offsetLeft}px, ${on.offsetTop + on.offsetHeight - 1}px, 0)`;
    };
    place();
    addEventListener('resize', place);
    return () => removeEventListener('resize', place);
  }, [topic]);

  // progress line, visible range, ends; drag; auto-advance
  useEffect(() => {
    const r = rail.current; const box = root.current; if (!r || !box) return;
    const total = r.children.length;
    let raf = 0;
    const paint = () => {
      raf = 0;
      const max = r.scrollWidth - r.clientWidth;
      const s = step();
      const first = Math.min(total, Math.round(r.scrollLeft / Math.max(1, s)) + 1);
      const shown = Math.max(1, Math.floor((r.clientWidth + 2) / Math.max(1, s)));
      const last = r.scrollLeft >= max - 4 ? total : Math.min(total, first + shown - 1);
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? (r.scrollLeft + r.clientWidth) / r.scrollWidth : 1})`;
      if (range.current) range.current.textContent = `${String(first).padStart(2, '0')}${last > first ? `–${String(last).padStart(2, '0')}` : ''} / ${String(total).padStart(2, '0')}`;
      box.dataset.fits = max <= 4 ? '1' : '0';
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(paint); };
    r.addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    paint();

    // mouse drag (touch uses native swipe)
    let down = false; let moved = false; let sx = 0; let sl = 0;
    const pd = (e: PointerEvent) => { if (e.pointerType !== 'mouse' || e.button !== 0) return; down = true; moved = false; sx = e.clientX; sl = r.scrollLeft; };
    const pm = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 6) { moved = true; r.dataset.drag = '1'; r.setPointerCapture(e.pointerId); }
      if (moved) r.scrollLeft = sl - dx;
    };
    const pu = () => {
      if (!down) return; down = false;
      if (moved) { delete r.dataset.drag; const s = step(); r.scrollTo({ left: Math.round(r.scrollLeft / s) * s, behavior: 'smooth' }); }
    };
    const click = (e: MouseEvent) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } };
    r.addEventListener('pointerdown', pd);
    r.addEventListener('pointermove', pm);
    r.addEventListener('pointerup', pu);
    r.addEventListener('pointercancel', pu);
    r.addEventListener('click', click, true);

    // auto-advance while in view and not held
    let seen = false; let held = false;
    const hold = (on: boolean) => () => { held = on; box.dataset.hold = on ? '1' : '0'; };
    const enter = hold(true); const leave = hold(false);
    box.addEventListener('pointerenter', enter);
    box.addEventListener('pointerleave', leave);
    box.addEventListener('focusin', enter);
    box.addEventListener('focusout', leave);
    r.addEventListener('touchstart', enter, { passive: true });
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: 0.4 });
    io.observe(r);
    const t = setInterval(() => { if (seen && !held && !down && !document.hidden && box.dataset.fits !== '1') go(1); }, AUTO_MS);

    return () => {
      cancelAnimationFrame(raf); clearInterval(t); io.disconnect();
      r.removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll);
      r.removeEventListener('pointerdown', pd); r.removeEventListener('pointermove', pm);
      r.removeEventListener('pointerup', pu); r.removeEventListener('pointercancel', pu);
      r.removeEventListener('click', click, true);
      box.removeEventListener('pointerenter', enter); box.removeEventListener('pointerleave', leave);
      box.removeEventListener('focusin', enter); box.removeEventListener('focusout', leave);
      r.removeEventListener('touchstart', enter);
    };
  }, [gen]);

  const pick = (t: string) => {
    if (t === topic) return;
    setTopic(t); setGen((g) => g + 1);
    rail.current?.scrollTo({ left: 0 });
  };

  const chipList = [{ t: 'All', n: articles.length }, ...topics];
  return (
    <Live reveal progress={[0.95, 0.5]} fx className="ins-rail-wrap" style={v({ '--n': list.length })}>
      <div ref={root} data-hold="0">
        <div className="ln flex flex-wrap items-end justify-between gap-6" style={v({ '--i': 0 })}>
          <div ref={chips} className="ir-chips" role="group" aria-label="Filter by topic">
            {chipList.map((c) => (
              <button key={c.t} type="button" aria-pressed={topic === c.t} onClick={() => pick(c.t)} className="ir-chip">
                {c.t}<span className="ir-n">{String(c.n).padStart(2, '0')}</span>
              </button>
            ))}
            <span ref={ind} className="ir-ind" aria-hidden />
          </div>
          <div className="flex items-center gap-4">
            <span className="ir-auto hud" aria-hidden><i /><span className="a">Auto</span><span className="p">Paused</span></span>
            <span ref={range} className="hud tabular-nums text-ink-2" aria-live="polite">01 / {String(list.length).padStart(2, '0')}</span>
            <button type="button" className="ir-btn" aria-label="Previous articles" onClick={() => go(-1)}>←</button>
            <button type="button" className="ir-btn" aria-label="Next articles" onClick={() => go(1)}>→</button>
          </div>
        </div>

        <div className="ln relative mt-10" style={v({ '--i': 1 })}>
          <div key={gen} ref={rail} className="ir-rail" tabIndex={0} aria-label="Articles">
            {list.map((a, k) => (
              <article key={a.slug} className="ir-card card kit-card group" style={v({ '--i': k, '--k': k })}>
                <CardWires />
                <Link href={`/insights/${a.slug}`} draggable={false} className="relative z-[1] flex h-full flex-col">
                  <div className="ir-media relative aspect-[16/10] overflow-hidden border-b border-[var(--line)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={a.image} alt="" loading="lazy" draggable={false} className="h-full w-full object-cover" />
                    <span className="ir-idx">{String(k + 1).padStart(2, '0')}</span>
                    <span className="ir-sweep" aria-hidden />
                  </div>
                  <div className="flex flex-1 flex-col p-6 sm:p-7 lg:p-9">
                    <p className="hud !text-[11px] xl:!text-[10px]">
                      {a.topics.map((t, i) => <span key={t} className={t === topic ? 'text-white' : 'hud-ink'}>{i > 0 && ' · '}{t}</span>)}
                      <span> · {a.date}</span>
                    </p>
                    <h3 className="mt-5 flex-1 text-[18px] font-semibold uppercase leading-tight tracking-[0.02em] text-white">{a.title}</h3>
                    <p className="ir-ex body-c mt-4 text-[14.5px]">{a.excerpt}</p>
                    <span className="hud mt-7 flex items-center justify-between text-ink-2 group-hover:text-white">{a.minutes} min read <span className="arrow text-[var(--ice)]">→</span></span>
                  </div>
                </Link>
              </article>
            ))}
          </div>
          <span className="ir-track" aria-hidden><i ref={bar} /></span>
        </div>
      </div>
    </Live>
  );
}
