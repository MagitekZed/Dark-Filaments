// dev/TierSkip.tsx — jump to a tier, or to the end of this one (scaffold §7 G6 / §10).
//
// Jumps are played, not granted: the engine plays the real game through at once (one
// tap a second, buying everything), so you arrive with the mass, rates and upgrades a
// player would have, and the tier can be played on from there.
//
// Going on from here keeps this universe. Going back starts a new one, so those
// buttons ask first.
//
// Dev-only: tree-shaken from prod via DevRoute's import.meta.env.DEV gate.

import { useEffect, useState } from 'react';
import { useStore } from '../store';
import { selectTier } from '../store/selectors';
import { TIERS, UPGRADES } from '../engine';
import { devFinishTier, devSkipToTier } from './devActions';
import { section, sectionTitle, btn, btnActive, row, note } from './devStyles';

// Tiers that can be played: the ones with upgrades.
const PLAYABLE = [...new Set(UPGRADES.map((u) => u.tier))].sort((a, b) => a - b);

export function TierSkip() {
  const currentTier = useStore(selectTier);
  const setForcedTier = useStore((s) => s.setForcedTier);
  // The snapshot the engine had when a jump was asked for. It is busy until a new one.
  const seq = useStore((s) => s.snapshot?.seq ?? 0);
  const tickCount = useStore((s) => s.snapshot?.tickCount ?? 0);
  const [asked, setAsked] = useState<{ tickCount: number; seq: number } | null>(null);
  const [confirming, setConfirming] = useState<number | null>(null);

  // A jump moves game time by minutes or more; a few ordinary snapshots may still
  // arrive first. A tier already finished moves nothing, so give up waiting too.
  const busy = asked !== null && Math.abs(tickCount - asked.tickCount) < 60 && seq < asked.seq + 8;

  useEffect(() => {
    if (confirming === null) return;
    const t = window.setTimeout(() => setConfirming(null), 4000);
    return () => window.clearTimeout(t);
  }, [confirming]);

  function run(jump: () => void) {
    setConfirming(null);
    setForcedTier(null);
    setAsked({ tickCount, seq });
    jump();
  }

  return (
    <div style={section}>
      <p style={sectionTitle}>Jump to tier — currently T{currentTier} ({TIERS[currentTier]?.name})</p>
      <div style={row}>
        {PLAYABLE.map((t) => {
          const onward = t > currentTier;
          return (
            <button
              key={t}
              style={t === currentTier ? btnActive : btn}
              disabled={busy}
              title={onward ? TIERS[t]?.name : `${TIERS[t]?.name}, in a new universe`}
              onClick={() => (onward || confirming === t ? run(() => devSkipToTier(t)) : setConfirming(t))}
            >
              {confirming === t ? `T${t}: start over?` : `T${t}`}
            </button>
          );
        })}
        <button
          style={btn}
          disabled={busy}
          title="buy everything in this tier and stop at its Consolidate button"
          onClick={() => run(devFinishTier)}
        >
          Finish this tier
        </button>
        {busy && <span style={note}>playing…</span>}
      </div>
      <p style={note}>
        Plays the real game through in one go (60 taps a minute, buying everything),
        so you arrive with what a player would have. Finish this tier stops at the
        Consolidate button, for watching the tier-up. Going back starts a new universe.
      </p>
    </div>
  );
}
