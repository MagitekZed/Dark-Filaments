// dev/soundBreaks.ts — keeps an eye on how often the sound breaks off, for the dev panel (SoundTool.tsx): the owner heard it
// break off on the listening page, and writes down the minute if it does so again. Dev-only.

import { soundSays } from '../sound/start';

/** Since the page opened. `last`: when it was, in words. What one hears as one break is counted as one, however many the browser makes
 *  of it: of a second without sound it makes sixty. */
export const broke = { times: 0, last: '' };
/** What it had counted at the last look. */
let counted = 0;

/** Runs whether or not the panel is open. */
export function watchSound(): () => void {
  const timer = setInterval(() => {
    const breaks = soundSays()?.breaks ?? 0;
    if (breaks <= counted) return;
    counted = breaks;
    const clock = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    Object.assign(broke, { times: broke.times + 1, last: `${clock}, in minute ${Math.floor(performance.now() / 60_000) + 1} of this visit` });
  }, 1000);
  return () => clearInterval(timer);
}
