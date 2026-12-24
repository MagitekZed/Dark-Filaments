// Dark Filaments — flavor-helper smoke test (Node-only)
// Run via: node Prototype/src/test/flavor_smoke.js
//
// Verifies the line core.getUpgradeFlavor gives for an upgrade with one line per level
// (Galactic Bulge) and for one with a single line (Solar Wind).
//
// Exit code 0 on all-pass, 1 on any miss.

'use strict';

const data = require('../sim/data.js');
const core = require('../sim/core.js');

const UPGRADES = data.UPGRADES;
const findUpgrade = (name) => {
  const u = UPGRADES.find(u => u.name === name);
  if (!u) throw new Error("Upgrade not found in data.js: " + name);
  return u;
};

let pass = 0, fail = 0;
const failures = [];

function check(label, actual, expected) {
  const ok = actual === expected;
  if (ok) {
    pass++;
  } else {
    fail++;
    failures.push({ label, actual, expected });
  }
}

// ---- Galactic Bulge: a line for each level ----
const bulge = findUpgrade("Galactic Bulge");
const bulgeArr = bulge.descByLevel;
check("Bulge L0 → arr[0]", core.getUpgradeFlavor(bulge, 0), bulgeArr[0]);
check("Bulge L1 → arr[0]", core.getUpgradeFlavor(bulge, 1), bulgeArr[0]);
check("Bulge L4 → arr[3]", core.getUpgradeFlavor(bulge, 4), bulgeArr[3]);
check("Bulge L7 → arr[6]", core.getUpgradeFlavor(bulge, 7), bulgeArr[6]);

// ---- Solar Wind: one line ----
const sw = findUpgrade("Solar Wind");
check("Solar Wind L0 → desc", core.getUpgradeFlavor(sw, 0), sw.desc);
check("Solar Wind L17 → desc", core.getUpgradeFlavor(sw, 17), sw.desc);

// ---- Report ----
console.log("Dark Filaments — flavor-helper smoke test");
console.log("=========================================");
console.log("PASS: " + pass + "   FAIL: " + fail);
if (fail > 0) {
  console.log("");
  console.log("--- failures ---");
  for (const f of failures) {
    console.log(f.label);
    console.log("  expected: " + JSON.stringify(f.expected));
    console.log("  actual:   " + JSON.stringify(f.actual));
  }
  process.exitCode = 1;
} else {
  console.log("All flavor-resolution branches return expected strings.");
}
