// ui/heldKeys.ts

import type { KeyboardEvent } from 'react';

/** One press, one answer: a key held down does not go on buying, opening and closing, or
 *  answering the next question. */
export function stopHeldKeys(e: KeyboardEvent): void {
  if (e.repeat && e.key === 'Enter') e.preventDefault();
}
