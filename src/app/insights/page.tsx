import type { Metadata } from 'next';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { Btn, CardWires, CtaBand, Faq, LogoStrip, PageHero, PRESS, Related, Section, Stats, Steps, StoryIndex, SubNav } from '@/components/page/Kit';
import { Live, Reveal } from '@/components/page/Motion';
import { splitWords } from '@/components/page/split';
import { InsightsBoard } from '@/components/page/InsightsBoard';
import InsightsRail from '@/components/page/InsightsRail';
import { Ticker } from '@/components/page/Ticker';
import { Timeline } from '@/components/page/Timeline';
import '@/styles/insights.css';
import { ARTICLES, CLIPPING, NEWS, READER_FAQ, allTopics, formatDate, getArticle, headingsOf, readingMinutes, shortDate, slugify, topicsOf } from '@/content/insights';

export const metadata: Metadata = {
  title: 'Insights',
  description: 'Perspectives from Bharath Lighthouse on AI in governance: Neural AI Governance, responsible adoption, events and press coverage.',
};

const v = (o: Record<string, string | number>) => o as CSSProperties;

export default function Page() {
  const byDate = [...ARTICLES].sort((a, b) => b.date.localeCompare(a.date));
  const lead = getArticle('neural-ai-governance-a-new-era') ?? byDate[0];
  const leadTitle = splitWords(lead.title);
  const contents = headingsOf(lead);
  const rail = byDate.map((a) => ({
    slug: a.slug, title: a.title, date: shortDate(a.date), topics: topicsOf(a), image: a.image, excerpt: a.excerpt, minutes: readingMinutes(a),
  }));
  const timeline = NEWS.map((x, i) => ({
    id: `tl-${i + 1}`, date: shortDate(x.date), kind: x.kind, title: x.title, body: x.body, links: x.links, image: x.image,
    imageAlt: x.image ? `${CLIPPING.outlet} clipping, ${CLIPPING.edition}` : undefined,
  }));
  const quote = splitWords(CLIPPING.quote, 'fade');
  const read = (slug: string, label: string) => <Link href={`/insights/${slug}`} className="hud mt-3 flex min-h-10 w-fit items-center gap-2 text-ink-2 hover:text-white lg:mt-5 lg:inline-flex lg:min-h-0 lg:w-auto">{label} <span className="arrow text-[var(--ice)]">→</span></Link>;

  return (
    <>
      <PageHero
        crumbs={[{ label: 'Insights' }]}
        eyebrow="Insights"
        title={<>Perspectives on AI <span className="grad-text">in governance</span></>}
        lede="Articles, events and press coverage from Bharath Lighthouse: why government needs AI that is transparent and accountable, and how we build it."
        aside={<InsightsBoard />}
      >
        <Btn href="#featured" light>Read the latest</Btn>
      </PageHero>

      <SubNav items={[
        { id: 'featured', label: 'Featured' },
        { id: 'library', label: 'Library' },
        { id: 'path', label: 'Reading path' },
        { id: 'timeline', label: 'Timeline' },
        { id: 'press', label: 'Press' },
        { id: 'questions', label: 'Questions' },
      ]} />

      <Ticker label="Latest" items={[
        ...byDate.map((a) => ({ meta: shortDate(a.date), text: a.title, href: `/insights/${a.slug}` })),
        { meta: shortDate(CLIPPING.date), text: `In the press: ${CLIPPING.outlet}, ${CLIPPING.edition}`, href: '#press' },
        { meta: 'Mar 2025', text: 'Neural AI Governance Summit 2025, Trident Hotel, Hyderabad', href: '#timeline' },
      ]} />

      <Section tight className="!pb-4 lg:!pb-6">
        <Stats items={[
          { v: String(ARTICLES.length), l: 'Articles on AI in government, from our founder and team', tag: 'Jan to Mar 2025' },
          { v: '5', l: 'Pillars of Neural AI Governance, set out in our founder’s note' },
          { v: '1', l: 'Summit hosted: Neural AI Governance Summit 2025, Hyderabad' },
          { v: String(PRESS.length + 1), l: 'News titles that have featured our work' },
        ]} />
      </Section>

      {/* 01 · Featured story */}
      <Section id="featured" n="01" eyebrow="Featured" title="Start with the idea behind our work"
        intro="Our founder on why government needs AI it can explain and answer for, and why he named it Neural AI Governance.">
        <Live reveal={false} progress={[0.9, 0.35]} fx className="ins-feat grid gap-px border border-[var(--line)] bg-[var(--line)] lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]" style={v({ '--n': 1 })}>
          <Live progress={[1, 0]} className="kit-media ins-feat-media relative min-h-[300px] overflow-hidden bg-[var(--bg-2)] lg:min-h-[600px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={lead.image} alt="" loading="lazy" className="kit-par absolute inset-0 h-full w-full object-cover" />
            <span className="absolute inset-0 bg-[linear-gradient(180deg,transparent_45%,rgba(4,5,7,.85))]" aria-hidden />
            <span className="mf-cover" aria-hidden />
            <span className="mf-scan" aria-hidden />
            <span className="mf-hud" aria-hidden><i /><i /><i /><i /></span>
            <div className="ins-feat-cap absolute inset-x-0 bottom-0 z-[5] flex flex-wrap items-end justify-between gap-x-4 gap-y-2 p-6 sm:p-7 lg:gap-4 lg:p-10">
              <p className="hud"><span className="hud-ink" data-scramble>Featured · 01</span></p>
              <p className="hud">{lead.author}</p>
            </div>
          </Live>
          <Reveal className="card kit-card relative flex flex-col justify-between gap-9 p-6 sm:gap-12 sm:p-8 lg:p-12" style={v({ '--i': 0 })}>
            <CardWires />
            <div className="relative z-[1]">
              <p className="hud ln" style={v({ '--i': 0 })}><span className="hud-ink" data-scramble>{lead.category}</span> · {formatDate(lead.date)} · {readingMinutes(lead)} min read</p>
              <h3 className="title-c kit-words mt-7 !text-[clamp(24px,2.1vw,34px)]" style={v({ '--wd': '120ms' })}>{leadTitle.node}</h3>
              <blockquote className="ins-pull ln mt-8" style={v({ '--i': 3 })}>Governments need AI, but they need AI that is transparent, ethical and accountable.</blockquote>
              <div className="ln mt-10" style={v({ '--i': 4 })}>
                <p className="hud !text-[11px] xl:!text-[10px]">In this article</p>
                <ol className="ins-toc mt-4">
                  {contents.map((h, i) => (
                    <li key={h} style={v({ '--k': i })}>
                      <Link href={`/insights/${lead.slug}#${slugify(h)}`}><span className="n">{String(i + 1).padStart(2, '0')}</span>{h}</Link>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
            <div className="ln relative z-[1] flex flex-wrap items-center justify-between gap-5" style={v({ '--i': 5 })}>
              <Btn href={`/insights/${lead.slug}`} light>Read the article</Btn>
              <span className="ins-meter hud"><i />{readingMinutes(lead)} min</span>
            </div>
          </Reveal>
        </Live>
      </Section>

      {/* 02 · Library */}
      <Section id="library" n="02" eyebrow="Library" title="Every article, by topic"
        intro="Filter by topic, then drag, swipe or use the arrows. The rail moves on its own until you take over.">
        <InsightsRail articles={rail} topics={allTopics()} />
      </Section>

      {/* 03 · Reading path */}
      <Section id="path" n="03" tone="lift" eyebrow="Reading path" title="Four reads, in order"
        intro="New to Neural AI Governance? Read them in this order: why it matters, what it looks like, how to start, and where it is going.">
        <Steps items={[
          { title: 'Why it matters', body: <>Why governments need AI that is transparent, ethical and accountable.{read('neural-ai-governance-a-new-era', 'Neural AI Governance')}</> },
          { title: 'What it looks like', body: <>An assistant that answers from verified government data, in Hindi, English and Kannada.{read('introducing-maa', 'Introducing MAA')}</> },
          { title: 'How to start', body: <>Know the AI you already use, set accountability, and keep risk in check.{read('implementing-ai-governance', 'Implementing AI governance')}</> },
          { title: 'Where it is going', body: <>Innovation with fairness, transparency and accountability kept intact.{read('future-of-ai-governance', 'The future of AI governance')}</> },
        ]} />
      </Section>

      {/* 04 · Timeline: a pinned index beside a scroll-drawn spine */}
      <Section id="timeline" n="04" eyebrow="Timeline" title="The record so far"
        intro="What we have written, the summit we hosted and the coverage it earned, in date order.">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,8fr)] lg:gap-20">
          <div className="hidden lg:sticky lg:top-32 lg:block lg:self-start">
            <StoryIndex label="Timeline entries" window={[0.62, 0.62]} items={timeline.map((t) => ({ id: t.id, label: `${t.date} · ${t.kind}` }))} />
          </div>
          <Timeline items={timeline} />
        </div>
      </Section>

      {/* 05 · Press */}
      <Section id="press" n="05" eyebrow="News & press" title="In the news"
        intro="Our work on sovereign AI for government has been covered in national and regional media.">
        <Live reveal={false} progress={[0.9, 0.4]} fx className="ins-press grid items-start gap-10 md:grid-cols-[minmax(0,4fr)_minmax(0,6fr)] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20" style={v({ '--n': 1 })}>
          <Live className="ins-clip card kit-card kit-media relative overflow-hidden border border-[var(--line)]" style={v({ '--i': 0, aspectRatio: `${CLIPPING.width} / ${CLIPPING.height}` })}>
            <a href={CLIPPING.image} target="_blank" rel="noopener" className="block h-full w-full" aria-label={`Open the ${CLIPPING.outlet} clipping in full`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={CLIPPING.image} width={CLIPPING.width} height={CLIPPING.height} loading="lazy"
                alt={`${CLIPPING.outlet}, ${CLIPPING.edition}, ${formatDate(CLIPPING.date)}, page ${CLIPPING.page}: “${CLIPPING.headline}”`}
                className="h-full w-full object-cover" />
            </a>
            <span className="mf-cover" aria-hidden />
            <span className="mf-scan" aria-hidden />
            <span className="mf-hud" aria-hidden><i /><i /><i /><i /></span>
            <span className="ins-loupe hud" aria-hidden>Hover to read</span>
          </Live>
          <div>
            <Reveal>
              <p className="hud ln" style={v({ '--i': 0 })}><span className="hud-ink" data-scramble>{CLIPPING.outlet}</span> · {CLIPPING.edition} · {shortDate(CLIPPING.date)} · Page {CLIPPING.page}</p>
              <h3 className="title-c ln mt-6 !text-[clamp(24px,2.2vw,36px)]" style={v({ '--i': 1 })}>{CLIPPING.headline}</h3>
              <p className="body-c ln mt-6 text-[16px]" style={v({ '--i': 2 })}>{CLIPPING.summary}</p>
            </Reveal>
            <Live progress={[0.85, 0.45]} className="kit-quote ins-quote mt-10" style={v({ '--wn': quote.count })}>
              <p className="ln text-[clamp(19px,1.6vw,25px)] font-normal leading-[1.45] text-white" style={v({ '--i': 0 })}>
                <span className="text-[var(--ice)]">“</span>{quote.node}<span className="text-[var(--ice)]">”</span>
              </p>
              <p className="hud ln mt-6 flex items-center gap-3" style={v({ '--i': 1 })}><span className="kq-rule" aria-hidden />{CLIPPING.quoteBy}, as reported</p>
            </Live>
            <Reveal className="mt-10">
              <p className="ins-point ln" style={v({ '--i': 0 })}><span className="hud hud-ink mb-2 block !text-[11px] xl:!text-[10px]">On where data lives, as reported</span>{CLIPPING.point}</p>
              <p className="hud ln mt-8 !normal-case !tracking-[0.04em] !text-[12px] text-muted" style={v({ '--i': 1 })}>Press coverage: {CLIPPING.outlet}, {CLIPPING.edition}, {formatDate(CLIPPING.date)}, page {CLIPPING.page}.</p>
            </Reveal>
          </div>
        </Live>
        <div className="mt-14 lg:mt-20">
          <LogoStrip logos={PRESS} label="As featured in" />
        </div>
      </Section>

      {/* 06 · Questions */}
      <Section id="questions" n="06" tone="lift" eyebrow="Questions" title="Questions readers ask us"
        intro="Answered from our own articles and the press coverage on this page.">
        <Faq items={READER_FAQ} name="insights-faq" />
      </Section>

      <Related items={[
        { href: '/neural-ai-governance', label: 'Neural AI Governance', desc: 'The framework behind our work, step by step.' },
        { href: '/case-studies', label: 'Case studies', desc: 'Platforms built with the departments that run on them.' },
        { href: '/about', label: 'About us', desc: 'Who we are and why we build for government.' },
      ]} />
      <CtaBand
        eyebrow="From reading to doing"
        title="Bring governed AI to your department"
        body="We start with three to five high-impact use cases and measure each one. Tell us where your department loses the most time."
        cta={{ href: '/contact', label: 'Talk to our team' }}
      />
    </>
  );
}
