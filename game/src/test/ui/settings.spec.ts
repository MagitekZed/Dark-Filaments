// src/test/ui/settings.spec.ts — the way through Settings, against the built game: less
// movement, a save code, starting over, Return on the title, and one step back.
//
// What saving promises beside this (boot.smoke.spec.ts) holds here too: a newer version's
// save is not touched. Every kind of broken code: engine/save_code.test.ts.

import { test, expect, type Page } from '@playwright/test';
import type { SavePayloadV5 } from '../../engine';
import { serializeState } from '../../engine/save';
import { writeSaveCode } from '../../store/saveCode';
import { freshEngineState } from '../../workers/engineCore';

const LOCAL_KEY = 'dark-filaments:save:v1';
const HOUR = 3600;

/** A young universe with this much wind, last saved so long ago. */
function universe(solarWind: number, hoursAgo = 0): SavePayloadV5 {
  const fresh = freshEngineState();
  const save = serializeState({ ...fresh, mass: 0.5, totalClicks: 400, levels: { ...fresh.levels, 'Solar Wind': solarWind } });
  return { ...save, savedAt: Date.now() - hoursAgo * HOUR * 1000 };
}

const seed = (page: Page, save: unknown) =>
  page.addInitScript(([key, value]) => {
    if (!window.localStorage.getItem(key)) window.localStorage.setItem(key, value);
  }, [LOCAL_KEY, JSON.stringify(save)] as const);

// The smallest phone, held upright; and few pixels to draw.
test.use({ viewport: { width: 360, height: 560 } });

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const mass = (page: Page) => page.locator('.dfui-mass-text');

async function expectSolarWind(page: Page, level: number): Promise<void> {
  await page.locator('.dfui-upgrade-hit').click();
  const card = page.locator('.dfui-card').filter({ has: page.getByText('Solar Wind', { exact: true }) });
  await expect(card.locator('.dfui-card-level')).toHaveText(`Level ${level}`, { timeout: 10_000 });
}

test('less movement, a save code, starting over, Return, and one step back', async ({ page }) => {
  test.slow(); // the page opens four times
  await seed(page, universe(3));
  await page.goto('/');
  await expect(mass(page)).toBeVisible({ timeout: 15_000 });

  await button(page, 'Settings').click();
  // The build can lose this (settings.css), and the text would stand on the bare scene.
  expect(await page.getByRole('dialog').evaluate((panel) => getComputedStyle(panel).backdropFilter)).toContain('blur');
  await page.getByRole('radio', { name: 'On', exact: true }).check();
  const menuMoves = () => page.locator('.dfui-menu').evaluate((menu) => getComputedStyle(menu).transitionDuration);
  expect(await menuMoves()).toBe('0s');

  await button(page, 'Copy a code').click();
  await expect(page.getByRole('status')).toHaveText(/^Copied/);
  const code = await page.getByRole('textbox', { name: 'Save code' }).inputValue();

  // A hurried hand gets as far as the question and no further, also after tapping beside it.
  await page.evaluate(async () => {
    for (let i = 0; i <= 20; i++) {
      const startOver = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Start over')!;
      (i % 20 ? document.querySelector('dialog h2') as HTMLElement : startOver).click();
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  });
  await expect(button(page, 'Keep this universe')).toBeVisible();
  await button(page, 'Start over').click(); // Playwright waits until it is enabled

  await expect(button(page, 'Begin')).toBeVisible({ timeout: 20_000 });
  await button(page, 'Return').click();
  const box = page.getByRole('textbox', { name: 'Save code' });
  await box.fill(code.slice(0, 200));
  await button(page, 'Bring it back').first().click();
  await expect(page.getByText(/^Part of this code is missing/)).toBeVisible();
  // Another universe, from a code made two hours ago. Nothing has begun here, so it comes at once.
  const other = universe(7, 2);
  await box.fill(await writeSaveCode(other));
  await button(page, 'Bring it back').first().click();

  // Its two hours count, less movement still holds, and the first one is still put aside.
  await expect(mass(page)).toBeVisible({ timeout: 20_000 });
  await expect.poll(async () => parseFloat((await mass(page).textContent())!), { timeout: 10_000 }).toBeGreaterThan(other.game.mass + 1);
  expect(await menuMoves()).toBe('0s');
  await expectSolarWind(page, 7);
  await button(page, 'Settings').click();
  await button(page, 'Bring it back').click();
  await expect(page.getByRole('heading', { name: 'Bring this universe back?' })).toBeVisible();
  await button(page, 'Bring it back').click();
  await expect(page.getByRole('dialog')).toHaveCount(0, { timeout: 20_000 });
  await expect(mass(page)).toBeVisible({ timeout: 20_000 });
  await expectSolarWind(page, 3);
});

test("a newer version's save is not replaced by a code", async ({ page }) => {
  const theirs = { ...universe(5), version: 6 };
  await seed(page, theirs);
  await page.goto('/');
  await button(page, 'Return').click();
  await page.getByRole('textbox', { name: 'Save code' }).fill(await writeSaveCode(universe(7)));
  await button(page, 'Bring it back').click();
  await expect(page.getByText(/universe from a newer version of the game/)).toBeVisible();
  expect(await page.evaluate((key) => window.localStorage.getItem(key), LOCAL_KEY)).toBe(JSON.stringify(theirs));
});
