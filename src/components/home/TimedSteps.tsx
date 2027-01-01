import type { ChapterId } from '@/components/three/director';

/** Like <Steps>, but each item lights at its own chapter progress (`at`), so the list can follow a 3D event schedule. */
export function TimedSteps({ chapter, at, items, tight }: { chapter: ChapterId; at: number[]; items: [string, string][]; tight?: boolean }) {
  return (
    <ol className={tight ? 'steps steps-tight' : 'steps'}>
      {items.map(([t, d], i) => (
        <li key={t} data-ch={chapter} data-at={at[i]} data-on="0">
          <span className="hud tabular-nums">{String(i + 1).padStart(2, '0')}</span>
          <span>
            <span className="block text-[15px] font-semibold uppercase tracking-[0.03em] text-white">{t}</span>
            <span className="mt-1 block text-[13.5px] font-light leading-snug text-ink-2">{d}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
