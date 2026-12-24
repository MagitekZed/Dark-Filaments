// scene/hooks/useUncovered.ts — whether the scene can be seen.
//
// The upgrade sheet covers most of a phone, and something arriving behind it would go
// unseen. What is bought there comes into the scene a moment after it has closed.

import { useEffect, useState } from 'react';
import { useStore } from '../../store';

const AFTER_SHEET_MS = 250;

/** False while the upgrade sheet is open, and for a moment after. */
export function useUncovered(): boolean {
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
