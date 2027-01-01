// node grid.mjs > out/grid.txt : a grid of prices, one short line each (uses out/sweep.mjs)
import { execFileSync } from 'node:child_process'; import fs from 'node:fs';
const S = []; for (const M of [2.4, 2.7, 3.0]) for (const [Fc, Fg] of [[2.1, 1.08], [2.1, 1.2], [2.0, 1.33]]) for (const [Vc, Vg] of [[3.6, 1.3], [3.6, 1.33], [4, 1.3], [4.2, 1.28]]) for (const La of [.143]) S.push({ LS: { a: La }, F: { c: Fc, g: Fg }, V: { c: Vc, g: Vg }, M: { c: M } });
fs.writeFileSync('out/grid.json', JSON.stringify(S));
const t = execFileSync('node', ['out/sweep.mjs', 'out/grid.json', 'needed+all+any+2h, all'], { encoding: 'utf8', maxBuffer: 1e8 });
for (const b of t.trim().split(/\n\n/)) { const [h, ...l] = b.split('\n'); const g = (x, r) => (x.match(r) || [])[1]; console.log(h.replace(/"|\{|\}/g, '').replace(/LS:a:0.143,/, '').padEnd(70), l.map((x) => `${x.trim().split(/\s\s+/)[0]}: ${g(x, /days ([\d.]+)/)}d flight ${g(x, /flight ([\d.]+)/)} left ${g(x, /bow ([\d.]+) none/)} wait ${g(x, /button (\d+%)/)} >20 ${g(x, />20 (\d+%)/)} ${g(x, /leaves with (\S+)/)}`).join(' | ')); }
