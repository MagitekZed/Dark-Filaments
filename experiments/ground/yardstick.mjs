import fs from 'node:fs';
import { decode, loudness } from './lib/audio.mjs';
import { measure, breathing } from './lib/measure.mjs';
import { PIECE } from './make/piece.mjs';
const out = {};
for (const name of ['weightless-space', 'weightless-minor']) {
  const l = loudness(PIECE(name.slice(11))), s = decode(PIECE(name.slice(11)), 24000);
  out[name] = { I: l.I, LRA: l.LRA, low: l.low, high: l.high, peak: l.peak, ...breathing(l), ...measure(s) };
}
fs.writeFileSync('yardstick.json', JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1));
