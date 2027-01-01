import type { Metadata } from 'next';
import { Cards, Related, Section, Stats, SubNav } from '@/components/page/Kit';
import { CloudCta, CloudHero, Ladder, Trust } from '@/components/cloud/Blocks';
import Catalogue from '@/components/cloud/Catalogue';
import Compute from '@/components/cloud/Compute';
import Estimator from '@/components/cloud/Estimator';
import Faq from '@/components/cloud/Faq';
import HowStory from '@/components/cloud/HowStory';
import { Live } from '@/components/page/Motion';
import { PhRail } from '@/components/story/pages/Phone';

export const metadata: Metadata = {
  title: 'AI Cloud',
  description: 'Rent model-training boilerplates and GPU or CPU compute in India, pay as you go. Train, evaluate and deploy, and keep your data and your model.',
};

export default function Page() {
  return (
    <>
      <CloudHero />

      <SubNav items={[
        { id: 'problem', label: 'Why AI Cloud' },
        { id: 'boilerplates', label: 'Boilerplates' },
        { id: 'compute', label: 'Compute' },
        { id: 'how', label: 'How it works' },
        { id: 'estimate', label: 'Estimate' },
        { id: 'plans', label: 'Plans' },
        { id: 'trust', label: 'Trust' },
        { id: 'faq', label: 'FAQ' },
      ]} />

      <Section tight tone="lift" className="cl-stats ph-tiles">
        <Stats items={[
          { v: '10', l: 'Model-training boilerplates, from language models to voice' },
          { v: 'Hourly', l: 'Pay as you go: compute is billed only while it runs' },
          { v: 'GPU + CPU', l: 'Train on GPUs, serve on standard CPUs with Kompact AI' },
          { v: 'ISO', l: 'ISO/IEC 27001:2022 certified for information security' },
        ]} />
      </Section>

      <Section id="problem" n="01" tone="lift" eyebrow="Why AI Cloud" title="You have the data. Training is the hard part."
        intro="AI projects rarely stall for lack of ideas. They stall on hardware, on setup and on rules about where data may go. AI Cloud handles all three.">
        <PhRail><Cards cols={4} items={[
          { title: 'Scarce GPUs', tag: 'Capacity', body: 'Training hardware is hard to find and slow to buy. Projects wait months before the first experiment runs.' },
          { title: 'Weeks of setup', tag: 'Time', body: 'Drivers, frameworks, data pipelines and test scripts get rebuilt from scratch for every new model.' },
          { title: 'Data that must stay', tag: 'Sovereignty', body: 'Citizen and department records cannot go to AI services abroad, which rules out most ready-made tools.' },
          { title: 'Bills you cannot plan', tag: 'Cost', body: 'Bought hardware sits idle between runs, and open-ended cloud bills make finance teams nervous.' },
        ]} /></PhRail>
      </Section>

      <Section id="boilerplates" n="02" eyebrow="Boilerplates" title="Start from a working recipe, not a blank screen"
        intro="Each boilerplate is a tested starting point: code, a data recipe, training settings, an evaluation suite and a deploy script. Choose one, point it at your data and rent the compute to run it.">
        <Live className="cl-live"><Catalogue /></Live>
      </Section>

      <Section id="compute" n="03" eyebrow="Compute on demand" title="GPUs when you train. CPUs when you serve."
        intro="Rent capacity by the hour, from a single accelerator to a dedicated cluster. For serving, Kompact AI from our partner Ziroh Labs runs models on standard CPU servers, so you depend less on scarce GPUs.">
        <Live className="cl-live"><Compute /></Live>
      </Section>

      <HowStory />

      <Section id="estimate" n="05" eyebrow="Estimate a run" title="See the hours before you spend them"
        intro="Pay as you go means no upfront hardware. Size a run here, and we will price it in rupees with your quote.">
        <Live className="cl-live"><Estimator /></Live>
      </Section>

      <Section id="plans" n="06" eyebrow="Ways to engage" title="Start small. Scale when it works.">
        <Ladder />
      </Section>

      <Section id="trust" n="07" tone="light" eyebrow="Trust" title="What protects every run"
        intro="The same rules that protect government data protect every run on AI Cloud: who can see what, where it lives, and what is logged.">
        <Trust />
      </Section>

      <Section id="faq" n="08" tone="lift" eyebrow="Questions" title="Questions before you sign"
        intro="What your procurement, security and finance teams will ask, answered plainly.">
        <Live className="cl-live"><Faq /></Live>
      </Section>

      <CloudCta />

      <Related items={[
        { href: '/infrastructure', label: 'Infrastructure', desc: 'The sovereign compute behind AI Cloud, layer by layer' },
        { href: '/platform/sovereign-ai', label: 'Sovereign AI Stack', desc: 'Language models that run on infrastructure you control' },
        { href: '/centre-of-excellence', label: 'Centre of Excellence', desc: 'Learn, build and deploy AI with industry and academia' },
      ]} />
    </>
  );
}
