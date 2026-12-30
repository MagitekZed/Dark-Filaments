// dev/Slider.tsx — a slider for a panel: a name, what it stands at, and the slider under them. The panel of the
// trial of one thread has some (trial/Panel.tsx). Dev-only.

import { useRef } from 'react';
import { FINGER, label } from './devStyles';

export function Slider({ name, shown, value, from, to, step, usual, disabled, onChange }: {
  name: string;
  shown: string;
  value: number;
  from: number;
  to: number;
  step: number;
  /** It stands where it is recommended. */
  usual: boolean;
  disabled: boolean;
  onChange: (value: number) => void;
}) {
  // A finger that comes down on a slider to scroll the panel moves it before the browser knows better. Then
  // the browser takes the finger away (pointercancel), and the number goes back to what it was.
  const before = useRef(value);
  return (
    <label style={{ ...label, display: 'block', margin: '0 0 0.3rem', opacity: disabled ? 0.4 : 1 }}>
      <span style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span>{name}</span>
        <span style={{ color: usual ? '#789' : '#cde' }}>{shown}</span>
      </span>
      <input
        type="range" min={from} max={to} step={step} value={value} disabled={disabled}
        style={{ width: '100%', margin: 0, height: FINGER ? 32 : 18, accentColor: '#4a6aa0', colorScheme: 'dark' }}
        onPointerDown={() => { before.current = value; }}
        onPointerCancel={() => onChange(before.current)}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}
