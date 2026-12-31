// store/openAgain.ts — the page opens again by itself if there is no other way to the scene of a tier. That is so above
// all when a newer version of the game has been put online while this one was running: then the files of this one are
// gone. When it may, and how often: openAgainWhen.ts.
//
// Not before all of this universe is saved, and not if the page that would come has something missing itself: a game
// that runs without a scene is better than none. If it may not, or the file did not come after that either, the game
// goes on with what it has. scene/tiers/bring.ts tries on, and here the site is asked once a minute whether it has a
// newer version by now: for some minutes after one was put online, the old page may still be given out.

import { isUnderWay } from '../scene/moves/underWay';
import { goSilent, soundAgain } from '../sound/start';
import { onTouch } from '../ui/touches';
import { storeApi } from './index';
import { struckOut, tierToOpenFor, triedOn, withTry } from './openAgainWhen';
import { devHoldsClock, isKept } from './persistence';

const LOOKS_EVERY_MS = 1000, ASKS_AGAIN_AFTER_MS = 60_000;
/** The picture goes dark in this time before the page opens again, as before another universe (ui/SettingsPanel.tsx). */
export const LEAVES_MS = 650;

const KEPT = 'dark-filaments:opened-again';
/** null if the tab remembers nothing at all: then nobody could tell how often it has been. */
function remembered<T>(read: (kept: string | null) => T): T | null {
  try {
    return read(sessionStorage.getItem(KEPT));
  } catch {
    return null;
  }
}
const remember = (write: (kept: string | null) => string) => remembered((kept) => {
  sessionStorage.setItem(KEPT, write(kept));
  return true;
});
const mayOpenOn = (main: string, tier: number) => remember((kept) => kept ?? '{}') && remembered((kept) => !triedOn(kept, tier, main));

/** The main file of the page the site has now. null: it cannot be reached. */
async function offered(): Promise<string | null> {
  if (!navigator.onLine) return null;
  try {
    const page = await (await fetch(location.href, { cache: 'no-cache', signal: AbortSignal.timeout(10_000) })).text();
    return /<script type="module"[^>]* src="([^"]+)"/.exec(page)?.[1] ?? null;
  } catch {
    return null;
  }
}
/** It is there, and comes over the line as it is now. The browser keeps it, so the page opens the quicker. */
async function comes(main: string): Promise<boolean> {
  try {
    const file = await fetch(new URL(main, location.href), { cache: 'no-cache', signal: AbortSignal.timeout(60_000) });
    // Some sites answer with the page itself when a file is missing.
    return file.ok && !!file.headers.get('content-type')?.includes('javascript') && !!(await file.arrayBuffer()).byteLength;
  } catch {
    return false;
  }
}

let started = false, watching = false, touchedAt = 0, busy = false;
const hidden = () => document.visibilityState === 'hidden';
const tierNow = () => tierToOpenFor(storeApi.getState(), { hidden: hidden(), untouched: performance.now() - touchedAt, held: devHoldsClock(), underWay: isUnderWay() });

async function look(): Promise<void> {
  const tier = busy ? null : tierNow();
  if (tier === null) return;
  busy = true;
  const main = await offered();
  if (!main || !mayOpenOn(main, tier) || !(await comes(main)) || !(await isKept())) {
    window.setTimeout(() => { busy = false; }, ASKS_AGAIN_AFTER_MS);
    return;
  }
  const goes = () => tierNow() === tier && navigator.onLine;
  // Nobody sees a hidden page go. Whoever comes back to it before finds the game, not the dark.
  let dark: Animation | undefined;
  if (!hidden() && goes()) {
    goSilent(LEAVES_MS / 1000);
    dark = document.getElementById('root')!.animate({ opacity: [1, 0] }, { duration: LEAVES_MS, fill: 'forwards' });
    await new Promise((resolve) => setTimeout(resolve, LEAVES_MS));
  }
  // All of it once more: that was some time ago, and hours if the page was frozen. It also saves these last moments.
  if ((await isKept()) && (dark || hidden()) && goes() && remember((kept) => withTry(kept, tier, main))) return window.location.reload();
  if (dark) {
    dark.reverse();
    soundAgain(LEAVES_MS / 1000);
  }
  busy = false;
}

function watch(): void {
  if (watching) return;
  watching = true;
  touchedAt = performance.now();
  onTouch(() => { touchedAt = performance.now(); });
  document.addEventListener('visibilitychange', () => void look());
  window.setInterval(() => void look(), LOOKS_EVERY_MS);
  void look();
}

export function openAgainIfLost(): void {
  // The dev server has no files to lose. What does not come there has a mistake in it.
  if (started || import.meta.env.DEV) return;
  started = true;
  const { tiersHere, tiersLost } = storeApi.getState();
  const come = (tiers: readonly number[]) => void remember((kept) => struckOut(kept, tiers));
  come(tiersHere);
  if (tiersLost.length) watch();
  storeApi.subscribe((now, before) => {
    if (now.tiersHere !== before.tiersHere) come(now.tiersHere);
    if (now.tiersLost.length) watch();
  });
}
