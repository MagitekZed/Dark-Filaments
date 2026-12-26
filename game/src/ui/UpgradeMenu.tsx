// ui/UpgradeMenu.tsx — the upgrade menu: a low list on a phone, a column at the side of a
// wide window (chrome.css decides which).
//
// Lists the CURRENT tier's upgrades in UPGRADES array order (author-curated by
// narrative position, matching gameplay-design §3). NO sort controls, no filter,
// no best-buy reordering — the prose-first rule forbids player-facing sort. At its
// top stands the name of the place, and nowhere else in the game.
//
// The scene stays in use beside it: the menu says how much of the window it takes
// (menuCover), and what it would cover of the chrome steps aside. Only the phone's list moves
// the picture; through the column one sees it. "Upgrades" and Escape close the menu
// (GameChrome). It never closes by itself after a purchase.
//
// Object/array selectors via useShallow (Zustand v5 guard).

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { TIERS, UPGRADES, upgradesForTier } from '../engine';
import { useStore } from '../store';
import { selectTier, selectLevels, selectAffordable } from '../store/selectors';
import { NO_COVER } from '../store/uiSlice';
import { onPull } from '../scene/feedback/pullEvents';
import { useUnderWay } from '../scene/moves/underWay';
import { UpgradeCard } from './UpgradeCard';

// Taps closer together than this are one run of tapping.
const PAUSE_MS = 400;
// A finished card shrinks once the hand has rested this long.
const RESTED_MS = 1200;
// The cards below it take this long to move up (chrome.css), and a tap on its way
// meanwhile, or right after, was aimed at what was there before.
const MOVES_MS = 450 + 300;
// After this the closed menu is out of sight (chrome.css: 360 ms).
const GONE_MS = 400;

/** Tells the scene and the chrome how much of the window the open menu takes. */
function useMenuCover(menuOpen: boolean) {
  const menu = useRef<HTMLElement>(null);
  const setMenuCover = useStore((s) => s.setMenuCover);
  useLayoutEffect(() => {
    const el = menu.current;
    if (!menuOpen || !el) return;
    const measure = () => {
      const { offsetWidth: right, offsetHeight: bottom } = el;
      setMenuCover(right < window.innerWidth ? { right, bottom: 0 } : { right: 0, bottom });
    };
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    measure();
    return () => {
      watch.disconnect();
      setMenuCover(NO_COVER);
    };
  }, [menuOpen, setMenuCover]);
  return menu;
}

export function UpgradeMenu() {
  // For a flight to the center of T5 it steps aside, and is back afterwards.
  const flying = useUnderWay(); // or for one of the two moves of T6
  const menuOpen = useStore((s) => s.menuOpen) && !flying;
  const tierNow = useStore(selectTier);
  const levels = useStore(useShallow(selectLevels));
  const affordable = useStore(useShallow(selectAffordable));
  const menu = useMenuCover(menuOpen);
  const cards = useRef<HTMLDivElement>(null);

  // Consolidate closes it, and the list it leaves with is still the old tier's.
  const [listed, setListed] = useState(tierNow);
  useEffect(() => {
    const wait = window.setTimeout(() => setListed(tierNow), menuOpen ? 0 : GONE_MS);
    return () => window.clearTimeout(wait);
  }, [tierNow, menuOpen]);
  const tier = menuOpen ? tierNow : listed;

  // Current-tier slate, in UPGRADES order. upgradesForTier preserves array
  // order, so the curated narrative ordering is intact.
  const slate = useMemo(() => upgradesForTier(UPGRADES, tier), [tier]);

  // Finished cards shrink, all at once, when no tap has come for a while. Out of sight
  // they need not wait.
  const finished = slate.filter((u) => (levels[u.name] ?? 0) >= u.maxLevels).map((u) => u.name).join();
  const [small, setSmall] = useState('');
  const [taps, setTaps] = useState(0);
  const moved = useRef({ until: 0, from: new Map<Element, DOMRect>() });
  useEffect(() => {
    if (small === finished) return;
    const wait = window.setTimeout(() => {
      if (menuOpen) {
        const from = new Map([...cards.current!.children].map((card) => [card, card.getBoundingClientRect()]));
        moved.current = { until: performance.now() + MOVES_MS, from };
      }
      setSmall(finished);
    }, menuOpen ? RESTED_MS : PAUSE_MS);
    return () => window.clearTimeout(wait);
  }, [small, finished, menuOpen, taps]);

  // Taps nobody meant for a card buy nothing:
  // - The menu rises under the finger that opened it. Until the tapping pauses once,
  //   nothing is bought: a double tap on Upgrades is not a purchase.
  // - While cards move up, a tap counts only for a card that was under it before, too.
  // - After a flight it comes back by itself, maybe under a finger that taps the scene.
  //   Then that tapping has to come to a longer pause.
  const lastTap = useRef(-Infinity), pause = useRef(PAUSE_MS), onScene = useRef(-Infinity);
  const held = useRef<HTMLElement>(null);
  useEffect(() => onPull(() => { onScene.current = performance.now(); }), []);
  useLayoutEffect(() => {
    if (flying) held.current = document.activeElement as HTMLElement;
    else if (held.current) {
      // Whoever bought with the keyboard goes on from the same card.
      held.current.focus({ preventScroll: true });
      held.current = null;
      if (menuOpen && performance.now() - onScene.current < RESTED_MS) pause.current = RESTED_MS;
    }
  }, [flying, menuOpen]);
  useEffect(() => {
    if (menuOpen) lastTap.current = performance.now();
  }, [menuOpen]);
  const stopStrayTaps = (e: MouseEvent) => {
    if (e.detail === 0) return; // from the keyboard
    const stillOpening = e.timeStamp - lastTap.current < pause.current;
    lastTap.current = stillOpening ? e.timeStamp : -Infinity;
    if (!stillOpening) pause.current = PAUSE_MS;
    const card = (e.target as Element).closest('.dfui-card');
    const was = card && e.timeStamp < moved.current.until ? moved.current.from.get(card) : undefined;
    const slidUnder = was && (e.clientY < was.top || e.clientY > was.bottom);
    if (stillOpening || slidUnder) e.stopPropagation();
  };

  return (
    <section
      id="upgrade-menu"
      ref={menu}
      className={`dfui-menu ${menuOpen ? 'dfui-open' : ''}`}
      aria-label="Upgrades"
      data-ui
      onPointerDownCapture={() => setTaps((n) => n + 1)}
      onClickCapture={stopStrayTaps}
    >
      {/* Keyed by tier so a new tier's list opens at its top, not where the last one was left. */}
      <div key={tier} ref={cards} className="dfui-menu-cards">
        <h2 className="dfui-menu-place">{TIERS[tier]?.name}</h2>
        {slate.map((u) => (
          <UpgradeCard
            key={u.name}
            upgrade={u}
            level={levels[u.name] ?? 0}
            affordable={affordable.includes(u.name)}
            small={small.split(',').includes(u.name)}
          />
        ))}
      </div>
    </section>
  );
}
