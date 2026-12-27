# Tier 6: the numbers

Written 2026-12-25 for the lead and the owner. All players here are simulated; nobody has played T6, and nobody has played T5 with everything in it. Masses are in solar masses; 5e12 means 5 x 10^12. "h" is hours in T6. The median comes first, the middle 80 percent in brackets. Two values with a slash are the patient and the quick buyer of the same kind (hoarder / rusher).

*Needed only* buys what the next tier needs, *everything* also buys the extras. Three visits a day of 15 minutes, at about 8, 14 and 21 o'clock, unless it says otherwise. The exact numbers are in `slate.json`. The code and the simulator lie beside this file, in `engine/` and `simulator/`.

> **2026-12-26:** T4's HII Region has other numbers since this was written, and the players in `simulator/arrivals.json` have played T1 to T5 again with them. The four main kinds now take 114 / 121 h (needed only) and 92 / 94 h (everything), with the crossing after 91 / 96 and 28 / 28 h. Nobody gets stuck. The tables below are the older ones.

## 0. What changed on 25 December 2026

- **Tidal Streams wait for Andromeda.** Their line is false before it. Those who buy extras first now have 37 h at the top instead of 11.
- **Andromeda also waits for one level each** of Local Group Coupling, Circumgalactic Medium and Classical Novae. Their lines are true only before the crossing.
- **Triangulum costs 2e12 instead of 4e12, Council of Giants begins at 2.8e12 instead of 2.3e12.** About half of needed only now open Triangulum in the visit of the crossing; with the older prices it was 18 to 25 percent. The hours stay the same within 2 h; the quick buyer crosses 4 h later.

Every table below was run again with these numbers.

## The short version

1. **The targets are met.** Needed only 115 / 121 h (4.8 / 5.0 days), everything 90 / 90 h (3.8 days). Both leave on about the same day since the beginning: day 10.3 / 10.4 and 9.4 / 10.4.
2. **The crossing** comes for needed only after 89 / 97 h, that is 78 / 80 percent of the tier. 24 h are left at the top, and at least 22 h for nine of ten. For everything it comes after 26 / 28 h, on the second day. 0 to 2 of 100 cross in the very first visit, 5 to 7 of 100 on the first day.
3. **Triangulum cannot be kept for the last picture by its price.** Without a gate 92 to 93 percent of needed only and 100 percent of everything open it before the crossing, however dear it is. So its card comes after Andromeda. Then it can also be cheaper than Andromeda, which is nearer to the truth.
4. **Nobody gets stuck and nothing runs away** in about 2,000 runs of this slate. Only a robot that refuses the first three cards for ever never sees Andromeda's card.
5. **Buying everything becomes the faster way in T7, not in T10.** Both leave T6 on the same day, but everything takes about 2.4 times the income along.
6. **The new kinds work in both engines.** I built them into copies of the game's engine and of the prototype. 49 checks pass, and both copies agree on T6 to the last digit.

## 1. The slate

| # | Card | First price | Growth | Levels | Last price | Each level gives | Line |
|---|---|---|---|---|---|---|---|
| 1 | Local Group Coupling | 3e11 | 1.3 | 9 | 2.4e12 | +15,000 a tap, and for the hand 3 % of a second of everything | |
| 2 | Circumgalactic Medium | 3.5e11 | 1.12 | 12 | 1.2e12 | +8e6 a second | |
| 3 | Classical Novae | 6e11 | 1.25 | 6 | 1.8e12 | +20 pulls a second | |
| 4 | Magellanic Clouds | 1.5e12 | | 1 | | 1.2e7 a second | 7.65625 |
| 5 | Dwarf Galaxies | 1.6e12 | 1.09 | 8 | 2.9e12 | +2e6 a second | 2.5 each |
| 6 | Magellanic Stream (extra) | 5.5e12 | 1.05 | 3 | 6.1e12 | +20 pulls a second | |
| 7 | **Andromeda** | 5e12 | | 1 | | all per second x 1.15 | 30 |
| 8 | Triangulum | 2e12 | | 1 | | 1.2e7 a second | 20 |
| 9 | NGC 604 (extra, on trial) | 7e12 | | 1 | | all per second and per tap x 1.1 | |
| 10 | Tidal Streams (extra) | 5.5e12 | 1.06 | 9 | 8.8e12 | +7e6 a second | |
| 11 | Council of Giants | 2.8e12 | 1.1 | 4 | 3.7e12 | nothing here; strength for one card of T7 | 5 each |

- **The line:** 7.65625 + 20 + 30 + 20 + 20 = 97.65625. No step is above 30.
- **Cards that come later:** Andromeda when 4 and 5 are complete and 1, 2 and 3 have one level each. Triangulum and Tidal Streams after Andromeda. NGC 604 and Council of Giants after Triangulum.
- **The same for everyone:** the bonuses of T1 to T5 do not raise what these cards give. Andromeda and NGC 604 raise everything, old and new.
- **What it all costs:** the line 3.91e13, cards 1 to 3 another 2.48e13, the extras 8.75e13.
- **Andromeda costs what the whole group weighs, 5e12,** and is the dearest thing anybody needs. Every extra costs more than that.
- **The last level of Tidal Streams, the Giant Stellar Stream, is the dearest thing of the tier.** For everything it is the last purchase.
- **T5 ends quieter:** Galactic Rotation and Stellar Halo at 35 levels instead of 45, Satellite Galaxies from 3e12 instead of 6e12. T5's own hours hardly change (74 / 78 h and 55 / 56 h; before 74 / 77 and 59 / 61).

## 2. What was decided with runs

**Triangulum: a gate after Andromeda.** 60 runs a kind; everything else the same, only NGC 604 waits for nothing and Council of Giants for Andromeda when there is no gate.

| | Opens before the crossing | Hours left after the crossing | Andromeda and the first giant in one visit |
|---|---|---|---|
| no gate, 5.1e12: needed only | 93 / 92 % | 24 (17-26) / 24 (15-26) | 35 / 40 % |
| no gate, 5.1e12: everything | 100 / 100 % | 55 / 59 | 68 / 65 % |
| **gate, 2e12: needed only** | 0 % | 24 (22-31) / 24 (22-30) | 5 / 17 % |
| **gate, 2e12: everything** | 0 % | 63 / 64 | 25 / 20 % |

A dear card does not wait. Before the last small galaxies are paid for, one long night brings 5e12 to everybody, and then Triangulum is the only new thing that is lit. The course of the tier ("after it, still rising: Triangulum opens") needs the gate. So the list comes in two parts, and it stays one simple picture: **it goes on after the crossing.** The first seven cards belong to the place beside Andromeda, the last four to the place beyond it. The price of Triangulum is low so that it can open soon after the crossing: 50 / 52 percent of needed only and 68 / 73 percent of everything open it in the same visit, most others in the next one.

If the lead or the owner wants no gate: it works, nobody gets stuck. But then the first resting picture must also look right with Triangulum open, and one of ten of needed only has 17 h or less at the top.

**One level of each of the first three.** Without this rule needed only would take 114 / 119 h instead of 115 / 121, and everything the same. So it costs almost nothing. It is there for the lines, not for the numbers.

**NGC 604: the numbers do not decide.** With it everything takes 90 / 90 h, without it 91 / 91 h, and nothing else has to change. It pays for itself inside T6. So it stays only if it can be seen well. If it stays, its card has to wait for Triangulum: otherwise many light the pink cloud in a galaxy that is still closed (75 % of those who buy at random, 92 % of those who buy the dearest card).

**Magellanic Stream: three levels, no gate.** Buying it before the Clouds never happened to needed only, to everything, or to those who take the first lit or the cheapest card. It happened in 4 % of the runs at random and of those that take the dearest card, and nearly always to players who put the extras or the pulls first on purpose. The price cannot prevent that, and it does no harm: the Clouds stand there as pale smudges from the start, so the strands do not hang on nothing. The line of the Stream must not say that we already have the Clouds.

**Council of Giants: gives nothing in T6, and each level makes one card of T7 stronger, x 1.1 (x 1.46 with all four).** What the last purchase of each earlier tier gives: Heliopause strengthens a card of its own tier, Open Cluster and Sagittarius Stream give only the line, Active Nucleus gives nothing in T4 and makes Sagittarius A* in T5 x 1.5 stronger, Dark Matter Halo raises everything x 1.8. Active Nucleus is the example to follow. The four are not ours, so they should not give mass now. Everybody buys all four, so it does not touch the balance. In the stand-ins for T7 it saved needed only 16 to 22 h of 118 to 240. A small gift in T6 instead (4e6 a second each) changes the length by 0 to 6 h, so hardly anybody would feel it. The T7 card is named when T7 is planned; until then the field stays empty.

**Andromeda and the first giant in one visit.** This happens to 5 / 17 % of needed only and 25 / 20 % of everything (up to 53 % when the visits lie at random hours). Triangulum lies between them every time. Two things make it harmless: the new cards show only when the crossing is over and its line could be read, and those who buy everything have two and a half days left up there. I would not add a waiting time; a card that comes "later today" is a rule nobody could understand.

**Tidal Streams: mass per second.** As pulls (15 a second a level) the hours are the same: 91 / 91 against 90 / 90. Mass per second is better because it gives everyone the same (a pull is worth twice as much to a player who bought everything), because the Stream is already the extra that pulls, and because these stars lie still while what pulls should flow.

**The hand: 3 percent a level, at most one tap a second.** (The hours here are from before 2026-12-27. Since then the tap cards of T3 to T5 add 1.4 seconds to it: `gameplay-design.md` §5. `hand.js` counts them.)

| | No taps | One a second | Ten a second |
|---|---|---|---|
| three visits a day | 123 h | 122 h | 121 h |
| without a break, one tap a second counts | 66 h | 55 h | 54 h |
| without a break, every tap counts | 66 h | 55 h | 23 h |

With all nine levels one tap a second is 21 percent of what comes in during a visit; without the card it is 0.1. On arrival the first level alone makes a tap 8 times as strong for needed only (1.7e5 to 1.4e6) and 24 times for everything. With 5 percent a level it would be 30 percent of a visit, and somebody who never stops tapping would be a quarter faster. The limit is needed: without it fast tapping cuts the tier to a third.

## 3. All kinds of players

| Player | h | Crossing after | Left at the top | Highest mass |
|---|---|---|---|---|
| **needed only** | 115 (104-129) / 121 (107-129) | 89 / 97 | 24 / 24 | 9.8e12 / 9.4e12 |
| **everything** | 90 (75-99) / 90 (80-105) | 26 / 28 | 63 / 64 | 2.5e13 / 2.6e13 |
| free: always the first lit card | 123 (101-136) | 77 | 46 | 1.9e13 |
| free: always the cheapest | 78 (66-82) | 64 | 13 | 1.4e13 |
| free: always the dearest | 183 (162-219) | 115 | 69 | 1.4e13 |
| free: the best return | 111 (99-125) | 89 | 24 | 9.7e12 |
| free: extras first | 95 (79-114) | 59 | 37 | 2.6e13 |
| free: at random | 128 (101-159) | 97 | 33 | 1.5e13 |
| free: what pulls first | 129 (112-139) | 84 | 46 | 2.0e13 |
| little brought: first lit / cheapest | 197 / 124 | 138 / 105 | 59 / 17 | 1.4e13 / 1.1e13 |
| little brought: dearest / extras first | 210 / 199 | 138 / 145 | 71 / 54 | 1.4e13 / 1.4e13 |
| little brought, only the line and what it asks for | 160 (131-170) | 114 | 47 | 6.6e12 |
| changes their mind: little, then all extras | 198 (185-211) | 89 | 108 | 1.7e13 |
| changes their mind: much, then only needed | 39 (31-49) | 26 | 13 | 1.6e13 |
| casual, needed only | 225 (167-464) | 173 | 14 | 5.0e13 |
| casual, everything | 168 (105-314) | 58 | 92 | 1.5e14 |
| one or two visits a day, needed only / everything | 148 / 119 | 110 / 28 | 23 / 76 | 3.3e13 / 8.3e13 |
| waited 3 days in T5 | 78 (63-89) | 35 | 43 | 2.5e13 |
| waited 14 days in T5 | 0 | 0 | 0 | 1.9e14 |
| ten taps a second / never taps | 128 / 122 | 83 / 76 | 47 / 48 | 1.9e13 / 1.9e13 |
| visits at random hours, needed only | 119 / 122 | 91 / 97 | 27 / 26 | 1.5e13 / 1.4e13 |
| visits at random hours, everything | 90 / 94 | 29 / 29 | 61 / 68 | 3.9e13 / 4.1e13 |

"Only the line and what it asks for" buys what fills the line and one level of each of the first three cards, because Andromeda waits for those.

- **Stuck:** nobody who takes one level of each card he is offered. A robot that buys nothing but what fills the line, and refuses the first three cards for ever, stays in front of Andromeda (60 of 60). The slowest of all others: the poorest arrivals (1.7e7 a second) who refuse every other card until all three levels of the Magellanic Stream are bought: 19 days. The poorest who buy only the line and what it asks for: 9 days.
- **Running away:** nobody. Every card has a last level. The income ends at 3.3 to 6.9e8 once everything is bought. Who stays 30 days longer holds 0.8 to 1.8e15, in a straight line.
- **A purchase in nearly every visit:** both main kinds have 0 to 1 visits without one. The first card can be paid in the first visit by 62 to 98 percent, by the second visit by all.
- **Who waited 14 days in T5 still buys the whole tier in one visit.** I tried no price that helps, because none can: they hold 1.9e14, and the whole tier costs 1.5e14. The gates at least keep the order.

### If the owner says no

| | needed only h | everything h | Crossing for everything | On the first day | Highest, everything | Income on leaving |
|---|---|---|---|---|---|---|
| **the plan** | 115 / 121 | 90 / 90 | 26 / 28 h | 5 / 7 % | 2.5e13 | 5.8e8 |
| T5 stays as it is | 105 / 117 | 54 / 54 | 14 h | 47 / 55 % | 3.5e13 | 8.5e8 |
| older bonuses raise T6's cards | 115 / 121 | 53 / 56 | 23 / 24 h | 7 / 15 % | 4.4e13 | 1.2e9 |
| both | 105 / 117 | 38 / 40 | 15 h | 45 / 53 % | 5.2e13 | 1.5e9 |

So each "no" costs those who buy everything about 35 h of the high point, and both together 50 h. Dearer extras bring most of the hours back (84 / 85 h if T5 stays, 78 / 80 h if the older bonuses act; prices in `slate.json` under `swaps`). They do not bring back the rest: with T5 as it is about half would cross on the first day, and the mass goes to 4 to 5e13, eight to ten times the group.

## 4. Visit by visit

**Needed only.** The run in the middle: 114 h, crossing after 89 h, arrives in the afternoon with 5.7e11.

| Visit | After h | In hand | Income after | Line | Bought | What one sees |
|---|---|---|---|---|---|---|
| 0 | 0 | 5.7e11 | 5.2e7 | 0 % | Circumgalactic Medium 1 | A first thin layer of gas around Andromeda |
| 1 | 4 | 1.1e12 | 6.8e7 | 0 % | Circumgalactic Medium 2-3 | One around ours, one farther out |
| 2 | 17 | 3.4e12 | 8.2e7 | 10 % | **Magellanic Clouds**, Dwarf Galaxies 1 | Two smudges beside us open, with the pink Tarantula. The first small galaxy |
| 3 | 21 | 1.5e12 | 9.8e7 | 10 % | Circumgalactic Medium 4-5 | The gas reaches farther |
| 4 | 29 | 3.1e12 | 1.2e8 | 13 % | Dwarf Galaxies 2, Circumgalactic Medium 6-7 | A second small galaxy, more gas |
| 5 | 40 | 4.5e12 | 1.2e8 | 18 % | Dwarf Galaxies 3-4, Classical Novae 1 | Two more; single stars begin to come up and fade in Andromeda |
| 6 | 47 | 3.2e12 | 1.3e8 | 21 % | Dwarf Galaxies 5, Circumgalactic Medium 8, Local Group Coupling 1 | A fifth; a pale cloud of hydrogen toward Triangulum; one more galaxy answers a tap |
| 7 | 54 | 3.1e12 | 1.4e8 | 23 % | Dwarf Galaxies 6, Classical Novae 2 | A sixth; two novae at a time |
| 8 | 65 | 5.5e12 | 1.6e8 | 26 % | Dwarf Galaxies 7, Circumgalactic Medium 9-10, Local Group Coupling 2-3 | A seventh; two more hydrogen clouds, two more that answer |
| 9 | 69 | 2.5e12 | 1.8e8 | 26 % | Circumgalactic Medium 11-12 | The gas is complete |
| 10 | 76 | 5.0e12 | 1.9e8 | 28 % | Dwarf Galaxies 8, Classical Novae 3-4 | The last small one. **Andromeda's card comes** |
| 11 | 89 | 8.6e12 | 2.3e8 | 80 % | **Andromeda**, **Triangulum**, Local Group Coupling 4-5 | **The crossing.** Ours, small and whole, between the two others. The answers come back to the finger. Then the pale spiral opens, blue and pink |
| 12 | 93 | 3.4e12 | 2.3e8 | 85 % | Council of Giants 1 | A stranger far behind us |
| 13 | 101 | 6.8e12 | 2.3e8 | 95 % | Council of Giants 2-3 | Two more |
| 14 | 114 | 1.1e13 | | 100 % | Council of Giants 4 | The fourth. The way out is open |

**Everything.** The run in the middle: 88 h, crossing after 26 h, arrives early in the morning with 3.3e11.

| Visit | After h | In hand | Income after | Line | Bought | What one sees |
|---|---|---|---|---|---|---|
| 0 | 0 | 3.3e11 | 2.6e8 | 0 % | Local Group Coupling 1 | A first pale cloud of hydrogen; one more galaxy answers a tap |
| 1 | 1 | 9.5e11 | 2.8e8 | 0 % | Circumgalactic Medium 1-2, Local Group Coupling 2 | Gas around both galaxies |
| 2 | 9 | 7.9e12 | 3.1e8 | 16 % | **Magellanic Clouds**, Dwarf Galaxies 1-3, Circumgalactic Medium 3-4 | The Clouds open, three small galaxies, more gas |
| 3 | 16 | 7.6e12 | 3.3e8 | 23 % | Dwarf Galaxies 4-6, Circumgalactic Medium 5, Local Group Coupling 3 | Three more on the way to Andromeda |
| 4 | 26 | 1.2e13 | 3.9e8 | 59 % | Dwarf Galaxies 7-8, Classical Novae 1, **Andromeda**, Circumgalactic Medium 6, Local Group Coupling 4 | The last two small ones and the first nova. **Andromeda's card comes,** and in the same visit **the crossing** |
| 5 | 32 | 8.0e12 | 4.1e8 | 90 % | **Triangulum**, Council of Giants 1-2 | The third spiral opens; two strangers far behind us |
| 6 | 40 | 1.3e13 | 4.8e8 | 95 % | **NGC 604**, Council of Giants 3, Circumgalactic Medium 7-8, Classical Novae 2 | The great pink cloud lights up; a third stranger |
| 7 | 51 | 1.8e13 | 4.9e8 | 100 % | Council of Giants 4, Magellanic Stream 1, Tidal Streams 1 | The fourth, and the line is full. A strand from the Clouds, a gold stream at Andromeda |
| 8 | 56 | 1.2e13 | 5.1e8 | 100 % | Magellanic Stream 2, Tidal Streams 2 | The Stream reaches farther; a second gold one |
| 9 | 62 | 1.2e13 | 5.3e8 | 100 % | Magellanic Stream 3, Tidal Streams 3 | The Stream goes round our galaxy |
| 10 | 76 | 2.5e13 | 5.6e8 | 100 % | Tidal Streams 4-6 | Three more |
| 11 | 81 | 1.5e13 | 5.6e8 | 100 % | Tidal Streams 7 | One more |
| 12 | 88 | 2.1e13 | | 100 % | Tidal Streams 8-9 | Two more, last the Giant Stellar Stream, the most golden |

**For the picture this means:** those who buy everything spend the last one and a half days only on extras, nearly all of them at Andromeda. The Tidal Streams have to be worth looking at. In two thirds of the runs of everything (68 / 73 %) and half of needed only (50 / 52 %), Triangulum opens in the same visit as the crossing.

## 5. What T7 takes over

| | Mass in hand | Income a second | From pulls | Pulls a second | A pull | Day |
|---|---|---|---|---|---|---|
| needed only | 3.4e12 / 2.5e12 | 2.4e8 / 2.2e8 | about a sixth | 162 / 158 | 2.5e5 / 2.3e5 | 10.3 / 10.4 |
| everything | 1.0e13 / 5.4e12 | 5.8e8 / 5.5e8 | about 30 % | 370 / 373 | 4.6e5 / 4.4e5 | 9.4 / 10.4 |
| free spenders | 0.7 to 4e12 | 3.3 to 6.3e8 | 24 to 29 % | 230 to 400 | 3.4 to 4.5e5 | 7 to 14 |
| only the line and what it asks for | 1.4e12 | 9.5e7 | about 14 % | 78 | 1.7e5 | 12 |
| casual, needed only / everything | 4.0e13 / 8.9e13 | 2.0e8 / 4.7e8 | 8 / 28 % | 98 / 338 | 1.7e5 / 3.9e5 | 24 / 27 |

- With a first price of about 2e12, 63 to 88 percent of the two main kinds can buy something at once, and everybody by the next visit. With 1e12 it is 90 percent at once.
- The hand keeps its bonus: a tap goes on being worth up to 27 percent of a second of everything, also of what T7 gives.
- One card of T7 that everybody buys gets x 1.46 from the Council of Giants.

**The turn, and the length of the whole game.** T6 now does what "about even" says: both ways leave it on about day 10. From there on they are not even any more. Everything takes about 2.4 times the income along, so it is ahead from the first day of T7. In stand-ins for T7, needed only took 118 h and everything 36 h (prices like T6), or 240 h and 60 h (prices like T5). So the turn lies at the high point itself. "By T10" stays true, "at T10" does not. One tool makes the gap smaller: if T7 too gives everyone the same, and its own cards give far more than what is carried in, it was 119 against 71 h.

For the length this matters a lot. Ten days are over when T6 ends. For 7 to 8 weeks, needed only would have to spend 39 to 46 days in T7 to T11. If everything then stays about 2.4 times as fast, it is through after 26 to 29 days, which is about four weeks, not 5 to 6. To reach both targets, everything may only be about one and a half times as fast after T6. So "the same for everyone" would have to hold for all of the second half.

And one more honest thing: with these targets the way up is 10 days and the way down 25 to 46, two and a half to four and a half times as long. The open points suggest the opposite (three weeks up, ten days down). That has to be decided before T7 gets its numbers; T6 fits either answer.

## 6. What has to change in the engine and the prototype

I built all of this into copies and ran it. `engine/patch.mjs` makes every change on a copy, or on the repository when T6 is really built. `engine/trial-game.diff` and `engine/trial-prototype.diff` show the same to read. The game itself is untouched.

**Four new fields on an upgrade** (`game/src/engine/types.ts`):

| Field | Meaning |
|---|---|
| `sameForAll: true` | The bonuses of earlier tiers do not raise what this card gives |
| `after: ['Andromeda']` | The card comes, and can be bought, when the named ones are complete |
| `begun: ['Classical Novae']` | And when each of the named ones has at least one level. Only Andromeda has it |
| `handSec: 0.03` | For each level, what one tap of the hand adds, as a share of a second of everything that comes by itself; for one tap a second |

| File | Change |
|---|---|
| `game/src/engine/data.ts`, `Prototype/src/sim/data.js` | The eleven cards, T5's three numbers |
| `game/src/engine/core.ts`, `Prototype/src/sim/core.js` | `ownShare` (takes the older bonuses out again), `isOpen` (reads `after` and `begun`), and `hand` as a fourth rate |
| `game/src/engine/runner.ts`, `Prototype/src/sim/runner.js` | T6 among the tiers; what a `sameForAll` card hands on to later tiers (beside `shareInCarry`); the hand in simulated play |
| `game/src/engine/offline.ts`, `Prototype/src/sim/offline.js` | The hand in simulated play |
| `game/src/engine/strategy.ts`, `Prototype/src/sim/strategy.js` | The simulated buyers see only cards that have come, and value T6's cards rightly. They still do not value the hand's bonus |
| `game/src/workers/engineCore.ts` | A waiting card cannot be bought (`waits`) and is not lit; the hand's bonus for one tap a second; the snapshot says `hand`, `handFree` and which cards are `open` |
| `game/src/workers/engine.worker.ts`, `protocol.ts` | Counts whether this second's bonus is used; the new reason `waits` |
| four of the game's checks and one of the prototype's | `dev_jumps`, `profiles_smoke` (both) and `progress_line` took T5 for the last tier. In `parity.t5` the rich player starts with 1e13 instead of 3e13, or he skips four cards of the quieter T5 |

**Not in the trial, still to do when T6 is built:**

- `store/selectors.ts`: `selectMass` adds the hand's bonus to a tap that is not counted yet, once a second, or the counter rises late. The rate per tap at the top left should include it.
- `ui/UpgradeMenu.tsx`: shows only cards that are `open`, each at its fixed place. When a card comes, those below it move down, just when a finger is tapping. The protection against such taps exists for cards that shrink and has to cover cards that come. After the crossing the new cards wait until its line could be read.
- **Two of the game's checks stay red until the rest of T6 is in.** `narrator_queue` wants a line (`desc`) for each of the eleven cards. `one_shot_reconcile` wants them in `ONE_SHOT_NAMES`: by its rule all six that are bought once or fill the line, so also Dwarf Galaxies and Council of Giants, not only the four that are bought once.
- `Prototype/src/ui/playtest.js` hands on through `computeCarryover`, which does not know the bonuses of earlier tiers. If that page is to play T6 and T7, it has to use `composeCarryChain`.
- `engine/profiles.ts`: the target lengths of T6 (4 to 5 and 3.5 to 4 days; today it says 3 to 5 and 5 to 7), in both engines and in both `profiles_smoke`.
- Saves need nothing new. Levels of T5 above 35 are cut on loading, as the game already does.

**Tests.** `engine/t6.test.ts` (49 checks, all pass) and `engine/t6Arrivals.ts` (the two players on arrival) are meant to go into the game; `patch.mjs` puts them there. They say:

- The line adds up, and so do the prices. Nothing needed costs more than 5e12, every extra does.
- No rate changes on the way in. Every card gives both players the same. T7 begins with what T6 ended with.
- The hand counts once a second and nothing automatic gets it.
- No card is there, lit or for sale before its time. Andromeda does not come without one level of each of the three, and comes with it. A card waits only for cards above it in the list, so none can wait for ever.
- Tidal Streams come right after Andromeda, give both players the same, and end with the dearest thing of the tier.
- Five ways of buying, each with little and with much brought, get through in 1 to 15 days. So does a player who first buys one of everything, and six who buy at random. Only one who refuses the first three cards waits for ever.
- Nothing runs away in ten more days. The dev panel can finish the tier.
- Both engines agree: on every number, on which cards are there and what everything gives in 500 mixed states, and on three simulated runs.

All unit checks of the game also ran on a patched copy, with the game's own test tool: 45 files with 965 checks, and only the two named above fail. Types and code style are clean. The prototype's own checks pass too, except `validate`: it compares T1 with three old playtests and misses them by 10 to 13 percent, with T6 and without it. Not run: the browser tests, the build, and anything on a phone.

## 7. What is not good, and what is not certain

- **The mass for everything stays five times too high,** for casual players thirty times. No price cures it. Needed only stand at about twice the group for a moment.
- **Some have less than a day at the top.** Who always buys the cheapest card first has 13 h left after the crossing, or 17 if they brought little. They have bought everything but the extras by then. A casual player who buys only what is needed has 14 h, which is about one visit.
- **Who always takes the first lit card sees the line stand still for about two days,** and for nearly four if they brought little, because cards 1 to 3 do not fill it. T5's list begins with such cards too. It is the order of the list, not the prices.
- **A few still cross on the first day:** 5 to 7 of 100 who buy everything, those who arrive in the morning or with more than about 1e13.
- The simulated buyers play well and hardly tap. Their Coupling comes late (after 59 / 82 h for needed only); a real player will take it earlier, because it is the first card and the cheapest.
- The visits last 15 minutes, and the 24 seconds of the crossing are not counted.
- T7 is three invented stand-ins. Trust the ratios, not the hours.
- The hours of T5 with its three new numbers come from the earlier report. I did not run them again, and nobody has looked at T5's picture with 35 levels.
- *Finish this tier* in the dev panel took 40 to 80 seconds in T6 from a real arrival, about as long as in T5 today.

## 8. How to run it again

In the folder of this file. If it does not lie in the repository, add `--repo=<path to the repository>`. Each command takes 10 to 60 seconds.

- `node simulator/full.js tri2 main,free 60` : the table of players (groups `main`, `free`, `little`, `slow`, `odd`, or `all`). Try a number without changing a file: `node simulator/full.js tri2 main 60 Andromeda.c=4.5e12`. In the environment: `T5NOW=1`, `OLDRAISE=1`, `VISITS=three`, `DETAIL=1` for the other cases.
- `node simulator/days.js` : visit by visit. `simulator/leave.js` : what one takes along. `simulator/hand.js` : the tap. `simulator/seven.js` : the look at T7. `simulator/special.js` : odd ways of playing.
- `node engine/run.mjs` : builds the numbers into a fresh copy and runs the 49 checks there.
- **What to turn:** the total price of the extras sets the hours of everything (1e13 more is about 4 h more). The prices after the crossing (Triangulum, Council) set the time at the top (1e12 more is a little over an hour). The prices before it, together with the Circumgalactic Medium, set when everything crosses.
