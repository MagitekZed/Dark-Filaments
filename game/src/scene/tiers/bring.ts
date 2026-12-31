// scene/tiers/bring.ts — brings a part of the game that is a file of its own, however long that takes. Quietly: whoever
// waits for it sees that something is not there yet, and nothing else.
//
// Chrome asks for such a file only once. If that fails, it takes it for lost until the page opens again. So the site is
// asked first whether it can be reached at all. If it can and the file does not come, there is no other cure than to open
// the page again (store/openAgain.ts): a newer version of the game has been put online, in which the file has another
// name, or the line broke in that very moment. The other browsers do ask again, so it is tried on all the same.
//
// Unit-tested in src/test/engine/bring.test.ts.

const FIRST_PAUSE_MS = 2000, LONGEST_PAUSE_MS = 60_000, ANSWERS_WITHIN_MS = 10_000;

/** Asks for the page itself, which is less than a kilobyte. Not every site answers a HEAD. */
const reachable = (): Promise<boolean> => fetch(location.href, { cache: 'no-store', signal: AbortSignal.timeout(ANSWERS_WITHIN_MS) }).then(({ ok }) => ok, () => false);

/** Until then, or until the device says that it is online again. */
const pause = (ms: number): Promise<void> => new Promise((resolve) => {
  const go = () => {
    clearTimeout(timer);
    window.removeEventListener('online', go);
    resolve();
  };
  const timer = setTimeout(go, ms);
  window.addEventListener('online', go);
});

/** `surely`: the site has just been reached. `lost`: is told whenever the file does not come although the site can be
 *  reached. */
export async function bring<T>(file: () => Promise<T>, surely: boolean, lost: () => void): Promise<T> {
  for (let ms = FIRST_PAUSE_MS; ; ms = Math.min(2 * ms, LONGEST_PAUSE_MS)) {
    if (surely || (await reachable())) {
      surely = false;
      try {
        return await file();
      } catch {
        if (await reachable()) lost();
      }
    }
    await pause(ms);
  }
}
