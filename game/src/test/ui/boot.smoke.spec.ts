// src/test/ui/boot.smoke.spec.ts — the end-to-end UI smoke (scaffold §7 G7).
//
// Eight tests against the REAL PRODUCTION BUNDLE (Playwright's webServer runs
// `vite preview` over dist/).
//
// A fresh universe shows the title; Begin reveals the game.
//
// A saved universe skips the title and lands straight in the game (the
// return-straight-in rule), then the whole player loop runs:
//   1. boot → T1 game chrome is visible, no title
//   2. a tap on the scene raises the mass readout
//   3. opening the upgrade menu and buying an affordable card increments its
//      level (0 → 1) and drops mass, and the narrator speaks of it
//   4. reload restores the owned level (exercises G3 persistence), and the line that
//      was cut short
//   5. the Consolidate gate fires a T1 → T2 tier transition, with its own line
//
// In a run of quick taps, those that land on Consolidate go through it to the scene.
//
// No number is shown before the engine has said what it is, however late that is.
//
// Everything on the screen dims when nobody touches it, and the first tap brings it back,
// but does not consolidate.
//
// The scene goes on taking taps beside the open menu, a finished card shrinks to one row,
// and the keyboard closes the menu.
//
// A purchase outlives a page that is thrown away, and an older tab goes on from it.
// A save it cannot read it leaves alone, and keeps its own universe on screen.
//
// A newer version's save is still there after this one was opened and played.
//
// DETERMINISM: the prod build has NO dev tools (tree-shaken), so we cannot use
// TIME_SKIP / tier-skip to reach the consolidation gate. Instead we SEED a v5
// localStorage save (test-only) whose engine state is at T1 with consolidation
// ALREADY at threshold (so the Consolidate affordance is present right after
// boot) and ample mass (so several upgrade cards are affordable for the buy
// step). The schemaSig is computed with the engine's real computeSchemaSig over
// the real UPGRADES, so deserializeState accepts the save. savedAt is stamped at
// injection time so the boot offline-accrual window is ~0 — no dependence on
// real elapsed/calendar time.
//
// The seed is written via addInitScript (runs before page scripts on every
// navigation, including reload) but GUARDED: it only writes when no save exists
// yet. So the first navigation seeds; the in-test purchase saves over it;
// the reload then restores the REAL purchased state rather than re-seeding.

import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { computeSchemaSig, UPGRADES } from '../../engine';
import type { SavePayloadV5, EngineState } from '../../engine';

const LOCAL_KEY = 'dark-filaments:save:v1';

// A buyable T1 stackable we assert level 0 → 1 on. Solar Wind is the cheapest T1
// upgrade (initCost 0.012) and starts at level 0 in the seed.
const BUY_UPGRADE = 'Solar Wind';

// Build a fresh T1 levels map (every upgrade at 0) so the seed is a clean
// just-started-T1 universe — except consolidation, which we force to threshold.
function freshLevels(): Record<string, number> {
  const levels: Record<string, number> = {};
  for (const u of UPGRADES) levels[u.name] = 0;
  return levels;
}

// The seeded engine state: T1, consolidation already at the 1.0 gate, plenty of
// mass for the buy step. Everything else is a vanilla fresh-universe shape.
function seedGameState(): EngineState {
  return {
    // Small mass on purpose: below 1 M☉ fmtMass renders THREE decimals
    // (0.500 M☉), so a tap (+baseMpc 0.0012) and a Solar Wind buy (−0.012) move
    // the DISPLAYED value across rounding boundaries — at mass=50 the one-decimal
    // format would swallow those sub-unit deltas and the assertions would be
    // blind. 0.5 still affords every cheap T1 card (Solar Wind initCost 0.012).
    mass: 0.5,
    consolidation: 1.0,            // == T1 threshold → Consolidate ready on boot
    currentTier: 1,
    levels: freshLevels(),
    carry: { allMps: 1.0, allMpc: 1.0, allAps: 1.0, carryMps: 0, carryMpc: 0, carryAps: 0 },
    consolidationThreshold: 1.0,   // T1 gate
    consolidationHitMs: 0,
    totalClicks: 0,
    sessionStart: 0,               // overwritten by savedAt at injection
    totalPausedMs: 0,
    massGainedClicks: 0,
    massGainedPassive: 0,
    massGainedAuto: 0,
    tickCount: 0,
    tierSnapshots: [{
      tier: 1, startMs: 0, thresholdHitMs: 0, endMs: null,
      levelsAtEnd: null, massAtEnd: null, consolidationHitMs: 0,
    }],
  };
}

function seedPayload(savedAt: number): SavePayloadV5 {
  const game = seedGameState();
  game.sessionStart = savedAt;
  return {
    version: 5,
    savedAt,
    schemaSig: computeSchemaSig(UPGRADES),
    game,
    meta: { appBuild: 'smoke-seed', lastTier: 1 },
  };
}

// Seed the save before any page script runs — but only if none exists, so what the
// game saves survives a reload (re-seeding would wipe it).
async function seedSave(target: Page | BrowserContext): Promise<void> {
  await target.addInitScript(
    ({ key, value }) => {
      if (!window.localStorage.getItem(key)) {
        window.localStorage.setItem(key, value);
      }
    },
    { key: LOCAL_KEY, value: JSON.stringify(seedPayload(Date.now())) },
  );
}

// A headless browser never hides a tab by itself.
async function setVisibility(page: Page, state: 'hidden' | 'visible'): Promise<void> {
  await page.evaluate((v) => {
    Object.defineProperty(document, 'visibilityState', { get: () => v, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  }, state);
}

// Read the mass readout text (the large serif counter) as a comparable number.
async function readMass(page: Page): Promise<number> {
  const txt = (await page.locator('.dfui-mass-text').first().textContent()) ?? '';
  // fmtMass output may carry unit suffixes / separators; strip non-numeric/non-dot.
  const cleaned = txt.replace(/[^0-9.]/g, '');
  return cleaned ? parseFloat(cleaned) : 0;
}

// The upgrade card with exactly this name. Matching the whole card's text is not
// enough: other cards' descriptions mention "the solar wind" too.
function cardNamed(page: Page, name: string) {
  return page
    .locator('.dfui-card')
    .filter({ has: page.locator('.dfui-card-name').getByText(name, { exact: true }) });
}

test('the first numbers one sees are the right ones, also if the engine comes late', async ({ page }) => {
  await seedSave(page);
  await page.route('**/engine.worker*', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await route.continue();
  });
  await page.addInitScript(() => {
    const seen: string[] = [];
    Object.assign(window, { seen });
    const look = () => {
      const fill = document.querySelector('.dfui-consolidation-fill');
      const now = [...document.querySelectorAll('.dfui-mass-text, .dfui-causal-text')].map((e) => e.textContent);
      if (now.length > 0) seen.push([...now, fill ? 'line' : 'no line'].join(' | '));
    };
    new MutationObserver(look).observe(document, { childList: true, characterData: true, subtree: true });
  });
  await page.goto('/');
  await expect(page.locator('.dfui-causal-text')).toBeVisible({ timeout: 15_000 });
  const [first] = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
  expect(first).toBe('0.500 M☉ | 8,419,302,776,043 | line');
});

test('a fresh universe opens on the title, where taps earn nothing, and Begin reveals the game', async ({ page }) => {
  await page.goto('/');
  const beginBtn = page.getByRole('button', { name: 'Begin' });
  await expect(beginBtn).toBeVisible({ timeout: 15_000 });
  for (let i = 0; i < 3; i++) await page.mouse.click(40, 40);
  await beginBtn.click();
  await expect(page.locator('.dfui-mass-text').first()).toHaveText(/^0\.000 /, { timeout: 15_000 });
  await expect(beginBtn).toHaveCount(0);
});

test('a saved universe: boot → tap → buy → reload → consolidate (T1 → T2)', async ({ page }) => {
  await seedSave(page);

  // ---- 1. boot → straight into T1 chrome ----------------------------------
  await page.goto('/');

  // The game chrome surfaces (mass readout + the unlabeled causal number).
  const massText = page.locator('.dfui-mass-text').first();
  await expect(massText).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('button', { name: 'Begin' })).toHaveCount(0);
  // The unlabeled static 13-digit number is present (Act-1 literal constant).
  await expect(page.locator('.dfui-causal-text')).toContainText('8,419,302,776,043');

  // ---- 2. a tap raises mass ----------------------------------------------
  const massBefore = await readMass(page);
  // Tap the scene (center of viewport, away from chrome corners). CosmicCanvas
  // owns the tap → optimistic reflect + CLICK; mass rises by mpc. 30 taps at
  // baseMpc 0.0012 ≈ +0.036 M☉ — many display units (0.001 each) at the 0.5
  // range, so the rise is unambiguous even if a tap or two miss.
  const vp = page.viewportSize() ?? { width: 1280, height: 720 };
  for (let i = 0; i < 30; i++) {
    await page.mouse.click(vp.width / 2, vp.height / 2);
  }
  await expect
    .poll(async () => readMass(page), { timeout: 10_000, message: 'mass should rise after taps' })
    .toBeGreaterThan(massBefore);

  // ---- 3. a purchase increments a level (0 → 1) and spends mass ----------
  // Quick taps on Upgrades open the menu, and buy nothing as a card rises under them.
  // The taps carry their own times, 100 ms apart, so a slow machine cannot spread them out.
  const label = (await page.locator('.dfui-upgrade-hit').boundingBox())!;
  await page.evaluate(
    async ([x, y]) => {
      const start = performance.now();
      for (let i = 0; i < 6; i++) {
        const tap = new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX: x, clientY: y });
        Object.defineProperty(tap, 'timeStamp', { value: start + i * 100 });
        document.elementFromPoint(x, y)?.dispatchEvent(tap);
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    },
    [label.x + 20, label.y + 20] as const,
  );
  const card = cardNamed(page, BUY_UPGRADE);
  await expect(card).toBeVisible({ timeout: 10_000 });
  // Pre-buy: every level reads 0.
  await page.waitForTimeout(600); // a purchase would show by now, and the menu takes taps again
  await expect(page.locator('.dfui-card-level')).toHaveText(Array(7).fill('Level 0'));

  const massBeforeBuy = await readMass(page);
  await card.click();

  // Post-buy: level reads 1 — the AUTHORITATIVE proof of purchase (the worker
  // validated cost, decremented mass, incremented the level, and the snapshot
  // reconciled it). This is the load-bearing purchase assertion.
  await expect(card.locator('.dfui-card-level')).toHaveText('Level 1', { timeout: 10_000 });
  // The narrator speaks of it at once, with the menu open.
  const narrator = page.locator('[aria-live]');
  await expect(narrator).toContainText('A wind blows from us');

  // Mass spend: the displayed counter must NOT rise after the buy. We do not tap
  // post-buy, and Solar Wind L1 passive income (mps 0.00013/s) is far below the
  // 0.001 display precision over the wait, so the value drops or holds.
  await page.waitForTimeout(1500);
  expect(await readMass(page)).toBeLessThanOrEqual(massBeforeBuy);

  // ---- 4. reload restores the owned level --------------------------------
  // A purchase is saved at once, not at the next autosave (10 s).
  await expect
    .poll(
      async () =>
        page.evaluate((key) => {
          const raw = window.localStorage.getItem(key);
          if (!raw) return -1;
          try {
            const parsed = JSON.parse(raw) as { game?: { levels?: Record<string, number> } };
            return parsed.game?.levels?.['Solar Wind'] ?? -1;
          } catch {
            return -1;
          }
        }, LOCAL_KEY),
      { timeout: 2_000, message: 'the purchase (Solar Wind level 1) should be saved already' },
    )
    .toBe(1);

  await page.reload();
  await expect(page.locator('.dfui-mass-text').first()).toBeVisible({ timeout: 15_000 });

  // Re-open the menu → the owned level persisted (1, not reset to 0).
  await page.locator('.dfui-upgrade-hit').click();
  const cardAfter = cardNamed(page, BUY_UPGRADE);
  await expect(cardAfter.locator('.dfui-card-level')).toHaveText('Level 1', { timeout: 10_000 });
  // The line was cut short, so it comes again.
  await expect(narrator).toContainText('A wind blows from us', { timeout: 10_000 });

  // ---- 5. a forced consolidation fires a T1 → T2 tier transition ---------
  // The seed put consolidation at threshold, so the Consolidate affordance is
  // present. (Buying Solar Wind adds 0 consolidation, so the gate stays open.)
  const consolidateBtn = page.locator('.dfui-consolidate-btn');
  await expect(consolidateBtn).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(600); // it takes no taps while the menu moves
  await expect(page.locator('.dfui-consolidate-note')).toBeVisible();
  // The line on screen fades where it stands, though the menu closes beside it.
  await page.evaluate(() => {
    const places = ((window as unknown as { places: string[] }).places = []) as string[];
    const line = document.querySelector('.dfui-line:not(.dfui-ruler)');
    const look = () => {
      if (!line?.isConnected) return;
      const { x, y } = line.getBoundingClientRect();
      places.push(`${Math.round(x)} ${Math.round(y)}`);
      requestAnimationFrame(look);
    };
    look();
  });
  await consolidateBtn.click();
  // The move to the next tier has the whole window.
  await expect(page.locator('.dfui-upgrade-hit')).toHaveAttribute('aria-expanded', 'false');
  // The progress line keeps what was on it: T1's share of the way through T2.
  await expect(page.locator('.dfui-consolidation-fill')).toHaveAttribute('style', /width: 28\.57/, { timeout: 10_000 });

  // Its line does not wait for the one on screen.
  await expect(narrator).toContainText('There are others.', { timeout: 5_000 });
  expect(await page.evaluate(() => new Set((window as unknown as { places: string[] }).places).size)).toBeLessThanOrEqual(1);

  // After the tier-up the engine advances to T2. The clearest engine-truth
  // assertion available to the smoke is the T2 upgrade slate: re-open the menu
  // and assert a T2-only upgrade card appears (Stellar Kinematics is the first
  // T2 stackable; it never exists in the T1 slate). Its presence proves the
  // worker recomposed carry and switched the active tier to 2.
  await page.locator('.dfui-upgrade-hit').click();
  await expect(cardNamed(page, 'Stellar Kinematics')).toBeVisible({ timeout: 15_000 });
});

test('a hurried tap goes through Consolidate to the scene', async ({ page }) => {
  await seedSave(page);
  await page.goto('/');
  await expect(page.locator('.dfui-consolidate-btn')).toHaveClass(/dfui-takes-taps/, { timeout: 15_000 });
  // One tap on the scene, then eight on the button, 100 ms apart by the page's own clock:
  // which of them would the button have taken?
  const taken = await page.evaluate(async () => {
    const { left, top, width, height } = document.querySelector('.dfui-consolidate-btn')!.getBoundingClientRect();
    const [x, y] = [left + width / 2, top + height / 2];
    const taps: boolean[] = [];
    for (let i = 0; i < 9; i++) {
      const at = document.elementFromPoint(x, i === 0 ? y - 150 : y)!;
      taps.push(!!at.closest('.dfui-consolidate-btn'));
      for (const type of ['pointerdown', 'pointerup']) at.dispatchEvent(new PointerEvent(type, { bubbles: true }));
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    return taps;
  });
  expect(taken).toEqual(Array(9).fill(false));
  // After a pause the first one counts.
  await page.locator('.dfui-consolidate-btn').click();
  await expect(page.locator('.dfui-consolidate-btn')).toHaveCount(0, { timeout: 10_000 });
});

test('half a minute without a touch dims the screen, but not the open menu', async ({ page }) => {
  await seedSave(page);
  await page.clock.install();
  await page.goto('/');
  const mass = page.locator('.dfui-mass-text').first();
  const consolidate = page.locator('.dfui-consolidate-btn');
  await expect(consolidate).toBeVisible({ timeout: 15_000 });

  // Not before the first tap of a new universe.
  await page.clock.fastForward(31_000);
  await page.waitForTimeout(500);
  await expect(mass).toHaveCSS('opacity', '1');
  await page.mouse.click(200, 200);
  await page.clock.fastForward(31_000);
  await expect(mass).toHaveCSS('opacity', '0.14', { timeout: 15_000 });
  await expect(consolidate).toHaveCSS('color', 'rgba(255, 232, 200, 0.6)');

  // The tap that wakes it does not consolidate: the line that says what is lost was dim.
  const button = (await consolidate.boundingBox())!;
  await page.mouse.click(button.x + button.width / 2, button.y + button.height / 2);
  await expect(mass).toHaveCSS('opacity', '1');
  await page.waitForTimeout(500);
  await expect(consolidate).toBeVisible();

  // Any other button still does what it was tapped for.
  await page.clock.fastForward(31_000);
  await expect(mass).toHaveCSS('opacity', '0.14', { timeout: 15_000 });
  await page.locator('.dfui-upgrade-hit').click();
  await expect(page.locator('.dfui-upgrade-hit')).toHaveAttribute('aria-expanded', 'true');
  await expect(mass).toHaveCSS('opacity', '1');

  await page.clock.fastForward(31_000);
  await page.waitForTimeout(500);
  await expect(mass).toHaveCSS('opacity', '1');
});

test('beside the open menu the scene takes taps, a finished card shrinks, and Escape closes it', async ({ page }) => {
  await seedSave(page);
  await page.goto('/');
  await expect(page.locator('.dfui-mass-text').first()).toBeVisible({ timeout: 15_000 });
  const upgrades = page.locator('.dfui-upgrade-hit');
  // Nothing has been bought yet, and most of it is within reach.
  await expect(upgrades).toHaveClass(/dfui-something-new/);
  await upgrades.click();
  await expect(page.getByRole('heading', { name: 'Solar System' })).toBeVisible();

  const massBefore = await readMass(page);
  for (let i = 0; i < 20; i++) await page.mouse.click(120, 200);
  await expect.poll(async () => readMass(page), { timeout: 10_000 }).toBeGreaterThan(massBefore);
  await expect(upgrades).toHaveAttribute('aria-expanded', 'true');

  const card = cardNamed(page, 'Orbital Resonance'); // bought once
  // Before the purchase: a busy machine may look again only when it has shrunk.
  const whole = (await card.boundingBox())!.height;
  await card.click();
  await expect(card.locator('.dfui-card-cost')).toHaveText('Owned', { timeout: 10_000 });
  await expect(card).toHaveClass(/dfui-small/, { timeout: 10_000 });
  await expect(card.locator('.dfui-card-desc')).toBeHidden();
  expect((await card.boundingBox())!.height).toBeLessThan(whole * 0.7);

  await page.keyboard.press('Escape');
  await expect(upgrades).toHaveAttribute('aria-expanded', 'false');
  await expect(upgrades).toBeFocused();
  await expect(card).toBeHidden();
});

test('a purchase outlives a page thrown away, and an older tab goes on from it', async ({ context }) => {
  await seedSave(context);
  const level = (page: Page) => cardNamed(page, BUY_UPGRADE).locator('.dfui-card-level');

  const older = await context.newPage();
  await older.goto('/');
  await expect(older.locator('.dfui-mass-text').first()).toBeVisible({ timeout: 15_000 });
  await setVisibility(older, 'hidden');

  const newer = await context.newPage();
  await newer.goto('/');
  await newer.locator('.dfui-upgrade-hit').click();
  await cardNamed(newer, BUY_UPGRADE).click();
  await expect(level(newer)).toHaveText('Level 1', { timeout: 10_000 });
  // Closes without an unload event, as a phone does.
  await newer.close();

  await setVisibility(older, 'visible');
  await older.locator('.dfui-upgrade-hit').click();
  await expect(level(older)).toHaveText('Level 1', { timeout: 10_000 });

  // A newer version of the game has been played in another tab meanwhile.
  await setVisibility(older, 'hidden');
  await older.waitForTimeout(500);
  await older.evaluate((key) => {
    const save = JSON.parse(window.localStorage.getItem(key)!) as SavePayloadV5;
    window.localStorage.setItem(key, JSON.stringify({ ...save, version: 6, savedAt: Date.now() }));
  }, LOCAL_KEY);
  await setVisibility(older, 'visible');
  await cardNamed(older, BUY_UPGRADE).click();
  await expect(level(older)).toHaveText('Level 2', { timeout: 10_000 });
  await older.waitForTimeout(500);
  const kept = await older.evaluate((key) => window.localStorage.getItem(key), LOCAL_KEY);
  expect(JSON.parse(kept!)).toMatchObject({ version: 6 });
});

test("a newer version's save survives a visit from this one", async ({ page }) => {
  const theirs = JSON.stringify({ ...seedPayload(Date.now()), version: 6 });
  await page.addInitScript(([key, value]) => window.localStorage.setItem(key, value), [LOCAL_KEY, theirs]);
  await page.goto('/');
  await page.getByRole('button', { name: /begin/i }).click();
  await expect(page.locator('.dfui-mass-text').first()).toBeVisible({ timeout: 15_000 });
  // Enough for the first Solar Wind; a purchase is saved at once.
  for (let i = 0; i < 12; i++) await page.mouse.click(200, 200);
  await page.locator('.dfui-upgrade-hit').click();
  await cardNamed(page, BUY_UPGRADE).click();
  await expect(cardNamed(page, BUY_UPGRADE).locator('.dfui-card-level')).toHaveText('Level 1', { timeout: 10_000 });
  await page.waitForTimeout(500);
  expect(await page.evaluate((key) => window.localStorage.getItem(key), LOCAL_KEY)).toBe(theirs);
});
