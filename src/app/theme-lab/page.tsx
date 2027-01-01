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
        intro="The same live model, re-coloured by the theme control in the header: a lit showroom piece on dark, and the same dark piece photographed in a pale studio on light.">
        <SceneFeature scene="rack" eyebrow="Accelerators" title="Hopper and Blackwell Ultra-class accelerators">
          <p>On the light theme the rack stays the dark object on the page: deep navy satin with brushed handles and fins, standing in its own soft shadow.</p>
          <p>Its lights are the same blue in both themes. They sit on the rack&apos;s dark faces, so they glow on a pale ground as well.</p>
        </SceneFeature>
      </Section>
    </div>
  );
}
