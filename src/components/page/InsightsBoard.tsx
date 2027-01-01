import type { CSSProperties } from 'react';
import { ARTICLES, NEWS, allTopics, readingMinutes, shortDate, topicsOf } from '@/content/insights';

const v = (o: Record<string, string | number>) => o as CSSProperties;
const SLIDE = 5.2; // seconds each article stays on the board

/** Days since epoch for an ISO date (YYYY-MM falls on the 1st). */
const day = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d || 1) / 864e5;
};

/**
 * Hero visual for Insights: a live index. The latest articles cycle on a board; wires run
 * from each one to the topics it belongs to, and a playhead marks it on the time axis with
 * every article, event and press item. Pure CSS timing (no JS), paused off screen.
 */
export function InsightsBoard() {
  const slides = [...ARTICLES].sort((a, b) => b.date.localeCompare(a.date));
  const topics = allTopics().map((t) => t.t);
  const n = slides.length;
  const T = topics.length;
  const w = 100 / n; // share of the loop each slide is visible
  const pct = (x: number) => `${x.toFixed(3)}%`;
  const keyframes = `
@keyframes ib-show-${n} { 0% { opacity: 0; transform: translate3d(0, 14px, 0); } ${pct(w * 0.1)} { opacity: 1; transform: none; } ${pct(w * 0.9)} { opacity: 1; transform: none; } ${pct(w)} { opacity: 0; transform: translate3d(0, -10px, 0); } 100% { opacity: 0; transform: translate3d(0, -10px, 0); } }
@keyframes ib-glow-${n} { 0% { opacity: 0; } ${pct(w * 0.18)} { opacity: 1; } ${pct(w * 0.9)} { opacity: 1; } ${pct(w)} { opacity: 0; } 100% { opacity: 0; } }
@keyframes ib-prog-${n} { 0% { transform: scaleX(0); } ${pct(w * 0.96)} { transform: scaleX(1); } ${pct(w)} { transform: scaleX(1); opacity: 0; } 100% { transform: scaleX(0); opacity: 0; } }`;
  const anim = (name: string, k: number) => ({ animation: `${name}-${n} ${(SLIDE * n).toFixed(1)}s linear ${((k - n) * SLIDE).toFixed(1)}s infinite` });

  // time axis: first to last dated item, padded
  const dates = [...NEWS.map((x) => x.date), ...slides.map((s) => s.date)];
  const d0 = Math.min(...dates.map(day)) - 6; const d1 = Math.max(...dates.map(day)) + 6;
  const at = (iso: string) => ((day(iso) - d0) / (d1 - d0)) * 100;
  const months = [...new Set(dates.map((d) => d.slice(0, 7)))].sort();
  const tx = (j: number) => ((2 * j + 1) / (2 * T)) * 300; // topic centre on a 300-wide axis

  return (
    <div className="ins-board" aria-hidden>
      <style>{keyframes}</style>
      <div className="ib-head">
        <span>Insights index</span>
        <span className="ib-live"><i />Live</span>
      </div>

      <div className="ib-stage">
        {slides.map((s, k) => (
          <div key={s.slug} className="ib-slide" style={anim('ib-show', k)}>
            <div className="ib-media">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.image} alt="" loading="eager" />
              <span className="ib-scan" />
              <span className="ib-count">{String(k + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}</span>
            </div>
            <p className="ib-meta"><span className="hud-ink">{topicsOf(s).join(' · ')}</span> · {shortDate(s.date)}</p>
            <p className="ib-title">{s.title}</p>
            <div className="ib-read">
              <span className="ib-bar"><i style={anim('ib-prog', k)} /></span>
              <span>{readingMinutes(s)} min read</span>
            </div>
          </div>
        ))}
      </div>

      <svg className="ib-wires" viewBox="0 0 300 46" preserveAspectRatio="none">
        {topics.map((t, j) => <path key={t} d={`M150 0 C150 26 ${tx(j)} 20 ${tx(j)} 46`} className="ib-w" />)}
        {topics.map((t, j) => slides.map((s, k) => topicsOf(s).includes(t) && (
          <path key={`${t}-${k}`} d={`M150 0 C150 26 ${tx(j)} 20 ${tx(j)} 46`} className="ib-w on" style={anim('ib-glow', k)} />
        )))}
      </svg>
      <div className="ib-topics" style={v({ gridTemplateColumns: `repeat(${T}, minmax(0, 1fr))` })}>
        {topics.map((t) => (
          <span key={t} className="ib-topic">
            <span className="ib-node">
              {slides.map((s, k) => topicsOf(s).includes(t) && <i key={k} style={anim('ib-glow', k)} />)}
            </span>
            {t}
          </span>
        ))}
      </div>

      <div className="ib-axis">
        <span className="ib-line" />
        {NEWS.map((x) => <span key={x.date + x.title} className={`ib-dot k-${x.kind.toLowerCase()}`} style={v({ left: `${at(x.date)}%` })} />)}
        {slides.map((s, k) => <span key={s.slug} className="ib-play" style={{ left: `${at(s.date)}%`, ...anim('ib-glow', k) }} />)}
        {months.map((m, i) => (
          <span key={m} className="ib-month" style={v({ left: `${Math.max(0, Math.min(100, at(m)))}%` })}>
            {i === months.length - 1 ? shortDate(m) : shortDate(m).split(' ')[0]}
          </span>
        ))}
      </div>
    </div>
  );
}
