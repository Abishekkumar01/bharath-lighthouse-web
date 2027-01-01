import type { Metadata } from 'next';
import { Btn, Cards, Note, Quote, Section, Stats, SubNav } from '@/components/page/Kit';
import DataHero from '@/components/data/Hero';
import DashVisual from '@/components/data/DashVisual';
import { DashRoom3D } from '@/components/scene3d';
import StoryPin from '@/components/data/StoryPin';
import { PhoneRail } from '@/components/story/platform/PhoneRail';
import Faq from '@/components/data/Faq';
import { Compare, DataCta, Neighbours, Spine, Tiers } from '@/components/data/Blocks';

export const metadata: Metadata = {
  title: 'AI Dashboards',
  description: 'Live department dashboards that explain what changed, why it changed and what to do next, then roll up from each department into one governed view of the State.',
};

const out = (s: string) => <b className="dt-out">{s}</b>;

export default function Page() {
  return (
    <>
      <DataHero
        crumb="AI Dashboards"
        eyebrow="AI Dashboards"
        title={<>Dashboards that <span className="grad-text">explain themselves</span></>}
        lede="Live department dashboards that show what changed, why it changed and what to do next. Each department’s view then rolls up into one governed view of the State."
        proof={['Explains every change in plain words', 'Flags risks before they grow', 'Department view to State view']}
        visual={<DashVisual />}
      >
        <Btn href="/contact" light>Plan your leadership view</Btn>
        <Btn href="#how">See how it works</Btn>
      </DataHero>

      <SubNav items={[
        { id: 'why', label: 'Why it matters' }, { id: 'how', label: 'How it works' }, { id: 'capabilities', label: 'Capabilities' },
        { id: 'compare', label: 'Compared' }, { id: 'tiers', label: 'Grow with it' }, { id: 'faq', label: 'Questions' },
      ]} />

      <Section tight>
        <div className="dt-stats-ph">
          <Stats items={[
            { v: '25–40%', l: 'Better decision accuracy, through context', tag: 'Programme target' },
            { v: '30–50%', l: 'Faster preparation of notes and reports', tag: 'Programme target' },
            { v: '7', l: 'Department domains in the State roll-up', tag: 'Framework' },
            { v: '8', l: 'Kinds of State-level insight for leadership', tag: 'Framework' },
          ]} />
        </div>
        <Note>Percentages are programme targets, not measured results. Domains and insight types are defined in the Neural AI Governance framework.</Note>
      </Section>

      <Section id="why" n="01" eyebrow="Why it matters" title="Plenty of numbers. Not enough answers."
        intro="Most departments already have screens full of figures. What they lack is the story behind a number, early warning, and a way to act on what they see.">
        <Spine items={[
          { tag: 'Manual reports', title: 'Reports describe last month', art: 'wait', body: 'Monthly reports arrive after the fact, so problems are found once they have already grown.' },
          { tag: 'No story', title: 'Charts show what, not why', art: 'chart', body: 'A dashboard shows a figure has moved, and leaders still have to call around to find out the reason.' },
          { tag: 'Silos', title: 'Every system, its own screen', art: 'systems', body: 'Each department and vendor has its own view, so nobody sees the whole picture across government.' },
          { tag: 'Lost follow-ups', title: 'Insight without action', art: 'broken', body: 'Even when a risk is spotted, the action and its owner live somewhere else, and the follow-up slips.' },
        ]} />
      </Section>

      <StoryPin id="how" n="02" vhPer={40} eyebrow="How it works" title={<>From scattered data to <span className="grad-text">decisions</span></>}
        intro="Seven steps turn scattered systems into a view that watches, explains, warns and acts."
        steps={[
          { k: 'connect', title: 'Connect the sources', body: 'ERP, MIS, billing, GIS and e-Office feed in through governed connections. Nothing is replaced.' },
          { k: 'trust', title: 'One trusted number', body: 'Data is cleaned, de-duplicated and validated into a single source of truth, so every screen shows the same figure.' },
          { k: 'watch', title: 'Watch, live', body: 'Tiles and trends update as the source systems change: pending work, collections, service levels.' },
          { k: 'explain', title: 'Explain', body: 'When a number moves, the AI writes a short note: what changed, where, and the likely reason, linked to the records.' },
          { k: 'predict', title: 'Predict', body: 'Predictive intelligence flags risks, anomalies and trends early, before they reach the monthly report.' },
          { k: 'act', title: 'Act', body: 'A follow-up is assigned to the responsible officer and tracked to closure, in the same workspace.' },
          { k: 'state', title: 'Roll up to the State', body: 'Department views connect into a State view, without taking any department’s data or authority away.' },
        ]}
      >
        <div className="dt-3d s3-stage"><DashRoom3D className="s3-fill" /></div>
      </StoryPin>

      <Section id="capabilities" n="03" tone="light" eyebrow="Capabilities" title="Every number comes with its reason">
        <PhoneRail>
          <Cards cols={3} items={[
            { title: 'Plain-language notes', body: <>Every important change carries a short written explanation, linked to its source records. {out('Know why it moved.')}</> },
            { title: 'Early warnings', body: <>Risks, anomalies and trends are flagged as they emerge, with the places they affect. {out('Act before problems grow.')}</> },
            { title: 'Ask the dashboard', body: <>Open any number and ask a follow-up question in plain language, powered by NL to SQL. {out('Every tile is a starting point.')}</> },
            { title: 'Follow-ups built in', body: <>Turn an insight into an assigned action with an owner, and track it to closure. {out('Insight becomes action.')}</> },
            { title: 'The right view for each', body: <>Officers see their own jurisdiction; leaders see the roll-up, all from one system. {out('One system, scoped by role.')}</> },
            { title: 'State roll-up', body: <>Department views join into cross-department analysis, programme monitoring and resource planning. {out('One view of the State.')}</> },
          ]} />
        </PhoneRail>
      </Section>

      <Section id="compare" n="04" eyebrow="Compared" title="AI Dashboards vs the usual way"
        intro="Static reports are trusted but late. Charting tools are fast but silent. AI Dashboards watch, explain and hand the next step to the right person.">
        <Compare
          cols={['AI Dashboards', 'Monthly MIS reports', 'Charts alone']}
          rows={[
            { label: 'Live from the source systems', cells: ['yes', 'no', 'yes'] },
            { label: 'Explains why a number moved', cells: ['yes', 'part', 'no'] },
            { label: 'Flags risks and anomalies early', cells: ['yes', 'no', 'part'] },
            { label: 'Follow-up questions in plain language', cells: ['yes', 'no', 'no'] },
            { label: 'Assigns and tracks actions', cells: ['yes', 'no', 'no'] },
            { label: 'Rolls up across departments', cells: ['yes', 'part', 'part'] },
            { label: 'Runs inside government control', cells: ['yes', 'yes', 'part'] },
          ]}
        />
      </Section>

      <Section id="tiers" n="05" tone="lift" eyebrow="Grow with it" title="Start with one department. Grow to the State."
        intro="Adoption starts with three to five high-impact measures, then widens department by department on shared data standards.">
        <Tiers items={[
          { k: 'Start', title: 'One department', nodes: 1, body: 'A leadership dashboard on a handful of priority measures, with written explanations and follow-ups.', parts: ['3–5 priority measures', 'Plain-language notes', 'Assigned follow-ups'] },
          { k: 'Scale', title: 'Several departments', nodes: 3, body: 'Shared data standards connect more departments, and cross-department analysis begins.', parts: ['Common data standards', 'Cross-department analysis', 'Programme monitoring'] },
          { k: 'Run', title: 'The State view', nodes: 7, body: 'The State Intelligence Brain gives leadership a single view across every connected department.', parts: ['Leadership dashboards', 'Predictive governance', 'Resource planning'] },
        ]} />
      </Section>

      <Section tight tone="lift">
        <Quote by="Neural AI Governance">The State Intelligence Brain does not replace departmental intelligence. It connects and orchestrates it.</Quote>
      </Section>

      <Section id="faq" n="06" tone="lift" eyebrow="Questions" title="What your leadership and IT teams will ask">
        <Faq items={[
          { q: 'Do we need to replace our MIS or reporting tools?', a: 'No. AI Dashboards work across the systems you already run. Existing IT investments keep running underneath, and data is connected rather than moved out.' },
          { q: 'Where do the numbers come from?', a: 'From your source systems, through governed connections. Data is cleaned, de-duplicated and validated into a single source of truth, so every screen shows the same figure.' },
          { q: 'How current are the figures?', a: 'As current as the connected systems allow. Tiles and trends update as those systems change, rather than waiting for a month-end report.' },
          { q: 'How does the AI explain a change?', a: 'It compares the figure with earlier periods and breaks it down by place and category, then writes what moved most and the likely reason, with links to the records behind it.' },
          { q: 'Can an explanation be wrong?', a: 'Every note points to the records it was drawn from, so an officer can check before acting. People stay in control of every decision.' },
          { q: 'Who sees what?', a: 'Each officer sees only what their role, designation, jurisdiction and delegated powers allow. Leaders see the roll-up their office is entitled to.' },
          { q: 'Where does it run?', a: 'Only on government-controlled infrastructure in India. Data and models stay inside that boundary.' },
          { q: 'How do we start?', a: 'With one department and three to five measures that leadership already chases every week. We then widen to more departments on shared standards.' },
        ]} />
      </Section>

      <Neighbours items={[
        { href: '/platform/nl-to-sql', label: 'NL to SQL', desc: 'Ask any number a follow-up question in plain language.' },
        { href: '/neural-ai-governance', label: 'Neural AI Governance', desc: 'The framework behind the State roll-up.' },
        { href: '/platform/voice-ai', label: 'Conversational Voice AI', desc: 'Full-duplex voice, built for English and Kannada.' },
        { href: '/platform/document-intelligence', label: 'Document Intelligence', desc: 'Answers from Acts, orders and files, with sources.' },
      ]} />

      <DataCta eyebrow="Start with a handful of measures" title="Show us the numbers your leaders chase every week"
        body="We will turn them into a live view that explains itself, warns early and hands each follow-up to the right officer."
        cta="Plan your leadership view" />
    </>
  );
}
