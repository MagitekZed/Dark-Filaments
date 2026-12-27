// src/test/ui/rates.spec.ts — the two numbers under the mass, against the built game: mass per second is
// all that comes by itself, rises at a tap and sinks back. What it is worked out from: engine/hand_pace.test.ts.

import { test, expect, type Page } from '@playwright/test';
import { serializeState } from '../../engine/save';
import { inT6, MUCH6 } from '../engine/t6Arrivals';

// The narrowest phone.
test.use({ viewport: { width: 320, height: 568 } });

async function open(page: Page, tier: number) {
  const save = { ...serializeState(inT6(MUCH6, tier)), savedAt: Date.now() };
  await page.addInitScript((value) => window.localStorage.setItem('dark-filaments:save:v1', value), JSON.stringify(save));
  await page.goto('/');
  const row = page.locator('.dfui-stats');
  await expect(row).toBeVisible({ timeout: 15_000 });
  return row;
}

test('mass per second rises at a tap and sinks back to what comes by itself', async ({ page }) => {
  const row = await open(page, 5), rest = '228.72 million M☉/s';
  await expect(row).toHaveText(`${rest}·327,315 M☉/tap`);
  // Everything it says, also where this test is slower than the number.
  const said = await page.evaluateHandle(() => {
    const said: string[] = [], number = document.querySelector('.dfui-per-second')!;
    new MutationObserver(() => said.push(number.textContent)).observe(number, { childList: true, characterData: true, subtree: true });
    return said;
  });
  await page.mouse.click(160, 300);
  await expect.poll(async () => (await said.jsonValue()).at(-1), { timeout: 15_000 }).toBe(rest);
  const all = await said.jsonValue();
  expect(all[0]).toBe('229.05 million M☉/s');
  expect(all).toEqual([...all].sort().reverse());
  await expect(row).toHaveText(`${rest}·327,315 M☉/tap`);
});

test('it stays clear of the settings wheel', async ({ page }) => {
  const row = await open(page, 6);
  const { x, y, width } = (await row.boundingBox())!, wheel = (await page.locator('.dfui-settings svg').boundingBox())!;
  expect(x + width).toBeLessThan(320 - 18);
  expect(y).toBeGreaterThan(wheel.y + wheel.height);
});
