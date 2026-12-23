// Which tier scenes are mounted as the engine moves.
import { describe, it, expect } from 'vitest';
import { initialLayers, settle, syncLayers, type LayerInput, type LayerState } from '../../scene/layerState';

const hasCinematic: LayerInput['hasCinematic'] = (up) => up.fromTier === 1 && up.toTier === 2;
const at = (tier: number, extra: Partial<LayerInput> = {}): LayerInput => ({ tier, forced: false, tierUp: null, hasCinematic, ...extra });
const up = (fromTier: number, toTier: number) => at(toTier, { tierUp: { fromTier, toTier } });
const play = (s: LayerState, ...inputs: LayerInput[]) => inputs.reduce(syncLayers, s);

describe('layer state', () => {
  it('adds the new tier beside the old one, then keeps that same layer', () => {
    const start = initialLayers(2);
    const moving = play(start, up(2, 3));
    expect(moving.current).toBe(start.current);
    expect(moving.incoming).toEqual({ id: 2, tier: 3 });
    expect(settle(moving).current).toBe(moving.incoming);
    expect(settle(moving).incoming).toBeNull();
  });

  it('does not restart when the tier-up repeats or its rider clears', () => {
    const moving = play(initialLayers(2), up(2, 3));
    expect(play(moving, up(2, 3))).toBe(moving);
    expect(play(moving, at(3)).incoming).toBe(moving.incoming);
    const done = settle(play(moving, at(3)));
    expect(play(done, at(3))).toBe(done);
  });

  it('plays the authored cinematic in place of the pull-back', () => {
    const moving = play(initialLayers(1), up(1, 2));
    expect(moving).toMatchObject({ incoming: null, cinematic: { fromTier: 1, toTier: 2 }, current: { tier: 1 } });
    expect(settle(moving)).toMatchObject({ cinematic: null, current: { tier: 2 } });
  });

  it('plays the same tier-up again in a new universe', () => {
    const first = settle(play(initialLayers(1), up(1, 2), at(2)));
    const again = play(first, at(1), up(1, 2));
    expect(again.cinematic).toEqual({ fromTier: 1, toTier: 2 });
  });

  it('cuts straight to the tier of a restored save', () => {
    expect(play(initialLayers(1), at(4))).toMatchObject({ current: { tier: 4 }, incoming: null, cinematic: null });
  });

  it('a second tier-up mid-move starts from the tier being moved to', () => {
    const s = play(initialLayers(2), up(2, 3), at(3), up(3, 4));
    expect([s.current.tier, s.incoming?.tier]).toEqual([3, 4]);
  });

  it('a new universe mid-move cuts to its first tier', () => {
    expect(play(initialLayers(3), up(3, 4), at(4), at(1))).toMatchObject({ current: { tier: 1 }, incoming: null });
  });

  it('the dev tier view cuts there and back, and plays nothing', () => {
    const viewing = play(initialLayers(2), at(5, { forced: true }), at(5, { forced: true, tierUp: { fromTier: 2, toTier: 3 } }));
    expect(viewing).toMatchObject({ current: { tier: 5 }, incoming: null, cinematic: null });
    expect(play(viewing, at(3))).toMatchObject({ current: { tier: 3 }, incoming: null });
  });

  it('never reuses a layer id', () => {
    const s = [up(2, 3), at(3), up(3, 4), at(4), at(1), at(2)];
    const ids = new Set<number>();
    let state = initialLayers(2);
    for (const i of s) { state = syncLayers(state, i); ids.add(state.current.id); if (state.incoming) ids.add(state.incoming.id); }
    expect(ids.size).toBe(5);
  });
});
