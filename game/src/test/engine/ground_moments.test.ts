// src/test/engine/ground_moments.test.ts — how one tells that a great moment has come at which a passage out of the owner's finished pieces
// is heard, and which one is fetched ahead (sound/ground/moments.ts).

import { describe, expect, it } from 'vitest';
import { momentAfter, momentOf, PASSAGES, wantedSoon, type Seen } from '../../sound/ground/moments';
import { PIECES } from '../../sound/ground/harmony';

const at = (currentTier: number, more: Partial<Seen> = {}): Seen => ({ sessionStart: 1, currentTier, mass: 5, levels: {}, affordable: [], consolidationReady: false, ...more });
const NEW = at(1, { mass: 0 });

describe('a great moment', () => {
  it.each<[string, Seen | null, Seen, ReturnType<typeof momentOf>]>([
    ['the first touch of a universe', null, NEW, 'T1'],
    ['the first touch of a later visit in T1', null, at(1), null],
    ['also if all of the mass has just been spent', null, at(1, { mass: 0, levels: { Hydrogen: 1 } }), null],
    ['also if nothing has been bought, but something gathered', null, at(1, { mass: 0.5, levels: { Hydrogen: 0 } }), null],
    ['the first touch of a visit in T4', null, at(4), null],
    ['the first tap has given mass', NEW, at(1), null],
    ['to T2', at(1), at(2), 'T2'],
    ['to T3', at(2), at(3), 'T3'],
    ['to T4', at(3), at(4), 'T4'],
    ['to T5', at(4), at(5), 'T5'],
    ['to T6: its move comes first', at(5), at(6), null],
    ['nothing has happened', at(3), at(3), null],
    ['a jump in the dev panel over more than one tier', at(2), at(4), null],
    ['and back', at(3), at(2), null],
    ['another universe, one tier further', at(2), at(3, { sessionStart: 2 }), null],
  ])('%s', (_, before, now, moment) => expect(momentOf(before, now)).toBe(moment));

  it('comes with the end of each move of T6, but not if that was cut off', () => {
    expect([momentAfter('arrival', false), momentAfter('crossing', false)]).toEqual(['T6', 'Andromeda']);
    expect([momentAfter('arrival', true), momentAfter('crossing', true)]).toEqual([null, null]);
  });

  it('has its passage ahead', () => {
    const ready = { consolidationReady: true };
    // Nothing is fetched before the first touch, and after it that passage is not needed any more.
    expect(wantedSoon(NEW, null)).toBeNull();
    expect([1, 2, 3, 4, 5, 6].map((tier) => wantedSoon(at(tier), null))).toEqual([null, null, null, null, null, null]);
    expect([1, 2, 3, 4, 5, 6].map((tier) => wantedSoon(at(tier, ready), null))).toEqual(['T2', 'T3', 'T4', 'T5', 'T6', null]);
    expect(wantedSoon(at(6, { affordable: ['Andromeda'] }), null)).toBe('Andromeda');
    expect(wantedSoon(at(6, { affordable: ['Andromeda'], levels: { Andromeda: 1 } }), null)).toBeNull();
    expect([wantedSoon(at(6), 'arrival'), wantedSoon(at(6), 'crossing')]).toEqual(['T6', 'Andromeda']);
  });

  it('finds a door within half a second of where its passage is to begin and to end', () => {
    for (const { piece, from, to } of Object.values(PASSAGES)) {
      const { ins, outs } = PIECES[piece], near = (doors: typeof ins, goal: number) => Math.min(...doors.map(([door]) => Math.abs(door - goal)));
      expect(near(ins, from)).toBeLessThanOrEqual(0.5);
      expect(near(outs, to)).toBeLessThanOrEqual(0.5);
    }
  });
});
