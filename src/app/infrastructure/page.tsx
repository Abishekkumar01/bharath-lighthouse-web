import type { Metadata } from 'next';
import { Btn, Cards, Feature, Note, PageHero, Quote, Related, Section, Stats, SubNav } from '@/components/page/Kit';
import Route, { type RouteBranch, type RouteNode } from '@/components/story/pages/Route';
import { ActBand, Ladder, VsTable, type Rung, type VsRow } from '@/components/story/pages/Buy';
import Link from 'next/link';
import SceneFeature from '@/components/scene3d/SceneFeature';
import { Facility3D } from '@/components/scene3d';
import { PhFold, PhRail } from '@/components/story/pages/Phone';

export const metadata: Metadata = {
  title: 'Infrastructure',
  description: 'Sovereign compute sized for statewide AI: GPU-class training and serving inside government-controlled infrastructure, CPU-first inference and quantum-safe protection.',
};

const STACK = [
  { tag: 'Layer 01', title: 'Sovereign hosting environment', parts: ['State facility', 'MeitY-empanelled facility', 'Government-controlled hosting boundary'] },
  { tag: 'Layer 02', title: 'GPU compute fabric', parts: ['Training cluster', 'Fine-tuning capacity', 'Inference & serving capacity', 'Container orchestration'] },
  { tag: 'Layer 03', title: 'Storage & data foundation', parts: ['High-performance storage', 'Document repository', 'Backup archive', 'Secure single source of truth'] },
  { tag: 'Layer 04', title: 'AI platform infrastructure', parts: ['Model registry', 'Retrieval index', 'Secure model serving', 'Monitoring & observability'] },
  { tag: 'Layer 05', title: 'Security & sovereignty controls', parts: ['Role-based access', 'Audit logs', 'Privacy by design', 'Data sovereignty', 'Human oversight'] },
  { tag: 'Layer 06', title: 'Quantum-safe protection', parts: ['Quantum-safe encryption', 'Quantum-safe key management', 'Secure server-to-server communication', 'Future-ready cryptography'] },
];

const GPUS = [
  { family: 'Hopper', name: 'NVIDIA H200', mem: '141 GB', memL: 'HBM3e memory', bw: '4.8 TB/s', bwL: 'Memory bandwidth' },
  { family: 'Blackwell Ultra', name: 'NVIDIA B300', mem: '288 GB', memL: 'HBM3e memory', bw: '8 TB/s', bwL: 'Memory bandwidth' },
];

/* The route: the six layers in order, drawn as one path a signal travels. */
const BODY: Record<string, string> = {
  hosting: 'State facilities, MeitY-empanelled facilities and STPI: government chooses where it runs. Data and models stay inside.',
  gpu: 'Training, fine-tuning and serving each get their own capacity, inside the government’s own hosting environment.',
  storage: 'Every document, dataset and backup is held here, as one secure source of truth.',
  platform: 'Models are registered, served securely and watched continuously.',
  security: 'Role-based access, audit logs, privacy by design and human oversight on every request.',
  quantum: 'Encryption and key protection designed to stay secure as computing changes.',
};
const AT: [string, number, number, RouteNode['label']][] = [
  ['hosting', 130, 330, 'top'],
  ['gpu', 330, 420, 'bottom'],
  ['storage', 540, 270, 'top'],
  ['platform', 750, 400, 'bottom'],
  ['security', 950, 260, 'top'],
  ['quantum', 1100, 370, 'bottom'],
];
const ROUTE: RouteNode[] = STACK.map((l, i) => ({ id: AT[i][0], x: AT[i][1], y: AT[i][2], label: AT[i][3], tag: l.tag, title: l.title, body: BODY[AT[i][0]], parts: AT[i][0] === 'gpu' ? undefined : l.parts }));
const BRANCHES: RouteBranch[] = [
  { from: 'gpu', node: { id: 'cpu', x: 410, y: 118, label: 'right', tag: 'Branch · CPU-first', title: 'CPU-first inference', body: 'Kompact AI with Ziroh Labs, on standard CPU servers' } },
  { from: 'hosting', node: { id: 'stpi', x: 196, y: 575, label: 'right', tag: 'Partner node', title: 'STPI', body: 'An MoU to collaborate on Neural AI Governance' } },
];

const VS: VsRow[] = [
  { label: 'Where data and models live', us: 'yes', usNote: 'Inside a government-controlled boundary in India', them: 'part', themNote: 'Wherever the provider runs them' },
  { label: 'A public path to the models', us: 'yes', usNote: 'None: models cannot be reached from outside', them: 'no', themNote: 'Reached over the public internet' },
  { label: 'Who can stop it', us: 'yes', usNote: 'The department: outbound control and a kill switch', them: 'no', themNote: 'The provider' },
  { label: 'Every request and response logged for audit', us: 'yes', usNote: 'Built into the stack', them: 'part', themNote: 'Depends on the service' },
  { label: 'Runs on existing CPU servers', us: 'yes', usNote: 'CPU-first with Kompact AI, where it fits', them: 'part', themNote: 'Usually tied to scarce GPUs' },
  { label: 'Existing systems keep running', us: 'yes', usNote: 'Connected, not replaced', them: 'part', themNote: 'Data often has to move out first' },
  { label: 'Models trained on department data', us: 'yes', usNote: 'Stay with the department', them: 'part', themNote: 'Subject to the provider’s terms' },
];

const RUNGS: Rung[] = [
  { tag: '01 · Start', title: 'Prove it on real work', body: 'Three to five high-impact use cases inside the government’s hosting environment, measured against clear outcomes.', points: ['CPU-first inference where it fits', 'Existing servers where possible', 'Security controls from day one'] },
  { tag: '02 · Scale', title: 'Dedicated GPU capacity', body: 'Separate training, fine-tuning and serving capacity, provisioned inside the government’s own hosting environment and sized to the programme.', points: ['Blackwell Ultra-class designs', 'Model registry and monitoring', 'Backup and disaster recovery'] },
  { tag: '03 · Run', title: 'Reusable State building blocks', body: 'Proven components become shared services across departments: one data layer, reusable AI services and departmental solutions.', points: ['Federated across departments', 'Quantum-safe protection', 'Audited end to end'] },
];

const gpuSlot = (
  <div>
    <div className="gpu-tiles">
      {GPUS.map((g) => (
        <div key={g.name} className="gpu-tile">
          <p className="hud hud-ink !text-[10.5px] lg:!text-[9.5px]">{g.family}</p>
          <p className="gpu-name">{g.name}</p>
          <div className="gpu-specs">
            <div><p className="gpu-v">{g.mem}</p><p className="gpu-l">{g.memL}</p></div>
            <div><p className="gpu-v">{g.bw}</p><p className="gpu-l">{g.bwL}</p></div>
          </div>
        </div>
      ))}
    </div>
    <p className="hud mt-2.5 !text-[10.5px]">Manufacturer specifications, per accelerator</p>
  </div>
);

export default function Page() {
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Infrastructure' }]}
        eyebrow="Sovereign compute"
        title={<>Sovereign compute, sized for <span className="grad-text">statewide AI</span></>}
        lede="GPU-class training and serving inside government-controlled infrastructure, with CPU-first inference to keep running costs down."
        image="/media/hall.webp"
        alt="A long aisle of illuminated GPU racks behind glass containment"
      >
        <Btn href="/contact" light>Talk to us</Btn>
        <Btn href="#route">Follow the route</Btn>
      </PageHero>

      <SubNav items={[
        { id: 'route', label: 'The route' },
        { id: 'hosting', label: 'Hosting' },
        { id: 'gpu', label: 'GPU fabric' },
        { id: 'cpu-first', label: 'CPU-first' },
        { id: 'quantum-safe', label: 'Quantum-safe' },
        { id: 'compare', label: 'Compared' },
        { id: 'stpi', label: 'STPI' },
        { id: 'engage', label: 'Engagement' },
      ]} />

      <Route
        id="route" n="01" eyebrow="The route"
        title="Six layers, from hosting to cryptography"
        intro="Follow a request through every layer of the stack. Each one can be sized, secured and audited on its own."
        image="/media/hall.webp" imagePosition="center 45%"
        boundary="Sovereign boundary · Government-controlled · India"
        nodes={ROUTE} branches={BRANCHES} slots={{ gpu: gpuSlot }}
        scene={<Facility3D titles={STACK.map((l) => l.title)} className="s3-fill s3-feather" />}
        finale={{ tag: 'Inside the boundary', title: 'Every model, document and log stays inside', body: 'We architect, deploy and manage the AI stack. The hosting environment stays under government control.' }}
        vh={560}
      />

      <Section id="hosting" n="02" tone="light" eyebrow="Sovereign hosting" title="Hosted only where government decides"
        intro="Neural AI Governance runs only in government-controlled environments in India, such as State and MeitY-empanelled facilities and STPI. Data and models never leave. Government keeps control of the hosting; we build and run the AI stack inside it.">
        <PhRail><Cards cols={3} items={[
          { title: 'Sovereign hosting', body: 'Every model, document and log stays inside a government-controlled boundary in India.' },
          { title: 'GPU-ready AI stack', body: 'Dedicated capacity for training, fine-tuning and serving department models.' },
          { title: 'Quantum-safe security', body: 'Encryption and key protection built to resist attacks from future quantum computers.' },
        ]} /></PhRail>
      </Section>

      <Section id="gpu" n="03" eyebrow="GPU compute fabric" title="Dedicated capacity for department models"
        intro="Capacity is sized to each programme and provisioned inside the government’s own hosting environment.">
        <SceneFeature scene="rack" eyebrow="Accelerators" title="Hopper and Blackwell Ultra-class accelerators">
          <p>Our designs specify NVIDIA Hopper and Blackwell Ultra-class accelerators, with separate training, fine-tuning and serving capacity.</p>
          <p>Around them sit high-performance storage, a secure document repository, a model registry, monitoring, backup and disaster recovery, and a high-speed network.</p>
        </SceneFeature>
        <Note>H200 and B300 figures on the route above are manufacturer specifications per accelerator. Accelerators are provided within the government’s hosting environment.</Note>
      </Section>

      <Section id="cpu-first" n="04" className="ph-stats" eyebrow="CPU-first inference" title="Models that run on standard CPU servers"
        intro="Through our partnership with Ziroh Labs, suitable models also run on standard CPU servers using Kompact AI, with no compression and, by the vendor’s account, no loss of accuracy. That means existing hardware, fewer scarce GPUs, less power, and deployment on-premise, in the cloud or at the edge.">
        <Stats items={[
          { v: '≈ ⅓', l: 'Of conventional AI infrastructure cost, with CPU-first inference', tag: 'Target · Bharath Lighthouse estimate' },
          { v: 'Up to 50%', l: 'Lower infrastructure costs with no loss in model performance', tag: 'Vendor claim · Ziroh Labs' },
          { v: '927 vs 391', l: 'Output tokens per second: Kompact AI on Intel Xeon vs NVIDIA H100, on the Qwen 2.5 1.5B model', tag: 'Vendor benchmark · Ziroh Labs' },
        ]} />
        <Note>Kompact AI is a Ziroh Labs product; Bharath Lighthouse is a partner. Cost and speed figures are reported by the vendor or are programme targets, not independent measurements.</Note>
        <div className="mt-14"><Quote>Make AI affordable enough to scale across government.</Quote></div>
      </Section>

      <Section id="quantum-safe" n="05" eyebrow="Quantum-safe protection" title="Systems built today stay secure tomorrow"
        intro="As quantum computing matures, today’s cryptography may become vulnerable. The infrastructure adds quantum-safe protection alongside the controls every government system needs.">
        <PhFold><Cards cols={4} items={[
          { title: 'Quantum-safe encryption', body: 'Data at rest and in transit protected with encryption designed for the quantum era.' },
          { title: 'Quantum-safe keys', body: 'Key management and protection built to resist future attacks.' },
          { title: 'Secure communication', body: 'Protected communication between every server inside the boundary.' },
          { title: 'Controls & oversight', body: 'Access by role, a log of every request, privacy by design and a person in the loop.' },
        ]} /></PhFold>
      </Section>

      <Section id="compare" n="06" eyebrow="Compared" title="Sovereign stack vs the usual way"
        intro="The same models can be bought as a public service or run inside a boundary the government controls. The difference shows up in who holds the data, the keys and the off switch.">
        <VsTable us="Sovereign stack" them="The usual way" rows={VS} foot="The usual way: AI consumed as a public service outside the department’s boundary. A general comparison, not a statement about any named provider." />
      </Section>

      <Section id="stpi" n="07" tone="lift" className="ph-duo" eyebrow="Partnership" title="A partnership with STPI"
        intro="Bharath Lighthouse and Software Technology Parks of India have signed a Memorandum of Understanding to collaborate on Neural AI Governance.">
        <Cards cols={4} items={[
          { title: 'Collaborate', body: 'On sovereign, secure AI solutions for government.' },
          { title: 'Draw on', body: 'STPI’s infrastructure and reach across India.' },
          { title: 'Enable', body: 'Research, innovation and talent development in AI for public good.' },
          { title: 'Accelerate', body: 'Deployment of departmental and statewide use cases.' },
        ]} />
      </Section>

      <Section id="engage" n="08" eyebrow="Engagement" title="Start small. Scale on proof."
        intro="Capacity grows with the programme: first a measured demonstration, then dedicated capacity, then shared building blocks across the State.">
        <Ladder rungs={RUNGS} aside={
          <Link href="/ai-cloud" className="ld-aside group">
            <span className="hud hud-ink">AI Cloud</span>
            <span className="text-[15px] text-ink-2">Looking for model-training boilerplates and compute on a pay-as-you-go basis?</span>
            <span className="arrow text-[var(--ice)]">See AI Cloud →</span>
          </Link>
        } />
      </Section>

      <Related items={[
        { href: '/platform/sovereign-ai', label: 'Sovereign AI Stack', desc: 'Department models that never leave your boundary.' },
        { href: '/neural-ai-governance', label: 'Neural AI Governance', desc: 'The framework that runs on this foundation.' },
        { href: '/centre-of-excellence', label: 'Centre of Excellence', desc: 'Where the next builders learn on real problems.' },
      ]} />
      <ActBand fact="Blackwell Ultra-class designs · CPU-first where it fits" title="Size sovereign compute for your programme" body="Tell us the departments and use cases you plan to start with. We will map the capacity, controls and hosting they need." label="Request a capacity plan" />
    </>
  );
}
