// store/uiSlice.ts — which view, sheet and modal are open (§4.5). No engine knowledge.

import type { StateCreator } from 'zustand';

export interface UiSlice {
  sheetOpen: boolean;
  activeModal: 'settings' | null;
  // Which chrome the player sees. 'title' = main menu (the engine ticks
  // underneath, but the player has not begun); 'game' = the running game. In the
  // store so that saving, taps and the dev clock know which it is.
  appView: 'title' | 'game';

  setSheetOpen(open: boolean): void;
  setActiveModal(modal: 'settings' | null): void;
  setAppView(v: 'title' | 'game'): void;
}

export const createUiSlice: StateCreator<UiSlice, [], [], UiSlice> = (set) => ({
  sheetOpen: false,
  activeModal: null,
  appView: 'title',

  setSheetOpen(open) {
    set({ sheetOpen: open });
  },
  setActiveModal(modal) {
    set({ activeModal: modal });
  },
  setAppView(v) {
    set({ appView: v });
  },
});
