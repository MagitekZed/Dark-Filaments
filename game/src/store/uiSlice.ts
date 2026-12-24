// store/uiSlice.ts — which view, menu and modal are open (§4.5). No engine knowledge.

import type { StateCreator } from 'zustand';

/** Pixels of the window the open upgrade menu takes, at the right or at the bottom. The
 *  picture and everything at the window's edges make room for it. */
export interface MenuCover {
  right: number;
  bottom: number;
}
export const NO_COVER: MenuCover = { right: 0, bottom: 0 };

export interface UiSlice {
  menuOpen: boolean;
  menuCover: MenuCover;
  activeModal: 'settings' | null;
  // Which chrome the player sees. 'title' = main menu (the engine ticks
  // underneath, but the player has not begun); 'game' = the running game. In the
  // store so that saving, taps and the dev clock know which it is.
  appView: 'title' | 'game';

  setMenuOpen(open: boolean): void;
  setMenuCover(cover: MenuCover): void;
  setActiveModal(modal: 'settings' | null): void;
  setAppView(v: 'title' | 'game'): void;
}

export const createUiSlice: StateCreator<UiSlice, [], [], UiSlice> = (set) => ({
  menuOpen: false,
  menuCover: NO_COVER,
  activeModal: null,
  appView: 'title',

  setMenuOpen(open) {
    set({ menuOpen: open });
  },
  setMenuCover(cover) {
    set({ menuCover: cover });
  },
  setActiveModal(modal) {
    set({ activeModal: modal });
  },
  setAppView(v) {
    set({ appView: v });
  },
});
