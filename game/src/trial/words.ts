// trial/words.ts — all the words of the trial, and for how long a line stands. PURE.

import { staysMs, waveMs } from '../ui/narratorQueue';

export const PLACE = 'Cosmic Web';

/** In the order they are bought. */
export const CARDS: ReadonlyArray<{ name: string; says: string }> = [
  { name: 'Shapley Supercluster', says: 'The greatest concentration of galaxies in the nearby universe, about six hundred and fifty million light-years away.' },
  { name: 'Coma Cluster', says: 'A cluster of more than a thousand known galaxies, most of them elliptical or lenticular, about three hundred and twenty million light-years away.' },
  { name: 'Perseus Cluster', says: 'A cluster of galaxies in a cloud of gas at tens of millions of degrees, about two hundred and forty million light-years away.' },
  { name: 'Centaurus Cluster', says: 'Several hundred galaxies around the elliptical galaxy NGC 4696, about a hundred and seventy million light-years away.' },
  { name: 'Warm-Hot Intergalactic Medium', says: 'Thin gas in the threads between clusters, at a hundred thousand to ten million kelvin.' },
  { name: 'Local Void', says: 'A nearly empty region that begins at the edge of the Local Group, at least a hundred and fifty million light-years across.' },
];

export const LINES = {
  voids: 'When the oldest light set out, every place held almost as much as every other. Now more than three quarters of space is nearly empty. Part of what is missing there is us.',
  reach: 'Shapley is out of reach. No place near us weighed more, and a thread led from us to it. Nothing we send along it will arrive.',
} as const;
export type LineName = keyof typeof LINES;

/** Seconds until all of it is lit, until it begins to fade, and until it is gone, as in the game (ui/narrator.ts). */
export function secondsOf(line: LineName): { lit: number; leaves: number; gone: number } {
  const lit = waveMs(LINES[line]) / 1000, leaves = lit + staysMs(LINES[line]) / 1000;
  return { lit, leaves, gone: leaves + 4 };
}
