# T6 in both engines

The numbers of Tier 6 as code: a script that builds them into the game's engine and the prototype's, and the checks for them. Written on 2026-12-25 against commit `7468bdc`. Since 2026-12-26 it is in the game and the prototype, so `patch.mjs` and `run.mjs` have done their work. The numbers are in `../slate.json`, why they are so in `../numbers.md`.

| File | What it is |
|---|---|
| `patch.mjs` | Makes every change in one go: four new fields on an upgrade, the eleven cards, T5's three numbers, the checks. It takes the numbers from `../slate.json`. If one of the places it looks for has changed, it says which and writes nothing |
| `run.mjs` | Builds T6 into a fresh copy outside the repository and runs checks there. The game is only read |
| `t6.test.ts` | The 49 checks for T6. `patch.mjs` puts them into `game/src/test/engine/` |
| `t6Arrivals.ts` | Two players at the moment they enter T6, for the checks. Goes to the same place |
| `trial-game.diff`, `trial-prototype.diff` | What `patch.mjs` changes, to read. The two new files are not in them |
| `shim.mjs` | A small stand-in for vitest, only for `run.mjs` |

## How to run it

From the repository root, with `game/node_modules` installed:

```
node Simulator/reports/t6-plan/engine/run.mjs
node Simulator/reports/t6-plan/engine/run.mjs dev_jumps parity.t5 --say
```

Without a name it runs the checks for T6, in 40 to 80 seconds. A name is any file of `game/src/test/engine` without `.test.ts`. `--say` also names the checks that pass, `--keep=<empty folder>` leaves the copy there, `--diffs` writes the two differences anew. If this folder does not lie in the repository, add `--repo=<path>`.

When T6 is really built:

```
node Simulator/reports/t6-plan/engine/patch.mjs .
cd game
npx vitest run
```

Then two checks are red until the rest of T6 is in: `narrator_queue` wants a line (`desc`) for each of the eleven cards, and `one_shot_reconcile` wants Magellanic Clouds, Dwarf Galaxies, Andromeda, Triangulum, NGC 604 and Council of Giants in `ONE_SHOT_NAMES`. What else is still to do stands in `../numbers.md`, section 6.

After that `run.mjs` and `patch.mjs` have done their work. They notice that T6 is there and change nothing.

## What was run

On 2026-12-25, on copies, with Node 24 on Windows:

| What | Result |
|---|---|
| `run.mjs` from a copy of this folder in its place in the repository | 49 of 49 pass |
| All unit checks of the game with its own vitest, after `patch.mjs` | 45 files, 965 checks. 963 pass, the two named above fail |
| Types (app, tests, worker) and code style of `game/src` | clean |
| The prototype's own checks: `profiles_smoke`, `validate_offline`, `validate_subhalo`, `flavor_smoke`, `save_migration_test` | all pass |
| The prototype's `validate` | fails by 10 to 13 percent against three old playtests of T1, exactly as it does without T6 |
| `patch.mjs` on files with Windows line endings | keeps them |
| Both diffs with `git apply` | apply |
| The simulator before and after `patch.mjs` | the same numbers |

**Not run:** the browser tests (Playwright), `npm run build` and the bundle budget, anything on a phone, and nobody has played it. The scene, the menu and the counter at the top left know nothing of T6 yet.
