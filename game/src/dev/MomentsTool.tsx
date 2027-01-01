// dev/MomentsTool.tsx — in the part "Sound" of the dev panel: to just before each great moment, so that only the last thing is left to do by
// hand, and the whole moment is seen and heard. The real game is played up to there (devActions.ts). Dev-only.

import { useEffect, useState } from 'react';
import { useStore } from '../store';
import { selectTier } from '../store/selectors';
import { CENTER } from '../scene/flight/flightState';
import { ANDROMEDA_CARD } from '../scene/moves/moveState';
import { universeAside } from '../store/persistence';
import { Button } from './Button';
import { devPlayUpTo, devToFirstTouch } from './devActions';
import { label, note, row } from './devStyles';

/** `tier`: in which one it is to be done. Without a card that is Consolidate, and without a tier the first touch. */
const MOMENTS: ReadonlyArray<{ name: string; tier?: number; card?: string }> = [
  { name: 'first touch' }, { name: 'T2', tier: 1 }, { name: 'T3', tier: 2 }, { name: 'T4', tier: 3 }, { name: 'T5', tier: 4 }, { name: 'T6', tier: 5 },
  { name: 'Andromeda', tier: 6, card: ANDROMEDA_CARD }, { name: 'black hole', tier: 5, card: CENTER },
];

const NOT_DONE = {
  newer: 'this browser holds a universe from a newer version of the game. Opening the page again brings that version.',
  blocked: 'this browser does not let the game save.',
};

export function MomentsTool() {
  const tier = useStore(selectTier);
  const levels = useStore((s) => s.snapshot?.levels);
  const jumping = useStore((s) => s.jumping);
  const setForcedTier = useStore((s) => s.setForcedTier);
  const [asks, setAsks] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<'done' | keyof typeof NOT_DONE>('done');

  useEffect(() => {
    if (asks === null) return;
    const t = window.setTimeout(() => setAsks(null), 4000);
    return () => window.clearTimeout(t);
  }, [asks]);

  return (
    <>
      <div style={{ ...row, marginTop: 8 }}>
        <span style={label}>To just before:</span>
        {MOMENTS.map(({ name, tier: its, card }) => {
          // What lies ahead is reached by playing on. Anything else needs a new universe.
          const ahead = its !== undefined && (tier < its || (tier === its && !(card && levels?.[card])));
          return (
            <Button
              key={name}
              disabled={!!jumping}
              title={ahead ? undefined : 'in a new universe'}
              onClick={() => {
                if (!ahead && asks !== name) return setAsks(name);
                setAsks(null);
                if (its === undefined) return void devToFirstTouch().then(setOutcome);
                setForcedTier(null);
                devPlayUpTo(its, card);
              }}
            >
              {asks === name ? `${name}: start over?` : name}
            </Button>
          );
        })}
        {jumping === 'jump' && <span style={note}>playing…</span>}
      </div>
      {asks === MOMENTS[0].name && tier > 1 && universeAside() && <p style={{ margin: 0 }}>The universe that was put aside before is then gone for good.</p>}
      {outcome !== 'done' && <p style={{ margin: 0 }}>Nothing was changed: {NOT_DONE[outcome]}</p>}
      <p style={note}>
        Plays the real game up to there in one go, and leaves the last thing to you: press Consolidate, or buy Andromeda or Sagittarius A*. T6
        can take half a minute, Andromeda more than one. What lies behind you begins a new universe in the place of this one, and asks first. First
        touch opens the page again on the title, and your first tap there begins the passage. Settings can then bring back the universe you came
        from. You can listen several times: what is still in T1 does not take its place. No passage comes while the music is turned off or
        today's is chosen.
      </p>
    </>
  );
}
