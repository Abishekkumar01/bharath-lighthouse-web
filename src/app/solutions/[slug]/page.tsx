import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { Btn, Cards, CLIENTS, CtaBand, Feature, Layers, LogoStrip, Note, PageHero, Quote, Related, Section, Stats, Steps, SubNav } from '@/components/page/Kit';
import type { Block, ContentPage } from '@/content/platform';
import { getSolution, SOLUTION_BUY, SOLUTION_FLOWS, SOLUTIONS } from '@/content/solutions';
import Flow from '@/components/story/pages/Flow';
import SolutionHero3D from '@/components/scene3d/solutions';
import { ActBand, Faq } from '@/components/story/pages/Buy';
import SceneFeature from '@/components/scene3d/SceneFeature';
import CaseFeature from '@/components/cases/CaseFeature';
import { PhFold, PhRail } from '@/components/story/pages/Phone';

const LIGHT_OK = new Set<Block['kind']>(['cards', 'note']);

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return SOLUTIONS.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const s = getSolution(slug);
  return s ? { title: s.name, description: s.description } : {};
}

function BlockView({ b }: { b: Block }) {
  switch (b.kind) {
    // phones: a long run of short cards folds into rows; a few cards, linked cards and tagged cards ride a sideways rail
    case 'cards': return b.items.length >= 5 && !b.items.some((c) => c.href || c.tag || (c.n && c.n.length > 3))
      ? <PhFold><Cards cols={b.cols} items={b.items} /></PhFold>
      : <PhRail><Cards cols={b.cols} items={b.items} /></PhRail>;
    case 'steps': return <div className="sol-steps"><Steps items={b.items} /></div>;
    case 'feature': return b.visual ? <CaseFeature slug={b.visual} eyebrow={b.eyebrow} title={b.title} flip={b.flip}>{b.paras.map((t) => <p key={t}>{t}</p>)}</CaseFeature> : b.scene ? <SceneFeature scene={b.scene} eyebrow={b.eyebrow} title={b.title} paras={b.paras} flip={b.flip} /> : <Feature image={b.image} alt={b.alt} eyebrow={b.eyebrow} title={b.title} flip={b.flip}>{b.paras.map((t) => <p key={t}>{t}</p>)}</Feature>;
    case 'stats': return <div className="ph-stats"><Stats items={b.items} />{b.note && <Note>{b.note}</Note>}</div>;
    case 'layers': return <Layers items={b.items} />;
    case 'quote': return <Quote by={b.by}>{b.text}</Quote>;
    case 'logos': return <LogoStrip label={b.label} logos={CLIENTS.filter((c) => b.names.includes(c.name))} />;
    case 'note': return <div className="-mt-8 lg:-mt-9"><Note>{b.text}</Note></div>;
  }
}

function Body({ page }: { page: ContentPage }) {
  const flow = SOLUTION_FLOWS[page.slug];
  const buy = SOLUTION_BUY[page.slug];
  const off = flow ? 1 : 0;
  // one mid-page light sheet: the first section after the opener whose blocks all read well on light
  const lightAt = page.sections.findIndex((s, i) => i >= 1 && s.blocks.some((b) => b.kind === 'cards') && s.blocks.every((b) => LIGHT_OK.has(b.kind)));
  return (
    <>
      <div className={`relative ${buy ? 'sol-top' : ''}`}>
      <PageHero
        crumbs={[{ label: 'Solutions' }, { label: page.crumb }]}
        eyebrow={page.eyebrow}
        title={<>{page.title} <span className="grad-text">{page.accent}</span></>}
        lede={page.lede}
        image={buy ? undefined : page.image || undefined}
        alt={page.alt}
        position={page.position}
      >
        <Btn href="/contact" light>Talk to us</Btn>
        <Btn href={flow ? '#flow' : `#${page.sections[0].id}`}>{flow ? 'See how it flows' : 'Explore'}</Btn>
      </PageHero>
      {buy && <SolutionHero3D kind={buy.viz} className="sol-hv" />}
      </div>
      <SubNav items={[...(flow ? [{ id: 'flow', label: 'How it flows' }] : []), ...page.sections.map((s) => ({ id: s.id, label: s.label })), ...(buy ? [{ id: 'questions', label: 'Questions' }] : [])]} />
      {flow && <Flow def={flow} id="flow" n="01" />}
      {page.sections.map((s, i) => (
        <Section key={s.id} id={s.id} n={String(i + 1 + off).padStart(2, '0')} tone={i === lightAt ? 'light' : undefined} eyebrow={s.eyebrow} title={s.title} intro={s.intro}>
          <div className="grid gap-14 lg:gap-16">{s.blocks.map((b, k) => <BlockView key={k} b={b} />)}</div>
        </Section>
      ))}
      {buy && (
        <Section id="questions" n={String(page.sections.length + 1 + off).padStart(2, '0')} tone="lift" eyebrow="Before you decide" title="What your procurement and compliance team will ask">
          <Faq items={buy.faq} lead="Straight answers on data location, existing systems, audit and cost. Open each one; the ring shows how many you have covered." />
        </Section>
      )}
      <Related items={page.related} />
      {buy ? <ActBand fact={buy.act.fact} title={buy.act.title} body={buy.act.body} label={buy.act.label} /> : <CtaBand {...(page.cta ?? {})} />}
    </>
  );
}

// The page body depends on the slug, so it streams inside Suspense: the shared shell
// (header, frame, footer) stays instant on client navigation, and known slugs are
// still fully prerendered via generateStaticParams.
async function Content({ params }: Props) {
  const { slug } = await params;
  const page = getSolution(slug);
  if (!page) notFound();
  return <Body page={page} />;
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<section aria-hidden className="min-h-[92svh] bg-[radial-gradient(ellipse_at_50%_35%,rgba(61,139,255,.10),transparent_62%)]" />}>
      <Content params={params} />
    </Suspense>
  );
}
