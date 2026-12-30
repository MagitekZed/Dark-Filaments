// The draft: cards, levels, prices and gains of T7 to T10. Every number here is a guess, tuned with play.js.
// n name, m levels, p price of the first level, g by how much each further level is dearer, add mass per second of one level.
// All as the counter shows it, in M☉. `view`: what mass, income and prices are multiplied with when the view goes inward.
// tap: what a tap is worth against T6. group: one every so many seconds, worth so many minutes of what comes by itself.
'use strict';
const TIERS = [
  { tier: 7, view: 1, tap: 1, group: { every: 150, minutes: 1 }, cards: [
    { n: 'Local Sheet', m: 8, p: 8.2e11, g: 1.11, add: 2.1e8 },
    { n: 'Fornax Cluster', m: 8, p: 2.1e12, g: 1.08, add: 4.4e8 },
    { n: 'Virgo Cluster', m: 15, p: 4.5e12, g: 1.17, add: 1.4e9 },
    { n: 'Messier 87', m: 1, p: 3.2e12, g: 1, add: 1.4e9 } ] },
  { tier: 8, view: 1, tap: 1, group: { every: 180, minutes: 1 }, cards: [
    { n: 'Warm-Hot Intergalactic Medium', m: 10, p: 8.5e13, g: 1.07, add: 8e9 },
    { n: 'Shapley Supercluster', m: 8, p: 3.9e14, g: 1.20, add: 6e10 },
    { n: 'Coma Cluster', m: 4, p: 5.1e14, g: 1.18, add: 5e10 },
    { n: 'Perseus Cluster', m: 5, p: 3.2e14, g: 1.10, add: 4e10 },
    { n: 'Centaurus Cluster', m: 5, p: 1.9e14, g: 1.12, add: 2e10 },
    { n: 'Local Void', m: 3, p: 5.2e14, g: 1.11, add: 8e10 },
    { n: 'Brightest Cluster Galaxies', m: 8, p: 7.5e15, g: 1.06, add: 1.5e11, late: true } ] }, // comes after Shapley has gone
  { tier: 9, view: 1 / 50, tap: 1 / 4, cards: [
    { n: 'Fossil Groups', m: 8, p: 2.3e14, g: 1.02, add: 8e8 },
    { n: 'Intracluster Light', m: 6, p: 2.1e14, g: 1.06, add: 1.1e9 },
    { n: 'Local Group', m: 10, p: 1.8e14, g: 1.02, add: 5e8 } ] },
  { tier: 10, view: 1 / 300, tap: 1 / 8, cards: [
    { n: 'Dynamical Friction', m: 4, p: 3.5e11, g: 1.06, add: 1.4e6 },
    { n: 'Black Hole Merger', m: 1, p: 6.8e11, g: 1, add: 7e6 },
    { n: 'Red Dwarfs', m: 5, p: 4.2e11, g: 1.06, add: 1.4e6 } ] },
];
const EXTRA = .02;  // each of the 15 extras of T2 to T6 makes everything bought after T6 give 2 percent more
const LOSS = .8;    // from T9 on each named loss leaves four fifths of mass per second
const BOW_AT = .75; // the bow goes after three quarters of T7's levels, a visit after the flight to M87*. Consolidate comes a visit after the bow
const price = (c, level) => c.p * Math.pow(c.g, level);
// what a card brings is written as the counter shows it; play.js keeps everything in the size of T8 and needs this
const views = (tiers) => { let f = 1; for (const t of tiers) { f *= t.view; t.view0 = f; } return tiers; };
module.exports = { TIERS: views(TIERS), EXTRA, LOSS, BOW_AT, price, views };
