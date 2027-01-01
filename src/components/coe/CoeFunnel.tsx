'use client';
import { useRef } from 'react';
import { CountUp } from '@/components/story/pages/Bits';
import { useEnter } from '@/components/story/pages/loop';

/* Centre of Excellence: the first selection drive as a narrowing funnel.
   A rounded, compact copy of the shared Funnel: bars fill in proportion as each figure counts up,
   and the student council gathers as a row of lit points. */
export default function CoeFunnel({ rows, aside }: { rows: { v: number; l: string }[]; aside?: { v: number; l: string } }) {
  const ref = useRef<HTMLDivElement>(null);
  useEnter(ref);
  const max = Math.max(...rows.map((r) => r.v));
  return (
    <div ref={ref} className="cfn grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
      <div className="cfn-panel grid gap-6 p-6 lg:p-8">
        {rows.map((r, i) => (
          <div key={r.l} className="cfn-row" style={{ ['--w' as string]: `${(r.v / max) * 100}%`, ['--d' as string]: `${i * 0.3}s` }}>
            <div className="flex items-baseline justify-between gap-6">
              <p className="body-c !text-[15.5px]">{r.l}</p>
              <CountUp value={String(r.v)} className="cfn-v tabular-nums" />
            </div>
            <span className="cfn-track"><span className="cfn-fill" /></span>
          </div>
        ))}
      </div>
      {aside && (
        <div className="cfn-panel cfn-aside flex flex-col justify-between gap-5 p-6 lg:p-8">
          <div>
            <CountUp value={String(aside.v)} className="cfn-v cfn-v-lg block tabular-nums" />
            <p className="body-c mt-2 !text-[15.5px]">{aside.l}</p>
          </div>
          <span className="cfn-council" aria-hidden>{Array.from({ length: aside.v }, (_, k) => <i key={k} style={{ transitionDelay: `${1 + k * 0.07}s` }} />)}</span>
        </div>
      )}
    </div>
  );
}
