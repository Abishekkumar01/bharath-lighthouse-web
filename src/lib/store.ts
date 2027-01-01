import { create } from 'zustand';

type State = {
  /** loader finished and the visitor chose to enter */
  entered: boolean;
  /** asset loading progress 0..1 */
  loaded: number;
  soundOn: boolean;
  /** smoothed scroll position in px and velocity (px/frame) from Lenis */
  scroll: number;
  velocity: number;
  /** active home chapter id */
  chapter: string;
  menuOpen: boolean;
  setEntered: (v: boolean) => void;
  setLoaded: (v: number) => void;
  setSound: (v: boolean) => void;
  setScroll: (y: number, v: number) => void;
  setChapter: (id: string) => void;
  setMenuOpen: (v: boolean) => void;
};

export const useApp = create<State>((set) => ({
  entered: false,
  loaded: 0,
  soundOn: false,
  scroll: 0,
  velocity: 0,
  chapter: 'hero',
  menuOpen: false,
  setEntered: (entered) => set({ entered }),
  setLoaded: (loaded) => set((s) => ({ loaded: Math.max(s.loaded, loaded) })),
  setSound: (soundOn) => set({ soundOn }),
  setScroll: (scroll, velocity) => set({ scroll, velocity }),
  setChapter: (chapter) => set({ chapter }),
  setMenuOpen: (menuOpen) => set({ menuOpen }),
}));

/** Non-reactive scroll readout for render loops (avoids re-rendering React on every frame). */
export const scrollState = { y: 0, v: 0, vh: 1, sections: [] as { id: string; top: number; height: number }[], footerTop: 1e9, footerH: 0 };
/** how far the footer has risen into view, in px (0 until the page end) */
export const footerOverlap = () => Math.max(0, Math.min(scrollState.footerH, scrollState.y + scrollState.vh - scrollState.footerTop));
