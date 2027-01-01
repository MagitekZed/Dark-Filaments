// src/test/engine/ground_moments.test.ts — how one tells that a great moment has come at which a passage out of the owner's finished pieces
// is heard, and which one is fetched ahead (sound/ground/moments.ts).

import { describe, expect, it } from 'vitest';
import { momentAfter, momentOf, PASSAGES, wantedSoon, type Seen } from '../../sound/ground/moments';
import { PIECES } from '../../sound/ground/harmony';

const at = (currentTier: number, more: Partial<Seen> = {}): Seen => ({ sessionStart: 1, currentTier, mass: 5, levels: {}, affordable: [], consolidationReady: false, recentTierUp: null, ...more });
const NEW = at(1, { mass: 0 });
/** By a tier-up, in the snapshot that tells of it. */
const upTo = (tier: number, more: Partial<Seen> = {}) => at(tier, { recentTierUp: { fromTier: tier - 1, toTier: tier }, ...more });

describe('a great moment', () => {
  it.each<[string, Seen | null, Seen, ReturnType<typeof momentOf>]>([
    ['the first touch of a universe', null, NEW, 'T1'],
    ['the first touch of a later visit in T1', null, at(1), null],
    ['also if all of the mass has just been spent', null, at(1, { mass: 0, levels: { Hydrogen: 1 } }), null],
    ['also if nothing has been bought, but something gathered', null, at(1, { mass: 0.5, levels: { Hydrogen: 0 } }), null],
    ['the first touch of a visit in T4', null, at(4), null],
    ['the first tap has given mass', NEW, at(1), null],
    ['to T2', at(1), upTo(2), 'T2'],
    ['to T3', at(2), upTo(3), 'T3'],
    ['to T4', at(3), upTo(4), 'T4'],
    ['to T5', at(4), upTo(5), 'T5'],
    ['to T6: its move comes first', at(5), upTo(6), null],
    ['nothing has happened', at(3), at(3), null],
    ['and nothing since the tier-up', upTo(3), at(3), null],
    ['a jump in the dev panel over more than one tier', at(2), at(4), null],
    ['one tier further without a tier-up: a jump to just before something, or another tab has played on', at(2), at(3), null],
    ['and back', at(3), at(2), null],
    ['another universe, one tier further', at(2), upTo(3, { sessionStart: 2 }), null],
  ])('%s', (_, before, now, moment) => expect(momentOf(before, now)).toBe(moment));

  it('the first touch counts as it was then, if the sound has come later: but only for the same universe, and if nothing has been bought since', () => {
    expect(momentOf(null, at(1), NEW)).toBe('T1');
    for (const now of [at(1, { sessionStart: 2 }), at(1, { levels: { Hydrogen: 1 } }), at(2)]) expect(momentOf(null, now, NEW)).toBeNull();
    expect(momentOf(null, at(1), at(1, { mass: 0.1 }))).toBeNull();
  });

  it('comes with the end of each move of T6, but not if that was cut off', () => {
    expect([momentAfter('arrival', false), momentAfter('crossing', false)]).toEqual(['T6', 'Andromeda']);
    expect([momentAfter('arrival', true), momentAfter('crossing', true)]).toEqual([null, null]);
  });

  it('has its passage ahead', () => {
    const ready = { consolidationReady: true };
    // Nothing is fetched before the first touch, and after it that passage is not needed any more.
    expect(wantedSoon(NEW, null, null)).toBeNull();
    expect([1, 2, 3, 4, 5, 6].map((tier) => wantedSoon(at(tier), null, null))).toEqual([null, null, null, null, null, null]);
    expect([1, 2, 3, 4, 5, 6].map((tier) => wantedSoon(at(tier, ready), null, null))).toEqual(['T2', 'T3', 'T4', 'T5', 'T6', null]);
    expect(wantedSoon(at(6, { affordable: ['Andromeda'] }), null, null)).toBe('Andromeda');
    expect(wantedSoon(at(6, { affordable: ['Andromeda'], levels: { Andromeda: 1 } }), null, null)).toBeNull();
    expect([wantedSoon(at(6), 'arrival', null), wantedSoon(at(6), 'crossing', null)]).toEqual(['T6', 'Andromeda']);
  });

  it('keeps the two of T6 until their moves have come, and no other: a jump may have gone past it', () => {
    expect([wantedSoon(upTo(6), null, 'T6'), wantedSoon(at(6), null, 'Andromeda'), wantedSoon(at(6, { levels: { Andromeda: 1 } }), null, 'Andromeda')]).toEqual(['T6', 'Andromeda', 'Andromeda']);
    expect([wantedSoon(at(5), null, 'T5'), wantedSoon(at(1), null, 'T5'), wantedSoon(at(1), null, 'T6')]).toEqual([null, null, null]);
  });

  it('finds a door within half a second of where its passage is to begin and to end', () => {
    for (const { piece, from, to } of Object.values(PASSAGES)) {
      const { ins, outs } = PIECES[piece], near = (doors: typeof ins, goal: number) => Math.min(...doors.map(([door]) => Math.abs(door - goal)));
      expect(near(ins, from)).toBeLessThanOrEqual(0.5);
      expect(near(outs, to)).toBeLessThanOrEqual(0.5);
    }
  });
});
