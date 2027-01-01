import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Cards, CtaBand, LogoFilter, PageHero, Section, Stats } from '@/components/page/Kit';
import { Reveal } from '@/components/page/Motion';
import { CASES, getCase } from '@/content/cases';
import CaseVisual from '@/components/cases/CaseVisual';
import { Spine } from '@/components/story/pages/Bits';

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return CASES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = getCase((await params).slug);
  if (!c) return {};
  return { title: `${c.title} · Case study`, description: c.lede };
}

async function CaseDetail({ params }: Props) {
  const { slug } = await params;
  const c = getCase(slug);
  if (!c) notFound();
  const i = CASES.indexOf(c);
  const prev = CASES[(i - 1 + CASES.length) % CASES.length];
  const next = CASES[(i + 1) % CASES.length];

  return (
    <>
      <PageHero
        crumbs={[{ label: 'Case studies', href: '/case-studies' }, { label: c.clientShort }]}
        eyebrow={`Case study · ${c.sector}`}
        title={c.title}
        lede={c.lede}
        aside={<div className="csv-frame csv-frame-lg"><CaseVisual slug={c.slug} /></div>}
      />

      <Section>
        <div className="grid gap-12 sm:gap-16 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)] lg:gap-24">
          <Spine className="grid gap-14 sm:gap-20">
            <Reveal>
              <p className="hud ln" style={{ ['--i' as string]: 0 }}><span className="hud-ink">01</span> The challenge</p>
              <div className="ln mt-6 grid gap-5 sm:mt-8" style={{ ['--i' as string]: 1 }}>
                {c.challenge.map((p, k) => <p key={k} className={k === 0 ? 'text-[clamp(19px,1.5vw,24px)] font-light leading-[1.55] text-white' : 'body-c text-[16px] lg:text-[17px]'}>{p}</p>)}
              </div>
            </Reveal>
            <div>
              <Reveal><p className="hud ln" style={{ ['--i' as string]: 0 }}><span className="hud-ink">02</span> What we built</p></Reveal>
              <div className="mt-6 sm:mt-8">
                <Cards cols={2} items={c.built.map((b) => ({ title: b.title, body: b.body }))} />
              </div>
            </div>
          </Spine>

          <aside className="lg:sticky lg:top-28 lg:self-start">
            <Reveal className="case-client grid border border-[var(--line)] bg-[rgba(14,16,21,.35)] sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:block">
              <div className="flex h-32 items-center justify-center border-b border-[var(--line)] bg-[var(--bg)] px-8 sm:h-auto sm:border-b-0 sm:border-r lg:h-44 lg:border-b lg:border-r-0">
                <LogoFilter />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.logo} alt={c.clientShort} className="logo-mono max-h-20 max-w-[min(220px,100%)] object-contain !opacity-90 sm:max-h-28" />
              </div>
              <dl className="grid">
                {[['Client', c.client], ['Sector', c.sector], ['Offering', c.offering]].map(([k, v]) => (
                  <div key={k} className="border-b border-[var(--line)] px-6 py-5 last:border-b-0 sm:px-8 sm:py-6">
                    <dt className="hud">{k}</dt>
                    <dd className="mt-2 text-[15px] leading-snug text-white">{v}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </aside>
        </div>
      </Section>

      <Section n="03" tone="lift" eyebrow="Outcomes" title="What changed" intro={c.closing} tight>
        <Stats items={c.stats} />
        <div className="mt-12 sm:mt-16">
          <Cards cols={4} items={c.outcomes.map((o) => ({ title: o.title, body: o.body }))} />
        </div>
      </Section>

      <section className="border-t border-[var(--line)]">
        <div className="mx-auto grid max-w-[1520px] gap-px bg-[var(--line)] md:grid-cols-2">
          {[{ c: prev, label: 'Previous case study', dir: '←' }, { c: next, label: 'Next case study', dir: '→' }].map(({ c: o, label, dir }, k) => (
            <Link key={label} href={`/case-studies/${o.slug}`} className={`card group flex flex-col gap-5 px-6 py-9 sm:gap-6 sm:py-12 lg:px-16 lg:py-16 ${k ? 'md:items-end md:text-right' : ''}`}>
              <span className="hud flex items-center gap-3">{k === 0 && <span className="arrow back text-[var(--ice)]">{dir}</span>}{label}{k === 1 && <span className="arrow text-[var(--ice)]">{dir}</span>}</span>
              <span className="max-w-[28ch] text-[18px] font-semibold uppercase leading-tight tracking-[0.02em] sm:text-[20px]">{o.title}</span>
              <span className="hud !text-[11px] xl:!text-[10px]">{o.clientShort} · {o.sector}</span>
            </Link>
          ))}
        </div>
      </section>
      <CtaBand />
    </>
  );
}

/** The page reads its slug inside Suspense, so client navigations reuse one shared shell
 *  (Next 16 instant navigations); known slugs are still fully prerendered. */
export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<section className="min-h-[92svh] bg-[var(--bg)]" aria-busy="true" />}>
      <CaseDetail params={params} />
    </Suspense>
  );
}
