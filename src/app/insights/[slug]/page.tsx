import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import type { ReactNode } from 'react';
import type { CSSProperties } from 'react';
import { CardWires, CtaBand, PageHero, Section } from '@/components/page/Kit';
import { Live, Reveal } from '@/components/page/Motion';
import '@/styles/insights.css';
import { ARTICLES, formatDate, getArticle, headingsOf, readingMinutes, slugify, type Block } from '@/content/insights';

const v = (o: Record<string, string | number>) => o as CSSProperties;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = getArticle((await params).slug);
  if (!a) return {};
  return { title: a.title, description: a.excerpt, openGraph: { type: 'article', publishedTime: a.date } };
}

/** "**Lead.** rest" → bold lead-in, plain rest. */
function rich(text: string): ReactNode {
  const m = text.match(/^\*\*(.+?)\*\*\s*(.*)$/);
  return m ? <><strong>{m[1]}</strong> {m[2]}</> : text;
}

function render(b: Block, k: number) {
  if ('h' in b) return <h2 key={k} id={slugify(b.h)} className="scroll-mt-28">{b.h}</h2>;
  if ('ul' in b) return <ul key={k}>{b.ul.map((li) => <li key={li}>{rich(li)}</li>)}</ul>;
  if ('q' in b) return <blockquote key={k} className="!my-8 border-l border-[var(--ice)] pl-5 text-[clamp(19px,1.6vw,26px)] font-normal leading-snug text-white sm:!my-10 sm:pl-6">“{b.q}”</blockquote>;
  return <p key={k}>{rich(b.p)}</p>;
}

async function ArticleDetail({ params }: Props) {
  const { slug } = await params;
  const a = getArticle(slug);
  if (!a) notFound();
  const others = ARTICLES.filter((o) => o.slug !== a.slug);

  return (
    <>
      <PageHero
        crumbs={[{ label: 'Insights', href: '/insights' }, { label: a.category }]}
        eyebrow={a.category}
        title={a.title}
        lede={a.excerpt}
        image={a.image}
        alt=""
      />

      <Section>
        <Live reveal={false} progress={[0.25, 0.75]} className="ins-article grid gap-8 sm:gap-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,8fr)] lg:gap-24">
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <Reveal>
              <dl className="ins-facts grid grid-cols-2 gap-px border border-[var(--line)] bg-[var(--line)] sm:grid-cols-4 lg:grid-cols-1">
                {[['Published', formatDate(a.date)], ['Author', a.author], ['Reading time', `${readingMinutes(a)} ${readingMinutes(a) === 1 ? 'minute' : 'minutes'}`], ['Topic', a.category]].map(([k, v]) => (
                  <div key={k} className="bg-[var(--bg)] px-4 py-4 sm:px-5 lg:px-6 lg:py-5">
                    <dt className="hud !text-[11px] xl:!text-[10px]">{k}</dt>
                    <dd className="mt-2 text-[14px] leading-snug text-white lg:text-[14.5px]">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-8 hidden lg:block">
                <p className="ins-meter hud"><i />Reading progress</p>
                {headingsOf(a).length > 0 && (
                  <ol className="ins-toc mt-6">
                    {headingsOf(a).map((h, i) => (
                      <li key={h} style={v({ '--k': i })}><a href={`#${slugify(h)}`}><span className="n">{String(i + 1).padStart(2, '0')}</span>{h}</a></li>
                    ))}
                  </ol>
                )}
              </div>
              <Link href="/insights" className="hud group mt-5 flex min-h-10 w-fit items-center gap-2 text-ink-2 hover:text-white lg:mt-8 lg:min-h-0 lg:w-auto"><span className="text-[var(--ice)]">←</span> All insights</Link>
            </Reveal>
          </aside>
          <Reveal as="article" className="prose-blh max-w-[72ch]">
            {a.body.map(render)}
          </Reveal>
        </Live>
      </Section>

      <Section eyebrow="Keep reading" title="More insights" tight>
        <Live reveal={false} progress={[0.95, 0.55]} fx className="ins-more kit-cards grid gap-px border border-[var(--line)] bg-[var(--line)] md:grid-cols-3" style={v({ '--n': others.length })}>
          {others.map((o, i) => (
            <Reveal key={o.slug} delay={i * 80} className="card kit-card group" style={v({ '--i': i })}>
              <CardWires />
              <Link href={`/insights/${o.slug}`} className="relative z-[1] flex h-full flex-col justify-between gap-7 p-6 sm:gap-10 lg:p-10">
                <span>
                  <span className="hud block !text-[11px] xl:!text-[10px]"><span className="hud-ink">{o.category}</span> · {formatDate(o.date)}</span>
                  <span className="mt-5 block text-[17px] font-semibold uppercase leading-tight tracking-[0.02em] sm:mt-6 lg:text-[18px]">{o.title}</span>
                </span>
                <span className="hud flex items-center gap-2 text-ink-2 group-hover:text-white">{readingMinutes(o)} min read <span className="arrow">→</span></span>
              </Link>
            </Reveal>
          ))}
        </Live>
      </Section>
      <CtaBand />
    </>
  );
}

/** The page reads its slug inside Suspense, so client navigations reuse one shared shell
 *  (Next 16 instant navigations); known slugs are still fully prerendered. */
export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<section className="min-h-[92svh] bg-[var(--bg)]" aria-busy="true" />}>
      <ArticleDetail params={params} />
    </Suspense>
  );
}
