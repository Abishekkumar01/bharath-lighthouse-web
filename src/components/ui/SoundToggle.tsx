'use client';
import { useApp } from '@/lib/store';
import { audio } from '@/lib/audio';

export default function SoundToggle({ withLabel = false }: { withLabel?: boolean }) {
  const on = useApp((s) => s.soundOn);
  const setSound = useApp((s) => s.setSound);
  const toggle = async () => {
    if (on) { audio.disable(); setSound(false); }
    else { setSound(true); await audio.enable(); }
  };
  return (
    <button onClick={toggle} className="glass flex h-10 items-center gap-2.5 rounded-full px-3.5" aria-pressed={on} aria-label={on ? 'Turn sound off' : 'Turn sound on'} data-sound="toggle">
      <span className="flex h-3 items-end gap-[2px]" aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className="w-[2px] rounded-full bg-[var(--ice)]"
            style={{
              height: on ? undefined : 3,
              animation: on ? `eq 1.${2 + i}s ${i * 0.13}s ease-in-out infinite alternate` : 'none',
              opacity: on ? 1 : 0.55,
            }}
          />
        ))}
      </span>
      {withLabel && <span className="hud !text-[10px] !tracking-[0.2em] text-ink-2">{on ? 'Sound on' : 'Sound off'}</span>}
      <style>{`@keyframes eq { 0% { height: 3px } 100% { height: 12px } }`}</style>
    </button>
  );
}
