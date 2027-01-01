'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { applyTheme, canLight, setChoice, useTheme, useThemeChoice } from '@/lib/theme';

/** Keeps `<html data-theme>` in step with the stored choice as the visitor moves between pages. Mount once. */
export function useThemeSync() {
  const pathname = usePathname();
  useEffect(() => { applyTheme(pathname); }, [pathname]);
}

/**
 * The appearance control: one small round button, a disc split into a lit half and a shaded half that turns
 * over when pressed. It is rendered only once a choice exists for this visitor (the page was opened with
 * `?theme`, or they have chosen before) and only on pages that have a light treatment.
 */
export default function ThemeToggle({ className = '' }: { className?: string }) {
  const pathname = usePathname();
  const choice = useThemeChoice();
  const theme = useTheme();
  if (choice === null || !canLight(pathname)) return null;
  const light = theme === 'light';
  return (
    <button type="button" className={`theme-btn ${className}`} aria-pressed={light} aria-label={light ? 'Switch to the dark theme' : 'Switch to the light theme'}
      title={light ? 'Dark theme' : 'Light theme'} onClick={() => setChoice(light ? 'dark' : 'light', pathname)} data-sfx="none">
      <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden>
        <circle cx="10" cy="10" r="7.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path className="theme-half" d="M10 2.75a7.25 7.25 0 0 1 0 14.5Z" fill="currentColor" />
      </svg>
    </button>
  );
}
