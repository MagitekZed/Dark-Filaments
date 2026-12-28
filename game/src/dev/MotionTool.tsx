// dev/MotionTool.tsx — how fast all that flows goes in T5 and T6 (scene/components/flow.ts): two sliders for the
// owner to find the right pace with. The scenes read these very numbers in every frame. Dev-only.

import { useReducer } from 'react';
import { pace } from '../scene/components/flow';
import { Button } from './Button';
import { setMotion } from './keptMotion';
import { Slider } from './Slider';
import { label, note, row, section, sectionTitle } from './devStyles';

/** What moves with each. Our galaxy goes on in T6 as it did in T5. */
const SLIDERS = [
  { of: 't5', name: 'T5: our halo, its small galaxies, the bubbles' },
  { of: 't6', name: 'T6: the other galaxies, streams, gas' },
] as const;

export function MotionTool() {
  // The numbers stand where the scenes read them, not in the store.
  const [, again] = useReducer((n: number) => n + 1, 0);
  const percent = (of: keyof typeof pace) => Math.round(pace[of] * 100);
  const change = (wanted: Partial<typeof pace>) => {
    setMotion(wanted);
    again();
  };

  return (
    <div style={section}>
      <p style={sectionTitle}>Motion, T5 and T6</p>
      <div style={row}>
        <Button onClick={() => change({ t5: 1, t6: 1 })}>Recommended</Button>
      </div>
      {SLIDERS.map(({ of, name }) => (
        <Slider
          key={of} name={name} shown={`${percent(of)} %`} value={percent(of)} from={0} to={300} step={5}
          usual={pace[of] === 1} disabled={false} onChange={(value) => change({ [of]: value / 100 })}
        />
      ))}
      <p style={{ ...label, color: '#cde', margin: '0.2rem 0 0', userSelect: 'text' }}>Motion: {SLIDERS.map(({ of }) => percent(of)).join(' ')}</p>
      <p style={note}>
        At 0 it stops where it is. To see T5 or T6 as they were before, set 0 and load the page again. Write me this line
        when it feels right. It stays in this browser.
      </p>
    </div>
  );
}
