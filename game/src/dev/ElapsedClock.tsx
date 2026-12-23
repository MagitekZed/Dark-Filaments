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
// Dev-only (mounted under the import.meta.env.DEV-gated DevRoute).

import { useStore } from '../store';
import { selectSimSeconds, selectTierStartSec, selectTier } from '../store/selectors';
import { ENGAGED_TARGETS } from '../engine/profiles';
import type { PlayClock } from './playClock';
import { section, sectionTitle, note } from './devStyles';

function fmtDur(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '—';
  const s = Math.floor(sec % 60);
  const m = Math.floor((sec / 60) % 60);
  const h = Math.floor((sec / 3600) % 24);
  const d = Math.floor(sec / 86400);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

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
          <tr><td style={cellL}>real</td><td style={cellR}>{fmtDur(realSec)}</td></tr>
          <tr><td style={cellL}>game time</td><td style={cellR}>{fmtDur(simSeconds)}</td></tr>
          <tr><td style={cellL}>accel</td><td style={cellR}>{accel >= 1 ? `${accel.toFixed(1)}×` : accel > 0 ? `${accel.toFixed(2)}×` : '—'}</td></tr>
          <tr>
            <td style={cellL}>in tier</td>
            <td style={cellR}>
              {fmtDur(inTierSec)}
              {target && (
                <span style={{ color: pacing === 'within target' ? '#7a9' : '#a87', marginLeft: 6 }}>
                  / {fmtDur(target.low)}–{fmtDur(target.high)}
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
