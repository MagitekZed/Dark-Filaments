// Where the repository is: --repo=<path>, or four folders up, or the folder one stands in.
// The simulator plays with the prototype's own engine (Prototype/src/sim) and only reads it.
'use strict';
const fs = require('fs'), path = require('path');
const at = process.argv.findIndex((a) => a.startsWith('--repo='));
if (at > 0) process.env.T6_REPO = process.argv.splice(at, 1)[0].slice(7); // threads get the environment along
const found = [process.env.T6_REPO, path.join(__dirname, '../../../..'), process.cwd()].filter(Boolean)
  .map((d) => path.resolve(d)).find((d) => fs.existsSync(path.join(d, 'Prototype/src/sim/data.js')));
if (!found) { console.log('Where is the repository? Add --repo=<path>.'); process.exit(1); }
module.exports = found.replace(/\\/g, '/');
