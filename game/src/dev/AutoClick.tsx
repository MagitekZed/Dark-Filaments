// dev/AutoClick.tsx — hands-free auto-clicking (a core per-tier test tool).
//
// Taps the scene `cpm` times a minute, exactly as a finger would (autoTap.ts) — so
// "turn it on and walk away" is realistic play, just hands-free (pair with Live
// speed to watch a tier fill up). The setting lives in devSlice.paramPatch, because
// the engine snapshot does not echo params. Dev-only.

import { useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useStore } from '../store';
import { devSetAutoClick } from './devActions';
import { Button } from './Button';
import { section, sectionTitle, input, label, row, note } from './devStyles';

export function AutoClick() {
  const paramPatch = useStore(useShallow((s) => s.paramPatch));
  const recordParamPatch = useStore((s) => s.recordParamPatch);

  const autoclickerOn = !!paramPatch.autoclickerOn;
  const [cpm, setCpm] = useState<number>(
    typeof paramPatch.autoCpm === 'number' ? paramPatch.autoCpm : 60,
  );

  function apply(on: boolean, rate: number) {
    devSetAutoClick(on, rate);
    recordParamPatch({ autoclickerOn: on, autoCpm: rate });
  }

  return (
    <div style={section}>
      <p style={sectionTitle}>Auto-click</p>
      <div style={row}>
        <Button
          active={autoclickerOn}
          onClick={() => apply(!autoclickerOn, cpm)}
        >
          {autoclickerOn ? 'on — turn off' : 'off — turn on'}
        </Button>
        <span style={label}>taps per minute</span>
        <input
          style={{ ...input, width: 64 }}
          type="number"
          min={0}
          value={cpm}
          onChange={(e) => {
            const next = Math.max(0, Number(e.target.value) || 0);
            setCpm(next);
            if (autoclickerOn) apply(true, next);
          }}
        />
      </div>
      <p style={note}>
        Taps the scene for you, in game time: at 5× live speed, five times as
        often. Keeps going while this panel is closed or the tab is hidden.
      </p>
    </div>
  );
}
