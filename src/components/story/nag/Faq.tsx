'use client';
import { useState } from 'react';

/* The buyer's questions, answered from the whitepaper, the State deck and the page brief. */
const QA = [
  { q: 'Where does our data stay?', a: 'Inside government-controlled, India-based infrastructure, such as State and MeitY-empanelled facilities and STPI. Data and department models stay inside that sovereign boundary. We architect, deploy and manage the AI stack within it, while the hosting environment itself stays under government control.' },
  { q: 'Do we have to replace our existing systems?', a: 'No. Neural AI Governance works across the systems you already run: ERP, MIS, GIS, e-Office, billing, portals and apps. It connects to them through common APIs and data standards, so existing IT investments keep running while officers work from a single workspace.' },
  { q: 'Can every answer be audited?', a: 'Yes. Every response is explainable and comes with its sources. Questions, access checks, drafts and approvals are written to audit logs, so audit authorities get visibility and every output stays traceable.' },
  { q: 'Who makes the decision: the AI or the officer?', a: 'The officer. The department model retrieves, analyses and drafts; officers review, edit and approve. Human oversight is part of the architecture, and people keep validating the models as they improve.' },
  { q: 'How is it secured?', a: 'Access follows each officer’s role, designation, jurisdiction and delegated powers. Privacy by design, audit logs and human oversight are built in, and the architecture adds quantum-safe encryption and key management for long-term protection.' },
  { q: 'Why not use a public AI service?', a: 'Public AI services are not appropriate for sensitive government work. They raise data-sovereignty concerns, sensitive information may leave controlled environments, and explainability and governance control are limited. Department models run inside your boundary instead.' },
  { q: 'How is a department model trained?', a: 'The department’s documents are collected and annotated, then structured into a knowledge graph of hierarchy, roles and processes. That knowledge fine-tunes a small language model. People validate the results, and the model keeps improving.' },
  { q: 'What does adoption cost, and where do we start?', a: 'Scope and cost are set with each department after mapping its systems, data and workflows. Adoption starts with programme setup and three to five high-impact use cases, with outcomes agreed up front. Nothing scales until those results are in.' },
];

export default function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <div className="nag-faq">
      {QA.map((x, i) => (
        <div key={x.q} className="nag-faq-i" data-on={open === i ? '1' : '0'}>
          <h3>
            <button type="button" className="nag-faq-q" aria-expanded={open === i} aria-controls={`nag-faq-${i}`} id={`nag-faq-q-${i}`}
              onClick={() => setOpen(open === i ? -1 : i)}>
              <span className="hud nag-faq-n">{String(i + 1).padStart(2, '0')}</span>
              <span className="nag-faq-t">{x.q}</span>
              <span className="nag-faq-plus" aria-hidden />
            </button>
          </h3>
          <div className="nag-faq-a" id={`nag-faq-${i}`} role="region" aria-labelledby={`nag-faq-q-${i}`}>
            <div><p>{x.a}</p></div>
          </div>
        </div>
      ))}
    </div>
  );
}
