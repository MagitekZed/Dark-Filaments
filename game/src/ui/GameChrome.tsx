// ui/GameChrome.tsx — the running-game Edge-Vignette chrome shell (scaffold §3 G5).
//
// Composes the player-facing chrome OVER the CosmicCanvas scene, all driven by
// live engine state via selectors. The chrome root is pointer-events:none so
// taps fall through to the scene (CosmicCanvas owns the tap → firePull +
// sendClick); only the interactive children (gear, sheet, cards, upgrade-hit,
// consolidate button) re-enable pointer events and stopPropagation so a chrome
// tap never also fires scene income.
//
// Surfaces (z-order low → high inside the root):
//   ClickVerb (at each tap) · ConsolidationBar (top edge) · MassReadout
//   (top-left) · CausalConnections (bottom-right, unlabeled static) ·
//   SettingsGear (top-right) · the Upgrades label (bottom-center, always there) ·
//   the Consolidate button (when the gate is ready) · UpgradeSheet
//   (bottom-rising). The fading narrator (NarratorSurface, ReturnSurface) is outside
//   the root; purchase and arrival lines lie under it, so the sheet slides over them.
//
// One word per action (Two-voice UI rule): the tap word shows only at a tap,
// Consolidate is only the tier-up button, Upgrades is the label that opens the sheet.
//
// Onboarding cues, only in a new universe with nothing bought yet:
//   - where to tap: a ring in the lower third, until the first tap.
//   - the hairline over Upgrades breathes after a few taps, until the sheet is
//     first opened.

import { useCallback, useEffect, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { onPull } from '../scene/feedback/pullEvents';
import { useStore } from '../store';
import { selectConsolidation } from '../store/selectors';
import { sendTierUp } from '../workers/engineClient';
import { MassReadout } from './MassReadout';
import { ConsolidationBar } from './ConsolidationBar';
import { CausalConnections } from './CausalConnections';
import { ClickVerb } from './ClickVerb';
import { SettingsGear } from './SettingsGear';
import { UpgradeSheet } from './UpgradeSheet';
import { NarratorSurface } from './NarratorSurface';
import { ReturnSurface } from './ReturnSurface';
import './chrome.css';

const ONBOARDING_TAP_BREATHE = 3;

export function GameChrome() {
  const sheetOpen = useStore((s) => s.sheetOpen);
  const setSheetOpen = useStore((s) => s.setSheetOpen);
  const { ready } = useStore(useShallow(selectConsolidation));
  const newUniverse = useStore(
    (s) => s.snapshot?.currentTier === 1 && Object.values(s.snapshot.levels).every((level) => level === 0),
  );

  // Counted only as far as the onboarding cues need.
  const [tapCount, setTapCount] = useState(0);
  useEffect(() => onPull(() => setTapCount((c) => Math.min(c + 1, ONBOARDING_TAP_BREATHE))), []);

  const [sheetEverOpened, setSheetEverOpened] = useState(false);
  const openSheet = useCallback(() => {
    setSheetEverOpened(true);
    setSheetOpen(true);
  }, [setSheetOpen]);

  // Escape closes the sheet and leaves the keyboard where it was opened from.
  const upgradesRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setSheetOpen(false);
      upgradesRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sheetOpen, setSheetOpen]);

  const onConsolidate = useCallback(() => {
    sendTierUp();
  }, []);

  const breathing = newUniverse && tapCount >= ONBOARDING_TAP_BREATHE && !sheetEverOpened;

  return (
    <>
      <div className="dfui-root" data-ui-root>
        <ClickVerb />
        <ConsolidationBar />
        <MassReadout />
        <CausalConnections />
        <SettingsGear />

        <button
          ref={upgradesRef}
          type="button"
          className={`dfui-upgrade-hit ${breathing ? 'dfui-breathing' : ''}`}
          data-ui
          aria-expanded={sheetOpen}
          onClick={openSheet}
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

        {/* Upgrade sheet (rises from bottom). */}
        <UpgradeSheet />
      </div>

      {/* Fading narrator surfaces — fixed, each at its own height. */}
      <NarratorSurface />
      <ReturnSurface />
    </>
  );
}
