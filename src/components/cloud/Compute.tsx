'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { TIERS, type TierId } from './data';
import { Fabric3D } from '@/components/scene3d';

/* ==================================================================
   Compute on demand: four sizes, one fabric.
   A 3D miniature of the fabric (components/scene3d/Fabric) lights
   exactly the part a tier rents: a row of CPU servers, one accelerator,
   one linked node, or a whole cluster on its network. Tiers step
   through on their own until the visitor picks one.
   ================================================================== */

const v = (o: Record<string, string | number>) => o as CSSProperties;

export default function Compute() {
  const [tier, setTier] = useState<TierId>('cpu');
  const [auto, setAuto] = useState(true);
  const touched = useRef(false);
  const host = useRef<HTMLDivElement>(null);

  // step through the tiers while the section is on screen, until someone chooses
  useEffect(() => {
    const el = host.current; if (!el) return;
    let id = 0;
    const io = new IntersectionObserver(([e]) => {
      clearInterval(id);
      if (e.isIntersecting && !touched.current) {
        id = window.setInterval(() => {
          if (touched.current) { clearInterval(id); return; }
          setTier((t) => TIERS[(TIERS.findIndex((x) => x.id === t) + 1) % TIERS.length].id);
        }, 4200);
      }
    }, { threshold: 0.35 });
    io.observe(el);
    return () => { io.disconnect(); clearInterval(id); };
  }, []);

  const choose = (id: TierId) => { touched.current = true; setAuto(false); setTier(id); };
  const cur = TIERS.find((t) => t.id === tier)!;

  return (
    <div ref={host} className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14">
      <div className="cf-frame cf-frame-3d">
        <div className="cf-3d s3-stage"><Fabric3D tier={tier} className="s3-fill" /></div>
        <div className="cf-caption">
          <span className="hud">Renting now</span>
          <span className="cf-caption-name" key={cur.id}>{cur.name}</span>
          <span className="hud hud-ink">Rates on request</span>
        </div>
      </div>

      <div className="cf-list" role="tablist" aria-label="Compute sizes">
        {TIERS.map((t, i) => {
          const on = t.id === tier;
          return (
            <div key={t.id} className="cf-row" data-on={on ? '1' : '0'} style={v({ '--i': i })}>
              <button role="tab" aria-selected={on} className="cf-row-head" onClick={() => choose(t.id)}>
                <span className="cf-size">{t.size}</span>
                <span className="flex min-w-0 flex-col items-start gap-1 text-left">
                  <span className="cf-row-name">{t.name}</span>
                  <span className="text-[13px] text-ink-2">{t.runsOn}</span>
                </span>
                <span className="cf-plus" aria-hidden />
              </button>
              <div className="cf-row-body"><div>
                <dl className="cf-spec">
                  <div><dt>Best for</dt><dd>{t.bestFor}</dd></div>
                  <div><dt>Billing</dt><dd>{t.billing}</dd></div>
                  <div><dt>Scale</dt><dd>{t.scale}</dd></div>
                  <div><dt>Rate</dt><dd>On request</dd></div>
                </dl>
              </div></div>
              {on && auto && <span className="cf-timer" aria-hidden />}
            </div>
          );
        })}
        <p className="hud mt-6 !normal-case !tracking-[0.04em] !text-[12px] text-muted">
          Kompact AI is a Ziroh Labs product. The figures for model quality on standard CPUs, without compression, are as reported by Ziroh Labs.
        </p>
      </div>
    </div>
  );
}
