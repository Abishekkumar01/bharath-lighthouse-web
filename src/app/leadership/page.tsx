import type { Metadata } from 'next';
import { CtaBand, PageHero, Related, Section } from '@/components/page/Kit';
import { Reveal } from '@/components/page/Motion';
import { Drift } from '@/components/story/pages/Bits';

export const metadata: Metadata = {
  title: 'Leadership',
  description: 'The people behind Bharath Lighthouse: founders, advisers and leaders with decades of experience in government technology, engineering, finance and brand.',
};

type Person = { name: string; role: string; photo: string; bio: string[]; linkedin?: string };

const FOUNDER: Person = {
  name: 'Mohan Kumar K R',
  role: 'Founder & CEO',
  photo: '/media/leadership/Mohan-Kumar.jpg',
  linkedin: 'https://www.linkedin.com/in/mohan-kumar-k-r-1a934219/',
  bio: [
    'Mohan Kumar K R conceived Neural AI Governance. He began his career in 2008 and was serving more than 15 clients by the time he graduated in computer science from Vivekananda Institute of Technology in 2009. He has since delivered two statewide e-governance projects in Karnataka. An ERP platform built under his leadership was inaugurated by the Chief Minister in 2014.',
    'During COVID-19 he set up a war room that kept more than 900 Bengaluru apartments supplied with fruit and vegetables, and later a crematorium-management war room for BBMP, stood up in under 48 hours.',
    'He leads business development, strategy and innovation at Bharath Lighthouse. His aim is governance that is transparent, accountable and centred on citizens, built on data and AI.',
  ],
};

const TEAM: Person[] = [
  {
    name: 'Deepthi Ganugapenta',
    role: 'Co-founder',
    photo: '/media/leadership/Deepthi-Ganugapenta.jpg',
    linkedin: 'https://www.linkedin.com/in/gdeepthi/',
    bio: ['More than 14 years in IT services, specialising in technology risk consulting. She holds two master’s degrees, has launched several start-ups and serves as CEO of a technology company. Her strength is running complex projects and shaping solutions to each client.'],
  },
  {
    name: 'Venkateswara Reddy G',
    role: 'Advisory Board',
    photo: '/media/leadership/Venkateswara-Reddy-G.jpg',
    bio: ['An engineering leader with 21 years in consulting, project management and operations. He has led mega capital projects for Saudi Aramco, Saipem, Eni and Total, and is a published author and patent co-inventor. He holds a Bachelor’s degree in Engineering from Sardar Vallabhbhai National Institute of Technology, Surat.'],
  },
  {
    name: 'Prashant',
    role: 'Chief Financial Officer',
    photo: '/media/leadership/Prashant.jpg',
    bio: ['Twelve years in finance and taxation, including representing departments in revenue and tax matters. He previously worked with trusts including the Azim Premji Foundation, and specialises in cash flow, financial planning and financial analysis.'],
  },
  {
    name: 'Kumarswamy',
    role: 'Advisory Board',
    photo: '/media/leadership/Kumarswamy.jpg',
    linkedin: 'https://www.linkedin.com/in/kumara-swamy-bab89316/',
    bio: ['A retired Assistant Manager (Technical) at KEONICS, with long experience delivering large government projects, including Mahithi Sindhu (2007), ICT Phase-III (2009) and IEMS for the Excise Department of Bihar (2016). After retiring he ran LED street-lighting projects in Calicut and Firozpur under the ESCO (PPP) model.'],
  },
  {
    name: 'Sandeep Nandlal',
    role: 'Chief Brand Officer',
    photo: '/media/leadership/Sandeep-Nandlal.jpg',
    bio: ['Twenty-seven years in luxury branding, AI-driven design and strategic consulting. He leads the Bharath Lighthouse brand. Earlier he led award-winning hospitality branding at Jade Hospitainment, drove luxury real-estate sales in Dubai, and founded XoDeep and AST Machines Pvt Ltd.'],
  },
];

function LinkedIn({ href, name }: { href: string; name: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" aria-label={`${name} on LinkedIn`} className="lead-li hud inline-flex items-center gap-2 text-ink-2 transition-colors hover:text-white">
      LinkedIn <span aria-hidden>↗</span>
    </a>
  );
}

export default function Page() {
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Company', href: '/about' }, { label: 'Leadership' }]}
        eyebrow="Leadership"
        title={<>The people behind <span className="grad-text">Bharath Lighthouse</span></>}
        lede="Founders and advisers who have spent their careers inside government technology, engineering, finance and brand."
        aside={
          <figure className="mx-auto max-w-[360px] overflow-hidden rounded-[20px] border border-[rgba(255,255,255,.1)] bg-[#0b0f16]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/gallery/summit-keynote.webp" width={800} height={1200} alt="Founder and CEO Mohan Kumar K R presenting Neural AI Governance on stage" className="block aspect-[4/5] h-auto w-full object-cover object-top" />
            <figcaption className="px-5 py-4 text-[13px] text-ink-2">Mohan Kumar K R presents Neural AI Governance, March 2025</figcaption>
          </figure>
        }
      />

      <Section id="founder" n="01" eyebrow="Founder" title="Conceived Neural AI Governance">
        <Reveal className="lead-founder group grid gap-px border border-[var(--line)] bg-[var(--line)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="lead-founder-photo ln relative aspect-[535/551] overflow-hidden bg-[var(--bg-2)]" style={{ ['--i' as string]: 0 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <Drift amount={34}><img src={FOUNDER.photo} alt={FOUNDER.name} className="portrait h-full w-full object-cover" /></Drift>
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_55%,rgba(4,5,7,.7))]" />
          </div>
          <div className="ln flex flex-col justify-between gap-10 bg-[var(--bg)] p-8 lg:p-14" style={{ ['--i' as string]: 1 }}>
            <div>
              <p className="hud hud-ink">{FOUNDER.role}</p>
              <h3 className="title-xl mt-6 !text-[clamp(32px,3.2vw,52px)]">{FOUNDER.name}</h3>
              <div className="body-c mt-8 grid gap-4 text-[16px] lg:text-[17px]">{FOUNDER.bio.map((p) => <p key={p}>{p}</p>)}</div>
            </div>
            <div className="lead-founder-foot flex items-center justify-between border-t border-[var(--line)] pt-6">
              <span className="hud">18+ years · e-governance and digital transformation</span>
              {FOUNDER.linkedin && <LinkedIn href={FOUNDER.linkedin} name={FOUNDER.name} />}
            </div>
          </div>
        </Reveal>
      </Section>

      <Section id="team" n="02" tone="lift" eyebrow="Leadership & advisory board" title="Experience across sectors" tight>
        <div className="lead-team grid gap-px border border-[var(--line)] bg-[var(--line)] md:grid-cols-2 xl:grid-cols-3">
          {TEAM.map((p, i) => (
            <Reveal as="article" key={p.name} delay={(i % 3) * 80} className="card group flex flex-col">
              <div className="lead-photo relative aspect-[535/551] overflow-hidden bg-[var(--bg-2)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <Drift amount={24}><img src={p.photo} alt={p.name} loading="lazy" className="portrait h-full w-full object-cover" /></Drift>
                <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_50%,rgba(4,5,7,.85))]" />
                <div className="on-photo absolute bottom-0 left-0 right-0 p-7">
                  <p className="hud hud-ink">{p.role}</p>
                  <h3 className="mt-2 text-[22px] font-semibold uppercase tracking-[0.02em] text-white">{p.name}</h3>
                </div>
              </div>
              <div className="flex flex-1 flex-col justify-between gap-6 p-7 lg:p-8">
                <div className="body-c text-[15px]">{p.bio.map((b) => <p key={b}>{b}</p>)}</div>
                {p.linkedin && <div><LinkedIn href={p.linkedin} name={p.name} /></div>}
              </div>
            </Reveal>
          ))}
        </div>
      </Section>

      <Related items={[
        { href: '/about', label: 'About us', desc: 'Who we are and why we build for government.' },
        { href: '/careers', label: 'Careers', desc: 'Build sovereign AI with us.' },
        { href: '/neural-ai-governance', label: 'Neural AI Governance', desc: 'The framework our founder conceived.' },
      ]} />
      <CtaBand />
    </>
  );
}
