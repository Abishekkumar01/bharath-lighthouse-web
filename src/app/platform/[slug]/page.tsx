import type { Metadata } from 'next';
import { Suspense, type ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { Btn, Cards, CLIENTS, CtaBand, Feature, Layers, LogoStrip, Note, PageHero, Quote, Related, Section, Stats, Steps, SubNav } from '@/components/page/Kit';
import { getPlatform, PLATFORM, PLATFORM_PLUS, type Block, type ContentPage, type PageSection, type PlatformPlus } from '@/content/platform';
import VoiceStage from '@/components/voice/VoiceStage';
import VoiceHero from '@/components/voice/VoiceHero';
import VoiceStory from '@/components/voice/VoiceStory';
import { VoiceCompare, VoiceLanguages } from '@/components/voice/VoiceParts';
import DiagramHero from '@/components/story/platform/DiagramHero';
import SovereignBoundary from '@/components/story/platform/SovereignBoundary';
import DocumentFlow from '@/components/story/platform/DocumentFlow';
import { Capabilities, Compare, Faq, ProofStrip, Tiers } from '@/components/story/platform/Template';
import { Records3D, Vault3D } from '@/components/scene3d';
import { PhoneRail } from '@/components/story/platform/PhoneRail';

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return PLATFORM.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = getPlatform(slug);
  return p ? { title: p.name, description: p.description } : {};
}

function BlockView({ b }: { b: Block }) {
  switch (b.kind) {
    case 'cards': return <div className="px-rail-wrap"><PhoneRail><Cards cols={b.cols} items={b.items} /></PhoneRail></div>;
    case 'steps': return <Steps items={b.items} />;
    case 'feature': return <Feature image={b.image} alt={b.alt} eyebrow={b.eyebrow} title={b.title} flip={b.flip}>{b.paras.map((t) => <p key={t}>{t}</p>)}</Feature>;
    case 'stats': return <div><Stats items={b.items} />{b.note && <Note>{b.note}</Note>}</div>;
    case 'layers': return <Layers items={b.items} />;
    case 'quote': return <Quote by={b.by}>{b.text}</Quote>;
    case 'logos': return <LogoStrip label={b.label} logos={CLIENTS.filter((c) => b.names.includes(c.name))} />;
    case 'note': return <div className="-mt-14 lg:-mt-16"><Note>{b.text}</Note></div>;
  }
}

/* Each product's own storyline and hero diagram. */
const STORIES: Record<string, () => ReactNode> = {
  'voice-ai': () => <VoiceStory id="duplex" />,
  'sovereign-ai': () => <SovereignBoundary />,
  'document-intelligence': () => <DocumentFlow />,
};
const HERO_DIAGRAM: Record<string, { node: ReactNode; hold: number; hud: string }> = {
  'sovereign-ai': { node: <Vault3D mode="hero" className="s3-fill s3-vault" />, hold: 1, hud: 'Sovereign boundary' },
  'document-intelligence': { node: <Records3D className="s3-fill" />, hold: 1, hud: 'Read, find, cite' },
};
const PART_LABEL: Record<string, string> = { why: 'Why', capabilities: 'Capabilities', compare: 'Compared', plans: 'Plans', faq: 'Questions' };

function Hero({ page, plus }: { page: ContentPage; plus?: PlatformPlus }) {
  const crumbs = [{ label: 'Platform' }, { label: page.crumb }];
  const first = plus ? plus.order[0] : page.sections[0].id;
  const buttons = (
    <>
      <Btn href="/contact" light>{plus?.cta.verb ?? 'Talk to us'}</Btn>
      <Btn href={`#${first}`}>See how it works</Btn>
    </>
  );
  if (page.slug === 'voice-ai') return <VoiceHero crumbs={crumbs} eyebrow={page.eyebrow} title={page.title} accent={page.accent} lede={page.lede}>{buttons}</VoiceHero>;
  const d = HERO_DIAGRAM[page.slug];
  if (d) return <DiagramHero crumbs={crumbs} eyebrow={page.eyebrow} title={page.title} accent={page.accent} lede={page.lede} diagram={d.node} hold={d.hold} hud={d.hud} hudR="Illustrative">{buttons}</DiagramHero>;
  return (
    <PageHero crumbs={crumbs} eyebrow={page.eyebrow} title={<>{page.title} <span className="grad-text">{page.accent}</span></>} lede={page.lede} image={page.image} alt={page.alt} position={page.position}>
      {buttons}
    </PageHero>
  );
}

const LIGHT_OK = new Set<Block['kind']>(['cards', 'note']);
const lightOk = (s: PageSection) => s.blocks.some((b) => b.kind === 'cards') && s.blocks.every((b) => LIGHT_OK.has(b.kind));

function SectionView({ s, n, tone }: { s: PageSection; n: number; tone?: 'light' | 'lift' }) {
  return (
    <Section id={s.id} n={String(n).padStart(2, '0')} tone={tone} eyebrow={s.eyebrow} title={s.title} intro={s.intro}>
      <div className="grid gap-20 lg:gap-24">{s.blocks.map((b, k) => <BlockView key={k} b={b} />)}</div>
    </Section>
  );
}

/** The product page: hero, proof, then the page's own order of storyline, problem, capabilities,
    comparison, process, plans and buyer questions, ending on a CTA that names the next step. */
function ProductBody({ page, plus }: { page: ContentPage; plus: PlatformPlus }) {
  const byId = new Map(page.sections.map((s) => [s.id, s]));
  const story = STORIES[page.slug];
  const nav = plus.order.map((id) => ({ id, label: id === plus.story.id ? plus.story.label : PART_LABEL[id] ?? byId.get(id)?.label ?? id }))
    .filter((it) => it.id !== 'why' || plus.why || byId.has('why'));
  let n = 0;
  const parts = plus.order.map((id) => {
    if (id === plus.story.id && story) return <div key={id}>{story()}</div>;
    if (id === 'why' && plus.why) { n++; return <Section key={id} id="why" n={String(n).padStart(2, '0')} tone="light" eyebrow={plus.why.eyebrow} title={plus.why.title} intro={plus.why.intro}><PhoneRail><Cards cols={4} items={plus.why.items} /></PhoneRail></Section>; }
    if (id === 'capabilities') { n++; const c = plus.capabilities; return <Section key={id} id={id} n={String(n).padStart(2, '0')} eyebrow={c.eyebrow} title={c.title} intro={c.intro}><Capabilities items={c.items} /></Section>; }
    // the Voice AI page draws its comparison and its languages as its own parts
    if (id === 'compare' && page.slug === 'voice-ai') { n++; const c = plus.compare; return <Section key={id} id={id} n={String(n).padStart(2, '0')} eyebrow={c.eyebrow} title={c.title} intro={c.intro}><VoiceCompare ours={c.ours} usual={c.usual} rows={c.rows} /></Section>; }
    if (id === 'languages' && page.slug === 'voice-ai') {
      const s = byId.get(id); const b = s?.blocks.find((x) => x.kind === 'cards');
      if (s && b && b.kind === 'cards') { n++; return <Section key={id} id={id} n={String(n).padStart(2, '0')} eyebrow={s.eyebrow} title={s.title} intro={s.intro}><VoiceLanguages items={b.items} /></Section>; }
    }
    if (id === 'compare') { n++; const c = plus.compare; return <Section key={id} id={id} n={String(n).padStart(2, '0')} eyebrow={c.eyebrow} title={c.title} intro={c.intro}><Compare ours={c.ours} usual={c.usual} rows={c.rows} /></Section>; }
    if (id === 'plans') { n++; const c = plus.plans; return <Section key={id} id={id} n={String(n).padStart(2, '0')} tone="lift" eyebrow={c.eyebrow} title={c.title} intro={c.intro}><Tiers items={c.items} note={c.note} /></Section>; }
    if (id === 'faq') { n++; const c = plus.faq; return <Section key={id} id={id} n={String(n).padStart(2, '0')} tone="lift" eyebrow={c.eyebrow} title={c.title} intro={c.intro}><Faq items={c.items} /></Section>; }
    const s = byId.get(id);
    if (!s) return null;
    n++;
    return <SectionView key={id} s={s} n={n} />;
  });
  const body = (
    <>
      <Hero page={page} plus={plus} />
      <ProofStrip items={plus.proof} note={plus.proofNote} />
      <SubNav items={nav} />
      {parts}
      <Related items={page.related} />
      <CtaBand title={plus.cta.title} body={plus.cta.body} cta={{ href: '/contact', label: plus.cta.verb }} />
    </>
  );
  return page.slug === 'voice-ai' ? <VoiceStage>{body}</VoiceStage> : body;
}

function PlainBody({ page }: { page: ContentPage }) {
  const lightAt = page.sections.findIndex((s, i) => i >= 1 && lightOk(s));
  return (
    <>
      <Hero page={page} />
      <SubNav items={page.sections.map((s) => ({ id: s.id, label: s.label }))} />
      {page.sections.map((s, i) => <SectionView key={s.id} s={s} n={i + 1} tone={i === lightAt ? 'light' : undefined} />)}
      <Related items={page.related} />
      <CtaBand {...(page.cta ?? {})} />
    </>
  );
}

// The page body depends on the slug, so it streams inside Suspense: the shared shell
// (header, frame, footer) stays instant on client navigation, and known slugs are
// still fully prerendered via generateStaticParams.
async function Content({ params }: Props) {
  const { slug } = await params;
  const page = getPlatform(slug);
  if (!page) notFound();
  const plus = PLATFORM_PLUS[slug];
  return plus ? <ProductBody page={page} plus={plus} /> : <PlainBody page={page} />;
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<section aria-hidden className="min-h-[92svh] bg-[radial-gradient(ellipse_at_50%_35%,rgba(61,139,255,.10),transparent_62%)]" />}>
      <Content params={params} />
    </Suspense>
  );
}
