// dev/ParamOverrides.tsx — live edit of the one engine number that can be felt
// straight away: baseMpc, what a tap is worth before upgrades (scaffold §7 G6 / §10).
//
// Sends SET_PARAMS; the Worker merges it over its live params, so the next snapshot
// shows it. The applied value is kept in devSlice.paramPatch because the snapshot does
// not echo params back. Everything else is tuned in engine/data.ts, not here.
//
// Dev-only: tree-shaken from prod via DevRoute's import.meta.env.DEV gate.

import { useState } from 'react';
import { useStore } from '../store';
import { DEFAULT_PARAMS } from '../engine';
import { devSetParams } from './devActions';
import { section, sectionTitle, btn, input, label, row, note } from './devStyles';

export function ParamOverrides() {
  const applied = useStore((s) => s.paramPatch.baseMpc) ?? DEFAULT_PARAMS.baseMpc;
  const recordParamPatch = useStore((s) => s.recordParamPatch);
  const [draft, setDraft] = useState(String(applied));

  function apply(baseMpc: number) {
    if (!Number.isFinite(baseMpc) || baseMpc < 0) return;
    devSetParams({ baseMpc });
    recordParamPatch({ baseMpc });
    setDraft(String(baseMpc));
  }

  return (
    <div style={section}>
      <p style={sectionTitle}>Tap value (baseMpc)</p>
      <div style={row}>
        <input
          style={input}
          type="number"
          step={0.0005}
          min={0}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button style={btn} onClick={() => apply(Number(draft))}>apply</button>
        {applied !== DEFAULT_PARAMS.baseMpc && (
          <button style={btn} onClick={() => apply(DEFAULT_PARAMS.baseMpc)}>
            back to {DEFAULT_PARAMS.baseMpc}
          </button>
        )}
        <span style={label}>now {applied} M☉</span>
      </div>
      <p style={note}>
        What one tap is worth before upgrades. Live play only: jumps and
        fast-forward use the game's own value.
      </p>
    </div>
  );
}
