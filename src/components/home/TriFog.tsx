'use client';
import { useEffect } from 'react';
import { useApp } from '@/lib/store';

/* The tricolour fog of the opening: three soft patches of light (saffron, white, green) that spread slowly
   across the dark and gather back, by themselves (CSS in styles/home3d.css). It does not react to the pointer.
   It is hidden until the opening has finished: the loader and its logo, then the silk, are shown pure.
   With the silk, IntroSilk raises html[data-intro-glow] as the cloth draws away; on a visit without the silk
   this component raises html[data-fog] once the loader has been gone for a moment. */
export default function TriFog() {
  const entered = useApp((s) => s.entered);
  useEffect(() => {
    if (!entered) return;
    const html = document.documentElement;
    let clear = 0;
    const id = setInterval(() => {
      if (html.dataset.introGlow) { clearInterval(id); return; }
      if (document.querySelector('.loader') || html.dataset.intro) { clear = 0; return; }
      if (++clear >= 5) { html.dataset.fog = '1'; clearInterval(id); }
    }, 300);
    return () => { clearInterval(id); delete html.dataset.fog; };
  }, [entered]);
  return (<><i className="s" /><i className="w" /><i className="g" /></>);
}
