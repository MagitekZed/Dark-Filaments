// scene/hooks/oneShotReconcile.ts — which named one-shots are mounted, and
// what of all that is owned should play its fresh-purchase entrance. PURE (no React) so
// the rule is unit-tested in Node (src/test/engine/one_shot_reconcile.test.ts).
//
// The rule:
//   - Owned the first time a scene looks (save restored, scene re-mounted):
//     the structure was always there. freshStart = false.
//   - Becomes owned while the scene is up: freshStart = true, and it STAYS true
//     for as long as the structure is mounted. The component times its own
//     fade, so flipping the flag back to false mid-fade would snap it to full
//     brightness (which is what any other purchase inside the fade used to do).
//   - No longer owned (new universe, later a connection break): forgotten, so a
//     later purchase is fresh again.

export interface OneShotMount {
  /** The one-shot upgrade name (which scene structure to mount). */
  name: string;
  /** True for a structure bought while this scene was on screen; false for one
   *  that was already owned when the scene mounted. Constant while mounted. */
  freshStart: boolean;
}

/** name → freshStart for everything currently mounted; null before first look. */
export type OneShotLedger = ReadonlyMap<string, boolean> | null;

export function reconcileOneShots(prev: OneShotLedger, owned: readonly string[]): ReadonlyMap<string, boolean> {
  const next = new Map<string, boolean>();
  for (const name of owned) next.set(name, prev === null ? false : (prev.get(name) ?? true));
  return next;
}

/** The same rule for levels: how far each upgrade was at first look, or less if some of
 *  it has been lost since. */
export function levelsAtFirstLook(prev: Record<string, number> | null, owned: Record<string, number>): Record<string, number> {
  if (prev === null) return owned;
  return Object.fromEntries(Object.entries(prev).map(([name, level]) => [name, Math.min(level, owned[name] ?? 0)]));
}

// Keyed by tier, in slate order. Mirrors the engine's one-shots by name
// (src/test/engine/one_shot_reconcile.test.ts checks the two stay in step).
// Galactic Bulge is a 7-level one-shot, and so are Dwarf Galaxies (8) and Council of
// Giants (4): read their level from useSceneLevels, not just their presence here.
export const ONE_SHOT_NAMES: Record<number, string[]> = {
  1: ['Orbital Resonance', 'Heliopause', 'First Photons'],
  2: ['Binary Partner', 'Peculiar Velocity', 'Open Cluster', 'Moving Group'],
  3: ['Orphan Stream', 'Sculptor Dwarf', 'Draco Dwarf', 'Sagittarius Stream'],
  4: ['Galactic Bulge', 'Sagittarius B2', 'Globular Cluster', 'Active Nucleus'],
  5: ['Bar Structure', 'Fermi Bubbles', 'Sagittarius A*', 'Hot Coronal Halo', 'Dark Matter Halo'],
  6: ['Magellanic Clouds', 'Dwarf Galaxies', 'Andromeda', 'Triangulum', 'NGC 604', 'Council of Giants'],
};
