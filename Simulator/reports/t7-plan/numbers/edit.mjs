// node edit.mjs <file> <json file with [[from, to], ...]>: replaces each once
import fs from 'node:fs';
const [f, j] = process.argv.slice(2); let s = fs.readFileSync(f, 'utf8');
for (const [a, b] of JSON.parse(fs.readFileSync(j, 'utf8'))) { if (s.split(a).length !== 2) throw Error(s.split(a).length - 1 + ' times: ' + a); s = s.replace(a, () => b); }
fs.writeFileSync(f, s);
