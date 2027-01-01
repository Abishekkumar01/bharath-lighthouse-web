import { platformLink, type ContentPage } from './platform';
import type { FlowDef } from '@/components/story/pages/Flow';
import type { FaqItem } from '@/components/story/pages/Buy';
import type { HeroVizKind } from '@/components/story/pages/HeroViz';

/* ==================================================================
   Solutions by sector. Composed only from BLH's own sources: the
   case studies on the current site, the Neural AI Governance
   framework, and the platform briefs. Delivered work is labelled
   as a case study; proposed or in-progress work says so.
   ================================================================== */

export const SOLUTIONS: ContentPage[] = [
  /* ---------------------------------------------------------------- */
  {
    slug: 'government',
    name: 'Government & public sector',
    crumb: 'Government & public sector',
    description: 'One governed intelligence layer for secretariats, departments and districts, over the systems they already run.',
    eyebrow: 'Government & public sector',
    title: 'Intelligence for',
    accent: 'every department of the State',
    lede: 'Secretariats, departments and districts get one governed intelligence layer over the systems they already run. It works from their own Acts, rules and workflows, and is hosted inside government-controlled infrastructure in India.',
    image: '/media/soudha.webp',
    alt: 'A government building inside a geodesic boundary of light',
    sections: [
      {
        id: 'challenge', label: 'The challenge', eyebrow: 'The challenge', title: 'Many systems, no single view',
        intro: 'Most departments run many systems, built at different times by different vendors, that rarely share data with each other.',
        blocks: [
          { kind: 'cards', cols: 4, items: [
            { title: 'Conflicting versions', body: 'Data silos hold different versions of the same record.' },
            { title: 'Manual reports', body: 'Heavy dependence on reports stitched together by hand.' },
            { title: 'Locked-in knowledge', body: 'Institutional knowledge sits in files and with individuals.' },
            { title: 'No complete view', body: 'A real-time picture of government is hard to assemble.' },
          ] },
          { kind: 'quote', text: 'Government software must adapt to government needs; government should not adapt to software.' },
        ],
      },
      {
        id: 'state', label: 'State intelligence', eyebrow: 'Department to State', title: 'Build department by department, connect into one State',
        intro: 'Each department first gets AI built on its own data and rules. The departments then connect into a State Intelligence Brain that can see across all of them.',
        blocks: [
          { kind: 'feature', scene: 'islands', image: '', alt: 'Department islands lighting one by one and linking into one State Intelligence core', eyebrow: 'State Intelligence Brain', title: 'One government. Many departments. One governed intelligence.', paras: [
            'Energy, agriculture, health, education, urban governance, finance and citizen services each keep their own systems, data ownership and authority.',
            'The State Intelligence Brain does not replace departmental intelligence. It connects and orchestrates it.',
          ] },
          { kind: 'cards', cols: 4, items: [
            { title: 'Leadership dashboards', body: 'What needs attention across the State, at a glance.' },
            { title: 'Cross-department analysis', body: 'Questions that span departments, answered together.' },
            { title: 'Predictive governance', body: 'Risks and trends seen early enough to act on.' },
            { title: 'Policy intelligence', body: 'The evidence behind a policy choice, in one place.' },
            { title: 'Resource planning', body: 'Budgets, people and assets planned against real need.' },
            { title: 'Risk identification', body: 'Anomalies surfaced before they become problems.' },
            { title: 'Programme monitoring', body: 'Progress on schemes and projects, tracked continuously.' },
            { title: 'Citizen-service intelligence', body: 'How services are reaching people, and where they are not.' },
          ] },
        ],
      },
      {
        id: 'work', label: 'Our work', eyebrow: 'In government', title: 'Already working inside government',
        intro: 'Our leadership has led statewide digital platforms, and helped design and run COVID war rooms for real-time decisions during the crisis.',
        blocks: [
          { kind: 'cards', cols: 3, items: [
            { title: 'Questions over State data', body: 'Officials ask questions in plain language and get answers from a state government’s own data.', href: '/platform/nl-to-sql' },
            { title: 'AI inside real environments', body: 'Practical AI use cases tested inside real government environments, not in a lab.', href: '/neural-ai-governance' },
            { title: 'Proven in Karnataka', body: 'Multiple solutions delivered for the Government of Karnataka across power, water and industry.', href: '/case-studies' },
          ] },
        ],
      },
      {
        id: 'actions', label: 'Adoption', eyebrow: 'Adoption', title: 'Six actions for a State',
        intro: 'A proposed path for adopting Neural AI Governance as the common framework across departments.',
        blocks: [
          { kind: 'cards', cols: 3, items: [
            { n: '01', title: 'Institutionalise', body: 'Recognise Neural AI Governance as the common framework for departments.' },
            { n: '02', title: 'Architect', body: 'Prepare a State reference architecture for the framework.' },
            { n: '03', title: 'Standardise', body: 'Common standards for data, integration, annotation, AI, security and governance.' },
            { n: '04', title: 'Demonstrate', body: 'Prove value on selected high-impact use cases.' },
            { n: '05', title: 'Measure', body: 'Track efficiency, accuracy, security and decision-support outcomes.' },
            { n: '06', title: 'Scale', body: 'Grow department by department towards the State Intelligence Brain.' },
          ] },
        ],
      },
      {
        id: 'numbers', label: 'At a glance', eyebrow: 'At a glance', title: 'Experience behind the framework',
        blocks: [
          { kind: 'stats', items: [
            { v: '100+', l: 'Government departments served across AI and other projects', tag: 'Track record' },
            { v: '18+', l: 'Years of founder experience in e-governance and digital transformation', tag: 'Track record' },
            { v: '3–5', l: 'High-impact use cases to start with, measured against clear outcomes', tag: 'Proposed approach' },
          ] },
        ],
      },
    ],
    related: [
      { href: '/neural-ai-governance', label: 'Neural AI Governance', desc: 'The framework behind every department deployment.' },
      platformLink('ai-dashboards'),
      { href: '/case-studies', label: 'Case studies', desc: 'Systems delivered with government departments.' },
    ],
  },

  /* ---------------------------------------------------------------- */
  {
    slug: 'energy-utilities',
    name: 'Energy & utilities',
    crumb: 'Energy & utilities',
    description: 'Distribution, revenue and asset intelligence for utilities, from management information and performance ranking to plain-language questions and audit intelligence.',
    eyebrow: 'Energy & utilities',
    title: 'Power distribution,',
    accent: 'run on trusted data',
    lede: 'Distribution, revenue and asset intelligence for utilities: from management information and performance ranking to plain-language questions and audit-paragraph intelligence.',
    image: '',
    alt: 'Rivers of light running through a mountain valley towards a glowing beacon',
    sections: [
      {
        id: 'delivered', label: 'Delivered', eyebrow: 'Delivered with BESCOM', title: 'Systems already running for power distribution',
        intro: 'For Bangalore Electricity Supply Company, we built the systems that put distribution, solar applications and subdivision performance on trusted, real-time data.',
        blocks: [
          { kind: 'cards', cols: 3, items: [
            { title: 'Utility management information', body: 'One system for power distribution, unauthorised loads, theft cases, streetlights and accident reports, with automated alerts and dashboards.', tag: 'Case study', href: '/case-studies/utility-mis' },
            { title: 'Solar rooftop applications', body: 'End-to-end online registration, payment and tracking for rooftop solar, with SMS and email updates for every applicant.', tag: 'Case study', href: '/case-studies/solar-rooftop' },
            { title: 'Subdivision performance', body: 'Automated, objective ranking of every subdivision on a common set of parameters, with real-time alerts for leadership.', tag: 'Case study', href: '/case-studies/power-kpi' },
          ] },
          { kind: 'stats', items: [
            { v: '75+', l: 'Management reports, used by 500+ people', tag: 'Case study · BESCOM' },
            { v: '800+', l: 'Solar rooftop registrations processed a month', tag: 'Case study · BESCOM' },
            { v: '₹18', l: 'Lakh collected online each month through the solar system', tag: 'Case study · BESCOM' },
            { v: '121', l: 'Subdivisions ranked on 17 parameters, across 28 divisions, 9 circles and 3 zones', tag: 'Case study · BESCOM' },
          ] },
        ],
      },
      {
        id: 'ai', label: 'AI for utilities', eyebrow: 'Now', title: 'AI on the same foundations',
        intro: 'With reliable data in place, utilities can query it in plain language, search their records and train models on their own operations.',
        blocks: [
          { kind: 'cards', cols: 3, items: [
            { title: 'Collections analytics', body: 'Plain-language questions over demand, collection and balance data at a power-distribution utility.', tag: 'In progress', href: '/platform/nl-to-sql' },
            { title: 'Audit-paragraph intelligence', body: 'Audit observations linked to the rules, circulars and past replies behind them, with answers that cite their sources.', tag: 'In progress', href: '/platform/document-intelligence' },
            { title: 'Utility-specific models', body: 'Domain-specific models fine-tuned for utility and operational intelligence.', tag: 'In progress', href: '/platform/sovereign-ai' },
          ] },
        ],
      },
      {
        id: 'approach', label: 'Approach', eyebrow: 'Approach', title: 'Connect, govern, make intelligent',
        blocks: [
          { kind: 'feature', image: '/media/tray.webp', alt: 'A GPU tray drawn out of a rack inside a sovereign compute hall', eyebrow: 'Always-on operations', title: 'Nothing is ripped out', paras: [
            'Billing, metering, asset and customer systems keep running underneath. The intelligence layer connects to them, governs the data and makes it useful.',
            'Models and data stay inside government-controlled infrastructure in India, with role-based access and a full audit trail.',
          ] },
          { kind: 'quote', text: 'Do not replace existing systems. Connect them. Govern them. Make them intelligent.' },
        ],
      },
    ],
    related: [
      { href: '/case-studies/utility-mis', label: 'Utility management information', desc: 'A single system for distribution, theft, streetlights and accidents.' },
      { href: '/case-studies/power-kpi', label: 'Subdivision performance', desc: '121 subdivisions ranked on 17 parameters.' },
      platformLink('ai-dashboards'),
    ],
  },

  /* ---------------------------------------------------------------- */
  {
    slug: 'defence',
    name: 'Defence & strategic',
    crumb: 'Defence & strategic',
    description: 'Fully air-gapped AI environments for defence, strategic and critical-infrastructure organisations.',
    eyebrow: 'Defence & strategic',
    title: 'AI where',
    accent: 'data cannot leave',
    lede: 'Fully air-gapped AI environments for defence, strategic and critical-infrastructure organisations: sensitive data, models and inference stay entirely inside your sovereign boundary.',
    image: '/media/hall.webp',
    alt: 'A cold aisle of GPU racks inside a secure compute hall',
    sections: [
      {
        id: 'air-gapped', label: 'Air-gapped', eyebrow: 'Air-gapped', title: 'Disconnected by design',
        intro: 'We design and deploy AI environments with no external dependency, so nothing sensitive ever needs to leave your perimeter.',
        blocks: [
          { kind: 'cards', cols: 4, items: [
            { title: 'Air-gapped infrastructure', body: 'On-premise, disconnected deployments with no external dependency.' },
            { title: 'Sovereign language models', body: 'Large and small models hosted, fine-tuned and run on your own infrastructure.' },
            { title: 'On-site assistants', body: 'Assistants and agents that answer from your internal knowledge and documents.' },
            { title: 'Hardened compute', body: 'Secure GPU environments provisioned and operated to your security standards.' },
          ] },
        ],
      },
      {
        id: 'controls', label: 'Controls', eyebrow: 'Controls', title: 'Controls that hold under scrutiny',
        intro: 'Security is part of the architecture, from the hardware to the answer.',
        blocks: [
          { kind: 'cards', cols: 3, items: [
            { title: 'No public path', body: 'Models cannot be reached from outside the boundary.' },
            { title: 'Outbound control & kill switch', body: 'Nothing leaves unless allowed, and the service can be stopped instantly.' },
            { title: 'Role-based access', body: 'Each person sees only what their role and clearance permit.' },
            { title: 'Audit logs', body: 'Every request and response is recorded for review.' },
            { title: 'Personal data masked', body: 'Identifying details are masked before they reach any model.' },
            { title: 'Quantum-safe protection', body: 'Encryption and key management built for the decades ahead.' },
          ] },
          { kind: 'note', text: 'These describe the platform’s security design. Each environment is configured to the organisation’s own standards.' },
        ],
      },
      {
        id: 'compute', label: 'Compute', eyebrow: 'Compute', title: 'Capacity inside your perimeter',
        blocks: [
          { kind: 'feature', image: '/media/tray.webp', alt: 'A GPU tray slid out of a rack', eyebrow: 'GPU-class', title: 'Training, fine-tuning and serving, on site', paras: [
            'Mission models need dedicated capacity. Our designs specify NVIDIA Blackwell Ultra-class accelerators, with high-performance storage, a model registry, monitoring, backup and disaster recovery.',
            'Through our partnership with Ziroh Labs, suitable models can also run on standard CPU servers with Kompact AI, reducing dependence on scarce accelerators.',
          ] },
        ],
      },
      {
        id: 'delivery', label: 'Delivery', eyebrow: 'Delivery', title: 'From strategy to forward deployment',
        intro: 'Our engineers work alongside your teams, from the first roadmap to embedded teams on site that take solutions into production.',
        blocks: [
          { kind: 'steps', items: [
            { title: 'Strategy', body: 'AI roadmaps tied to mission outcomes, budgets and timelines.' },
            { title: 'Architecture', body: 'Reference architectures, technology choices and independent reviews.' },
            { title: 'Forward deployment', body: 'Engineers embedded with your teams to build and ship.' },
            { title: 'Production', body: 'Playbooks for taking a pilot into production faster.' },
          ] },
        ],
      },
      {
        id: 'trust', label: 'Institutions', eyebrow: 'Institutions', title: 'Experience with public and strategic institutions',
        blocks: [
          { kind: 'logos', label: 'Among the institutions we have worked with', names: ['Indian Air Force', 'ITI Limited', 'Indian Institute of Science'] },
        ],
      },
    ],
    related: [
      platformLink('sovereign-ai'),
      { href: '/air-gapped', label: 'Air-gapped AI', desc: 'See the boundary hold, in an interactive model.' },
      { href: '/infrastructure', label: 'Infrastructure', desc: 'Sovereign compute, sized for statewide AI.' },
    ],
  },

  /* ---------------------------------------------------------------- */
  {
    slug: 'water-infrastructure',
    name: 'Water & infrastructure',
    crumb: 'Water & infrastructure',
    description: 'Irrigation, works and project monitoring: geographic tracking of water infrastructure, with alerts and dashboards for the agencies that run it.',
    eyebrow: 'Water & infrastructure',
    title: 'Every barrage, main and tank,',
    accent: 'on one live map',
    lede: 'Irrigation, works and project monitoring: geographic tracking of water infrastructure, from barrages to village tanks, with alerts and dashboards for the agencies that run it.',
    image: '',
    alt: 'India seen from above, with light flowing across the water towards it',
    position: 'center 40%',
    sections: [
      {
        id: 'project', label: 'GIS tracking', eyebrow: 'Delivered with CNNL', title: 'GIS project tracking for irrigation',
        intro: 'Cauvery Neeravari Nigam Limited needed real-time visibility into irrigation projects spread across many locations. Manual tracking of water flow, project progress and infrastructure was causing delays.',
        blocks: [
          { kind: 'feature', image: '', visual: 'gis-project-tracking', alt: 'Water moving from a barrage to a reservoir and on to village tanks', eyebrow: 'Case study', title: 'From barrages to village tanks, in real time', paras: [
            'We built a GIS-based monitoring system that tracks water movement from barrages to reservoirs and village water tanks, and maps the irrigation network geographically.',
            'Stakeholders receive automated alerts to act on issues in time, and government agencies share one central system for reporting.',
          ] },
          { kind: 'stats', items: [
            { v: '115', l: 'Villages with improved water supply', tag: 'Case study · CNNL' },
            { v: '2.57', l: 'Lakh people with better access to water', tag: 'Case study · CNNL' },
            { v: '14 km', l: 'Of rising mains monitored', tag: 'Case study · CNNL' },
            { v: '0.903', l: 'TMC of water managed', tag: 'Case study · CNNL' },
          ] },
        ],
      },
      {
        id: 'capabilities', label: 'Capabilities', eyebrow: 'Capabilities', title: 'What the system does',
        blocks: [
          { kind: 'cards', cols: 3, items: [
            { title: 'Digital project tracking', body: 'Progress on water supply works, recorded and visible in one place.' },
            { title: 'Flow monitoring', body: 'Water movement tracked from barrages to reservoirs and village tanks.' },
            { title: 'Network mapping', body: 'The irrigation network drawn on a live geographic map.' },
            { title: 'Alerts', body: 'Automated notifications so issues are caught and acted on in time.' },
            { title: 'Dashboards', body: 'Interactive dashboards and real-time analytics for planning.' },
            { title: 'One shared system', body: 'A central system that every agency involved can report from.' },
          ] },
        ],
      },
      {
        id: 'next', label: 'Next', eyebrow: 'Next', title: 'From monitoring to intelligence',
        intro: 'The same foundations support the next step: asking questions of project and asset data, finding works files instantly, and seeing risks early.',
        blocks: [
          { kind: 'cards', cols: 3, items: [
            { title: 'Ask project data', body: 'Plain-language questions over works, assets and water data.', href: '/platform/nl-to-sql' },
            { title: 'Works files, findable', body: 'Orders, estimates and project files searchable by meaning, with sources.', href: '/platform/document-intelligence' },
            { title: 'Early warning', body: 'Predictive intelligence that spots risks, anomalies and trends early.', href: '/neural-ai-governance' },
          ] },
        ],
      },
    ],
    related: [
      { href: '/case-studies/gis-project-tracking', label: 'GIS project tracking', desc: '115 villages and 2.57 lakh people reached.' },
      platformLink('ai-dashboards'),
      platformLink('document-intelligence'),
    ],
  },

  /* ---------------------------------------------------------------- */
  {
    slug: 'industry-msme',
    name: 'Industry & MSME',
    crumb: 'Industry & MSME',
    description: 'Digital operations for industrial development corporations, and platforms that connect MSMEs with the people they need.',
    eyebrow: 'Industry & MSME',
    title: 'Systems that help',
    accent: 'small industry grow',
    lede: 'Industrial development and enterprise support: digital operations for industrial development corporations, and platforms that connect MSMEs with the people they need.',
    image: '/media/build.webp',
    alt: 'A building rising from its foundations, traced in light',
    sections: [
      {
        id: 'erp', label: 'Accounts ERP', eyebrow: 'Delivered with KSSIDC', title: 'One platform for finance, people and estates',
        intro: 'Karnataka State Small Industries Development Corporation needed a single system for financial transactions, personnel, industrial estates and raw materials, replacing slow manual processes.',
        blocks: [
          { kind: 'feature', image: '', visual: 'msme-erp', alt: 'An industrial-estate plan with shed allotments filling in', eyebrow: 'Case study', title: 'An accounts ERP for small industries', paras: [
            'We built an accounts ERP that automates financial accounting, payments, journals and bank reconciliation, and handles payroll, service history and attendance.',
            'It manages inventory and raw materials, digitises industrial-estate allotments and demand forecasting, and gives leadership real-time dashboards with more than 100 analytical reports.',
          ] },
          { kind: 'stats', items: [
            { v: '1,000+', l: 'Transactions processed every month', tag: 'Case study · KSSIDC' },
            { v: '6,000', l: 'Industrial-estate allotments managed digitally', tag: 'Case study · KSSIDC' },
            { v: '3,500+', l: 'Customer records kept in one system', tag: 'Case study · KSSIDC' },
            { v: '₹3,000', l: 'Lakh in annual commercial transactions enabled', tag: 'Case study · KSSIDC' },
          ] },
        ],
      },
      {
        id: 'jobs', label: 'MSME jobs', eyebrow: 'Delivered for MSME', title: 'A job portal that connects MSMEs with talent',
        intro: 'For the MSME Development Institute, Chennai, we built msme.jobs, an employment platform linking small businesses with verified job seekers. Thousands of candidates registered and received job alerts.',
        blocks: [
          { kind: 'cards', cols: 4, items: [
            { title: 'A sourcing hub', body: 'MSMEs find skilled professionals quickly, at lower cost to hire.' },
            { title: 'Jobs that fit', body: 'Job seekers see openings matched to their skills and location.' },
            { title: 'Always informed', body: 'SMS and email updates on every application and hiring decision.' },
            { title: 'Verified candidates', body: 'Standard verification, plus career guidance to help people upskill.' },
          ] },
        ],
      },
      {
        id: 'next', label: 'Next', eyebrow: 'Next', title: 'Intelligence for industry departments',
        intro: 'Industry departments get the same foundations as every other: one trusted source for estates, allotments and accounts, then AI on top of it.',
        blocks: [
          { kind: 'cards', cols: 3, items: [
            { title: 'Ask operations data', body: 'Plain-language questions over estates, allotments and accounts.', href: '/platform/nl-to-sql' },
            { title: 'Schemes and files', body: 'Schemes, orders and files findable by meaning, with sources.', href: '/platform/document-intelligence' },
            { title: 'Department models', body: 'Small language models trained on the department’s own rules.', href: '/platform/sovereign-ai' },
          ] },
        ],
      },
    ],
    related: [
      { href: '/case-studies/msme-erp', label: 'Accounts ERP', desc: 'Finance, payroll, inventory and estates in one system.' },
      { href: '/case-studies/msme-job-portal', label: 'MSME job portal', desc: 'Connecting small businesses with verified talent.' },
      platformLink('nl-to-sql'),
    ],
  },

  /* ---------------------------------------------------------------- */
  {
    slug: 'citizen-services',
    name: 'Citizen services',
    crumb: 'Citizen services',
    description: 'Grievance redressal and service delivery built for how people actually communicate: by voice or text, in English and Kannada.',
    eyebrow: 'Citizen services',
    title: 'Government services',
    accent: 'people can simply speak to',
    lede: 'Grievance redressal and service delivery built for how people actually communicate: by voice or text, in English and Kannada, on the channels they already use.',
    image: '',
    alt: 'A sphere of light ringed by two live waveforms',
    sections: [
      {
        id: 'voice', label: 'Speak', eyebrow: 'Conversation', title: 'Speak, don’t fill in forms',
        intro: 'Many people would rather speak than type. The assistant is built for natural, full-duplex conversation, so people can explain a problem the way they would to a person.',
        blocks: [
          { kind: 'cards', cols: 3, items: [
            { title: 'Full duplex', body: 'Built to listen while it speaks, handling interruptions and pauses.' },
            { title: 'English & Kannada', body: 'Built for Indian-English accents, Kannada and code-mixed speech.' },
            { title: 'Read-back', body: 'Confirms what it understood before anything is filed.' },
          ] },
        ],
      },
      {
        id: 'channels', label: 'Channels', eyebrow: 'Channels', title: 'On the channels people already use',
        intro: 'People can send voice notes and photographs of documents. Status updates, and a callback once the matter is resolved, go back on the channel they used.',
        blocks: [
          { kind: 'cards', cols: 4, items: [
            { title: 'WhatsApp', body: 'Voice notes, text and document photos.' },
            { title: 'Web', body: 'Speak or type from any browser.' },
            { title: 'Mobile app', body: 'Inside existing service apps.' },
            { title: 'Phone', body: 'A simple call, and a callback when resolved.' },
          ] },
        ],
      },
      {
        id: 'routing', label: 'Routing', eyebrow: 'Grievance redressal', title: 'Every issue to the right officer',
        intro: 'Behind the voice, sovereign language models understand each request and make sure it reaches someone who can act on it. Typed and handwritten letters are read too, with a person checking only the fields the system flags.',
        blocks: [
          { kind: 'steps', items: [
            { title: 'Understand', body: 'Each request is understood in the person’s own words.' },
            { title: 'Separate', body: 'Several issues in one message are handled one by one.' },
            { title: 'Route', body: 'Each issue goes to the officer responsible for it.' },
            { title: 'Escalate', body: 'Cases move up the officer hierarchy when they need to.' },
            { title: 'Update', body: 'Status and a callback go back on the channel used.' },
          ] },
        ],
      },
      {
        id: 'accuracy', label: 'Accuracy', eyebrow: 'Accuracy', title: 'Facts come from records',
        blocks: [
          { kind: 'quote', text: 'The voice layer decides how it sounds, never what is true.', by: 'Design principle' },
          { kind: 'feature', image: '/media/hall.webp', alt: 'Racks of compute inside a government-controlled boundary', eyebrow: 'Sovereign', title: 'Accurate, auditable, inside India', paras: [
            'Case status, reference numbers and deadlines come only from the department’s own records, so answers stay accurate and auditable.',
            'Speech, conversation and reasoning run on open models inside a government-controlled boundary in India, with DPDP compliance and role-based access from day one.',
          ] },
        ],
      },
      {
        id: 'numbers', label: 'At a glance', eyebrow: 'At a glance', title: 'The plan in numbers',
        blocks: [
          { kind: 'stats', items: [
            { v: '2', l: 'Languages in full duplex: English and Kannada', tag: 'Pilot plan · target' },
            { v: '4', l: 'Channels: WhatsApp, web, mobile app and phone', tag: 'Proposed' },
            { v: '4', l: 'Measured quality gates before a pilot goes live', tag: 'Proposed delivery method' },
          ], note: 'Citizen-facing voice AI is at proposal and pilot stage. Figures describe the delivery plan, not live deployments.' },
        ],
      },
    ],
    related: [
      platformLink('voice-ai'),
      platformLink('document-intelligence'),
      { href: '/solutions/government', label: 'Government & public sector', desc: 'One governed intelligence layer for the State.' },
    ],
  },
];

export const getSolution = (slug: string) => SOLUTIONS.find((s) => s.slug === slug);

/* ==================================================================
   How work flows through each department: inputs, the governed
   model, the human decision, outcomes. Drawn only from the copy and
   case-study figures above.
   ================================================================== */
export const SOLUTION_FLOWS: Record<string, FlowDef> = {
  government: {
    eyebrow: 'How it flows',
    title: 'From department files to an officer’s decision',
    intro: 'Each department keeps its own systems, data ownership and authority. The model reads across them against the department’s Acts, rules and workflows, and an officer makes the decision.',
    inputs: [
      { title: 'Department systems', body: 'The systems each department already runs.' },
      { title: 'Acts, rules & orders', body: 'The rules the department works under.' },
      { title: 'Files & records', body: 'Knowledge held in files and with people.' },
      { title: 'Citizen-service data', body: 'How services are reaching people.' },
    ],
    core: { title: 'Governed department intelligence', body: 'Works from the department’s Acts, rules and workflows, inside government-controlled infrastructure in India.', ring: ['Connect', 'Govern', 'Apply rules', 'Support decisions'] },
    gate: { title: 'Officer decides', body: 'Nothing goes out without a human decision.' },
    outcomes: [
      { title: 'Leadership dashboards', body: 'What needs attention, at a glance.' },
      { title: 'Cross-department analysis', body: 'Questions that span departments, answered together.' },
      { title: 'Programme monitoring', body: 'Schemes and projects, tracked continuously.' },
      { title: 'Policy intelligence', body: 'The evidence behind a policy choice.' },
    ],
    stages: [
      'Records, rules and requests arrive from the systems departments already run.',
      'One governed model reads them in context, against the department’s own rules.',
      'An officer with the authority reviews the evidence and decides.',
      'Approved work reaches dashboards, analysis and monitoring across the State.',
    ],
  },

  'energy-utilities': {
    eyebrow: 'How it flows',
    title: 'From meters and field reports to a decision',
    intro: 'The utility’s existing systems feed one governed layer, which ranks performance, raises alerts and puts the result in front of the people who act on it.',
    inputs: [
      { title: 'Billing & metering', body: 'Demand, collection and balance data.' },
      { title: 'Field reports', body: 'Theft cases, streetlights and accidents.' },
      { title: 'Solar applications', body: 'Rooftop registrations and payments.' },
      { title: 'Audit observations', body: 'With the rules, circulars and past replies.' },
    ],
    core: { title: 'Governed utility intelligence', body: 'Connects existing systems, governs the data and makes it useful, inside government-controlled infrastructure in India.', ring: ['Connect', 'Govern', 'Rank', 'Alert'] },
    gate: { title: 'Leadership acts', body: 'Real-time alerts reach the people who decide.' },
    outcomes: [
      { title: 'Management reports', body: '75+ reports, used by 500+ people.' },
      { title: 'Subdivision ranking', body: '121 subdivisions on 17 parameters.' },
      { title: 'Solar online', body: '800+ registrations and ₹18 lakh a month.' },
      { title: 'Audit replies', body: 'Answers that cite their sources (in progress).' },
    ],
    stages: [
      'Billing, metering, field and audit data arrive from systems that keep running.',
      'One governed model connects them, ranks performance and raises alerts.',
      'Leadership sees what needs attention, and decides.',
      'Reports, rankings and collections run on the same live data.',
    ],
    labels: ['Inputs', 'Utility model', 'Leadership review', 'Outcomes'],
  },

  defence: {
    eyebrow: 'How it flows',
    title: 'Inside the perimeter, from document to decision',
    intro: 'Data, models and inference stay inside your perimeter. Nothing leaves unless allowed, and every request and response is recorded for review.',
    inputs: [
      { title: 'Internal documents', body: 'Files and knowledge held on site.' },
      { title: 'Questions from teams', body: 'Each person sees only what their clearance permits.' },
      { title: 'Mission data', body: 'Data that cannot leave the perimeter.' },
    ],
    core: { title: 'Sovereign models, air-gapped', body: 'Large and small models hosted, fine-tuned and run on your own infrastructure, with no external dependency.', ring: ['Mask', 'Check role', 'Answer from sources', 'Audit'] },
    gate: { title: 'Cleared reviewer decides', body: 'Nothing leaves unless allowed. A kill switch stops it instantly.' },
    outcomes: [
      { title: 'Sourced answers', body: 'From internal knowledge and documents.' },
      { title: 'Audit trail', body: 'Every request and response recorded.' },
      { title: 'Mission models', body: 'Trained, fine-tuned and served on site.' },
    ],
    stages: [
      'Documents, data and questions stay on site from the first step.',
      'Sovereign models read them with personal data masked and access checked.',
      'A cleared person reviews. Nothing leaves unless allowed.',
      'Answers, models and logs stay inside the perimeter.',
    ],
    labels: ['Inside the perimeter', 'Sovereign model', 'Cleared review', 'Outcomes'],
  },

  'water-infrastructure': {
    eyebrow: 'How it flows',
    title: 'From barrage to village tank, to the people who act',
    intro: 'Water movement, works progress and the irrigation network come into one shared system, so issues are caught and acted on in time.',
    inputs: [
      { title: 'Flow readings', body: 'Barrages, reservoirs and village tanks.' },
      { title: 'Works progress', body: 'Water supply works, recorded as they move.' },
      { title: 'Network map', body: 'The irrigation network on a live map.' },
      { title: 'Works files', body: 'Orders, estimates and project files.' },
    ],
    core: { title: 'One shared project system', body: 'A GIS-based system that tracks water movement and maps the irrigation network, for every agency involved.', ring: ['Track', 'Map', 'Detect', 'Alert'] },
    gate: { title: 'Stakeholders act', body: 'Automated alerts reach them in time.' },
    outcomes: [
      { title: '115 villages', body: 'With improved water supply.' },
      { title: '2.57 lakh people', body: 'With better access to water.' },
      { title: '14 km of mains', body: 'Rising mains, monitored.' },
      { title: '0.903 TMC', body: 'Of water managed.' },
    ],
    stages: [
      'Flow, progress and map data arrive, from barrages to village tanks.',
      'One GIS system tracks the movement, maps the network and spots issues.',
      'Automated alerts reach the people who can act, in time.',
      'Water reaches villages, and every agency reports from one system.',
    ],
    labels: ['Field data', 'Project system', 'Alerts & action', 'Outcomes'],
  },

  'industry-msme': {
    eyebrow: 'How it flows',
    title: 'From estate files and account books to growing industry',
    intro: 'Finance, people, estates and raw materials move into one platform, and small businesses meet verified talent, so leadership sees the whole picture in real time.',
    inputs: [
      { title: 'Transactions', body: 'Payments, journals, bank reconciliation.' },
      { title: 'Estate allotments', body: 'Industrial-estate allotments, digitised.' },
      { title: 'Personnel', body: 'Payroll, service history, attendance.' },
      { title: 'Job seekers', body: 'Verified candidates for MSMEs.' },
    ],
    core: { title: 'One platform for the corporation', body: 'Accounts, people, estates and inventory in one system, with more than 100 analytical reports.', ring: ['Automate', 'Reconcile', 'Forecast', 'Match'] },
    gate: { title: 'Leadership decides', body: 'Real-time dashboards for every decision.' },
    outcomes: [
      { title: '1,000+ transactions', body: 'Processed every month.' },
      { title: '6,000 allotments', body: 'Managed digitally.' },
      { title: '3,500+ customers', body: 'Records kept in one system.' },
      { title: 'Jobs that fit', body: 'MSMEs matched with skilled talent.' },
    ],
    stages: [
      'Transactions, allotments, personnel and job applications come in.',
      'One platform automates accounts, forecasts demand and matches talent.',
      'Leadership sees it on real-time dashboards, and decides.',
      'Small industry grows on records it can trust.',
    ],
    labels: ['Inputs', 'One platform', 'Leadership review', 'Outcomes'],
  },

  'citizen-services': {
    eyebrow: 'How it flows · Pilot plan',
    title: 'From a voice note to a resolved grievance',
    intro: 'People speak or type, in English or Kannada, on the channels they already use. Each issue reaches the officer responsible, and the answer comes back on the same channel.',
    inputs: [
      { title: 'WhatsApp', body: 'Voice notes, text and document photos.' },
      { title: 'Web', body: 'Speak or type from any browser.' },
      { title: 'Mobile app', body: 'Inside existing service apps.' },
      { title: 'Phone & letters', body: 'A call, or a typed or handwritten letter.' },
    ],
    core: { title: 'Sovereign language models', body: 'Understand each request in the person’s own words, inside a government-controlled boundary in India.', ring: ['Understand', 'Separate', 'Route', 'Escalate'] },
    gate: { title: 'The right officer acts', body: 'Cases move up the hierarchy when they need to.' },
    outcomes: [
      { title: 'Status updates', body: 'On the channel the person used.' },
      { title: 'Callback', body: 'Once the matter is resolved.' },
      { title: 'Facts from records', body: 'Status, references and deadlines, auditable.' },
    ],
    stages: [
      'People speak or type, in English or Kannada, on the channel they already use.',
      'Sovereign models understand each request and separate the issues in it.',
      'Each issue reaches the officer responsible, and escalates when needed.',
      'Status and a callback go back on the channel used.',
    ],
  },
};

/* ==================================================================
   Buyer side of each solution page: the hero diagram, the questions a
   procurement and compliance team asks, and one verb to act on.
   Answers restate the copy above and the platform's security design.
   ================================================================== */
export type SolutionBuy = {
  viz: HeroVizKind;
  faq: FaqItem[];
  act: { fact: string; title: string; body: string; label: string };
};

const HOSTING_A = 'Only inside a government-controlled boundary in India, such as State or MeitY-empanelled facilities and STPI. We architect, deploy and manage the AI stack within it, while the hosting environment itself stays under government control. Data and models do not leave that boundary.';
const ISO_A = 'Bharath Lighthouse is ISO/IEC 27001:2022 certified for information security management. On top of that, the platform design adds role-based access, audit logs, masking of identifying details, outbound control with a kill switch, and quantum-safe encryption.';

export const SOLUTION_BUY: Record<string, SolutionBuy> = {
  government: {
    viz: 'state',
    faq: [
      { q: 'Where will our data and models live?', a: HOSTING_A },
      { q: 'Do we have to replace the systems we already run?', a: 'No. Existing systems keep running underneath. The intelligence layer connects to them, governs the data and makes it usable, then pushes results back into the same systems.' },
      { q: 'Who makes the final decision?', a: 'An officer. The system retrieves, drafts and recommends from the department’s Acts, rules and orders, but nothing goes out without a human decision. Each officer sees only what their role, designation and delegation of powers permit.' },
      { q: 'Can audit and vigilance check what the AI did?', a: 'Yes. Every request and response is logged, and every answer carries references to the exact source documents, so it can be checked against the original. Audit trails and role-based access are part of the architecture, not an add-on.' },
      { q: 'Are we locked in to one vendor or one model?', a: 'Department models are hosted, fine-tuned and run on the government’s own infrastructure, and each department keeps ownership of its data and systems. The proposed framework sets common State standards for data, APIs, AI and security, so components can be reused across departments.' },
      { q: 'How do we start, and what will it cost?', a: 'With three to five high-impact use cases, measured against clear outcomes. Scope, compute and rates depend on the department and are shared on request. Where it fits, CPU-first inference on existing servers reduces the new hardware needed.' },
      { q: 'What security certification do you hold?', a: ISO_A },
    ],
    act: { fact: '100+ government departments served across AI and other projects', title: 'Map your first department use case', body: 'Tell us where your department loses the most time, and we will scope the first use cases with you.', label: 'Map your first use case' },
  },

  'energy-utilities': {
    viz: 'grid',
    faq: [
      { q: 'Do our billing and metering systems change?', a: 'No. They keep running as they are. The intelligence layer reads from them and governs the data; nothing is ripped out.' },
      { q: 'Has this been done at a utility before?', a: 'Yes, with BESCOM: a utility management information system with 75+ reports used by 500+ people, online rooftop solar applications processing 800+ registrations a month, and objective ranking of 121 subdivisions on 17 parameters.' },
      { q: 'How is subdivision ranking kept objective?', a: 'Every subdivision is scored automatically on the same set of parameters, 17 at BESCOM, across 28 divisions, 9 circles and 3 zones. Leadership receives real-time alerts, so attention goes where the numbers point, not where reports are loudest.' },
      { q: 'Where does utility data sit?', a: 'Models and data stay inside government-controlled infrastructure in India, with role-based access and a full audit trail. Models trained on your operations stay with you.' },
      { q: 'Can managers ask questions of collections data?', a: 'That work is in progress: plain-language questions over demand, collection and balance data at a power-distribution utility, answered from the utility’s own database rather than a spreadsheet stitched together by hand.' },
      { q: 'What about audit paragraphs?', a: 'Also in progress: audit observations linked to the rules, circulars and past replies behind them, with answers that cite their sources, so replies can be prepared faster and checked line by line.' },
    ],
    act: { fact: '121 subdivisions ranked on 17 parameters · BESCOM', title: 'Put your utility on trusted, real-time data', body: 'Bring the reports that take longest today. We connect them to the systems you already run and show what changes.', label: 'Plan a utility pilot' },
  },

  defence: {
    viz: 'perimeter',
    faq: [
      { q: 'Does anything need an internet connection?', a: 'No. Environments are designed with no external dependency: on-premise, disconnected deployments where models cannot be reached from outside the boundary.' },
      { q: 'Who controls what leaves the environment?', a: 'You do. Outbound control means nothing leaves unless allowed, and a kill switch stops the service instantly.' },
      { q: 'How is access limited?', a: 'Role-based access: each person sees only what their role and clearance permit. Identifying details are masked before they reach any model.' },
      { q: 'Can every answer be reviewed later?', a: 'Yes. Every request and response is recorded in audit logs for review, and assistants answer from your internal knowledge and documents.' },
      { q: 'What compute does it need?', a: 'Our designs specify NVIDIA Blackwell Ultra-class accelerators, with high-performance storage, a model registry, monitoring, backup and disaster recovery. Suitable models can also run on standard CPU servers with Kompact AI from Ziroh Labs, reducing dependence on scarce accelerators.' },
      { q: 'Who builds and runs it?', a: 'Our engineers work alongside your teams, from the first roadmap to on-site deployment and production. Each environment is configured to the organisation’s own security standards.' },
    ],
    act: { fact: 'No public path to models · outbound control · kill switch', title: 'Design an environment where data cannot leave', body: 'A confidential conversation about your perimeter, your models and the controls your security team needs to see.', label: 'Request a confidential briefing' },
  },

  'water-infrastructure': {
    viz: 'canal',
    faq: [
      { q: 'What exactly does the system track?', a: 'Water movement from barrages to reservoirs and village tanks, progress on water supply works, and the irrigation network drawn on a live geographic map.' },
      { q: 'Has it been delivered?', a: 'Yes, for Cauvery Neeravari Nigam Limited: 115 villages with improved water supply, 2.57 lakh people with better access to water, 14 km of rising mains monitored and 0.903 TMC of water managed.' },
      { q: 'Who is alerted, and when?', a: 'Stakeholders receive automated alerts so issues are caught and acted on in time, instead of surfacing in the next manual report.' },
      { q: 'Can several agencies use the same system?', a: 'Yes. Every agency involved reports from one central system, with interactive dashboards and real-time analytics for planning.' },
      { q: 'Can we ask questions of project data?', a: 'That is the next step on the same foundations: plain-language questions over works, assets and water data, works files searchable by meaning with sources, and early warning of risks and anomalies.' },
      { q: 'Where is the data held?', a: 'AI work runs inside government-controlled infrastructure in India, with role-based access and audit logs on every request.' },
    ],
    act: { fact: '115 villages · 2.57 lakh people · CNNL', title: 'See every work and asset on one live map', body: 'From barrages to village tanks: tell us which network you run, and we will show how it looks in one shared system.', label: 'Map your network' },
  },

  'industry-msme': {
    viz: 'estate',
    faq: [
      { q: 'What does the accounts platform cover?', a: 'Financial accounting, payments, journals and bank reconciliation; payroll, service history and attendance; inventory and raw materials; and industrial-estate allotments with demand forecasting.' },
      { q: 'Has it run at scale?', a: 'At KSSIDC it processes 1,000+ transactions a month, manages 6,000 industrial-estate allotments digitally, keeps 3,500+ customer records in one system and enables ₹3,000 lakh in annual commercial transactions.' },
      { q: 'What does leadership see?', a: 'Real-time dashboards with more than 100 analytical reports, instead of figures assembled by hand at month end.' },
      { q: 'How are job seekers verified on the MSME portal?', a: 'Standard verification, plus career guidance to help people upskill. Applicants and employers get SMS and email updates on every application and hiring decision.' },
      { q: 'Can we add AI later?', a: 'Yes, on the same foundations: plain-language questions over estates, allotments and accounts; schemes and files findable by meaning; and small language models trained on the department’s own rules.' },
      { q: 'Where will AI run?', a: 'Inside government-controlled infrastructure in India, with role-based access and audit logs on every request.' },
    ],
    act: { fact: '6,000 estate allotments managed digitally · KSSIDC', title: 'Run the corporation on one trusted system', body: 'Finance, people, estates and raw materials in one place, with dashboards leadership can act on.', label: 'Plan your platform' },
  },

  'citizen-services': {
    viz: 'grievance',
    faq: [
      { q: 'Is this live today?', a: 'Citizen-facing voice AI is at proposal and pilot stage. The plan is a bilingual pilot in English and Kannada, with four measured quality gates before anything goes live.' },
      { q: 'Which languages does it handle?', a: 'English and Kannada, including Indian-English accents and code-mixed speech, in full duplex: it listens while it speaks and handles interruptions and pauses.' },
      { q: 'Could the assistant give wrong case details?', a: 'Case status, reference numbers and deadlines come only from the department’s own records. The voice layer decides how it sounds, never what is true.' },
      { q: 'Where does speech data go?', a: 'Speech, conversation and reasoning run on open models inside a government-controlled boundary in India, with no public path to the models, DPDP compliance and role-based access from day one.' },
      { q: 'What about letters and photographs?', a: 'Typed and handwritten letters are read too, with a person checking only the fields the system flags. People can also send voice notes and photographs of documents.' },
      { q: 'How does a case reach the right officer?', a: 'Each request is understood in the person’s own words, several issues are separated, each goes to the officer responsible, and cases move up the hierarchy when needed. Status and a callback go back on the channel used.' },
    ],
    act: { fact: 'English and Kannada, in full duplex · pilot plan', title: 'Let people simply speak to government', body: 'Plan a bilingual pilot with measured quality gates, on the channels your citizens already use.', label: 'Plan a voice pilot' },
  },
};
