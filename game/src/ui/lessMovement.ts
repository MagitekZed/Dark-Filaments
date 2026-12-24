// ui/lessMovement.ts — the stylesheets ask the device whether there should be less movement
// (@media (prefers-reduced-motion: reduce)). If the player has chosen in Settings, that
// question is replaced in them by one with the chosen answer.

import type { LessMovement } from '../store/uiSlice';

const ASKS: Record<LessMovement, string> = {
  device: '(prefers-reduced-motion: reduce)',
  on: '(min-width: 0px)', // always so
  off: '(max-width: 0px)', // never so
};

export function tellStylesheets(choice: LessMovement): void {
  for (const sheet of document.styleSheets) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue; // another site's: the fonts
    }
    for (const rule of rules) {
      if (!(rule instanceof CSSMediaRule)) continue;
      const asked = Object.values(ASKS).find((question) => rule.media.mediaText.includes(question));
      if (asked) rule.media.mediaText = rule.media.mediaText.replace(asked, ASKS[choice]);
    }
  }
}
