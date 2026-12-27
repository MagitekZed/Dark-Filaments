# The plan for Tier 6: numbers, texts, code

What a builder needs beside the design plan (`Design Documents/t6-design-plan.md`). The numbers and the recommended texts are in the game since 2026-12-26; nothing in the game reads these files.

| Here | What it is |
|---|---|
| `slate.json` | The eleven cards, their prices, what waits for what, T5's three numbers. **This file is right;** the code and the simulator read it |
| `numbers.md` | Why the numbers are so, how all kinds of players fare, what T7 takes over, what is still to do |
| `texts.final.json` | The narrator's lines and the card texts, with their options and sources |
| `engine/` | The numbers as code for both engines, with 49 checks. Its own README says how to run them |
| `simulator/` | Plays T6 with hundreds of simulated players. It uses the prototype's engine and only reads it |

## The simulator

From the repository root:

```
node Simulator/reports/t6-plan/simulator/full.js tri2 main 60
```

| File | What it does |
|---|---|
| `full.js` | One line for each kind of player. At its top stands what can be asked |
| `days.js`, `leave.js`, `hand.js`, `special.js`, `seven.js` | Visit by visit; what one takes along; the tap; odd ways of playing; a look at T7 |
| `ways/tri2.js` | The slate of the plan. It reads `slate.json`, so there is only one set of numbers |
| `arrivals.json` | 696 simulated players at the moment they enter T6. They played T1 to T5 with T5's three new numbers and, since 2026-12-26, HII Region's new ones |
| `arrivals-t5-before.json` | The same with T5 as it was before its three changes, for `T5NOW=1` |
| `lib.js`, `slate6.js`, `players.js`, `visits.js`, `repo.js` | The parts: the play itself, the cards, who buys what, when one looks in, where the repository is |

If the folder does not lie in the repository, add `--repo=<path>`. It goes on working when T6 is in the game.
