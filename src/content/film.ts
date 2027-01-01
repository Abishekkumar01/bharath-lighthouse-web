import type { HotspotDef } from '@/components/three/hotspots';
import type { LeadDef } from '@/components/three/leaders';

/* Copy for the clickable hotspots in the home film. The 3D worlds pin each id to a point;
   the text lives here so it can be edited without touching any scene code.
   Sources: Neural AI Governance whitepaper (WP), NAG State deck, BLH capability deck. */
export const HOTSPOTS: HotspotDef[] = [
  // 01 · the mark
  { id: 'sovereign', n: '01', title: 'Sovereign', meta: 'Principle', body: 'Models, data and logs stay inside government-controlled infrastructure in India. There is no public path to any model, and no data leaves the boundary.' },
  { id: 'custom', n: '02', title: 'Custom', meta: 'Principle', body: 'Small language models trained for one department at a time, on its Acts, rules, orders, circulars, hierarchy and past decisions.' },
  { id: 'governed', n: '03', title: 'Governed', meta: 'Principle', body: 'Every response is explainable, auditable and reviewed by people. Role-based access, audit logs and quantum-safe protection at every layer.' },

  // 02 · Bharat
  { id: 'in-karnataka', n: 'KA', title: 'Karnataka', meta: 'Where it begins', body: 'Multiple solutions delivered for the Government of Karnataka, BESCOM, KSSIDC and Cauvery Neeravari Nigam. The State programme proposes one governed Karnataka State Intelligence Brain.' },
  { id: 'in-framework', n: 'IN', title: 'A State framework', meta: 'Neural AI Governance', body: 'A repeatable framework rather than a one-off product or project. A State can adopt it across every department, each inside its own boundary.' },

  // 03 · foundation
  { id: 'sd-plinth', n: '03.A', title: 'Single source of truth', meta: 'The foundation', body: 'Department records are integrated, cleaned and governed: raw, refined, trusted. Capture once. Govern correctly. Reuse securely.' },
  { id: 'sd-dome', n: '03.B', title: 'Sovereign AI layer', meta: 'The crown', body: 'Department-specific small language models in government-controlled hosting, with controlled access, auditability and privacy by design.' },
  { id: 'sd-aura', n: '03.C', title: 'The sovereign boundary', meta: 'Security', body: 'State or MeitY-approved hosting, role-based access, audit logs, human oversight and quantum-safe encryption, key management and data exchange.' },

  // 04 · governance (six layers, WP p6)
  { id: 'core-L5', n: 'L5', title: 'Department knowledge', meta: 'Layer 5 · Knowledge & data', body: 'Government documents, Acts, rules and circulars, workflow systems and department databases, organised into a knowledge graph, a single source of truth and a retrieval index.' },
  { id: 'core-L4', n: 'L4', title: 'Department AI models', meta: 'Layer 4 · Neural AI core', body: 'Department-specific small language models: context-aware, explainable, reviewed by people and protected by quantum-safe security.' },
  { id: 'core-L3', n: 'L3', title: 'Rules & context engine', meta: 'Layer 3 · Orchestration', body: 'Reads each question, checks it against the officer’s access and the department’s rules, gathers the right context, runs the workflow and composes the answer with its sources.' },
  { id: 'core-L2', n: 'L2', title: 'Everyday applications', meta: 'Layer 2 · Applications', body: 'Web and mobile interfaces, e-Office and workflow integration, and the service apps citizens and departments already use.' },
  { id: 'core-L1', n: 'L1', title: 'Officer workspace', meta: 'Layer 1 · User & access', body: 'One login and one workspace for every officer, scoped by role, designation, jurisdiction and delegation of powers. Department dashboards and admin console.' },
  { id: 'core-L6', n: 'L6', title: 'Sovereign boundary', meta: 'Layer 6 · Sovereignty & security', body: 'Approved hosting, role-based access, audit logs, privacy by design and human oversight, with quantum-safe security and every answer traceable.' },

  // 05 · compute
  { id: 'gpu-modules', n: '05.A', title: 'Accelerators', meta: 'GPU fabric', body: 'NVIDIA H200 (141 GB HBM3e, 4.8 TB/s) and B300 (288 GB HBM3e, 8 TB/s) class accelerators for training, fine-tuning and serving department models.' },
  { id: 'gpu-fabric', n: '05.B', title: 'High-speed fabric', meta: 'Interconnect', body: 'Accelerators share one high-bandwidth fabric, so a model can be trained across many of them as if they were one.' },
  { id: 'gpu-cooling', n: '05.C', title: 'Cooling & power', meta: 'Facility', body: 'Cold plates and a front-to-back fan wall keep every module inside its thermal envelope, around the clock.' },
  { id: 'gpu-secure', n: '05.D', title: 'Quantum-safe by design', meta: 'Security', body: 'Secure inter-node communication, quantum-safe encryption and key management, with access control and audit trails from silicon to answer.' },

  // 06 · network (domains, NAG deck s10)
  { id: 'net-energy', n: 'D1', title: 'Energy', meta: 'Domain', body: 'Utility performance, demand–collection–balance intelligence and audit-paragraph retrieval, built with power utilities in Karnataka.' },
  { id: 'net-water', n: 'D2', title: 'Water resources', meta: 'Domain', body: 'Project tracking, GIS and decision support for irrigation and water infrastructure.' },
  { id: 'net-citizen', n: 'D7', title: 'Citizen services', meta: 'Domain', body: 'Grievances and services in Kannada and English, by voice and text, with every fact read from the department’s own records.' },
  { id: 'net-brain', n: 'SIB', title: 'State Intelligence Brain', meta: 'Vision', body: 'Department intelligence, connected and governed: leadership dashboards, cross-department analysis, predictive governance and programme monitoring.' },
];

/* 04 · governance: leader lines from the two on-screen lists to the machine (see CoreWorld + leaders.tsx) */
export const GOV_LEADS: LeadDef[] = [
  { key: 'gov-layers', edge: 'right' },
  {
    key: 'gov-path', edge: 'left', badges: [
      { at: 4, text: 'Approved by the officer', sub: 'Nothing goes out without a human decision.' },
      { at: 5, text: 'Every step recorded', sub: 'Each layer stamped into the audit log.', place: 'above' },
    ],
  },
];

/** The seven sites of the valley (chapter 06), in the order the light reaches them: the name written in the film,
 *  and the line under it in the list beside the film. Change a name here and both follow. */
export const SITES: [string, string][] = [
  ['Energy', 'Generation, distribution, collections'],
  ['Water resources', 'Reservoirs, irrigation, supply'],
  ['Agriculture', 'Schemes, advisories, outreach'],
  ['Health', 'Services, programmes, records'],
  ['Education', 'Institutions, outcomes, planning'],
  ['Revenue', 'Land records, registration, collections'],
  ['Citizen services', 'Grievances and requests, by voice and text'],
];
