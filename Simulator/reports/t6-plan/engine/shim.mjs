// A small stand-in for vitest, so that run.mjs can try the checks on a copy that has no
// node_modules. It knows only what the engine's checks use. In the game vitest runs them.

import assert from 'node:assert';

const checks = [];
const afterEachCheck = [];
const inside = [];
const named = (name, args) => { let i = 0; return name.replace(/%s/g, () => String(args[i++])); };
const list = (row) => (Array.isArray(row) ? row : [row]);

export function describe(name, body) { inside.push(name); body(); inside.pop(); }
describe.each = (rows) => (name, body) => rows.forEach((r) => describe(named(name, list(r)), () => body(...list(r))));
export function it(name, body) { checks.push({ name: [...inside, name].join(' > '), body }); }
it.each = (rows) => (name, body) => rows.forEach((r) => it(named(name, list(r)), () => body(...list(r))));
export const test = it;
export const afterEach = (f) => { afterEachCheck.push(f); };
export const beforeEach = () => { throw new Error('the stand-in has no beforeEach'); };
export const beforeAll = beforeEach;
export const afterAll = beforeEach;
export const vi = {};

const plain = (x) => JSON.parse(JSON.stringify(x ?? null));
const same = (a, b) => { try { assert.deepStrictEqual(plain(a), plain(b)); return true; } catch { return false; } };
const short = (x) => JSON.stringify(x)?.slice(0, 200);

export function expect(x) {
  const all = (not) => {
    const say = (ok, text) => { if (not ? ok : !ok) throw new Error((not ? 'not wanted: ' : '') + text); };
    return {
      toBe: (y) => say(Object.is(x, y), `${x} is not ${y}`),
      toEqual: (y) => say(same(x, y), `${short(x)} does not equal ${short(y)}`),
      toBeCloseTo: (y, digits = 2) => say(Math.abs(x - y) < 10 ** -digits / 2, `${x} is not close to ${y}`),
      toBeLessThan: (y) => say(x < y, `${x} is not below ${y}`),
      toBeGreaterThan: (y) => say(x > y, `${x} is not above ${y}`),
      toBeLessThanOrEqual: (y) => say(x <= y, `${x} is not at most ${y}`),
      toBeGreaterThanOrEqual: (y) => say(x >= y, `${x} is not at least ${y}`),
      toBeNull: () => say(x === null, `${x} is not null`),
      toBeNaN: () => say(Number.isNaN(x), `${x} is a number`),
      toBeTruthy: () => say(!!x, `${x} is not true`),
      toBeFalsy: () => say(!x, `${x} is not false`),
      toBeDefined: () => say(x !== undefined, 'is undefined'),
      toBeUndefined: () => say(x === undefined, `${x} is defined`),
      toHaveLength: (y) => say(x.length === y, `has ${x.length}, not ${y}`),
      toContain: (y) => say(x.includes(y), `${y} is not in it`),
      toMatch: (y) => say(y.test ? y.test(x) : x.includes(y), `${x} does not match`),
      toThrow: () => { let threw = false; try { x(); } catch { threw = true; } say(threw, 'did not throw'); },
    };
  };
  return Object.assign(all(false), { not: all(true) });
}

/** Runs everything and returns how many failed. */
export async function run() {
  let failed = 0;
  for (const { name, body } of checks) {
    const start = Date.now();
    try {
      await body();
      if (process.env.SAY) console.log('ok   ', name, `${Date.now() - start} ms`);
    } catch (e) {
      failed++;
      console.log('FAILS', name, '\n      ', String(e.message).slice(0, 500));
    }
    for (const f of afterEachCheck) await f();
  }
  console.log(`${checks.length - failed} pass, ${failed} fail`);
  return failed;
}
