import type { Metadata } from 'next';
import { Section } from '@/components/page/Kit';
import SceneFeature from '@/components/scene3d/SceneFeature';

/* Theme lab: not linked from anywhere and not indexed. It exists so the light theme's 3D treatment can be
   judged on a converted page while /infrastructure itself is still dark-only. Open /theme-lab?theme=light. */
export const metadata: Metadata = { title: 'Theme lab', robots: { index: false, follow: false } };

export default function Page() {
  return (
    <div className="pt-28 lg:pt-32">
      <Section id="rack" n="01" eyebrow="Theme lab" title="The compute rack, in both themes"
        intro="The same live model, re-coloured by the theme control in the header: a lit showroom piece on dark, a matte architectural model on stone.">
        <SceneFeature scene="rack" eyebrow="Accelerators" title="Hopper and Blackwell Ultra-class accelerators">
          <p>On the light theme the rack is painted, not polished: graphite and mid-grey parts on a honed stone plinth, with a soft contact shadow.</p>
          <p>The parts that were light in the dark are drawn in BLH blue here, because added light disappears on a pale ground.</p>
        </SceneFeature>
      </Section>
    </div>
  );
}
