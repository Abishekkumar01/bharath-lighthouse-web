'use client';
import { useSyncExternalStore } from 'react';
import { KEY, LIGHT_ROUTES } from './themeBoot';

/* ==================================================================
   Theme: dark (the default, and the only one most visitors see) or a
   matte light palette.

   How it works
   - The visitor's choice lives in localStorage under KEY.
   - `<html data-theme="light">` switches the palette (styles/theme-light.css).
     It is set before the first paint by the inline script in app/layout.tsx
     (THEME_BOOT in lib/themeBoot.ts) and kept in step on navigation by useThemeSync().
   - Only routes listed in LIGHT_ROUTES have been converted. On every other
     route the attribute is left off, so an unconverted page never shows a
     half-light mixture; it simply stays dark.
   - 3D scenes read the effective theme with useTheme() and re-colour live.
   ================================================================== */

export type Theme = 'dark' | 'light';
const EVT = 'blh-theme';

const norm = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p);
export const canLight = (pathname: string) => LIGHT_ROUTES.includes(norm(pathname));

/** the stored choice, or null when the visitor has never been offered one */
export function readChoice(): Theme | null {
  try { const t = localStorage.getItem(KEY); return t === 'light' || t === 'dark' ? t : null; } catch { return null; }
}

/** put the page in step with the stored choice for this route */
export function applyTheme(pathname: string) {
  const light = readChoice() === 'light' && canLight(pathname);
  const d = document.documentElement;
  if (light === (d.dataset.theme === 'light')) return;
  if (light) d.dataset.theme = 'light'; else delete d.dataset.theme;
  window.dispatchEvent(new Event(EVT));
}

export function setChoice(t: Theme, pathname: string) {
  try { localStorage.setItem(KEY, t); } catch { /* private mode: the choice lasts for this page only */ }
  applyTheme(pathname);
  window.dispatchEvent(new Event(EVT));
}

const subscribe = (fn: () => void) => { window.addEventListener(EVT, fn); window.addEventListener('storage', fn); return () => { window.removeEventListener(EVT, fn); window.removeEventListener('storage', fn); }; };

/** the theme the page is showing right now (what 3D scenes and canvases should draw for) */
export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, () => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'), () => 'dark');
}

/** the stored choice; null until the control has been revealed for this visitor */
export function useThemeChoice(): Theme | null {
  return useSyncExternalStore(subscribe, readChoice, () => null);
}
