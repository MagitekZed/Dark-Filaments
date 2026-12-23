// Which purchases the narrator speaks for, and with which line.
import { describe, it, expect } from 'vitest';
import { UPGRADES } from '../../engine/data';
import { addLine, holdFor, lineForPurchase, type NarratorLine } from '../../ui/narratorQueue';

const get = (name: string) => UPGRADES.find((u) => u.name === name)!;
const say = (name: string, level: number) => lineForPurchase(get(name), { name, tier: get(name).tier ?? 1, level });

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

  it('speaks the base line, never a synergy variant', () => {
    for (const u of UPGRADES.filter((x) => x.synergyVariants?.length)) expect(say(u.name, 1)).toBe(u.desc);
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

describe('holdFor', () => {
  it('gives every line time to be read through at a calm 220 words a minute', () => {
    for (const u of UPGRADES) {
      for (const text of u.descByLevel ?? [say(u.name, 1)]) {
        expect(holdFor(text, 6000)).toBeGreaterThanOrEqual((text.split(' ').length / 220) * 60_000);
      }
    }
  });

  it('never holds a short line for less than the shortest hold', () => {
    expect(holdFor('We hold them both.', 6000)).toBe(6000);
  });
});

describe('addLine', () => {
  const line = (source: string, kind: NarratorLine['kind'], text = source): NarratorLine => ({ source, kind, text });
  const order = (...lines: NarratorLine[]) => lines.reduce<NarratorLine[]>(addLine, []).map((l) => l.text);

  it('lets named structures speak before stackables, each in the order bought', () => {
    expect(order(line('Dust', 'stackable'), line('Sgr B2', 'named'), line('HII', 'stackable'), line('Nucleus', 'named'))).toEqual([
      'Sgr B2', 'Nucleus', 'Dust', 'HII',
    ]);
  });

  it('keeps only the newest waiting line of an upgrade', () => {
    expect(order(line('Bulge', 'stackable', 'L2'), line('Dust', 'stackable'), line('Bulge', 'stackable', 'L7'))).toEqual(['Dust', 'L7']);
  });

  it('puts an arrival first, dropping stackables but not named structures', () => {
    expect(order(line('Dust', 'stackable'), line('Nucleus', 'named'), line('T5', 'arrival'))).toEqual(['T5', 'Nucleus']);
  });
});
