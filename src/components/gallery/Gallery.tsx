'use client';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import GallerySphere, { type SphereControl, type SphereLayout } from './GallerySphere';
import Lightbox from './Lightbox';
import PhoneReel from './PhoneReel';
import { audio } from '@/lib/audio';
import { CHAPTERS, MOMENTS, chapterOf, type Chapter, type Moment } from './data';

type Filter = 'all' | Chapter;

/** Caption wired to the photo in focus: a lens ring around the tile, a leader line, and the panel. */
function Caption({ it, index, total, moving, layout, onOpen, onStep }: { it: Moment; index: number; total: number; moving: boolean; layout: SphereLayout; onOpen: () => void; onStep: (d: 1 | -1) => void }) {
  const ch = chapterOf(it.chapter);
  return (
    <div className="g-cap-layer" data-moving={moving} data-layout={layout}>
      <div className="g-lens" aria-hidden>
        <i className="g-br tl" /><i className="g-br tr" /><i className="g-br bl" /><i className="g-br br" />
        <span className="g-lens-tag hud"><span className="hud-ink tabular-nums">{String(index + 1).padStart(2, '0')}</span> / {String(total).padStart(2, '0')}</span>
      </div>
      <div className="g-lead" aria-hidden><i /><b /><i /></div>
      <div className="g-cap" key={it.id}>
        <p className="hud g-cap-ln flex flex-wrap items-center gap-x-2.5 gap-y-1" style={{ ['--i' as string]: 0 }}>
          <span className="g-cap-sq" /><span className="hud-ink">{ch.label}</span>
          <span className="text-[var(--line-2)]">·</span><span>{it.place}</span>
          {it.date && <><span className="text-[var(--line-2)]">·</span><span>{it.date}</span></>}
        </p>
        <h3 className="g-cap-ln g-cap-title" style={{ ['--i' as string]: 1 }}>{it.title}</h3>
        <p className="g-cap-ln body-c mt-3 text-[15px]" style={{ ['--i' as string]: 2 }}>{it.meaning}</p>
        <div className="g-cap-ln g-cap-act mt-6 flex items-center gap-2" style={{ ['--i' as string]: 3 }}>
          <button className="btn-cham g-open" onClick={onOpen}><span className="px" />View photo</button>
          <button className="g-step" onClick={() => onStep(-1)} aria-label="Previous photo">←</button>
          <button className="g-step" onClick={() => onStep(1)} aria-label="Next photo">→</button>
        </div>
      </div>
    </div>
  );
}

export default function Gallery({ n = '04' }: { n?: string }) {
  const [filter, setFilter] = useState<Filter>('all');
  const [active, setActive] = useState(0);
  const [lb, setLb] = useState<number | null>(null);
  const control = useRef<SphereControl | null>(null);
  const touched = useRef(0);
  const chipsRef = useRef<HTMLDivElement>(null);
  // below 1024px the sphere is not built at all: the photos run as a swipe reel with a filmstrip (PhoneReel), drawn by
  // the browser with no WebGL. Unknown until the page is live in a browser, so the server sends the reel's markup
  // (hidden above 1024px by CSS) and the sphere is added only where it will be seen.
  const [phone, setPhone] = useState<boolean | null>(null);
  useLayoutEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)'); const on = () => setPhone(mq.matches);
    on(); mq.addEventListener('change', on); return () => mq.removeEventListener('change', on);
  }, []);
  const headRef = useRef<HTMLElement>(null);
  const reserveTop = useCallback(() => { const h = headRef.current; return h ? h.offsetTop + h.offsetHeight : 236; }, []);
  const items = useMemo(() => (filter === 'all' ? MOMENTS : MOMENTS.filter((m) => m.chapter === filter)), [filter]);
  const counts = useMemo(() => Object.fromEntries(CHAPTERS.map((c) => [c.id, MOMENTS.filter((m) => m.chapter === c.id).length])), []);
  const current = items[active % items.length];

  const onActive = useCallback((_: Moment, i: number) => {
    setActive(i);
    // a soft tick when the visitor brought this photo forward (autoplay stays silent)
    if (performance.now() - touched.current < 4000) audio.hover();
  }, []);
  const onReel = useCallback((i: number) => setActive(i), []);
  const onItemClick = useCallback((_: Moment, i: number) => setLb(i), []);
  const pick = (f: Filter, el?: HTMLElement) => {
    // the chosen chip slides to the middle of its row (phones: the row scrolls sideways)
    const row = chipsRef.current;
    if (el && row && row.scrollWidth > row.clientWidth) row.scrollTo({ left: el.offsetLeft - (row.clientWidth - el.offsetWidth) / 2, behavior: 'smooth' });
    if (f === filter) return; touched.current = performance.now(); setActive(0); setFilter(f);
  };
  const step = (d: 1 | -1) => { touched.current = performance.now(); control.current?.step(d); };
  const head = filter === 'all' ? null : chapterOf(filter);

  return (
    <section id="gallery" className="g-section scroll-mt-16" aria-label="Gallery" onPointerDown={() => { touched.current = performance.now(); }} onKeyDown={() => { touched.current = performance.now(); }}>
      <div className="g-bg" aria-hidden />
      {phone === false && <GallerySphere
        items={items}
        controlRef={control}
        reserveTop={reserveTop}
        label="Gallery"
        onActiveChange={onActive}
        onItemClick={onItemClick}
        renderOverlay={(it, i, moving, layout) => (
          <Caption it={it} index={i} total={items.length} moving={moving} layout={layout} onOpen={() => setLb(i)} onStep={step} />
        )}
      />}
      <div className="g-fade g-fade-t" aria-hidden />
      <div className="g-fade g-fade-b" aria-hidden />

      <header className="g-head" ref={headRef}>
        <p className="hud"><span className="hud-ink">{n}</span> In the field</p>
        <h2 className="title-c mt-5 max-w-[16ch]">{head ? head.label : <>Where the work meets the people who govern</>}</h2>
        <p className="body-c mt-5 max-w-[46ch] text-[15px] lg:text-[16px]">
          {head ? head.line + '.' : 'Summits with policymakers, MoUs with institutions, classrooms of future builders, and the honours that came with the work.'}
        </p>
        <div className="g-chips" ref={chipsRef} role="tablist" aria-label="Filter the gallery">
          <button role="tab" aria-selected={filter === 'all'} data-on={filter === 'all' ? '1' : '0'} className="g-chip" onClick={(e) => pick('all', e.currentTarget)}>
            All <span className="tabular-nums">{MOMENTS.length}</span>
          </button>
          {CHAPTERS.map((c) => (
            <button key={c.id} role="tab" aria-selected={filter === c.id} data-on={filter === c.id ? '1' : '0'} data-live={current?.chapter === c.id ? '1' : '0'} className="g-chip" onClick={(e) => pick(c.id, e.currentTarget)}>
              <span className="g-chip-dot" />{c.label} <span className="tabular-nums">{counts[c.id]}</span>
            </button>
          ))}
        </div>
      </header>

      <PhoneReel items={items} live={phone === true} paused={lb !== null} onActive={onReel} onOpen={setLb} />

      <div className="g-foot">
        <p className="g-hint hud">Drag to explore <span className="text-[var(--line-2)]">·</span> Click the photo to open <span className="text-[var(--line-2)]">·</span> ← → to step</p>
      </div>

      <Lightbox items={items} index={lb} onIndex={setLb} onClose={() => setLb(null)} />
    </section>
  );
}
