// Which cards of T6 are in the list, and that waiting for the narrator (ui/cards.ts) can hold
// nobody up. The narrator runs here for real, told what the engine tells the page.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EngineState, NarratorMemory } from '../../engine';
import { DEFAULT_PARAMS } from '../../engine/data';
import { useMove } from '../../scene/moves/moveState';
import { storeApi } from '../../store';
import { selectSomethingNew } from '../../store/selectors';
import { cardsThere, slideToNew, stillTrue } from '../../ui/cards';
import { holdsBack, Narrator, type Said } from '../../ui/narrator';
import { ARRIVAL, wordsOf } from '../../ui/narratorQueue';
import { QUIET_LINES } from '../../ui/quietLines';
import { activeUpgradesFor, applyBuy, deriveSnapshot } from '../../workers/engineCore';
import { inT6, MUCH6 } from './t6Arrivals';

const T6 = activeUpgradesFor(6), NAMES = T6.map((u) => u.name);
const FIRST_SIX = NAMES.slice(0, 6), FIRST_FIVE = NAMES.slice(0, 5);
const SECOND = 1000, MINUTE = 60 * SECOND;

describe('slideToNew', () => {
  /** What one sees of the list goes from 0 to 300. */
  const slide = (...fresh: Array<[top: number, bottom: number]>) => slideToNew(fresh.map(([top, bottom]) => ({ top, bottom })), 0, 300);

  it('shows the name and price of a new card, and no more than that', () => {
    expect(slide([280, 320])).toBe(20);
    expect(slide([500, 540])).toBe(240);
    expect(slide([250, 290])).toBe(0);
    expect(slide()).toBe(0);
  });
  it('shows two that come together, but never so that the first is lost', () => {
    expect(slide([260, 300], [360, 400])).toBe(100);
    expect(slide([100, 140], [700, 740])).toBe(100);
  });
  it('goes back to one that has come above', () => {
    expect(slide([-200, -160])).toBe(-200);
  });
});

describe('cardsThere', () => {
  const NOTHING = { due: [], speaking: '', move: null };
  const line = (of: string) => ({ of, level: 1 });
  const complete = { 'Local Group Coupling': 1, 'Circumgalactic Medium': 1, 'Classical Novae': 1, 'Magellanic Clouds': 1, 'Dwarf Galaxies': 8 };
  const withAndromeda = [...FIRST_SIX, 'Andromeda'];

  it('shows what the engine has opened when the narrator is silent', () => {
    expect(cardsThere(FIRST_SIX, {}, NOTHING)).toEqual(FIRST_SIX);
    expect(cardsThere(withAndromeda, complete, NOTHING)).toEqual(withAndromeda);
    expect(cardsThere(NAMES, { ...complete, Andromeda: 1, Triangulum: 1 }, NOTHING)).toEqual(NAMES);
  });

  it('keeps Andromeda back while the arrival\'s line or one of the first five is due or on the screen, and for no other line', () => {
    for (const of of [ARRIVAL, ...FIRST_FIVE]) {
      expect(cardsThere(withAndromeda, complete, { ...NOTHING, due: [line(of)] })).toEqual(FIRST_SIX);
      expect(cardsThere(withAndromeda, complete, { ...NOTHING, speaking: of })).toEqual(FIRST_SIX);
    }
    for (const of of ['Magellanic Stream', 'Dark Matter Halo', 'quiet']) {
      expect(cardsThere(withAndromeda, complete, { due: [line(of)], speaking: of, move: null })).toEqual(withAndromeda);
    }
  });

  it('waits for a line of the first five until it was cut off three times, and for the arrival\'s however often', () => {
    const due = (of: string, begun: number) => ({ ...NOTHING, due: [{ of, level: of === ARRIVAL ? 6 : 1, begun, tries: 3 }] });
    for (const of of FIRST_FIVE) {
      expect(cardsThere(withAndromeda, complete, due(of, 2))).toEqual(FIRST_SIX);
      expect(cardsThere(withAndromeda, complete, due(of, 3))).toEqual(withAndromeda);
    }
    for (const begun of [2, 3, 30]) expect(cardsThere(withAndromeda, complete, due(ARRIVAL, begun))).toEqual(FIRST_SIX);
  });

  it('keeps what lies beyond back until the view has crossed and the line can have been read', () => {
    const open = NAMES.filter((n) => n !== 'NGC 604' && n !== 'Council of Giants'), levels = { ...complete, Andromeda: 1 };
    expect(cardsThere(open, levels, { ...NOTHING, due: [line('Andromeda')] })).toEqual(withAndromeda);
    expect(cardsThere(open, levels, { ...NOTHING, move: 'crossing' })).toEqual(withAndromeda);
    // The line may go on standing there.
    expect(cardsThere(open, levels, { ...NOTHING, speaking: 'Andromeda' })).toEqual(open);
  });

  it('takes no card away that something was bought of', () => {
    const everything = Object.fromEntries(NAMES.map((n) => [n, 1]));
    expect(cardsThere(NAMES, everything, { due: FIRST_FIVE.map(line), speaking: 'Andromeda', move: 'crossing' })).toEqual(NAMES);
  });

  it('says what is no longer true once Andromeda is ours', () => {
    expect(NAMES.filter((n) => !stillTrue(line(n), { Andromeda: 1 }))).toEqual(FIRST_FIVE);
    expect(NAMES.filter((n) => !stillTrue(line(n), { Andromeda: 0 }))).toEqual([]);
    // Of the arrivals only the one beside Andromeda speaks of the time before.
    const arrivals = [5, 6, 7].map((level) => ({ of: ARRIVAL, level }));
    expect(arrivals.map((one) => stillTrue(one, { Andromeda: 1 }))).toEqual([true, false, true]);
    expect(arrivals.map((one) => stillTrue(one, {}))).toEqual([true, true, true]);
  });
});

describe('with the narrator', () => {
  let narrator: Narrator, heard: string[], state: EngineState, onScreen: Said | null;
  const show = (said: Said | null) => {
    onScreen = said;
    if (said && said.of !== heard.at(-1)) heard.push(said.of);
    storeApi.setState({ speaking: holdsBack(said) });
  };
  const open = () => { narrator = new Narrator(show, {}); };
  const tell = (bought?: string) => {
    const purchase = bought ? { name: bought, tier: 6, level: state.levels[bought] } : null;
    storeApi.getState().applySnapshot(deriveSnapshot(state, T6, DEFAULT_PARAMS, storeApi.getState().lastSeq + 1, false, purchase, null, null, 0));
  };
  const buy = (name: string, times = 1) => {
    for (let i = 0; i < times; i++) {
      expect(applyBuy(state, T6, name).ok).toBe(true);
      tell(name);
    }
  };
  const buyFirstFive = () => FIRST_FIVE.forEach((name) => buy(name, name === 'Dwarf Galaxies' ? 8 : 1));
  const list = () => {
    const { snapshot, narrator: { due }, speaking } = storeApi.getState();
    return cardsThere(snapshot!.open, snapshot!.levels, { due, speaking, move: useMove.getState().move });
  };
  const wait = (ms: number) => vi.advanceTimersByTime(ms);
  /** How long until the list has this card, a second at a time. */
  const until = (name: string) => {
    for (let s = 0; s < 1000; s++, wait(SECOND)) if (list().includes(name)) return s;
    return Infinity;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    heard = [];
    state = Object.assign(inT6(MUCH6), { mass: 1e15 });
    storeApi.getState().setNarrator();
    storeApi.setState({ speaking: '' });
    tell();
    open();
  });
  afterEach(() => {
    narrator.stop();
    vi.useRealTimers();
  });

  it('Andromeda comes when all five lines have been spoken and are gone', () => {
    buyFirstFive();
    expect(storeApi.getState().snapshot!.open).toContain('Andromeda');
    expect(list()).toEqual(FIRST_SIX);
    expect(until('Andromeda')).toBeLessThan(3 * 60);
    expect([...heard].sort()).toEqual([...FIRST_FIVE].sort());
    expect(storeApi.getState().speaking).toBe('');
  });

  it('is not something new within reach before it is there', () => {
    for (const name of FIRST_SIX) buy(name, name === 'Dwarf Galaxies' ? 8 : 1);
    const somethingNew = () => selectSomethingNew(storeApi.getState(), list());
    expect(storeApi.getState().snapshot!.affordable).toContain('Andromeda');
    expect(somethingNew()).toBe(false);
    until('Andromeda');
    expect(somethingNew()).toBe(true);
  });

  it('comes also to one who hid the page, or closed the game, before he had read them', () => {
    buyFirstFive();
    wait(3 * SECOND);
    narrator.setPresent(false);
    wait(60 * MINUTE);
    expect(list()).not.toContain('Andromeda');
    narrator.setPresent(true);
    wait(20 * SECOND);
    // Closed, and opened again from the save.
    const saved = JSON.parse(JSON.stringify(storeApi.getState().narrator)) as NarratorMemory;
    narrator.stop();
    storeApi.setState({ speaking: '' });
    storeApi.getState().setNarrator(saved);
    open();
    expect(until('Andromeda')).toBeLessThan(3 * 60);
  });

  /** Closes the game and opens it again from its save. */
  const closeAndOpen = () => {
    const saved = JSON.parse(JSON.stringify(storeApi.getState().narrator)) as NarratorMemory;
    narrator.stop();
    storeApi.setState({ speaking: '' });
    wait(60 * MINUTE);
    storeApi.getState().setNarrator(saved);
    open();
  };

  // Of five lines the longest needs eleven seconds until it can have been read, and a visit begins with a pause.
  it.each([[20, 6], [14, 8], [10, 15], [6, 15]])('comes after a few visits also to one who never stays longer than %i seconds', (seconds, most) => {
    buyFirstFive();
    let visits = 1;
    for (; visits < 30; visits++, closeAndOpen()) {
      wait(seconds * SECOND);
      if (list().includes('Andromeda')) break;
    }
    expect(visits).toBeLessThanOrEqual(most);
    // It stays, whatever is spoken then, and what was not heard yet can still be heard.
    const left = storeApi.getState().narrator.due.length;
    closeAndOpen();
    heard = [];
    for (let s = 0; s < 5 * 60; s++, wait(SECOND)) expect(list()).toContain('Andromeda');
    expect(new Set(heard).size).toBe(left);
    expect(storeApi.getState().narrator.due).toEqual([]);
  });

  it('is not held up by a line this version has no words for', () => {
    buyFirstFive();
    const { due, quiet } = storeApi.getState().narrator;
    storeApi.getState().setNarrator({ due: [{ of: 'Dwarf Galaxies', level: 3 }, { of: 'Something renamed', level: 1 }, ...due], quiet });
    expect(until('Andromeda')).toBeLessThan(3 * 60);
  });

  describe('after an arrival that was cut off three times', () => {
    const ARRIVED = { of: ARRIVAL, level: 6, tries: 3 }, stillOwed = () => storeApi.getState().narrator.due.some(({ of }) => of === ARRIVAL);
    beforeEach(() => {
      narrator.stop();
      storeApi.getState().setNarrator({ due: [ARRIVED], quiet: [] });
      open();
    });

    it('Andromeda waits for its line, too, however often a short visit cuts that off', () => {
      buyFirstFive();
      for (let visits = 0; visits < 30; visits++, closeAndOpen()) {
        wait(6 * SECOND);
        expect(stillOwed()).toBe(true);
        expect(list()).toEqual(FIRST_SIX);
      }
      // Whoever stays has it at the latest after the others, and then the card.
      expect(until('Andromeda')).toBeLessThan(3 * 60);
      expect(stillOwed()).toBe(false);
      expect(heard).toContain(ARRIVAL);
    });

    it('Andromeda bought all the same silences it, and nothing false is said', () => {
      buyFirstFive();
      wait(4 * SECOND);
      expect(onScreen?.of).toBe(ARRIVAL);
      buy('Andromeda');
      expect(onScreen?.leaves).toBeLessThan(1000);
      heard = [];
      wait(5 * MINUTE);
      expect(heard).toEqual(['Andromeda']);
      expect(storeApi.getState().narrator.due).toEqual([]);
    });
  });

  it('bought before a line that was cut off three times has its turn, that line is not said any more', () => {
    buyFirstFive();
    for (let visits = 0; visits < 30 && !list().includes('Andromeda'); visits++, closeAndOpen()) wait(6 * SECOND);
    expect(storeApi.getState().narrator.due.some(({ of }) => FIRST_FIVE.includes(of))).toBe(true);
    heard = [];
    buy('Andromeda');
    wait(5 * MINUTE);
    expect(heard).toEqual(['Andromeda']);
    expect(storeApi.getState().narrator.due).toEqual([]);
  });

  // In the middle of them only the dev panel can: it buys from the engine, not from the list.
  it('bought while the lines before it are still due, it silences them, and the list goes on', () => {
    buyFirstFive();
    wait(3 * SECOND);
    buy('Andromeda');
    const before = heard.length;
    expect(FIRST_FIVE).toContain(onScreen?.of);
    expect(onScreen?.leaves).toBeLessThan(1000);
    expect(list()).not.toContain('Triangulum');
    expect(until('Triangulum')).toBeLessThan(3 * 60);
    wait(5 * MINUTE);
    expect(heard.slice(before)).toEqual(['Andromeda']);
    expect(storeApi.getState().narrator.due).toEqual([]);
  });

  it('says every line of the tier to one who buys as soon as he can', () => {
    for (const name of ['Local Group Coupling', 'Circumgalactic Medium', 'Classical Novae', 'Magellanic Clouds', 'Dwarf Galaxies', 'Magellanic Stream', ...NAMES.slice(6)]) {
      expect(until(name)).toBeLessThan(5 * 60);
      buy(name, name === 'Dwarf Galaxies' ? 8 : 1);
    }
    wait(5 * MINUTE);
    expect([...heard].sort()).toEqual([...NAMES].sort());
    expect(heard.indexOf('Andromeda')).toBeGreaterThan(Math.max(...FIRST_FIVE.map((n) => heard.indexOf(n))));
    for (const of of NAMES) expect(wordsOf({ of, level: 1 })).not.toBe('');
  });
});

describe('the quiet lines of T6', () => {
  it('leave out the first two once Andromeda is ours', () => {
    vi.useFakeTimers();
    const spoken = (levels: Record<string, number>) => {
      const said: string[] = [];
      storeApi.getState().setNarrator();
      const n = new Narrator((s) => { if (s && s.text !== said.at(-1)) said.push(s.text); }, QUIET_LINES);
      const s = Object.assign(inT6(MUCH6), { mass: 0 });
      Object.assign(s.levels, levels);
      storeApi.getState().applySnapshot(deriveSnapshot(s, T6, DEFAULT_PARAMS, storeApi.getState().lastSeq + 1, false, null, null, null, 0));
      for (let visit = 0; visit < 9; visit++) {
        for (let i = 0; i < 6; i++) {
          vi.advanceTimersByTime(MINUTE / 2);
          n.touched();
        }
        n.setPresent(false);
        vi.advanceTimersByTime(60 * MINUTE);
        n.setPresent(true);
      }
      n.stop();
      return said;
    };
    expect(spoken({})).toEqual(QUIET_LINES[6]);
    expect(spoken({ Andromeda: 1 })).toEqual(QUIET_LINES[6].slice(2));
    vi.useRealTimers();
  });
});
