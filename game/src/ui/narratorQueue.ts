// ui/narratorQueue.ts — which purchases the narrator speaks of, in what order, and for how
// long. PURE. Unit-tested in src/test/engine/narrator_queue.test.ts.
//
// Every line written for a purchase is spoken once in a universe: of most upgrades the one
// for the first purchase, of Galactic Bulge one for each of its seven levels.

import { UPGRADES } from '../engine';
import type { DueLine, Upgrade } from '../engine';
import { TIER_UP_LINES } from './narratorLines';

/** What an arrival's line is `of`; its level is the tier. */
export const ARRIVAL = 'arrival';

const BY_NAME = new Map<string, Upgrade>(UPGRADES.map((u) => [u.name, u]));

/** The words of a line, or '' where none were written. */
export function wordsOf({ of, level }: DueLine): string {
  if (of === ARRIVAL) return TIER_UP_LINES[level] ?? '';
  const upgrade = BY_NAME.get(of);
  if (upgrade?.descByLevel) return upgrade.descByLevel[level - 1] ?? '';
  return (level === 1 && upgrade?.desc) || '';
}

/** An arrival first, then the named things, then the rest. */
const rank = ({ of }: DueLine): number => (of === ARRIVAL ? 0 : BY_NAME.get(of)?.maxLevels === 1 ? 1 : 2);

/** Where a line stops for breath there is a line break in its text. What comes after it lights up
 *  later, in a wave of its own (narrator.ts), under the rest. */
export const breathsOf = (text: string): string[] => text.split('\n');

/** The same line, however often it was begun or tried. */
export const sameLine = (a: DueLine, b: DueLine): boolean => a.of === b.of && a.level === b.level;

/** Adds a line to those due, after all of its own rank. Only the latest arrival counts. */
export function addLine(due: readonly DueLine[], line: DueLine): DueLine[] {
  if (due.some((d) => sameLine(d, line))) return [...due];
  const kept = due.filter((d) => line.of !== ARRIVAL || d.of !== ARRIVAL);
  const at = kept.findIndex((d) => rank(d) > rank(line));
  return at < 0 ? [...kept, line] : [...kept.slice(0, at), line, ...kept.slice(at)];
}

/** A line that a short visit cuts off begins anew in the next one. Whoever never stays long enough would
 *  get the same one for ever. So after so many times the others have their turn first, and no card
 *  waits for it any more (cards.ts). It is still due until it has been heard. Only for the line
 *  of an arrival a card does wait, however often. */
const TIMES = 3;
const turns = ({ begun = 0 }: DueLine): number => Math.floor(begun / TIMES);
export const givesWay = (line: DueLine): boolean => line.of !== ARRIVAL && turns(line) > 0;
export const inTurn = (due: readonly DueLine[]): DueLine[] => [...due].sort((a, b) => turns(a) - turns(b));
/** The way to where a line belongs was tried as often, and cut off each time: it is not shown again. */
export const givenUp = ({ tries = 0 }: DueLine): boolean => tries >= TIMES;

// ── how long, in ms ─────────────────────────────────────────────────────────

const words = (text: string): number => text.split(/\s+/).length;

/** The wave of light crosses the words about as fast as one reads. */
export const waveMs = (text: string): number => 400 + 115 * words(text);
/** Then they stand, long enough to be read twice. */
export const staysMs = (text: string): number => Math.max(8000, 500 * words(text));
/** From the start of the wave until they can have been read once. A line cut short before
 *  that is spoken again. */
export const heardMs = (text: string): number => 1000 + 260 * words(text);
