import type { ReactNode } from 'react';
import { Eyebrow } from '@/components/page/Kit';
import { Reveal } from '@/components/page/Motion';
import CaseVisual from './CaseVisual';

/** The Kit feature layout with a project vignette in place of a photograph:
 *  used where a picture of the actual work says more than a stock render. */
export default function CaseFeature({ slug, eyebrow, title, children, flip }: { slug: string; eyebrow: string; title: ReactNode; children: ReactNode; flip?: boolean }) {
  return (
    <div className={`grid items-center gap-12 lg:grid-cols-2 lg:gap-20 ${flip ? 'lg:[&>*:first-child]:order-2' : ''}`}>
      <Reveal>
        <div className="csv-frame csv-frame-lg"><CaseVisual slug={slug} /></div>
      </Reveal>
      <Reveal>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h3 className="title-c mt-5 !text-[clamp(24px,2.2vw,36px)]">{title}</h3>
        <div className="body-c mt-6 grid gap-4 text-[16px]">{children}</div>
      </Reveal>
    </div>
  );
}
