import type { Metadata } from 'next';
import { Btn, Cards, PageHero, Quote, Related, Section } from '@/components/page/Kit';
import { Reveal } from '@/components/page/Motion';
import { CONTACT } from '@/content/site';
import { PathChips } from '@/components/story/pages/Bits';

export const metadata: Metadata = {
  title: 'Careers',
  description: 'Build sovereign AI for India’s public institutions. Real problems, not demos.',
};

const MAILTO = `mailto:${CONTACT.email}?subject=${encodeURIComponent('Careers')}`;

export default function Page() {
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Company', href: '/about' }, { label: 'Careers' }]}
        eyebrow="Careers"
        title={<>Build sovereign AI for <span className="grad-text">India’s institutions</span></>}
        lede="We do not build AI for demonstration. We build it for real operational problems, inside government, with the people who use it every day."
        aside={
          <figure className="overflow-hidden rounded-[20px] border border-[rgba(255,255,255,.1)] bg-[#0b0f16]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/gallery/campus-review.webp" width={1280} height={720} alt="Students walking a jury through what they built at KrupaNuspark 2025" className="block h-auto w-full" />
            <figcaption className="px-5 py-4 text-[13px] text-ink-2">Reviewing student innovations at KrupaNuspark 2025, Bengaluru</figcaption>
          </figure>
        }
      >
        <a href={MAILTO} className="btn-cham light"><span className="px" />Write to us</a>
        <Btn href="/centre-of-excellence">Internships</Btn>
      </PageHero>

      <Section id="why" n="01" tone="light" eyebrow="Why build with us" title="Work that ends up in real hands"
        intro="We build systems that help officers find files, draft notes and make decisions. The standard is simple: it has to be accurate, explainable and secure, every time.">
        <Cards cols={3} items={[
          { title: 'Real problems, not demos', body: 'Every project starts from a department’s actual work: its files, its rules and the time its officers lose.' },
          { title: 'Sovereign by default', body: 'You will build systems that run inside government-controlled infrastructure in India, with nothing leaving the boundary.' },
          { title: 'Learn government from the inside', body: 'Work alongside people who have delivered statewide platforms and understand how government actually runs.' },
        ]} />
      </Section>

      <Section id="areas" n="02" eyebrow="The work" title="Areas we work in"
        intro="We do not list fixed openings here. These are the areas our teams work in. If your skills fit, tell us what you would like to build.">
        <Cards cols={3} items={[
          { title: 'Applied AI engineering', body: 'Department-specific small language models, retrieval with references, drafting and evaluation.' },
          { title: 'Voice & language', body: 'Full-duplex conversation in English and Kannada, including code-mixed speech.' },
          { title: 'Data platforms', body: 'Integration, cleaning and governance that turn scattered records into one trusted source.' },
          { title: 'Infrastructure', body: 'Deploying, serving and monitoring AI inside sovereign, government-controlled environments.' },
          { title: 'Security & governance', body: 'Access control, audit trails and privacy by design for every request.' },
          { title: 'Government & domain consulting', body: 'Understanding Acts, rules, workflows and delegation of powers before the first line of design.' },
        ]} />
      </Section>

      <Section id="internships" n="03" eyebrow="Internships" title="Start at the Centre of Excellence"
        intro="Students can join through the VKIT × Bharath Lighthouse Centre of Excellence, working on real government and industry problems with faculty and industry mentors.">
        <Reveal className="careers-intern flex flex-wrap items-center justify-between gap-8 border border-[var(--line)] p-8 lg:p-12">
          <p className="ln max-w-[60ch] text-[17px] text-ink-2" style={{ ['--i' as string]: 0 }}>Six labs, a seven-step project path and a real chance to deploy what you build.</p>
          <div className="ln" style={{ ['--i' as string]: 1 }}><Btn href="/centre-of-excellence">About the Centre</Btn></div>
          <div className="ln w-full border-t border-[var(--line)] pt-10" style={{ ['--i' as string]: 2 }}>
            <PathChips stages={['Learn', 'Experiment', 'Build', 'Validate', 'Deploy']} />
          </div>
        </Reveal>
      </Section>

      <Section id="apply" n="04" tone="lift" eyebrow="Apply" title="Write to us">
        <Reveal className="careers-apply grid gap-px border border-[var(--line)] bg-[var(--line)] lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="ln bg-[var(--bg)] p-8 lg:p-12" style={{ ['--i' as string]: 0 }}>
            <p className="body-c text-[17px]">Send a short note about yourself, the work you have done and the area you want to work in, with a link to your portfolio or code. Use the subject line <span className="text-white">“Careers”</span>.</p>
          </div>
          <div className="ln flex flex-col justify-between gap-8 bg-[var(--bg)] p-8 lg:p-12" style={{ ['--i' as string]: 1 }}>
            <div>
              <p className="hud">Email</p>
              <a href={MAILTO} className="mt-3 block text-[clamp(18px,1.6vw,24px)] font-medium text-white hover:text-[var(--ice)]">{CONTACT.email}</a>
            </div>
            <a href={MAILTO} className="btn-cham light self-start"><span className="px" />Write to us</a>
          </div>
        </Reveal>
        <div className="mt-14"><Quote by="Bharath Lighthouse">We understand government before we architect AI.</Quote></div>
      </Section>

      <Related items={[
        { href: '/about', label: 'About us', desc: 'Who we are and why we build for government.' },
        { href: '/leadership', label: 'Leadership', desc: 'The people you would work with.' },
        { href: '/centre-of-excellence', label: 'Centre of Excellence', desc: 'From students to AI builders.' },
      ]} />
    </>
  );
}
