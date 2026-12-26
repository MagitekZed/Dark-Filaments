// ui/UpgradeMenu.tsx — the upgrade menu: a low list on a phone, a column at the side of a
// wide window (chrome.css decides which).
//
// Lists the CURRENT tier's upgrades in UPGRADES array order (author-curated by
// narrative position, matching gameplay-design §3). NO sort controls, no filter,
// no best-buy reordering — the prose-first rule forbids player-facing sort. At its
// top stands the name of the place, and nowhere else in the game. In T6 the list grows:
// `cards` says which have come (useCards.ts), each at its own place. If a new one comes where one
// cannot see its name and price, the list slides to it.
//
// The scene stays in use beside it: the menu says how much of the window it takes
// (menuCover), and what it would cover of the chrome steps aside. Only the phone's list moves
// the picture; through the column one sees it. "Upgrades" and Escape close the menu
// (GameChrome). It never closes by itself after a purchase.
//
// Object/array selectors via useShallow (Zustand v5 guard).

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { useShallow } from 'zustand/react/shallow';
import { TIERS, UPGRADES, upgradesForTier } from '../engine';
import { useStore } from '../store';
import { selectTier, selectLevels, selectAffordable } from '../store/selectors';
import { NO_COVER } from '../store/uiSlice';
import { onPull } from '../scene/feedback/pullEvents';
import { useUnderWay } from '../scene/moves/underWay';
import { prefersReducedMotion } from '../scene/stage/reducedMotion';
import { slideToNew } from './cards';
import { UpgradeCard } from './UpgradeCard';

// Taps closer together than this are one run of tapping.
const PAUSE_MS = 400;
// A finished card shrinks, and a new one comes, once the hand has rested this long.
const RESTED_MS = 1200;
// The cards below take this long to move up (chrome.css) or down, and a tap on its way
// meanwhile, or right after, was aimed at what was there before.
const SLIDES_MS = 450, MOVES_MS = SLIDES_MS + 300;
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

type Places = ReadonlyMap<Element, DOMRect>;
const placesIn = (list: HTMLElement): Places => new Map([...list.children].map((card) => [card, card.getBoundingClientRect()]));

/** Nothing else would say that there is something new below the edge. */
function showNew(before: Places, list: HTMLElement): void {
  const { top, bottom } = list.getBoundingClientRect(), { paddingTop, paddingBottom } = getComputedStyle(list);
  // A card above may be shrinking just now. What counts is where everything will be after that.
  const moving = list.getAnimations({ subtree: true }).map((a) => ({ a, now: a.currentTime ?? 0 }));
  for (const { a } of moving) a.currentTime = a.effect!.getComputedTiming().endTime!;
  const fresh = [...list.children].filter((card) => !before.has(card)).map((card) => ({
    top: card.getBoundingClientRect().top,
    bottom: card.querySelector('.dfui-card-row')!.getBoundingClientRect().bottom,
  }));
  list.scrollTop += slideToNew(fresh, top + parseFloat(paddingTop), bottom - parseFloat(paddingBottom));
  for (const { a, now } of moving) a.currentTime = now;
}

/** A new card fades in, and those it has pushed on slide there from where they were. With less movement
 *  these come up softly where they are now, from dim and not from nothing, or the whole list would blink. */
function slideFrom(before: Places, list: HTMLElement): void {
  const timing = { duration: SLIDES_MS, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' }, still = prefersReducedMotion();
  for (const [card, { x, y }] of placesIn(list)) {
    const was = before.get(card), stays = was && was.x === x && was.y === y;
    if (!was || (still && !stays)) card.animate([{ opacity: was ? 0.3 : 0 }, { opacity: 1 }], timing);
    else if (!stays) card.animate([{ transform: `translate(${was.x - x}px, ${was.y - y}px)` }, { transform: 'none' }], timing);
  }
}

export function UpgradeMenu({ cards }: { cards: readonly string[] }) {
  // While the view is under way by itself it steps aside, and is back afterwards.
  const underWay = useUnderWay();
  const menuOpen = useStore((s) => s.menuOpen) && !underWay;
  const tierNow = useStore(selectTier);
  const levels = useStore(useShallow(selectLevels));
  const affordable = useStore(useShallow(selectAffordable));
  const menu = useMenuCover(menuOpen);
  const list = useRef<HTMLDivElement>(null);

  // What it lists: which cards of which tier, and which of them have shrunk. New cards come
  // and finished ones shrink, all at once, when no tap has come for a while. Out of sight they
  // need not wait. Consolidate closes the menu, and what it leaves with is still the old tier's.
  const there = cards.join();
  const finished = cards.filter((name) => (levels[name] ?? 0) >= UPGRADES.find((u) => u.name === name)!.maxLevels).join();
  const [listed, setListed] = useState({ tier: tierNow, there, small: '', seen: menuOpen });
  const [taps, setTaps] = useState(0);
  const moved = useRef<{ until: number; from: Places }>({ until: 0, from: new Map() });
  useEffect(() => {
    if (listed.tier === tierNow && listed.there === there && listed.small === finished && listed.seen === menuOpen) return;
    const inView = menuOpen && listed.seen && listed.tier === tierNow;
    const wait = window.setTimeout(() => {
      const from = placesIn(list.current!);
      if (inView) moved.current = { until: performance.now() + MOVES_MS, from };
      flushSync(() => setListed({ tier: tierNow, there, small: finished, seen: menuOpen }));
      if (listed.tier === tierNow) showNew(from, list.current!);
      if (inView) slideFrom(from, list.current!);
    }, inView ? RESTED_MS : menuOpen ? 0 : GONE_MS);
    return () => window.clearTimeout(wait);
  }, [listed, tierNow, there, finished, menuOpen, taps]);

  // In UPGRADES order, which upgradesForTier keeps, so the author's order is intact.
  const slate = useMemo(() => {
    const names = listed.there.split(',');
    return upgradesForTier(UPGRADES, listed.tier).filter((u) => names.includes(u.name));
  }, [listed]);

  // Taps nobody meant for a card buy nothing:
  // - The menu rises under the finger that opened it. Until the tapping pauses once,
  //   nothing is bought: a double tap on Upgrades is not a purchase.
  // - While cards move up or down, a tap counts only for a card that was under it before, too.
  // - After a move of the view it comes back by itself, maybe under a finger that taps the scene.
  //   Then that tapping has to come to a longer pause.
  const lastTap = useRef(-Infinity), pause = useRef(PAUSE_MS), onScene = useRef(-Infinity);
  const held = useRef<HTMLElement>(null);
  useEffect(() => onPull(() => { onScene.current = performance.now(); }), []);
  useLayoutEffect(() => {
    if (underWay) held.current = document.activeElement as HTMLElement;
    else if (held.current) {
      // Whoever bought with the keyboard goes on from the same card.
      held.current.focus({ preventScroll: true });
      held.current = null;
      if (menuOpen && performance.now() - onScene.current < RESTED_MS) pause.current = RESTED_MS;
    }
  }, [underWay, menuOpen]);
  useEffect(() => {
    if (menuOpen) lastTap.current = performance.now();
  }, [menuOpen]);
  const stopStrayTaps = (e: MouseEvent) => {
    if (e.detail === 0) return; // from the keyboard
    const stillOpening = e.timeStamp - lastTap.current < pause.current;
    lastTap.current = stillOpening ? e.timeStamp : -Infinity;
    if (!stillOpening) pause.current = PAUSE_MS;
    const card = (e.target as Element).closest('.dfui-card');
    const was = card && moved.current.from.get(card);
    const slidUnder = card && e.timeStamp < moved.current.until
      && !(was && e.clientY >= was.top && e.clientY <= was.bottom && e.clientX >= was.left && e.clientX <= was.right);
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
      <div key={listed.tier} ref={list} className="dfui-menu-cards">
        <h2 className="dfui-menu-place">{TIERS[listed.tier]?.name}</h2>
        {slate.map((u) => (
          <UpgradeCard
            key={u.name}
            upgrade={u}
            level={levels[u.name] ?? 0}
            affordable={affordable.includes(u.name)}
            small={listed.small.split(',').includes(u.name)}
          />
        ))}
      </div>
    </section>
  );
}
