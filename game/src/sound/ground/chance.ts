// sound/ground/chance.ts — chance that is always the same for one text. PURE.

export interface Dice {
  /** 0 to 1. */
  (): number;
  between(from: number, to: number): number;
  of<T>(list: readonly T[]): T;
  /** One of [[thing, weight], ...]. */
  weighted<T>(list: ReadonlyArray<readonly [T, number]>): T;
}

export function chance(text: string): Dice {
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  const next = () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
  let a = next(), b = next(), c = next(), d = next();
  /** sfc32. It comes back to its beginning after about 2^127 numbers. */
  const roll = () => {
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (((c << 21) | (c >>> 11)) + t) | 0;
    return (t >>> 0) / 4294967296;
  };
  for (let i = 0; i < 16; i++) roll();
  return Object.assign(roll, {
    between: (from: number, to: number) => from + (to - from) * roll(),
    of: <T>(list: readonly T[]): T => list[Math.floor(roll() * list.length)],
    weighted: <T>(list: ReadonlyArray<readonly [T, number]>): T => {
      let r = roll() * list.reduce((sum, [, weight]) => sum + weight, 0);
      for (const [thing, weight] of list) if ((r -= weight) <= 0) return thing;
      return list.at(-1)![0];
    },
  });
}
