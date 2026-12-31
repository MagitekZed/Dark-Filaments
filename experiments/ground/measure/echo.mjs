// node measure/echo.mjs [a|b|both] [visits] : the new echo against the old one with the same music: loudness and octaves at each place; and a change in the middle: steps, and how even it stays
import { loudness, octaves, render, stepsOf } from './kit.mjs';
const kind = process.argv[2] ?? 'b', visits = +(process.argv[3] ?? 2), means = [];
for (const place of [0, 4, 6, 8, 9, 10]) {
  const rows = []; for (let visit = 1; visit <= visits; visit++) { const opts = { place, visit, seed: `u${visit}` }, [old, now] = await render([{ kind, seconds: 120, opts: { ...opts, old: true } }, { kind, seconds: 120, opts }]), a = octaves(old), b = octaves(now); rows.push([loudness(old).all - loudness(now).all, ...a.map((v, i) => v - b[i])]); }
  const mean = rows[0].map((_, i) => rows.reduce((s, r) => s + r[i], 0) / visits); means.push(mean[0]); console.log(`place ${String(place).padStart(2)}: old less new ${mean[0].toFixed(2)} LU (single visits ${rows.map((r) => r[0].toFixed(2)).join(' ')}), octaves from 40 Hz ${mean.slice(1).map((v) => v.toFixed(1)).join(' ')}`);
}
console.log(`all places: ${(means.reduce((s, v) => s + v, 0) / means.length).toFixed(2)} LU`);
const deeds = [12, 20, 28, 36, 44, 52].map((t, i) => [t, 'echo', i % 2 === 0]), opts = { place: 6, visit: 3 }, [now, old, both] = await render([{ kind, seconds: 60, opts }, { kind, seconds: 60, opts: { ...opts, old: true } }, { kind, seconds: 60, opts, deeds }]), L = [now, old, both].map(loudness);
let most = 0, least = 0; for (let t = 12; t < 59; t++) { const [a, b, c] = L.map((l) => l.between(t, t + 1)); most = Math.max(most, c - Math.max(a, b)); least = Math.min(least, c - Math.min(a, b)); }
console.log(`changed six times in a minute: steps ${stepsOf(both.left, 48000).length} (never changed: ${stepsOf(now.left, 48000).length} and ${stepsOf(old.left, 48000).length}), second by second at most ${most.toFixed(1)} dB above the louder and ${(-least).toFixed(1)} dB below the softer of the two`);
