// make/try.mjs — many beginnings, small and quick, to choose one:  node try.mjs <folder> <from> <to> [side] [mesh] [steps]
import os from 'node:os';
import { fall } from './gravity.mjs';
import { L, toScene, wavesOf } from './layout.mjs';
import { beside, EYES, look, png } from './look.mjs';

os.setPriority(0, os.constants.priority.PRIORITY_BELOW_NORMAL);
const [out, from, to, side = 64, mesh = 128, steps = 36] = process.argv.slice(2);
for (let seed = +from; seed <= +to; seed++) {
  const t0 = Date.now(), n = +mesh, wave = wavesOf(n, seed);
  const { start, kept } = fall({ n, L, side: +side, wave, steps: +steps, keep: [0.35, 0.65, 1], stick: { above: 4, how: 2.5 } });
  const show = (eye, all, scale) => look(EYES[eye], (add) => {
    for (let i = 0; i < start.all.length; i += 3) {
      const p = toScene([0, 1, 2].map((d) => (((start.all[i + d] + (all ? all[i + d] : 0)) % L) + L) % L));
      const z = p[2], deep = Math.min(1, Math.max(0, (z + 34) / 22)) * Math.min(1, Math.max(0, (16 - z) / 6));
      add(...p, (deep * (64 / side) ** 3) / 60);
    }
  }, { scale });
  png(`${out}/seed-${seed}.png`, beside([show('phone', kept[1].all, 0.75), show('phone', kept[2].all, 0.75), show('wide', kept[2].all, 0.85)]));
  console.log(seed, ((Date.now() - t0) / 1000).toFixed(1), 's');
}
