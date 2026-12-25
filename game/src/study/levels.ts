// study/levels.ts — from what is bought to what is seen. PURE.
//
// The state all drawing agents share: { levels: { name: how many } }. A level may be a fraction:
// 3.4 means three are there and the fourth has come 40 % of the way. So one number per card is all
// a purchase has to move.

export const CARDS = {
  'Local Group Coupling': 9, 'Circumgalactic Medium': 12, 'Classical Novae': 6, 'Magellanic Clouds': 1, 'Dwarf Galaxies': 8,
  'Magellanic Stream': 3, Andromeda: 1, Triangulum: 1, 'NGC 604': 1, 'Tidal Streams': 9, 'Council of Giants': 4,
} as const;
export type Card = keyof typeof CARDS;
export interface State { levels: Partial<Record<Card, number>> }
export const ORDER = Object.keys(CARDS) as Card[];
/** Cards nobody needs to leave the tier. */
export const EXTRAS: readonly Card[] = ['Magellanic Stream', 'NGC 604', 'Tidal Streams'];

export const nothing = (): State => ({ levels: {} });
export const everything = (): State => ({ levels: { ...CARDS } });
export const needed = (): State => ({ levels: Object.fromEntries(ORDER.map((c) => [c, EXTRAS.includes(c) ? 0 : CARDS[c]])) });

/** What is drawn, each from 0 to 1 unless it says otherwise. */
export interface Drawing {
  /** Clouds of hydrogen toward Triangulum, 0 to 9. */ hydrogen: number;
  /** Layers of thin gas around each of the two, 0 to 6. */ gas: { andromeda: number; ours: number };
  /** Novae that may burn at a time, 0 to 6. */ novae: number;
  /** 0: two pale patches. */ clouds: number;
  dwarfs: number[];
  /** Bridge, Stream, Leading Arm. */ magellanic: [number, number, number];
  /** 0: a pale patch. */ triangulum: number;
  ngc604: number;
  /** Streams around Andromeda, 0 to 9. */ tidal: number;
  giants: number[];
}
const part = (level: number, i: number) => Math.min(1, Math.max(0, level - i));

export function drawingOf(state: State): Drawing {
  const l = (c: Card) => Math.min(CARDS[c], Math.max(0, state.levels[c] ?? 0)), gas = l('Circumgalactic Medium');
  // In turn: Andromeda's first, then ours, and so on. The last layer of each leans into the other's.
  let andromeda = 0, ours = 0;
  for (let i = 0; i < 12; i++) if (i % 2) ours += part(gas, i); else andromeda += part(gas, i);
  const stream = l('Magellanic Stream');
  return {
    hydrogen: l('Local Group Coupling'), gas: { andromeda, ours }, novae: l('Classical Novae'), clouds: l('Magellanic Clouds'),
    dwarfs: Array.from({ length: 8 }, (_, i) => part(l('Dwarf Galaxies'), i)),
    magellanic: [part(stream, 0), part(stream, 1), part(stream, 2)],
    triangulum: l('Triangulum'), ngc604: l('NGC 604'), tidal: l('Tidal Streams'), giants: Array.from({ length: 4 }, (_, i) => part(l('Council of Giants'), i)),
  };
}
