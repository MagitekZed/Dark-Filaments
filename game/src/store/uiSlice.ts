// store/uiSlice.ts — which view, menu and modal are open (§4.5). No engine knowledge.

import type { StateCreator } from 'zustand';

/** Pixels of the window the open upgrade menu takes: a column at the right, or a low list at
 *  the bottom. The column lies over the picture; over the list the picture makes room. What
 *  either would cover of the readouts and buttons steps aside. */
export interface MenuCover {
  right: number;
  bottom: number;
}
export const NO_COVER: MenuCover = { right: 0, bottom: 0 };

/** Less movement: as the player has chosen in Settings, or as the device is set. */
export type LessMovement = 'off' | 'on' | 'device';

export interface UiSlice {
  menuOpen: boolean;
  menuCover: MenuCover;
  // Settings, from the wheel; or where a save code goes in, from Return on the title.
  activeModal: 'settings' | 'return' | null;
  lessMovement: LessMovement;
  // Which chrome the player sees. 'title' = main menu (the engine ticks
  // underneath, but the player has not begun); 'game' = the running game. In the
  // store so that saving, taps and the dev clock know which it is.
  appView: 'title' | 'game';
  // The tiers whose scene has come, and those whose scene cannot be had any more while this page stays open
  // (scene/tiers/registry.ts).
  tiersHere: readonly number[];
  tiersLost: readonly number[];

  setMenuOpen(open: boolean): void;
  setMenuCover(cover: MenuCover): void;
  setActiveModal(modal: UiSlice['activeModal']): void;
  setAppView(v: 'title' | 'game'): void;
}

export const createUiSlice: StateCreator<UiSlice, [], [], UiSlice> = (set) => ({
  menuOpen: false,
  menuCover: NO_COVER,
  activeModal: null,
  lessMovement: 'device',
  appView: 'title',
  tiersHere: [],
  tiersLost: [],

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
