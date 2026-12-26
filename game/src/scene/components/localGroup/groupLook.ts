// localGroup/groupLook.ts — what the player owns → what is there of each thing in T6, and what of
// it is there on the way from T5. PURE.
//
// Everything is built once at full size. A purchase only moves a number: 3.4 levels means that
// three are there and the fourth has come 40 % of the way.
//
// Unit-tested in src/test/engine/t6_look.test.ts.

import { UPGRADES } from '../../../engine/data';
import { glideTo, type Glide } from '../../hooks/useGlide';

/** The cards of T6 in the author's order. */
export const ORDER = [
  'Local Group Coupling', 'Circumgalactic Medium', 'Classical Novae', 'Magellanic Clouds', 'Dwarf Galaxies', 'Magellanic Stream',
  'Andromeda', 'Triangulum', 'NGC 604', 'Tidal Streams', 'Council of Giants',
] as const;
export type Card = (typeof ORDER)[number];
/** How many levels of each the engine sells. */
export const CARDS = Object.fromEntries(ORDER.map((card) => [card, UPGRADES.find((u) => u.name === card)!.maxLevels])) as Record<Card, number>;
export type Levels = Record<string, number>;

/** How much there is of each, from 0 to 1 unless it says otherwise. */
interface GroupLook {
  /** Clouds of hydrogen toward Triangulum, 0 to 9. */
  hydrogen: number;
  /** Layers of thin gas around each of the two, 0 to 6. */
  gas: { andromeda: number; ours: number };
  /** Novae that may burn at a time, 0 to 6. */
  novae: number;
  /** 0: two pale patches. */
  clouds: number;
  dwarfs: number[];
  /** Bridge, Stream, Leading Arm. */
  magellanic: number[];
  /** 0: a pale galaxy. */
  triangulum: number;
  ngc604: number;
  tidal: number[];
  giants: number[];
}

const clamp = (x: number) => Math.min(1, Math.max(0, x));
/** Of a card with a thing for each level: how much there is of each. */
const each = (level: number, many: number) => Array.from({ length: many }, (_, i) => clamp(level - i));
const sum = (all: number[]) => all.reduce((a, b) => a + b, 0);

export function groupLook(levels: Levels): GroupLook {
  const of = (card: Card) => Math.min(CARDS[card], Math.max(0, levels[card] ?? 0));
  // In turn: Andromeda's first, then ours, and so on. The last layer of each leans into the other's.
  const layers = each(of('Circumgalactic Medium'), CARDS['Circumgalactic Medium']);
  return {
    hydrogen: of('Local Group Coupling'),
    gas: { andromeda: sum(layers.filter((_, i) => i % 2 === 0)), ours: sum(layers.filter((_, i) => i % 2 === 1)) },
    novae: of('Classical Novae'),
    clouds: of('Magellanic Clouds'),
    dwarfs: each(of('Dwarf Galaxies'), CARDS['Dwarf Galaxies']),
    magellanic: each(of('Magellanic Stream'), CARDS['Magellanic Stream']),
    triangulum: of('Triangulum'),
    ngc604: of('NGC 604') * of('Triangulum'),
    tidal: each(of('Tidal Streams'), CARDS['Tidal Streams']),
    giants: each(of('Council of Giants'), CARDS['Council of Giants']),
  };
}

/** Seconds for one level to come, nearly all of it. What is not here is there at once: a nova
 *  flares by itself, and Andromeda was there from the start. */
const COMES: Partial<Record<Card, number>> = {
  'Local Group Coupling': 3.5, 'Circumgalactic Medium': 4.5, 'Magellanic Clouds': 4.5, 'Dwarf Galaxies': 3.5, 'Magellanic Stream': 6,
  Triangulum: 7, 'NGC 604': 4.5, 'Tidal Streams': 6, 'Council of Giants': 3.5,
};

/** Brings the levels that are seen to those that are owned. What a save brought along is there
 *  from the start. */
export class GroupShown {
  /** What is seen of each card, in levels. */
  readonly levels: Levels = {};
  private readonly glides = Object.fromEntries(ORDER.map((card) => [card, { now: 0, speed: 0 }])) as Record<Card, Glide>;
  private owned: Levels | null = null;

  /** @returns the cards with levels that were not there a moment ago, and how many they have now */
  step(owned: Levels, dt: number): Array<{ card: Card; level: number }> {
    const fresh: Array<{ card: Card; level: number }> = [];
    for (const card of ORDER) {
      const glide = this.glides[card], level = owned[card] ?? 0, before = this.owned?.[card] ?? 0, seconds = COMES[card];
      if (this.owned && level > before) fresh.push({ card, level });
      if (this.owned && seconds && level >= before) glideTo(glide, level, seconds, dt);
      else Object.assign(glide, { now: level, speed: 0 });
      this.levels[card] = glide.now;
    }
    this.owned = Object.fromEntries(ORDER.map((card) => [card, owned[card] ?? 0]));
    return fresh;
  }
}

/** On the way from T5: how much there still is of what only T5 shows, how far its small galaxies
 *  have gone to their places in T6, and how much there is of what only T6 shows. */
export interface OnArrival {
  onlyT5: number;
  slid: number;
  onlyT6: number;
}
export const ARRIVED: OnArrival = { onlyT5: 0, slid: 1, onlyT6: 1 };
const smooth = (t: number, from: number, to: number) => {
  const x = clamp((t - from) / (to - from));
  return x * x * (3 - 2 * x);
};
/** At second `t` of the arrival (moves/ways.ts). At 0 the picture is T5's own. */
export const onArrival = (t: number): OnArrival => ({ onlyT5: 1 - smooth(t, 0.4, 3.4), slid: smooth(t, 3, 12.5), onlyT6: smooth(t, 3, 11) });
