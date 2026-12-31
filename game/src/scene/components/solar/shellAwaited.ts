// solar/shellAwaited.ts — the one thing the narrator asks of the solar system. It stands apart, or the narrator would
// bring solarNow.ts and what that needs into the main file (scene/tiers/registry.ts).

import { storeApi } from '../../../store';
import type { SolarProgress } from './progress';

/** As solarNow.ts last had it. */
export const latest: { progress: SolarProgress | null } = { progress: null };

/** True while the shell around the Earth is owned but has yet to begin, because the Earth
 *  is out of the picture. The narrator's line about it waits as well. */
export const shellAwaited = () => latest.progress?.magnetosphere === 0 && !!storeApi.getState().snapshot?.levels.Magnetosphere;
