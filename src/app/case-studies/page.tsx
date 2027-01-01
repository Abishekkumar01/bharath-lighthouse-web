import type { Metadata } from 'next';
import Link from 'next/link';
import { CLIENTS, CtaBand, LogoStrip, PageHero, Related, Section } from '@/components/page/Kit';
import { Reveal } from '@/components/page/Motion';
import { CASES } from '@/content/cases';
import { CountUp } from '@/components/story/pages/Bits';
import CaseVisual, { CaseReel } from '@/components/cases/CaseVisual';

export const metadata: Metadata = {
  title: 'Case studies',
  description: 'Digital platforms Bharath Lighthouse has built with BESCOM, KSSIDC, the Ministry of MSME and Cauvery Neeravari Nigam: the operational systems that governed AI connects to.',
};

const CASE_LOGOS = CLIENTS.filter((c) => ['BESCOM', 'KSSIDC', 'Cauvery Neeravari Nigam Limited', 'Ministry of MSME, Government of India'].includes(c.name));

export default function Page() {
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Insights', href: '/insights' }, { label: 'Case studies' }]}
        eyebrow="Case studies"
        title={<>Built with the departments <span className="grad-text">that run on them</span></>}
        lede="Before intelligence, there is data. Our team built these platforms with public utilities, corporations and ministries, and they hold the records that department AI is built on."
        aside={<CaseReel items={CASES.map((c) => ({ slug: c.slug, client: c.clientShort, title: c.title }))} />}
      />

      <Section n="01" eyebrow="Delivered work" title="Six platforms, delivered"
        intro="Power distribution, renewable energy, industrial development, employment and irrigation. Each project started with a department’s real operational problem and ended with a system its people use every day.">
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {CASES.map((c, i) => (
            <Reveal key={c.slug} delay={(i % 3) * 80} className="card group overflow-hidden rounded-[18px] border border-[rgba(255,255,255,.07)]">
              <Link href={`/case-studies/${c.slug}`} className="flex h-full flex-col">
                <div className="csv-frame border-b border-[var(--line)]">
                  <CaseVisual slug={c.slug} className="transition-transform duration-[1.4s] ease-[var(--ease)] group-hover:scale-[1.03]" />
                </div>
                <div className="flex flex-1 flex-col p-6 sm:p-8 lg:p-10">
                  <div className="flex items-center justify-between gap-4">
                    <span className="flex items-baseline gap-3"><span className="hud hud-ink">{String(i + 1).padStart(2, '0')}</span><span className="text-[13px] font-medium text-white">{c.clientShort}</span></span>
                    <span className="whitespace-nowrap rounded-full border border-[rgba(255,255,255,.12)] px-3 py-1 text-[12px] text-ink-2">{c.sector.split(" · ")[0]}</span>
                  </div>
                  <h3 className="mt-5 text-[20px] font-semibold leading-snug tracking-[-0.005em] text-white sm:mt-7 sm:text-[21px]">{c.title}</h3>
                  <p className="body-c mt-4 flex-1 text-[15px]">{c.lede}</p>
                  <div className="mt-6 flex items-end justify-between gap-6 border-t border-[var(--line)] pt-5 sm:mt-8 sm:pt-6">
                    <span>
                      <CountUp value={c.stats[0].v} className="title-c tabular-nums !text-[28px]" />
                      <span className="hud mt-1 block !normal-case !tracking-[0.04em] !text-[12px]">{c.stats[0].l}</span>
                    </span>
                    <span className="arrow text-xl text-[var(--ice)]">→</span>
                  </div>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </Section>

      <Section n="02" tone="lift" eyebrow="What connects them" title="Six systems. One governed intelligence layer."
        intro="Each platform holds records a department trusts. Connected and governed, those records become the source a department’s AI learns from.">
        {/* a quiet list and one statement: no wiring diagram here, the cards above carry the visuals */}
        <div className="grid items-start gap-8 sm:gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-20">
          <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
            {CASES.map((c) => (
              <li key={c.slug}>
                <Link href={`/case-studies/${c.slug}`} className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-1 py-4 sm:flex sm:gap-6 sm:py-5">
                  <span className="col-start-1 text-[12.5px] text-ink-2 sm:w-[132px] sm:shrink-0 sm:text-[13px]">{c.clientShort}</span>
                  <span className="col-start-1 flex-1 text-[16px] font-medium leading-snug text-white transition-colors group-hover:text-[var(--ice)]">{c.title}</span>
                  <span className="arrow col-start-2 row-span-2 row-start-1 text-[var(--ice)] opacity-60 transition-opacity group-hover:opacity-100">→</span>
                </Link>
              </li>
            ))}
          </ul>
          <Reveal>
            <Link href="/neural-ai-governance" className="card group block rounded-[20px] border border-[rgba(255,255,255,.08)] p-6 sm:p-8 lg:p-10">
              <span className="text-[13px] text-[var(--ice)]">Neural AI Governance</span>
              <span className="mt-4 block text-[clamp(22px,1.9vw,30px)] font-semibold leading-tight text-white">Connect them. Govern them. Make them intelligent.</span>
              <span className="body-c mt-5 block text-[15px]">Existing systems keep running underneath; the intelligence layer connects to them instead of replacing them.</span>
              <span className="mt-8 inline-flex items-center gap-2 text-[14px] text-ink-2 group-hover:text-white">Explore the framework <span className="arrow">→</span></span>
            </Link>
          </Reveal>
        </div>
      </Section>

      <Section tight>
        <LogoStrip logos={CASE_LOGOS} label="Clients on this page" />
      </Section>

      <Related items={[
        { href: '/neural-ai-governance', label: 'Neural AI Governance', desc: 'The framework that connects these systems.' },
        { href: '/solutions/government', label: 'Government & public sector', desc: 'Where we work and what we build for departments.' },
        { href: '/insights', label: 'Insights', desc: 'Perspectives on AI in governance from our team.' },
      ]} />
      <CtaBand />
    </>
  );
}
