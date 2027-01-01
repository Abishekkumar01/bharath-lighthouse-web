'use client';
import { useEffect } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { usePathname } from 'next/navigation';
import { scrollState, useApp } from '@/lib/store';
import { audio } from '@/lib/audio';

gsap.registerPlugin(ScrollTrigger);

let lenisRef: Lenis | null = null;
export const getLenis = () => lenisRef;

export default function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    // smooth scrolling is part of the film, so it stays on even when the OS asks for reduced motion
    // (Windows reports that whenever "Animation effects" is off); it is just a touch firmer then
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // a refresh starts at the top, never where the visitor last stopped (also set before hydration, app/layout.tsx)
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    if (!location.hash) window.scrollTo(0, 0);
    const lenis = new Lenis({ lerp: reduce ? 0.11 : 0.085, wheelMultiplier: 0.9, smoothWheel: true });
    lenisRef = lenis;
    if (process.env.NODE_ENV !== 'production') Object.assign(window, { __lenis: lenis, __scroll: scrollState });
    const onScroll = (l: Lenis) => {
      scrollState.y = l.scroll;
      scrollState.v = l.velocity;
      ScrollTrigger.update();
      audio.setVelocity(l.velocity);
    };
    lenis.on('scroll', onScroll);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    // on phones the address bar slides away as the page scrolls, which changes the window height many times a
    // second; the film's maths keep the height they started with until the width changes (a rotation)
    const coarse = matchMedia('(hover: none) and (pointer: coarse)').matches;
    let lastW = -1;
    const onResize = () => { if (coarse && innerWidth === lastW) return; lastW = innerWidth; scrollState.vh = innerHeight; };
    onResize();
    addEventListener('resize', onResize);
    return () => {
      gsap.ticker.remove(tick);
      removeEventListener('resize', onResize);
      lenis.destroy();
      lenisRef = null;
    };
  }, []);

  // stop scroll until the visitor enters (home only); always start on inner pages
  const entered = useApp((s) => s.entered);
  useEffect(() => {
    const l = lenisRef;
    if (!l) return;
    if (pathname === '/' && !entered) l.stop(); else l.start();
  }, [entered, pathname]);

  useEffect(() => {
    lenisRef?.scrollTo(0, { immediate: true, force: true });
    const id = setTimeout(() => ScrollTrigger.refresh(), 300);
    return () => clearTimeout(id);
  }, [pathname]);

  return null;
}
