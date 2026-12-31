// dev/soundBreaks.ts — keeps an eye on how often the sound breaks off, for the dev panel (SoundTool.tsx): the owner heard it
// break off on the listening page, and writes down the minute if it does so again. Dev-only.

import { soundSays } from '../sound/start';

/** Since the page opened. `last`: when it was, in words. */
export const broke = { times: 0, last: '' };

/** Runs whether or not the panel is open. */
export function watchSound(): () => void {
  const timer = setInterval(() => {
    const times = soundSays()?.breaks ?? 0;
    if (times <= broke.times) return;
    const clock = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    Object.assign(broke, { times, last: `${clock}, in minute ${Math.floor(performance.now() / 60_000) + 1} of this visit` });
  }, 1000);
  return () => clearInterval(timer);
}
