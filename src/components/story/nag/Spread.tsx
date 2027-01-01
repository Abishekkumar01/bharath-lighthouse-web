'use client';
import { useRef } from 'react';
import { Scene } from './Scene';
import { setStage, stageOf, useScrub } from './driver';
import { Islands3D } from '@/components/scene3d';

/* 07 · From one department to every department, in 3D. One department island lights
   with its records, its own model and its officers; the same pattern repeats around
   the State, department by department; each links into the State Intelligence core;
   a sovereign boundary closes over the whole. The 3D timeline (components/scene3d/Islands)
   uses the same stage points as the captions. */

export default function Spread() {
  const ref = useRef<HTMLElement>(null);

  useScrub(ref, (p) => {
    const root = ref.current; if (!root) return;
    root.style.setProperty('--p', p.toFixed(4));
    setStage(root, stageOf(p, [0.04, 0.2, 0.6, 0.8]));
  });

  return (
    <Scene ref={ref} id="scale" n="07" eyebrow="Scale" title="From one department to every department" vh={250}
      intro="The vision is to build intelligence department by department, then connect it into one governed State Intelligence Brain."
      stepLabel="Stage"
      steps={[
        { title: 'Start with one department', body: 'Its records become a single source of truth, and its own model learns the department’s Acts, rules, files and decisions.' },
        { title: 'Reuse what works', body: 'Proven components become reusable State building blocks, applied to the next department and the next.' },
        { title: 'Connect the departments', body: 'Each department’s model links into the State Intelligence Brain, which connects departments without replacing what each one runs.' },
        { title: 'One government, many departments', body: 'Leadership sees across departments, while every department’s data and models stay inside the sovereign boundary.' },
      ]}>
      <Islands3D mode="pin" className="s3-nag" />
    </Scene>
  );
}
