export type NavItem = { label: string; href: string; desc?: string };
export type NavGroup = {
  label: string;
  href?: string;
  items?: NavItem[];
  feature?: { eyebrow: string; title: string; body: string; href: string; cta: string };
  /** hover card for a single-page entry (no sub-items): an image, one line of meaning and its sections */
  preview?: { image: string; eyebrow: string; title: string; body: string; links: { label: string; href: string }[] };
};

export const NAV: NavGroup[] = [
  {
    label: 'Company',
    items: [
      { label: 'About us', href: '/about', desc: 'Who we are and why we build for government' },
      { label: 'Vision & mission', href: '/about#vision', desc: 'Responsible AI, built into public systems' },
      { label: 'Leadership', href: '/leadership', desc: 'The people behind Bharath Lighthouse' },
      { label: 'Recognition', href: '/about#recognition', desc: 'Awards, certifications and press' },
      { label: 'Gallery', href: '/about#gallery', desc: 'Summits, partnerships and moments in the field' },
      { label: 'Careers', href: '/careers', desc: 'Build sovereign AI with us' },
    ],
    feature: {
      eyebrow: 'Our story',
      title: 'Nearly two decades inside government technology',
      body: 'From e-governance systems to sovereign AI, built alongside the departments that use them.',
      href: '/about',
      cta: 'Our story',
    },
  },
  {
    label: 'Platform',
    items: [
      { label: 'Neural AI Governance', href: '/neural-ai-governance', desc: 'The framework for AI across a State’s departments' },
      { label: 'NL to SQL · Ask your data', href: '/platform/nl-to-sql', desc: 'Ask in plain language, get answers from your own databases' },
      { label: 'AI Dashboards', href: '/platform/ai-dashboards', desc: 'Live dashboards that explain what changed and why' },
      { label: 'Conversational Voice AI', href: '/platform/voice-ai', desc: 'Full-duplex voice that listens while it speaks' },
      { label: 'Document Intelligence', href: '/platform/document-intelligence', desc: 'Answers from Acts, orders and records, with sources' },
      { label: 'Sovereign AI Stack', href: '/platform/sovereign-ai', desc: 'Air-gapped language models on your infrastructure' },
      { label: 'Air-gapped AI', href: '/air-gapped', desc: 'See the boundary hold, in an interactive model' },
    ],
    feature: {
      eyebrow: 'Flagship',
      title: 'Neural AI Governance',
      body: 'One governed intelligence layer across every department: trusted data in, accountable decisions out.',
      href: '/neural-ai-governance',
      cta: 'Explore the platform',
    },
  },
  {
    label: 'Solutions',
    items: [
      { label: 'Government & public sector', href: '/solutions/government', desc: 'Secretariats, departments and districts' },
      { label: 'Energy & utilities', href: '/solutions/energy-utilities', desc: 'Distribution, revenue and asset intelligence' },
      { label: 'Defence & strategic', href: '/solutions/defence', desc: 'Air-gapped AI for sensitive environments' },
      { label: 'Water & infrastructure', href: '/solutions/water-infrastructure', desc: 'Irrigation, works and project monitoring' },
      { label: 'Industry & MSME', href: '/solutions/industry-msme', desc: 'Industrial development and enterprise support' },
      { label: 'Citizen services', href: '/solutions/citizen-services', desc: 'Grievance redressal and service delivery' },
    ],
    feature: {
      eyebrow: 'Department by department',
      title: 'One framework, shaped to each department',
      body: 'Every solution starts from the department’s own Acts, rules, files and workflows, then connects to the rest of the State.',
      href: '/solutions/government',
      cta: 'Start with government',
    },
  },
  {
    label: 'AI Cloud',
    href: '/ai-cloud',
    preview: {
      image: '/media/hall.webp',
      eyebrow: 'Pay as you go',
      title: 'Train, fine-tune and run AI on sovereign compute',
      body: 'Ready-made model-training boilerplates and GPU or CPU capacity you rent by the hour. Your data stays in India.',
      links: [
        { label: 'Model-training boilerplates', href: '/ai-cloud#boilerplates' },
        { label: 'Compute on demand', href: '/ai-cloud#compute' },
        { label: 'How renting works', href: '/ai-cloud#how' },
        { label: 'Questions answered', href: '/ai-cloud#faq' },
      ],
    },
  },
  {
    label: 'Infrastructure',
    href: '/infrastructure',
    preview: {
      image: '/media/hall.webp',
      eyebrow: 'Sovereign compute',
      title: 'Sized for statewide AI',
      body: 'GPU-class training and serving inside government-controlled infrastructure, with CPU-first inference and quantum-safe protection.',
      links: [
        { label: 'The six-layer stack', href: '/infrastructure#route' },
        { label: 'GPU compute fabric', href: '/infrastructure#gpu' },
        { label: 'CPU-first inference', href: '/infrastructure#cpu-first' },
        { label: 'Quantum-safe protection', href: '/infrastructure#quantum-safe' },
      ],
    },
  },
  {
    label: 'Centre of Excellence',
    href: '/centre-of-excellence',
    preview: {
      image: '/media/build.webp',
      eyebrow: 'Industry and academia',
      title: 'From students to AI builders',
      body: 'Six labs and one continuous cycle: real problem statements from government, taken from idea to deployment.',
      links: [
        { label: 'The partnership', href: '/centre-of-excellence#partnership' },
        { label: 'Six labs', href: '/centre-of-excellence#labs' },
        { label: 'Project path', href: '/centre-of-excellence#path' },
        { label: 'The first batch', href: '/centre-of-excellence#first-batch' },
      ],
    },
  },
  {
    label: 'Insights',
    items: [
      { label: 'Case studies', href: '/case-studies', desc: 'Outcomes delivered with departments' },
      { label: 'Insights', href: '/insights', desc: 'Perspectives on AI in governance' },
      { label: 'News & press', href: '/insights#press', desc: 'Coverage and announcements' },
    ],
  },
];

export const CONTACT = {
  phone: '+91 80 3507 6482',
  phoneHref: 'tel:+918035076482',
  email: 'contact@bharathlighthouse.com',
  phone2: '+91 90350 83309',
  phone2Href: 'tel:+919035083309',
  address: ['9th Floor, WeWork Latitude', 'RMZ Latitude, Bellary Road', 'Hebbal, Bengaluru 560024'],
  youtube: 'https://www.youtube.com/@BharathLighthouse',
  mapQuery: 'RMZ Latitude Commercial Building, Bellary Rd, Hebbal, Bengaluru 560024',
  legal: 'Bharath Light House Software Solutions Pvt. Ltd.',
};
