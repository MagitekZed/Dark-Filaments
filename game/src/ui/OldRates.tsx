// ui/OldRates.tsx — the row under the mass as it was: what is steady, what a tap brings, and, once
// something taps by itself, those taps per second. Only the dev panel shows it (numbersWish.ts).

import { useShallow } from 'zustand/react/shallow';
import { useStore } from '../store';
import { selectRates } from '../store/selectors';
import { fmtAps, fmtRate } from './format';

export function OldRates() {
  const { mps, mpc, aps, hand } = useStore(useShallow(selectRates));
  return (
    <div className="dfui-stats">
      <div className="dfui-stats-scrim" />
      <span>{fmtRate(mps, 's')}</span>
      <span className="dfui-sep">·</span>
      <span className="dfui-stats-taps">
        <span>{fmtRate(mpc + hand, 'tap')}</span>
        {aps > 0 && (
          <>
            <span className="dfui-sep">·</span>
            <span>{fmtAps(aps)}</span>
          </>
        )}
      </span>
    </div>
  );
}
