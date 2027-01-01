'use client';
import { useRef } from 'react';
import { Scene } from './Scene';
import { setStage, stageOf, useScrub } from './driver';
import { GovStack3D } from '@/components/scene3d';

/* 04 · Six layers, one governed system, built in 3D as you scroll. The layers land
   from the ground up: knowledge, the department's own models, rules & context,
   applications, the officer's workspace. Then the sovereignty layer closes around
   all of it, and a question travels down through the stack and back up with its
   sources. The 3D timeline (components/scene3d/GovStack) uses the same stage
   points as the captions below. */

const LAYERS = [
  { tag: 'Layer 05', title: 'Knowledge & data', parts: ['Government documents', 'Acts, rules & circulars', 'Department databases', 'Knowledge graph', 'Single source of truth'] },
  { tag: 'Layer 04', title: 'Neural AI core', parts: ['Department-specific small language models', 'Context-aware', 'Explainable', 'Human reviewed', 'Quantum-safe'] },
  { tag: 'Layer 03', title: 'Orchestration & intelligence', parts: ['Query analyser', 'Policy & rule engine', 'Retrieval', 'Context builder', 'Workflow executor', 'Response composer'] },
  { tag: 'Layer 02', title: 'Application & experience', parts: ['Web', 'Mobile', 'e-Office & workflow integration', 'Citizen and department service apps'] },
  { tag: 'Layer 01', title: 'User & access', parts: ['Officer interface', 'Department dashboard', 'Admin console', 'Secure external access'] },
];
const SOV = { tag: 'Layer 06', title: 'Sovereignty, security & governance', parts: ['Government-approved hosting', 'Role-based access', 'Audit logs', 'Privacy by design', 'Human oversight', 'Compliance & traceability'] };

export default function Architecture() {
  const ref = useRef<HTMLElement>(null);

  useScrub(ref, (p) => {
    const root = ref.current; if (!root) return;
    root.style.setProperty('--p', p.toFixed(4));
    setStage(root, stageOf(p, [0.05, 0.18, 0.31, 0.44, 0.57, 0.72]));
  });

  return (
    <Scene ref={ref} id="architecture" n="05" eyebrow="Architecture" title="Six layers, from source to officer" vh={230}
      intro="Each question is analysed, checked against policy and rules, answered from the department’s own knowledge, and returned with its sources, inside a sovereignty and security layer that surrounds everything."
      steps={[...LAYERS, SOV].map((l) => ({ k: l.tag, title: l.title, body: l.parts.join(' · ') }))}>
      <GovStack3D mode="pin" className="s3-nag" />
    </Scene>
  );
}
