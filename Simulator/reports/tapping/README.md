# What a tap is worth

These scripts measured the taps of the hand in T3 to T6 (2026-12-27). The result stands in `Design Documents/gameplay-design.md` §5. They are kept so that T7 to T11 can be measured the same way. Nothing in the game reads them.

They play the game with the prototype's own engine, so they always use the numbers of `Prototype/src/sim/data.js`. Every way of tapping is compared with the same player on the same visits who never taps.

| File | What it does |
|---|---|
| `known.js` | Does the measure give the known hours of T3 to T6? Run this first |
| `arr3.js` | Players at the moment they enter T3. Writes `t3.json`, which the others need |
| `grid.js` | How many percent faster 25 minutes and two hours of taps a day are |
| `hour.js` | What an hour of waiting becomes with one tap a second |
| `extreme.js` | People who tap day and night |
| `designs.js` | The ways to share it out that were tried. `K` is the one in the game, `today` the one before |
| `study.js`, `sim.js` | Ways of tapping and visits; the play itself |

From the repository root, each up to a few minutes:

```
node Simulator/reports/tapping/known.js 100
node Simulator/reports/tapping/arr3.js
node Simulator/reports/tapping/grid.js base 120
node Simulator/reports/tapping/grid.js K 120 full
node Simulator/reports/tapping/hour.js
node Simulator/reports/tapping/extreme.js today,K
```

A smaller number than 120 is quicker and less exact.
