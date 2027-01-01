'use client';
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';

/* Two parts of the Voice AI page drawn for this page alone:
   - Languages: three compact tiles, each with an illustrative line of speech and a small live waveform.
   - Compared: full duplex against the usual voice bot, set as a typographic comparison (a soft column of
     light behind our answers, hand-drawn marks, hairlines that draw in), not a grid of boxes. */

const v = (o: Record<string, string | number>) => o as CSSProperties;

/** sets data-in="1" once the element is well into view */
function useIn<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.dataset.in = '1'; io.disconnect(); } }, { rootMargin: '0px 0px -12% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}

/* ---------------- languages ---------------- */

// illustrative lines, one per tile (keyed by the tile's title)
const SAMPLES: Record<string, { say: string; lang: string; gloss?: string; tone: 'pearl' | 'blue' | 'both' }> = {
  Kannada: { say: 'ನಮ್ಮ ಬೀದಿಯಲ್ಲಿ ಬೆಳಿಗ್ಗೆಯಿಂದ ವಿದ್ಯುತ್ ಇಲ್ಲ.', lang: 'kn', gloss: 'No power on our street since morning.', tone: 'pearl' },
  English: { say: 'There has been no power on our street since morning.', lang: 'en', tone: 'blue' },
  'Both at once': { say: 'Namma street-alli current illa since morning.', lang: 'kn-Latn', gloss: 'Kannada and English in one breath.', tone: 'both' },
};

export function VoiceLanguages({ items }: { items: { title: string; body: ReactNode }[] }) {
  const ref = useIn<HTMLDivElement>();
  return (
    <div ref={ref} className="vl" data-in="0">
      <div className="vl-row">
        {items.map((it, i) => {
          const s = SAMPLES[it.title];
          return (
            <article key={it.title} className="vl-tile" data-tone={s?.tone ?? 'pearl'} style={v({ '--i': i })}>
              <div className="vl-top">
                <h3 className="vl-name">{it.title}</h3>
                <span className="vl-wave" aria-hidden>{Array.from({ length: 9 }, (_, k) => <i key={k} style={v({ '--k': k })} />)}</span>
              </div>
              {s && <p className="vl-say" lang={s.lang}>“{s.say}”</p>}
              {s?.gloss && <p className="vl-gloss">{s.gloss}</p>}
              <p className="vl-body">{it.body}</p>
            </article>
          );
        })}
      </div>
      <p className="vl-note">Illustrative phrases.</p>
    </div>
  );
}

/* ---------------- compared ---------------- */

type Mark = 'yes' | 'part' | 'no';
const WORD: Record<Mark, string> = { yes: 'Yes', part: 'Partly', no: 'No' };

function Glyph({ m }: { m: Mark }) {
  if (m === 'yes') return <svg className="vc-g vc-g-yes" viewBox="0 0 24 24" aria-hidden><path pathLength={1} d="M4.5 12.8c1.6 1.4 3.1 3 4.4 4.9C11.6 12.4 15 8.3 19.6 5.6" /></svg>;
  if (m === 'part') return <svg className="vc-g vc-g-part" viewBox="0 0 24 24" aria-hidden><circle pathLength={1} cx="12" cy="12" r="6.5" /><path d="M12 5.5a6.5 6.5 0 0 1 0 13Z" /></svg>;
  return <svg className="vc-g vc-g-no" viewBox="0 0 24 24" aria-hidden><path pathLength={1} d="M6.5 12.4c3.6-.5 7.4-.6 11-.2" /></svg>;
}

export function VoiceCompare({ ours, usual, rows }: { ours: string; usual: string; rows: { k: string; ours: Mark; usual: Mark }[] }) {
  const ref = useIn<HTMLDivElement>();
  return (
    <div ref={ref} className="vc" data-in="0" role="table" aria-label={`${ours} compared with ${usual}`}>
      <div className="vc-glow" aria-hidden style={v({ gridRow: `1 / ${rows.length + 2}` })} />
      <div className="vc-head" role="row">
        <span className="vc-h-k" role="columnheader">What matters</span>
        <span className="vc-h-ours" role="columnheader"><span className="vc-eq" aria-hidden><i /><i /><i /><i /></span>{ours}</span>
        <span className="vc-h-usual" role="columnheader">{usual}</span>
      </div>
      {rows.map((r, i) => (
        <div key={r.k} className="vc-row" role="row" style={v({ '--i': i, gridRow: i + 2 })}>
          <span className="vc-k" role="rowheader">{r.k}</span>
          <span className="vc-ours" role="cell" data-m={r.ours}><Glyph m={r.ours} /><span>{WORD[r.ours]}</span></span>
          <span className="vc-usual" role="cell" data-m={r.usual}><Glyph m={r.usual} /><span>{WORD[r.usual]}</span></span>
        </div>
      ))}
    </div>
  );
}
