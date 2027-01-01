'use client';
import PinStory, { type PinStep } from './PinStory';
import { Vault3D } from '@/components/scene3d';

const STEPS: PinStep[] = [
  { title: 'Owned models, owned records', body: 'The department’s own model sits beside its Acts, orders and records. Nothing is rented from a public service.' },
  { title: 'The boundary closes', body: 'Models, data, keys and logs are placed inside one boundary, on infrastructure the government controls in India.' },
  { title: 'No public path in, nothing out unless allowed', body: 'The public internet cannot reach the models. Outbound traffic stops at a gate unless it is explicitly allowed.' },
  { title: 'Access by role, every answer logged', body: 'An officer’s question enters through a role check, and every request and answer is written to the audit log.' },
  { title: 'A kill switch within reach', body: 'If anything looks wrong, the service stops on command. Everything holds still inside the boundary.' },
];

export default function SovereignBoundary() {
  return (
    <PinStory id="boundary" eyebrow="Storyline" title="One boundary around everything that matters" steps={STEPS} hud="Sovereign boundary" hudR="Illustrative">
      <Vault3D mode="pin" className="s3-fill s3-vault" />
    </PinStory>
  );
}
