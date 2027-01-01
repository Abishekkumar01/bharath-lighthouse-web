'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useApp, scrollState } from '@/lib/store';
import { audio } from '@/lib/audio';
import { CONTACT } from '@/content/site';
import { useRail } from '@/components/home/ChapterRail';

export function SoundButton({ compact }: { compact?: boolean } = {}) {
  const on = useApp((s) => s.soundOn);
  const setSound = useApp((s) => s.setSound);
  const toggle = async () => {
    if (on) { audio.disable(); setSound(false); } else { setSound(true); await audio.enable(); }
  };
  return (
    <button onClick={toggle} className={`sound-btn ${compact ? 'px-3' : ''}`} aria-pressed={on} aria-label={on ? 'Turn sound off' : 'Turn sound on'} data-sound="toggle">
      <span className="flex h-3 items-end gap-[2px]" aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className="w-[2px] bg-[var(--ice)]" style={{ height: on ? undefined : 3, animation: on ? `eq 1.${2 + i}s ${i * 0.13}s ease-in-out infinite alternate` : 'none', opacity: on ? 1 : 0.5 }} />
        ))}
      </span>
      <span className="sp-label">Sound {on ? 'on' : 'off'}</span>
    </button>
  );
}

/** Chapter progress track: one segment per chapter, filling as you scroll. */
function Progress() {
  const segs = useRef<(HTMLSpanElement | null)[]>([]);
  const chapter = useApp((s) => s.chapter);
  const RAIL = useRail();
  useEffect(() => {
    let id = 0;
    const loop = () => {
      const y = scrollState.y;
      RAIL.forEach((c, i) => {
        const s = scrollState.sections.find((x) => x.id === c.id); const el = segs.current[i];
        if (!s || !el) return;
        const p = Math.max(0, Math.min(1, (y - s.top + scrollState.vh * 0.5) / s.height));
        el.style.transform = `scaleX(${p})`;
      });
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [RAIL]);
  const idx = Math.max(0, RAIL.findIndex((c) => c.id === chapter));
  return (
    <div className="fb-progress">
      <span className="fb-now"><span className="n">{String(idx + 1).padStart(2, '0')}</span><span className="t">{RAIL[idx].label}</span></span>
      <div className="fb-track">
        {RAIL.map((c, i) => (
          <span key={c.id} title={c.label}>
            <span ref={(el) => { segs.current[i] = el; }} style={{ transform: 'scaleX(0)' }} />
          </span>
        ))}
      </div>
    </div>
  );
}

/** Every page: when the footer arrives, the fixed chrome (sound pill, film bar, rail) steps aside. */
function useFooterFlag(pathname: string) {
  useEffect(() => {
    const f = document.querySelector('footer'); if (!f) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) document.documentElement.dataset.footer = '1'; else delete document.documentElement.dataset.footer;
    }, { rootMargin: '0px 0px -12% 0px' });
    io.observe(f);
    return () => { io.disconnect(); delete document.documentElement.dataset.footer; };
  }, [pathname]);
}

export default function Frame() {
  const pathname = usePathname();
  const entered = useApp((s) => s.entered);
  const isHome = pathname === '/';
  const show = !isHome || entered;
  useFooterFlag(pathname);
  // phones and tablets: the sound button steps out of the way while the visitor reads down the page and
  // returns as soon as they scroll back up (styles/chrome.css, html[data-sd])
  useEffect(() => {
    let last = scrollState.y, dir = '';
    const id = window.setInterval(() => {
      const y = scrollState.y, d = y - last;
      if (Math.abs(d) < 6) return;
      last = y;
      const next = d > 0 && y > 160 ? 'down' : 'up';
      if (next !== dir) { dir = next; document.documentElement.dataset.sd = next; }
    }, 140);
    return () => { window.clearInterval(id); delete document.documentElement.dataset.sd; };
  }, [pathname]);
  return (
    <div style={{ opacity: show ? 1 : 0, transition: 'opacity 1.2s var(--ease) .3s' }}>
      {!isHome && (
        <div className="sound-pill">
          <span className="sound-hint" aria-hidden />
          <SoundButton />
        </div>
      )}
      {isHome && (
        <div className="film-bar hidden lg:flex">
          <SoundButton />
          <Progress />
          <a href={CONTACT.phoneHref} className="fb-link">{CONTACT.phone}</a>
          <Link href="/contact" className="fb-link !text-white">Talk to us <span aria-hidden>→</span></Link>
        </div>
      )}
      <style>{`@keyframes eq { 0% { height: 3px } 100% { height: 12px } }`}</style>
    </div>
  );
}
