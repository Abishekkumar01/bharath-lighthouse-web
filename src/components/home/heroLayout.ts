/**
 * How the home page opens.
 *
 *   'split'    the headline sits on the left and the mark (with its halftone ring) on the right. The mark stays
 *              right while "Who we are" reads, then glides back to the centre as the tunnel opens.
 *   'centred'  the earlier layout: the mark in the upper middle, the headline centred beneath it.
 *
 * Change HERO_LAYOUT to switch for everyone. To compare without editing, add ?hero=centred or ?hero=split to
 * the home page URL. Portrait screens (phones) always use the centred composition.
 */
export const HERO_LAYOUT: HeroLayout = 'split';

export type HeroLayout = 'split' | 'centred';

let cached: HeroLayout | null = null;
export function heroLayout(): HeroLayout {
  if (cached) return cached;
  if (typeof window === 'undefined') return HERO_LAYOUT;
  const q = new URLSearchParams(window.location.search).get('hero');
  cached = q === 'centred' || q === 'split' ? q : HERO_LAYOUT;
  return cached;
}

/** The split composition needs a landscape frame; below this aspect the centred one is used. */
export const SPLIT_MIN_ASPECT = 1.25;

export function heroIsSplit(): boolean {
  if (typeof window === 'undefined') return HERO_LAYOUT === 'split';
  return heroLayout() === 'split' && window.innerWidth / Math.max(1, window.innerHeight) >= SPLIT_MIN_ASPECT;
}
