// dev/FlightTool.tsx — the flight to the black hole in the middle of T5 (scene/flight): start
// it, owned or not, and try how long it should take. The times stay until the tab is closed.
// Dev-only.

import { useState } from 'react';
import { useStore, storeApi } from '../store';
import { selectTier } from '../store/selectors';
import { addLine } from '../ui/narratorQueue';
import { CENTER, flyToCenter, useFlight } from '../scene/flight/flightState';
import type { Seconds } from '../scene/flight/flightPath';
import { Button } from './Button';
import { setFlightSeconds } from './flightSeconds';
import { section, sectionTitle, row, input, label, note } from './devStyles';

const PARTS = [['in', 'in'], ['there', 'there'], ['out', 'back']] as const;
const TO_COMPARE: Seconds[] = [{ in: 10, there: 5, out: 8 }, { in: 13, there: 5, out: 9 }, { in: 16, there: 5, out: 11 }];
const LONGEST = 30;

function flyNow() {
  flyToCenter('visit');
  // With its line each time, as when it is bought.
  const { narrator } = storeApi.getState();
  storeApi.getState().setNarrator({ ...narrator, due: addLine(narrator.due, { of: CENTER, level: 1 }) });
}

export function FlightTool() {
  const { stage, seconds } = useFlight();
  const inT5 = useStore((s) => (s.forcedTier ?? selectTier(s)) === 5);
  const chosen = Object.values(seconds).join(' ');
  // Changes when a set is chosen, so that the fields show it.
  const [sets, setSets] = useState(0);
  return (
    <div style={section}>
      <p style={sectionTitle}>Flight to Sagittarius A*, T5</p>
      <div style={row}>
        {TO_COMPARE.map((these) => {
          const name = Object.values(these).join(' ');
          return <Button key={name} active={name === chosen} onClick={() => { setFlightSeconds(these); setSets(sets + 1); }}>{name}</Button>;
        })}
        <span style={label}>seconds in, there, back</span>
      </div>
      <div style={row} key={sets}>
        {PARTS.map(([part, name]) => (
          <label key={part} style={label}>
            {name}{' '}
            <input
              type="number" min={0.5} max={LONGEST} step={0.5}
              style={{ ...input, width: 46 }}
              defaultValue={seconds[part]}
              onChange={(e) => {
                const wish = Number(e.target.value);
                if (wish > 0) setFlightSeconds({ ...seconds, [part]: Math.min(LONGEST, Math.max(0.5, wish)) });
              }}
            />{' '}s
          </label>
        ))}
        <Button disabled={!inT5 || stage !== null} onClick={flyNow}>Fly now</Button>
      </div>
      <p style={note}>
        This panel hides meanwhile. A tap turns it round, and the galaxy is back within five seconds, except the first
        time, right after buying it: that one is seen to its end. Once it is owned, a single tap on the middle of the
        galaxy flies there too, if there was no other tap for a few seconds. If the view stays there for less than four
        seconds, its line waits for the galaxy, or nobody could read it.
      </p>
    </div>
  );
}
