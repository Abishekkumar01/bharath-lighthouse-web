/* Small server- and client-safe kit parts (no hooks). Styles: styles/story.css. */

/** Retired: cards are no longer wired to each other (the design moved to calm, separate cards).
 *  Kept as a no-op so existing imports keep compiling. */
export function CardWires() {
  return null;
}

export type CompareMark = 'yes' | 'partial' | 'no';
const MARK_LABEL: Record<CompareMark, string> = { yes: 'Yes', partial: 'Partly', no: 'No' };

/** A ✓ / partial / ✗ mark whose strokes draw when its .rv ancestor is revealed (--md: extra delay). */
export function Mark({ m, className }: { m: CompareMark; className?: string }) {
  return (
    <span className={`kit-mark km-${m} ${className ?? ''}`} role="img" aria-label={MARK_LABEL[m]}>
      <svg viewBox="0 0 24 24" aria-hidden>
        <circle className="mk-ring" cx="12" cy="12" r="10.5" pathLength={1} />
        {m === 'yes' && <path d="M7 12.4l3.3 3.3L17.2 8.8" pathLength={1} />}
        {m === 'partial' && <><path d="M12 1.5a10.5 10.5 0 0 1 0 21" pathLength={1} className="mk-half" /><path d="M8 12h8" pathLength={1} /></>}
        {m === 'no' && <path d="M8.6 8.6l6.8 6.8M15.4 8.6l-6.8 6.8" pathLength={1} />}
      </svg>
    </span>
  );
}
