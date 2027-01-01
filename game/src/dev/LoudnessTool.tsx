// dev/LoudnessTool.tsx — three sliders in the part "Sound" of the dev panel, with which the owner finds by ear how loud the new music is.
// Dev-only.

import { useRef, useState } from 'react';
import { BUILT_IN, LOUDNESS, type Loudness } from '../sound/ground/loudness';
import { Button } from './Button';
import { copied } from './copied';
import { note, row } from './devStyles';
import { loudnessLine, setLoudness } from './groundLoudness';
import { Slider } from './Slider';

/** All in whole numbers. The swells are counted in tenths of a decibel. */
const SLIDERS: ReadonlyArray<{ of: keyof Loudness; name: string; from: number; to: number; times: number }> = [
  { of: 't1', name: 'How loud in Tier 1', from: 0, to: 10, times: 1 },
  { of: 't6', name: 'How loud in Tier 6', from: -6, to: 3, times: 1 },
  { of: 'swells', name: 'How strong the slow swells are', from: 0, to: 40, times: 10 },
];

export function LoudnessTool() {
  const [now, setNow] = useState<Loudness>({ ...LOUDNESS });
  const [copy, setCopy] = useState('Copy');
  const line = useRef<HTMLParagraphElement>(null);
  function choose(values: Partial<Loudness>) {
    setLoudness(values);
    setNow({ ...LOUDNESS });
    setCopy('Copy');
  }
  return (
    <>
      {SLIDERS.map(({ of, name, from, to, times }) => (
        <Slider
          key={of} name={name} from={from} to={to} step={1} disabled={false}
          value={Math.round(now[of] * times)} shown={`${Math.round(now[of] * times)}`} usual={now[of] === BUILT_IN[of]}
          onChange={(value) => choose({ [of]: value / times })}
        />
      ))}
      <p ref={line} style={{ margin: '0.2rem 0 0.4rem' }}>{loudnessLine(now)}</p>
      <div style={row}>
        <Button onClick={async () => setCopy((await copied(loudnessLine(now), line.current!)) ? 'Copied' : 'Select the line above')}>{copy}</Button>
        <Button onClick={() => choose(BUILT_IN)}>Back to the built-in values</Button>
      </div>
      <p style={note}>
        For the new music only: the passages out of your pieces stay as loud as they are. How loud: three steps more are clearly louder, and you
        hear it within about a second. Tiers 2 to 5 lie in between, each a little nearer to Tier 6. Swells: over many minutes the music slowly gets
        louder and softer by itself, at 0 not at all. Above all that makes one visit louder than another. Within one you will hardly hear 0 against
        14, and it holds only for the tones that come from now on, so give it about ten seconds. That the music has fuller and thinner minutes
        stays in any case, for that is how it is composed. What you choose stays when the page is opened again.
        Copy the line and send it to me.
      </p>
    </>
  );
}
