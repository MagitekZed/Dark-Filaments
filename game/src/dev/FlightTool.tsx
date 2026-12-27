// dev/FlightTool.tsx — the flight to the black hole in the middle of T5 (scene/flight): start
// it, owned or not, and change how long it takes. The times stay until the tab is closed.
// Dev-only.

import { useStore } from '../store';
import { selectTier } from '../store/selectors';
import { useFlight } from '../scene/flight/flightState';
import { Button } from './Button';
import { setFlightSeconds } from './flightSeconds';
import { showFlight } from './showMove';
import { section, sectionTitle, row, input, label, note } from './devStyles';

const PARTS = [['in', 'in'], ['there', 'there'], ['out', 'back']] as const;
const LONGEST = 30;

export function FlightTool() {
  const { stage, seconds } = useFlight();
  const inT5 = useStore((s) => (s.forcedTier ?? selectTier(s)) === 5);
  return (
    <div style={section}>
      <p style={sectionTitle}>Flight to Sagittarius A*, T5</p>
      <div style={row}>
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
        <Button disabled={!inT5 || stage !== null} onClick={showFlight}>Fly now</Button>
      </div>
      <p style={note}>
        This panel hides meanwhile. A tap turns it round, and the galaxy is back within five seconds, except the first
        time, right after buying it: that one is seen to its end. Once it is owned, a single tap on the middle of the
        galaxy flies there too, if there was no other tap for a few seconds. If the view stays there for less than four
        seconds, its line waits for the galaxy, or nobody could read it.
      </p>
      <p style={note}>
        If the game is closed after the third second of the first flight and before its line can be read, it begins again on
        the next visit. After three such tries T5 is simply there, and the line comes there. The flight that Fly now starts
        is not one of the three.
      </p>
    </div>
  );
}
