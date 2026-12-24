// dev/FlightTool.tsx — the flight to the black hole in the middle of T5 (scene/flight): start
// it, owned or not, and try how long it should take. Dev-only.

import { useStore, storeApi } from '../store';
import { selectTier } from '../store/selectors';
import { addLine } from '../ui/narratorQueue';
import { CENTER, flyToCenter, useFlight } from '../scene/flight/flightState';
import { Button } from './Button';
import { section, sectionTitle, row, input, label, note } from './devStyles';

const PARTS = [['in', 'in'], ['there', 'there'], ['out', 'back']] as const;

function flyNow() {
  flyToCenter('visit');
  // With its line each time, as when it is bought.
  const { narrator } = storeApi.getState();
  storeApi.getState().setNarrator({ ...narrator, due: addLine(narrator.due, { of: CENTER, level: 1 }) });
}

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
              type="number" min={0.5} max={20} step={0.5}
              style={{ ...input, width: 46 }}
              defaultValue={seconds[part]}
              onChange={(e) => {
                const wish = Number(e.target.value);
                if (wish > 0) useFlight.setState({ seconds: { ...seconds, [part]: Math.min(20, Math.max(0.5, wish)) } });
              }}
            />{' '}s
          </label>
        ))}
        <Button disabled={!inT5 || stage !== null} onClick={flyNow}>Fly now</Button>
      </div>
      <p style={note}>
        This panel hides meanwhile. A tap cuts it short, except the first time, right after buying it. Once it is owned, a
        single tap on the middle of the galaxy flies there too.
      </p>
    </div>
  );
}
