// ui/narratorQueue.ts — what the fading narrator says for a purchase. PURE (no
// React), unit-tested in Node (src/test/engine/narrator_queue.test.ts).
//
// Which purchases speak:
//   - Most upgrades: one line, on the first purchase (reaching level 1). Keyed
//     to the level rather than to "seen this session", so a reload does not
//     make a sixth purchase repeat the first-purchase line.
//   - descByLevel upgrades (Galactic Bulge): each level has its own line, so
//     every level speaks once.
// synergyVariants (Roche Lobe Overflow, HII Region): the variant line replaces
// the base line when its provider is already owned, which is why the owned
// levels must be passed through to getUpgradeFlavor.

import { getUpgradeFlavor } from '../engine';
import type { Upgrade } from '../engine';

export interface PurchaseEvent {
  name: string;
  tier: number;
  level: number;
}

/** The line this purchase speaks, or '' for silence. */
export function lineForPurchase(
  upgrade: Upgrade | undefined,
  purchase: PurchaseEvent,
  levels: Record<string, number>,
): string {
  if (!upgrade) return '';
  const everyLevelSpeaks = (upgrade.descByLevel?.length ?? 0) > 0;
  if (!everyLevelSpeaks && purchase.level !== 1) return '';
  return getUpgradeFlavor(upgrade, purchase.level, { levels });
}

/** Identity of a purchase event. The snapshot rider can repeat, so the surface
 *  uses this to hear each purchase once. */
export function purchaseKey(purchase: PurchaseEvent): string {
  return `${purchase.name}@${purchase.tier}:${purchase.level}`;
}
