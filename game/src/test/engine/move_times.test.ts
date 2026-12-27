// The two moves of T6 (scene/moves): when what happens, how their seconds are counted, and where
// they leave the view.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { storeApi } from '../../store';
import { ANDROMEDA_CARD, askFor, begin, end, goOn, LASTS, onTheWay, overAt, paceOf, useMove, wanted, type MoveName } from '../../scene/moves/moveState';
import { countsAt, LINE_DRAWS_TOGETHER, stillAt, timesOf } from '../../scene/moves/moveTimes';
import { restingPlace } from '../../scene/moves/owed';
import { ARRIVE, CROSS } from '../../scene/moves/ways';
import { breathsOf, heardMs, staysMs, waveMs, wordsOf, ARRIVAL } from '../../ui/narratorQueue';

const MOVES: MoveName[] = ['arrival', 'crossing'];
const ARRIVAL_LINE = wordsOf({ of: ARRIVAL, level: 6 });
const less = (on: boolean) => storeApi.setState({ lessMovement: on ? 'on' : 'off' });
/** Until the screen is back, in seconds of the clock. */
const playToItsEnd = (step = 1 / 60) => {
  let seconds = 0;
  for (; useMove.getState().move && seconds < 200; seconds += step) goOn(step);
  return seconds;
};

beforeEach(() => less(false));
afterEach(() => {
  end();
  useMove.setState({ left: null });
  Object.assign(wanted, { move: null, from: 0 });
  Object.assign(LASTS, { arrival: ARRIVE.seconds, crossing: CROSS.seconds });
  storeApi.setState({ lessMovement: 'device' });
});

describe('the times', () => {
  it('let the line of the arrival be read twice, with less movement too', () => {
    const breaths = breathsOf(ARRIVAL_LINE);
    expect(breaths).toHaveLength(2);
    for (const still of [false, true]) {
      const { line, goes } = timesOf('arrival', still);
      expect(line).toHaveLength(2);
      // The second breath not before the first can have been read, and then all of it stands.
      expect(1000 * (line[1] - line[0])).toBeGreaterThanOrEqual(heardMs(breaths[0]));
      expect(1000 * (goes!.at - line[0])).toBeGreaterThanOrEqual(waveMs(breaths[0]) + staysMs(ARRIVAL_LINE));
      expect(1000 * (goes!.at - line[1])).toBeGreaterThanOrEqual(waveMs(breaths[1]) + staysMs(breaths[1]));
    }
  });

  it('begin again before the line does', () => {
    for (const move of MOVES) for (const still of [false, true]) expect(timesOf(move, still).again).toBeLessThan(timesOf(move, still).line[0]);
  });

  it('count a move as tried once the view has set out, wherever it began, and before its line can have been read', () => {
    for (const move of MOVES) {
      expect(countsAt(move, false, 0)).toBe(3);
      for (const still of [false, true]) {
        const { again, line } = timesOf(move, still), breaths = breathsOf(wordsOf(move === 'arrival' ? { of: ARRIVAL, level: 6 } : { of: ANDROMEDA_CARD, level: 1 }));
        for (const from of [0, again]) expect(countsAt(move, still, from)).toBeLessThan(line[0] + heardMs(breaths[0]) / 1000);
      }
      // With less movement when the first picture has gone.
      expect(stillAt(move, countsAt(move, true, 0)).light).toBeLessThan(0.05);
    }
    // Out of the dark: when one sees where one is.
    expect(countsAt('arrival', false, ARRIVE.again)).toBe(ARRIVE.again + 3);
    expect(stillAt('arrival', countsAt('arrival', true, timesOf('arrival', true).again)).light).toBeGreaterThan(0.95);
  });

  it('draw the progress line together only while the view goes on to Andromeda', () => {
    expect(LINE_DRAWS_TOGETHER[1]).toBe(timesOf('arrival', false).rests);
    expect(LINE_DRAWS_TOGETHER[0]).toBeGreaterThan(timesOf('arrival', false).line[1]);
  });
});

describe('still pictures', () => {
  it('are three for the arrival and two for the crossing, and change only in the dark', () => {
    for (const [move, pictures] of [['arrival', [0, 26, 46]], ['crossing', [0, 24]]] as const) {
      const seen = [stillAt(move, 0)];
      for (let t = 0; t <= timesOf(move, true).rests; t += 0.01) {
        const now = stillAt(move, t), before = seen[seen.length - 1];
        if (now.shows !== before.shows) expect(now.light).toBeLessThan(0.05);
        expect(Math.abs(now.light - before.light)).toBeLessThan(0.05);
        seen.push(now);
      }
      expect([...new Set(seen.map((s) => s.shows))]).toEqual(pictures);
      expect(stillAt(move, 0).light).toBe(1);
      expect(stillAt(move, timesOf(move, true).rests).light).toBe(1);
    }
  });

  it('stand in full light for as long as the line does', () => {
    const { line, goes, again } = timesOf('arrival', true);
    for (let t = line[0]; t <= goes!.at + goes!.seconds; t += 0.05) expect(stillAt('arrival', t)).toEqual({ shows: 26, light: 1 });
    // Closed before, the next visit comes up out of the dark.
    expect(stillAt('arrival', again).light).toBeLessThan(0.05);
    expect(stillAt('arrival', again).shows).toBe(26);
  });
});

describe('a move', () => {
  it('counts its seconds, and gives the screen back at its end', () => {
    begin('arrival');
    expect(useMove.getState()).toMatchObject({ move: 'arrival', left: null });
    expect(playToItsEnd()).toBeCloseTo(46, 1);
    expect(useMove.getState()).toMatchObject({ move: null, left: 'P1' });
    begin('crossing');
    expect(playToItsEnd()).toBeCloseTo(overAt('crossing'), 1);
    expect(overAt('crossing')).toBeGreaterThanOrEqual(CROSS.seconds);
    expect(useMove.getState().left).toBe('P2');
  });

  it('begins where it was asked to, and cannot be asked for during another', () => {
    askFor('arrival', ARRIVE.again);
    begin('arrival');
    expect(onTheWay.t).toBe(ARRIVE.again);
    expect(wanted.move).toBeNull();
    askFor('crossing');
    expect(wanted.move).toBeNull();
    end();
    begin('arrival');
    expect(onTheWay.t).toBe(0);
  });

  it('takes as long as the dev panel says, and all its seconds go with it', () => {
    LASTS.arrival = 23;
    begin('arrival');
    expect(paceOf('arrival')).toBe(2);
    expect(playToItsEnd()).toBeCloseTo(23, 1);
    LASTS.crossing = 48;
    begin('crossing');
    const atRest = 1000 * (48 * (CROSS.line / CROSS.seconds));
    expect(1000 * playToItsEnd()).toBeGreaterThan(atRest);
  });

  it('is one of still pictures with less movement, in its own times', () => {
    less(true);
    LASTS.arrival = 23;
    askFor('arrival', ARRIVE.again);
    begin('arrival');
    expect(onTheWay).toEqual({ t: timesOf('arrival', true).again, still: true });
    expect(playToItsEnd()).toBeCloseTo(timesOf('arrival', true).rests - timesOf('arrival', true).again, 1);
    expect(restingPlace()).toBe('P1');
  });

  it('is over at once if less movement is chosen on the way', () => {
    begin('crossing');
    goOn(3);
    less(true);
    goOn(1 / 60);
    expect(useMove.getState()).toMatchObject({ move: null, left: 'P2' });
  });
});
