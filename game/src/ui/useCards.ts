// ui/useCards.ts — the cards the list shows right now (cards.ts), for the menu and for the line
// above "Upgrades".

import { useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useMove } from '../scene/moves/moveState';
import { useStore } from '../store';
import { cardsThere } from './cards';

/** Should a line ever not get its turn, the card it holds back comes all the same after so much
 *  time in view. All the lines of T5 and T6 that can be due by then take little more than six
 *  minutes. */
const AT_MOST_SEC = 10 * 60;
const NONE: string[] = [];

export function useCards(): readonly string[] {
  const move = useMove((s) => s.move);
  const open = useStore(useShallow((s) => s.snapshot?.open ?? NONE));
  const there = useStore(useShallow((s) => cardsThere(s.snapshot?.open ?? NONE, s.snapshot?.levels ?? {}, { due: s.narrator.due, speaking: s.speaking, move })));

  const heldBack = open.filter((name) => !there.includes(name)).join();
  const [longEnough, setLongEnough] = useState('');
  useEffect(() => {
    if (!heldBack) return;
    let seen = 0;
    const clock = window.setInterval(() => {
      if (document.visibilityState === 'visible') seen += 1;
      if (seen >= AT_MOST_SEC) setLongEnough(heldBack);
    }, 1000);
    return () => window.clearInterval(clock);
  }, [heldBack]);
  return heldBack && heldBack === longEnough ? open : there;
}
