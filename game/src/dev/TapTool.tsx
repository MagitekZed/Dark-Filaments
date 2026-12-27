// dev/TapTool.tsx — the taps of T5 and T6 (scene/feedback/handful.ts): sliders for the owner to find a
// balance with, and the taps from before the motes. It drives the real thing, the very numbers a tap
// looks up. Once they are chosen this goes. Dev-only.

import { useReducer, useRef } from 'react';
import { useStore } from '../store';
import { selectTier } from '../store/selectors';
import { RECOMMENDED, tapWishes, type Wishes } from '../scene/feedback/tapWishes';
import { Button } from './Button';
import { wish, wishRecommended } from './keptTapWishes';
import { FINGER, label, note, row, section, sectionTitle } from './devStyles';

/** The tiers whose taps throw motes. */
const TIERS: ReadonlyArray<5 | 6> = [5, 6];

type Slider = { of: Exclude<keyof Wishes, 'old'>; name: string; from: number; to: number; only?: 5 | 6 };
/** In percent of what is recommended; the wave in percent of the one there was before. */
const SLIDERS: readonly Slider[] = [
  { of: 'many', name: 'How many motes', from: 30, to: 200 },
  { of: 'large', name: 'How large they are', from: 50, to: 200 },
  { of: 'far', name: 'How far they fly from the finger', from: 50, to: 200 },
  { of: 'long', name: 'How long they are on the way', from: 50, to: 200 },
  { of: 'bright', name: 'How bright it all is', from: 30, to: 200 },
  { of: 'wave', name: 'How far a wave of light runs', from: 0, to: 100 },
  { of: 'others', name: 'How long those from the other galaxies take', from: 50, to: 200, only: 6 },
];

export function TapTool() {
  const onStage = useStore((s) => s.forcedTier ?? selectTier(s));
  // The numbers stand where the taps read them, not in the store.
  const [, again] = useReducer((n: number) => n + 1, 0);
  // A finger that comes down on a slider to scroll the panel moves it before the browser knows better. Then
  // the browser takes the finger away (pointercancel), and the number goes back to what it was.
  const before = useRef<Partial<Wishes>>({});
  const works = TIERS.find((t) => t === onStage), tier = works ?? TIERS[0], now = tapWishes[tier];
  const sliders = SLIDERS.filter(({ only }) => !only || only === tier), percent = (of: Slider['of']) => Math.round(now[of] * 100);
  const change = (wishes: Partial<Wishes>) => {
    wish(tier, wishes);
    again();
  };

  return (
    <div style={section}>
      <p style={sectionTitle}>Taps, {works ? `T${tier}` : TIERS.map((t) => `T${t}`).join(' and ')}</p>
      {!works && <p style={{ ...note, marginBottom: '0.4rem' }}>These work while {TIERS.map((t) => `T${t}`).join(' or ')} is on stage. This is T{onStage}.</p>}
      <fieldset disabled={!works} style={{ border: 'none', margin: 0, padding: 0, minWidth: 0, opacity: works ? 1 : 0.4 }}>
        <div style={row}>
          <Button active={!now.old} onClick={() => change({ old: false })}>new</Button>
          <Button active={now.old} onClick={() => change({ old: true })}>old</Button>
          <Button onClick={() => { wishRecommended(tier); again(); }}>Recommended</Button>
        </div>
        {sliders.map(({ of, name, from, to }) => (
          <label key={of} style={{ ...label, display: 'block', margin: '0 0 0.3rem', opacity: now.old ? 0.4 : 1 }}>
            <span style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{name}</span>
              <span style={{ color: now[of] === RECOMMENDED[of] ? '#789' : '#cde' }}>{percent(of)} %</span>
            </span>
            <input
              type="range" min={from} max={to} step={5} value={percent(of)} disabled={now.old}
              style={{ width: '100%', margin: 0, height: FINGER ? 32 : 18, accentColor: '#4a6aa0', colorScheme: 'dark' }}
              onPointerDown={() => { before.current = { [of]: now[of] }; }}
              onPointerCancel={() => change(before.current)}
              onChange={(e) => change({ [of]: Number(e.target.value) / 100 })}
            />
          </label>
        ))}
      </fieldset>
      <p style={{ ...label, color: '#cde', margin: '0.2rem 0 0', userSelect: 'text' }}>T{tier}: {now.old ? 'old' : sliders.map(({ of }) => percent(of)).join(' ')}</p>
      <p style={note}>Write me this line when it feels right. It stays in this browser.</p>
    </div>
  );
}
