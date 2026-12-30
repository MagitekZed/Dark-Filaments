// dev/TierSkip.tsx — jump to a tier, or to the end of this one (scaffold §7 G6 / §10).
//
// Jumps are played, not granted: the engine plays the real game through at once (one
// tap a second, buying everything), so you arrive with the mass, rates and upgrades a
// player would have, and the tier can be played on from there.
//
// Going on from here keeps this universe. Going back starts a new one, so those
// buttons ask first.
//
// Normal play ends with the last finished tier. While a tier after it is being built, a switch lets
// that tier's own Consolidate appear, to watch the tier-up into it. The jumps go there without it.
//
// Not in the normal build, as all of dev/ (App.tsx).

import { useEffect, useState } from 'react';
import { useStore } from '../store';
import { selectTier } from '../store/selectors';
import { LAST_FINISHED_TIER, TIERS, UPGRADES } from '../engine';
import { devFinishTier, devLetOn, devSkipToTier } from './devActions';
import { Button } from './Button';
import { section, sectionTitle, row, note } from './devStyles';

// Tiers that can be played: the ones with upgrades.
const PLAYABLE = [...new Set(UPGRADES.map((u) => u.tier))].sort((a, b) => a - b);
const IS_ONE_BEING_BUILT = PLAYABLE[PLAYABLE.length - 1] > LAST_FINISHED_TIER;

export function TierSkip() {
  const currentTier = useStore(selectTier);
  const setForcedTier = useStore((s) => s.setForcedTier);
  const jumping = useStore((s) => s.jumping);
  const letOn = useStore((s) => !!s.paramPatch.unfinishedToo);
  const recordParamPatch = useStore((s) => s.recordParamPatch);
  const [confirming, setConfirming] = useState<number | null>(null);

  useEffect(() => {
    if (confirming === null) return;
    const t = window.setTimeout(() => setConfirming(null), 4000);
    return () => window.clearTimeout(t);
  }, [confirming]);

  function run(jump: () => void) {
    setConfirming(null);
    setForcedTier(null);
    jump();
  }

  return (
    <div style={section}>
      <p style={sectionTitle}>Jump to tier — currently T{currentTier} ({TIERS[currentTier]?.name})</p>
      <div style={row}>
        {PLAYABLE.map((t) => {
          const onward = t > currentTier;
          return (
            <Button
              key={t}
              active={t === currentTier}
              disabled={!!jumping}
              title={onward ? TIERS[t]?.name : `${TIERS[t]?.name}, in a new universe`}
              onClick={() => (onward || confirming === t ? run(() => devSkipToTier(t)) : setConfirming(t))}
            >
              {confirming === t ? `T${t}: start over?` : t > LAST_FINISHED_TIER ? `T${t} (unfinished)` : `T${t}`}
            </Button>
          );
        })}
        <Button
          disabled={!!jumping}
          title="buy everything in this tier and stop at its Consolidate button"
          onClick={() => run(devFinishTier)}
        >
          Finish this tier
        </Button>
        {jumping === 'jump' && <span style={note}>playing…</span>}
      </div>
      {IS_ONE_BEING_BUILT && <div style={{ ...row, marginTop: 6 }}>
        <Button
          active={letOn}
          title="off, as in normal play: a full line, and no button"
          onClick={() => {
            devLetOn(!letOn);
            recordParamPatch({ unfinishedToo: !letOn });
          }}
        >
          Consolidate at the end of T{LAST_FINISHED_TIER}: {letOn ? 'on' : 'off'}
        </Button>
      </div>}
      <p style={note}>
        Plays the real game through in one go (60 taps a minute, buying everything),
        so you arrive with what a player would have. Finish this tier stops at the
        Consolidate button, for watching the tier-up. T{LAST_FINISHED_TIER} has {IS_ONE_BEING_BUILT ? 'one only with the switch on' : 'none yet'}.
        T5 takes about 17 seconds, T6 up to a minute or more. Going back starts a new
        universe.
      </p>
    </div>
  );
}
