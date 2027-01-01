import Link from 'next/link';
import type { CSSProperties } from 'react';
import { Live, Reveal, SignalLine } from '@/components/page/Motion';
import { splitWords } from '@/components/page/split';
import { TrainServe3D } from '@/components/scene3d';
import { rentHref } from './data';
import { PhFold, PhRail } from '@/components/story/pages/Phone';

/* Server-rendered blocks of the AI Cloud page: hero, plans ladder, trust columns, closing band. */

const v = (o: Record<string, string | number>) => o as CSSProperties;

export function CloudHero() {
  const t = splitWords(<>Sovereign AI cloud, <span className="grad-text">billed by the hour</span></>);
  return (
    <section className="cl-hero relative isolate overflow-hidden">
      <div className="cl-hero-bg" aria-hidden />
      <div className="relative mx-auto grid max-w-[1520px] items-center gap-6 px-6 pb-10 pt-32 sm:gap-10 sm:pb-14 lg:min-h-[100svh] lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-14 lg:px-16 lg:pb-12 lg:pt-28">
        <Reveal className="cl-hero-copy">
          <nav aria-label="Breadcrumb" className="hud ln flex flex-wrap items-center gap-2" style={v({ '--i': 0 })}>
            <Link href="/" className="hover:text-white">Home</Link>
            <span className="text-[var(--line-2)]">/</span>
            <span className="text-ink-2">AI Cloud</span>
          </nav>
          <p className="hud ln mt-7" style={v({ '--i': 1 })}><span className="hud-ink">AI Cloud · Early access</span></p>
          <h1 className="cl-h1 cl-words mt-5" aria-label="Sovereign AI cloud, billed by the hour">{t.node}</h1>
          <p className="lede ln mt-6 max-w-[52ch]" style={v({ '--i': 3 })}>
            Pick a ready-made model-training boilerplate, bring your data and rent GPU or CPU compute in India. Train, test and deploy, then pay only for the hours you used.
          </p>
          <div className="ln mt-8 flex flex-wrap gap-3" style={v({ '--i': 4 })}>
            <a href="#boilerplates" className="btn-cham light"><span className="px" />Start a training run</a>
            <Link href="/contact" className="btn-cham"><span className="px" />Talk to an architect</Link>
          </div>
          <ul className="cl-hero-facts ln mt-9" style={v({ '--i': 5 })}>
            <li><i />Data stays in India</li>
            <li><i />ISO/IEC 27001:2022 certified</li>
            <li><i />GPU training · CPU-first serving</li>
          </ul>
        </Reveal>
        <div className="cl-rig cl-rig-3d">
          <TrainServe3D mode="hero" className="s3-fill" />
        </div>
      </div>
      <div className="pointer-events-none absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 lg:flex">
        <span className="hud !text-[10px]">Scroll</span>
        <span className="block h-10 w-px overflow-hidden bg-[var(--line)]"><span className="block h-4 w-px animate-[scrollcue_2.2s_var(--ease)_infinite] bg-[var(--ice)]" /></span>
      </div>
      <SignalLine />
    </section>
  );
}

const PLANS = [
  {
    n: '01', k: 'Start', name: 'Pay as you go',
    body: 'Rent a boilerplate and compute by the hour. No commitment, no hardware, nothing to install.',
    best: ['Pilots and proofs of concept', 'Startups and research teams', 'Students and coursework'],
    cta: 'Start a training run', href: rentHref('Start · pay as you go'),
  },
  {
    n: '02', k: 'Scale', name: 'Reserved capacity',
    body: 'Hold compute for a term for steady training and serving, with priority access and engineering support.',
    best: ['Product teams in production', 'Regular retraining cycles', 'Predictable monthly budgets'],
    cta: 'Reserve capacity', href: rentHref('Scale · reserved capacity'),
  },
  {
    n: '03', k: 'Run', name: 'Managed for departments',
    body: 'A dedicated, managed environment inside infrastructure the government controls, operated with your team.',
    best: ['Government departments', 'Statewide programmes', 'Sensitive and regulated data'],
    cta: 'Plan a department deployment', href: '/contact',
  },
];

export function Ladder() {
  return (
    <Live reveal progress={[0.9, 0.45]} className="cl-ladder">
      <span className="cl-ladder-wire" aria-hidden><i /><b /></span>
      <PhRail><div className="cl-plans grid gap-px border border-[var(--line)] bg-[var(--line)] lg:grid-cols-3">
        {PLANS.map((p, i) => (
          <div key={p.k} className="cl-plan" style={v({ '--i': i })}>
            <span className="cl-plan-node" aria-hidden />
            <p className="flex items-center justify-between"><span className="cl-plan-k">{p.k}</span><span className="cl-plan-step" aria-hidden>{Array.from({ length: 3 }, (_, k) => <i key={k} data-on={k <= i ? '1' : '0'} />)}</span></p>
            <h3 className="cl-plan-name">{p.name}</h3>
            <p className="body-c mt-4 text-[15px]">{p.body}</p>
            <p className="hud mt-8">Best for</p>
            <ul className="cl-plan-best mt-3">{p.best.map((b) => <li key={b}>{b}</li>)}</ul>
            <div className="mt-auto pt-10">
              {p.href.startsWith('/') ? <Link href={p.href} className="btn-cham"><span className="px" />{p.cta}</Link> : <a href={p.href} className={`btn-cham ${i === 0 ? 'light' : ''}`}><span className="px" />{p.cta}</a>}
            </div>
          </div>
        ))}
      </div></PhRail>
    </Live>
  );
}

const TRUST = [
  { k: 'Security', lead: 'Certified controls on every run, from the first upload to the last log line.', icon: 'shield',
    items: ['ISO/IEC 27001:2022 certified information security', 'Role-based access and an audit log of every action', 'Controlled outbound traffic and a built-in kill switch', 'Quantum-safe encryption and key protection'] },
  { k: 'Sovereignty', lead: 'Your data and your model stay in India, and stay yours.', icon: 'pin',
    items: ['Data, checkpoints and logs stay in India', 'Trained weights belong to you', 'No third-party AI service in the serving path', 'Privacy by design, in line with the DPDP Act'] },
  { k: 'Operations', lead: 'Run it in production with the people who built it.', icon: 'gauge',
    items: ['Model registry with version history', 'Monitoring for every run and endpoint', 'Backup and disaster recovery', 'Bharath Lighthouse engineers when you need them'] },
] as const;

/* Drawn line icons, one per promise. Each has a quiet idle motion (a key turns, a boundary circles, a needle settles). */
function TrustIcon({ kind }: { kind: 'shield' | 'pin' | 'gauge' }) {
  if (kind === 'shield') return (
    <svg viewBox="0 0 64 64" className="tr-svg" aria-hidden>
      <path className="tr-draw" d="M32 6 52 13.5v16.2C52 42.6 43.6 53.4 32 58 20.4 53.4 12 42.6 12 29.7V13.5L32 6Z" />
      <path className="tr-draw tr-soft" d="M32 13 46 18.2v11.4c0 9-5.8 16.6-14 20-8.2-3.4-14-11-14-20V18.2L32 13Z" />
      <g className="tr-key"><rect x="25.5" y="28" width="13" height="10.5" rx="2.4" /><path d="M28.5 28v-3.2a3.5 3.5 0 0 1 7 0V28" /><circle cx="32" cy="33.2" r="1.4" className="tr-fill" /></g>
    </svg>
  );
  if (kind === 'pin') return (
    <svg viewBox="0 0 64 64" className="tr-svg" aria-hidden>
      <circle cx="32" cy="34" r="23" className="tr-orbit" />
      <ellipse cx="32" cy="50" rx="11" ry="3.2" className="tr-draw tr-soft" />
      <path className="tr-draw" d="M32 49s-12-11.4-12-21.2a12 12 0 0 1 24 0C44 37.6 32 49 32 49Z" />
      <circle cx="32" cy="27.8" r="4.2" className="tr-draw" />
    </svg>
  );
  return (
    <svg viewBox="0 0 64 64" className="tr-svg" aria-hidden>
      <path className="tr-draw" d="M12 42a20 20 0 1 1 40 0" />
      <path className="tr-draw tr-soft" d="M18.5 42a13.5 13.5 0 0 1 27 0" />
      <path className="tr-tick" d="M14.8 30.5 18 32.3M22.4 22.6l2.2 2.9M32 19.5v3.6M41.6 22.6l-2.2 2.9M49.2 30.5 46 32.3" />
      <g className="tr-needle"><path d="M32 42 40.5 30" /><circle cx="32" cy="42" r="2.6" className="tr-fill" /></g>
      <path className="tr-draw tr-soft" d="M20 50h24" />
    </svg>
  );
}

export function Trust() {
  return (
    <PhFold item=".tr-card"><Live reveal fx className="tr-grid grid gap-4 lg:grid-cols-3 lg:gap-5">
      {TRUST.map((c, ci) => (
        <article key={c.k} className={`card kit-card tr-card ${ci === 0 ? 'is-lead' : ''}`} style={v({ '--i': ci })}>
          <div className="relative z-[1] flex h-full flex-col p-6 lg:p-7">
            <div className="flex items-center gap-3.5">
              <span className="tr-icon"><TrustIcon kind={c.icon} /></span>
              <h3 className="tr-title">{c.k}</h3>
            </div>
            <p className="tr-lead">{c.lead}</p>
            <ul className="tr-list mt-4">
              {c.items.map((it, i) => (
                <li key={it} style={v({ '--k': i })}>
                  <svg viewBox="0 0 20 20" className="tr-check" aria-hidden><circle cx="10" cy="10" r="8.6" /><path d="m6.4 10.3 2.4 2.4 4.9-5.1" /></svg>
                  <span>{it}</span>
                </li>
              ))}
            </ul>
          </div>
        </article>
      ))}
    </Live></PhFold>
  );
}

export function CloudCta() {
  return (
    <Live as="section" reveal={false} progress={[1, 0]} className="cl-cta relative overflow-hidden border-t border-[var(--line)] py-20 lg:py-28">
      <div className="cl-cta-glow" aria-hidden />
      <div className="cl-cta-grid" aria-hidden>{Array.from({ length: 24 }, (_, i) => <i key={i} style={v({ '--i': i, '--h': `${18 + ((i * 37) % 60)}%` })} />)}</div>
      <Reveal className="relative mx-auto max-w-[980px] px-6 text-center">
        <p className="hud ln" style={v({ '--i': 0 })}><span className="hud-ink">Early access</span></p>
        <h2 className="title-c ln mt-6" style={v({ '--i': 1 })}>Bring a dataset. Leave with a trained model.</h2>
        <p className="body-c ln mx-auto mt-6 max-w-[56ch] text-[16px]" style={v({ '--i': 2 })}>
          Tell us what you want to train. We will match a boilerplate, size the compute and send an itemised estimate. Your data stays in India throughout.
        </p>
        <div className="ln mt-10 flex flex-wrap justify-center gap-3" style={v({ '--i': 3 })}>
          <a href={rentHref('Start a training run')} className="btn-cham light"><span className="px" />Start a training run</a>
          <Link href="/contact" className="btn-cham"><span className="px" />Talk to an architect</Link>
        </div>
      </Reveal>
    </Live>
  );
}
