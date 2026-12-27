// ui/format.ts — how numbers are written (mass, rates, cost). PURE; tested in
// src/test/engine/format.test.ts.
//
// Masses run from a thousandth of a sun to 5×10²² of them (T11), so they are written
// the way people say them: digits with commas up to 999,999, and from there on a word,
// "3.43 million". The unit is M☉, solar masses, throughout.

const SUN = 'M☉';

const WORDS = ['million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion'];

const digits = (n: number, decimals: number, atLeast = decimals) =>
  n.toLocaleString('en-US', { minimumFractionDigits: atLeast, maximumFractionDigits: decimals });

/** Compares what will be SHOWN, so 999.96 becomes 1,000 and not 1000.0.
 *  `short`, for what does not count up on the screen: 950 and not 950.0, 233 million and
 *  not 232.84 million. */
function amount(n: number, short = false): string {
  const v = Math.max(0, n);
  const write = (x: number, decimals: number) => digits(x, decimals, short ? 0 : decimals);
  // Three decimals under 1, where all of T1 happens and a tap is worth 0.0012: every tap shows.
  if (Number(v.toFixed(3)) < 1) return write(v, 3);
  if (Number(v.toFixed(2)) < 10) return write(v, 2);
  if (Number(v.toFixed(1)) < 1000) return write(v, 1);
  if (Math.round(v) < 1e6) return write(v, 0);
  const shown = (x: number) => Number(short ? x.toPrecision(3) : x.toFixed(2));
  let x = v / 1e6;
  let word = 0;
  while (shown(x) >= 1000 && word < WORDS.length - 1) {
    x /= 1000;
    word++;
  }
  return `${write(shown(x), 2)} ${WORDS[word]}`;
}

/** The mass counter. */
export function fmtMass(n: number): string {
  return Number.isFinite(n) ? `${amount(n)} ${SUN}` : '—';
}

/** What a card costs. */
export function fmtCost(n: number): string {
  return Number.isFinite(n) ? `${amount(n, true)} ${SUN}` : '—';
}

// Under 1, where first levels add very little, rates keep three significant digits,
// so a purchase that adds something always shows.
function rate(n: number): string {
  const v = Math.max(0, n);
  if (v === 0) return '0';
  if (v < 1e-6) return '<0.000001';
  const small = Number(v.toPrecision(3));
  return small < 1 ? digits(small, 8, 0) : amount(v);
}

/** Mass per second or per tap. */
export function fmtRate(n: number, per: string): string {
  return Number.isFinite(n) ? `${rate(n)} ${SUN}/${per}` : '—';
}

/** Mass per second, which rises above `floor` while the hand taps. Under 1 it then keeps the decimals that the
 *  floor and one `tap` are written with, so that it does not change its length at every step. So does the
 *  nothing with which a universe begins. */
export function fmtLiving(n: number, floor: number, tap: number): string {
  const decimals = Math.max(...[floor, tap].map((x) => rate(x).split('.')[1]?.length ?? 0));
  const small = Number(n.toFixed(decimals));
  if (n && n <= floor) return fmtRate(n, 's');
  return small < 1 ? `${digits(small, decimals)} ${SUN}/s` : fmtRate(small, 's');
}

/** Automatic taps per second. Only the old row shows them (OldRates.tsx). */
export function fmtAps(n: number): string {
  return Number.isFinite(n) ? `${rate(n)} taps/s` : '—';
}
