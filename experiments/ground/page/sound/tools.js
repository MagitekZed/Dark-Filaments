// tools.js: what both sets of instruments need, so that a tone comes and goes in the same way in both.

import { levelAt } from './score.js';

/** What of a tone is heard directly and what as echo, `far` 0 (beside us) to 1 (nearly only echo). */
export const heardAt = ({ near, far }, x) => { const c = Math.cos((x * Math.PI) / 2), s = Math.sin((x * Math.PI) / 2); return { dry: c * near[0] + s * far[0], wet: c * near[1] + s * far[1] }; };

/** The seconds at which the coming and going of a tone bends: enough of them that straight lines between do. */
export function bends(e) {
  const times = [e.at];
  for (let k = 1; k <= 10; k++) times.push(e.at + (e.swell * k) / 10);
  if (e.stand > 0) times.push(e.at + e.swell + e.stand);
  for (let k = 1; k <= 12; k++) times.push(e.ends - e.fade * (1 - k / 12));
  return times;
}
/** The coming and going of a tone as levelAt says it, as a line. `loud`: how loud it is while it stands. */
export const coming = (e, loud) => bends(e).map((t) => [t, t >= e.ends ? 0 : loud * levelAt(e, t)]);

/** Numbers from 0 to 1, always the same for one start value. */
export function dice(seed) {
  let s = Math.floor(seed * 2147483645) + 1;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}
