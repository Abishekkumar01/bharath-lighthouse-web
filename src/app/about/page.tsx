import type { Metadata } from 'next';
import { Btn, Cards, CLIENTS, CtaBand, Feature, LogoStrip, PageHero, PRESS, Quote, Related, Section, Stats, SubNav } from '@/components/page/Kit';
import { Reveal } from '@/components/page/Motion';
import Gallery from '@/components/gallery/Gallery';
import FanGallery from '@/components/gallery/FanGallery';
import Partners from '@/components/page/Partners';

export const metadata: Metadata = {
  title: 'About us',
  description: 'Bharath Lighthouse is a Bengaluru technology company building sovereign, custom and governed AI for government, public institutions and mission-critical systems.',
};

export default function Page() {
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Company' }, { label: 'About us' }]}
        eyebrow="Our story"
        title={<>We understand government before we <span className="grad-text">architect AI</span></>}
        lede="A Bengaluru technology company building sovereign, custom and governed AI for government, public institutions and mission-critical systems."
        image="/media/soudha.webp"
        frame="hero-shift-right"
        alt="A government building inside a glowing geodesic boundary"
      >
        <Btn href="/contact" light>Talk to us</Btn>
        <Btn href="/leadership">Meet the leadership</Btn>
      </PageHero>

      <SubNav items={[
        { id: 'who', label: 'Who we are' },
        { id: 'vision', label: 'Vision & mission' },
        { id: 'proven', label: 'Proven in government' },
        { id: 'gallery', label: 'In the field' },
        { id: 'recognition', label: 'Recognition' },
        { id: 'partners', label: 'Partners' },
      ]} />

      <Section id="who" n="01" eyebrow="Who we are" title="AI for real operational problems"
        intro={<>
          <p>Bharath Light House Software Solutions Pvt. Ltd. is a Bengaluru-based, DPIIT-recognised technology company building AI and digital platforms for government. Our work covers data integration, small language models, conversational and voice AI, decision intelligence and sovereign AI infrastructure.</p>
          <p className="mt-4">We do not build AI to demo it. We build it for problems departments have to solve every day.</p>
        </>}>
        <Stats items={[
          { v: '100+', l: 'Government departments served, across AI and other projects' },
          { v: '250+', l: 'AI experts across our teams and network' },
          { v: '18+', l: 'Years of founder experience in e-governance and government IT' },
          { v: 'ISO', l: 'ISO/IEC 27001:2022 certified for information security management' },
        ]} />
      </Section>

      <Section id="vision" n="02" tone="light" eyebrow="Vision & mission" title="From fragmented systems to governed intelligence"
        intro="Government already runs on software. What it needs now is intelligence it can trust: built on its own data, aligned to its own rules, and kept under its own control.">
        <Cards cols={2} items={[
          { n: 'Mission', title: 'Secure, sovereign, context-aware', body: 'Our mission is to help governments move from fragmented software systems to secure, sovereign, context-aware administrative intelligence.' },
          { n: 'Vision', title: 'One State Intelligence Brain', body: 'Our vision is to build intelligence one department at a time, then connect the departments into a single State Intelligence Brain.' },
        ]} />
      </Section>
      <Section tight tone="lift"><Quote by="Our vision">One government. Many departments. One governed intelligence.</Quote></Section>

      <Section id="proven" n="03" eyebrow="Proven in government" title="Built alongside the departments that use it"
        intro="Our experience comes from running large, mission-critical systems for government.">
        <Feature image="/media/gallery/summit-hosts.webp" alt="Hosts and speakers of the Neural AI Governance Summit 2025, hosted by Bharath Lighthouse" eyebrow="Our leadership" title="Statewide platforms and COVID war rooms">
          <p>Our leadership has delivered two statewide e-governance projects in Karnataka. An ERP platform built under our founder was inaugurated by the Chief Minister in 2014.</p>
          <p>When COVID-19 struck, our founder set up a war room that kept fruit and vegetables reaching more than 900 Bengaluru apartments, with HOPCOMS and the Department of Horticulture. In the second wave he stood up a crematorium-management war room for BBMP in under 48 hours.</p>
          <p>Today we work with the Government of Karnataka, BESCOM, the Governments of Meghalaya and Goa, BEL and ITI.</p>
          <p>Neural AI Governance was conceived by our founder, Mohan Kumar K R, who has spent more than 18 years on large-scale e-governance programmes. His aim is governance that is transparent, accountable and centred on citizens, with data and AI as the means.</p>
        </Feature>
        <div className="mt-14"><LogoStrip logos={CLIENTS} label="Trusted across government and public institutions" /></div>
      </Section>

      <Gallery n="04" />

      <Section id="recognition" n="05" eyebrow="Recognition" title="Recognition, earned in the field"
        intro="Honours from the institutions we serve and the communities we work with, and an information security management system independently certified to ISO/IEC 27001:2022.">
        <FanGallery ids={['press-south-india-times', 'rec-raj-bhavan-goa', 'rec-buddha-peace-award', 'rec-peenya', 'campus-certificate']} />
        <Reveal className="mt-12 lg:mt-14">
          <div className="cert-band ln" style={{ ['--i' as string]: 0 }}>
            <div className="cert-id">
              <span className="cert-seal" aria-hidden>
                <svg viewBox="0 0 48 48" fill="none"><path d="M24 4.5 39 10v12.2c0 9.6-6.3 17.6-15 20.8-8.7-3.2-15-11.2-15-20.8V10l15-5.5Z" /><path d="m17.2 24.2 4.8 4.8 9.2-9.6" /></svg>
              </span>
              <div>
                <p className="hud">Security you can verify</p>
                <p className="cert-name mt-1.5">ISO/IEC 27001:2022</p>
                <p className="cert-sub">Certified information security management system</p>
              </div>
            </div>
            <ul className="cert-scope" aria-label="Scope of certification">
              {['Full-lifecycle software development', 'Enterprise data solutions', 'Specialised engineering services', 'Technical consulting', 'IT professional services'].map((x) => (
                <li key={x} className="cert-chip"><i aria-hidden />{x}</li>
              ))}
            </ul>
          </div>
        </Reveal>
        <div className="mt-10 lg:mt-12"><LogoStrip logos={PRESS} label="As featured in" /></div>
      </Section>

      <Section id="partners" n="06" tone="lift" eyebrow="Partners & ecosystem" title="Who we build with"
        intro="We work with institutions that share our view of AI in government: sovereign, accountable and built for the long term.">
        <Partners items={[
          { name: 'STPI', mark: 'ST', kind: 'MoU', body: 'A signed Memorandum of Understanding with Software Technology Parks of India to collaborate on Neural AI Governance.', href: '/infrastructure#stpi', cta: 'See the partnership' },
          { name: 'Ziroh Labs', mark: 'ZL', kind: 'Technology partner', body: 'Partnership on Kompact AI, Ziroh Labs’ CPU-first runtime that runs AI models on standard servers.', href: '/infrastructure#cpu-first', cta: 'See CPU-first inference' },
          { name: 'Vivekananda Institute of Technology', mark: 'VK', kind: 'MoU', body: 'A Centre of Excellence for applied AI and Neural AI Governance, built with VKIT.', href: '/centre-of-excellence', cta: 'Visit the Centre' },
          { name: 'Alliance University', mark: 'AU', kind: 'Talent', body: 'Developing young AI talent through internships on real government use cases.' },
        ]} />
      </Section>

      <Related items={[
        { href: '/leadership', label: 'Leadership', desc: 'The people behind Bharath Lighthouse.' },
        { href: '/neural-ai-governance', label: 'Neural AI Governance', desc: 'The framework, from data to decisions.' },
        { href: '/careers', label: 'Careers', desc: 'Build sovereign AI with us.' },
      ]} />
      <CtaBand />
    </>
  );
}
