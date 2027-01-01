// dev/SoundTool.tsx — the switch between the new music (sound/ground) and today's, what the music does just now, and how often
// the sound has broken off. The choice stays when the page opens again (store/persistence.ts). Dev-only.

import { useEffect, useState } from 'react';
import { colorOf } from '../sound/ground/course';
import { soundSays } from '../sound/start';
import { useStore } from '../store';
import { chooseMusicKind } from '../store/persistence';
import { Button } from './Button';
import { broke } from './soundBreaks';
import { section, sectionTitle, row, note } from './devStyles';

type Says = NonNullable<ReturnType<typeof soundSays>>;

const DOES: Record<Says['doing'], string> = {
  off: 'Nothing sounds: nobody has tapped yet, or the music is turned off.',
  comes: 'The music is on its way.',
  sounds: 'The music sounds.',
  silent: 'The music is silent for a while. That belongs to it.',
  sinks: 'The music sinks.',
  waits: 'The music waits until the move is over.',
  fails: 'No music could be fetched. It is tried again after a while, and when you come back to this tab.',
};

function colorIn(course: number): string {
  const { tier, share } = colorOf(course);
  if (tier === 6) return `It sounds as it does in T6, ${share === 1 ? 'at the high point' : 'before Andromeda'}.`;
  return `It sounds as it does in T${tier}, ${share < 0.05 ? 'at its beginning' : share > 0.95 ? 'at its end' : `${Math.round(share * 100)} percent through`}.`;
}

export function SoundTool() {
  const chosen = useStore((s) => s.musicKind);
  const [says, setSays] = useState(soundSays);
  useEffect(() => {
    const timer = setInterval(() => setSays(soundSays()), 500);
    return () => clearInterval(timer);
  }, []);
  return (
    <div style={section}>
      <p style={sectionTitle}>Sound</p>
      <div style={row}>
        <Button active={chosen === 'pieces'} onClick={() => chooseMusicKind('pieces')}>Today's music</Button>
        <Button active={chosen === 'ground'} onClick={() => chooseMusicKind('ground')}>The new music</Button>
      </div>
      <p style={{ margin: 0 }}>
        {DOES[says?.doing ?? 'off']} {says && says.doing !== 'off' && says.course !== null && colorIn(says.course)}
      </p>
      <p style={{ margin: 0 }}>
        {broke.times ? `The sound broke off ${broke.times === 1 ? 'once' : `${broke.times} times`} in this visit, last at ${broke.last}.` : 'The sound has not broken off in this visit.'}
        {says && !says.counted && ' But this browser does not tell when the loudspeaker had to wait: only what the new music itself has noticed is counted.'}
      </p>
      {says?.without && <p style={{ margin: 0 }}>The new music could not be had, so today's comes instead. The new one is tried again when you come back to this tab, or if you press "Today's music" and then "The new music".</p>}
      <p style={note}>
        The new music composes itself, and a purchase that fills the progress line moves it on a little, in about half a minute.
        Today's music is your two finished pieces. The one goes and the other comes within a few seconds, and the choice stays
        when the page is opened again.
      </p>
    </div>
  );
}
