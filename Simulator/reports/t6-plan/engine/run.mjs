// Tries T6 on a fresh copy and runs checks there. The game itself is only read.
//
//   node run.mjs [names of checks]   without a name: t6
//     --repo=<path>   the repository, if this folder does not lie in it
//     --keep=<path>   where the copy goes and stays (a new or empty folder)
//     --diffs         writes trial-game.diff and trial-prototype.diff anew beside this file
//     --say           names every check that passes, too
//
// Checks are files of game/src/test/engine without their ending: t6 dev_jumps parity.t5 ...

import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

os.setPriority(os.constants.priority.PRIORITY_LOW);
const here = import.meta.dirname;
const args = process.argv.slice(2);
const option = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const isRepo = (dir) => fs.existsSync(path.join(dir, 'game/src/engine/data.ts')) && fs.existsSync(path.join(dir, 'Prototype/src/sim/data.js'));
const repo = [option('repo'), path.join(here, '../../../..'), process.cwd()].filter(Boolean).map((d) => path.resolve(d)).find(isRepo);
if (!repo) { console.log('Where is the repository? Add --repo=<path>.'); process.exit(1); }
const names = args.filter((a) => !a.startsWith('--')).map((n) => n.replace(/\.test(\.ts)?$/, ''));
if (!names.length) names.push('t6');
for (const n of names) {
  if (n !== 't6' && !fs.existsSync(path.join(repo, 'game/src/test/engine', `${n}.test.ts`))) { console.log(`There is no check called ${n}.`); process.exit(1); }
}

const keep = option('keep');
const copy = keep ? path.resolve(keep) : fs.mkdtempSync(path.join(os.tmpdir(), 't6-trial-'));
if (keep && fs.existsSync(copy) && fs.readdirSync(copy).length) { console.log(`${copy} is not empty.`); process.exit(1); }

function take(from, to) {
  for (const e of fs.readdirSync(from, { withFileTypes: true, recursive: true })) {
    if (!e.isFile()) continue;
    const file = path.join(e.parentPath, e.name);
    const out = path.join(to, path.relative(from, file));
    fs.mkdirSync(path.dirname(out), { recursive: true });
    if (/\.(ts|tsx|js|css|html|json|glsl)$/.test(file)) fs.writeFileSync(out, fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'));
    else fs.copyFileSync(file, out);
  }
}
const PARTS = ['game/src', 'Prototype/src'];
const fresh = (to) => PARTS.forEach((p) => take(path.join(repo, p), path.join(to, p)));

fresh(copy);
const patched = spawnSync(process.execPath, [path.join(here, 'patch.mjs'), copy], { stdio: 'inherit' });
if (patched.status) {
  if (!keep) fs.rmSync(copy, { recursive: true });
  process.exit(patched.status);
}

if (args.includes('--diffs')) {
  const pair = fs.mkdtempSync(path.join(os.tmpdir(), 't6-diffs-'));
  fresh(path.join(pair, 'a'));
  fs.cpSync(copy, path.join(pair, 'b'), { recursive: true });
  for (const name of ['t6.test.ts', 't6Arrivals.ts']) fs.rmSync(path.join(pair, 'b/game/src/test/engine', name));
  for (const [name, dir] of [['trial-game.diff', 'game'], ['trial-prototype.diff', 'Prototype']]) {
    const r = spawnSync('git', ['-c', 'core.autocrlf=false', 'diff', '--no-index', '--no-prefix', `a/${dir}`, `b/${dir}`], { cwd: pair, encoding: 'utf8', maxBuffer: 1e8 });
    fs.writeFileSync(path.join(here, name), r.stdout);
    console.log(`${name}: ${r.stdout.split('\n').filter((l) => l.startsWith('diff ')).length} files`);
  }
  fs.rmSync(pair, { recursive: true });
}

const modules = path.join(repo, 'game/node_modules');
const { build } = createRequire(path.join(repo, 'game/package.json'))('esbuild');
let failed = 0;
for (const name of names) {
  // Bundled beside the check itself: some checks look for their neighbours on the disk.
  const file = path.join(copy, 'game/src/test/engine', name);
  const entry = `${file}.entry.ts`;
  const out = `${file}.built.mjs`;
  fs.writeFileSync(entry, `import './${name}.test.ts';\nimport { run } from 'vitest';\nprocess.exitCode = (await run()) ? 1 : 0;\n`);
  await build({
    entryPoints: [entry], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error', nodePaths: [modules],
    alias: { vitest: path.join(here, 'shim.mjs') },
  });
  console.log(`== ${name}`);
  try {
    execFileSync(process.execPath, [out], { stdio: 'inherit', env: { ...process.env, SAY: args.includes('--say') ? '1' : '' } });
  } catch { failed++; }
  fs.rmSync(entry);
  fs.rmSync(out);
}
if (keep) console.log(`The copy stays in ${copy}.`);
else fs.rmSync(copy, { recursive: true });
process.exitCode = failed ? 1 : 0;
