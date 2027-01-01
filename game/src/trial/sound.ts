// trial/sound.ts — the sound of the trial is the game's own (sound/play.ts), which hears of the trial through the store: a
// tier whose music is Weightless Minor, and how loud it is. The game has another music by now (sound/ground); the trial keeps
// the one the owner heard in it, and is built without the other (vite.thread.config.ts).
//
// At the snap the music breaks off within a tenth of a second. It is not stopped but goes on unheard, so that it is there
// again at once and in the middle of itself; and with it all its room. It comes back about 8 dB fainter.

import { touched } from '../scene/feedback/heard';
import minor from '../sound/music/weightless-minor.mp3?url';
import { letMusicBeHeard } from '../sound/start';
import { storeApi } from '../store';
import { VOLUMES } from '../store/audioSlice';
import type { EngineSnapshot } from '../engine';
import { useTrial } from './run';
import { musicOf, type Adjust, type Story } from './story';
import { OF_SHAPLEY } from './tones';

/** The tier this is a part of. The sound asks for nothing else of the engine, which is not here. */
export const TIER = 8;
export const pretendTier = (): void => storeApi.setState({ snapshot: { currentTier: TIER } as EngineSnapshot, appView: 'game', musicKind: 'pieces' });

/** The game is silent about a piece that does not come. Here the first second of the snap hangs on it, so the button says so. */
export function watchMusic(): void {
  const plain = window.fetch;
  window.fetch = (what, how) => {
    const answer = plain(what, how);
    if (what === minor) {
      answer.then(({ ok }) => useTrial.setState({ music: ok }), () => {
        if (!how?.signal?.aborted) useTrial.setState({ music: false });
      });
    }
    return answer;
  };
}

/** At 0 the game would let go of the piece. */
const UNHEARD = 0.001;
/** A step smaller than this is not heard. */
const STEP = 0.004;

export function setSound(on: boolean): void {
  storeApi.setState(on ? VOLUMES : { musicVolume: 0, tapVolume: 0 });
}

/** One frame. `x`: where Shapley is on the screen, 0 to 1. */
export function sounds(was: Story, now: Story, how: Adjust, x: number): void {
  const { musicVolume, tapVolume } = storeApi.getState();
  if (!tapVolume) return;
  const wanted = Math.max(UNHEARD, VOLUMES.musicVolume * musicOf(now, how));
  if (Math.abs(wanted - musicVolume) >= STEP || (wanted === UNHEARD && musicVolume !== UNHEARD)) storeApi.setState({ musicVolume: wanted });
  // The piece may be resting, and then nothing could break off.
  if (now.stage === 'warning' && was.stage !== 'warning') letMusicBeHeard();
  if (was.snap < 1 && now.snap >= 1) touched(OF_SHAPLEY, x);
}
/** For a moment there is only Shapley's tone. */
export const tapsAreHeard = ({ snap }: Story): boolean => snap < 0 || snap > 2;
