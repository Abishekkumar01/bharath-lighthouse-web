/* Insights: articles first published on the previous bharathlighthouse.com blog,
   edited for clarity. Meaning and claims are unchanged from the originals. */

export type Block = { h: string } | { p: string } | { ul: string[] } | { q: string };

export type Article = {
  slug: string;
  title: string;
  date: string; // ISO
  category: string;
  author: string;
  image: string;
  excerpt: string;
  body: Block[];
};

export const ARTICLES: Article[] = [
  {
    slug: 'neural-ai-governance-a-new-era',
    title: 'Neural AI Governance: a new era for AI in government',
    date: '2025-03-19',
    category: 'AI governance',
    author: 'Mohan Kumar K R · Founder & CEO',
    image: '/media/core.webp',
    excerpt: 'Governments need AI, but they need AI that is transparent, ethical and accountable. Why I coined the term Neural AI Governance, and what it stands for.',
    body: [
      { p: 'For the past two decades I have worked where technology meets government, building e-governance, AI and blockchain systems for public institutions. I have worked alongside bureaucrats, led large statewide projects and seen at first hand how hard digital change is inside the public sector.' },
      { p: 'Through these experiences, one thing became clear. Governments need AI, but they need AI that is transparent, ethical and accountable. Without proper oversight, AI becomes a black box that raises more concerns than it solves.' },
      { p: 'That realisation led me to coin the term Neural AI Governance: a framework for bringing AI into governance while ensuring compliance, fairness and security in decision-making.' },
      { p: 'In practice, it is a structured approach: a way to make sure the AI models used in the public sector are fair, explainable, unbiased and aligned with national and international regulations.' },
      { h: 'Why we need Neural AI Governance' },
      { p: 'Governments around the world are adopting AI for public services, policy enforcement and day-to-day operations, from managing energy grids to simplifying administrative processes. The potential is real, and so are the risks.' },
      { ul: ['What happens when AI decisions are biased?', 'What if AI-driven processes lack transparency?', 'How do we make sure citizen data stays secure?'] },
      { p: 'These are the challenges Neural AI Governance addresses. Unlike conventional AI governance models, it is designed specifically for the public sector, where accountability, compliance and public trust are non-negotiable.' },
      { h: 'The five pillars' },
      { ul: [
        '**Transparency and explainability.** AI decisions must be understandable and justifiable to earn public trust.',
        '**Fairness and bias mitigation.** AI must treat all citizens equally, removing bias from automated decision-making.',
        '**Privacy and data security.** Citizen data must be protected with strict security measures, in line with data-protection regulations such as GDPR and CCPA.',
        '**Human oversight and accountability.** AI should assist decision-making, not replace human judgement.',
        '**Compliance and risk management.** AI applications must align with national and international standards.',
      ] },
      { p: 'By building these principles into AI-driven governance, we can prevent biased algorithms, reduce bureaucratic inefficiency and strengthen trust in public-sector AI.' },
      { h: 'What this looks like in practice' },
      { p: 'Take an electricity board using AI to predict energy demand and detect fraudulent consumption. Today, reports take days to compile and pass through several layers before they reach decision-makers.' },
      { p: 'With Neural AI Governance, an official could simply ask:' },
      { q: 'What was the total energy consumption and revenue collection for the last quarter?' },
      { p: 'Within seconds, a secure AI system would return a real-time, unbiased report, with data integrity, transparency and compliance intact. That is what we are building: government that is faster, better informed and still accountable.' },
      { h: 'The road ahead' },
      { p: 'AI is not going away. If it is to serve governments and citizens, it has to be designed for responsibility, ethics and compliance from the start.' },
      { p: 'With Neural AI Governance, we are setting new standards for how AI works inside government: it should strengthen human decisions, not replace them.' },
      { p: 'I invite policy makers, technology leaders and builders to work with us on AI for government that puts transparency, fairness and security first. We are open to collaboration on AI, blockchain and digital governance. If that is your work too, write to us.' },
    ],
  },
  {
    slug: 'introducing-maa',
    title: 'Introducing MAA, the Modern Administrative Assistant',
    date: '2025-03-19',
    category: 'AI governance',
    author: 'Bharath Lighthouse',
    image: '/media/gallery/summit-maa.webp',
    excerpt: 'An AI assistant that gives citizens precise, up-to-date answers about government officials, departments and public data, in Hindi, English and Kannada.',
    body: [
      { p: 'MAA is a neural AI assistant built to act as a true administrative assistant for government services. Conceived by Mohan Kumar, it aims to make dealing with government bodies simpler and to give citizens accurate, up-to-date information.' },
      { h: 'What is MAA?' },
      { p: 'MAA is an AI assistant that gives precise answers about government officials, departments and key public data. It can tell you who holds an office today, or look back at past election results.' },
      { p: 'Ask MAA “Who is the President of India?” and it answers plainly: “Smt. Droupadi Murmu, President of India.” That clarity is what makes an assistant trustworthy for administrative questions.' },
      { h: 'Why the name “MAA”?' },
      { p: 'In several Indian languages, “Maa” means mother, and the name recalls the protective spirit of Bharat Mata, Mother India. The idea is an assistant that guides people the way a mother would: approachable, and quick with reliable information.' },
      { p: 'MAA also stands for Modern Administrative Assistant, and can equally be read as Machine Assisted Administration, or Master AI for Administration.' },
      { h: 'How MAA is built' },
      { p: 'MAA runs on neural networks that process data in real time and understand natural language. What sets it apart is its data integration: every answer is backed by verified, up-to-date government data.' },
      { p: 'Security comes first. MAA is designed for the highest standards of privacy and data integrity, with regular security audits and hosting on MeitY-empanelled servers.' },
      { p: 'It is built to be easy to use. Quick, accurate answers make government more transparent, and easier to deal with.' },
      { h: 'What MAA can do' },
      { ul: [
        '**Government officer information.** Details on any designation or cadre of officers across central and state governments, past and present.',
        '**Budget analysis.** Analysis of state and central government budgets, for the current and previous years.',
        '**Multilingual support.** Hindi, English and Kannada, so more people can use it.',
        '**Election results.** Results of past state and central elections.',
        '**Hosting and security.** Hosting on MeitY-empanelled servers, with regular security audits.',
        '**Data submission portal.** Departments can submit data directly, keeping information accurate and current.',
      ] },
      { h: 'Visual identity' },
      { p: 'MAA’s visual identity combines technology with cultural symbolism: a graceful, realistic persona meant to convey intelligence, stability and national pride. The aim is for MAA to feel like part of the country’s heritage as well as a tool for government service.' },
      { h: 'The future of government services' },
      { p: 'MAA offers a different way to deal with government. With AI built into government services, citizens get precise, reliable, up-to-date information when they ask for it. It is designed to cut response times, improve the accuracy of government data and make processes more transparent.' },
      { p: 'For Mohan Kumar, MAA is about more than answering questions. The goal is a government that is quicker, more open and easier for everyone to reach.' },
    ],
  },
  {
    slug: 'implementing-ai-governance',
    title: 'Implementing AI governance: a blueprint for ethical adoption',
    date: '2025-02-10',
    category: 'AI governance · Implementation',
    author: 'Bharath Lighthouse',
    image: '/media/coretop.webp',
    excerpt: 'AI governance keeps AI fair, accountable and transparent. Where to start, and what it takes to deploy AI that people can trust.',
    body: [
      { p: 'Organisations are bringing artificial intelligence into their work to improve decision-making, efficiency and the experience of the people they serve. With AI now making critical choices in finance, healthcare and public policy, using it responsibly has become a top priority.' },
      { p: 'AI governance is the structured framework that lets organisations use AI responsibly: fair, accountable and transparent, with risks such as bias, security vulnerabilities and unethical decisions kept in check.' },
      { p: 'We provide AI governance frameworks built on ethical principles and regulatory compliance. Our team can help you bring AI into your operations, make algorithms fair and write policies for responsible use.' },
      { h: 'Start by knowing your AI' },
      { p: 'Governance starts with knowing which AI applications an organisation uses, and sorting them into categories. We work with teams to evaluate those models, assign accountability and put risk controls in place. Our specialists focus on detecting bias, meeting regulation and keeping decisions transparent, so AI can be deployed with confidence.' },
      { h: 'Beyond compliance' },
      { p: 'Governance goes further than compliance. It keeps AI systems ethical, interpretable and trustworthy through continuous monitoring, human oversight and ethical AI audits that prevent unintended consequences and protect people’s rights.' },
      { h: 'Built for your context' },
      { p: 'There is no off-the-shelf governance model. Our team writes AI governance policies, risk-assessment protocols and explainability models for each organisation, covering both sector-specific regulation and organisation-wide rules, so innovation does not come at the cost of ethics.' },
      { p: 'With structured AI governance, organisations can balance innovation with responsibility, and build trust with stakeholders, the people they serve and regulators.' },
      { h: 'In short' },
      { p: 'AI governance keeps AI-driven decisions fair, accountable and transparent. It brings together policy development, compliance and risk management, so that AI models stay aligned with ethical guidelines as they are used in finance, healthcare and the public sector.' },
    ],
  },
  {
    slug: 'future-of-ai-governance',
    title: 'The future of AI governance: balancing innovation and ethics',
    date: '2025-01-15',
    category: 'AI ethics',
    author: 'Bharath Lighthouse',
    image: '/media/soudha.webp',
    excerpt: 'Proactive, not reactive. Five steps that help organisations innovate with AI while keeping fairness, transparency and accountability intact.',
    body: [
      { p: 'AI is moving fast, and organisations want to keep up without compromising on ethics. AI governance makes that possible by dealing with bias, transparency, accountability and compliance.' },
      { h: 'The need for ethical AI governance' },
      { p: 'As AI becomes part of finance, healthcare and government, aligning it with ethical standards is essential. Without strong governance, organisations risk non-compliance, security threats and public distrust. Ethical governance ensures fair decisions, data security and adherence to regulation, and reduces unintended consequences.' },
      { h: 'Balancing innovation with ethics' },
      { p: 'The hard part is keeping oversight in step with progress. That takes people in the loop, AI policies that adapt and continuous risk monitoring, so AI serves its purpose without overriding the values of society.' },
      { h: 'Five steps to AI governance that lasts' },
      { ul: [
        '**Regulatory compliance.** Align AI models with global and local legal frameworks to reduce risk.',
        '**Bias detection and fairness.** Use bias-detection tools and audit regularly for fair decisions.',
        '**Transparent systems.** Make AI models explainable to build trust among stakeholders.',
        '**Humans in the loop.** Keep people involved in decisions to oversee AI outcomes.',
        '**Continuous adaptation.** Governance frameworks must evolve as fast as AI itself.',
      ] },
      { h: 'What comes next' },
      { p: 'AI governance has to act before problems appear, not after. Organisations that commit to ethical principles, transparency and adaptive governance will be the ones others follow.' },
      { p: 'The faster the technology moves, the more the balance between innovation and oversight matters. Good governance reduces risks such as bias and security threats and keeps organisations compliant. With transparency, human oversight and policies that adapt, they can build AI strategies that last, and earn trust along the way.' },
    ],
  },
];

export const getArticle = (slug: string) => ARTICLES.find((a) => a.slug === slug);

export function readingMinutes(a: Article) {
  const words = a.body.map((b) => ('p' in b ? b.p : 'h' in b ? b.h : 'q' in b ? b.q : b.ul.join(' '))).join(' ').split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
}

export function formatDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${d} ${months[m - 1]} ${y}`;
}

/** "19 Mar 2025": short form for HUD captions. */
export function shortDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return d ? `${d} ${months[m - 1]} ${y}` : `${months[m - 1]} ${y}`;
}

/** "AI governance · Implementation" → ['AI governance', 'Implementation']. */
export const topicsOf = (a: Pick<Article, 'category'>) => a.category.split('·').map((s) => s.trim()).filter(Boolean);

/** Every topic, most-used first. */
export function allTopics() {
  const count = new Map<string, number>();
  ARTICLES.forEach((a) => topicsOf(a).forEach((t) => count.set(t, (count.get(t) ?? 0) + 1)));
  return [...count.entries()].sort((x, y) => y[1] - x[1]).map(([t, n]) => ({ t, n }));
}

/** Section headings of an article, for "In this article" lists. */
export const headingsOf = (a: Article) => a.body.flatMap((b) => ('h' in b ? [b.h] : []));
export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

/* ------------------------------------------------------------------
   Press coverage. Facts and quotes are as printed in the clipping:
   The South India Times, Hyderabad edition, 10 March 2025, page 4.
   ------------------------------------------------------------------ */
export const CLIPPING = {
  outlet: 'The South India Times',
  edition: 'Hyderabad edition',
  date: '2025-03-10',
  page: 4,
  headline: 'Bharath Lighthouse Unveils Neural AI for a Smarter Public Administration',
  image: '/media/press/south-india-times-2025-03-10.webp',
  width: 800,
  height: 688,
  summary: 'Marking International Women’s Day, Bharath Lighthouse hosted the Neural AI Governance Summit 2025 at Trident Hotel, Hyderabad, bringing together bureaucrats, policymakers, AI leaders and entrepreneurs to discuss what Neural AI Governance could change in public administration.',
  quote: 'Our vision with Neural AI Governance is to create a robust framework that empowers governments to make informed decisions while maintaining the highest standards of data security.',
  quoteBy: 'Mohan Kumar K R, Founder & CEO',
  point: 'Our solutions can be implemented with data residing within government-controlled infrastructure, ensuring no unauthorised access or external sharing.',
};

export type NewsItem = {
  date: string; // ISO, or YYYY-MM when only the month is known
  kind: 'Article' | 'Event' | 'Press';
  title: string;
  body: string;
  links?: { href: string; label: string }[];
  image?: string;
};

/** What we have published, hosted and been covered for, oldest first. */
export const NEWS: NewsItem[] = [
  {
    date: '2025-01-15', kind: 'Article',
    title: 'The future of AI governance: balancing innovation and ethics',
    body: 'Proactive, not reactive: five steps that help organisations innovate with AI while keeping fairness, transparency and accountability intact.',
    links: [{ href: '/insights/future-of-ai-governance', label: 'Read the article' }],
  },
  {
    date: '2025-02-10', kind: 'Article',
    title: 'Implementing AI governance: a blueprint for ethical adoption',
    body: 'Where to start with AI governance, and what it takes to deploy AI that people can trust.',
    links: [{ href: '/insights/implementing-ai-governance', label: 'Read the article' }],
  },
  {
    date: '2025-03', kind: 'Event',
    title: 'Neural AI Governance Summit 2025, Hyderabad',
    body: 'Hosted at Trident Hotel, Hyderabad, to mark International Women’s Day. Bureaucrats, policymakers, AI leaders and entrepreneurs met to discuss what Neural AI Governance could change in public administration. Led by Mohan Kumar K R, Founder & CEO, and Deepthi Ganugapenta, Co-founder.',
    links: [{ href: '/about#gallery', label: 'Moments from the summit' }],
  },
  {
    date: '2025-03-10', kind: 'Press',
    title: '“Bharath Lighthouse Unveils Neural AI for a Smarter Public Administration”',
    body: 'The South India Times, Hyderabad edition, page 4: coverage of the summit and of our founder’s vision for governed, secure AI in government.',
    links: [{ href: '#press', label: 'Read the clipping' }],
    image: '/media/press/south-india-times-2025-03-10.webp',
  },
  {
    date: '2025-03-19', kind: 'Article',
    title: 'Two new articles: Neural AI Governance and MAA',
    body: 'Our founder’s note on why he coined the term Neural AI Governance, and an introduction to MAA, the Modern Administrative Assistant.',
    links: [
      { href: '/insights/neural-ai-governance-a-new-era', label: 'Neural AI Governance' },
      { href: '/insights/introducing-maa', label: 'Introducing MAA' },
    ],
  },
];

/** Reader questions, answered from our own articles and the press coverage above. */
export const READER_FAQ: { q: string; a: string }[] = [
  { q: 'What is Neural AI Governance?', a: 'A framework for bringing AI into government while ensuring compliance, fairness and security in decision-making. The term was coined by our founder, Mohan Kumar K R. It is designed for the public sector, where accountability, compliance and public trust are non-negotiable.' },
  { q: 'What are its five pillars?', a: 'Transparency and explainability; fairness and bias mitigation; privacy and data security; human oversight and accountability; and compliance and risk management. Our founder’s note sets out each one and why it matters in government.' },
  { q: 'Does the AI replace an officer’s judgement?', a: 'No. AI should assist decision-making, not replace human judgement. Neural AI Governance is built to strengthen the decisions people make, with officials kept in the loop and accountable for the outcome.' },
  { q: 'Where does a department’s data stay?', a: 'Inside infrastructure the government controls. As our founder told The South India Times, our solutions can be implemented with data residing within government-controlled infrastructure, with no unauthorised access or external sharing.' },
  { q: 'What is MAA?', a: 'MAA, the Modern Administrative Assistant, is an AI assistant that answers questions about government officials, departments and public data, in Hindi, English and Kannada. Every answer is backed by verified, up-to-date government data.' },
  { q: 'Where should an organisation start with AI governance?', a: 'By knowing its AI: understanding and categorising the AI applications it already uses, then establishing accountability and putting risk-mitigation in place. Our implementation article walks through the first steps.' },
  { q: 'How do I reach you for press or speaking requests?', a: 'Write to us through the contact page with your publication or event, the topic and your deadline, and it will reach the right person on our team.' },
];
