import type { ReactNode } from 'react';
import { Eyebrow } from '@/components/page/Kit';
import { Islands3D, Rack3D } from '@/components/scene3d';

export type FeatureScene = 'islands' | 'rack';

/** A feature row whose picture is a live 3D scene instead of a still (same layout as Kit's Feature).
    Product miniatures sit on their own dark stage, so they read the same on light and dark sections. */
export default function SceneFeature({ scene, eyebrow, title, paras, children, flip }: { scene: FeatureScene; eyebrow: string; title: ReactNode; paras?: string[]; children?: ReactNode; flip?: boolean }) {
  return (
    <div className={`grid items-center gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16 ${flip ? 'lg:[&>*:first-child]:order-2' : ''}`}>
      <div className={`sf-stage relative aspect-[16/11] w-full ${scene === 'islands' ? '' : 's3-stage'}`}>
        {scene === 'islands' && <Islands3D mode="enter" className="s3-fill" />}
        {scene === 'rack' && <Rack3D mode="enter" className="s3-fill" />}
      </div>
      <div>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h3 className="title-c mt-5 !text-[clamp(24px,2.2vw,36px)]">{title}</h3>
        <div className="body-c mt-6 grid gap-4 text-[16px]">{paras ? paras.map((t) => <p key={t}>{t}</p>) : children}</div>
      </div>
    </div>
  );
}
