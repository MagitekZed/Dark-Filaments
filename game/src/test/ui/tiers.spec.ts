// src/test/ui/tiers.spec.ts — the scenes of the tiers are files of their own (scene/tiers/registry.ts). What happens
// when one does not come, against the built game: nothing is lost, nothing is said, and the page opens again only
// where that helps, and once for each tier and version.
//
// When exactly it is tried again, and when the page may open again: engine/bring.test.ts, engine/open_again.test.ts.

import { test, expect, type Page } from '@playwright/test';
import { serializeState } from '../../engine/save';
import { freshEngineState } from '../../workers/engineCore';

test.use({ viewport: { width: 360, height: 560 } });

/** T1 with its line full, and mass for a few upgrades. Returns how often the page has been opened. */
async function open(page: Page): Promise<() => number> {
  const save = serializeState({ ...freshEngineState(), mass: 0.5, consolidation: 1, totalClicks: 400 });
  await page.addInitScript(([key, value]) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, value);
  }, ['dark-filaments:save:v1', JSON.stringify(save)] as const);
  let opened = 0;
  page.on('load', () => opened++);
  await page.goto('/');
  return () => opened;
}

const mass = (page: Page) => page.locator('.dfui-mass-text');
const consolidate = (page: Page) => page.locator('.dfui-consolidate-btn');
const solarWind = (page: Page) => page.locator('.dfui-card').filter({ has: page.getByText('Solar Wind', { exact: true }) });
/** It has come up out of the black. Before the first frame the canvas has no such style yet. */
const pictureIsUp = (page: Page) => expect(page.locator('canvas')).toHaveAttribute('style', /opacity: 1;/, { timeout: 15_000 });
/** So long the list takes no taps after it has opened (PAUSE_MS in ui/UpgradeMenu.tsx), and a little longer. */
const openList = async (page: Page) => {
  await page.locator('.dfui-upgrade-hit').click();
  await page.waitForTimeout(600);
};
const show = (page: Page, state: 'hidden' | 'visible') =>
  page.evaluate((state) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
    document.dispatchEvent(new Event('visibilitychange'));
  }, state);
const leave = (page: Page) => show(page, 'hidden');
/** Notes on the page when the picture begins to go dark. `breaks`: the line does so in that moment. */
const noteTheDark = (page: Page, breaks: boolean) =>
  page.addInitScript((breaks) => {
    const goesDark = () => !!document.getElementById('root')?.getAnimations().length;
    if (breaks) Object.defineProperty(navigator, 'onLine', { get: () => !goesDark() && !document.documentElement.dataset.wentDark });
    const look = () => {
      if (goesDark()) document.documentElement.dataset.wentDark = 'yes';
      requestAnimationFrame(look);
    };
    look();
  }, breaks);

test('without the next scene the line is full and there is no button, until the device is online again', async ({ page }) => {
  // The net goes as soon as T1 is there.
  let online = true;
  await page.route(/\/$|T2Stellar/, (route) => {
    if (route.request().isNavigationRequest()) return route.continue();
    return online ? route.continue() : route.abort();
  });
  await page.route('**/T1Solar*', (route) => {
    online = false;
    return route.continue();
  });
  const opened = await open(page);
  await pictureIsUp(page);
  await page.waitForTimeout(4000);
  await expect(page.locator('.dfui-consolidation-fill')).toHaveAttribute('style', /width: 100%/);
  await expect(consolidate(page)).toHaveCount(0);

  online = true;
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(consolidate(page)).toHaveClass(/dfui-takes-taps/, { timeout: 15_000 });
  await consolidate(page).click();
  await expect(page.locator('[aria-live]')).toContainText('There are others.', { timeout: 15_000 });
  expect(opened()).toBe(1);
});

test('if a newer version has taken its place, the page opens again once nobody looks, with all that was there', async ({ page }) => {
  // The files of the version that was opened first are gone.
  let gone = true, asked = 0;
  await page.route('**/T2Stellar*', (route) => {
    asked++;
    return gone ? route.fulfill({ status: 404 }) : route.continue();
  });
  const opened = await open(page);
  await pictureIsUp(page);
  // The line is full and Consolidate waits for it, so it was not put off until the scene has come to rest.
  expect(asked).toBe(1);
  await openList(page);
  await solarWind(page).click();
  await expect(solarWind(page).locator('.dfui-card-level')).toHaveText('Level 1', { timeout: 10_000 });
  await expect(consolidate(page)).toHaveCount(0);
  // Not while somebody is there.
  expect(opened()).toBe(1);

  gone = false;
  await leave(page);
  await expect(consolidate(page)).toBeVisible({ timeout: 20_000 });
  expect(opened()).toBe(2);
  await openList(page);
  await expect(solarWind(page).locator('.dfui-card-level')).toHaveText('Level 1', { timeout: 10_000 });
});

test('if a file is lost once in one tier and once in the next, the page opens again both times', async ({ page }) => {
  for (const file of ['**/T2Stellar*', '**/T3Dwarf*']) await page.route(file, (route) => route.fulfill({ status: 503 }), { times: 1 });
  // Then the move to T2 is a short blend. Without a graphics card the whole of it takes minutes.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const opened = await open(page);
  await pictureIsUp(page);
  await leave(page);
  await expect(consolidate(page)).toHaveClass(/dfui-takes-taps/, { timeout: 20_000 });
  expect(opened()).toBe(2);
  const lost = page.waitForResponse((answer) => answer.url().includes('T3Dwarf') && answer.status() === 503, { timeout: 40_000 });
  await consolidate(page).click();
  await lost;

  const come = page.waitForResponse((answer) => answer.url().includes('T3Dwarf') && answer.ok(), { timeout: 30_000 });
  await leave(page);
  await come;
  expect(opened()).toBe(3);
});

test('if the line breaks while the picture goes dark, the game stays where it is', async ({ page }) => {
  await noteTheDark(page, true);
  await page.route('**/T1Solar*', (route) => route.fulfill({ status: 404 }));
  const opened = await open(page);
  await expect(page.locator('html')).toHaveAttribute('data-went-dark', 'yes', { timeout: 15_000 });
  await page.waitForTimeout(2500);
  expect(opened()).toBe(1);
  await expect(page.locator('#root')).toHaveCSS('opacity', '1');
  await expect(mass(page)).toBeVisible();
});

test('whoever comes back before the page has opened again finds the game as it was', async ({ page }) => {
  await noteTheDark(page, false);
  await page.route('**/T2Stellar*', (route) => route.fulfill({ status: 404 }));
  // The main file of the page that would come is slow.
  let asked = false;
  await page.route('**/assets/index-*.js', async (route) => {
    if (route.request().resourceType() !== 'fetch') return route.continue();
    asked = true;
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return route.continue();
  });
  const opened = await open(page);
  await pictureIsUp(page);
  await leave(page);
  await expect.poll(() => asked).toBe(true);
  await show(page, 'visible');
  await page.waitForTimeout(3500);
  expect(opened()).toBe(1);
  await expect(page.locator('html')).not.toHaveAttribute('data-went-dark');
});

test('without any picture the numbers and the menu work, and the page opens again only once', async ({ page }) => {
  const faults: string[] = [];
  page.on('pageerror', (e) => faults.push(e.message));
  await page.route('**/T1Solar*', (route) => route.fulfill({ status: 404 }));
  const opened = await open(page);
  await expect.poll(opened, { timeout: 15_000 }).toBe(2);
  await expect(mass(page)).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(3000);

  await openList(page);
  await solarWind(page).click();
  await expect(solarWind(page).locator('.dfui-card-level')).toHaveText('Level 1', { timeout: 10_000 });
  // The engine does not go on where no picture can follow.
  await expect(consolidate(page)).toHaveCount(0);
  await leave(page);
  await page.waitForTimeout(2500);
  expect(opened()).toBe(2);
  expect(faults).toEqual([]);
});
