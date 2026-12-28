// dev/ElapsedClock.tsx — real vs game time + per-tier pacing.
//
//   real      — wall clock spent playing since the page opened or the universe
//               started over (playClock.ts).
//   game time — in-game seconds this universe has lived (snapshot.tickCount); live
//               ticks and skips both count, so it maps to the design's per-tier
//               calendar targets.
//   accel     — how much game time passed per real second.
//   in tier   — game time since the current tier began, against that tier's
//               Completion calendar target band (the headline calibration goal).
//
// Not in the normal build, as all of dev/ (App.tsx).

import { useStore } from '../store';
import { selectSimSeconds, selectTierStartSec, selectTier } from '../store/selectors';
import { ENGAGED_TARGETS } from '../engine/profiles';
import type { PlayClock } from './playClock';
import { lasting } from './durations';
import { section, sectionTitle, note } from './devStyles';

export function ElapsedClock({ clock }: { clock: PlayClock }) {
  const simSeconds = useStore(selectSimSeconds);
  const tierStartSec = useStore(selectTierStartSec);
  const tier = useStore(selectTier);

  const { realSec, gameSec } = clock;
  const accel = realSec > 0 ? gameSec / realSec : 0;
  const inTierSec = Math.max(0, simSeconds - tierStartSec);

  const target = ENGAGED_TARGETS.completion?.[tier] ?? null;
  let pacing = '';
  if (target) {
    if (inTierSec < target.low) pacing = 'under target';
    else if (inTierSec > target.high) pacing = 'over target';
    else pacing = 'within target';
  }

  return (
    <div style={section}>
      <p style={sectionTitle}>Elapsed</p>
      <table style={{ borderCollapse: 'collapse' }}>
        <tbody>
          <tr><td style={cellL}>real</td><td style={cellR}>{lasting(realSec)}</td></tr>
          <tr><td style={cellL}>game time</td><td style={cellR}>{lasting(simSeconds)}</td></tr>
          <tr><td style={cellL}>accel</td><td style={cellR}>{accel >= 1 ? `${accel.toFixed(1)}×` : accel > 0 ? `${accel.toFixed(2)}×` : '—'}</td></tr>
          <tr>
            <td style={cellL}>in tier</td>
            <td style={cellR}>
              {lasting(inTierSec)}
              {target && (
                <span style={{ color: pacing === 'within target' ? '#7a9' : '#a87', marginLeft: 6 }}>
                  / {lasting(target.low)}–{lasting(target.high)}
                </span>
              )}
            </td>
          </tr>
        </tbody>
      </table>
      {target && <p style={note}>T{tier} {pacing} (Completion calendar band)</p>}
    </div>
  );
}

const cellL: React.CSSProperties = { padding: '1px 14px 1px 0', color: '#789' };
const cellR: React.CSSProperties = { padding: '1px 0', color: '#cde' };
