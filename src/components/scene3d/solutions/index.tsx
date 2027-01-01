'use client';
import dynamic from 'next/dynamic';
import { useEffect, useState, type ComponentType } from 'react';
import '../scene3d.css';
import './solutions.css';
import HeroViz, { type HeroVizKind } from '@/components/story/pages/HeroViz';

/* Solution-page hero miniatures. Each page's 2D wiring diagram is replaced by a working 3D model of the
   same story; the diagram stays as the fallback (no WebGL, or ?no3d for A/B). */
const blank = () => <div className="s3-host" aria-hidden />;
const SCENES: Partial<Record<HeroVizKind, ComponentType<{ className?: string }>>> = {
  state: dynamic(() => import('./StateCapital'), { ssr: false, loading: blank }),
  grid: dynamic(() => import('./EnergyGrid'), { ssr: false, loading: blank }),
  canal: dynamic(() => import('./WaterNetwork'), { ssr: false, loading: blank }),
  perimeter: dynamic(() => import('./DefencePerimeter'), { ssr: false, loading: blank }),
  estate: dynamic(() => import('./EstateLine'), { ssr: false, loading: blank }),
  grievance: dynamic(() => import('./ServiceCentre'), { ssr: false, loading: blank }),
};

/* one plain line under each model saying what it is showing, so the picture reads at a glance */
const CAPTION: Partial<Record<HeroVizKind, string>> = {
  state: 'Every department feeds one State intelligence layer.',
  grid: 'An unauthorised load on a feeder is flagged the moment it appears.',
  canal: 'A village tank runs low, the live map raises the alert, and the main refills it.',
  perimeter: 'Models and data work inside the perimeter. There is no public path in or out.',
  estate: 'From raw materials to the production line, one platform follows the estate\u2019s work.',
  grievance: 'A citizen speaks, is understood in English or Kannada, and reaches the officer responsible.',
};

function webgl() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

export default function SolutionHero3D({ kind, className = '' }: { kind: HeroVizKind; className?: string }) {
  const [fallback, setFallback] = useState(false);
  useEffect(() => { if (location.search.includes('no3d') || !webgl()) setFallback(true); }, []);
  const Scene = SCENES[kind];
  if (fallback || !Scene) return <HeroViz kind={kind} className={className || 'sol-hv'} />;
  return (
    <div className="sol-3d">
      <Scene className="s3-fill" />
      {CAPTION[kind] && <p className="sol-cap"><i />{CAPTION[kind]}</p>}
    </div>
  );
}
