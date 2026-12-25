// The line of Sagittarius A* and the flight to it (ui/narrator.ts, scene/flight): it is
// spoken before the dark, once, and what else there is to say waits until the view is back.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EngineSnapshot } from '../../engine';
import { awaitFirst, firstToCome } from '../../scene/flight/first';
import { LINE_BEFORE } from '../../scene/flight/flightPath';
import { atTheHole, CENTER, flyToCenter, useFlight, wanted } from '../../scene/flight/flightState';
import { storeApi } from '../../store';
import { Narrator, type Said } from '../../ui/narrator';
import { wordsOf } from '../../ui/narratorQueue';

const line = (of: string) => wordsOf({ of, level: 1 });
const OTHER = 'Dust Lane Density';
const { seconds } = useFlight.getState();
/** In ms: the way in until the line is asked for, and from then until the view leaves. */
const COMING = 1000 * (seconds.in - LINE_BEFORE), STAYS = 1000 * (LINE_BEFORE + seconds.there);
let narrator: Narrator, onScreen: Said | null, heard: string[], seq: number;

const buy = (name: string) => {
  seq += 1;
  storeApi.getState().applySnapshot({ seq, currentTier: 5, levels: {}, recentPurchase: { name, tier: 5, level: 1 }, recentTierUp: null, offlineReturn: null } as unknown as EngineSnapshot);
};
const stage = (now: 'in' | 'there' | 'out' | null, stays = STAYS) => {
  wanted.flight = null;
  atTheHole.stays = stays / 1000;
  useFlight.setState({ stage: now });
};

beforeEach(() => {
  vi.useFakeTimers();
  [onScreen, heard, seq] = [null, [], storeApi.getState().lastSeq];
  storeApi.getState().setNarrator();
  narrator = new Narrator((said) => {
    if (said && said.text !== onScreen?.text) heard.push(said.text);
    onScreen = said;
  }, {});
});
afterEach(() => {
  narrator.stop();
  stage(null);
  vi.useRealTimers();
});

it('waits for the view to be there, and goes while it goes back', () => {
  buy(CENTER);
  flyToCenter('first');
  vi.advanceTimersByTime(1000);
  expect(onScreen).toBeNull();
  stage('in');
  vi.advanceTimersByTime(COMING);
  expect(onScreen).toBeNull();
  stage('there');
  expect(onScreen?.text).toBe(line(CENTER));
  vi.advanceTimersByTime(STAYS);
  expect(onScreen?.leaves).toBeUndefined();
  stage('out');
  vi.advanceTimersByTime(1300);
  expect(onScreen).toBeNull();
  vi.advanceTimersByTime(5000);
  stage(null);
  vi.advanceTimersByTime(60_000);
  expect(heard).toEqual([line(CENTER)]);
});

it('makes the line on screen give way, and that one comes again afterwards', () => {
  buy(OTHER);
  expect(onScreen?.text).toBe(line(OTHER));
  vi.advanceTimersByTime(1000);
  buy(CENTER);
  stage('in');
  vi.advanceTimersByTime(COMING);
  expect(onScreen).toBeNull();
  stage('there');
  expect(onScreen?.text).toBe(line(CENTER));
  vi.advanceTimersByTime(STAYS);
  stage('out');
  vi.advanceTimersByTime(8000);
  stage(null);
  vi.advanceTimersByTime(5000);
  expect(heard).toEqual([line(OTHER), line(CENTER), line(OTHER)]);
});

it('comes again in T5 if a tap has turned the view round before it can have been read', () => {
  buy(CENTER);
  stage('in');
  vi.advanceTimersByTime(COMING);
  stage('there');
  vi.advanceTimersByTime(2000);
  stage('out');
  vi.advanceTimersByTime(4600);
  expect(onScreen).toBeNull();
  stage(null);
  vi.advanceTimersByTime(300);
  expect(onScreen?.text).toBe(line(CENTER));
});

it('waits for T5 if it can no longer be read before the view leaves', () => {
  buy(CENTER);
  stage('in');
  narrator.setPresent(false);
  stage('there');
  atTheHole.stays = 2;
  narrator.setPresent(true);
  vi.advanceTimersByTime(3000);
  expect(onScreen).toBeNull();
  stage('out');
  vi.advanceTimersByTime(5000);
  expect(heard).toEqual([]);
  stage(null);
  vi.advanceTimersByTime(300);
  expect(onScreen?.text).toBe(line(CENTER));
});

it('is spoken in T5 if there is no flight', () => {
  buy(CENTER);
  vi.advanceTimersByTime(500);
  expect(onScreen?.text).toBe(line(CENTER));
});

describe('the first flight', () => {
  /** What a page thrown away and opened again leaves of it: the saved memory. */
  const openAgain = () => {
    const saved = structuredClone(storeApi.getState().narrator);
    narrator.stop();
    stage(null);
    onScreen = null;
    storeApi.getState().setNarrator(saved);
    narrator = new Narrator((said) => (onScreen = said), {});
  };

  it('is asked for by the purchase, and by no other', () => {
    const stop = awaitFirst();
    buy(OTHER);
    expect(wanted.flight).toBeNull();
    buy(CENTER);
    expect(wanted.flight).toBe('first');
    stop();
  });

  it('begins again on the next visit if it was cut off before its line could be read', () => {
    let stop = awaitFirst();
    buy(CENTER);
    stage('in');
    vi.advanceTimersByTime(COMING);
    stage('there');
    vi.advanceTimersByTime(1000);
    stop();
    openAgain();
    expect(firstToCome()).toBe(true);
    // T5 is not on stage yet.
    vi.advanceTimersByTime(6000);
    expect(onScreen).toBeNull();
    stop = awaitFirst();
    expect(wanted.flight).toBe('first');
    vi.advanceTimersByTime(5000);
    expect(onScreen).toBeNull();
    stage('there');
    vi.advanceTimersByTime(300);
    expect(onScreen?.text).toBe(line(CENTER));
    stop();
  });

  it('leaves its line to another tier, and does not hold it back for ever', () => {
    for (const [tier, after] of [[6, 3000], [5, 31_000]]) {
      buy(CENTER);
      openAgain();
      storeApi.getState().applySnapshot({ ...storeApi.getState().snapshot!, seq: (seq += 1), currentTier: tier, recentPurchase: null });
      vi.advanceTimersByTime(after);
      expect(onScreen?.text).toBe(line(CENTER));
      narrator.stop();
      storeApi.getState().setNarrator();
      narrator = new Narrator((said) => (onScreen = said), {});
    }
  });

  it('does not begin again once its line has been read, also if the way back is cut off', () => {
    let stop = awaitFirst();
    buy(CENTER);
    stage('in');
    vi.advanceTimersByTime(COMING);
    stage('there');
    vi.advanceTimersByTime(STAYS);
    stage('out');
    stop();
    openAgain();
    expect(firstToCome()).toBe(false);
    stop = awaitFirst();
    expect(wanted.flight).toBeNull();
    stop();
  });
});
