// ui/MassReadout.tsx — top-left: the mass, and under it what adds to it.
//
// Two rates for the whole universe (never per upgrade: that would belong on a card,
// and cards show no numbers but their cost). Clinical register.
//   Mass per second: everything that comes by itself, the automatic taps too, which nobody has to know
//   of. While somebody taps it rises by what their taps bring a second (handPace.ts), and is a little
//   brighter. It is never less than what comes by itself.
//   Mass per tap: what a tap brings at one a second. What only the hand gives goes to one tap a second, so
//   quicker ones bring less. This number stands still all the same, and mass per second shows it.
//
// Object-returning selector (selectRates) is consumed via useShallow per the
// Zustand v5 getSnapshot-loop guard in selectors.ts.

import { useStore } from '../store';
import { useShallow } from 'zustand/react/shallow';
import { byItself, selectMass, selectRates } from '../store/selectors';
import { Amount } from './Amount';
import { fmtLiving, fmtMass, fmtRate } from './format';
import { AT_REST, type HandPace } from './handPace';
import { useNumbersWish } from './numbersWish';
import { OldRates } from './OldRates';
import { useHandPace } from './useHandPace';

export function MassReadout() {
  const old = useNumbersWish(({ row }) => row === 'old');
  return (
    <div className="dfui-readouts">
      <Mass />
      {old ? <OldRates /> : <Rates />}
    </div>
  );
}

function Mass() {
  const mass = useStore(selectMass);
  return (
    <div className="dfui-mass">
      <div className="dfui-mass-scrim" />
      <div className="dfui-mass-text">
        <Amount text={fmtMass(mass)} />
      </div>
    </div>
  );
}

function Rates() {
  const rates = useStore(useShallow(selectRates));
  const { row, seconds } = useNumbersWish();
  const { pace, most } = useHandPace(seconds);

  const { mpc, hand } = rates, floor = byItself(rates), tap = mpc + hand;
  const plus = ({ taps, first }: HandPace) => floor + taps * mpc + first * hand;
  const write = (n: number) => fmtLiving(n, floor, tap);
  const shown = plus(row === 'living' ? pace : AT_REST);
  // It keeps the room of all it may be, or the number behind it would go to and fro.
  const room = [floor, floor && floor + tap, plus(most)].map(write).join('\n');

  return (
    <div className="dfui-stats">
      <div className="dfui-stats-scrim" />
      <span className={`dfui-per-second ${shown > floor ? 'dfui-tapped' : ''}`} data-room={room}>
        {write(shown)}
      </span>
      <span className="dfui-sep">·</span>
      <span>{fmtRate(tap, 'tap')}</span>
    </div>
  );
}
