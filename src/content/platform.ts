import type { Card, Stat } from '@/components/page/Kit';
import type { Capability, CompareRow, Proof, Qa, Tier } from '@/components/story/platform/Template';

/* ==================================================================
   Content model shared by the Platform and Solutions pages.
   Every figure carries the status the claims register gives it
   (programme target, proposed, prototype, case study).
   ================================================================== */

export type Block =
  | { kind: 'cards'; cols?: 2 | 3 | 4; items: Card[] }
  | { kind: 'steps'; items: { title: string; body: string }[] }
  | { kind: 'feature'; image: string; alt: string; eyebrow: string; title: string; paras: string[]; flip?: boolean; scene?: 'islands'; visual?: string }
  | { kind: 'stats'; items: Stat[]; note?: string }
  | { kind: 'layers'; items: { tag: string; title: string; parts: string[] }[] }
  | { kind: 'quote'; text: string; by?: string }
  | { kind: 'logos'; label: string; names: string[] }
  | { kind: 'note'; text: string };

export type PageSection = { id: string; label: string; eyebrow: string; title: string; intro?: string; blocks: Block[] };

export type ContentPage = {
  slug: string;
  name: string;
  crumb: string;
  description: string;
  eyebrow: string;
  title: string;
  accent: string;
  lede: string;
  image: string;
  alt: string;
  position?: string;
  sections: PageSection[];
  related: { href: string; label: string; desc: string }[];
  cta?: { title: string; body: string };
};

export const SIX_LAYERS = [
  { tag: 'Layer 01', title: 'User & access', parts: ['Officer interface', 'Department dashboard', 'Admin console', 'Secure external access'] },
  { tag: 'Layer 02', title: 'Applications & channels', parts: ['Web', 'Mobile', 'e-Office & workflow integration', 'Citizen and department service apps'] },
  { tag: 'Layer 03', title: 'Orchestration', parts: ['Analyses each question', 'Applies policy rules', 'Retrieves the right sources', 'Builds context', 'Composes the response'] },
  { tag: 'Layer 04', title: 'Neural AI core', parts: ['Department models', 'Context-aware', 'Explainable', 'Human reviewed', 'Quantum-safe'] },
  { tag: 'Layer 05', title: 'Knowledge', parts: ['Government documents', 'Acts, rules & circulars', 'Department databases', 'Single source of truth'] },
  { tag: 'Layer 06', title: 'Sovereignty, security & governance', parts: ['Government-approved hosting', 'Role-based access', 'Audit logs', 'Privacy by design', 'Human oversight'] },
];

const PLATFORM_LINKS = {
  'sovereign-ai': { href: '/platform/sovereign-ai', label: 'Sovereign AI Stack', desc: 'Department models that never leave your boundary.' },
  'voice-ai': { href: '/platform/voice-ai', label: 'Conversational Voice AI', desc: 'Full-duplex voice in English and Kannada.' },
  'document-intelligence': { href: '/platform/document-intelligence', label: 'Document Intelligence', desc: 'Every Act, order and file, instantly findable.' },
  'nl-to-sql': { href: '/platform/nl-to-sql', label: 'NL to SQL', desc: 'Ask your department’s data in plain language.' },
  'ai-dashboards': { href: '/platform/ai-dashboards', label: 'AI Dashboards', desc: 'Attention where it is needed, before problems grow.' },
} as const;
type PlatformKey = keyof typeof PLATFORM_LINKS;
/** 'decision-analytics' was split into NL to SQL and AI dashboards; the old key still resolves (to NL to SQL) for older callers. */
export const platformLink = (slug: PlatformKey | 'decision-analytics') => PLATFORM_LINKS[slug === 'decision-analytics' ? 'nl-to-sql' : slug];
const siblings = (slug: PlatformKey) => (Object.keys(PLATFORM_LINKS) as PlatformKey[]).filter((k) => k !== slug).map((k) => PLATFORM_LINKS[k]);

export const PLATFORM: ContentPage[] = [
  /* ---------------------------------------------------------------- */
  {
    slug: 'sovereign-ai',
    name: 'Sovereign AI Stack',
    crumb: 'Sovereign AI Stack',
    description: 'Air-gapped, department-specific language models, trained on your own knowledge and served on infrastructure your government controls.',
    eyebrow: 'Sovereign AI Stack',
    title: 'Sovereign AI that',
    accent: 'never leaves your boundary',
    lede: 'Air-gapped, department-specific language models, trained on your own knowledge and served on infrastructure your government controls.',
    image: '/media/coretop.webp',
    alt: 'The sovereign AI architecture seen from above, ringed by its security boundary',
    sections: [
      {
        id: 'why', label: 'Why sovereign', eyebrow: 'Why not public AI?', title: 'Sensitive work needs models you own',
        intro: 'Public AI services raise real concerns for sensitive government work. Departments need models they own, hosted where they decide, with every answer traceable to its source.',
        blocks: [
          { kind: 'cards', cols: 3, items: [
            { title: 'Data sovereignty', body: 'Information in public services may be accessed across borders, creating regulatory exposure.' },
            { title: 'Information leaves control', body: 'Sensitive records may leave the environments government controls, with no way to call them back.' },
            { title: 'Little explainability', body: 'Public models offer limited explanation of their answers and little governance or audit control.' },
          ] },
        ],
      },
      {
        id: 'models', label: 'Department models', eyebrow: 'Small models', title: 'Built for one department, not for everyone',
        intro: 'Instead of one generic model, we build focused small language models aligned to each department’s structure and its language of governance. Larger open models are used where a task needs them.',
        blocks: [
          { kind: 'feature', image: '/media/core.webp', alt: 'A glass core at the centre of the architecture stack', eyebrow: 'Context', title: 'Answers that reflect how the department actually works', paras: [
            'Each model learns the department’s legal and policy context, its organisation, its processes, its past decisions and its data.',
            'The result is a custom-trained model that runs inside your boundary and understands government before it supports government.',
          ] },
          { kind: 'cards', cols: 3, items: [
            { title: 'Laws & rules', body: 'The Acts, rules, government orders and circulars the department works under.' },
            { title: 'Hierarchy & delegation', body: 'Who holds which powers, and how approvals move through the organisation.' },
            { title: 'Roles & responsibilities', body: 'What each post is accountable for, so answers fit the person asking.' },
            { title: 'Workflows & processes', body: 'How files, applications and cases actually move from desk to desk.' },
            { title: 'Decisions & records', body: 'Historical decisions and records, kept as institutional memory.' },
            { title: 'Schemes, projects & data', body: 'The programmes the department runs and the data behind them.' },
          ] },
        ],
      },
      {
        id: 'build', label: 'How it is built', eyebrow: 'Method', title: 'Five steps to a department model',
        intro: 'Every department model follows the same disciplined path, with people reviewing the work at the end of it.',
        blocks: [
          { kind: 'steps', items: [
            { title: 'Collect', body: 'Acts, rules, orders, schemes, files, reports and legacy records.' },
            { title: 'Annotate', body: 'Classify, tag and extract the key entities and relationships.' },
            { title: 'Structure', body: 'Map the knowledge to hierarchy, processes and roles.' },
            { title: 'Train', body: 'Fine-tune custom models on department knowledge and workflows.' },
            { title: 'Validate', body: 'Human review, accuracy checks and continuous improvement.' },
          ] },
          { kind: 'quote', text: 'We do not build AI for demonstration. We build AI for real operational problems.', by: 'Bharath Lighthouse' },
        ],
      },
      {
        id: 'architecture', label: 'Architecture', eyebrow: 'Architecture', title: 'Six layers, from screen to source',
        intro: 'Six layers work together, from the officer’s screen down to the department’s knowledge, all of it inside a sovereignty, security and governance layer.',
        blocks: [{ kind: 'layers', items: SIX_LAYERS }],
      },
      {
        id: 'boundary', label: 'Air-gapped', eyebrow: 'Air-gapped by design', title: 'Models, data and logs stay inside one boundary',
        intro: 'There is no public path to the models, outbound traffic is controlled, and a kill switch is built in. Encryption and key protection are quantum-safe.',
        blocks: [
          { kind: 'feature', flip: true, image: '/media/hall.webp', alt: 'An aisle of GPU racks inside a secure boundary', eyebrow: 'Sovereign boundary', title: 'Hosted only where government decides', paras: [
            'Models are trained and served on infrastructure your government controls in India. No data leaves the sovereign boundary.',
            'Role-based access, audit logs and privacy by design apply to every request, so every answer can be traced and defended.',
          ] },
          { kind: 'cards', cols: 3, items: [
            { title: 'No public path', body: 'The models cannot be reached from the public internet.', href: '/air-gapped' },
            { title: 'Controlled outbound traffic', body: 'Nothing leaves the boundary unless it is explicitly allowed.' },
            { title: 'Built-in kill switch', body: 'The service can be stopped instantly if anything looks wrong.' },
            { title: 'Role-based access', body: 'Each officer sees only what their role permits.' },
            { title: 'Audit logs', body: 'Every request and response is recorded for review.' },
            { title: 'Quantum-safe protection', body: 'Encryption and key management built for the decades ahead.' },
          ] },
        ],
      },
      {
        id: 'numbers', label: 'At a glance', eyebrow: 'At a glance', title: 'The stack in numbers',
        blocks: [
          { kind: 'stats', items: [
            { v: '6', l: 'Layers in the sovereign architecture', tag: 'Design' },
            { v: '5', l: 'Steps to build each department model', tag: 'Method' },
            { v: '0', l: 'Third-party AI services in the serving path', tag: 'Design principle' },
          ], note: 'These figures describe the platform’s design. Each deployment is scoped with the department it serves.' },
        ],
      },
    ],
    related: siblings('sovereign-ai'),
  },

  /* ---------------------------------------------------------------- */
  {
    slug: 'voice-ai',
    name: 'Conversational Voice AI',
    crumb: 'Conversational Voice AI',
    description: 'Full-duplex conversation in English and Kannada, running on sovereign models, so people can simply speak to government services.',
    eyebrow: 'Conversational Voice AI',
    title: 'Voice AI that',
    accent: 'listens while it speaks',
    lede: 'Full-duplex conversation in English and Kannada, running on sovereign models, so people can simply speak to government services.',
    image: '/media/voice.webp',
    alt: 'A voice instrument drawn as a blueprint: a ring of frequency bars with a listening path in and a speaking path out',
    sections: [
      {
        id: 'duplex', label: 'Full duplex', eyebrow: 'Full duplex', title: 'Natural conversation, not turn-taking',
        intro: 'Most voice systems wait for silence before they reply. Ours is built to listen and speak at the same time, so people can interrupt, correct themselves or pause to think, as they would with a person.',
        blocks: [
          { kind: 'cards', cols: 3, items: [
            { title: 'Listens while it speaks', body: 'Hearing and speaking happen together, so the conversation never stalls.' },
            { title: 'Handles interruptions and pauses', body: 'People can cut in, change their mind or stop to think without starting over.' },
            { title: 'Reads back before acting', body: 'Before anything is filed or acted on, the assistant confirms what it understood.' },
          ] },
        ],
      },
      {
        id: 'languages', label: 'Languages', eyebrow: 'Languages', title: 'English, Kannada and everything in between',
        intro: 'Many people would rather speak than type, and many mix Kannada with English in the same breath. It is built for the way they actually talk.',
        blocks: [
          { kind: 'cards', cols: 3, items: [
            { title: 'Kannada', body: 'Spoken naturally, with local names and places.' },
            { title: 'English', body: 'Including the way English is spoken across India.' },
            { title: 'Both at once', body: 'Switch languages mid-sentence and it keeps up.' },
          ] },
        ],
      },
      {
        id: 'channels', label: 'Channels', eyebrow: 'Channels', title: 'Every channel, one assistant',
        intro: 'People reach the same assistant by voice or text. They can send voice notes and photographs of documents. Status updates, and a callback once the matter is resolved, go back on the channel they used.',
        blocks: [
          { kind: 'cards', cols: 4, items: [
            { title: 'WhatsApp', body: 'Voice notes, text and document photos, on the app people already use.' },
            { title: 'Web', body: 'Speak or type from any browser, with nothing to install.' },
            { title: 'Mobile app', body: 'The same assistant inside government service apps.' },
            { title: 'Phone', body: 'A simple call, for people who prefer to talk.' },
          ] },
        ],
      },
      {
        id: 'facts', label: 'Facts from records', eyebrow: 'Accuracy', title: 'Facts come from records, not from the voice',
        intro: 'Case status, reference numbers and deadlines come only from the department’s own records, so answers stay accurate and auditable.',
        blocks: [
          { kind: 'quote', text: 'The voice layer decides how it sounds, never what is true.', by: 'Design principle' },
          { kind: 'cards', cols: 3, items: [
            { title: 'Understands each request', body: 'Sovereign language models work out what the person needs, in their own words.' },
            { title: 'Separates multiple issues', body: 'One message can carry several concerns; each is handled on its own.' },
            { title: 'Routes to the right officer', body: 'Every issue reaches the officer responsible for it, with the context attached.' },
          ] },
        ],
      },
      {
        id: 'sovereign', label: 'Sovereign', eyebrow: 'Sovereign end to end', title: 'Speech, conversation and reasoning inside the boundary',
        blocks: [
          { kind: 'feature', image: '/media/hall.webp', alt: 'Racks of sovereign compute inside a government-controlled boundary', eyebrow: 'No third-party AI', title: 'Open models, government-controlled infrastructure', paras: [
            'Speech recognition, conversation and reasoning all run on open models inside a government-controlled boundary in India. No third-party AI service sits in the serving path, and there are no per-use limits.',
            'Role-based access, DPDP compliance and controlled outbound traffic are part of the platform from day one.',
          ] },
        ],
      },
      {
        id: 'numbers', label: 'At a glance', eyebrow: 'At a glance', title: 'The plan in numbers',
        blocks: [
          { kind: 'stats', items: [
            { v: '2', l: 'Languages in full duplex: English and Kannada', tag: 'Pilot plan · target' },
            { v: '4', l: 'Channels: WhatsApp, web, mobile app and phone', tag: 'Proposed' },
          ], note: 'Conversational Voice AI is at proposal and pilot stage. Figures describe the delivery plan, not live deployments.' },
        ],
      },
    ],
    related: siblings('voice-ai'),
  },

  /* ---------------------------------------------------------------- */
  {
    slug: 'document-intelligence',
    name: 'Document Intelligence',
    crumb: 'Document Intelligence',
    description: 'Search and understand Acts, government orders, circulars, audit paras and legacy records, with answers that cite their sources.',
    eyebrow: 'Document Intelligence',
    title: 'Every Act, order and file,',
    accent: 'instantly findable',
    lede: 'Search and understand Acts, government orders, circulars, audit paras and legacy records, with answers that cite their sources.',
    image: '/media/network.webp',
    alt: 'A map of India traced in light, with records flowing between cities',
    sections: [
      {
        id: 'read', label: 'Read everything', eyebrow: 'Ingestion', title: 'Read everything, including scans',
        intro: 'Decades of paper and digital files become searchable records. The platform reads, classifies and structures them, and a person checks only the fields the system flags as uncertain.',
        blocks: [
          { kind: 'steps', items: [
            { title: 'Read', body: 'PDFs, scanned records, circulars, notes, and typed or handwritten letters.' },
            { title: 'Classify', body: 'Each document is sorted by type, subject and department.' },
            { title: 'Extract', body: 'Names, dates, file numbers and departments are pulled out automatically.' },
            { title: 'Structure', body: 'Everything becomes a search-ready record linked to its source.' },
            { title: 'Check', body: 'A person reviews only the fields flagged as uncertain.' },
          ] },
        ],
      },
      {
        id: 'answers', label: 'Answers', eyebrow: 'Answers with references', title: 'Every answer points to its source',
        intro: 'Ask a question in plain language and get an answer drawn from the department’s Acts, rules, policies and government orders.',
        blocks: [
          { kind: 'feature', image: '/media/core.webp', alt: 'Layers of department knowledge feeding a central core', eyebrow: 'Sourced', title: 'Easy to check, easy to defend', paras: [
            'Every answer carries references to the exact source documents, so officers can check it against the original.',
            'That keeps responses aligned with policy and easy to defend in review or audit.',
          ] },
        ],
      },
      {
        id: 'audit', label: 'Audit & compliance', eyebrow: 'Audit & compliance', title: 'Responses start from the full record',
        intro: 'Audit observations, circulars and past replies are linked to the rules and decisions behind them. We are applying this approach to audit paragraphs in the power-distribution sector.',
        blocks: [
          { kind: 'cards', cols: 3, items: [
            { title: 'Observations linked', body: 'Each audit observation is connected to the rules and decisions it concerns.' },
            { title: 'Precedent at hand', body: 'Circulars and earlier replies on the same subject surface together.' },
            { title: 'No manual hunt', body: 'Preparing a response starts from the full record, not a search through files.' },
          ] },
        ],
      },
      {
        id: 'retrieval', label: 'Retrieval', eyebrow: 'Contextual retrieval', title: 'Find files by meaning, not just keyword',
        intro: 'Files, orders, schemes, circulars and legacy records come up by what they are about, with every search leaving an audit trail.',
        blocks: [
          { kind: 'cards', cols: 4, items: [
            { title: 'Search by meaning', body: 'Ask the way you think; the right files come up even without the exact words.' },
            { title: 'Tags & previews', body: 'Automatic tagging and previews show what a file holds before you open it.' },
            { title: 'Related references', body: 'Connected orders, circulars and decisions appear alongside the result.' },
            { title: 'Role-based access', body: 'Every officer sees only what their role permits, and every search is logged.' },
          ] },
        ],
      },
      {
        id: 'notes', label: 'Notes & briefs', eyebrow: 'Drafting', title: 'Smart notes and officer briefs',
        blocks: [
          { kind: 'feature', flip: true, image: '/media/build.webp', alt: 'A government building rising from its foundations', eyebrow: 'Institutional memory', title: 'Knowledge that stays when people move on', paras: [
            'The same knowledge drafts structured, compliant notes, replies and summaries, drawn from rules, past communications and circulars.',
            'Newly posted officers receive role-specific briefings on key files, schemes, deadlines, responsibilities and past decisions. That reduces dependence on manual handovers and keeps institutional memory intact.',
          ] },
        ],
      },
      {
        id: 'numbers', label: 'Impact', eyebrow: 'Impact', title: 'Designed to give officers time back',
        blocks: [
          { kind: 'stats', items: [
            { v: '40–60%', l: 'Reduction in time spent searching for information', tag: 'Programme target' },
            { v: '30–50%', l: 'Faster note and report preparation', tag: 'Programme target' },
          ], note: 'Percentages are design targets, to be measured against each department’s baseline.' },
        ],
      },
    ],
    related: siblings('document-intelligence'),
  },
];

export const getPlatform = (slug: string) => PLATFORM.find((p) => p.slug === slug);

/* ==================================================================
   Product-page parts for the Platform pages (proof strip, problems,
   numbered capabilities, comparison, plans, buyer questions, CTA).
   `order` lists what the page shows after the proof strip: template
   parts by key, the pinned storyline by its id, and any section id
   from the page above. Figures come only from the claims register.
   ================================================================== */

export type PlatformPlus = {
  proof: Proof[];
  proofNote?: string;
  story: { id: string; label: string };
  why?: { eyebrow: string; title: string; intro: string; items: Card[] };
  capabilities: { eyebrow: string; title: string; intro?: string; items: Capability[] };
  compare: { eyebrow: string; title: string; intro?: string; ours: string; usual: string; rows: CompareRow[] };
  plans: { eyebrow: string; title: string; intro?: string; items: Tier[]; note?: string };
  faq: { eyebrow: string; title: string; intro?: string; items: Qa[] };
  cta: { title: string; body: string; verb: string };
  order: string[];
};

const ISO: Proof = { v: 'ISO 27001', l: 'Information security certified to ISO/IEC 27001:2022', tag: 'Certified' };

export const PLATFORM_PLUS: Record<string, PlatformPlus> = {
  'voice-ai': {
    proof: [
      { v: '2', l: 'Languages in full duplex: English and Kannada, including code-mixed speech', tag: 'Pilot plan · target' },
      { v: '4', l: 'Channels on one assistant: WhatsApp, web, mobile app and phone', tag: 'Proposed' },
      ISO,
      { v: '0', l: 'Third-party AI services in the serving path', tag: 'Design principle' },
    ],
    proofNote: 'Sovereign full-duplex voice is at proposal and pilot stage. These figures describe the plan.',
    story: { id: 'duplex', label: 'Full duplex' },
    why: {
      eyebrow: 'The problem', title: 'People talk. Most voice systems wait.',
      intro: 'Phone menus and voice bots take turns: speak, wait, listen, repeat. That is not how people talk, and it is not how they ask for help.',
      items: [
        { title: 'They wait for silence', body: 'Most systems reply only after you stop. Pause to think and they jump in; keep talking and they miss it.' },
        { title: 'They cannot be interrupted', body: 'Once a bot starts speaking, the caller has to wait it out, even when the answer is already going wrong.' },
        { title: 'They expect one language', body: 'Many people mix Kannada and English in one sentence. A system built for one language loses the meaning.' },
        { title: 'They guess at facts', body: 'A voice model answering from memory can sound certain and still be wrong about a status or a number.' },
      ],
    },
    capabilities: {
      eyebrow: 'Capabilities', title: 'Built for the way people talk',
      items: [
        { title: 'Hears you while it talks', body: 'The microphone stays open. Hearing and speaking run at the same time, so the conversation does not stall.', outcome: 'No turn-taking.' },
        { title: 'Stops when you cut in', body: 'When a caller interrupts, the reply stops at once and the assistant changes course from what was just said.', outcome: 'People stay in charge.' },
        { title: 'Follows code-mixed speech', body: 'Built for Indian-English accents, Kannada, and both in one breath, the way people actually speak.', outcome: 'Speak the way you speak.' },
        { title: 'Reads back before acting', body: 'Before anything is filed, the assistant repeats what it understood, reference numbers included, and asks for confirmation.', outcome: 'Nothing filed by mistake.' },
      ],
    },
    compare: {
      eyebrow: 'Compared', title: 'Full duplex vs the usual voice bot',
      intro: 'The voice layer decides how the assistant sounds, never what is true.',
      ours: 'Full-duplex voice AI', usual: 'Typical voice bot',
      rows: [
        { k: 'Listens while it is speaking', ours: 'yes', usual: 'no' },
        { k: 'Stops the moment the caller cuts in', ours: 'yes', usual: 'no' },
        { k: 'Understands Kannada and English in one sentence', ours: 'yes', usual: 'part' },
        { k: 'Reads details back before filing', ours: 'yes', usual: 'part' },
        { k: 'Runs inside a government-controlled boundary', ours: 'yes', usual: 'no' },
      ],
    },
    plans: {
      eyebrow: 'How we engage', title: 'Start with one service. Grow channel by channel.',
      items: [
        { tag: 'Start', name: 'Pilot', body: 'One service in English and Kannada, tested with real callers before anyone relies on it.', points: ['Agreed checks before going live', 'A go or no-go decision with the department', 'Sign-off by a nodal officer'] },
        { tag: 'Scale', name: 'More services, more channels', body: 'Proven flows extend to more services, on WhatsApp, web, app and phone, through one assistant.', points: ['Voice notes and document photos', 'Updates on the channel people used', 'A callback once the matter is resolved'] },
        { tag: 'Run', name: 'Department operations', body: 'The assistant runs inside the government boundary and passes every issue to the officer responsible.', points: ['Role-based access and audit logs', 'Quality checks continue after launch'] },
      ],
      note: 'Scoped with each department. Rates on request.',
    },
    faq: {
      eyebrow: 'Questions', title: 'What your IT and procurement teams will ask',
      items: [
        { q: 'Where do recordings and transcripts stay?', a: 'Inside a government-controlled boundary in India. No third-party AI service is involved.' },
        { q: 'Can the assistant make up a status or a number?', a: 'It is designed not to. Status, reference numbers and deadlines come from the department’s own records, and are read back before anything is acted on.' },
        { q: 'Which languages does it handle?', a: 'English and Kannada, including both in the same sentence.' },
        { q: 'How is quality proven before it goes live?', a: 'With a pilot on one service, checked against measures agreed with the department, ending in a go or no-go decision.' },
        { q: 'Does it replace our helpline or existing systems?', a: 'No. It connects to them. Each issue is routed to the officer responsible with its context attached, and updates go back on the channel the person used.' },
        { q: 'Are there per-call or per-use limits?', a: 'The models run on infrastructure the government controls, so no third-party AI service sets per-use limits. Capacity is planned with the department while the pilot is scoped.' },
        { q: 'Is Bharath Lighthouse certified for information security?', a: 'Yes, to ISO/IEC 27001:2022. Role-based access, audit logs, DPDP compliance and controlled outbound traffic are part of the platform from day one.' },
      ],
    },
    cta: { title: 'Hear it on one of your services', body: 'Start with a single service in English and Kannada, and hear it with your own callers.', verb: 'Plan a voice pilot' },
    order: ['duplex', 'why', 'capabilities', 'languages', 'channels', 'compare', 'sovereign', 'plans', 'faq'],
  },

  'sovereign-ai': {
    proof: [
      { v: '6', l: 'Layers in the sovereign architecture, from the officer’s screen to the knowledge', tag: 'Design' },
      { v: '5', l: 'Steps to build each department model', tag: 'Method' },
      { v: '0', l: 'Third-party AI services in the serving path', tag: 'Design principle' },
      ISO,
    ],
    story: { id: 'boundary', label: 'Air-gapped' },
    capabilities: {
      eyebrow: 'Capabilities', title: 'You own the model. You hold the keys.',
      items: [
        { title: 'Department models', body: 'Small language models built for one department’s Acts, hierarchy, workflows and past decisions, not for everyone.', outcome: 'Answers that fit the department.' },
        { title: 'Open models where needed', body: 'Larger open models take on tasks that need them, served on the same government-controlled infrastructure.', outcome: 'No rented intelligence.' },
        { title: 'No public path', body: 'The models cannot be reached from the public internet, and outbound traffic stops unless it is explicitly allowed.', outcome: 'Nothing leaves the boundary.' },
        { title: 'Access by role', body: 'Each officer sees only what their role, jurisdiction and delegated powers permit, on every request.', outcome: 'The right answer for the right person.' },
        { title: 'Every request logged', body: 'Every question and answer is written to an audit log, together with the sources it drew on.', outcome: 'Every answer can be defended.' },
        { title: 'Kill switch, quantum-safe keys', body: 'The service can be stopped instantly, and encryption and key protection are built for the decades ahead.', outcome: 'Control stays with government.' },
      ],
    },
    compare: {
      eyebrow: 'Compared', title: 'Sovereign stack vs a public AI service',
      ours: 'Sovereign AI Stack', usual: 'Public AI service',
      rows: [
        { k: 'Models and data stay in India, on government-controlled infrastructure', ours: 'yes', usual: 'no' },
        { k: 'Trained on the department’s own Acts, orders and records', ours: 'yes', usual: 'part' },
        { k: 'No public path to the models', ours: 'yes', usual: 'no' },
        { k: 'Every request and answer in an audit log the department holds', ours: 'yes', usual: 'part' },
        { k: 'Access scoped by role and delegated powers', ours: 'yes', usual: 'part' },
        { k: 'Can be stopped instantly by the department', ours: 'yes', usual: 'no' },
        { k: 'No per-use limits set by a third party', ours: 'yes', usual: 'no' },
      ],
    },
    plans: {
      eyebrow: 'Rollout', title: 'Institutionalise. Demonstrate. Scale.',
      items: [
        { tag: 'Phase 1', name: 'Institutionalise', body: 'Set up a Neural AI Governance programme and agree common standards before the first model is trained.', points: ['Architecture, data and API standards', 'Annotation, security and model governance', 'Auditability defined up front'] },
        { tag: 'Phase 2', name: 'Demonstrate', body: 'Prove the approach on three to five high-impact use cases or departments, measured against clear outcomes.', points: ['Discover, structure and annotate', 'Department models and use cases', 'One officer workspace, then measure'] },
        { tag: 'Phase 3', name: 'Scale', body: 'Turn proven parts into reusable State building blocks, department by department.', points: ['A unified data layer', 'Reusable AI services', 'Statewide intelligence, governed'] },
      ],
      note: 'Rollout phases as proposed in the Neural AI Governance framework.',
    },
    faq: {
      eyebrow: 'Questions', title: 'What your security and compliance teams will ask',
      items: [
        { q: 'Where are the models hosted?', a: 'Only where the government decides: on government-controlled, India-based infrastructure. Models are trained and served there, and no data leaves the sovereign boundary.' },
        { q: 'Is it really air-gapped?', a: 'It is built that way. There is no public path to the models, outbound traffic is blocked unless explicitly allowed, and a kill switch is built in. The network design is agreed with each department.' },
        { q: 'Which models do you use?', a: 'Focused small language models built for each department, and larger open models where a task needs them. No third-party AI service sits in the serving path.' },
        { q: 'Will we be locked in?', a: 'The models are open models running on infrastructure your government controls, so the department keeps its models, its data and its logs.' },
        { q: 'How is every answer audited?', a: 'Every request and response is recorded. Answers carry references to the Acts, orders and records they came from, so each one can be traced and defended in review.' },
        { q: 'Does this replace our existing systems?', a: 'No. Existing systems keep running underneath. The platform connects to them, governs access and makes their data useful to officers.' },
        { q: 'Is Bharath Lighthouse certified?', a: 'Yes, to ISO/IEC 27001:2022 for information security. Role-based access, audit logs and privacy by design apply to every request.' },
      ],
    },
    cta: { title: 'Your department’s model, inside your boundary', body: 'Start with the knowledge your department already holds. We will map the first model with you.', verb: 'Map your first department model' },
    order: ['why', 'boundary', 'capabilities', 'models', 'build', 'architecture', 'compare', 'plans', 'faq'],
  },

  'document-intelligence': {
    proof: [
      { v: '40–60%', l: 'Less time spent searching for information', tag: 'Target' },
      { v: '30–50%', l: 'Faster note and report preparation', tag: 'Target' },
      { v: '5', l: 'Steps from a scanned page to a checked record', tag: 'Method' },
      ISO,
    ],
    proofNote: 'Targets are design goals of the Neural AI Governance framework, not measured results.',
    story: { id: 'read', label: 'Scan to answer' },
    why: {
      eyebrow: 'The problem', title: 'The answer exists. Finding it takes days.',
      intro: 'Departments already hold the Acts, orders and past decisions they need. The trouble is getting to them in time.',
      items: [
        { title: 'Paper and scans', body: 'Decades of records sit in files and scanned PDFs that no ordinary search can read.' },
        { title: 'Keyword search misses', body: 'The right order rarely uses the words you search for, so relevant files never come up.' },
        { title: 'Audit replies start from zero', body: 'Each observation means a manual hunt for the rules, circulars and earlier replies behind it.' },
        { title: 'Knowledge leaves with people', body: 'When an officer moves on, years of context on files, schemes and decisions go with them.' },
      ],
    },
    capabilities: {
      eyebrow: 'Capabilities', title: 'Read once. Find anything. Cite everything.',
      items: [
        { title: 'Reads scans and handwriting', body: 'PDFs, scanned records, circulars, notes and typed or handwritten letters are read and sorted by type, subject and department.', outcome: 'Paper becomes searchable.' },
        { title: 'Picks out the facts', body: 'Names, dates, file numbers and departments are extracted automatically. A person checks only the fields flagged as uncertain.', outcome: 'Review only what matters.' },
        { title: 'Answers with references', body: 'Ask in plain language. Answers come from the department’s Acts, rules and orders, with the exact sources attached.', outcome: 'Easy to check, easy to defend.' },
        { title: 'Search by meaning', body: 'Files, orders and circulars come up by what they are about, with previews and related references alongside.', outcome: 'Find it without the exact words.' },
        { title: 'Audit paragraph support', body: 'Observations are linked to the rules, circulars and earlier replies behind them. We are applying this in the power-distribution sector.', outcome: 'Replies start from the full record.' },
        { title: 'Notes and officer briefs', body: 'Drafts notes, replies and summaries from rules and past communications, and briefs newly posted officers on their files.', outcome: 'Memory stays when people move.' },
      ],
    },
    compare: {
      eyebrow: 'Compared', title: 'Document Intelligence vs files and keyword search',
      ours: 'Document Intelligence', usual: 'Files and keyword search',
      rows: [
        { k: 'Reads scanned and handwritten records', ours: 'yes', usual: 'no' },
        { k: 'Finds files by meaning, not exact words', ours: 'yes', usual: 'no' },
        { k: 'Points every answer to its exact source', ours: 'yes', usual: 'part' },
        { k: 'Links audit observations to rules and past replies', ours: 'yes', usual: 'part' },
        { k: 'People review only the uncertain fields', ours: 'yes', usual: 'no' },
        { k: 'Every search leaves an audit trail', ours: 'yes', usual: 'part' },
        { k: 'Access limited by each officer’s role', ours: 'yes', usual: 'part' },
      ],
    },
    plans: {
      eyebrow: 'How we engage', title: 'Start with one archive. Grow into answers.',
      items: [
        { tag: 'Start', name: 'One priority archive', body: 'A single archive is read, structured and made searchable, with flagged fields checked by your officers.', points: ['Read, classify, extract, structure, check', 'Search by meaning, with previews', 'Role-based access from day one'] },
        { tag: 'Scale', name: 'Answers and audit support', body: 'Officers ask questions and prepare audit replies from the full, linked record.', points: ['Answers with references', 'Observations linked to rules and replies', 'Related orders surfaced together'] },
        { tag: 'Run', name: 'Department memory', body: 'Notes, replies and officer briefs drawn from the department’s own knowledge, kept current.', points: ['Smart notes and drafts', 'Briefs for newly posted officers', 'An audit trail on every search'] },
      ],
      note: 'Scoped with each department. Rates on request.',
    },
    faq: {
      eyebrow: 'Questions', title: 'What your records and audit teams will ask',
      items: [
        { q: 'Can it read old scanned and handwritten files?', a: 'Yes. It reads PDFs, scanned records, circulars, notes and typed or handwritten letters. Where a field is unclear it is flagged with its confidence, so a person can check it.' },
        { q: 'How do we know an answer is correct?', a: 'Every answer comes with references to the exact Acts, rules, orders or records it used. Officers can open the source and check it, which keeps answers easy to defend in review or audit.' },
        { q: 'Where do our documents stay?', a: 'Inside the sovereign boundary, on infrastructure your government controls in India. No data leaves that boundary.' },
        { q: 'Who can see which files?', a: 'Access follows each officer’s role, so people see only what they are permitted to see, and every search leaves an audit trail.' },
        { q: 'Does it work with e-Office and our existing systems?', a: 'It connects to the systems you already run rather than replacing them, and every record stays linked to its original source.' },
        { q: 'How much manual checking is needed?', a: 'Only the fields the system flags as uncertain. Everything else is read, classified, structured and linked to the page it came from automatically.' },
      ],
    },
    cta: { title: 'Start with one archive', body: 'Pick the files your officers search most. We will show you answers that point to their sources.', verb: 'Choose your first archive' },
    order: ['why', 'read', 'capabilities', 'answers', 'notes', 'compare', 'plans', 'faq'],
  },
};
