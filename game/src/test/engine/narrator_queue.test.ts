// Which purchases the narrator speaks for, and with which line.
import { describe, it, expect } from 'vitest';
import { UPGRADES } from '../../engine/data';
import { lineForPurchase } from '../../ui/narratorQueue';

const get = (name: string) => UPGRADES.find((u) => u.name === name)!;
const say = (name: string, level: number, levels: Record<string, number> = {}) =>
  lineForPurchase(get(name), { name, tier: get(name).tier ?? 1, level }, { [name]: level, ...levels });

describe('lineForPurchase', () => {
  it('speaks on the first purchase and stays silent after it', () => {
    expect(say('Solar Wind', 1)).toBe(get('Solar Wind').desc);
    expect(say('Solar Wind', 6)).toBe('');
  });

  it('gives each Galactic Bulge level its own line', () => {
    const lines = [1, 2, 3, 4, 5, 6, 7].map((l) => say('Galactic Bulge', l));
    expect(lines).toEqual(get('Galactic Bulge').descByLevel);
    expect(new Set(lines).size).toBe(7);
  });

  it('uses the variant line once its provider is owned', () => {
    const [variant] = get('HII Region').synergyVariants!;
    expect(say('HII Region', 1)).toBe(get('HII Region').desc);
    expect(say('HII Region', 1, { [variant.provider]: 3 })).toBe(variant.text);
  });

  it('has a line for every upgrade in T1-T5', () => {
    const silent = UPGRADES.filter((u) => !say(u.name, 1)).map((u) => u.name);
    expect(silent).toEqual([]);
  });

  it('never uses an exclamation point or addresses the player', () => {
    const all = UPGRADES.flatMap((u) => [u.desc, ...(u.descByLevel ?? []), ...(u.synergyVariants ?? []).map((v) => v.text)]);
    expect(all.filter((t) => /!|\b(you|your)\b/i.test(t ?? ''))).toEqual([]);
  });
});
