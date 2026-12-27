// src/test/ui/rates.spec.ts — the two numbers under the mass, against the built game: mass per second is
// all that comes by itself, rises at a tap and sinks back. What it is worked out from: engine/hand_pace.test.ts.

import { test, expect, type Page } from '@playwright/test';
import { DEFAULT_PARAMS } from '../../engine/data';
import { serializeState } from '../../engine/save';
import { fmtRate } from '../../ui/format';
import { activeUpgradesFor, computeLiveRates } from '../../workers/engineCore';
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
  const { mps, mpc, aps, hand } = computeLiveRates(inT6(MUCH6, 5), activeUpgradesFor(5), DEFAULT_PARAMS);
  const floor = mps + aps * mpc, rest = fmtRate(floor, 's'), both = `${rest}·${fmtRate(mpc + hand, 'tap')}`;
  const row = await open(page, 5);
  await expect(row).toHaveText(both);
  // Everything it says, also where this test is slower than the number.
  const said = await page.evaluateHandle(() => {
    const said: string[] = [], number = document.querySelector('.dfui-per-second')!;
    new MutationObserver(() => said.push(number.textContent)).observe(number, { childList: true, characterData: true, subtree: true });
    return said;
  });
  await page.mouse.click(160, 300);
  await expect.poll(async () => (await said.jsonValue()).at(-1), { timeout: 15_000 }).toBe(rest);
  const all = await said.jsonValue();
  expect(all[0]).toBe(fmtRate(floor + mpc + hand, 's'));
  expect(all).toEqual([...all].sort().reverse());
  await expect(row).toHaveText(both);
});

test('it stays clear of the settings wheel', async ({ page }) => {
  const row = await open(page, 6);
  const { x, y, width } = (await row.boundingBox())!, wheel = (await page.locator('.dfui-settings svg').boundingBox())!;
  expect(x + width).toBeLessThan(320 - 18);
  expect(y).toBeGreaterThan(wheel.y + wheel.height);
});
