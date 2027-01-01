import type { Metadata } from 'next';
import { PageHero, Related, Section } from '@/components/page/Kit';
import { Reveal } from '@/components/page/Motion';
import ContactForm from '@/components/page/ContactForm';
import { CONTACT } from '@/content/site';
import { LocalTime } from '@/components/story/pages/Bits';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Talk to Bharath Lighthouse about sovereign AI for your department. Bengaluru · contact@bharathlighthouse.com',
};

const MAPS = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(CONTACT.mapQuery)}`;

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-[var(--line)] py-7 first:border-t-0 first:pt-0">
      <p className="hud">{label}</p>
      <div className="mt-3 text-[16px] leading-relaxed text-ink-2">{children}</div>
    </div>
  );
}

export default function Page() {
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Contact' }]}
        eyebrow="Talk to us"
        title={<>Start where it <span className="grad-text">matters most</span></>}
        lede="Tell us where your department loses the most time. We will come back to you with what governed AI can do there."
        image="/media/mark.webp"
        alt="The Bharath Lighthouse mark assembled from metallic points of light"
        position="center 30%"
        frame="hero-shift-right hero-drop"
      />

      <Section id="enquiry" n="01" tone="lift" eyebrow="Enquiry" title="Send us a message" tight>
        <div className="grid gap-px border border-[var(--line)] bg-[var(--line)] lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
          <Reveal className="contact-form bg-[var(--bg)] p-8 lg:p-12">
            <ContactForm />
          </Reveal>
          <Reveal delay={120} className="contact-info bg-[var(--bg)] p-8 lg:p-12">
            <Row label="Office">
              <div className="mb-4"><LocalTime /></div>
              <address className="not-italic">{CONTACT.address.map((l) => <span key={l} className="block">{l}</span>)}</address>
              <a href={MAPS} target="_blank" rel="noreferrer" className="hud mt-5 inline-flex items-center gap-2 text-[var(--ice)] hover:text-white">Open in Maps <span aria-hidden>↗</span></a>
            </Row>
            <Row label="Phone">
              <a href={CONTACT.phoneHref} className="block text-white hover:text-[var(--ice)]">{CONTACT.phone}</a>
              <a href={CONTACT.phone2Href} className="mt-1 block text-white hover:text-[var(--ice)]">{CONTACT.phone2}</a>
            </Row>
            <Row label="Email">
              <a href={`mailto:${CONTACT.email}`} className="text-white hover:text-[var(--ice)]">{CONTACT.email}</a>
            </Row>
            <Row label="Follow">
              <a href={CONTACT.youtube} target="_blank" rel="noreferrer" className="text-white hover:text-[var(--ice)]">YouTube ↗</a>
            </Row>
          </Reveal>
        </div>
      </Section>

      <Related items={[
        { href: '/neural-ai-governance', label: 'Neural AI Governance', desc: 'The framework, from data to decisions.' },
        { href: '/about', label: 'About us', desc: 'Who we are and why we build for government.' },
        { href: '/careers', label: 'Careers', desc: 'Build sovereign AI with us.' },
      ]} />
    </>
  );
}
