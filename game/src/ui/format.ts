// ui/format.ts — display formatting for the chrome (mass, rates, cost).
//
// The mass counter is a real-scale solar-mass (M☉) reading from ~1 M☉ at T1
// through ~5×10²² M☉ at the final tier, so formatting must adapt across many
// orders of magnitude. These are PURE display helpers — no engine knowledge,
// no rounding that affects the engine math. The unit symbol is M☉ throughout
// (the locked solar-mass denomination). Tested in src/test/engine/format.test.ts.

const SUN = ' M☉';

const STEPS: ReadonlyArray<readonly [number, string]> = [[1e3, 'k'], [1e6, 'M'], [1e9, 'B'], [1e12, 'T']];
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

// Thousands to trillions by letter, so the counter reads in the same billions the
// narrator speaks in; past that, powers of ten as they are written in print.
function large(v: number): string {
  // Compare what will be SHOWN, so 999,999 rolls over to 1.00M and not 1000.00k.
  for (const [unit, letter] of STEPS) {
    const shown = (v / unit).toFixed(2);
    if (Number(shown) < 1000) return shown + letter;
  }
  const [digits, exponent] = v.toExponential(2).split('e+');
  return `${digits}×10${[...exponent].map((d) => SUPERSCRIPT[Number(d)]).join('')}`;
}

function amount(n: number): string {
  if (!Number.isFinite(n)) return '—';
  const v = Math.max(0, n);
  if (Number(v.toFixed(3)) < 1) return v.toFixed(3);
  if (Number(v.toFixed(2)) < 10) return v.toFixed(2);
  if (Number(v.toFixed(1)) < 1000) return v.toFixed(1);
  return large(v);
}

// Mass counter. Three decimals under 1, where all of T1 happens and a tap is worth
// 0.0012, so every tap shows and a cost never reads as reached before it is.
export function fmtMass(n: number): string {
  return Number.isFinite(n) ? amount(n) + SUN : '—';
}

// Upgrade-card cost: the same scale as the counter it is compared with.
export const fmtCost = fmtMass;

// Under 1, where first levels add very little, rates keep three significant digits,
// so a purchase that adds something always shows.
function rate(n: number): string {
  const v = Math.max(0, n);
  if (v === 0) return '0';
  if (v < 1e-6) return '<0.000001';
  const small = Number(v.toPrecision(3));
  if (small < 1) return small.toFixed(8).replace(/0+$/, '');
  return Number(v.toFixed(2)) < 1000 ? v.toFixed(2) : large(v);
}

// Rate readout for the stats line (MPS / MPC).
export function fmtRate(n: number, suffix: string): string {
  return Number.isFinite(n) ? rate(n) + SUN + suffix : '—';
}

// AC/s line (autoclickers per second), only shown when > 0.
export function fmtAps(n: number): string {
  return Number.isFinite(n) ? rate(n) : '0';
}
