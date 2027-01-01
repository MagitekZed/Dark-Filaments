# T7: what the game has to learn, as a build plan for the code

**Basis.** I read the code in the worktree and `work/ground` (at 865573e), and ran small calculations in `code`. I did not run the game, its tests or a browser. The worktree is unchanged. "Calculated" means my scripts. Everything else comes from reading.

**In short**
- Nearly all of T7's new state fits in one small block in the save.
- The engine decides what may happen. The page decides whether somebody is there.
- Two existing patterns carry most of it: "a line is owed until it was heard", and "waiting is one step, however long".

---

## 1. Worst risks first

1. **A new save version would delete the owner's universe.**
   - The version must go from 5 to 6. Otherwise an old tab or cached page opens a T7 save, drops the fields it does not know and writes it back. The bow would be there again.
   - But `deserializeState` refuses everything that is not the current version, and `boot()` (`store/persistence.ts`, line 101) then clears the stored save.
   - So: version 6 that also reads 5, in `engine/save.ts` and `store/saveCode.ts`, with a test using a real T6 save.
2. **New fields vanish silently.** Five places copy the state field by field: `serializeState`, `deserializeState`, `cloneEngineState`, `freshEngineState`, and `cloneSavedState` in `offline.ts`. One test should fill every field and send it through all five.
3. **The first great loss may be nearly invisible.** It comes after a quiet minute, but the screen dims to 14 percent after 30 untouched seconds (`useAtRest`). The number has to wake alone, and early enough.
4. **The bow could go before anybody was told what it is.** Today a quiet line needs 20 seconds of still hands. Whoever taps through every visit never hears one.
5. **The loss can be cut off in the middle.** §3 has one clear rule for it.
6. **`ui/narrator.ts` is touched by four parts:** loss, flight, quiet lines, return lines. One person should do them, one after the other.
7. **The tier-up out of T6 has never been tried.** T6 has its own camera and a rolled view, and the ordinary nine-second move was made for other tiers.
8. **`work/ground` changes the same files** (`persistence.ts`, `types.ts`, `engineCore.ts`, `DevRoute.tsx`, `play.ts`). Merge it first.

---

## 2. Visits, clock and number

New file `engine/way.ts` (pure). New block in `EngineState`:

```ts
way: { visit, begun, seen,            // number of the visit; universe seconds of its start and last touch
       age, rush,                     // billions of years from now; seconds left of a hurry
       happened: Record<string, number>,  // 'Messier 87' bought, 'Eridanus Reach' lost → in which visit
       caught }                       // universe second of the last group caught
```

`happened` is the general tool for T8 to T10 too: a paling thread, "we realize", every loss, and later the list after the end.

**A visit**
- It begins when one opens the game or touches it after at least an hour without either.
- It ends after an hour untouched, or after four hours in all. The second part solves the clicker that never stops: with an invented buying pace the bow came after 8.7 hours and *Consolidate* after 12, and three short visits a day were unaffected (calculated). Somebody who plays five hours every evening gets the bow up to 20 hours sooner.
- It is measured in the universe's own seconds, so the dev panel's time skip and live speed make real visits.
- The page sends a new action `HERE`, at most once a minute, from `ui/touches.ts`. When the page reopens by itself (`openAgain.ts`) that must not count.
- The ten minutes for the tap word and the quiet line stay as they are.

**The clock**
- It stands at 0 until the bow is lost, then at 0.65 billion years. It starts when that visit is over. So nobody ever sees the number jump.
- It nears the next great moment ever more slowly and never gets there by itself. When called, it covers the rest in 90 seconds. One step of ten hours and 36,000 steps of a second give the same result (calculated), so time away needs no special case.
- It advances in `applyTick`. After a skip with purchases it must be advanced by hand, because that code counts its own seconds.
- A short table of stations holds the ages: 0.65, 3, then the drafts for T8 to T10.

**The long number**
- It is calculated in `deriveSnapshot` from `age` alone. So it is the same after a reload, with a save code, and after time away.
- Law: `left(age) = (0.976 / (e^(0.05737·age) − 0.024))³`. It stays within about 1 percent of the full calculation. It also gives the plan's own figures: 5.0 trillion at 3 billion years, 27 million at 73, 262,000 at 100.
- Counted on smoothly from ...042, it shows 5.6 trillion at the end of T7 and about 31 million after T8. That is within the factor of two.
- It changes once a second, with the engine's tick. Early on it falls by 100 to 200 million a second, so the last eight digits are new each time.
- **For T10:** at 145 billion years the law still gives 113, not 0. The last named places must be counted on top. Keep it in one function.

**A line that would become untrue.** *"More than a thousand go every year"* holds on the screen only until about 11 hours after the bow's visit, and a day later it is 979. By the true value it holds only until about 2.2 billion years. *"About a thousand"* is safe.

`CausalConnections.tsx` gets three things: the name once the bow is lost, a slow change of the last digit when the fall is exactly one, and its own brightness at rest. `around()` in `NarratorSurface.tsx` needs the taller box.

---

## 3. Losses with a name

| State | How the game knows |
|---|---|
| Planned | Table in `engine/losses.ts` |
| Warned (from T8) | An entry in `happened` |
| Due | The engine: 24 levels, Messier 87 bought in an earlier visit, not lost yet |
| Happened | `happened['Eridanus Reach']` |
| Told | Its line is no longer owed in the narrator's memory |

**When it may begin** (new pure file `ui/lossWhen.ts`). All of these:
- The engine says it is due, and the line that explains the bow has been heard.
- There was a touch within three minutes, and the visit is at least a minute old with a line or purchase in it.
- There was a minute without purchase or line. After three minutes of waiting, ten seconds are enough.
- No line is owed, no group is falling, and no flight, move or Settings is on.
- **Hands may go on tapping,** or patient tappers would never see it.

**The course** lives in `scene/losses/`, built like `scene/moves/`: a state, seconds, and a clock that stands still while the page is hidden. At second 6 the page asks and the engine decides (`LOSE`). It is saved at once and can never happen twice.

**If the page closes in the middle**

| Closed | On return |
|---|---|
| Before second 6 | Nothing has happened. It begins again after a quiet minute |
| Second 6 to about 10 | The number stays fallen, with its name. The bow still stands, no longer glimmering. After a quiet minute the line comes again and the bow goes |
| After that | The line was read. The bow is simply gone |

*Consolidate* needs a later visit than the fall, and the loss line must no longer be owed. Until then the progress line is full and there is no button, as at T6's end until yesterday. The check is one function, `mayGoOn`, used by `applyTierUp` and the snapshot; the simulated players need it too once T8 exists.

---

## 4. Mist and groups

**Mist**
- The trial keeps a number for each of 184,000 lights. Saved as a coarse map, that came back off by 4 to 13 percent on average and by up to half at the torn edges (calculated).
- **Recommendation: the map itself is the truth.** Taps are painted into it, and the shader reads it with a fixed wobble that tears the edge. Then a reload loses only the rounding: at most 2.7 percent after 16 reloads. It should also be far cheaper per tap (not measured). Whether it looks as good as the trial has to be seen.
- Size: 24 by 24 or 32 by 32 squares in 64 steps, one character each, in places of the scene and not of the window.
- It is kept by the page like the narrator's memory: `hand: { tier, mist, groups, since }`, added in `handleSave`. It is dropped at the end of T7.

**Save code length** (calculated, T6 finished and everything bought)

| | Characters |
|---|---|
| Today | 1,812 |
| With clock, visits and loss | 1,929 |
| With a mist map of 24 / 32 | 2,269 / 2,416 |

The "under 1,700" in `save_code.test.ts` is for T5 saves and needs a new limit.

**Groups**
- The page decides when one sets out, because only it knows whether somebody is there. It counts seconds of presence and saves that count with the number of the group. So everybody sees the same ones, and closing the game gains nothing.
- The engine gives the mass (`CATCH`): one minute of what comes by itself, and at most one per 140 universe seconds, whatever the page says.
- One that is falling when the page closes has arrived unseen.
- Scene files may not talk to the engine (lint rule). So the scene reports the touch, and `ui/` sends it.

---

## 5. The way in from T6

- `LAST_FINISHED_TIER` goes to 7 as the very last step.
- **Old universes at T6's end go on by themselves.** The button is worked out from the saved line, and the four levels of *Council of Giants* count for *Local Sheet* afterwards. I checked that a save without the names of a tier's cards still gives correct rates.
- **Whoever waited long with much mass** can buy everything at once, but still needs at least three visits.
- **Ten tiers instead of eleven:**
  - `TIERS` and `perTierEngagement` in `engine/data.ts`, and `ENGAGED_TARGETS` in `engine/profiles.ts`.
  - The prototype's `data.js` and `profiles.js`, both `profiles_smoke` tests, and `click_verb.test.ts`.
  - Names: Local Supercluster, Cosmic Web, Filament, Causal Horizon.
- **New in both engines:** the four cards, 2 percent more for each of the 15 extras, and the synergy of *Council of Giants* (today it has none). `ownShare` and `isOpen` are written out twice in the game (`core.ts` and `strategy.ts`), and the prototype has its own.
- Also: `LAST_TIER_WITH_LIGHT` to 7, `TIERS_IMPLEMENTED`, `ONE_SHOT_NAMES`, `SUBJECT`, `registry.ts`, `nestings.ts` (`6->7`), a size limit for T7.

---

## 6. The narrator

| Line | What the rules ask of the code |
|---|---|
| Arrival | As every ordinary one |
| 4 cards | Spoken at the first purchase. **Levels do not speak:** only Galactic Bulge may |
| Messier 87 | Spoken at the black hole. `CENTER` and "tier 5" are fixed in `narrator.ts` and `flight/first.ts`; they become a small table of two flights, with the same three tries |
| What the bow is | Must be 7.1 in the list. If a loss waits for it, it may come although hands are tapping |
| The bow | Suddenly there, whole, large, centered, from second 3 to 25. It is never given up after three tries |
| "We have begun to count" | Only from the next visit on |
| Other quiet lines | `quietAfter` also has to ask what is lost: a line about the bow is false afterwards |
| Return | `RETURN_LINES` would speak after every minute away. Recommendation: only when a new visit begins, each line once in a universe. It then counts as the line that comes before a loss |

---

## 7. Sound (on `work/ground`)

- **The bow has no tone there yet** in the list of places (`harmony.ts`), and G6 is missing.
- `lose`, `pale` and `hush` exist in the score, but `ground.ts` never calls them.
- `lose` breaks off in 0.9 seconds. The plan wants three for the bow, and 80 seconds of silence.
- `courseOf` returns 6 for everything after T6. It needs the loss. The tones of Fornax and Virgo begin at 6.4, so before the bow they would not sound in the ground.
- `moments.ts` needs the arrival in T7.

---

## 8. Dev panel

All of it goes through the real engine, without giving mass or levels:
- Jump to T7. The switch for *Consolidate* at the end of T6 already exists and appears by itself once T7 has cards.
- **Next visit:** passes an hour.
- **Play on to the bow:** buys as a player would, with real visits in between.
- **Bow now:** only if it is due; skips the quiet minute. Like the flight tool, it can also show the loss without it counting.
- **A group now**, **Mist back**, and the flight to M87*.
- The seconds of the bow to change, as with the flight.
- A readout: number of the visit, age, and what the next loss waits for.

The jumps play through whole tiers, so they need a stand-in that makes visits and carries out due losses, or T7 can never be finished by a jump. The playthrough the owner copies should note visits and losses.

---

## 9. Tests

- **Save:** 5 to 6, all fields through all five copies, the same number after a reload and with a save code.
- **Clock:** one step equals many, never backward, still before the bow.
- **Visits:** three a day, one a day, one that never stops.
- **Loss:** never first in a visit, never in an empty room, never twice; closed at seconds 4, 8 and 30; hidden; Settings open; two tabs.
- **Groups:** ten reloads give no more than none. **Mist:** the law, and a turned phone.
- **Numbers:** free spenders, parity, both ways to play.
- **In the browser:** one run with a save just before the bow.

---

## 10. Build order

| # | Step | Size | Beside it |
|---|---|---|---|
| 0 | Merge `work/ground`; ten tiers and their names | small | |
| 1 | Save version 6, the `way` block, visits | medium | alone: everything rests on it |
| 2 | Clock, number, its name on the screen | medium | with 3 |
| 3 | Cards and numbers in both engines | medium | with 2 |
| 4 | The loss, with a plain stand-in for the bow, and its dev buttons | **large** | with 5, 6, 7 |
| 5 | The mist map, as a trial first | medium | with 4 |
| 6 | Groups | medium | after 5 (same hand code) |
| 7 | T7's picture, its taps, and the way in from T6 | **large** | with 4 |
| 8 | The second flight: table and tries small, its picture large | **large** | after 4 (`narrator.ts`) |
| 9 | Lines, quiet lines, return lines | small in code | after 8 |
| 10 | Sound: course, the bow's tone and silence, arrival | medium | after 4 |
| 11 | Rest of the dev panel; less movement; played through by the owner; then `LAST_FINISHED_TIER` = 7 | medium | last |

After step 4 the owner can already play the most important minute of T7, without its picture.

**Left for later on purpose.** In T8 to T10 mass is divided, losses take a fifth, and *Gather* becomes *Hold* inside a tier. None of this is built now. Nothing in `way` may assume that there is only one loss, and "which word", "may go on" and "how many are left" each stay one function.

---

## 11. Decisions for the owner

1. **A visit:** ends after an hour without a touch, or after four hours in all? *Recommended.*
2. **Hands that tap:** may the bow go while one taps, and may the line about it come then? *Recommended.* It bends "after a quiet minute, hands still". Otherwise whoever taps through every visit never gets past T7.
3. **Closed in the middle of the loss:** the three cases of §3. *Recommended.* Gained: the number never goes up again. Lost: whoever leaves after reading the line does not see the bow turn dark.
4. **The number afterwards:** count on smoothly from ...042 (5.6 trillion at the end of T7), or catch up at once to the truer 5.0? *Smoothly:* nothing jumps.
5. **How it runs:** a new value once a second, ever slower toward the next great moment? *Recommended,* and to be looked at.
6. **The counting line:** "About a thousand" instead of "More than a thousand". *Needed if it is to stay true.*
7. **During the loss:** the number alone becomes bright, the list stays, one can buy, but new lines wait? *Recommended.*
8. **The full line without a button** until the next visit, without a word. *Recommended,* as at T6's end.
9. **Coming back:** a line only when a new visit begins, each once? *Recommended.* Or only after half a day, which needs fewer lines.
10. **The thinned mist in the save code:** the code gets a fifth to a quarter longer. *Recommended;* without it another device shows untouched mist.
11. **M87* again by a tap,** as the black hole in T5? The plan says "once". The code can do both.
