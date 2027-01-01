'use client';
import { useEffect, useRef, useState } from 'react';
import { useApp } from '@/lib/store';
import { LoaderShow } from '@/components/loader/show';
import { introMode, introState, isHomeDocumentLoad } from '@/components/loader/intro';

/**
 * First impression. The mark gathers itself from threads of light with the name beneath it, centred on the screen,
 * while the site gets ready (reading the Acts and rules, mapping departments, securing the boundary). When it is
 * ready the disc fills, the name steps back, the mark glides to where the hero's 3D mark sits, and the loader lets
 * go on its own: no button, no choices. Sound stays off; the small sound toggle is the only control for it.
 *
 * It plays only when the page itself is loaded or refreshed at home. Coming back to home from another page (the
 * logo, a link, the back button) goes straight to the hero.
 */
export default function Loader() {
  const root = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  // on the server (and so at hydration on a real page load) the loader is always there; on the client a
  // return to home (or arriving from another page) skips it
  const [skip] = useState(() => typeof window !== 'undefined' && (useApp.getState().entered || introState.loaderShown || !isHomeDocumentLoad()));
  const [status, setStatus] = useState('Loading');
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (skip) {
      // no loader this time, and no opening silk either
      introState.done = true;
      if (!useApp.getState().entered) useApp.getState().setEntered(true);
      return;
    }
    if (!root.current || !cv.current) return;
    introState.loaderShown = true;
    const s = new LoaderShow({
      root: root.current,
      canvas: cv.current,
      getLoaded: () => useApp.getState().loaded,
      reduce: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      mode: introMode(),
      onStatus: setStatus,
      onEnter: () => useApp.getState().setEntered(true),
      onDone: () => setGone(true),
    });
    return () => s.destroy();
  }, [skip]);

  if (skip || gone) return null;

  return (
    <div ref={root} className="loader ldr" role="status" aria-label="Bharath Lighthouse" aria-busy="true">
      <canvas ref={cv} className="ld-cv" aria-hidden="true" />
      <p className="sr-only" aria-live="polite">{status}</p>
    </div>
  );
}
