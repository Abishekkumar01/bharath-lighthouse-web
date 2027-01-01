import type { Metadata } from 'next';
import Link from 'next/link';
import { Cards, CtaBand, Eyebrow, Faq, Related, Section, SubNav } from '@/components/page/Kit';
import AirGapStage from '@/components/airgap/AirGapStage';
import AirGapJourney from '@/components/airgap/AirGapJourney';
import { CardRail, FocusList } from '@/components/airgap/AirGapMobile';
import '@/styles/airgap.css';

export const metadata: Metadata = {
  title: 'Air-gapped AI',
  description: 'How Bharath Lighthouse runs sovereign AI behind an air gap: no public path to the models, outbound traffic blocked unless explicitly allowed, and a kill switch the department holds.',
};

export default function Page() {
  return (
    <>
      <section className="ag-hero">
        <div className="ag-head">
          <div>
            <nav aria-label="Breadcrumb" className="kit-crumbs flex flex-wrap items-center gap-2">
              <Link href="/">Home</Link>
              <span className="flex items-center gap-2"><span className="kc-sep" aria-hidden>/</span><span className="kc-here">Air-gapped AI</span></span>
            </nav>
            <Eyebrow className="mt-6">Air-gapped by design</Eyebrow>
            <h1>Sovereign AI behind an <span className="grad-text">air gap</span></h1>
          </div>
          <div className="ag-say">
            <p className="lede"><strong>Air-gapped</strong> means the systems that run the AI are not connected to the public internet. There is no bridge to cross, so the models, the records and the logs stay inside a boundary the government controls.</p>
            <p className="ag-how"><i aria-hidden />Send a request from outside, use the kill switch, or drag to look around.</p>
          </div>
        </div>
        <AirGapStage />
      </section>

      <SubNav items={[
        { id: 'meaning', label: 'What it means' },
        { id: 'inside', label: 'What stays inside' },
        { id: 'controls', label: 'Controls' },
        { id: 'questions', label: 'Questions' },
      ]} />

      <Section id="meaning" n="01" tone="lift" eyebrow="What it means" title="One question, two journeys"
        intro="Follow the same question through a public AI service and through an air-gapped deployment. In one it leaves the building; in the other it never crosses the boundary.">
        <AirGapJourney />
      </Section>

      <Section id="inside" n="02" eyebrow="What stays inside" title="Models, data and logs, inside one boundary"
        intro="Everything the service needs to do its work is hosted only where government decides. Nothing has to be sent out for an answer to come back.">
        <CardRail label="what stays inside">
          <Cards cols={4} items={[
            { n: '01', title: 'The models', body: 'Department models are trained and served on infrastructure your government controls in India. No third-party AI service sits in the serving path.' },
            { n: '02', title: 'The knowledge', body: 'The Acts, rules, orders and records the models answer from stay where they are. No data leaves the sovereign boundary.' },
            { n: '03', title: 'The logs', body: 'Every request and response is recorded in an audit log the department holds, so each answer can be traced and defended.' },
            { n: '04', title: 'The keys', body: 'You own the model and you hold the keys. Encryption and key protection are quantum-safe.' },
          ]} />
        </CardRail>
      </Section>

      <Section id="controls" n="03" tone="graphite" eyebrow="Controls" title="Six controls that hold the boundary"
        intro="Security is part of the architecture. The network design is agreed with each department before anything is deployed.">
        <FocusList>
          <Cards cols={3} items={[
            { title: 'No public path', body: 'The models cannot be reached from the public internet.' },
            { title: 'Controlled outbound traffic', body: 'Nothing leaves the boundary unless it is explicitly allowed.' },
            { title: 'Built-in kill switch', body: 'The service can be stopped instantly if anything looks wrong.' },
            { title: 'Role-based access', body: 'Each officer sees only what their role permits.' },
            { title: 'Audit logs', body: 'Every request and response is recorded for review.' },
            { title: 'Quantum-safe protection', body: 'Encryption and key management built for the decades ahead.' },
          ]} />
        </FocusList>
      </Section>

      <Section id="questions" n="04" tight>
        <Faq name="ag-faq" eyebrow="Questions" title="What security teams ask first" items={[
          { q: 'Is it really air-gapped?', a: 'It is built that way. There is no public path to the models, outbound traffic is blocked unless explicitly allowed, and a kill switch is built in. The network design is agreed with each department.' },
          { q: 'Does anything need an internet connection?', a: 'No. Environments are designed with no external dependency: on-premise, disconnected deployments where models cannot be reached from outside the boundary.' },
          { q: 'Where are the models hosted?', a: 'Only where the government decides: on government-controlled, India-based infrastructure. Models are trained and served there, and no data leaves the sovereign boundary.' },
          { q: 'Who can stop the service?', a: 'The department. The kill switch is built in, so the service can be stopped instantly if anything looks wrong.' },
        ]} />
      </Section>

      <Related items={[
        { href: '/platform/sovereign-ai', label: 'Sovereign AI Stack', desc: 'Department models that never leave your boundary.' },
        { href: '/solutions/defence', label: 'Defence & strategic', desc: 'Air-gapped AI for sensitive environments.' },
        { href: '/infrastructure', label: 'Infrastructure', desc: 'Sovereign compute and CPU-first inference.' },
      ]} />
      <CtaBand title="See an air-gapped deployment for your department" body="Tell us what must never leave your boundary. We will show you how the models, the data and the logs stay inside it." />
    </>
  );
}
