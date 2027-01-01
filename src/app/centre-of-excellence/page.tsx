import type { Metadata } from 'next';
import { Btn, Cards, CtaBand, PageHero, Related, Section, SubNav } from '@/components/page/Kit';
import CoeCycle from '@/components/coe/CoeCycle';
import CoePath from '@/components/coe/CoePath';
import CoeFunnel from '@/components/coe/CoeFunnel';
import { PhFold, PhRail } from '@/components/story/pages/Phone';
import '@/styles/coe.css';

export const metadata: Metadata = {
  title: 'Centre of Excellence',
  description: 'The VKIT × Bharath Lighthouse Centre of Excellence for Applied AI and Neural AI Governance, where students build working AI systems on real government problems.',
};

const CYCLE = ['Learn', 'Experiment', 'Build', 'Validate', 'Deploy'];

/* The seven-step project path: a light draws it as the visitor scrolls (CoePath). */
const PATH: { title: string; body: string }[] = [
  { title: 'Problem statement', body: 'A real problem from government or industry.' },
  { title: 'Student team', body: 'A multidisciplinary team takes it on.' },
  { title: 'Faculty mentor', body: 'Academic guidance throughout.' },
  { title: 'Industry mentor', body: 'An engineer from Bharath Lighthouse.' },
  { title: 'Prototype', body: 'A working system, not a slide.' },
  { title: 'Validation', body: 'Technical, domain and impact review.' },
  { title: 'Deployment', body: 'A real opportunity in government or enterprise.' },
];

export default function Page() {
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Centre of Excellence' }]}
        eyebrow="VKIT × Bharath Lighthouse"
        title={<>From students to <span className="grad-text">AI builders</span></>}
        lede="The VKIT × Bharath Lighthouse Centre of Excellence for Applied AI and Neural AI Governance, where students build working AI systems on real government problems."
        aside={
          <figure className="coe-fig overflow-hidden rounded-[20px] border border-[rgba(255,255,255,.1)] bg-[#0b0f16]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/gallery/mou-vkit.webp" width={800} height={450} alt="Vivekananda Institute of Technology and Bharath Lighthouse teams at the signing of the Memorandum of Understanding" className="block h-auto w-full" />
            <figcaption className="px-5 py-4 text-[13px] text-ink-2">The Memorandum of Understanding with Vivekananda Institute of Technology</figcaption>
          </figure>
        }
      >
        <Btn href="/contact" light>Collaborate with us</Btn>
        <Btn href="#labs">Explore the labs</Btn>
      </PageHero>

      <SubNav items={[
        { id: 'partnership', label: 'Partnership' },
        { id: 'labs', label: 'Six labs' },
        { id: 'path', label: 'Project path' },
        { id: 'gains', label: 'Students & faculty' },
        { id: 'first-batch', label: 'First batch' },
      ]} />

      <Section id="partnership" n="01" tone="light" className="coe-sec" eyebrow="The partnership" title="Industry and academia, one Centre"
        intro="Vivekananda Institute of Technology and Bharath Lighthouse signed a Memorandum of Understanding on 2 November 2026 to build a Centre of Excellence for applied AI and Neural AI Governance.">
        <PhRail><Cards cols={3} items={[
          { n: 'VKIT', title: 'Talent & research', body: 'Students, faculty research and the academic home for the Centre.' },
          { n: 'Bharath Lighthouse', title: 'Government & industry experience', body: 'Real problem statements, industry mentors and the engineering practice behind sovereign AI.' },
          { n: 'Kompact AI', title: 'CPU-first infrastructure', body: 'Ziroh Labs’ Kompact AI brings CPU-first AI infrastructure for building, serving and monitoring models.' },
        ]} /></PhRail>
      </Section>

      <Section id="labs" n="02" className="coe-sec coe-labs" eyebrow="Six labs" title="A lab for every stage"
        intro="Six labs, each one stage on the way from learning a technology to deploying it in government or industry.">
        <PhFold><Cards cols={3} items={[
          { title: 'AI Learning Lab', body: 'Hands-on learning with current models, tools and methods.' },
          { title: 'Applied Research Lab', body: 'Faculty, students and Bharath Lighthouse engineers working on research together.' },
          { title: 'Government & Industry Problem Lab', body: 'Real problem statements from government departments and industry.' },
          { title: 'Prototype Lab', body: 'Turning ideas into working prototypes that can be tested and judged.' },
          { title: 'AI Infrastructure Lab', body: 'Deployment, serving and monitoring of AI systems.' },
          { title: 'Innovation & Showcase Hub', body: 'Where finished work is demonstrated to government, industry and peers.' },
        ]} /></PhFold>
        <div className="mt-10 grid items-center gap-8 lg:mt-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
          <div>
            <p className="hud hud-ink">The cycle</p>
            <h3 className="title-c mt-5 !text-[clamp(24px,2.2vw,36px)]">Learn. Experiment. Build. Validate. Deploy.</h3>
            <p className="body-c mt-5 max-w-[46ch] text-[16px]">Every lab hands its work to the next, and deployed work brings new problems back to the start.</p>
          </div>
          <CoeCycle stages={CYCLE} centre="One continuous cycle" />
        </div>
      </Section>

      <Section id="path" n="03" tone="lift" className="coe-lift" eyebrow="Project path" title="From problem statement to deployment"
        intro="Every project follows the same seven steps, so students learn each stage of building AI that holds up outside the classroom.">
        <CoePath items={PATH} />
        <p className="body-c mt-10 max-w-[62ch] text-[16px] lg:mt-12"><span className="text-white">A working system, reviewed and deployed.</span> Students graduate understanding how modern AI systems are designed, deployed, monitored and secured.</p>
      </Section>

      <Section id="gains" n="04" tight className="coe-sec coe-gains" eyebrow="Students & faculty" title="What each side gains">
        <PhRail><Cards cols={2} items={[
          { n: 'Students', title: 'A portfolio, not only certificates', body: 'Students work on government and enterprise-style problems, intern in professional AI development, learn from AI architects and domain experts, and leave with a portfolio of projects they can demonstrate.' },
          { n: 'Faculty', title: 'Applied research with real stakes', body: 'Faculty get applied research on real AI problem statements, joint project guidance with our engineers, and structured publication opportunities in AI, data and sovereign systems. Curriculum follows technologies in live use, and showcases, hackathons and conferences give the work visibility.' },
        ]} /></PhRail>
      </Section>

      <Section id="first-batch" n="05" tight className="coe-batch" eyebrow="The first batch" title="November 2026 selection drive"
        intro="The first selection drive combined an orientation seminar, an online technical assessment and interviews. An 11-member student council supports the Centre.">
        <CoeFunnel
          rows={[
            { v: 117, l: 'Students registered for the first selection drive' },
            { v: 59, l: 'Shortlisted and interviewed' },
            { v: 26, l: 'Selected for the first internship batch' },
          ]}
          aside={{ v: 11, l: 'Members of the student council' }}
        />
      </Section>

      <Related items={[
        { href: '/careers', label: 'Careers', desc: 'Build sovereign AI with us.' },
        { href: '/infrastructure', label: 'Infrastructure', desc: 'Sovereign compute and CPU-first inference.' },
        { href: '/about#partners', label: 'Partners', desc: 'The organisations we work with.' },
      ]} />
      <CtaBand title="Bring a real problem to the Centre" body="Every project at the Centre starts with a real problem statement from government or industry. Talk to us about collaborating." />
    </>
  );
}
