// ui/GameChrome.tsx — the running-game Edge-Vignette chrome shell (scaffold §3 G5).
//
// Composes the player-facing chrome OVER the CosmicCanvas scene, all driven by
// live engine state via selectors. The chrome root is pointer-events:none so
// taps fall through to the scene (CosmicCanvas owns the tap → firePull +
// sendClick); only the interactive children (gear, menu, cards, upgrade-hit,
// consolidate button) re-enable pointer events. The scene listens on an element of
// its own beside this one, so a tap on them earns nothing there.
//
// Surfaces (z-order low → high inside the root):
//   ClickVerb (at a tap) · ConsolidationBar (top edge) · MassReadout
//   (top-left) · CausalConnections (bottom-right, unlabeled static) ·
//   SettingsGear (top-right) · the Upgrades label (bottom-center, always there) ·
//   Consolidate (when the gate is ready) · UpgradeMenu. Over the open list of a phone
//   the root ends where the list begins. Beside the column it stays as large as the window,
//   and only what the column would cover steps aside (--df-beside). The fading narrator
//   (NarratorSurface) is outside the root.
//
// Until the engine has said where the universe is, nothing stands at the edges: a mass of 0, an empty
// line or another long number would be false. The narrator listens from the start.
//
// When nobody has touched the game for half a minute all of it dims (useAtRest), and
// Consolidate less than the rest. The narrator does not. It also dims, at once, while the
// view is under way by itself (scene/moves/underWay.ts).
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

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { onPull } from '../scene/feedback/pullEvents';
import { useUnderWay } from '../scene/moves/underWay';
import { storeApi, useStore } from '../store';
import { selectConsolidation, selectSomethingNew } from '../store/selectors';
import { sendTierUp } from '../workers/engineClient';
import { MassReadout } from './MassReadout';
import { ConsolidationBar } from './ConsolidationBar';
import { CausalConnections } from './CausalConnections';
import { ClickVerb } from './ClickVerb';
import { Consolidate } from './Consolidate';
import { SettingsGear } from './SettingsGear';
import { UpgradeMenu } from './UpgradeMenu';
import { stopHeldKeys } from './heldKeys';
import { NarratorSurface } from './NarratorSurface';
import { useAtRest } from './useAtRest';
import { useCards } from './useCards';
import './chrome.css';

const ONBOARDING_TAP_BREATHE = 3;
// The menu opens and closes in less (chrome.css).
const MENU_MOVES_MS = 500;

/** `begins`: the title has just made way for it. */
export function GameChrome({ begins }: { begins: boolean }) {
  const known = useStore((s) => s.snapshot !== null);
  const menuOpen = useStore((s) => s.menuOpen);
  const cover = useStore((s) => s.menuCover);
  const cards = useCards();
  const somethingNew = useStore((s) => selectSomethingNew(s, cards));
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

  const underWay = useUnderWay();
  // Escape closes the menu and leaves the keyboard where it was opened from. While the view
  // is under way the menu is away, and comes back as it was.
  const upgradesRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!menuOpen || underWay) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || storeApi.getState().activeModal) return;
      openMenu(false);
      upgradesRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen, underWay, openMenu]);

  useEffect(() => {
    // The menu is back by itself, and Upgrades rises with it, maybe under a finger that taps the scene.
    if (underWay) return () => { menuMoved.current = performance.now(); };
  }, [underWay]);
  const onUpgrades = () => {
    if (underWay) return;
    // On a slow phone it is still under the finger at the second of two quick taps.
    if (performance.now() - menuMoved.current >= MENU_MOVES_MS) openMenu(!menuOpen);
  };

  const onConsolidate = useCallback(() => {
    openMenu(false); // the move to the next tier has the whole window
    upgradesRef.current?.focus();
    sendTierUp();
  }, [openMenu]);

  const notBegun = newUniverse && tapCount === 0;
  const breathing = newUniverse && tapCount >= ONBOARDING_TAP_BREATHE && !menuEverOpened;
  const atRest = (useAtRest(underWay) && !menuOpen && !notBegun) || underWay;

  return (
    <>
      {known && (
        <div
          className={`dfui-root ${cover.right ? 'dfui-beside-menu' : cover.bottom ? 'dfui-over-menu' : ''} ${atRest ? 'dfui-at-rest' : ''} ${begins ? 'dfui-begins' : ''} ${underWay ? 'dfui-under-way' : ''}`}
          style={{ bottom: cover.bottom, '--df-beside': `${cover.right}px` } as CSSProperties}
          onKeyDown={stopHeldKeys}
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
            aria-expanded={menuOpen && !underWay}
            aria-controls="upgrade-menu"
            onClick={onUpgrades}
          >
            <span className="dfui-upgrade-hairline" />
            Upgrades
          </button>

          {ready && <Consolidate atRest={atRest} onConsolidate={onConsolidate} />}

          {/* Where to tap, for a player who never has. No word: the first tap says it. */}
          {notBegun && <div className="dfui-first-cue" />}

          <UpgradeMenu cards={cards} />
        </div>
      )}

      <NarratorSurface />
    </>
  );
}
