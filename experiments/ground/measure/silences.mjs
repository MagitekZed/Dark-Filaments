// node measure/silences.mjs [visits] [minutes] : silences as before against half as many, twice as long, counted in the score alone: 5 s and more under -46 LUFS, a breath left out
import { compose, levelAt } from '../page/sound/score.js';
const visits = +(process.argv[2] ?? 150), T = 60 * +(process.argv[3] ?? 15), great = ['Shapley', 'Coma', 'Perseus', 'Centaurus', 'Fornax', 'Virgo'], at = (list, p) => [...list].sort((a, b) => a - b)[Math.floor(p * (list.length - 1))] ?? 0;
for (const [name, course, lost = []] of [['Sun', 0], ['Galaxy', 4], ['High point', 6], ['Web', 8], ['One thread', 9], ['Alone', 10], ['One thread, four lost', 9, great.slice(0, 4)], ['Alone, six lost', 10, great]]) for (const seldom of [false, true]) {
  const all = []; let silent = 0;
  for (let visit = 0; visit < visits; visit++) {
    const score = compose(`u${visit % 9}`, course, { visit, lost, seldom }), power = new Float32Array(T + 1); score.jump(course, 0, 1);
    for (let t = 5; t <= T + 5; t += 5) for (const e of score.until(t).tones) if (e.layer !== 'air') for (let x = Math.max(0, Math.floor(e.at)); x <= Math.min(T, e.ends); x++) power[x] += 10 ** (e.db / 10) * levelAt(e, x) ** 2;
    let begun = false, run = 0; const over = () => { if (begun && run >= 5) all.push(run); run = 0; }; for (const p of power) { if (p < 10 ** -4.6) { run++; if (begun) silent++; } else { over(); begun = true; } } over();
  }
  console.log(name.padEnd(22), seldom ? 'half as many' : 'as before   ', `in 15 minutes ${((all.length / visits / T) * 900).toFixed(1).padStart(4)}, usual ${String(at(all, 0.5)).padStart(3)} s, mean ${(all.reduce((s, v) => s + v, 0) / all.length).toFixed(0).padStart(3)}, one in ten over ${at(all, 0.9)}, longest ${at(all, 1)}, silent ${((100 * silent) / visits / T).toFixed(0)} %`);
}
