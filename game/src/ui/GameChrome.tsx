// ui/GameChrome.tsx — the running-game Edge-Vignette chrome shell (scaffold §3 G5).
//
// Composes the player-facing chrome OVER the CosmicCanvas scene, all driven by
// live engine state via selectors. The chrome root is pointer-events:none so
// taps fall through to the scene (CosmicCanvas owns the tap → firePull +
// sendClick); only the interactive children (gear, menu, cards, upgrade-hit,
// consolidate button) re-enable pointer events and stopPropagation so a chrome
// tap never also fires scene income.
//
// Surfaces (z-order low → high inside the root):
//   ClickVerb (at each tap) · ConsolidationBar (top edge) · MassReadout
//   (top-left) · CausalConnections (bottom-right, unlabeled static) ·
//   SettingsGear (top-right) · the Upgrades label (bottom-center, always there) ·
//   the Consolidate button (when the gate is ready) · UpgradeMenu. Beside the open menu
//   the root is as much smaller as the menu is large, so nothing at its edges is ever
//   under it. The fading narrator (NarratorSurface) is outside the root.
//
// One word per action (Two-voice UI rule): the tap word shows only at a tap,
// Consolidate is only the tier-up button, Upgrades is the label that opens and closes
// the menu. The line above it takes the warm tone of a card within reach while something
// that was never bought is.
//
// Onboarding cues, only in a new universe with nothing bought yet:
//   - where to tap: a ring in the lower third, until the first tap.
//   - the hairline over Upgrades breathes after a few taps, until the menu is
//     first opened.

import { useCallback, useEffect, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { onPull } from '../scene/feedback/pullEvents';
import { storeApi, useStore } from '../store';
import { selectConsolidation, selectSomethingNew } from '../store/selectors';
import { sendTierUp } from '../workers/engineClient';
import { MassReadout } from './MassReadout';
import { ConsolidationBar } from './ConsolidationBar';
import { CausalConnections } from './CausalConnections';
import { ClickVerb } from './ClickVerb';
import { SettingsGear } from './SettingsGear';
import { UpgradeMenu } from './UpgradeMenu';
import { NarratorSurface } from './NarratorSurface';
import './chrome.css';

const ONBOARDING_TAP_BREATHE = 3;
// The menu opens and closes in less (chrome.css), and Consolidate moves with its edge.
const MENU_MOVES_MS = 500;

export function GameChrome() {
  const menuOpen = useStore((s) => s.menuOpen);
  const cover = useStore((s) => s.menuCover);
  const somethingNew = useStore(selectSomethingNew);
  const { ready } = useStore(useShallow(selectConsolidation));
  const newUniverse = useStore(
    (s) => s.snapshot?.currentTier === 1 && Object.values(s.snapshot.levels).every((level) => level === 0),
  );

  // Counted only as far as the onboarding cues need.
  const [tapCount, setTapCount] = useState(0);
  useEffect(() => onPull(() => setTapCount((c) => Math.min(c + 1, ONBOARDING_TAP_BREATHE))), []);

  const [menuEverOpened, setMenuEverOpened] = useState(false);
  const menuMoved = useRef(-Infinity);
  const openMenu = useCallback((open: boolean) => {
    menuMoved.current = performance.now();
    if (open) setMenuEverOpened(true);
    storeApi.getState().setMenuOpen(open);
  }, []);

  // Escape closes the menu and leaves the keyboard where it was opened from.
  const upgradesRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || storeApi.getState().activeModal) return;
      openMenu(false);
      upgradesRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen, openMenu]);

  const onUpgrades = () => {
    // On a slow phone it is still under the finger at the second of two quick taps.
    if (performance.now() - menuMoved.current >= MENU_MOVES_MS) openMenu(!menuOpen);
  };

  const onConsolidate = useCallback(() => {
    // It passes under the finger that has just closed the menu.
    if (performance.now() - menuMoved.current < MENU_MOVES_MS) return;
    openMenu(false); // the move to the next tier has the whole window
    upgradesRef.current?.focus();
    sendTierUp();
  }, [openMenu]);

  const breathing = newUniverse && tapCount >= ONBOARDING_TAP_BREATHE && !menuEverOpened;

  return (
    <>
      <div
        className={`dfui-root ${cover.right ? 'dfui-beside-menu' : cover.bottom ? 'dfui-over-menu' : ''}`}
        style={{ inset: `0 ${cover.right}px ${cover.bottom}px 0` }}
        data-ui-root
      >
        <ClickVerb />
        <ConsolidationBar />
        <MassReadout />
        <CausalConnections />
        <SettingsGear />

        <button
          ref={upgradesRef}
          type="button"
          className={`dfui-upgrade-hit ${menuOpen ? 'dfui-closes' : ''} ${somethingNew ? 'dfui-something-new' : ''} ${breathing ? 'dfui-breathing' : ''}`}
          data-ui
          aria-expanded={menuOpen}
          aria-controls="upgrade-menu"
          onClick={onUpgrades}
        >
          <span className="dfui-upgrade-hairline" />
          Upgrades
        </button>

        {/* Consolidate affordance — only when the gate is ready. Clinical verb. */}
        {ready && (
          <div className="dfui-consolidate" data-ui>
            <button
              type="button"
              className="dfui-consolidate-btn"
              onClick={onConsolidate}
            >
              Consolidate
            </button>
          </div>
        )}

        {/* Where to tap, for a player who never has. No word: the first tap says it. */}
        {newUniverse && tapCount === 0 && <div className="dfui-first-cue" />}

        <UpgradeMenu />
      </div>

      <NarratorSurface />
    </>
  );
}
