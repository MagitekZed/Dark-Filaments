// make/aim.mjs — finds LEAD for layout.mjs: lets it fall coarsely, sees where each knot has ended, and tells it to begin as
// much on the other side:  node aim.mjs [seed] [rounds]
import { fall } from './gravity.mjs';
import { KNOTS, L, LEAD, wavesOf } from './layout.mjs';
import { named, reader } from './find.mjs';

const [seed = 3, rounds = 4] = process.argv.slice(2).map(Number), lead = structuredClone(LEAD);
for (let round = 0; round < rounds; round++) {
  const n = 128, { start, kept } = fall({ n, L, side: n, wave: wavesOf(n, seed, lead), steps: 26, until: 0.8, keep: [0.8], stick: { above: 4, how: 2.5 } }), rho = new Float32Array(n ** 3), all = kept[0].all;
  for (let i = 0; i < all.length; i += 3) { const c = [0, 1, 2].map((d) => Math.floor(((((start.all[i + d] + all[i + d]) % L) + L) % L) / L * n) % n); rho[c[0] + n * (c[1] + n * c[2])]++; }
  const read = reader(rho, n);
  for (const k of named({ rho, read, cells: n })) {
    const off = k.at.map((c, d) => c - KNOTS[k.name][d]);
    console.log(round, k.name.padEnd(22), off.map((c) => c.toFixed(2)).join(' '), k.dense.toFixed(0));
    lead[k.name] = off.map((c, d) => +((lead[k.name]?.[d] ?? 0) + 0.7 * c).toFixed(2));
  }
}
console.log(JSON.stringify(lead));
