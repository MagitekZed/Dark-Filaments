// The save as a text to copy (store/saveCode.ts): what goes in comes back, and every text
// that is not a whole and unchanged code of this game is recognized for what it is.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UPGRADES } from '../../engine';
import { serializeState } from '../../engine/save';
import { freshEngineState, playToTier } from '../../workers/engineCore';
import { readSaveCode, writeSaveCode } from '../../store/saveCode';
import type { SavePayloadV5 } from '../../engine';

/** One universe as the engine plays it: just begun, and on arriving in T2 and T3. And as
 *  large as a save gets today: in T5, with much of everything that came before. */
const played: SavePayloadV5[] = [];
let state = freshEngineState();
for (const tier of [1, 2, 3]) {
  state = playToTier(state, tier)!.state;
  played.push(serializeState(state));
}
const levels = Object.fromEntries(UPGRADES.map((u, i) => [u.name, (u.tier ?? 1) < 5 ? Math.min(u.maxLevels, 11 + 3 * i) : 0]));
const tierSnapshots = [1, 2, 3, 4, 5].map((tier) => ({ ...state.tierSnapshots[0], tier, startMs: tier * 7654000, massAtEnd: Math.E ** (5 * tier), levelsAtEnd: levels }));
played.push(serializeState({ ...state, currentTier: 5, mass: Math.PI * 1e12, levels, tierSnapshots }));
const last = played.at(-1)!;
/** Any save as a code, also one the game would not write. */
const codeOf = (change: Record<string, unknown>) => writeSaveCode({ ...last, ...change } as SavePayloadV5);

afterEach(() => vi.unstubAllGlobals());

describe('a save code', () => {
  it('brings back the universe exactly as it was, with the time it was saved', async () => {
    for (const save of played) expect(await readSaveCode(await writeSaveCode(save))).toEqual(JSON.parse(JSON.stringify(save)));
  });

  it('is short: under 1,700 characters in T5, and made only of what survives a message', async () => {
    for (const save of played) {
      const code = await writeSaveCode(save);
      expect(code).toMatch(/^DF5\.\d+\.[A-Za-z0-9+/]+\.[0-9a-f]{8}$/);
      expect(code.length).toBeLessThan(1700);
    }
  });

  it('is the same thing in browsers that compress and in those that need help with it', async () => {
    const code = await writeSaveCode(last);
    vi.stubGlobal('CompressionStream', undefined);
    vi.stubGlobal('DecompressionStream', undefined);
    const helped = await writeSaveCode(last);
    expect(await readSaveCode(code)).toEqual(await readSaveCode(helped));
    expect(helped.length).toBeLessThan(1700);
    vi.unstubAllGlobals();
    expect(await readSaveCode(helped)).toEqual(JSON.parse(JSON.stringify(last)));
  });

  it('survives what messages do to it', async () => {
    const code = await writeSaveCode(last), asItWas = await readSaveCode(code);
    const lines = code.match(/.{1,76}/g)!;
    for (const text of [`  ${code}\n`, lines.join('\r\n'), lines.map((l) => `> ${l}`).join('\n'), `"${code}"`, `My universe: ${code}\n\nSent from my phone`, [...code].join('\u200B')])
      expect(await readSaveCode(text)).toEqual(asItWas);
  });
});

describe('a text that is no whole code', () => {
  it('is not a code of this game', async () => {
    for (const text of ['', '   ', 'hello', 'DF', 'DF5', 'DF5.12', 'https://example.com/save?x=5.12.', JSON.stringify(last), 'v5.1043.abcdef.12345678'])
      expect(await readSaveCode(text)).toEqual({ what: 'foreign' });
  });

  it('is cut off, wherever it ends', async () => {
    const code = await writeSaveCode(played[1]);
    const start = code.indexOf('.', 4) + 1;
    for (let here = start; here < code.length; here += 7) expect(await readSaveCode(code.slice(0, here))).toEqual({ what: 'cut', here, whole: code.length });
    expect(await readSaveCode(code.slice(0, -1))).toMatchObject({ what: 'cut' });
    // Without its beginning it cannot be told from any other text.
    expect(await readSaveCode(code.slice(3))).toEqual({ what: 'foreign' });
  });

  it('is changed, whichever character it is', async () => {
    const code = await writeSaveCode(played[1]);
    const start = code.indexOf('.', 4) + 1;
    for (let i = start; i < code.length; i++) {
      const wrong = code[i] === '7' ? '1' : '7';
      if (code[i] !== '.') expect(await readSaveCode(code.slice(0, i) + wrong + code.slice(i + 1))).toEqual({ what: 'changed' });
    }
    // Two characters swapped, one twice, one left out and another put in, all in small letters.
    const at = start + 100;
    expect(code[at]).not.toBe(code[at + 1]);
    for (const text of [code.slice(0, at) + code[at + 1] + code[at] + code.slice(at + 2), code.slice(0, at) + code[at] + code.slice(at), code.slice(0, at) + code.slice(at + 1) + 'x', code.toLowerCase()])
      expect(await readSaveCode(text)).toEqual({ what: 'changed' });
    // A version typed wrong is not taken for another version.
    expect(await readSaveCode(code.replace('DF5', 'DF6'))).toEqual({ what: 'changed' });
  });

  it('is of another version, and says which way', async () => {
    expect(await readSaveCode(await codeOf({ version: 4 }))).toEqual({ what: 'older' });
    expect(await readSaveCode(await codeOf({ version: 6 }))).toEqual({ what: 'newer' });
    // The same version, but already in a tier this game does not have yet.
    expect(await readSaveCode(await codeOf({ game: { ...last.game, currentTier: 60 } }))).toEqual({ what: 'newer' });
  });
});
