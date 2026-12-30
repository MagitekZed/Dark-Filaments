// trial/Cards.tsx — the six cards, in the game's own list: low on a phone, a column at the side of a wide window. They look
// as the game's do (ui/chrome.css), without a price and without a level, because there is no mass here.
//
// One is within reach after the other, as they are listed, and only when half of what the last one draws has arrived
// (story.ts). A bought one shrinks to one row once the hand has rested, and the
// next one slides into view.
//
// The list opens by itself once the picture has been seen, and "Upgrades" opens and closes it. After the last purchase it
// steps aside: what comes then has the whole window.

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { prefersReducedMotion } from '../scene/stage/reducedMotion';
import { storeApi, useStore } from '../store';
import { NO_COVER } from '../store/uiSlice';
import { stopHeldKeys } from '../ui/heldKeys';
import { asksForList, isStill, tell, useTrial } from './run';
import { ALL } from './story';
import { CARDS, PLACE } from './words';

const OPENS_MS = 3000, STEPS_ASIDE_MS = 2600, RESTED_MS = 1200;
export function Cards() {
  const { ready, bought, offers, stage } = useTrial();
  const open = useStore((s) => s.menuOpen), cover = useStore((s) => s.menuCover), done = bought >= ALL;
  const setOpen = (menuOpen: boolean) => storeApi.setState({ menuOpen });

  useEffect(() => {
    if (!ready || done || (isStill && !asksForList)) return;
    const wait = window.setTimeout(() => setOpen(true), asksForList ? 0 : OPENS_MS);
    return () => window.clearTimeout(wait);
  }, [ready, done]);
  useEffect(() => {
    if (!done) return;
    // The last light stands alone from the beginning.
    const wait = window.setTimeout(() => setOpen(false), isStill || stage === 'ember' ? 0 : STEPS_ASIDE_MS);
    return () => window.clearTimeout(wait);
  }, [done, stage]);

  const menu = useRef<HTMLElement>(null), list = useRef<HTMLDivElement>(null);
  // What of the window it takes: the lens asks for it (lens.ts).
  useLayoutEffect(() => {
    const el = menu.current;
    if (!open || !el) return;
    const measure = () => {
      const { offsetWidth: right, offsetHeight: bottom } = el;
      storeApi.setState({ menuCover: right < window.innerWidth ? { right, bottom: 0 } : { right: 0, bottom } });
    };
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    measure();
    return () => {
      watch.disconnect();
      storeApi.setState({ menuCover: NO_COVER });
    };
  }, [open]);

  const [small, setSmall] = useState(bought);
  useEffect(() => {
    const wait = window.setTimeout(() => setSmall(bought), bought < small ? 0 : RESTED_MS);
    return () => window.clearTimeout(wait);
  }, [bought, small]);
  useEffect(() => {
    list.current?.children[bought ? bought + 1 : 0]?.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [small, bought]);

  return (
    <div
      className={`dfui-root ${cover.right ? 'dfui-beside-menu' : cover.bottom ? 'dfui-over-menu' : ''}`}
      style={{ bottom: cover.bottom, background: 'none', '--df-beside': `${cover.right}px` } as CSSProperties} onKeyDown={stopHeldKeys}
    >
      <button
        type="button" className={`dfui-upgrade-hit thread-upgrades ${open ? 'dfui-closes' : ''} ${done || !ready ? 'thread-gone' : offers ? 'dfui-something-new' : ''}`}
        aria-expanded={open} aria-controls="upgrade-menu" onClick={() => setOpen(!open)}
      >
        <span className="dfui-upgrade-hairline" />
        Upgrades
      </button>
      <section id="upgrade-menu" ref={menu} className={`dfui-menu ${open ? 'dfui-open' : ''}`} aria-label="Upgrades">
        <div ref={list} className="dfui-menu-cards">
          <h2 className="dfui-menu-place">{PLACE}</h2>
          {CARDS.map(({ name, says }, i) => {
            const next = i === bought && offers;
            return (
              <button
                key={name} type="button" aria-disabled={!next} onClick={() => { if (next) tell('buy'); }}
                className={`dfui-card ${next ? 'dfui-affordable' : i >= bought ? 'thread-later' : ''} ${i < small && i < bought ? 'dfui-small' : ''}`}
              >
                <span className="dfui-card-name">{name}</span>
                <span className="dfui-card-row">{i < bought && <span className="dfui-card-cost dfui-terminal">Owned</span>}</span>
                <span className="dfui-card-desc"><span>{says}</span></span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
