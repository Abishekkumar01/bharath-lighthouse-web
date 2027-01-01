import type { Metadata } from 'next';
import { Btn, Cards, Note, Quote, Section, Stats, Steps, SubNav } from '@/components/page/Kit';
import DataHero from '@/components/data/Hero';
import { DataCubes3D } from '@/components/scene3d';
import AskStage, { ASK_FOCUS, ASK_PAN } from '@/components/data/AskStage';
import StoryPin from '@/components/data/StoryPin';
import { PhoneRail } from '@/components/story/platform/PhoneRail';
import Faq from '@/components/data/Faq';
import { Compare, DataCta, Neighbours, Spine, UsedIn } from '@/components/data/Blocks';

export const metadata: Metadata = {
  title: 'NL to SQL · Ask your data',
  description: 'Officers ask questions in plain language and get answers from the department’s own databases, checked against their permissions, with the query and source shown and every step recorded.',
};

const out = (s: string) => <b className="dt-out">{s}</b>;

export default function Page() {
  return (
    <>
      <DataHero
        crumb="NL to SQL"
        eyebrow="NL to SQL · Ask your data"
        title={<>Ask your data in <span className="grad-text">plain language</span></>}
        lede="Officers type a question the way they would ask a colleague. NL to SQL turns it into a checked query on the department’s own databases, and the answer comes back as a number, table or chart, with its source beside it."
        proof={['Delivered for a state government', 'The AI proposes, controls decide', 'Patent application filed']}
        visual={<div className="s3-panel"><DataCubes3D className="s3-fill" /></div>}
      >
        <Btn href="/contact" light>Map your first questions</Btn>
        <Btn href="#how">See how it works</Btn>
      </DataHero>

      <SubNav items={[
        { id: 'why', label: 'Why it matters' }, { id: 'how', label: 'How it works' }, { id: 'capabilities', label: 'Capabilities' },
        { id: 'compare', label: 'Compared' }, { id: 'adopt', label: 'Getting started' }, { id: 'faq', label: 'Questions' },
      ]} />

      <Section tight>
        <div className="dt-stats-ph">
          <Stats items={[
            { v: '40–60%', l: 'Less time spent searching for information', tag: 'Programme target' },
            { v: '3', l: 'Database engines tested with governed access', tag: 'Prototype · synthetic data' },
            { v: '45,000+', l: 'Test records, 100% pass on defined refusal tests', tag: 'Prototype · synthetic data' },
            { v: '31', l: 'Claims in the patent application for governed data access', tag: 'Patent application filed' },
          ]} />
        </div>
        <Note>Prototype results come from validation on synthetic data and are not evidence of a certified production system. Percentages are programme targets.</Note>
      </Section>

      <Section id="why" n="01" eyebrow="Why it matters" title="Digital, but still slow to answer"
        intro="Departments already hold the data. Getting a straight answer out of it is the hard part: the question waits in a queue, and the answer often arrives after the decision.">
        <Spine items={[
          { tag: 'Manual reports', title: 'A simple count takes days', body: 'Each question becomes a report request. By the time the numbers arrive, the meeting they were needed for has passed.' },
          { tag: 'Scattered data', title: 'The answer lives in many systems', body: 'ERP, MIS, billing, portals and e-Office each hold part of it, built at different times by different vendors.' },
          { tag: 'Skills bottleneck', title: 'Only a few people can ask', body: 'Querying a database needs technical skill, so every officer’s question waits for the same small IT team.' },
          { tag: 'Conflicting versions', title: 'Two reports, two answers', body: 'Copies of the same data drift apart, and nobody can show which figure is right or where it came from.' },
        ]} />
      </Section>

      <StoryPin id="how" n="02" vhPer={40} eyebrow="How it works" title={<>One question, <span className="grad-text">checked at every step</span></>}
        intro="Follow a single question from the officer’s words to an answer anyone can verify."
        focus={ASK_FOCUS} pan={ASK_PAN}
        steps={[
          { k: 'ask', title: 'Ask', body: 'An officer types a question in plain language, without forms, codes or a report request.' },
          { k: 'understand', title: 'Understand', body: 'The words are mapped to the department’s own tables, codes and terms, learned from its data dictionary, Acts and rules.' },
          { k: 'check', title: 'Check permissions', body: 'Before anything runs, an independent control layer checks the officer’s role, jurisdiction and policy limits. Anything that fails is refused.' },
          { k: 'query', title: 'Write and verify the query', body: 'The AI writes the query. Controls approve and sign it and set limits on what it may touch, then it runs where the data already lives.' },
          { k: 'answer', title: 'Answer, with the source', body: 'The answer comes back as a number, table or chart, with the query and source records beside it. Sensitive fields stay masked.' },
          { k: 'audit', title: 'Record everything', body: 'The question, the checks, the approved query and the answer are written to a tamper-evident audit record.' },
        ]}
      >
        <AskStage />
      </StoryPin>

      <Section tight>
        <Quote by="Governed data access">The AI proposes, controls decide.</Quote>
      </Section>

      <Section id="capabilities" n="03" tone="light" eyebrow="Capabilities" title="Built for officers. Answerable to auditors.">
        <PhoneRail>
          <Cards cols={3} items={[
            { title: 'Plain-language questions', body: <>Ask in your own words and follow up as you would in a conversation. {out('No query language to learn.')}</> },
            { title: 'Knows your department', body: <>Learns table names, codes and terms from the data dictionary, Acts, rules and orders. {out('Answers in the department’s own language.')}</> },
            { title: 'Permission-aware', body: <>Every query runs within the officer’s role, designation, jurisdiction and delegated powers. {out('People see only what they may.')}</> },
            { title: 'Shows its working', body: <>The query, the source tables and the record count sit beside every answer. {out('Every figure can be checked.')}</> },
            { title: 'Works on existing databases', body: <>Connects to the databases the department already runs. Nothing is replaced. {out('Existing systems keep running.')}</> },
            { title: 'Tables, charts, exports', body: <>Results arrive ready to read, compare or drop into a note or a dashboard. {out('From question to report in one step.')}</> },
          ]} />
        </PhoneRail>
      </Section>

      <Section id="compare" n="04" eyebrow="Compared" title="Ask your data vs the usual way"
        intro="A report request is slow but trusted. A generic chatbot is fast but cannot show where its numbers came from. Governed NL to SQL keeps the speed and the trust.">
        <Compare
          cols={['Governed NL to SQL', 'Report request to IT', 'Generic AI chatbot']}
          rows={[
            { label: 'Any authorised officer can ask', cells: ['yes', 'no', 'yes'] },
            { label: 'Answers from the department’s live data', cells: ['yes', 'part', 'no'] },
            { label: 'Respects role and jurisdiction', cells: ['yes', 'part', 'no'] },
            { label: 'Shows the query and the source', cells: ['yes', 'part', 'no'] },
            { label: 'Data stays inside government control', cells: ['yes', 'yes', 'no'] },
            { label: 'Tamper-evident record of every question', cells: ['yes', 'no', 'no'] },
            { label: 'Time to an answer', cells: [{ t: 'Same conversation' }, { t: 'Days' }, { t: 'Instant, unverified' }] },
          ]}
        />
      </Section>

      <Section n="05" eyebrow="In use" title="Already answering real questions"
        intro="Delivered on a state government’s data, and in progress for demand, collection and balance analysis at a power-distribution utility.">
        <UsedIn items={[
          { where: 'State government', tag: 'Delivered', flow: ['Natural language', 'Government data', 'Trusted answers'], body: 'Officials ask questions of government data in their own words and get answers they can trace back to the records.' },
          { where: 'Power distribution', tag: 'Collections analytics', flow: ['Natural language', 'Demand, collection, balance', 'Insight'], body: 'Revenue teams ask how much was billed, collected and outstanding, by division and month, without waiting for a report.' },
        ]} />
      </Section>

      <Section id="adopt" n="06" tone="lift" eyebrow="Getting started" title="From the first question to every officer">
        <Steps items={[
          { title: 'Pick the questions', body: 'List the questions officers ask most often, with the people who ask them.' },
          { title: 'Connect and map', body: 'Connect the source databases and map tables, codes and terms with the data owners.' },
          { title: 'Set the rules', body: 'Decide who may see what, by role, designation, jurisdiction and delegated powers.' },
          { title: 'Pilot and verify', body: 'Officers use it on real questions; answers are checked against known reports.' },
          { title: 'Scale', body: 'Add departments and data inside the Unified Officer Workspace.' },
        ]} />
      </Section>

      <Section id="faq" n="07" tone="lift" eyebrow="Questions" title="What your IT and audit teams will ask">
        <Faq items={[
          { q: 'Does our data leave our systems?', a: 'No. Queries run where the data already lives, inside government-controlled infrastructure in India. There is no public path to the models, and nothing is sent to a public AI service.' },
          { q: 'What if the AI writes a wrong query?', a: 'Every query is checked by the control layer before it runs and is shown beside the answer, so anyone can see exactly what was counted. Requests that fail a check are refused rather than guessed.' },
          { q: 'Who can see what?', a: 'Each officer sees only what their role, designation, jurisdiction, responsibility and delegated powers allow. Sensitive fields are masked in results.' },
          { q: 'Which databases does it work with?', a: 'It connects to the databases a department already runs. In our prototype, governed access was validated on three database engines with more than 45,000 synthetic test records.' },
          { q: 'Which languages can officers use?', a: 'Officers can ask in English. Kannada and other Indian languages are shaped with each department, using the same Indian-language work behind our conversational voice AI.' },
          { q: 'Is every question recorded?', a: 'Yes. The question, the checks, the approved query and the answer leave a tamper-evident audit record that authorised reviewers can inspect.' },
          { q: 'Do we have to replace our software?', a: 'No. It works across the systems you already run, so existing IT investments keep running underneath.' },
          { q: 'How do we start?', a: 'With a short list of the questions one department asks most. From there, three to five high-impact use cases, measured against clear outcomes.' },
        ]} />
      </Section>

      <Neighbours items={[
        { href: '/platform/ai-dashboards', label: 'AI Dashboards', desc: 'Live views that explain what changed and why.' },
        { href: '/neural-ai-governance', label: 'Neural AI Governance', desc: 'The framework this runs inside.' },
        { href: '/platform/voice-ai', label: 'Conversational Voice AI', desc: 'Full-duplex voice, built for English and Kannada.' },
        { href: '/platform/document-intelligence', label: 'Document Intelligence', desc: 'Answers from Acts, orders and files, with sources.' },
      ]} />

      <DataCta eyebrow="Start with your questions" title="Bring us the questions your officers ask most"
        body="We will map them to your databases and answer them on your own data, with the source behind every figure."
        cta="Map your first questions" />
    </>
  );
}
