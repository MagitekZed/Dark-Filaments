// When the narrator speaks (ui/narrator.ts): after purchases and tier-ups, across a hidden
// page, and in quiet minutes.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EngineSnapshot, NarratorMemory } from '../../engine';
import { storeApi } from '../../store';
import { comingUp } from '../../scene/stage/drawing';
import { Narrator, type Said } from '../../ui/narrator';
import { ARRIVAL, heardMs, wordsOf } from '../../ui/narratorQueue';
import { QUIET_LINES } from '../../ui/quietLines';

const first = (of: string) => ({ of, level: 1 });
const MINUTE = 60_000;
let narrator: Narrator | undefined;
let heard: string[], onScreen: Said | null, seq: number;

const show = (said: Said | null) => {
  if (said && said.text !== onScreen?.text) heard.push(said.text);
  onScreen = said;
};
function start(quietLines: Record<number, readonly string[]> = {}) {
  narrator = new Narrator(show, quietLines);
  return narrator;
}
/** What the engine tells the page. */
const tell = (news: Partial<EngineSnapshot> = {}) => {
  seq += 1;
  storeApi.getState().applySnapshot({ seq, currentTier: 4, levels: {}, recentPurchase: null, recentTierUp: null, offlineReturn: null, ...news } as EngineSnapshot);
};
const buy = (name: string, level = 1) => tell({ recentPurchase: { name, tier: 4, level } });
const wait = (ms: number) => vi.advanceTimersByTime(ms);
const due = () => storeApi.getState().narrator.due;

beforeEach(() => {
  vi.useFakeTimers();
  heard = [];
  onScreen = null;
  seq = storeApi.getState().lastSeq;
  storeApi.getState().setNarrator();
});
afterEach(() => {
  narrator?.stop();
  comingUp.now = false;
  vi.useRealTimers();
});

describe('purchases', () => {
  it('speaks at once, and keeps the line until it can have been read', () => {
    start();
    buy('Dust Lane Density');
    const line = first('Dust Lane Density'), text = wordsOf(line);
    expect(onScreen).toEqual({ text, ...line });
    wait(heardMs(text) - 100);
    expect(due()).toEqual([{ ...line, begun: 1 }]);
    wait(200);
    expect(due()).toEqual([]);
    expect(onScreen?.text).toBe(text);
  });

  it('speaks all seven lines of a bulge bought in one go, one after another', () => {
    start();
    for (let level = 1; level <= 7; level++) buy('Galactic Bulge', level);
    wait(4 * MINUTE);
    expect(heard).toEqual([1, 2, 3, 4, 5, 6, 7].map((level) => wordsOf({ of: 'Galactic Bulge', level })));
    expect(onScreen).toBeNull();
    expect(due()).toEqual([]);
  });

  it('says nothing for a later level, or for a tier without a line, and is not cut short by one', () => {
    start();
    buy('Dust Lane Density', 2);
    wait(MINUTE);
    expect(heard).toEqual([]);
    buy('HII Region');
    tell({ currentTier: 9, recentTierUp: { fromTier: 8, toTier: 9 } });
    expect(onScreen?.leaves).toBeUndefined();
    wait(MINUTE);
    expect(heard).toEqual([wordsOf(first('HII Region'))]);
    expect(due()).toEqual([]);
  });
});

describe('a tier-up', () => {
  it('is spoken of first, and what it cut short comes again', () => {
    start();
    buy('Sagittarius B2');
    buy('HII Region');
    wait(1000);
    tell({ currentTier: 5, recentTierUp: { fromTier: 4, toTier: 5 } });
    expect(onScreen?.leaves).toBeLessThan(1000);
    wait(3 * MINUTE);
    const [cloud, region] = ['Sagittarius B2', 'HII Region'].map((name) => wordsOf(first(name)));
    expect(heard).toEqual([cloud, wordsOf({ of: ARRIVAL, level: 5 }), cloud, region]);
  });
});

describe('a page nobody sees', () => {
  it('is silent, and goes on afterwards with what was cut short', () => {
    const n = start();
    buy('Dust Lane Density');
    wait(1000);
    n.setPresent(false);
    expect(onScreen).toBeNull();
    buy('HII Region');
    wait(MINUTE);
    expect(heard).toHaveLength(1);
    n.setPresent(true);
    wait(MINUTE);
    expect(heard.slice(1)).toEqual([wordsOf(first('Dust Lane Density')), wordsOf(first('HII Region'))]);
  });

  it('does not let one line keep all others from one who only ever looks in for some seconds', () => {
    const n = start(), [long, other] = ['Sagittarius B2', 'HII Region'].map((name) => wordsOf(first(name)));
    n.setPresent(false);
    buy('Sagittarius B2');
    buy('HII Region');
    for (let visit = 0; visit < 6; visit++) {
      n.setPresent(true);
      wait(5000);
      n.setPresent(false);
      wait(MINUTE);
    }
    expect(heard).toEqual([long, long, long, other, other, other]);
    // With time enough both are heard, each once.
    n.setPresent(true);
    wait(2 * MINUTE);
    expect(heard.slice(6)).toEqual([long, other]);
    expect(due()).toEqual([]);
  });

  it('speaks what a saved universe still had to say, and stops for another universe', () => {
    storeApi.getState().setNarrator({ due: [first('Something renamed'), first('Active Nucleus'), first('HII Region')], quiet: [] });
    start();
    expect(onScreen).toBeNull();
    wait(5000);
    expect(onScreen?.of).toBe('Active Nucleus');
    expect(due()).toHaveLength(2);
    storeApi.getState().setNarrator();
    expect(onScreen).toBeNull();
    wait(MINUTE);
    expect(heard).toHaveLength(1);
  });

  it('says nothing beside a picture that is not there yet, at the start or in another universe', () => {
    storeApi.getState().setNarrator({ due: [first('Active Nucleus')], quiet: [] });
    comingUp.now = true;
    start();
    wait(MINUTE);
    buy('HII Region');
    wait(MINUTE);
    expect(heard).toEqual([]);
    comingUp.now = false;
    wait(300);
    expect(onScreen?.of).toBe('Active Nucleus');
    // Its scene is put on stage a moment after the save was read.
    storeApi.getState().setNarrator({ due: [first('Subhalo')], quiet: [] });
    expect(onScreen).toBeNull();
    comingUp.now = true;
    wait(10_000);
    expect(onScreen).toBeNull();
    comingUp.now = false;
    wait(300);
    expect(onScreen?.of).toBe('Subhalo');
  });

  it('leaves out of a damaged memory what it cannot use', () => {
    const damaged = (memory: unknown) => storeApi.getState().setNarrator(memory as NarratorMemory);
    const line = first('Active Nucleus');
    damaged({ due: [null, line, { of: 3, level: 1 }, { ...line, tries: 'often' }, 'Subhalo'], quiet: ['4.2', null, 'A whole text.'] });
    expect(storeApi.getState().narrator).toEqual({ due: [line], quiet: ['4.2'] });
    damaged({ due: 'Active Nucleus', quiet: 7 });
    expect(storeApi.getState().narrator).toEqual({ due: [], quiet: [] });
  });
});

describe('a quiet minute', () => {
  const LINES = { 4: ['The first made-up line.', 'The second made-up line.', 'The third made-up line.'] };
  const quiet = () => storeApi.getState().narrator.quiet;
  /** Stays away for so many minutes, comes back, and plays for five. */
  const visit = (n: Narrator, away: number) => {
    n.setPresent(false);
    wait(away * MINUTE);
    n.setPresent(true);
    for (let i = 0; i < 10; i++) {
      wait(MINUTE / 2);
      n.touched();
    }
  };

  it('brings one line per visit, and never the same twice', () => {
    tell();
    const n = start(LINES);
    wait(0.9 * MINUTE);
    expect(heard).toEqual([]);
    wait(4 * MINUTE);
    expect(heard).toEqual(LINES[4].slice(0, 1));
    visit(n, 5); // too short to make it another visit
    expect(heard).toHaveLength(1);
    visit(n, 11);
    visit(n, 11);
    visit(n, 11);
    expect(heard).toEqual(LINES[4]);
    expect(quiet()).toEqual(['4.1', '4.2', '4.3']);
  });

  it('does not come while somebody is tapping', () => {
    tell();
    const n = start(LINES);
    for (let i = 0; i < 200; i++) {
      wait(1000);
      n.touched();
    }
    expect(heard).toEqual([]);
    wait(25_000);
    expect(heard).toHaveLength(1);
  });

  it('makes way for a purchase, and what was cut short comes on another visit', () => {
    tell();
    const n = start(LINES);
    wait(MINUTE + 1000);
    expect(onScreen?.text).toBe(LINES[4][0]);
    buy('Dust Lane Density');
    wait(700);
    expect(onScreen?.of).toBe('Dust Lane Density');
    expect(quiet()).toEqual([]);
    wait(3 * MINUTE);
    expect(heard).toHaveLength(2);
    visit(n, 11);
    expect(heard.slice(2)).toEqual([LINES[4][0]]);
    expect(quiet()).toEqual(['4.1']);
  });

  it('makes way for the first purchase, which then has its time', () => {
    tell();
    start(LINES);
    wait(MINUTE + 1000);
    buy('Dust Lane Density');
    wait(700);
    buy('Active Nucleus');
    wait(700);
    expect(onScreen).toEqual({ text: wordsOf(first('Dust Lane Density')), ...first('Dust Lane Density') });
  });

  it('is counted from the last purchase and the last line', () => {
    start(LINES);
    wait(0.8 * MINUTE);
    buy('Dust Lane Density');
    wait(0.8 * MINUTE);
    buy('Dust Lane Density', 2);
    wait(0.9 * MINUTE);
    expect(heard).toHaveLength(1);
    wait(0.3 * MINUTE);
    expect(heard).toHaveLength(2);
  });

  it('is only one while somebody is there', () => {
    const n = start(LINES);
    for (const name of ['Dust Lane Density', 'HII Region', 'Proper Motion', 'Spiral Density Wave', 'High-Velocity Cloud', 'Globular Cluster', 'Active Nucleus', 'Sagittarius B2', 'Open Cluster', 'Subhalo', 'RR Lyrae', 'Heliopause', 'Solar Wind']) buy(name);
    wait(8 * MINUTE);
    expect(heard).toHaveLength(13);
    n.touched();
    wait(25_000);
    expect(heard).toHaveLength(14);
  });

  it('stays silent without lines', () => {
    tell();
    start();
    wait(30 * MINUTE);
    expect(heard).toEqual([]);
  });

  it('has lines of its own in every tier that is built, each written once', () => {
    const all = Object.values(QUIET_LINES).flat();
    expect(Object.keys(QUIET_LINES)).toEqual(['1', '2', '3', '4', '5', '6']);
    expect(new Set(all).size).toBe(all.length);
    for (const line of all) expect(line).not.toMatch(/!|\b[Yy]ou(rs?)?\b|\bI\b/);
  });
});
