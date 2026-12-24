// ui/MassReadout.tsx — top-left: the mass, and under it what adds to it.
//
// Three rates for the whole universe (never per upgrade: that would belong on a card,
// and cards show no numbers but their cost): mass per second, mass per tap, and, once
// something taps by itself, those taps per second. Clinical register.
//
// Object-returning selector (selectRates) is consumed via useShallow per the
// Zustand v5 getSnapshot-loop guard in selectors.ts.

import { useStore } from '../store';
import { useShallow } from 'zustand/react/shallow';
import { selectMass, selectRates } from '../store/selectors';
import { Amount } from './Amount';
import { fmtMass, fmtRate, fmtAps } from './format';

export function MassReadout() {
  const mass = useStore(selectMass);
  const { mps, mpc, aps } = useStore(useShallow(selectRates));

  return (
    <div className="dfui-readouts">
      <div className="dfui-mass">
        <div className="dfui-mass-scrim" />
        <div className="dfui-mass-text">
          <Amount text={fmtMass(mass)} />
        </div>
      </div>

      <div className="dfui-stats">
        <div className="dfui-stats-scrim" />
        <span>{fmtRate(mps, 's')}</span>
        <span className="dfui-sep">·</span>
        <span className="dfui-stats-taps">
          <span>{fmtRate(mpc, 'tap')}</span>
          {aps > 0 && (
            <>
              <span className="dfui-sep">·</span>
              <span>{fmtAps(aps)}</span>
            </>
          )}
        </span>
      </div>
    </div>
  );
}
