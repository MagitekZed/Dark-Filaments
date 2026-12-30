# Simulator/playtests/

Real-player playtest logs used as calibration ground truth. New logs land here; the simulator is tuned to match them within target bands per tier.

## Naming convention (going forward)

`dark-filaments-t<TIER>-<DATE>_<CPM>cpm_<HANDOFF>[_<NOTES>].json`

- `<TIER>` — `t3`, `t2`, etc. The tier where the run was played (or which it last advanced to).
- `<DATE>` — ISO date `YYYY-MM-DD`.
- `<CPM>` — autoclicker setting in clicks-per-minute (e.g. `60`, `100`, `150`).
- `<HANDOFF>` — the mode chain used at skip-to-tier, joined with `-` (e.g. `comp-comp`, `thresh-thresh`, `comp-thresh`). For T1-native runs, omit.
- `<NOTES>` — optional flags, e.g. `throttle-corrected`, `pre-tuning-v5M`.

Each cleaned/corrected log carries a sidecar `.meta.json` of the same stem with `correction`, `raw_headline`, `corrected_headline`, and any flags worth knowing.

Older T1 playtest logs (May 2026, pre-multi-tier) use the prior `playtest_log_<CPM>cpm.txt` plain-text format; preserved for lineage.

### Copied runs (since 2026-12-28)

The dev panel copies a run as a text (*Playthrough*, *Copy this run*), and the owner pastes it into the chat. It is kept here as it came, as `dark-filaments-t<TIER>-<DATE>_copied-run[_<NOTES>].txt`. Under THE CARDS stands when each level was bought, in hours since its tier began (`0.047*3`: three at once), which is enough to play the run again with the engine; `game/src/test/engine/play_record.test.ts` has a reader for it. What the owner noticed goes into the notes below.

## Index

| File | Tier | CPM | Handoff | Date | Notes |
|---|---|---|---|---|---|
| `playtest_log_60cpm.txt` | T1 | 60 | n/a | 2026-05-07 | Original T1 calibration set; plain-text format |
| `playtest_log_100cpm.txt` | T1 | 100 | n/a | 2026-05-07 | Original T1 calibration set; plain-text format |
| `playtest_log_150cpm.txt` | T1 | 150 | n/a | 2026-05-07 | Original T1 calibration set; plain-text format |
| `dark-filaments-t3-2026-05-11_60cpm_comp-comp_throttle-corrected.json` | T3 | 60 | Comp -> Comp | 2026-05-11 | First real T3 data point. Browser-tab throttle window (8.70 min) removed from raw timeline. See sidecar `.meta.json`. Headline: 28.82 min Threshold / 50.12 min Completion. |
| `dark-filaments-t6-2026-12-26_hand-bought_comp_end-state.json` | T1 to T6 | not noted | n/a | 2026-12-26 | First run by hand through all six tiers, at raised speed. Only the end state, read off the dev panel. HII Region was left at 50 of 75 levels, which alone makes the run almost three days longer. |
| `dark-filaments-t6-2026-12-27_hand-bought_comp_end-state.json` | T1 to T6 | not noted | n/a | 2026-12-27 | Second run by hand through all six tiers, slower (36 times real speed) and with HII Region's new numbers and the hand's share, with auto-click at one tap a second for more than 2 hours out of every 24. Only the end state. 8.3 days, T6 3.0, which is what the engine gives for that much tapping (74 hours for 2 hours a day, 84 without). HII Region was left at 55 of 75 levels, which now costs about 15 hours, or 6 for somebody who taps all the time. |
| `dark-filaments-t6-2026-12-30_copied-run_t6-by-hand.txt` | T1 to T6 | 10 in T6 | jumped to the end of T5 | 2026-12-30 | First copied run. T1 to T5 were jumped (the panel buys everything at once), T6 was bought by hand: 9.8 of its 85.8 hours at 60 times real speed with 10 taps a minute, the rest skipped without a tap or a purchase. 7.05 days in all, everything in T6 bought, no line left. That is what the engine gives for somebody who is always there, buys at once and hardly taps: 6.7 days from the beginning and 81 to 82 hours in T6; with 10 taps a minute without a break 5.4 days, with one a second 2.9. With three short visits a day it is about ten. |

When a new playtest is added, append a row.
