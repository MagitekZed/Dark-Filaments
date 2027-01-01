# What the plan for Tier 7 rests on

Kept beside [the plan](../../../Design%20Documents/t7-design-plan.md), for whoever builds it. Made on 2026-12-31. Where a study and the plan disagree, the plan is right: it was corrected after two checks.

| Folder | What is in it |
|---|---|
| `studies/` | The five studies in full: facts, numbers, picture, code, words |
| `facts/` | `t7-galaxies.json` (place, size, tilt and color of every galaxy to be drawn), `t7-filaments.json` (the mapped threads around Virgo), and the sums |
| `picture/` | The scripts behind the sketches: where the eye stands (`joint.py`, `spots.py`), the way in (`way.py`), the sketches themselves (`draw7.py`, `frames.py`, `loss.py`), the black hole (`hole.py`) |
| `numbers/` | The simulated players. `sim/` and `out/`: the first version's rules. `check/`: a second player, written on its own. `final/`: the plan's rules, with its results in `out.txt`, the clock, and what stands near the bow |
| `words.json` | Every line and card text, the recommended version first |

The players ran against a copy of `game/src` and `Prototype/src` with `numbers/patch.mjs` applied. To run them again, make that copy first and put the paths at the top of each script right.
