// src/test/ui/sound.spec.ts — the sound, against the built game: nothing before the first tap, then the ground, the music
// that composes itself; a passage out of the finished pieces at a great moment; the pieces if the ground cannot be had, or if the
// dev panel has said so; the tones of a move, the two sliders in Settings, and silence while the page is hidden. What the music does
// over minutes: engine/play_ground.test.ts, engine/play_moments.test.ts and engine/music.test.ts.
//
// The game says nothing about its sound. So the test looks at what is fetched, and stands in front of AudioContext: it
// keeps every context the game makes and does not close, and measures what reaches the loudspeaker.

import { test, expect, type Page } from '@playwright/test';
import type { DueLine } from '../../engine';
import { serializeState } from '../../engine/save';
import { inT6, MUCH6 } from '../engine/t6Arrivals';

// Nobody has to hear it. The width of a small phone, and few pixels to draw.
test.use({ viewport: { width: 360, height: 560 }, launchOptions: { args: ['--mute-audio'] } });

interface Heard {
  /** `long`: of each long file that was started, a passage or a piece, how many seconds it has. The ground plays half a second at a time. */
  contexts: Array<{ ctx: AudioContext; ear: AnalyserNode; tones: number; long: number[] }>;
}
const heard = 'heard' as unknown as keyof typeof globalThis;

/** The game in this tier, and the names of the sound files it fetches: weightless-... is a piece, T1 to T6 and Andromeda are passages, all
 *  others are tones of the ground. Tier 0: a new universe, on the title. `due`: lines nobody has read yet. `pieces`: the dev panel has
 *  chosen the finished pieces, on another day. `full`: its progress line is. */
async function open(page: Page, tier: number, { due = [], pieces = false, full = false }: { due?: DueLine[]; pieces?: boolean; full?: boolean } = {}): Promise<string[]> {
  const fetched: string[] = [], game = inT6(MUCH6, tier || 1), save = { ...serializeState({ ...game, consolidation: full ? game.consolidationThreshold : 0 }), savedAt: Date.now(), narrator: { due } };
  page.on('request', (r) => {
    if (r.url().includes('.mp3')) fetched.push(/([^/]+?)-[\w-]{8}\.mp3/.exec(r.url())![1]);
  });
  await page.addInitScript(([key, value, kind]) => {
    if (value && !localStorage.getItem(key)) localStorage.setItem(key, value);
    if (kind && !localStorage.getItem('dark-filaments:sound')) localStorage.setItem('dark-filaments:sound', kind);
    const contexts: Heard['contexts'] = [], Real = window.AudioContext, connect = AudioNode.prototype.connect;
    Object.assign(window, { heard: { contexts } });
    window.AudioContext = class extends Real {
      constructor(options?: AudioContextOptions) {
        super(options);
        const one = { ctx: this as AudioContext, ear: this.createAnalyser(), tones: 0, long: [] as number[] };
        contexts.push(one);
        const oscillator = this.createOscillator.bind(this);
        this.createOscillator = () => (one.tones++, oscillator());
        const source = this.createBufferSource.bind(this);
        this.createBufferSource = () => {
          const made = source(), start = made.start.bind(made);
          made.start = (...when) => {
            if (made.buffer!.duration > 30) one.long.push(Math.round(made.buffer!.duration));
            start(...when);
          };
          return made;
        };
        const close = this.close.bind(this);
        this.close = () => (contexts.splice(contexts.indexOf(one), 1), close());
      }
    };
    AudioNode.prototype.connect = function (this: AudioNode, to: AudioNode, ...rest: number[]) {
      const own = contexts.find(({ ctx }) => ctx.destination === to);
      if (own) connect.call(this, own.ear);
      return connect.call(this, to, ...rest);
    } as typeof connect;
  }, ['dark-filaments:save:v1', tier ? JSON.stringify(save) : '', pieces ? JSON.stringify({ musicKind: 'pieces' }) : ''] as const);
  await page.goto('/');
  if (tier) await expect(page.locator('.dfui-mass-text')).toBeVisible({ timeout: 15_000 });
  return fetched;
}

const contexts = (page: Page) => page.evaluate((key) => (window[key] as unknown as Heard).contexts.map(({ ctx }) => ctx.state), heard);
const tones = (page: Page) => page.evaluate((key) => (window[key] as unknown as Heard).contexts[0].tones, heard);
const long = (page: Page) => page.evaluate((key) => (window[key] as unknown as Heard).contexts[0]?.long ?? [], heard);
const clock = (page: Page) => page.evaluate((key) => (window[key] as unknown as Heard).contexts[0].ctx.currentTime, heard);
/** How loud it is now, from 0 to 1. */
const loud = (page: Page) =>
  page.evaluate((key) => {
    const one = (window[key] as unknown as Heard).contexts[0];
    if (!one) return 0;
    const { ear } = one, wave = new Float32Array(ear.fftSize);
    ear.getFloatTimeDomainData(wave);
    return Math.max(...wave.map(Math.abs));
  }, heard);

const slider = (page: Page, name: string) => page.getByRole('slider', { name, exact: true });
const settings = (page: Page) => page.getByRole('button', { name: 'Settings', exact: true });

/** The page is in another tab, or back in front. */
const show = (page: Page, state: 'hidden' | 'visible') =>
  page.evaluate((state) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
    document.dispatchEvent(new Event('visibilitychange'));
  }, state);

/** The Worker that calculates the ground. The engine has another. */
const composers = (page: Page) => page.workers().filter((worker) => /\/worker-/.test(worker.url())).length;
const isPiece = (name: string) => name.startsWith('weightless-');
const isPassage = (name: string) => /^(T\d|Andromeda)$/.test(name);

test('nothing before the first tap; then the ground, which stands still while the page is hidden', async ({ page }) => {
  const played = page.waitForRequest(/play-.*\.js/);
  const fetched = await open(page, 3);
  await played;
  await page.waitForTimeout(500);
  expect(fetched).toEqual([]);
  expect(composers(page)).toBe(0);

  await page.mouse.click(180, 300);
  await expect.poll(() => contexts(page), { timeout: 20_000 }).toEqual(['running']);
  // Without the taps, what is left is the music.
  await settings(page).click();
  await slider(page, 'Taps').press('Home');
  await expect.poll(() => fetched.length, { timeout: 20_000 }).toBe(27);
  expect(composers(page)).toBe(1);
  await expect.poll(() => loud(page), { timeout: 20_000 }).toBeGreaterThan(0.002);

  await show(page, 'hidden');
  await expect.poll(() => contexts(page)).toEqual(['suspended']);
  const stood = await clock(page);
  await page.waitForTimeout(500);
  expect(await clock(page)).toBe(stood);
  await show(page, 'visible');
  await expect.poll(() => contexts(page)).toEqual(['running']);
  await slider(page, 'Music').press('ArrowRight'); // it may have come to one of its silences, and this ends it
  await expect.poll(() => loud(page), { timeout: 20_000 }).toBeGreaterThan(0.002);
  expect(fetched).toHaveLength(27);
  expect(fetched.filter(isPiece)).toEqual([]);

  // At zero nothing is calculated any more, and from there it begins again.
  await slider(page, 'Music').press('Home');
  await expect.poll(() => composers(page)).toBe(0);
  await slider(page, 'Music').press('End');
  await expect.poll(() => composers(page)).toBe(1);
  await expect.poll(() => loud(page), { timeout: 20_000 }).toBeGreaterThan(0.005);
});

test('the first touch of a universe begins with its passage, and the tones of the ground come after that file', async ({ page }) => {
  const played = page.waitForRequest(/play-.*\.js/), fetched = await open(page, 0);
  await played;
  const begin = page.getByRole('button', { name: 'Begin', exact: true });
  await expect(begin).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(500);
  expect(fetched).toEqual([]);
  await begin.click();
  await expect.poll(() => fetched.length, { timeout: 20_000 }).toBeGreaterThan(8);
  expect(fetched[0]).toBe('T1');
  expect(fetched.filter(isPassage)).toHaveLength(1);
  expect(await long(page)).toEqual([78]);
  await expect.poll(() => loud(page), { timeout: 20_000 }).toBeGreaterThan(0.01);
});

test('the passage of an arrival is fetched when Consolidate is within reach, and comes with the move', async ({ page }) => {
  const fetched = await open(page, 2, { full: true });
  await page.mouse.click(180, 300);
  await expect.poll(() => fetched.filter(isPassage), { timeout: 20_000 }).toEqual(['T3']);
  const consolidate = page.getByRole('button', { name: 'Consolidate', exact: true });
  await expect(consolidate).toBeVisible({ timeout: 20_000 });
  expect(await long(page)).toEqual([]);
  await consolidate.click();
  await expect.poll(() => long(page), { timeout: 15_000 }).toEqual([80]);
  await expect.poll(() => loud(page), { timeout: 15_000 }).toBeGreaterThan(0.05);
  expect(fetched.filter(isPassage)).toEqual(['T3']);
  expect(fetched.filter(isPiece)).toEqual([]);
});

test('if the tones of the ground do not come, a piece plays', async ({ page }) => {
  await page.route(/\.mp3/, (route) => (route.request().url().includes('weightless-') ? route.continue() : route.abort()));
  const fetched = await open(page, 1);
  await page.mouse.click(180, 300);
  await settings(page).click();
  await slider(page, 'Taps').press('Home');
  await expect.poll(() => fetched.filter(isPiece), { timeout: 30_000 }).toEqual(['weightless-space']);
  expect(composers(page)).toBe(0);
  await expect.poll(() => loud(page), { timeout: 20_000 }).toBeGreaterThan(0.005);
});

test('the pieces, if they were chosen: nothing before the first tap, then that of T1 to T5, and a tone for the tap', async ({ page }) => {
  const played = page.waitForRequest(/play-.*\.js/); // the sound itself, while the page is idle
  const fetched = await open(page, 1, { pieces: true });
  await played;
  await page.waitForTimeout(500);
  await expect.poll(() => contexts(page), { timeout: 20_000 }).toEqual(['suspended']); // before the tap, so that it finds it ready. On a busy machine it takes a while
  expect(fetched).toEqual([]);

  await page.mouse.click(180, 300);
  await expect.poll(() => contexts(page), { timeout: 20_000 }).toEqual(['running']);
  await page.mouse.click(180, 300); // on a slow machine the first comes too early to be heard
  await expect.poll(() => tones(page), { timeout: 10_000 }).toBeGreaterThan(0);
  const before = await clock(page);
  await expect.poll(() => clock(page)).toBeGreaterThan(before);

  // Without the taps, what is left is the music.
  await settings(page).click();
  await slider(page, 'Taps').press('Home');
  await expect.poll(() => loud(page), { timeout: 20_000 }).toBeGreaterThan(0.005);
  expect(fetched).toEqual(['weightless-space']);
});

test('T6 has a piece of its own; hidden, all of it stands still', async ({ page }) => {
  const fetched = await open(page, 6, { pieces: true });
  await page.mouse.click(180, 300); // perhaps before the sound itself is there: then it begins when it comes
  await expect.poll(() => loud(page), { timeout: 20_000 }).toBeGreaterThan(0.005);
  expect(fetched).toEqual(['weightless-minor']);

  await show(page, 'hidden');
  await expect.poll(() => contexts(page)).toEqual(['suspended']);
  const stood = await clock(page);
  await page.waitForTimeout(500);
  expect(await clock(page)).toBe(stood);
  await show(page, 'visible');
  await expect.poll(() => contexts(page)).toEqual(['running']);
  await expect.poll(() => loud(page), { timeout: 10_000 }).toBeGreaterThan(0.005);
  expect(fetched).toHaveLength(1);
});

test('the arrival in T6 has tones of its own, also if the first tap comes in the middle of it', async ({ page }) => {
  await open(page, 6, { due: [{ of: 'arrival', level: 6 }] });
  const underWay = page.locator('.dfui-under-way');
  await expect(underWay).toBeAttached({ timeout: 20_000 });
  await page.mouse.click(180, 300); // nothing answers it during a move
  await expect.poll(() => tones(page), { timeout: 40_000 }).toBeGreaterThan(0);
  await expect.poll(() => loud(page), { timeout: 10_000 }).toBeGreaterThan(0.002);
  await expect(underWay).toBeAttached(); // so it was not the music
});

test('both sliders by keyboard; kept on the device; at zero nothing is fetched or made', async ({ page }) => {
  const fetched = await open(page, 1, { pieces: true });
  await settings(page).click();
  const music = slider(page, 'Music'), taps = slider(page, 'Taps');
  await expect(music).toHaveAttribute('aria-valuetext', '60 percent');
  await music.focus();
  await page.keyboard.press('ArrowRight');
  await expect(music).toHaveAttribute('aria-valuetext', '62 percent');
  await page.keyboard.press('Home');
  await expect(music).toHaveAttribute('aria-valuetext', 'Off');
  await page.keyboard.press('Tab');
  await expect(taps).toBeFocused();
  await page.keyboard.press('Home');
  await expect(taps).toHaveAttribute('aria-valuetext', 'Off');
  await expect.poll(() => contexts(page)).toEqual(['suspended']);

  fetched.length = 0;
  await page.reload();
  await expect(page.locator('.dfui-mass-text')).toBeVisible({ timeout: 15_000 });
  for (let i = 0; i < 3; i++) await page.mouse.click(180, 300, { delay: 100 });
  await settings(page).click();
  await expect(music).toHaveValue('0');
  await expect(taps).toHaveValue('0');
  expect(await contexts(page)).toEqual([]);

  // One of them is moved: it is heard at once.
  await taps.press('End');
  await expect.poll(() => tones(page), { timeout: 10_000 }).toBeGreaterThan(0);
  await page.waitForTimeout(1000);
  expect(fetched).toEqual([]);
  await music.press('End');
  await expect.poll(() => fetched).toEqual(['weightless-space']);
});

test('dragged past its end, a slider does not close Settings', async ({ page }) => {
  await open(page, 1);
  await settings(page).click();
  const music = slider(page, 'Music'), { x, y, width, height } = (await music.boundingBox())!;
  expect(height).toBeGreaterThanOrEqual(44);
  await page.waitForTimeout(500); // as one who has read it
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width - 24, y + height / 2, { steps: 4 });
  await page.mouse.move(357, 540, { steps: 4 });
  await page.mouse.up();
  await expect(music).toHaveValue('1');
  await page.waitForTimeout(400);
  await expect(page.getByRole('dialog')).toBeVisible();
});
