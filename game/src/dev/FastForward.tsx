// dev/FastForward.tsx — dev time-skip (THE HEADLINE TOOL) (scaffold §7 G6 / §10).
//
// The game targets weeks of calendar time (the patient-universe long-burn).
// Testing later scenes/tiers by hand-clicking is impractically slow. This tool
// passes the time through the engine's own accrual (engineCore.applyTimeSkip), never
// an ad-hoc multiplier. That is the dev-tooling carve-out of the long-burn-pacing
// rule: tier-skip / fast-forward / debug speed are dev-only and never reach the
// player-facing build (this whole module tree-shakes out of prod via the
// import.meta.env.DEV gate in DevRoute).
//
// Two modes:
//   Pure-idle (must-have)  — accrue mass at current rates, no purchases
//                            (cpm 0, allowPurchases false). The universe is
//                            patient: consolidation never advances, mass just
//                            piles up. After the skip the next snapshot reflects
//                            the accrued mass.
//   With auto-buy (extra)  — run strategy.decideAction with a buyer profile so
//                            the dev fast-forwards REAL tier progression
//                            (purchases + transitions land inside the window).
//                            At the last tier's open gate only mass goes on.
//
// Presets: 1 h / 6 h / 1 d / 1 week + a custom seconds field. The reading below them
// is the engine's own answer: the seconds that passed and the mass on either side.

import { useState } from 'react';
import { useStore } from '../store';
import {
  devTimeSkipIdle,
  devTimeSkipAutoBuy,
  TIME_SKIP_PRESETS,
  BUYER_PROFILES,
} from './devActions';
import { Button } from './Button';
import { section, sectionTitle, input, label, row, note } from './devStyles';

const BUYER_KEYS = Object.keys(BUYER_PROFILES);

function fmtMass(n: number): string {
  if (!Number.isFinite(n)) return '—';
  if (n === 0) return '0';
  const abs = Math.abs(n);
  if (abs >= 1e6 || abs < 1e-3) return n.toExponential(3);
  return n.toFixed(4);
}

export function FastForward() {
  const jumping = useStore((s) => s.jumping);
  const lastSkip = useStore((s) => s.lastSkip);
  const timeSkipSeconds = useStore((s) => s.timeSkipSeconds);
  const setTimeSkipSeconds = useStore((s) => s.setTimeSkipSeconds);
  const [autoBuy, setAutoBuy] = useState(false);
  const [buyerKey, setBuyerKey] = useState(BUYER_KEYS[0]);
  // Default to an active-play rate (60 cpm ≈ 1 click/s, the calibration baseline)
  // so "fresh universe → auto-buy → +1 week" bootstraps from zero income out of
  // the box. Set cpm to 0 for "buy off accrued passive mass only".
  const [autoCpm, setAutoCpm] = useState(60);

  function runSkip(seconds: number) {
    if (autoBuy) {
      devTimeSkipAutoBuy(seconds, buyerKey, autoCpm);
    } else {
      devTimeSkipIdle(seconds);
    }
  }

  return (
    <div style={section}>
      <p style={sectionTitle}>Fast-forward (time-skip)</p>

      <div style={row}>
        {TIME_SKIP_PRESETS.map((p) => (
          <Button key={p.label} disabled={!!jumping} onClick={() => runSkip(p.seconds)}>
            +{p.label}
          </Button>
        ))}
      </div>

      <div style={row}>
        <span style={label}>custom (s)</span>
        <input
          style={input}
          type="number"
          min={1}
          value={timeSkipSeconds}
          onChange={(e) => setTimeSkipSeconds(Math.max(0, Number(e.target.value) || 0))}
        />
        <Button disabled={!!jumping || timeSkipSeconds < 1} onClick={() => runSkip(timeSkipSeconds)}>
          Skip
        </Button>
      </div>

      <div style={row}>
        <label style={{ ...label, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={autoBuy}
            onChange={(e) => setAutoBuy(e.target.checked)}
            style={{ marginRight: '0.3rem' }}
          />
          auto-buy
        </label>
        {autoBuy && (
          <>
            <select
              style={input}
              value={buyerKey}
              onChange={(e) => setBuyerKey(e.target.value)}
            >
              {BUYER_KEYS.map((k) => (
                <option key={k} value={k}>{k}</option>
              ))}
            </select>
            <span style={label}>cpm</span>
            <input
              style={{ ...input, width: 56 }}
              type="number"
              min={0}
              value={autoCpm}
              onChange={(e) => setAutoCpm(Math.max(0, Number(e.target.value) || 0))}
            />
          </>
        )}
      </div>

      <p style={note}>
        {autoBuy
          ? 'With auto-buy: runs the buyer strategy over the window, purchases and tier-ups included. cpm is the tapping rate while playing; as in the calibration model, a player taps less of the time in each later tier. Set cpm 0 to buy off passive mass only.'
          : 'Pure-idle: mass accrues at current rates, no purchases (consolidation does not advance — the universe is patient).'}
      </p>

      {jumping === 'skip' && <p style={note}>playing…</p>}
      {!jumping && lastSkip && (
        <p style={{ ...note, color: '#7a8aa0' }}>
          last skip: {lastSkip.seconds.toLocaleString()} s passed, mass {fmtMass(lastSkip.massBefore)} →{' '}
          {fmtMass(lastSkip.massAfter)} M☉
        </p>
      )}
    </div>
  );
}
