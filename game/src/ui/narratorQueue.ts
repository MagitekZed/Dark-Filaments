// ui/narratorQueue.ts — what the fading narrator says for a purchase, and in
// what order. PURE (no React), unit-tested in src/test/engine/narrator_queue.test.ts.
//
// Which purchases speak:
//   - Most upgrades: one line, on the first purchase (reaching level 1). Keyed
//     to the level rather than to "seen this session", so a reload does not
//     make a sixth purchase repeat the first-purchase line.
//   - descByLevel upgrades (Galactic Bulge): each level has its own locked line,
//     so every level speaks once.
//
// synergyVariants (Roche Lobe Overflow, HII Region) are deliberately NOT spoken.
// They were written for text that stayed on a card and could change; here the
// variant would be the only line ever heard, and the science of both Local Bubble
// variants is in question. The base line speaks until the user decides.

import { getUpgradeFlavor } from '../engine';
import type { Upgrade } from '../engine';

export interface PurchaseEvent {
  name: string;
  tier: number;
  level: number;
}

/** The line this purchase speaks, or '' for silence. */
export function lineForPurchase(upgrade: Upgrade | undefined, purchase: PurchaseEvent): string {
  if (!upgrade) return '';
  const everyLevelSpeaks = (upgrade.descByLevel?.length ?? 0) > 0;
  if (!everyLevelSpeaks && purchase.level !== 1) return '';
  return getUpgradeFlavor(upgrade, purchase.level, null);
}

/** Identity of a purchase event. The snapshot rider can repeat, so the surface
 *  uses this to hear each purchase once. */
export function purchaseKey(purchase: PurchaseEvent): string {
  return `${purchase.name}@${purchase.tier}:${purchase.level}`;
}

/** How long a line stays, in ms: long enough to read through without hurrying. */
export function holdFor(text: string, atLeastMs: number): number {
  return Math.max(atLeastMs, text.split(' ').length * 300);
}

export interface NarratorLine {
  text: string;
  /** Who is speaking: an upgrade's name, or the arrival itself. */
  source: string;
  kind: 'arrival' | 'named' | 'stackable';
}

const ORDER = { arrival: 0, named: 1, stackable: 2 } as const;

/** Add a line to those waiting.
 *  - A newer line from the same upgrade replaces its older one: seven quick bulge
 *    levels speak for the bulge as it is now, not as it was a minute ago.
 *  - Named structures speak before stackables; otherwise first come, first heard.
 *  - An arrival clears the stackables of the tier being left, but a named
 *    structure still waiting keeps its one chance to be heard. */
export function addLine(waiting: readonly NarratorLine[], line: NarratorLine): NarratorLine[] {
  const kept = waiting.filter(
    (w) => w.source !== line.source && !(line.kind === 'arrival' && w.kind === 'stackable'),
  );
  const at = kept.findIndex((w) => ORDER[w.kind] > ORDER[line.kind]);
  return at < 0 ? [...kept, line] : [...kept.slice(0, at), line, ...kept.slice(at)];
}
