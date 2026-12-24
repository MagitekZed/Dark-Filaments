// dev/LiveSpeed.tsx — accelerate the live tick to WATCH a tier unfold.
//
// Multiplies the core tick rate (SET_TICK_HZ) so in-game time runs faster than
// real time while the scene/economy keep updating — the complement to the
// discrete Fast-forward jumps. The engine ticks the SAME applyTick more often,
// so accrual stays exactly realistic, just sped up. Pair with Auto-click to
// watch a tier fill up. The Elapsed readout shows the resulting accel ratio.
// Dev-only.

import { useStore } from '../store';
import { devSetSpeed } from './devActions';
import { Button } from './Button';
import { section, sectionTitle, row, note } from './devStyles';

const SPEEDS = [1, 5, 20, 60];

export function LiveSpeed() {
  const liveSpeed = useStore((s) => s.liveSpeed);
  const setLiveSpeed = useStore((s) => s.setLiveSpeed);

  return (
    <div style={section}>
      <p style={sectionTitle}>Live speed</p>
      <div style={row}>
        {SPEEDS.map((m) => (
          <Button
            key={m}
            active={liveSpeed === m}
            onClick={() => { setLiveSpeed(m); devSetSpeed(m); }}
          >
            {m}×
          </Button>
        ))}
      </div>
      <p style={note}>
        Real-time runs the engine faster (1× = normal 1 Hz). For big jumps use
        Fast-forward instead. Keeps its speed while the tab is hidden.
      </p>
    </div>
  );
}
