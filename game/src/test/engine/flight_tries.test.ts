// The first flight to the center of T5 when it is cut off again and again: the flight itself
// (scene/flight/flight.ts) without a graphics card, the narrator, and what is saved of both.

import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { showFlight } from '../../dev/showMove';
import type { DueLine, EngineSnapshot, NarratorMemory } from '../../engine';
import { serializeState } from '../../engine/save';
import { lookFrom } from '../../scene/components/localGroup/onStage';
import { awaitFirst, firstToCome } from '../../scene/flight/first';
import { LINE_BEFORE } from '../../scene/flight/flightPath';
import { atTheCenter, CENTER, useFlight, wanted } from '../../scene/flight/flightState';
import { begin, end, goOn, useMove } from '../../scene/moves/moveState';
import { SEEN_AFTER } from '../../scene/moves/moveTimes';
import { restOfT5 } from '../../scene/moves/ways';
import type { LayerHandle } from '../../scene/stage/layerHandle';
import { storeApi } from '../../store';
import { readSaveCode, writeSaveCode } from '../../store/saveCode';
import { Narrator, type Said } from '../../ui/narrator';
import { ARRIVAL, heardMs, wordsOf } from '../../ui/narratorQueue';
import { freshEngineState } from '../../workers/engineCore';

/** As scene/flight/flight.ts writes it. That file is built for a browser, and the types here have none. */
interface CenterFlight {
  frame(layer: LayerHandle, draws: unknown[], bloom: Record<string, number>, gl: THREE.WebGLRenderer, into: THREE.WebGLRenderTarget, delta: number): void;
  tapped(x: number, y: number): void;
  dispose(): void;
}
const FLIGHT = '../../scene/flight/flight';
const { CenterFlight } = (await import(/* @vite-ignore */ FLIGHT)) as { CenterFlight: new () => CenterFlight };

const FRAME = 0.05, WINDOW = { innerWidth: 1280, innerHeight: 720 };
const SGR_A = { of: CENTER, level: 1 }, LINE = wordsOf(SGR_A), READ = heardMs(LINE) / 1000;
const { seconds } = useFlight.getState();
/** The second at which its line begins, and the last at which nobody can have read it yet. */
const BEGINS = seconds.in - LINE_BEFORE, UNREAD = BEGINS + READ - 2 * FRAME;
const gl = { getRenderTarget: () => null, setRenderTarget: () => {}, compileAsync: () => Promise.resolve(), render: () => {} } as unknown as THREE.WebGLRenderer;

let narrator: Narrator, flight: CenterFlight | null, stopAwaiting: () => void, layer: LayerHandle;
let onScreen: Said | null, heard: string[], seq: number, levels: Record<string, number>, t: number;

const due = () => storeApi.getState().narrator.due.find((line) => line.of === CENTER);
const tries = () => due()?.tries;
const stage = () => useFlight.getState().stage;
const tell = (news: Partial<EngineSnapshot> = {}) => {
  seq += 1;
  storeApi.getState().applySnapshot({ seq, currentTier: 5, levels: { ...levels }, recentPurchase: null, recentTierUp: null, offlineReturn: null, ...news } as EngineSnapshot);
};
const buy = () => {
  levels[CENTER] = 1;
  tell({ recentPurchase: { name: CENTER, tier: 5, level: 1 } });
};
/** T5 comes on stage. */
const enterT5 = () => {
  const camera = new THREE.PerspectiveCamera(50, WINDOW.innerWidth / WINDOW.innerHeight, 0.1, 6000);
  lookFrom(camera, restOfT5(camera.aspect));
  layer = { tier: 5, scene: new THREE.Scene(), camera, taps: { owned: true, view: null } };
  flight = new CenterFlight();
  stopAwaiting = awaitFirst();
};
const open = () => {
  narrator = new Narrator((said) => {
    if (said && said.text !== onScreen?.text) heard.push(said.text);
    onScreen = said;
  }, {});
  enterT5();
};
const leaveT5 = () => {
  stopAwaiting();
  flight?.dispose();
  flight = null;
};
const saved = (): NarratorMemory => structuredClone(storeApi.getState().narrator);
/** The page is thrown away and opened again from what was saved, or from another save. */
const openAgain = (memory = saved()) => {
  narrator.stop();
  leaveT5();
  onScreen = null;
  heard = [];
  storeApi.getState().setNarrator(memory);
  tell();
  open();
};
const frame = () => {
  flight?.frame(layer, [], { strength: 1, radius: 1, threshold: 1 }, gl, {} as THREE.WebGLRenderTarget, FRAME);
  goOn(FRAME);
  vi.advanceTimersByTime(1000 * FRAME);
};
const play = (long: number) => {
  for (let i = 0; i < Math.round(long / FRAME); i++) frame();
};
/** Until the view sets out. */
const setsOut = () => {
  for (let i = 0; i < 200 && !stage(); i++) frame();
  expect(stage()).toBe('in');
  t = FRAME;
};
/** Until so many seconds after it did. */
const flyTo = (second: number) => {
  for (; t < second - 1e-6; t += FRAME) frame();
};
/** By itself the view sets out, and at this second the page is thrown away. */
const cutOff = (second: number) => {
  expect(firstToCome()).toBe(true);
  expect(wanted.flight).toBe('first');
  setsOut();
  flyTo(second);
  expect(due()).toBeDefined();
  openAgain();
};
const cutOffThreeTimes = () => {
  buy();
  for (const second of [SEEN_AFTER.moving + 0.1, 8, UNREAD]) cutOff(second);
};
const expectNoFlight = (long: number) => {
  expect(firstToCome()).toBe(false);
  for (let i = 0; i < Math.round(long / FRAME); i++) {
    expect(wanted.flight).toBeNull();
    expect(stage()).toBeNull();
    expect(atTheCenter.flying).toBe(false);
    frame();
  }
};
/** One tap on the middle of the galaxy, and the view sets out for a visit. */
const tapCenter = () => {
  play(3);
  const at = new THREE.Vector3().project(layer.camera);
  flight!.tapped((at.x * 0.5 + 0.5) * WINDOW.innerWidth, (0.5 - at.y * 0.5) * WINDOW.innerHeight);
  setsOut();
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('window', globalThis);
  for (const [name, value] of Object.entries(WINDOW)) vi.stubGlobal(name, value);
  [onScreen, heard, seq, levels, t] = [null, [], storeApi.getState().lastSeq, {}, 0];
  storeApi.setState({ lessMovement: 'off' });
  storeApi.getState().setNarrator();
  tell();
  open();
});
afterEach(() => {
  narrator.stop();
  leaveT5();
  end();
  storeApi.setState({ lessMovement: 'device' });
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('the first flight that was cut off three times', () => {
  it.each([SEEN_AFTER.moving + FRAME, 7, BEGINS - 0.1, BEGINS + 0.1, seconds.in, UNREAD])('does not begin again, whenever that was (second %f): T5 is there, and the line comes there and is read', (second) => {
    buy();
    for (let i = 1; i <= 3; i++) {
      cutOff(second);
      expect(tries()).toBe(i);
    }
    expectNoFlight(2.4);
    expect(onScreen).toBeNull();
    expectNoFlight(0.2);
    expect(onScreen).toMatchObject({ text: LINE, of: CENTER });
    expectNoFlight(READ);
    expect(due()).toBeUndefined();
    expect(onScreen?.leaves).toBeUndefined();
    openAgain();
    expectNoFlight(8);
    expect(heard).toEqual([]);
  });

  it('is counted once one can see that the view moves: glances before that use nothing up', () => {
    for (const lessMovement of ['off', 'on'] as const) {
      const counts = SEEN_AFTER[lessMovement === 'on' ? 'still' : 'moving'];
      storeApi.setState({ lessMovement });
      levels = {};
      openAgain({ due: [], quiet: [] });
      buy();
      for (const second of [FRAME, counts / 2, counts - 0.1, counts - 0.1, counts - 0.1]) cutOff(second);
      expect(tries()).toBeUndefined();
      setsOut();
      flyTo(counts - 0.1);
      expect(tries()).toBeUndefined();
      flyTo(counts + 0.1);
      expect(tries()).toBe(1);
      // Once, however long it goes on.
      play(0.2);
      expect(tries()).toBe(1);
      play(40);
      expect(heard).toEqual([LINE]);
      expect(due()).toBeUndefined();
    }
  });

  it('is the same flight the third time, though it is given up from its third second on', () => {
    const watched = () => {
      const seen: unknown[] = [];
      setsOut();
      for (let i = 0; i < 32 / FRAME; i++) {
        seen.push([stage(), atTheCenter.flying, atTheCenter.eye?.position.toArray(), onScreen?.text, onScreen?.leaves]);
        frame();
      }
      return seen;
    };
    buy();
    const first = watched();
    levels = {};
    openAgain({ due: [], quiet: [] });
    buy();
    for (const second of [4, 4]) cutOff(second);
    expect(watched()).toEqual(first);
    expect(due()).toBeUndefined();
  });

  it('does not come back if the line is cut off in T5, however often', () => {
    cutOffThreeTimes();
    for (let visit = 0; visit < 6; visit++) {
      expectNoFlight(4);
      expect(onScreen).toMatchObject({ text: LINE, of: CENTER });
      expect(tries()).toBe(3);
      openAgain();
    }
    expectNoFlight(3 + READ);
    expect(due()).toBeUndefined();
  });

  it('goes on as the same try if the page was only hidden, also for a day', () => {
    buy();
    setsOut();
    for (const [second, away] of [[4, 1000], [8, 24 * 60 * 60_000], [13, 5000]]) {
      flyTo(second);
      narrator.setPresent(false);
      vi.advanceTimersByTime(away);
      narrator.setPresent(true);
      expect(stage()).not.toBeNull();
      expect(tries()).toBe(1);
    }
    // Too late for the line before the hole: it comes in T5.
    play(20);
    expect(stage()).toBeNull();
    expect(heard).toContain(LINE);
    expect(due()).toBeUndefined();
  });

  it('is counted from here on in a save from before there was a count', () => {
    levels[CENTER] = 1;
    openAgain({ due: [{ ...SGR_A, begun: 7 }], quiet: [] });
    for (let i = 0; i < 3; i++) cutOff(4);
    expectNoFlight(3);
    expect(onScreen?.text).toBe(LINE);
  });

  it('takes its count along, into a save code and to another tab', async () => {
    buy();
    cutOff(4);
    setsOut();
    flyTo(4);
    const save = { ...serializeState(freshEngineState()), narrator: storeApi.getState().narrator };
    const { narrator: there } = (await readSaveCode(await writeSaveCode(save))) as typeof save;
    expect(there.due).toEqual([{ ...SGR_A, tries: 2 }]);
    openAgain({ due: [], quiet: [] });
    openAgain(there);
    cutOff(4);
    expectNoFlight(1);
    // A tab that takes up what another one has saved does so without opening again.
    openAgain({ due: [], quiet: [] });
    storeApi.getState().setNarrator({ due: [{ ...SGR_A, tries: 3 }], quiet: [] });
    expectNoFlight(3);
    expect(onScreen?.text).toBe(LINE);
    storeApi.getState().setNarrator({ due: [{ ...SGR_A, tries: 2 }], quiet: [] });
    expect(wanted.flight).toBe('first');
  });

  it('does not set out any more if another tab had the last try, or its line was read there, before this one did', () => {
    for (const there of [[{ ...SGR_A, tries: 3 }], []]) {
      levels[CENTER] = 1;
      openAgain({ due: [{ ...SGR_A, tries: 2 }], quiet: [] });
      frame();
      expect(wanted.flight).toBe('first');
      narrator.setPresent(false);
      vi.advanceTimersByTime(20_000);
      storeApi.getState().setNarrator({ due: there, quiet: [] });
      narrator.setPresent(true);
      expectNoFlight(3);
      expect(onScreen?.text).toBe(there.length ? LINE : undefined);
      expectNoFlight(READ);
      expect(due()).toBeUndefined();
    }
    // If there are tries left, it is still to come.
    openAgain({ due: [{ ...SGR_A, tries: 1 }], quiet: [] });
    storeApi.getState().setNarrator({ due: [{ ...SGR_A, tries: 2 }], quiet: [] });
    cutOff(4);
    expectNoFlight(1);
  });

  it('is the same with less movement', () => {
    storeApi.setState({ lessMovement: 'on' });
    buy();
    for (const second of [SEEN_AFTER.still + 0.1, 1.7, 3]) cutOff(second);
    expectNoFlight(3);
    expect(onScreen?.text).toBe(LINE);
  });

  it('is not begun anew by a universe that has only just bought Sagittarius A*', () => {
    cutOffThreeTimes();
    levels = {};
    openAgain({ due: [], quiet: [] });
    expectNoFlight(3);
    buy();
    cutOff(4);
    expect(tries()).toBe(1);
    expect(wanted.flight).toBe('first');
  });
});

describe('a visit', () => {
  it('goes there also after three tries, has the line there if that is still owed, and is no try', () => {
    cutOffThreeTimes();
    tapCenter();
    flyTo(BEGINS - 0.1);
    expect(onScreen).toBeNull();
    flyTo(BEGINS + 0.1);
    expect(onScreen).toMatchObject({ text: LINE, of: CENTER });
    expect(tries()).toBe(3);
    flyTo(seconds.in + seconds.there);
    expect(due()).toBeUndefined();
  });

  it('that a tap turns round leaves the line to T5', () => {
    cutOffThreeTimes();
    tapCenter();
    flyTo(BEGINS + 1);
    expect(onScreen?.text).toBe(LINE);
    flight!.tapped(1, 1);
    play(6);
    expect(stage()).toBeNull();
    expect(onScreen).toMatchObject({ text: LINE, of: CENTER });
    expect(onScreen?.leaves).toBeUndefined();
    expect(tries()).toBe(3);
  });

  it('never counts, and the first flight keeps the tries it had', () => {
    buy();
    cutOff(4);
    // The view comes back before the line can have been read, as on a slow visit to another page.
    setsOut();
    narrator.setPresent(false);
    play(28);
    narrator.setPresent(true);
    expect(tries()).toBe(2);
    for (let i = 0; i < 4; i++) {
      tapCenter();
      flyTo(5);
      flight!.tapped(1, 1);
      play(5.5);
      // The line may not be read meanwhile.
      narrator.setPresent(false);
      narrator.setPresent(true);
      expect(tries()).toBe(2);
    }
    openAgain();
    cutOff(4);
    expectNoFlight(1);
  });
});

describe('how long the way in and the way back take, for the music that sinks and comes back with the view', () => {
  /** Seconds until the view is home again. */
  const untilHome = () => {
    let seconds = 0;
    for (; atTheCenter.flying; seconds += FRAME) frame();
    return seconds;
  };
  const lasts = () => useFlight.getState().lasts;

  it('is said as soon as it sets out, and as soon as it turns', () => {
    buy();
    setsOut();
    expect(lasts()).toBe(13);
    while (stage() !== 'out') frame();
    expect(lasts()).toBe(9);
    expect(untilHome()).toBeCloseTo(9, 0);
  });

  it('is less if a tap turns the view round, and with less movement', () => {
    levels[CENTER] = 1;
    tell();
    tapCenter();
    flyTo(6);
    flight!.tapped(1, 1);
    expect(stage()).toBe('out');
    expect(lasts()).toBeLessThan(5);
    expect(untilHome()).toBeCloseTo(lasts(), 0);
    play(5);
    storeApi.setState({ lessMovement: 'on' });
    showFlight();
    setsOut();
    expect(lasts()).toBe(1.8);
    while (stage() !== 'out') frame();
    expect(lasts()).toBe(1.8);
  });
});

describe('Fly now in the dev panel', () => {
  it('flies at any time, owned or not, with its line each time, and counts nothing', () => {
    for (const owned of [0, 1]) {
      levels[CENTER] = owned;
      tell();
      for (let i = 0; i < 4; i++) {
        heard = [];
        showFlight();
        setsOut();
        // As the owner knows it: not cut short by a tap.
        flyTo(5);
        flight!.tapped(1, 1);
        expect(stage()).toBe('in');
        expect(tries()).toBe(0);
        play(40);
        expect(heard).toEqual([LINE]);
        expect(due()).toBeUndefined();
      }
    }
  });

  it('flies also after three tries, and what was counted stays', () => {
    cutOffThreeTimes();
    for (let i = 0; i < 3; i++) {
      showFlight();
      setsOut();
      flyTo(4);
      expect(tries()).toBe(3);
      openAgain();
    }
    expectNoFlight(1);
    showFlight();
    setsOut();
    flyTo(BEGINS + 0.1);
    expect(onScreen?.text).toBe(LINE);
  });

  it('uses up none of the tries of whoever buys Sagittarius A* afterwards', () => {
    for (const [before, left] of [[2, 'to come'], [4, 'given up']] as const) {
      levels = {};
      openAgain({ due: [], quiet: [] });
      showFlight();
      for (let i = 0; i < before; i++) cutOff(4);
      expect(firstToCome(), left).toBe(before < 4);
      // Owed or not, nobody is about to fly there at this moment.
      wanted.flight = null;
      buy();
      expect(tries()).toBeUndefined();
      expect(wanted.flight).toBe('first');
      for (let i = 0; i < 3; i++) cutOff(4);
      expectNoFlight(1);
    }
  });
});

describe('going on to T6 while the line is still owed', () => {
  const tierUp = () => {
    leaveT5();
    tell({ currentTier: 6, recentTierUp: { fromTier: 5, toTier: 6 } });
    begin('arrival');
  };
  const ARRIVED: DueLine = { of: ARRIVAL, level: 6 }, ARRIVAL_LINE = wordsOf(ARRIVED);

  it('has the arrival first with its own line, and then the other in T6, also if that was just being said', () => {
    for (const before of [1, 4]) {
      levels = {};
      openAgain({ due: [], quiet: [] });
      cutOffThreeTimes();
      play(before);
      expect(onScreen?.text).toBe(before > 2.5 ? LINE : undefined);
      heard = [];
      tierUp();
      expect(storeApi.getState().narrator.due).toMatchObject([ARRIVED, { ...SGR_A, tries: 3 }]);
      while (useMove.getState().move) frame();
      expect(heard).toEqual([ARRIVAL_LINE]);
      play(3 + READ);
      expect(heard).toEqual([ARRIVAL_LINE, LINE]);
      expect(storeApi.getState().narrator.due).toEqual([]);
    }
  });

  it('has it on a later visit, too, and no flight is waited for', () => {
    buy();
    cutOff(4);
    tierUp();
    while (useMove.getState().move) play(1);
    narrator.stop();
    onScreen = null;
    storeApi.getState().setNarrator(saved());
    narrator = new Narrator((said) => (onScreen = said), {});
    play(3);
    expect(onScreen).toMatchObject({ text: LINE, of: CENTER });
  });
});
