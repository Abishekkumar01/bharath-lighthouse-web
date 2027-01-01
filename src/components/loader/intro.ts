/**
 * How the site opens after the loader.
 *
 *   'tricolour'  saffron silk sweeps in from the right and green from the lower left; both wind right round the
 *                mark (saffron riding over the top, green beneath, like the flag with the mark as its white),
 *                light runs along them into the mark and powers it up, then they draw back to their own sides
 *                and melt into the dark.
 *   'classic'    the unveiling only: the pearl silk is drawn aside from the headline, without the tricolour.
 *
 * Change INTRO to switch for everyone. To compare without editing, add ?intro=classic or ?intro=tricolour
 * to the home page URL.
 */
export const INTRO: IntroMode = 'tricolour';

export type IntroMode = 'tricolour' | 'classic';

export function introMode(): IntroMode {
  if (typeof window === 'undefined') return INTRO;
  const q = new URLSearchParams(window.location.search).get('intro');
  return q === 'classic' || q === 'tricolour' ? q : INTRO;
}

/**
 * Hand-off between the loader (DOM) and the silk (inside the 3D canvas). The loader stamps `start` when it lets
 * go; the silk plays once per page load (a full reload plays it again, coming back to home does not).
 */
export const introState = {
  /** performance.now() when the silk should begin, -1 until the loader lets go */
  start: -1,
  /** set once the silk has finished (or was skipped) */
  done: false,
  /** the loader has run in this page session: coming back to home never shows it again */
  loaderShown: false,
  /**
   * The silk powers the mark up (read by the mark in worlds/RingWorld.tsx): `charge` is the seconds since the light
   * running along the ribbons reached the mark (-1 when there is none), `power` its overall strength (0 … 1).
   */
  charge: -1,
  power: 0,
};

/**
 * True only when this document itself was loaded (or refreshed) at the home page. Arriving at home by a link from
 * another page, or coming back to it, is not a page load: the loader and the opening silk are skipped then.
 */
export function isHomeDocumentLoad(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    const path = nav?.name ? new URL(nav.name).pathname : window.location.pathname;
    return path === '/';
  } catch {
    return window.location.pathname === '/';
  }
}
