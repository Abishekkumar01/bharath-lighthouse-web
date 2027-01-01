/* ==================================================================
   AI Cloud: catalogue, compute tiers and answers.
   Plain facts only. Kompact AI figures are Ziroh Labs' own claims.
   No prices live here: rates are set in Estimator.tsx (RATES).
   ================================================================== */

import { CONTACT } from '@/content/site';

export type TierId = 'cpu' | 'gpu' | 'node' | 'cluster';

export type Tier = {
  id: TierId;
  size: string;
  name: string;
  short: string;
  runsOn: string;
  bestFor: string;
  billing: string;
  scale: string;
  /** what the estimator counts */
  unit: string;
  units: { min: number; max: number; step: number; label: string };
};

export const TIERS: Tier[] = [
  {
    id: 'cpu', size: 'S', name: 'CPU-first inference', short: 'CPU',
    runsOn: 'Standard CPU servers running Kompact AI',
    bestFor: 'Serving small models, pilots and steady, low-cost inference',
    billing: 'Per hour', scale: 'Add servers as traffic grows',
    unit: 'CPU server-hours', units: { min: 1, max: 8, step: 1, label: 'Servers' },
  },
  {
    id: 'gpu', size: 'M', name: 'Single GPU', short: '1 GPU',
    runsOn: 'One dedicated accelerator',
    bestFor: 'Fine-tuning small models, experiments and evaluation runs',
    billing: 'Per hour', scale: 'Move up to a node between runs',
    unit: 'GPU-hours', units: { min: 1, max: 1, step: 1, label: 'GPUs' },
  },
  {
    id: 'node', size: 'L', name: 'Multi-GPU node', short: 'Node',
    runsOn: 'One server with several linked accelerators',
    bestFor: 'Training and fine-tuning larger language and speech models',
    billing: 'Per hour', scale: 'Span several nodes for big runs',
    unit: 'GPU-hours', units: { min: 2, max: 8, step: 1, label: 'GPUs' },
  },
  {
    id: 'cluster', size: 'XL', name: 'Dedicated cluster', short: 'Cluster',
    runsOn: 'Reserved nodes joined by a high-speed network',
    bestFor: 'Department programmes and continuous training cycles',
    billing: 'Reserved term', scale: 'Sized with you, reserved for you',
    unit: 'GPU-hours', units: { min: 16, max: 64, step: 8, label: 'GPUs' },
  },
];
export const tierOf = (id: TierId) => TIERS.find((t) => t.id === id)!;

export type Category = 'language' | 'speech' | 'documents' | 'data' | 'safety';
export const CATEGORIES: { id: Category | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'language', label: 'Language' },
  { id: 'speech', label: 'Speech & voice' },
  { id: 'documents', label: 'Documents' },
  { id: 'data', label: 'Data & forecasting' },
  { id: 'safety', label: 'Evaluation' },
];

export type Boilerplate = {
  id: string;
  cat: Category;
  title: string;
  body: string;
  /** input → model → output, the one-glance diagram on the detail panel */
  flow: [string, string, string];
  tier: TierId;
  /** compute for the three ways to use it: try, train, serve */
  config: [TierId, TierId, TierId];
};

export const BOILERPLATES: Boilerplate[] = [
  {
    id: 'slm', cat: 'language', title: 'Fine-tune a small language model',
    body: 'Teach a compact model your Acts, circulars and files, so it drafts, summarises and answers in your context.',
    flow: ['Your documents', 'Small language model', 'Department assistant'], tier: 'node', config: ['gpu', 'node', 'cpu'],
  },
  {
    id: 'rag', cat: 'language', title: 'Answers with sources',
    body: 'Search a document library and answer questions in plain language, with a reference to the exact page behind every answer.',
    flow: ['Document library', 'Search index + model', 'Answers with references'], tier: 'gpu', config: ['cpu', 'gpu', 'cpu'],
  },
  {
    id: 'route', cat: 'language', title: 'Grievance classification and routing',
    body: 'Read complaints in Indian languages, tag the issue and its urgency, and send each one to the right office.',
    flow: ['Citizen complaints', 'Classifier', 'Right office, right priority'], tier: 'gpu', config: ['cpu', 'gpu', 'cpu'],
  },
  {
    id: 'asr', cat: 'speech', title: 'Indian-language speech recognition',
    body: 'Adapt a speech model to your callers, accents and vocabulary, and turn calls and recordings into accurate text.',
    flow: ['Call audio', 'Speech model', 'Transcripts'], tier: 'node', config: ['gpu', 'node', 'gpu'],
  },
  {
    id: 'tts', cat: 'speech', title: 'Text-to-speech voices',
    body: 'Train clear, natural voices for replies, announcements and phone lines, in the languages your citizens speak.',
    flow: ['Text replies', 'Voice model', 'Natural speech'], tier: 'node', config: ['gpu', 'node', 'gpu'],
  },
  {
    id: 'duplex', cat: 'speech', title: 'Full-duplex voice agent starter',
    body: 'A voice agent that listens while it speaks, handles interruptions and hands over to an officer when needed.',
    flow: ['Caller speaks', 'Listen-while-speaking agent', 'Resolution or hand-off'], tier: 'node', config: ['gpu', 'node', 'gpu'],
  },
  {
    id: 'ocr', cat: 'documents', title: 'Document reading and extraction',
    body: 'Read scanned forms, letters and PDFs, tables included, and return clean, structured fields ready for your systems.',
    flow: ['Scans and PDFs', 'Reading + layout model', 'Structured fields'], tier: 'gpu', config: ['gpu', 'gpu', 'cpu'],
  },
  {
    id: 'nl2sql', cat: 'data', title: 'NL to SQL adapter',
    body: 'Fit a model to your database schema, so people ask questions in plain language and get answers from their own tables.',
    flow: ['Your schema + questions', 'Query model', 'Answers from your data'], tier: 'gpu', config: ['cpu', 'gpu', 'cpu'],
  },
  {
    id: 'forecast', cat: 'data', title: 'Forecasting and anomaly alerts',
    body: 'Learn from meter, revenue or service records to forecast demand and flag unusual patterns before they grow.',
    flow: ['Time-series records', 'Forecasting model', 'Early alerts'], tier: 'gpu', config: ['cpu', 'gpu', 'cpu'],
  },
  {
    id: 'eval', cat: 'safety', title: 'Evaluation and safety testing',
    body: 'Score any model for accuracy, bias, refusals and data leakage before it goes live, then again after every update.',
    flow: ['Your model + test sets', 'Evaluation suite', 'Scorecard'], tier: 'gpu', config: ['cpu', 'gpu', 'gpu'],
  },
];

/** Every boilerplate ships with the same five parts. */
export const KIT_PARTS = [
  { k: 'Code', d: 'A clean, documented repository you can read and change' },
  { k: 'Data recipe', d: 'How to clean, label and split your data' },
  { k: 'Training settings', d: 'Tested defaults for each compute size' },
  { k: 'Evaluation suite', d: 'Tests that score the model before release' },
  { k: 'Deploy script', d: 'One step to a private endpoint or a download' },
];

export const USES = ['Try it', 'Train it', 'Serve it'] as const;

export const rentHref = (what: string) =>
  `mailto:${CONTACT.email}?subject=${encodeURIComponent(`AI Cloud · ${what}`)}&body=${encodeURIComponent(
    `Hello Bharath Lighthouse,\n\nWe would like to start with: ${what}\n\nOrganisation:\nWhat we want to train:\nApproximate data size:\nPreferred compute:\n\nThank you.`,
  )}`;

export const FAQ: { q: string; a: string }[] = [
  {
    q: 'Where does our data live?',
    a: 'In India, inside a sovereign boundary. Datasets, checkpoints, trained weights and logs stay there, with no public path to your models. When a project ends, you decide what is kept and what is deleted.',
  },
  {
    q: 'Who owns the model we train?',
    a: 'You do. Weights trained on your data belong to you. Download them, deploy them as a private endpoint, or move them to infrastructure you control. Your data is not used to train anyone else’s model.',
  },
  {
    q: 'Are we locked in?',
    a: 'No. Boilerplates are built on open frameworks and save models in standard formats. You keep the code, the settings and the weights, so you can continue anywhere, including on your own servers.',
  },
  {
    q: 'How is usage billed?',
    a: 'Pay as you go: by the hour of compute you use, itemised per run, with storage and serving shown on separate lines. During early access we share rates in rupees with your quote.',
  },
  {
    q: 'Do we pay while nothing is running?',
    a: 'Pay-as-you-go compute is billed only while a run or an endpoint is active. Stop it and the meter stops. Reserved capacity is billed for the term you reserve, because it is held only for you.',
  },
  {
    q: 'How is it secured?',
    a: 'Bharath Lighthouse is ISO/IEC 27001:2022 certified for information security. Access follows roles, every action is logged, outbound traffic is controlled and a kill switch is built in. Quantum-safe encryption protects keys and data.',
  },
  {
    q: 'Can models run without GPUs?',
    a: 'Yes, for serving. Through our partnership with Ziroh Labs, Kompact AI runs models on standard CPU servers. Ziroh Labs reports the same model quality, with no compression. Training still runs on GPUs.',
  },
  {
    q: 'Do we need machine-learning experts?',
    a: 'Not to begin. Each boilerplate comes with a data recipe and tested settings. Our engineers can help you prepare data, choose compute and read the evaluation results, or run the project with you.',
  },
  {
    q: 'Can a government department use it?',
    a: 'Yes. The Run plan gives a department a dedicated, managed environment inside infrastructure the government controls. We work within your procurement process and keep data under your authority.',
  },
];
