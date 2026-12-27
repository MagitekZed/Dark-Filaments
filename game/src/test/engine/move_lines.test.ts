// The two moves of T6 and their lines (ui/narrator.ts, scene/moves): who asks for a move, the
// arrival's line in two breaths, the crossing's, and what comes after a closed game.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { showMove } from '../../dev/showMove';
import { UPGRADES, upgradesForTier, type EngineSnapshot, type NarratorMemory } from '../../engine';
import { serializeState } from '../../engine/save';
import { storeApi } from '../../store';
import { readSaveCode, writeSaveCode } from '../../store/saveCode';
import { ANDROMEDA_CARD, askFor, begin, COMES_WITHIN_MS, end, goOn, LASTS, onTheWay, overAt, useMove, wanted } from '../../scene/moves/moveState';
import { countsAt, timesOf } from '../../scene/moves/moveTimes';
import { owed, restingPlace } from '../../scene/moves/owed';
import { isUnderWay } from '../../scene/moves/underWay';
import { comingUp } from '../../scene/stage/drawing';
import { ARRIVE, CROSS } from '../../scene/moves/ways';
import { cardsThere } from '../../ui/cards';
import { holdsBack, Narrator, type Said } from '../../ui/narrator';
import { ARRIVAL, breathsOf, heardMs, staysMs, waveMs, wordsOf } from '../../ui/narratorQueue';
import { freshEngineState } from '../../workers/engineCore';

const ARRIVED = { of: ARRIVAL, level: 6 }, CROSSED = { of: ANDROMEDA_CARD, level: 1 };
const ARRIVAL_LINE = wordsOf(ARRIVED), CROSSING_LINE = wordsOf(CROSSED), OTHER = 'Dust Lane Density', OTHER_LINE = wordsOf({ of: OTHER, level: 1 });
const QUIET = { 6: ['A made-up line.'] };
let narrator: Narrator, onScreen: Said | null, heard: string[], seq: number, levels: Record<string, number>;

/** What the engine tells the page. */
const tell = (news: Partial<EngineSnapshot> = {}) => {
  seq += 1;
  storeApi.getState().applySnapshot({ seq, currentTier: 6, levels: { ...levels }, recentPurchase: null, recentTierUp: null, offlineReturn: null, ...news } as EngineSnapshot);
};
const buy = (name: string) => {
  levels[name] = 1;
  tell({ recentPurchase: { name, tier: 6, level: 1 } });
};
const tierUp = () => tell({ recentTierUp: { fromTier: 5, toTier: 6 } });
const start = () => {
  narrator = new Narrator((said) => {
    if (said && said.text !== onScreen?.text) heard.push(said.text);
    onScreen = said;
  }, QUIET);
};
/** What a page thrown away and opened again leaves: the saved memory. Or another save is opened. */
const openAgain = (saved: NarratorMemory = structuredClone(storeApi.getState().narrator)) => {
  narrator.stop();
  end();
  onScreen = null;
  storeApi.getState().setNarrator(saved);
  start();
};
/** So many seconds of the clock, with the move going on as long as there is one. */
const play = (seconds: number, frame = 0.05) => {
  for (let i = 0; i < Math.round(seconds / frame); i++) {
    goOn(frame);
    vi.advanceTimersByTime(1000 * frame);
  }
};
/** Until the move is at this second. */
const playTo = (second: number, frame = 0.05) => {
  for (let i = 0; i < 1e4 && onTheWay.t < second && useMove.getState().move; i++) play(frame, frame);
};

beforeEach(() => {
  vi.useFakeTimers();
  [onScreen, heard, seq, levels] = [null, [], storeApi.getState().lastSeq, {}];
  storeApi.setState({ lessMovement: 'off' });
  storeApi.getState().setNarrator();
  tell();
  start();
});
afterEach(() => {
  narrator.stop();
  end();
  comingUp.now = false;
  Object.assign(LASTS, { arrival: ARRIVE.seconds, crossing: CROSS.seconds });
  storeApi.setState({ lessMovement: 'device' });
  vi.useRealTimers();
});

describe('the arrival', () => {
  /** The compositor needs a moment until the new scene can be drawn. */
  const arrive = () => {
    tierUp();
    play(2);
    expect(onScreen).toBeNull();
    begin('arrival');
  };

  it('has its line in two breaths, at their seconds of the move, and nobody asks for it', () => {
    arrive();
    expect(wanted.move).toBeNull();
    expect(isUnderWay()).toBe(true);
    playTo(10.9);
    expect(onScreen).toBeNull();
    playTo(11.1);
    expect(onScreen).toEqual({ text: ARRIVAL_LINE, ...ARRIVED, move: 'arrival', breaths: 1 });
    playTo(22.3);
    expect(onScreen?.breaths).toBe(1);
    expect(owed('arrival')).toBe(true);
    playTo(22.5);
    expect(onScreen).toEqual({ text: ARRIVAL_LINE, ...ARRIVED, move: 'arrival', breaths: 2 });
    playTo(33.9);
    expect(onScreen?.leaves).toBeUndefined();
    expect(owed('arrival')).toBe(false);
    playTo(34.1);
    expect(onScreen).toMatchObject({ breaths: 2, leaves: 4000 });
    playTo(38.2);
    expect(onScreen).toBeNull();
    play(30);
    expect(heard).toEqual([ARRIVAL_LINE]);
    expect(isUnderWay()).toBe(false);
  });

  it('keeps line and picture together on a slow computer, and if it was made longer', () => {
    LASTS.arrival = 92;
    arrive();
    // Every frame takes a tenth of a second and counts as half of that.
    const slowly = (second: number) => {
      while (onTheWay.t < second) {
        goOn(0.05);
        vi.advanceTimersByTime(100);
      }
    };
    slowly(10.95);
    expect(onScreen).toBeNull();
    slowly(11.1);
    expect(onScreen?.breaths).toBe(1);
    slowly(22.35);
    expect(onScreen?.breaths).toBe(1);
    slowly(22.5);
    expect(onScreen?.breaths).toBe(2);
    slowly(33.95);
    expect(onScreen?.leaves).toBeUndefined();
    slowly(34.1);
    expect(onScreen?.leaves).toBe(4000);
  });

  it('makes what is on the screen give way, and all else waits until it is over', () => {
    buy(OTHER);
    play(1);
    expect(onScreen?.text).toBe(OTHER_LINE);
    tierUp();
    expect(onScreen?.leaves).toBeLessThan(1000);
    play(1);
    begin('arrival');
    playTo(45.9);
    expect(heard).toEqual([OTHER_LINE, ARRIVAL_LINE]);
    expect(onScreen).toBeNull();
    play(1);
    expect(onScreen?.text).toBe(OTHER_LINE);
  });

  it('hurries a line that is already going', () => {
    buy(OTHER);
    play((waveMs(OTHER_LINE) + staysMs(OTHER_LINE)) / 1000 + 0.5);
    expect(onScreen?.leaves).toBe(4000);
    askFor('arrival');
    begin('arrival');
    play(0.6);
    expect(onScreen).toBeNull();
  });

  it('begins again in the black on the next visit if it was cut off before its line could be read', () => {
    arrive();
    playTo(22);
    openAgain();
    expect(wanted).toEqual({ move: 'arrival', from: ARRIVE.again });
    play(5);
    expect(onScreen).toBeNull();
    begin('arrival');
    playTo(11.1);
    expect(onScreen?.breaths).toBe(1);
    playTo(33);
    openAgain();
    expect(wanted.move).toBeNull();
    expect(owed('arrival')).toBe(false);
  });

  it('brings the line again to someone who looked away, as long as it can still be read', () => {
    arrive();
    playTo(18);
    narrator.setPresent(false);
    expect(onScreen).toBeNull();
    narrator.setPresent(true);
    play(3);
    expect(onScreen?.breaths).toBe(1);
    // The second breath waits until the first can have been read.
    playTo(24);
    expect(onScreen?.breaths).toBe(1);
    playTo(33);
    expect(onScreen?.breaths).toBe(2);
    expect(owed('arrival')).toBe(false);
  });

  it('has its line on the way for whoever looks away and comes back, at whatever second', () => {
    for (const lessMovement of ['off', 'on'] as const) {
      storeApi.setState({ lessMovement });
      const { line, goes } = timesOf('arrival', lessMovement === 'on');
      for (let away = line[0] + 0.2; away < goes!.at; away += 0.4) {
        storeApi.getState().setNarrator();
        arrive();
        playTo(away);
        const read = !owed('arrival');
        // The move stands still meanwhile, the clock does not.
        narrator.setPresent(false);
        vi.advanceTimersByTime(8000);
        narrator.setPresent(true);
        playTo(goes!.at - 0.1);
        if (!read) expect(onScreen, `away at second ${away.toFixed(1)}`).toMatchObject({ move: 'arrival', breaths: 2 });
        expect(owed('arrival')).toBe(false);
        end();
        play(3);
      }
    }
  });

  it('is asked for if another tab has played on to T6', () => {
    tell({ currentTier: 5 });
    storeApi.getState().setNarrator({ due: [ARRIVED], quiet: [] });
    expect(wanted.move).toBeNull();
    tell();
    expect(wanted).toEqual({ move: 'arrival', from: ARRIVE.again });
    play(1);
    begin('arrival');
    playTo(11.1);
    expect(onScreen).toMatchObject({ text: ARRIVAL_LINE, move: 'arrival' });
  });

  it('is shown once more if all of it went by while nobody was there', () => {
    arrive();
    narrator.setPresent(false);
    playTo(30);
    narrator.setPresent(true);
    playTo(46);
    expect(heard).toEqual([]);
    narrator.setPresent(false);
    play(1);
    narrator.setPresent(true);
    expect(wanted).toEqual({ move: 'arrival', from: ARRIVE.again });
  });

  it('leaves its line to T6 at rest if it goes by too fast for reading, and does not begin again for it', () => {
    LASTS.arrival = 10;
    arrive();
    playTo(46);
    expect(heard).toEqual([]);
    play(2);
    expect(wanted.move).toBeNull();
    expect(onScreen).toMatchObject({ text: ARRIVAL_LINE, breaths: 1 });
    expect(onScreen?.move).toBeUndefined();
    // Without a move the second breath comes when the first can have been read.
    play(heardMs(breathsOf(ARRIVAL_LINE)[0]) / 1000);
    expect(onScreen?.breaths).toBe(2);
  });

  it('is not waited for for ever', () => {
    tierUp();
    play(COMES_WITHIN_MS / 1000 - 1);
    expect(onScreen).toBeNull();
    play(2);
    expect(onScreen?.text).toBe(ARRIVAL_LINE);
  });

  it('is not given up on the next visit while the picture is still black, however long that takes', () => {
    tierUp();
    storeApi.getState().setNarrator({ due: [ARRIVED, { of: OTHER, level: 1 }], quiet: [] });
    comingUp.now = true;
    openAgain();
    play(COMES_WITHIN_MS / 1000 + 30);
    expect(heard).toEqual([]);
    expect(wanted).toEqual({ move: 'arrival', from: ARRIVE.again });
    comingUp.now = false;
    play(1);
    begin('arrival');
    playTo(11.1);
    expect(onScreen).toMatchObject({ text: ARRIVAL_LINE, move: 'arrival' });
  });

  it('has the same line in its own times with less movement', () => {
    storeApi.setState({ lessMovement: 'on' });
    arrive();
    const { line, goes, rests } = timesOf('arrival', true);
    playTo(line[0] + 0.1);
    expect(onScreen?.breaths).toBe(1);
    playTo(line[1] - 0.1);
    expect(onScreen?.breaths).toBe(1);
    playTo(line[1] + 0.1);
    expect(onScreen?.breaths).toBe(2);
    playTo(goes!.at + 0.1);
    expect(onScreen?.leaves).toBe(1000 * goes!.seconds);
    expect(owed('arrival')).toBe(false);
    playTo(rests);
    expect(useMove.getState().move).toBeNull();
  });
});

describe('the crossing', () => {
  it('is asked for by buying Andromeda, and by no other purchase', () => {
    buy(OTHER);
    expect(wanted.move).toBeNull();
    expect(restingPlace()).toBe('P1');
    buy(ANDROMEDA_CARD);
    expect(wanted).toEqual({ move: 'crossing', from: 0 });
    // Bought, but nobody has been there.
    expect(restingPlace()).toBe('P1');
  });

  it('has its line as the view comes to rest, which stays when the screen is back', () => {
    buy(ANDROMEDA_CARD);
    play(0.1);
    begin('crossing');
    playTo(CROSS.line - 0.1);
    expect(onScreen).toBeNull();
    playTo(CROSS.line + 0.1);
    expect(onScreen).toEqual({ text: CROSSING_LINE, ...CROSSED, move: 'crossing' });
    playTo(overAt('crossing'));
    expect(useMove.getState()).toMatchObject({ move: null, left: 'P2' });
    play(0.5);
    expect(owed('crossing')).toBe(false);
    expect(onScreen?.leaves).toBeUndefined();
    play((waveMs(CROSSING_LINE) + staysMs(CROSSING_LINE) - heardMs(CROSSING_LINE)) / 1000);
    expect(onScreen?.leaves).toBe(4000);
    expect(restingPlace()).toBe('P2');
  });

  it('begins again on the next visit if it was cut off before its line could be read, and only then', () => {
    buy(ANDROMEDA_CARD);
    begin('crossing');
    playTo(CROSS.line + 1);
    openAgain();
    expect(restingPlace()).toBe('P1');
    expect(wanted).toEqual({ move: 'crossing', from: 0 });
    begin('crossing');
    playTo(40);
    play(1);
    openAgain();
    expect(wanted.move).toBeNull();
    expect(restingPlace()).toBe('P2');
  });

  it('sets out from beside Andromeda also if the dev panel has shown it before', () => {
    askFor('crossing');
    begin('crossing');
    playTo(60);
    expect(restingPlace()).toBe('P2');
    buy(ANDROMEDA_CARD);
    expect(restingPlace()).toBe('P1');
    expect(wanted).toEqual({ move: 'crossing', from: 0 });
  });

  it('is asked for if another tab has bought Andromeda, and this one was still in T5', () => {
    tell({ currentTier: 5 });
    storeApi.getState().setNarrator({ due: [CROSSED], quiet: [] });
    levels[ANDROMEDA_CARD] = 1;
    tell();
    expect(wanted.move).toBe('crossing');
    expect(restingPlace()).toBe('P1');
    play(2);
    expect(onScreen).toBeNull();
  });

  it('is not flown again if it went by while nobody was there: the line comes where the view is', () => {
    buy(ANDROMEDA_CARD);
    begin('crossing');
    narrator.setPresent(false);
    playTo(60);
    expect(useMove.getState().move).toBeNull();
    narrator.setPresent(true);
    expect(wanted.move).toBeNull();
    play(3);
    expect(onScreen).toMatchObject({ text: CROSSING_LINE, move: 'crossing' });
  });

  it('comes after the arrival if Andromeda was bought on the way to it', () => {
    tierUp();
    begin('arrival');
    playTo(30);
    buy(ANDROMEDA_CARD);
    expect(wanted.move).toBeNull();
    playTo(46);
    expect(wanted.move).toBe('crossing');
    play(1);
    expect(heard).toEqual([ARRIVAL_LINE]);
  });

  it('is waited for as well where T6 is only looked at, from the dev panel', () => {
    tell({ currentTier: 5 });
    storeApi.getState().setForcedTier(6);
    storeApi.getState().setNarrator({ due: [CROSSED], quiet: [] });
    expect(wanted.move).toBe('crossing');
    play(2);
    expect(onScreen).toBeNull();
    storeApi.getState().setForcedTier(null);
  });

  it('leaves its line to another tier, and does not hold it back for ever', () => {
    buy(ANDROMEDA_CARD);
    play(COMES_WITHIN_MS / 1000 - 1);
    expect(onScreen).toBeNull();
    play(2);
    expect(onScreen?.text).toBe(CROSSING_LINE);
    expect(onScreen?.move).toBeUndefined();
    // Then nobody needs to go there any more.
    play(heardMs(CROSSING_LINE) / 1000);
    expect(wanted.move).toBeNull();
    expect(restingPlace()).toBe('P2');

    storeApi.getState().setNarrator({ due: [CROSSED], quiet: [] });
    tell({ currentTier: 7 });
    openAgain();
    expect(wanted.move).toBeNull();
    play(3);
    expect(onScreen?.text).toBe(CROSSING_LINE);
  });

  it('gives way to a move that comes late, and is said there', () => {
    buy(ANDROMEDA_CARD);
    play(COMES_WITHIN_MS / 1000 + 1);
    expect(onScreen?.text).toBe(CROSSING_LINE);
    begin('crossing');
    play(1);
    expect(onScreen).toBeNull();
    playTo(CROSS.line + 0.2);
    expect(onScreen).toMatchObject({ text: CROSSING_LINE, move: 'crossing' });
  });
});

describe('the crossing that was cut off three times', () => {
  const COUNTS = countsAt('crossing', false, 0);
  const tries = () => storeApi.getState().narrator.due.find((line) => line.of === ANDROMEDA_CARD)?.tries;
  /** It is played up to this second, and the page is thrown away. */
  const cutOff = (second: number) => {
    expect(wanted).toEqual({ move: 'crossing', from: 0 });
    expect(restingPlace()).toBe('P1');
    begin('crossing');
    playTo(second);
    expect(owed('crossing')).toBe(true);
    openAgain();
  };
  const cutOffThreeTimes = () => {
    buy(ANDROMEDA_CARD);
    for (const second of [COUNTS + 0.1, 7, 17]) cutOff(second);
  };
  /** The view is on the other side from the first moment on, and nothing else is awaited. */
  const expectBeyond = () => {
    expect(wanted.move).toBeNull();
    expect(useMove.getState()).toMatchObject({ move: null, left: null });
    expect(restingPlace()).toBe('P2');
    expect(isUnderWay()).toBe(false);
  };

  it('is not played again, whenever that was: the view rests beyond, and the line comes there and is read', () => {
    const read = CROSS.line + heardMs(CROSSING_LINE) / 1000;
    for (const second of [COUNTS + 0.05, 5, 12, CROSS.line - 0.1, CROSS.line + 0.1, CROSS.seconds, read - 0.2]) {
      levels = {};
      storeApi.getState().setNarrator();
      buy(ANDROMEDA_CARD);
      for (let i = 0; i < 3; i++) cutOff(second);
      expectBeyond();
      play(2.4);
      expect(onScreen, `cut off at second ${second}`).toBeNull();
      play(0.2);
      expect(onScreen).toMatchObject({ text: CROSSING_LINE, of: ANDROMEDA_CARD, move: 'crossing' });
      play(heardMs(CROSSING_LINE) / 1000);
      expect(owed('crossing')).toBe(false);
      expect(onScreen?.leaves).toBeUndefined();
      play((waveMs(CROSSING_LINE) + staysMs(CROSSING_LINE) - heardMs(CROSSING_LINE)) / 1000 + 1);
      expect(onScreen).toMatchObject({ text: CROSSING_LINE, leaves: 4000 });
      heard = [];
      openAgain();
      expectBeyond();
      play(5);
      expect(heard).toEqual([]);
    }
  });

  it('is counted once one can see that the view moves: glances before that use nothing up', () => {
    for (const lessMovement of ['off', 'on'] as const) {
      storeApi.setState({ lessMovement });
      const counts = countsAt('crossing', lessMovement === 'on', 0);
      levels = {};
      openAgain({ due: [], quiet: [] });
      buy(ANDROMEDA_CARD);
      for (const second of [0, 0.05, counts / 2, counts - 0.1, counts - 0.1]) cutOff(second);
      expect(tries()).toBeUndefined();
      begin('crossing');
      playTo(counts + 0.05);
      expect(tries()).toBe(1);
      // Once, however long it goes on.
      playTo(timesOf('crossing', lessMovement === 'on').line[0] - 0.1);
      expect(tries()).toBe(1);
      playTo(60);
      expect(tries()).toBeUndefined();
      expect(owed('crossing')).toBe(false);
    }
  });

  it('does not come back if the line is cut off there, however often, and then holds no card back', () => {
    cutOffThreeTimes();
    const beyond = () => {
      const { narrator: { due }, speaking } = storeApi.getState(), names = upgradesForTier(UPGRADES, 6).map((u) => u.name);
      return cardsThere(names, levels, { due, speaking, move: useMove.getState().move }).includes('Triangulum');
    };
    for (let visit = 0; visit < 6; visit++) {
      expectBeyond();
      play(3);
      expect(onScreen).toMatchObject({ text: CROSSING_LINE, move: 'crossing' });
      expect(beyond()).toBe(visit >= 2);
      expect(holdsBack(onScreen)).toBe(visit >= 2 ? '' : ANDROMEDA_CARD);
      openAgain();
    }
    play(3 + heardMs(CROSSING_LINE) / 1000);
    expect(owed('crossing')).toBe(false);
    expect(beyond()).toBe(true);
  });

  it('goes on as the same try if the page was only hidden, also for a day', () => {
    buy(ANDROMEDA_CARD);
    begin('crossing');
    for (const [second, away] of [[4, 1000], [9, 60_000], [15, 24 * 60 * 60_000], [23, 5000]]) {
      playTo(second);
      narrator.setPresent(false);
      vi.advanceTimersByTime(away);
      narrator.setPresent(true);
      expect(useMove.getState().move).toBe('crossing');
      expect(onTheWay.t).toBeCloseTo(second, 0);
      expect(tries()).toBe(1);
    }
    // Too late for the line on the way: it comes when the view rests.
    play(20);
    expect(heard).toContain(CROSSING_LINE);
    expect(owed('crossing')).toBe(false);
    expect(restingPlace()).toBe('P2');
  });

  it('is counted from here on in a save from before there was a count', () => {
    levels[ANDROMEDA_CARD] = 1;
    tell();
    openAgain({ due: [{ ...CROSSED, begun: 7 }], quiet: [] });
    for (const second of [4, 4, 4]) cutOff(second);
    expectBeyond();
  });

  it('takes its count along: into a save code, to another tab, and one step back', async () => {
    buy(ANDROMEDA_CARD);
    cutOff(4);
    begin('crossing');
    playTo(4);
    const save = { ...serializeState(freshEngineState()), narrator: storeApi.getState().narrator };
    const { narrator: there } = (await readSaveCode(await writeSaveCode(save))) as typeof save;
    expect(there.due).toEqual([{ ...CROSSED, tries: 2 }]);
    // Another universe comes in between.
    openAgain({ due: [], quiet: [] });
    openAgain(there);
    cutOff(4);
    expectBeyond();
    // A tab that takes up what another one has saved does so without opening again.
    storeApi.getState().setNarrator({ due: [CROSSED], quiet: [] });
    expect(wanted.move).toBe('crossing');
    storeApi.getState().setNarrator(structuredClone({ ...there, due: [{ ...CROSSED, tries: 3 }] }));
    expectBeyond();
  });

  it('is not begun anew by a universe that has only just bought Andromeda', () => {
    cutOffThreeTimes();
    levels = {};
    openAgain({ due: [], quiet: [] });
    tell();
    expect(restingPlace()).toBe('P1');
    buy(ANDROMEDA_CARD);
    cutOff(1);
    expect(wanted.move).toBe('crossing');
  });

  it('is the same with less movement', () => {
    storeApi.setState({ lessMovement: 'on' });
    buy(ANDROMEDA_CARD);
    for (const second of [1.1, 2, timesOf('crossing', true).line[0] + 1]) cutOff(second);
    expectBeyond();
    play(3);
    expect(onScreen).toMatchObject({ text: CROSSING_LINE, move: 'crossing' });
  });

  it('is shown by the dev panel at any time, sets out from beside Andromeda, and counts nothing', () => {
    buy(ANDROMEDA_CARD);
    for (let i = 0; i < 5; i++) {
      showMove('crossing');
      expect(restingPlace()).toBe('P1');
      begin('crossing');
      playTo(4);
      end();
      expect(tries()).toBe(0);
    }
    openAgain();
    for (let i = 0; i < 3; i++) cutOff(4);
    expectBeyond();
    showMove('crossing');
    expect(wanted.move).toBe('crossing');
    expect(restingPlace()).toBe('P1');
    begin('crossing');
    playTo(4);
    expect(tries()).toBe(3);
    openAgain();
    expectBeyond();
  });

  it('follows the arrival that the dev panel shows, also after three tries, because that ends beside Andromeda', () => {
    cutOffThreeTimes();
    showMove('arrival');
    expect(wanted).toEqual({ move: 'arrival', from: 0 });
    begin('arrival');
    playTo(60);
    expect(restingPlace()).toBe('P1');
    cutOff(4);
    expect(tries()).toBe(3);
    expectBeyond();
  });

  it('has all its tries when Andromeda is bought, whatever the dev panel has shown before', () => {
    showMove('crossing');
    for (let i = 0; i < 4; i++) cutOff(4);
    expect(tries()).toBe(3);
    buy(ANDROMEDA_CARD);
    expect(tries()).toBeUndefined();
    for (let i = 0; i < 3; i++) cutOff(4);
    expectBeyond();
  });

  it('leaves its line without a place of its own where another tier is on stage', () => {
    cutOffThreeTimes();
    storeApi.getState().setForcedTier(4);
    play(3);
    expect(onScreen?.text).toBe(CROSSING_LINE);
    expect(onScreen?.move).toBeUndefined();
    storeApi.getState().setForcedTier(null);
  });
});

describe('the arrival that was cut off three times', () => {
  const [FIRST, SECOND] = breathsOf(ARRIVAL_LINE).map((breath) => heardMs(breath) / 1000), READ = ARRIVE.line[1] + SECOND;
  const line = () => storeApi.getState().narrator.due.find((d) => d.of === ARRIVAL), tries = () => line()?.tries;
  /** It is played up to this second, or for so long if it began later, and the page is thrown away. */
  const cutOff = (second: number, atLeast = 0) => {
    // The tier-up itself begins it. After that it is asked for.
    if (seq === tieredUp) expect(wanted.move).toBeNull();
    else expect(wanted).toEqual({ move: 'arrival', from: ARRIVE.again });
    begin('arrival');
    playTo(Math.max(second, onTheWay.t + atLeast));
    expect(owed('arrival')).toBe(true);
    openAgain();
    tell();
  };
  let tieredUp: number;
  const consolidate = () => {
    tierUp();
    tieredUp = seq;
  };
  const cutOffThreeTimes = () => {
    consolidate();
    for (const second of [4, 18, 23]) cutOff(second, 3.1);
    expect(tries()).toBe(3);
  };
  /** The view is beside Andromeda from the first moment on, and nothing else is awaited. */
  const expectAtRest = () => {
    expect(wanted.move).toBeNull();
    expect(useMove.getState()).toMatchObject({ move: null, left: null });
    expect(restingPlace()).toBe('P1');
    expect(isUnderWay()).toBe(false);
  };

  it('is not played again, whenever that was: the view rests beside Andromeda, and the line comes there in its two breaths and is read', () => {
    for (const second of [0, ARRIVE.line[0] - 0.1, ARRIVE.line[0] + 2.1, 18, ARRIVE.line[1] - 0.1, ARRIVE.line[1] + 0.1, READ - 0.1]) {
      openAgain({ due: [], quiet: [] });
      consolidate();
      for (let i = 1; i <= 3; i++) {
        cutOff(second, 3.05);
        expect(tries()).toBe(i);
      }
      expectAtRest();
      play(2.4);
      expect(onScreen, `cut off at second ${second}`).toBeNull();
      play(0.2);
      expect(onScreen).toMatchObject({ text: ARRIVAL_LINE, of: ARRIVAL, breaths: 1 });
      expect(onScreen?.move).toBeUndefined();
      play(FIRST);
      expect(onScreen).toMatchObject({ text: ARRIVAL_LINE, breaths: 2 });
      expect(owed('arrival')).toBe(true);
      play(SECOND);
      expect(owed('arrival')).toBe(false);
      expect(onScreen?.leaves).toBeUndefined();
      expectAtRest();
      openAgain();
      heard = [];
      expectAtRest();
      play(5);
      expect(heard).toEqual([]);
    }
  });

  it('is counted three seconds after it began, wherever that was: glances before that use nothing up', () => {
    for (const lessMovement of ['off', 'on'] as const) {
      storeApi.setState({ lessMovement });
      const still = lessMovement === 'on', { again } = timesOf('arrival', still);
      for (const from of [0, again]) {
        const counts = countsAt('arrival', still, from);
        openAgain({ due: from ? [ARRIVED] : [], quiet: [] });
        if (!from) tierUp();
        begin('arrival');
        expect(onTheWay.t).toBe(from);
        playTo(counts - 0.1);
        expect(tries()).toBeUndefined();
        playTo(counts + 0.05);
        expect(tries()).toBe(1);
      }
      openAgain({ due: [ARRIVED], quiet: [] });
      for (let i = 0; i < 6; i++) {
        begin('arrival');
        playTo(countsAt('arrival', still, again) - 0.1);
        openAgain();
      }
      expect(tries()).toBeUndefined();
      expect(wanted).toEqual({ move: 'arrival', from: ARRIVE.again });
      // Once, however long it goes on. It counts while its line stands, and that is heard all the same.
      begin('arrival');
      playTo(timesOf('arrival', still).goes!.at + 0.1);
      expect(owed('arrival')).toBe(false);
      play(20);
      expect(storeApi.getState().narrator.due).toEqual([]);
    }
  });

  it('does not come back if the line is cut off there, however often, and Andromeda goes on waiting for it', () => {
    cutOffThreeTimes();
    const names = upgradesForTier(UPGRADES, 6).map((u) => u.name);
    const there = () => cardsThere(names, levels, { due: storeApi.getState().narrator.due, speaking: holdsBack(onScreen), move: useMove.getState().move });
    for (let visit = 0; visit < 6; visit++) {
      expectAtRest();
      play(4);
      expect(onScreen).toMatchObject({ text: ARRIVAL_LINE, breaths: 1 });
      expect(there()).not.toContain(ANDROMEDA_CARD);
      openAgain();
    }
    play(3 + FIRST + SECOND);
    expect(owed('arrival')).toBe(false);
    // As long as the line stands, like those of the first five cards.
    expect(there()).not.toContain(ANDROMEDA_CARD);
    play(20);
    expect(onScreen).toBeNull();
    expect(there()).toContain(ANDROMEDA_CARD);
  });

  it('goes on as the same try if the page was only hidden, also for a day', () => {
    consolidate();
    begin('arrival');
    for (const [second, away] of [[4, 1000], [16, 24 * 60 * 60_000], [33, 5000]]) {
      playTo(second);
      narrator.setPresent(false);
      vi.advanceTimersByTime(away);
      narrator.setPresent(true);
      expect(useMove.getState().move).toBe('arrival');
      expect(tries() ?? 1).toBe(1);
    }
    playTo(46);
    expect(new Set(heard)).toEqual(new Set([ARRIVAL_LINE]));
    expect(owed('arrival')).toBe(false);
  });

  it('is asked for on return if all of it went by unseen, but not after three times: then its line comes at rest', () => {
    consolidate();
    for (let i = 1; i <= 3; i++) {
      begin('arrival');
      narrator.setPresent(false);
      playTo(46);
      expect(tries()).toBe(i);
      narrator.setPresent(true);
      expect(wanted.move).toBe(i < 3 ? 'arrival' : null);
    }
    play(2.6);
    expect(onScreen).toMatchObject({ text: ARRIVAL_LINE, breaths: 1 });
    expect(onScreen?.move).toBeUndefined();
  });

  it('is counted from here on in a save from before there was a count', () => {
    openAgain({ due: [{ ...ARRIVED, begun: 7 }], quiet: [] });
    for (let i = 0; i < 3; i++) cutOff(0, 4);
    expectAtRest();
  });

  it('takes its count along: into a save code, to another tab, and one step back', async () => {
    consolidate();
    cutOff(4);
    begin('arrival');
    playTo(ARRIVE.again + 4);
    const save = { ...serializeState(freshEngineState()), narrator: storeApi.getState().narrator };
    const { narrator: there } = (await readSaveCode(await writeSaveCode(save))) as typeof save;
    expect(there.due).toEqual([{ ...ARRIVED, begun: 1, tries: 2 }]);
    // Another universe comes in between.
    openAgain({ due: [], quiet: [] });
    openAgain(there);
    cutOff(0, 4);
    expectAtRest();
    // A tab that takes up what another one has saved does so without opening again.
    storeApi.getState().setNarrator({ due: [{ ...ARRIVED, tries: 2 }], quiet: [] });
    expect(wanted.move).toBe('arrival');
    storeApi.getState().setNarrator({ due: [{ ...ARRIVED, tries: 3 }], quiet: [] });
    expectAtRest();
    play(1);
    expect(onScreen).toMatchObject({ text: ARRIVAL_LINE, breaths: 1 });
  });

  it('is the same with less movement', () => {
    storeApi.setState({ lessMovement: 'on' });
    consolidate();
    for (const second of [0, 5, 10]) cutOff(second, 2.1);
    expectAtRest();
    play(3);
    expect(onScreen).toMatchObject({ text: ARRIVAL_LINE, breaths: 1 });
  });

  it('is shown by the dev panel at any time, and counts nothing', () => {
    // Before there was one, after one that was cut off, and after three.
    for (const before of [0, 1, 3]) {
      openAgain({ due: before ? [{ ...ARRIVED, tries: before }] : [], quiet: [] });
      for (let i = 0; i < 4; i++) {
        showMove('arrival');
        expect(wanted).toEqual({ move: 'arrival', from: 0 });
        begin('arrival');
        playTo(4);
        expect(tries()).toBe(before);
        end();
      }
      showMove('arrival');
      begin('arrival');
      playTo(READ + 0.1);
      expect(heard).toContain(ARRIVAL_LINE);
      expect(owed('arrival')).toBe(false);
    }
  });

  it('keeps its count while the dev panel shows the crossing', () => {
    openAgain({ due: [{ ...ARRIVED, tries: 3 }], quiet: [] });
    showMove('crossing');
    begin('crossing');
    playTo(4);
    expect(tries()).toBe(3);
  });

  it('has all its tries with a real tier-up, whatever the dev panel has shown before', () => {
    openAgain({ due: [{ ...ARRIVED, tries: 3 }], quiet: [] });
    showMove('arrival');
    begin('arrival');
    playTo(4);
    openAgain();
    consolidate();
    expect(tries()).toBeUndefined();
    for (let i = 0; i < 3; i++) cutOff(0, 4);
    expectAtRest();
  });

  it('is followed by the crossing as ever', () => {
    cutOffThreeTimes();
    heard = [];
    play(30);
    buy(ANDROMEDA_CARD);
    expect(wanted).toEqual({ move: 'crossing', from: 0 });
    expect(restingPlace()).toBe('P1');
    begin('crossing');
    playTo(60);
    expect(heard).toEqual([ARRIVAL_LINE, CROSSING_LINE]);
    expect(restingPlace()).toBe('P2');
  });

  describe('with Andromeda owned before its line was read', () => {
    it('is not spoken of any more, also not on a later visit', () => {
      cutOffThreeTimes();
      for (const spoken of [false, true]) {
        levels = {};
        openAgain({ due: [{ ...ARRIVED, tries: 3 }], quiet: [] });
        tell();
        play(spoken ? 4 : 1);
        expect(onScreen !== null).toBe(spoken);
        heard = [];
        buy(ANDROMEDA_CARD);
        if (spoken) expect(onScreen?.leaves).toBeLessThan(1000);
        play(1);
        expect(owed('arrival')).toBe(false);
        expect(wanted.move).toBe('crossing');
        begin('crossing');
        playTo(60);
        play(60);
        expect(heard.filter((text) => text === ARRIVAL_LINE)).toEqual([]);
      }
      // A save in which both are so.
      openAgain({ due: [{ ...ARRIVED, tries: 3 }], quiet: [] });
      heard = [];
      play(10);
      expect(heard).toEqual([]);
      expect(restingPlace()).toBe('P2');
    });

    it('is said on the arrival as long as that is still played, also on the third, and never at rest', () => {
      for (const tries of [0, 1, 2]) {
        levels = {};
        openAgain({ due: [{ ...ARRIVED, tries }], quiet: [] });
        tell();
        begin('arrival');
        playTo(ARRIVE.again + 5);
        buy(ANDROMEDA_CARD);
        play(0.1);
        expect(onScreen).toMatchObject({ text: ARRIVAL_LINE, move: 'arrival' });
        expect(onScreen?.leaves).toBeUndefined();
        // Also to someone who looks away for a moment.
        narrator.setPresent(false);
        narrator.setPresent(true);
        play(1);
        expect(onScreen).toMatchObject({ text: ARRIVAL_LINE, move: 'arrival' });
        playTo(READ + 0.1);
        expect(owed('arrival')).toBe(false);
      }
      // It went by unseen. Its line waits for the next time.
      openAgain({ due: [{ ...ARRIVED, tries: 1 }], quiet: [] });
      begin('arrival');
      narrator.setPresent(false);
      playTo(46);
      heard = [];
      end();
      openAgain({ due: storeApi.getState().narrator.due, quiet: [] });
      wanted.move = null;
      play(COMES_WITHIN_MS / 1000 + 10);
      expect(heard).toEqual([]);
      expect(owed('arrival')).toBe(true);
      openAgain();
      expect(wanted.move).toBe('arrival');
    });
  });
});

describe('quiet', () => {
  it('is not broken during a move, and is counted from its end', () => {
    play(40);
    askFor('crossing');
    begin('crossing');
    play(2, 0.5);
    narrator.touched();
    playTo(overAt('crossing'));
    expect(heard).toEqual([]);
    play(55, 0.5);
    expect(heard).toEqual([]);
    play(10, 0.5);
    expect(heard).toEqual(QUIET[6]);
  });

  it('leaves if a jump of the dev panel has made its line untrue', () => {
    while (!onScreen) play(0.5);
    expect(heard).toEqual(QUIET[6]);
    tell({ levels: { [ANDROMEDA_CARD]: 1 } });
    play(1);
    expect(onScreen).toBeNull();
  });
});
