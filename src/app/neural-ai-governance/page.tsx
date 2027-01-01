import type { Metadata } from 'next';
import { Btn, Cards, Note, PageHero, Related, Section, SubNav } from '@/components/page/Kit';
import Problem from '@/components/story/nag/Problem';
import Framework from '@/components/story/nag/Framework';
import Pipeline from '@/components/story/nag/Pipeline';
import Models from '@/components/story/nag/Models';
import Architecture from '@/components/story/nag/Architecture';
import Workspace from '@/components/story/nag/Workspace';
import Spread from '@/components/story/nag/Spread';
import Trust from '@/components/story/nag/Trust';
import Compare from '@/components/story/nag/Compare';
import Outcomes from '@/components/story/nag/Outcomes';
import Rollout from '@/components/story/nag/Rollout';
import Ladder from '@/components/story/nag/Ladder';
import Faq from '@/components/story/nag/Faq';
import Cta from '@/components/story/nag/Cta';
import UseCases from '@/components/story/nag/UseCases';
import { GovStack3D } from '@/components/scene3d';
import { PhoneRail } from '@/components/story/platform/PhoneRail';

export const metadata: Metadata = {
  title: 'Neural AI Governance',
  description: 'A department-specific, sovereign intelligence framework that turns government knowledge, rules, workflows and data into explainable, accountable decision support.',
};

/* One story, told in scenes that build as you scroll (problem → solution → choose → trust → act):
   fragmented systems → an intelligence layer → four steps → department models → six layers →
   one workspace → one department to every department → officers decide → vs the usual way →
   outcomes → rollout → how we engage → questions. */
export default function Page() {
  return (
    <>
      <PageHero
        crumbs={[{ label: 'Platform' }, { label: 'Neural AI Governance' }]}
        eyebrow="The framework"
        title={<>From digital government to <span className="grad-text">intelligent government</span></>}
        lede="A department-specific, sovereign intelligence framework that turns government knowledge, rules, workflows and data into explainable, accountable decision support."
        aside={<div className="relative h-[52svh] lg:h-[64svh]"><GovStack3D mode="hero" className="s3-hero" /></div>}
      >
        <Btn href="/contact" light>Map your first use case</Btn>
        <Btn href="#problem">Follow the story</Btn>
      </PageHero>

      <SubNav items={[
        { id: 'problem', label: 'The problem' },
        { id: 'framework', label: 'Framework' },
        { id: 'steps', label: 'Four steps' },
        { id: 'models', label: 'Models' },
        { id: 'architecture', label: 'Architecture' },
        { id: 'workspace', label: 'Workspace' },
        { id: 'scale', label: 'Every department' },
        { id: 'trust', label: 'Trust' },
        { id: 'compare', label: 'Compare' },
        { id: 'outcomes', label: 'Outcomes' },
        { id: 'rollout', label: 'Rollout' },
        { id: 'faq', label: 'FAQ' },
      ]} />

      <div className="nag-story">
        <Problem />
        <Framework />

        <Section tone="light" eyebrow="What the layer brings" title="Six principles, built in" tight
          intro="Public AI services are not appropriate for sensitive government work. These six principles are why the layer is built differently.">
          <PhoneRail>
            <Cards cols={3} items={[
              { title: 'Sovereign & secure', body: 'Hosted only in government-approved, India-based environments. No data leaves the sovereign boundary.' },
              { title: 'Department-specific AI', body: 'Functional models built for each department, not one generic model for everything.' },
              { title: 'Institutional memory', body: 'Acts, rules, policies, files, past decisions and legacy knowledge, kept with the department.' },
              { title: 'Hierarchy intelligence', body: 'Roles, delegated powers, approvals and workflows are part of how the model reasons.' },
              { title: 'Intelligent governance', body: 'Retrieval, drafting, insight and compliance support inside the officer’s daily work.' },
              { title: 'Built to interoperate', body: 'Common APIs and data standards, so the State is ready for future digital public infrastructure.' },
            ]} />
          </PhoneRail>
        </Section>

        <Pipeline />
        <Models />
        <Architecture />

        <Section id="workspace" n="06" tone="lift" eyebrow="One workspace" title="One login for every system, scoped to each officer"
          intro="Officers find files with references, draft notes, ask questions of department data in plain language and see dashboards, all in one secure workspace. What each officer sees follows their role, designation, jurisdiction and delegated powers. Pick an officer to see the view change.">
          <Workspace />
          <UseCases />
        </Section>

        <Spread />
        <Trust />

        <Section id="compare" n="09" eyebrow="Why this way" title="Built for government. Not bolted on."
          intro="Neural AI Governance compared with the usual way: public AI services, or AI added on top of fragmented systems.">
          <Compare />
        </Section>

        <Section id="outcomes" n="10" tone="lift" eyebrow="Outcomes" title="What changes, and for whom"
          intro="Policy makers get data-driven insight. Department officers get faster access to context, rules and precedents. Section officers get help with drafting. Audit authorities get visibility and audit trails. Service-delivery teams respond to citizens faster.">
          <Outcomes />
          <Note>Percentages are design targets for the programme, to be measured against each department’s baseline.</Note>
        </Section>

        <Rollout />

        <Section id="engage" n="12" eyebrow="How we engage" title="Four rungs, from one programme to the whole State"
          intro="Each rung builds on the one before: set up the programme, prove a few high-impact use cases, then extend.">
          <Ladder />
        </Section>

        <Section id="faq" n="13" tone="lift" eyebrow="Questions" title="What your department will ask"
          intro="Straight answers on data, existing systems, audit, decisions, security and cost.">
          <Faq />
        </Section>
      </div>

      <Related items={[
        { href: '/platform/sovereign-ai', label: 'Sovereign AI Stack', desc: 'Department models that never leave your boundary.' },
        { href: '/infrastructure', label: 'Infrastructure', desc: 'Sovereign compute sized for statewide AI.' },
        { href: '/centre-of-excellence', label: 'Centre of Excellence', desc: 'Where the next builders learn on real problems.' },
      ]} />
      <Cta />
    </>
  );
}
