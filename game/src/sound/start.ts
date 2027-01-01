// sound/start.ts — brings the sound of the game, which is a file of its own (play.ts): it is fetched when the
// page has nothing else to do, so that it is there at the first tap. No browser lets a page sound before that.
//
// Every tap and key is passed on, not only the first: after a phone call or a locked screen some browsers let
// the sound go on only from inside one.

import type { EngineSnapshot } from '../engine';
import { storeApi } from '../store';

let sound: typeof import('./play') | null = null;
let started = false, loading = false, tapped = false;
/** The universe at the first tap. */
let then: EngineSnapshot | null = null;
/** The page may be busy with its first picture for long. */
const AT_THE_LATEST_MS = 3000;

function load(): void {
  if (sound || loading) return;
  loading = true;
  import('./play')
    .then((it) => {
      sound = it;
      it.getReady();
      // The first tap was quicker. Some browsers let it count all the same; in the others the next one does.
      if (tapped) it.tapped(then);
    })
    .catch(() => undefined) // Silent. The next tap asks again, but Chrome gives a file up until the page opens again.
    .finally(() => (loading = false));
}

function onTap(e: Event): void {
  if (!e.isTrusted) return; // Made by a script. No browser lets it count.
  if (!tapped) then = storeApi.getState().snapshot;
  tapped = true;
  if (sound) sound.tapped();
  else load();
}

export function startSound(): void {
  if (started) return;
  started = true;
  for (const kind of ['pointerup', 'click', 'keydown']) window.addEventListener(kind, onTap, true);
  if (window.requestIdleCallback) window.requestIdleCallback(load, { timeout: AT_THE_LATEST_MS });
  else window.setTimeout(load, AT_THE_LATEST_MS / 2);
}

/** The slider of the music in Settings was let go. */
export const letMusicBeHeard = (): void => sound?.letMusicBeHeard();
/** What the music does just now. For the dev panel. null: the sound is not here yet. */
export const soundSays = () => sound?.says() ?? null;
/** The page is about to open again: all that sounds goes with the picture. */
export const goSilent = (seconds: number): void => sound?.goSilent(seconds);
/** It stays after all. */
export const soundAgain = (seconds: number): void => sound?.soundAgain(seconds);
