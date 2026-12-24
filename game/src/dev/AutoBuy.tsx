// dev/AutoBuy.tsx — live "self-play" (the game plays itself while you watch).
//
// Runs the buyer strategy on the LIVE engine tick (not just inside a fast-forward
// jump), so with Auto-click on (income) and a Live speed selected you can watch
// the game progress through tiers in real time or accelerated. Same strategy the
// offline / fast-forward auto-buy uses — realistic, just hands-free. Toggle state
// lives in devSlice.paramPatch (the snapshot does not echo params). Dev-only.

import { useShallow } from 'zustand/react/shallow';
import { useStore } from '../store';
import { selectRates } from '../store/selectors';
import { devSetAutoBuy } from './devActions';
import { Button } from './Button';
import { section, sectionTitle, row, note } from './devStyles';

const MODES: Array<'completion' | 'threshold'> = ['completion', 'threshold'];

export function AutoBuy() {
  const paramPatch = useStore(useShallow((s) => s.paramPatch));
  const recordParamPatch = useStore((s) => s.recordParamPatch);

  const rates = useStore(useShallow(selectRates));

  const on = !!paramPatch.autoBuyOn;
  const noIncome = on && !paramPatch.autoclickerOn && rates.mps + rates.aps * rates.mpc === 0;
  const mode = paramPatch.autoBuyMode === 'threshold' ? 'threshold' : 'completion';

  function apply(nextOn: boolean, nextMode: 'completion' | 'threshold') {
    devSetAutoBuy(nextOn, nextMode);
    recordParamPatch({ autoBuyOn: nextOn, autoBuyMode: nextMode });
  }

  return (
    <div style={section}>
      <p style={sectionTitle}>Auto-buy (self-play)</p>
      <div style={row}>
        <Button active={on} onClick={() => apply(!on, mode)}>
          {on ? 'on — turn off' : 'off — turn on'}
        </Button>
        {MODES.map((m) => (
          <Button
            key={m}
            active={mode === m}
            onClick={() => apply(on, m)}
          >
            {m}
          </Button>
        ))}
      </div>
      {noIncome && (
        <p style={{ ...note, color: '#c96' }}>Nothing is coming in yet. Turn Auto-click on too.</p>
      )}
      <p style={note}>
        Runs the buyer strategy live — one decision per tick. Pair with Auto-click
        (income) and a Live speed to watch the game play itself through the tiers.
      </p>
    </div>
  );
}
