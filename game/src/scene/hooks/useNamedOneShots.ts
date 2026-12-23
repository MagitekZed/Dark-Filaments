// scene/hooks/useNamedOneShots.ts — owned named one-shots for a tier's scene.
//
// CD-7 (named one-shots are universe events): every named one-shot upgrade
// corresponds to a visible structure that appears in the 3D scene on purchase
// and remains until a named-connection break removes it. This hook reports what
// is owned; the tier scene maps each name to its structure (see T3_ONE_SHOTS /
// T4 for the registry pattern).
//
// freshStart: a structure bought while the scene is on screen fades in; one
// restored from a save is simply there. The rule lives in oneShotReconcile.ts.
// What is bought is reported a moment after the upgrade sheet has closed: the sheet
// covers most of a phone, and a structure arriving behind it would go unseen.
//
// Engine-import seam (§4.1): the scene keeps its own catalog of one-shot NAMES
// (in oneShotReconcile.ts) rather than importing UPGRADES from the engine
// barrel. Reads the STORE only (§12.7).

import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../../store';
import { useSceneLevels } from './useEngineScene';
import { ONE_SHOT_NAMES, reconcileOneShots, type OneShotLedger, type OneShotMount } from './oneShotReconcile';

export type { OneShotMount };

const EMPTY_NAMES: readonly string[] = [];
const AFTER_SHEET_MS = 250;

/** False while the upgrade sheet is open, and for a moment after. */
function useUncovered(): boolean {
  const covered = useStore((s) => s.sheetOpen);
  const [uncovered, setUncovered] = useState(!covered);
  useEffect(() => {
    if (covered) {
      setUncovered(false);
      return;
    }
    const wait = window.setTimeout(() => setUncovered(true), AFTER_SHEET_MS);
    return () => window.clearTimeout(wait);
  }, [covered]);
  return uncovered;
}

export function useNamedOneShots(tier: number): OneShotMount[] {
  const levels = useSceneLevels();
  // Before the first engine snapshot, levels is empty because nothing is known
  // yet, not because nothing is owned. Looking then would make a restored save's
  // structures seem newly bought a moment later.
  const hydrated = useStore((s) => s.snapshot !== null);
  const uncovered = useUncovered();
  const names = useMemo(() => ONE_SHOT_NAMES[tier] ?? EMPTY_NAMES, [tier]);

  const ledgerRef = useRef<OneShotLedger>(null);
  const tierRef = useRef<number>(tier);
  const [mounts, setMounts] = useState<OneShotMount[]>([]);

  useEffect(() => {
    if (!hydrated) return;
    if (tierRef.current !== tier) {
      ledgerRef.current = null;
      tierRef.current = tier;
    }
    if (ledgerRef.current && !uncovered) return;
    const owned = names.filter((n) => (levels[n] ?? 0) >= 1);
    const next = reconcileOneShots(ledgerRef.current, owned);
    ledgerRef.current = next;
    setMounts([...next].map(([name, freshStart]) => ({ name, freshStart })));
  }, [tier, levels, names, hydrated, uncovered]);

  return mounts;
}
