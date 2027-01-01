# Dark Filaments — Gameplay Design

> The upgrades of all tiers, what they do and cost, and how long each tier should take. **T1 to T6** are as in the game. **T7 to T10** are planned in [a document of their own](t7-to-t11-plan.md); their numbers here (§3) are a draft.

This is the gameplay companion to the [design notes](design-notes.md), [voice samples](voice-samples.md), and [visual design](visual-design.md) docs. The rules behind it are in [CLAUDE.md](../CLAUDE.md); where the two disagree, CLAUDE.md is right.

**Version 0.21 · Last updated 2027-01-01**

## Mass-unit lock (M☉)

**Mass throughout this document is denominated in solar masses (M☉).** The mass counter is a real-scale reading, from ~1 M☉ at T1 upward. After T6 it climbs on to about a hundred thousand trillion in T8, and then falls twice, when the view goes inward: to about two thousand trillion for our thread (T9) and three trillion for our galaxy (T10). From T7 on it says how much has fallen together in the picture, ours or not. All numerical references in narrator prose use this unit, including "solar masses," "suns," and "stars" as appropriate to the prose.

**"Target end-mass" reading (locked 2026-05-12 — Reading B, interpretation (a) locked 2026-05-13).** The per-tier M☉ values below represent the **peak mass on the counter at the moment the player crosses the Consolidation gate (the structural-completion moment)**, NOT the literal transition-tick exit mass, NOT the absolute counter maximum during the entire tier (which on Completion path may exceed the named scale during post-Consolidation completionist clean-up), and NOT the cumulative throughput. Concretely: at the moment the player has assembled the tier's structural pieces (Consolidation gate met + saving for the largest in-tier non-completionist purchase), the counter reads ~Target. Subsequent completionist spending drops the counter; transition-tick exit is small and represents "committing the structural mass into the next stage." Narrator beats reference the peak ("the Sun has appeared, the counter reads one solar mass"), not the leftover. Sim-tuner calibrates so the peak in-tier mass lands on the target; bot strategy's immediate-transition behavior means transition-tick mass is always ~1 tick of income (~5-10% of target), which is fine under this reading.

Solar mass targets per tier. T1 to T6 are tuned to them. The rows from T7 on come from the [plan for T7 to T10](t7-to-t11-plan.md) (§9) and are checked again when each tier gets its numbers.

| Tier | Name | Target end-mass | Real-astronomy anchor | Notes |
|---|---|---|---|---|
| T1 | Solar System | **~1 M☉** | Sun (1 M☉) + planets (~0.0014 M☉) | Sun dominates; locked. |
| T2 | Stellar Neighborhood | **~10³ M☉** | Pleiades-class open cluster (600-4,000 M☉); local-disk volume of a few hundred pc | **Bridge tier — gets the day-1 second-milestone calendar slot (2-8h Engaged Comp).** Reads as "Pleiades-scale stellar neighborhood." Name moved down from old T3 in the 2026-05-13 afternoon reshape (replacing the morning's Stellar Association insertion). |
| T3 | Dwarf Spheroidal | **~10⁵-10⁷ M☉** (anchor ~10⁶·⁵) | Draco (~2×10⁷ M☉ virial), Ursa Minor (~2×10⁷), Sculptor (~3×10⁶), Sextans (~5×10⁶) — local-group dwarf spheroidals, dark-matter-dominated (Draco mass-to-light ~440) | **Added 2026-05-13 afternoon reshape.** Fills the 10⁵-10⁷ M☉ gap between Stellar Neighborhood (10³) and Galactic Arm (10¹⁰). Physics: hierarchical structure formation via minor mergers — dSphs are the surviving fossils of the population the Milky Way's halo was built from. Narrative hook: "the dark matter we are embedded in has a name." Carries the first patient-universe return calendar slot (24-48h Engaged Comp). Sources: McConnachie 2012 (arXiv:1204.1562); Mateo 1998 ARA&A; Bullock & Boylan-Kolchin 2017 (arXiv:1707.04256); IAU morphological classification (de Vaucouleurs). |
| T4 | Galactic Arm | **~10¹⁰ M☉** | Major spiral-arm stellar content (Milky Way ~6×10¹⁰ M☉ across 4 arms + disk) | Anchors the (formerly T3) tier-up line "Ten billion suns, quietly held." The 10³ → 10¹⁰ jump previously here is now split: 10³ (T2) → 10⁶·⁵ (T3 dSph) → 10¹⁰ (T4). The "ten billion suns" beat still lands off a 10³·⁵× jump from dSph — drama from named scale + quiet verb, not from absolute cliff size. |
| T5 | Galaxy | **~10¹² M☉** | Milky Way / Andromeda virial mass incl. dark halo | L* spiral. Locked. |
| T6 | Local Group | **~3×10¹² – 10¹³ M☉** | Local Group total mass: most new work 2.5 to 3.2×10¹² M☉, from the fall of Andromeda alone about 5×10¹² ([glossary](science-glossary.md), T6) | **The high point.** After this tier there are no new kinds of upgrades and no extras. |
| T7 | Local Supercluster | **~10¹⁵ M☉**, to be checked with its numbers | Local Supercluster about 10¹⁵; the Virgo Cluster alone ~1.2×10¹⁵ by the older note | We are in no cluster and do not fall into Virgo. |
| T8 | Cosmic Web | **~10¹⁷ M☉** | All that has fallen together in the picture | The most the counter ever shows. |
| T9 | Filament | **~2×10¹⁵ M☉** | Our own thread: the Centaurus Cluster, Virgo, us | The view goes inward, and the mass falls for the first time. |
| T10 | Causal Horizon | **~3×10¹² M☉** | Our galaxy, one with Andromeda | The mass falls for the second time: *Three trillion suns. Nothing else was ever bound to us.* |

**The 10⁵-10⁷ M☉ slot (T3 Dwarf Spheroidal) softens the prior 10⁷× T3 → T4 cliff.** The 2026-05-13 morning Stellar Association insertion left the 10³ → 10¹⁰ jump intact (just moved it from T2→T3 to T3→T4). The afternoon reshape addressed it directly: T2 Stellar Neighborhood (10³) → T3 Dwarf Spheroidal (10⁶·⁵) → T4 Galactic Arm (10¹⁰), splitting the cliff roughly in half on a log scale. The dSph candidates (Draco, Ursa Minor, Sculptor) are gravitationally bound, dark-matter-dominated, named, mass-anchored, and IAU-recognized — clearing the "real cosmology only" bar without resorting to retconned terminology. Science-director's earlier "real-astronomy sparsity" framing for the 10⁷× jump softens here: the gap isn't *as* sparse as the broader dwarf-galaxy family suggested — dSphs specifically are a defensible named class at the right mass.

**T1 → T2 ladder (1 → 10³ M☉)** is the day-1 hook + bridge. First reward (T1, ~10 min, first sitting) and bridge reward (T2 Stellar Neighborhood, 2-8h, "we are not alone"). The 10³× jump in mass over a same-day calendar window is where the player learns the long-burn rhythm — the universe isn't waiting for them, but it isn't faster than them either.

**Citations (2026-05-12 science-director pass; those for Laniakea, the Sloan Great Wall, the cosmic web and the horizons belonged to the old rows from T7 on):** Local Group MNRAS 2010; Laniakea Nature 2014; Sloan Great Wall A&A 2016; cosmic web baryon content PMC 2016; Wikipedia for Observable Universe / Event Horizon / Particle Horizon / Virgo Cluster / Coma Cluster / Open Cluster / Stellar Density / Milky Way. Full URLs in the 2026-05-12 review record.

## Changelog

- **0.21 (current)** — 2027-01-01: Stellar Kinematics ends at 60 levels instead of 99, so that nobody skips T3 by staying in T2 (§3, Tier 2).
- **0.20** — 2026-12-30: T6 is open in normal play (§3, Tier 6). Open Cluster gives 0.5 mass a second, so that nobody arrives in T3 with nothing to buy for days (§3, Tier 2).
- **0.19** — 2026-12-30: the mist and the groups as the owner played them in the trial: a first tap takes 20 percent and each later one less; nothing holds the end back (§5). How much mist a day of tapping leaves has to be worked out again (§8). Which near galaxies T10 does not show yet (§3).
- **0.18** — 2026-12-30: the seventeen cards of T7 to T10 get 106 levels and draft prices (§3), and the hand gets more to do on the way down: mist, groups, a thread to hold (§5). No numbers of T1 to T6 changed.
- **0.17** — 2026-12-29: the second half as the owner decided it: ten tiers, about two weeks, faster from T7 on for whoever bought everything, a mass that falls twice, what a tap is worth after T6. The old notes on T7 to T11 are cut down to raw material (§1 to §8). No numbers of T1 to T6 changed.
- **0.16** — 2026-12-27: tapping is worth it in the later tiers. From T3 on the tap card of each tier also gives the hand a share of what comes by itself, and patient tapping makes the game a little shorter (§5). Whoever never taps feels nothing of it. The screen no longer names automatic taps (§2). §3, Tier 6: Triangulum and Tidal Streams come also if the crossing is not played any more, and when a line before Andromeda is not said. Andromeda waits for the line of the arrival, too.
- **0.15** — 2026-12-26: HII Region begins dearer and its levels add up almost evenly, so that stopping early costs no more than with its neighbors. High-Velocity Cloud strengthens it instead of Dust Lane Density. T5 takes those who buy everything about 5 hours longer: §3, Tier 4, "Calibration outcomes".
- **0.14** — 2026-12-26: T6's picture, moves and tap are in the game; Stream B in place of the Western Shelf. Two of its lines are corrected after the facts were checked: Magellanic Clouds and Triangulum. No numbers changed.
- **0.13** — 2026-12-26: T6 as built replaces the old notes: eleven cards, their numbers and lines, a list that grows in four steps, a bonus only for the hand. Its target length is 4 to 5 days for only what is needed and 3.5 to 4 for everything.
- **0.12** — 2026-12-26: T5 ends a little quieter, so that T6 lasts: Galactic Rotation and Stellar Halo have 35 levels instead of 45, Satellite Galaxies begin at 3 instead of 6 trillion.
- **0.11** — 2026-12-25: the old notes on T6 point to its new plan. No numbers changed.
- **0.10** — 2026-12-24: the notes on T5's upgrades fit its new lines and its picture (§3, Tier 5; §6). No numbers changed.
- **0.9** — 2026-12-24: new numbers for T5, set to the real mass of the Milky Way. With them Subhalo stops multiplying what T4 gives, and Dust Lane Density and HII Region end at 30 and 75 levels: §3, Tier 5, "Calibration outcomes".
- **0.8** — 2026-12-24: Consolidate, the line under it and the black hole of T5 as built or being tried. No numbers changed.
- **0.7** — 2026-12-24: the owner's decisions from the rules review are in (one currency, eleven tiers with the high point at T6, Subhalo's effect is in the rates on the screen, automatic pulls work calmly, no second versions of lines). §1, §2 and §4 to §9 corrected; T6 to T11 marked as old notes.
- **0.6**
  - **2026-12-23 — First-purchase lines of T1-T4 are the user's chosen texts, as in the game.** T1's table lists all seven upgrades.
  - **2026-12-23 — T3 bounded for every way of buying (in-version edit).** Subhalo `maxLevels` 99 → 10, Population II `maxLevels` 99 → 20, synergy B +0.03 → +0.015 per level. A player who simply bought the first lit card took T3 past 10⁴⁰ M☉. Results and the levers compared: §3 Tier 3, "Calibration outcomes".
  - **2026-05-14 — UX workstream closing pass — T1-T3 upgrade slates flavor field split (structural, no prose changes).** Under the new **Two-voice UI** and **Upgrade cards are prose-first** load-bearing rules in CLAUDE.md, every T1-T3 upgrade now carries two text fields explicitly: the existing narrator-voice prose is the **first-purchase line** (fires once per upgrade per game as an ephemeral fade-in in drift-and-fade register per visual-design.md §7); the persistent **card description** is a clinical one-liner (TO-WRITE on the writing backlog — see voice-samples.md §Writing Backlog). T1 table extended with a new "Card description (TO-WRITE)" column; T2 and T3 sections gained a "Flavor field split" note at the top of each tier (numbered-list / structured-table format makes a per-row column expansion invasive — the note enumerates all upgrades whose card descriptions are TO-WRITE). No existing prose modified.
  - **2026-05-14 — T4 Galactic Arm numerical retune LANDED (Step D iter #9).** §3 Tier 4 numerical columns replaced — old pre-renumber pre-M☉ values (e.g., DLD initCost 5,000, HII 8,000, GC 150M) swapped for iter #9 locked values from `data.js`: stackables DLD 150K / HII 240K / PM 450K (addMpc 160) / SDW 600K (addAps 2.0) / HVC 3B (addAps 4.0, completionist max-5); one-shots Galactic Bulge 6M with `addMps: 60, selfMps: 1.20` (7 × 0.75 = 5.25 consolidation, tiered) / Sgr B2 18M (consolidation 2.25) / Globular Cluster 100B (consolidation 0, completionist `allMps: 1.42`) / Active Nucleus 20B (consolidation 8.125, T4→T5 gate). Consolidation budget 15.625 = 1.0 × 2.5³. Five synergies preserved verbatim (A within Sgr B2 → PM ×1.5 flat; B within DLD → HII ×1.06/lvl; C within HVC → DLD ×1.10/lvl cross-stat; **D cross-tier Local Bubble T2 → HII Region T4** ×(1 + 0.04 × LB_level) additive — first cross-tier synergy in the game, physics verified per Zucker 2022; **E cross-tier outbound AN T4 → Sagittarius A* T5** ×1.5 flat). New "Calibration outcomes" sub-section landed under the consolidation math: 4 primary engaged pairings within ±15% drift band (p1 -24.2% / p2 +2.8% / p3 -3.3% / p4 +16.2%); Reading B Threshold peak ~4.4-4.5×10¹⁰ M☉ (~2× named scale, within ±0.5 dex acceptable); Comp peak ~2.4-3.4×10¹¹ M☉ (~30× named scale during completionist clean-up — acceptable under CD-2/NEW-1 loose pre-peak); 0% DNF rate; mass-band ratios 2.2-3.4× above bot reference — **the lowest above-band overshoot of any tier so far** (T2 ~150×, T3 ~5×, T4 ~2-3×). Comp-vs-Threshold cumulative gap +1.5% (informational only under CD-2/NEW-1). T1/T2/T3 byte-identical preserved at p17 bot-60cpm × comp-hoarder seed=1 (T1 11m 40s / T2 1h 8m / T3 9h 36m). Iteration history (9 iterations): key levers were AN initCost (1B → 30B → 20B), HVC initCost (1B → 2B → 3B), GC initCost (15B → 50B → 100B); HVC was the biggest Comp-vs-Thr lever; AN was the most load-bearing single value (sized to land Threshold peak at gate-cross near 10¹⁰ named scale). All locked harnesses pass: save_migration 56/56, validate_offline 38/38, validate_subhalo 28/28, profiles_smoke 396/396. **Stale PHASE-2-CONSOLIDATION-RESCALE interim scaffolding from the 2026-05-13 ladder renumber retired** — T4 numerical content is now first-class current. Tier 4 intro paragraph updated to reflect the retune-locked state. The +65–75% Comp-vs-Threshold band target previously flagged in this section is retired under the CD-2/NEW-1 reframe; pre-peak gap is informational only going forward.
- **0.5**
  - **2026-05-13 evening — Thr T3 Engaged calendar band expanded 18-36h → 22-44h per CD-2/NEW-1 loose-pre-peak reframe.** Original 18-36h band encoded a 25% Thr-faster-than-Comp assumption (27/36 midpoint ratio = 0.75) that predates the 2026-05-13 reframe and that the slate's actual physics doesn't manufacture. Latest 3-seed sweep (seeds 1 / 1337 / 451621332, N=50/30/20) showed Thr engaged p50 clustering 35-37h — natural slate behavior outside the over-tight band. New 22-44h band (midpoint 33h) accommodates observed p50 within ±15% drift; preserves a soft Thr-faster-than-Comp ratio (33/36 = 0.92) without forcing tight numerical calibration. No T3 slate numerical changes; calibration is the band itself. `profiles.js` ENGAGED_TARGETS updated; §1 calendar table updated; no smoke-test assertion change required (no test asserted the prior 18-36h values literally).
  - **2026-05-13 evening — T3 Dwarf Spheroidal numerical calibration LANDED (Step D iter #10).** Replaces the shape-only slate from the 2026-05-13 afternoon reshape with locked numerical values. §3 Tier 3 section gains the calibrated stackables / one-shots tables (mirroring the T4 / T5 table format), a "Subhalo — first hidden-channel upgrade" sub-section documenting `carryMpsMult` semantics + the α=1.08 / β=0.03 user-ratified felt-magnitude lock, and a "Calibration outcomes" sub-section covering the four engaged primary pairings within ±15% drift (p1 -12.1%, p2 -7.1%, p3 +8.5%, p4 +14.7%), Reading B mass anchors (Threshold peak ~2.5M M☉ at -21% within ±0.5 dex; Comp peak ~8M M☉ at +2.5× over named scale, mirroring T2 iter #24 Comp-overshoot pattern), felt-investment shape (Comp p50 = 15 Subhalos / Thr p50 = 7 Subhalos, both in band), and the +6.9% Comp-vs-Thr gap as informational only under the CD-2/NEW-1 reframe. T1/T2 byte-identical preserved (T1 11m 40s, T2 1h 8m at p17 bot-60cpm × comp-hoarder seed=1). All locked harnesses pass: save_migration 56/56 (up from 53/53; added v1/v2/v3 refused-load checks across SAVE_VERSION 2→3→4 bumps), validate_offline 38/38, validate_subhalo 28/28 NEW, profiles_smoke 396/396. Stale "engine field is a relic from the pre-rename term" parentheticals on the §3 Tier 4 Galactic Bulge implementation note and the T4 / T5 Consolidation-math footers updated — the engine-wide `cohesion` → `consolidation` rename landed 2026-05-13 (~470 identifier renames across 24 files; SAVE_VERSION 3 → 4); engine identifiers are now canonical, not relic. Workstream: engineering plan → Step A+B engine renumber + shape-only T3 insert → Step C Subhalo hidden-channel extension → Cohesion→Consolidation rename → Step D sim-tuner calibration. Sim-tuner Step D took 10 iterations; engineering took ~3 sub-steps. T4 Galactic Arm numbers remain PHASE-2-CONSOLIDATION-RESCALE interim scaffolding under the renumber — T4 retune queues as the next workstream.
- **0.4**
  - **2026-05-13 afternoon — T2/T3 reshape (Stellar Association retired; Dwarf Spheroidal inserted at T3).** User reflection on the morning's Stellar Association insertion surfaced two real issues: (1) "Stellar Association" and "Stellar Neighborhood" read as semantically duplicative to a non-astronomer player — the unbound/bound technical distinction doesn't carry; (2) the actual mass cliff worth filling was the original 10³ → 10¹⁰ T2→T3 jump (now T3→T4 under renumber), not the 10⁰ → 10³ T1→T2 jump where Stellar Association sat. Creative-director confirmed: the original insertion was a misstep — "biased toward astronomical-precision over reader-clarity." Science-director softened their earlier "no natural tier names in 10³-10¹⁰" framing — **Dwarf Spheroidal** (dSph) at ~10⁶·⁵ M☉ clears the bar: IAU-recognized morphological class, named anchors (Draco, Ursa Minor, Sculptor, Sextans), dark-matter-dominated (Draco mass-to-light ~440), hierarchical-structure-formation fossils. **New shape:** T1 Solar System (1 M☉) → T2 Stellar Neighborhood (10³, KEEPS the 2-8h day-1-bridge calendar slot) → T3 Dwarf Spheroidal (~10⁶·⁵, 24-48h first patient-universe return) → T4 Galactic Arm (10¹⁰). T4-T11 unchanged from the morning renumber (peak still T6, inversion still T10, final tier still T11). The "Ten billion suns, quietly held" T4 tier-up line still earns its weight off the ~10³·⁵× climb from dSph (CD: "drama from named scale + quiet verb, not from absolute cliff size"). Mechanical work: M☉ table T2/T3 rows rewritten; calendar table T2/T3 names updated; profiles.js ENGAGED_TARGETS labels updated; voice-samples.md T2 line restored to Stellar Neighborhood (preserved verbatim) and T3 becomes Dwarf Spheroidal TO-WRITE stub with SD's hierarchical-merger physics hook; design-notes §16.5 cosmological time-arc table updated; CLAUDE.md state-of-play bullet updated. **Phase 2 still deferred:** new T3 Dwarf Spheroidal upgrade slate design (creative + science + writer); data.js engine renumber + new T3 upgrades; sim-tuner numerical calibration for 24-48h T3 calendar under Reading B.
  - **2026-05-13 morning — New T2 Stellar Association inserted (11-tier ladder; creative-director + science-director + user consensus). RETIRED same day** in favor of T3 Dwarf Spheroidal — see afternoon entry above. Morning entry preserved here as lineage record. Original 2026-05-13 morning entry follows:
  - **2026-05-13 morning — New T2 Stellar Association inserted (11-tier ladder; creative-director + science-director + user consensus).** Followed-on from the 2026-05-12 T1/T2 calendar revision: user noted the 10-min → 24-48h T1→T2 cliff was steep for retention. Proposed inserting a new tier between T1 (Solar System) and old-T2 (Stellar Neighborhood) targeting "a few hours" calendar — two day-1 milestones to hook players. Science-director confirmed **Stellar Association** at ~10²·⁵ M☉ (Sco-Cen scale, ~300 M☉) as a defensible IAU-recognized tier name (no upgrade-slate collisions; OB/T associations are real, ~436 confirmed members in Sco-Cen; ~90% of stars born in associations and drift apart — clean narrative bridge from solitary star to stellar siblings). Creative-director initially proposed lowering old-T2 instead (Option B from the previous round) but **flipped to insertion** when user pointed out that 11 tiers with peak at T6 (5 up / PEAK / 5 down) is geometrically *more* symmetric than 10 tiers with peak at T5 (4 up / PEAK / 5 down). T6 Local Group becomes the new PEAK tier; T7 Galactic Cluster inherits Eridanus Reach pivot adjacency; T10 Cosmic Web is the new INVERSION tier; T11 Causal Horizon is the new final tier. M☉ table (§1) and calendar table (§1) both renumbered. New T2 calendar target: **2-8h Engaged Comp / 1.5-6h Engaged Thr** (wider band lets clicking stay impactful through the tier). Total Engaged Comp range preserved at ~28-41 days. Load-bearing rule CD-6 ("Strategic choice locks at T5") rephrased to "Strategic choice locks at the PEAK tier" (rules-guardian vetted; semantic content preserved). Four other load-bearing rules referencing tier ordinals also renumber-proofed in parallel (Inventory T10 reveal → final-tier reveal; M☉ anchor at T10 → at final tier; Causal Horizon T10 → final-tier name; CMB by T10 → by final tier). **Phase 1 scope (this changelog entry):** design docs + ENGAGED_TARGETS in profiles.js. **Phase 2 deferred (next workstream):** new T2 upgrade slate design (creative + science + writer); data.js renumber of existing T2-T10 tier fields up by one; T2 Stellar Association narrator tier-up line; sim-tuner numerical calibration to actually produce 2-8h T2 calendar under Reading B. Until Phase 2 lands, the engine produces the old 10-tier game and drift detection against T2-T11 calendar targets reads as mismatched.
  - **2026-05-12 T1/T2 per-tier calendar targets revised (creative-director playtest-tab weigh-in).** §1 per-tier calendar table updated: T1 Engaged Completion **2-4h → 8-15 min**; T1 Engaged Threshold 2-4h → 7-12 min; T2 Engaged Completion **8-12h → 24-48h**; T2 Engaged Threshold 6-10h → 18-36h. Rationale (creative-director read): the 2-4h T1 target was inherited from the continuous-bot framing where calendar ≈ active; under the trajectory model the engaged player's onboarding session completes T1 in ~10 min of active play regardless of cpm — and this is the correct genre contract for a long-burn idle clicker ("first reward in your first sitting"). T1 is the hook; tutorials don't gate. T2 is where the patient-universe rule first manifests — the player buys a few stackables, recognizes they can't finish today, returns tomorrow to accumulated mass. The prior 8-12h T2 target let onboarding-engaged players reasonably finish T2 in one long session, undermining the load-bearing "the universe is patient" rule. The new 24-48h target makes T2 the first tier that MUST require return. T3-T10 calendar targets unchanged. Total Engaged Comp range shifts from 27-40 days to 28-41 days (≈5-6 weeks still the headline). Sim-tuner T2 numerical re-calibration is the next workstream — the engine must now ACTUALLY produce a 24-48h T2 under Reading B numbers. `ENGAGED_TARGETS` in `Prototype/src/sim/profiles.js` updated to drive drift detection against the new bands; the previously-flagged "-95% HIGH-under" at T1 across every engaged pairing now reads as drift "within ±15%."
  - **2026-05-12 player profile redesign + simulator tab rebuild (tooling pass; no gameplay slate changes).** Calibration tooling refresh feeding T2+ retunes. Buyer profile catalog axed on `path × hoarding-preference` (4 entries: comp-hoarder / comp-rusher / thr-hoarder / thr-rusher; old 5-profile catalog retired — `inSessionPurchases` and `completionistAggressiveness` weren't real player differentiators). Timing profiles became **trajectory-based**: each carries a 6-phase calendar-day schema (0-60min "onboard" / 60min-1day "same-day" / 1-3d "peak" / 3-7d "routine" / 7-21d "taper" / 21+d "drift"). Six profiles total (realistic-engaged / -moderate / -casual / -drift + hyper-onboard floor + bot-60cpm legacy baseline). `REALISTIC_PAIRINGS` rebuilt to 17 entries (4 primary at N=50 / 8 secondary / 2 stress / 2 floor / 1 legacy). Simulator tab rebuilt around two sub-views (Single-Run + Sweep) consuming a new `sim/sweep.js` sim-core extracted from the CLI harness. **No gameplay rule, no upgrade slate, no narrator line, no flavor text changed.** Per-tier calendar targets table (this doc §1) unchanged. Calibration apparatus only — feeding the queued T2-T10 retune workstream.
  - **2026-05-12 T1 retune (M☉ denomination + Reading B + steep engagement curve).** First tier retuned under the long-burn post-v1 design pass. Sim-tuner iteration #2 spec landed in `data.js`: T1 numerical fields rescaled (initCost / addMps / addMpc / baseMps); `DEFAULT_PARAMS.baseMpc` 1.0 → 0.00120; `perTierEngagement` curve retired (1.00 / 0.85 / 0.80 / 0.70 / 0.50 / 0.45 / 0.40 / 0.35 / 0.30 / 0.30) and replaced with steep witness-phase shape (0.90 / 0.25 / 0.08 / 0.05 / 0.04 / 0.03 / 0.025 / 0.02 / 0.015 / 0.01) per user-locked design intent. T1 active duration at bot-100cpm × Completion: 7m 45s (in 8-15min target band). **Peak in-tier mass: 0.9791 M☉** — the Reading B anchor lands dead-on. Click share 49.4% (in 50-60 band, 1pp under). Levels SW=10 AB=9 SC=7 Mag=5 (max) OR/HP/FP. Hyper-onboard timing profile added at 60 cpm continuous (user-locked from sim-tuner's initial 150 cpm proposal — 60 cpm sustained over an hour is more realistic for a normal-engaged human; competitive idle-clicker community sustains 200-300 cpm in short bursts but 60 cpm is the floor of "really clicking"); new `p13 hyper-onboard × greedy-vpc-1.5` pairing added to `REALISTIC_PAIRINGS` as legacy-weight. Engaged-steady p1 T1 calendar: 5h 9m p50 (slightly over 2-4h band; accepted — active time + click share are the load-bearing T1 metrics). Throughput 6.5 M☉ vs prior 10-15 target; under Reading B, throughput is bounded by `Σ(costs of all owned upgrades)` and the current slate's structural ceiling is ~6.5 M☉. Engineering coupling bug fixed during this pass: `runner.js` + `offline.js` were hardcoding `baseMpc: 1.0` at three load-bearing sites, silently overriding `DEFAULT_PARAMS.baseMpc`; both now thread `DEFAULT_PARAMS.baseMpc` so future scale changes propagate. Legacy harnesses (`validate.js`, `t3_calibrate.js`, `t4_calibrate.js`) marked stale-pending-T2-T4-retune via header comments — they assert pre-rescale numbers and are expected to fail until their respective tiers retune. **T2-T4 numerical values in `data.js` are now considered stale** — slate (upgrade designs) preserved; numbers will be retuned in the next workstream (T2 retune is queued).
  - **2026-05-12 M☉ target table — name-grounded validation pass.** Science-director re-validated every per-tier target against the canonical tier-name astronomy. 8 of 10 tiers locked as-is. Two deltas: **T9 bumped 1 dex up** (10²⁰-10²¹ → 10²¹-10²²) because the prior value undersold the named structure and crowded T8/T10; **T5 lower bound nudged** (5×10¹² → 3×10¹²) to straddle the actual median Local Group estimate (5.27×10¹² M☉) more honestly. T8 and T10 keep their values but acquire explicit interpretation notes: T8 = filament *complex / wall* (Sloan-class), not single-filament; T10 = asymptote toward total observable matter, not strict event-horizon mass (creative-director flag: no late-tier narrator line may claim arrival at the full total). T2 → T3 10⁷× jump confirmed as real-astronomy sparsity (no intermediate named scales between bound stellar clusters and galactic substructures), not a calibration error. All ten tier names survive validation. Sources cited from Local Group MNRAS, Laniakea Nature 2014, Sloan Great Wall A&A 2016, cosmic web baryon content PMC, and authoritative Wikipedia entries. This table is now the **canonical retune-target reference** — sim-tuner calibrates against these values, NOT the prior 2026-05-11 table.
  - **2026-05-11 Long-burn pacing model refined.** Continuous-bot active-time targets (~154h / ~196h) retired in favor of **calendar-time-by-engagement-profile** framing. Per-tier inversion-curve table replaced with calendar-time targets at the Engaged profile baseline (Engaged Comp: T1 2-4h, T2 8-12h, T3 1-2d, T4 3-4d, T5 PEAK 5-7d, T6 4-6d, T7 5-7d, T8 4-6d, T9 3-4d INVERSION, T10 2-3d; total ~5-6 weeks Comp / ~7-8 weeks Thr). Three engagement profiles defined for sim-tuner calibration: Engaged (3× check-ins/day at 15 min, ~45 min daily active), Casual (1× check-in/day at 15 min), Drift (2-3× per week at 10 min). Total active engagement at engaged profile: ~25-30h Comp / ~15-20h Thr. New §1.6 subsection added: "The investment-amplification mechanic" — active sessions are investment moments that compound forward into idle yield; the inversion at T8/T9 falls out of the patient universe math naturally. Design philosophy unchanged; the shape (T5 peak, T8/T9 inversion, Completion/Threshold contrast) unchanged; M☉ scale targets per tier unchanged. T1-T4 calibration data in `data.js` stays as-is pending sim-tuner's eventual long-burn pass.
- **0.3**
  - **2026-05-11 Long-burn design philosophy lock.** Solar mass unit (M☉) locked across all narrator references and gameplay numerical references. Inversion-curve target table updated to include the Act 2 inversion (Completion materially faster than Threshold from T6 onward — the mechanical instantiation of the central theme). Per-tier active-time targets locked: T1 5/8 min · T2 20/37 · T3 60/130 · T4 150/400 · T5 PEAK 400/1500 · T6 600/2000 · T7 1000/2500 · T8 1500/2200 · T9 2500/1800 (INVERSION) · T10 3000/1200. Total active play targets ~154h Threshold / ~196h Completion. T5-T10 stub design slate flagged as **REDESIGN PENDING** — the v0.1-era stubs predate the long-burn lock and need full redesign. T5 peak remains anchor. T6-T10 has no completionist content under the new "strategic choice locks at T5" load-bearing rule (CD-6). The "Tiered consolidation as formal device" §2 sub-section is now stale for T7/T8 specifics, retained as a structural device that needs parallel update when T7/T8 redesign happens.
- **0.2**
  - **2026-05-11 T4 first numerical calibration pass.** Sim-tuner landed first numerical values for the full T4 slate. **Engine support diagnosis:** both new shapes work with existing engine — (a) HCH compound-channel multiplier is just two simultaneous declarations (`allMps: 1.30` + `allMpc: 1.30` on the same upgrade), no engine change needed; (b) cross-tier one-shot → one-shot synergy (AN T3 → Sgr A* T4) resolves via existing `synergyMult` provider-list path (already plumbed for T2 LB → T3 HII), no engine change needed. Sgr A* declares `baseMps: 800k`; AN declares `synergies: [{target: "Sagittarius A*", multiplier: 1.5}]`; `core.computeRates` re-multiplies Sgr A*'s self-contribution by 1.5 every tick when AN is owned. **Structural decision:** HCH placed at consolidation 0.00 (not "moderate-nonzero" as the design draft suggested) — a completionist upgrade with positive consolidation creates a Threshold-impassable gate (Threshold-mode masks completionists, so any consolidation they carry becomes inaccessible mass). Pattern matches T2 Moving Group, T3 GC/HVC: all completionists at consolidation 0 across T1-T3. **Final consolidation distribution:** Bar 1.5 + Fermi Bubbles 0 + Sgr A* 1.5 + HCH 0 + DMH 12.625 = 15.625. **Calibrated gaps at 100 cpm:** Comp-handoff +65.6% (upper band edge, in band); Thr-handoff +38.6% (below band, accepted as structural — completionist Δ ~14-15 min in both handoffs is absorbed proportionally by Thr-handoff's larger base time). cpm sensitivity flat (±0.5pp across 60/100/150). **T3 ripple: 0pp** (T3 byte-identical at +76.2% / +75.6%). **Curve shape (Comp-handoff Comp):** late-wall ratio 0.011 (T3 was 0.008 — comparable, steady climb through deciles 30%-90%, not backloaded). **Click share at T4: 0.0-0.2%** — HCH's compound `allMpc` channel does not meaningfully restore click weight given T1-T3 multiplier compounding has already pushed allMpcCarry to ~1.56; clicking is effectively decorative at T4. Surfaced as design tension. Numerical columns filled in the T4 §3 table below.
  - **2026-05-11 T4 design slate locked.** Replaced the v0.1-era 7-row T4 sketch with the full T4 specification: 5 stackables (Galactic Rotation, Stellar Halo, Galactic Coupling, Galactic Fountain, Satellite Galaxies) + 5 one-shots in order (Bar Structure → Fermi Bubbles → Sagittarius A* → **Hot Coronal Halo** → Dark Matter Halo). **First compound-channel multiplier in the game** (Hot Coronal Halo: same coefficient applied to `allMps` and `allMpc` simultaneously — addresses late-tier click engagement without a dedicated click upgrade). Three completionist upgrades (Satellite Galaxies max-5 stackable + Fermi Bubbles pure-passive `allMps` anchor + Hot Coronal Halo compound-channel). **Cross-tier synergy D** (Active Nucleus T3 → Sagittarius A* T4) is a **new synergy shape: one-shot → one-shot** (T3's first cross-tier was stackable → stackable); engine extension may be required, flagged for sim-tuner / engineering-director verification during numerical pass. Tier-up line gains a fourth sentence — *"We can feel the next gravity already."* — the load-bearing inhale before T5's peak exhale. T4 follows the standard (non-tiered) consolidation pattern; awful-symmetry tiered-consolidation device stays reserved for T7/T8. The single shadow word *feed* echoes once at Fermi Bubbles (physics-justified) and does not flood. Numerical calibration deferred to sim-tuner pass.
  - **2026-05-11 T2 feel-tuning pass.** Real T1→T2→T3 playtest at 60 cpm surfaced player feedback that T2 reads as "T1 but longer." Stellar Kinematics `selfMps` lifted 1.10 → 1.115 (the dominant T2 stackable; small per-level exponent bump compounds to ~24% extra late-T2 MPS). Single-knob change; T2 gap moves +89.9/+80.0% → +95.8/+89.0% (still in +80-100% band); T3 ripple +0.7pp Comp-handoff (still in +65-75% band). Late-T2 75%→100% MPS growth improves 1.3× → 1.5×. Feel-tuning, not recalibration.
  - **2026-05-10 T3 flavor pass landed.** All T3 stackable + one-shot flavor text written and science-cleared, including the Galactic Bulge 7-line per-level arc, the HII Region Synergy D variant (cross-tier from Local Bubble), the new High-Velocity Cloud line, and the Sagittarius B2 / Globular Cluster lines. Two science corrections applied: HVC tense tightened (*"falling for an age"* — episodic-event, not continuous rain) and the T3 tier-up line corrected by three orders of magnitude (*"Ten billion suns, quietly held"* — order-of-magnitude correct for a spiral arm). Sagittarius B2 row description corrected (the 120 figure is parsecs to the galactic center, not the cloud's diameter).
  - **2026-05-10 T3 design slate locked.** Replaced the v0.1-era 6-row T3 sketch with the full T3 specification: 5 stackables (Dust Lane Density, HII Region, Proper Motion, Spiral Density Wave, **High-Velocity Cloud** — NEW second APS family) + 4 one-shots in order (Galactic Bulge → Sagittarius B2 → Globular Cluster → Active Nucleus). **First tiered consolidation upgrade in the game** (Galactic Bulge: 7 × 0.30); Globular Cluster reframed as 0-consolidation completionist `allMps` anchor; Active Nucleus locked as T3→T4 gate at 3.25. Consolidation math 2.10 + 0.90 + 0.00 + 3.25 = 6.25. **First cross-tier synergy** (HII Region × Local Bubble levels). New §2 sub-section "Tiered consolidation as formal device" added.
  - **2026-05-10 verb-agency pass.** Seven surgical T1/T2 line edits to move physics into the subject slot where the narrator's "we" was reading as actor rather than as consequence-of-gravity: Solar Wind, Stellar Coupling, Orbital Resonance, Heliopause (T1); Stellar Kinematics, Microlensing, Binary Partner (T2). Names and mechanics unchanged.
  - **(initial)** T2 section locked (5 stackables + 4 one-shots + 3 synergies; Roche Lobe Overflow replaces Tidal Streams at T2; Tidal Streams deferred to T5 reuse). T2 flavor lines locked. Synergy table introduced (one-shot flat, stackable per-level same-stat-family, stackable cross-stat). §6 autoclicker visualization updated to swap Tidal Streams for Roche Lobe Overflow and to record the two locked synergy variants of Roche Lobe Overflow's flavor (Synergy B / Local Bubble; Synergy C / Brown Dwarf).
- **0.1** — initial complete upgrade tree across ten tiers, ~50 upgrades (now at [historical/gameplay-design-v0.1.md](historical/gameplay-design-v0.1.md)).

---

## 1. Design Constraints

- One currency: **Mass**, in solar masses (M☉). **Consolidation** is only how far the progress line at the top is filled; it cannot be spent
- A game of about two weeks, with three short visits a day. Mass grows while the player is away, and only patient tapping shortens the game a little (§5)
- Ten tiers, from Solar System to Causal Horizon. The high point is T6
- Nothing one can buy slows the loss or changes the long number
- Act 1 is T1 to T6, Act 2 is T7 to T10. After T6 there are no new kinds of upgrades and no extras: every card is needed to go on, with all its levels
- What was not bought before a tier-up is gone for good
- No way of buying lets a tier run away without end. Every tier is tested with free spenders, not only with the simulated buyers
- Real names and real facts only

### How long each tier should take

Numbers are tuned against **calendar time for a kind of player**, not against minutes of continuous play. The pace of T3 and T4 stays as it is.

#### Three engagement profiles

| Profile | Pattern | Daily active | The whole game |
|---|---|---|---|
| Engaged | 3× check-ins/day at 15 min each | ~45 min | about 15 to 16 days |
| Casual | 1× check-in/day at 15 min | ~15 min | about 26 days |
| Drift | 2-3× per week at 10 min | ~5 min | not simulated for T7 to T10 |

An engaged player has the game open for about 12 hours in all.

#### Calendar targets per tier (engaged player)

*Comp* buys everything, *Thr* buys only what the next tier needs. The length of the way down is the owner's decision (2026-12-29); its rows were simulated with the draft prices of §3, 18 visits for *Thr* and 15 for *Comp*.

| Tier | Engaged Comp calendar | Engaged Thr calendar | Notes |
|---|---|---|---|
| T1 | 8-15 minutes | 7-12 minutes | Solar System — first-session hook, completes inside the onboarding window |
| **T2** | **2-8 hours** | **1.5-6 hours** | **Stellar Neighborhood** — second day-1 milestone, "we are not alone" beat |
| T3 | 24-48 hours | 22-44 hours | **Dwarf Spheroidal** — first patient-universe return, "almost entirely invisible, almost entirely gravity" |
| T4 | 1-2 days | 1-1.5 days | Galactic Arm — the climb begins |
| T5 | 3-4 days | 2-3 days | Galaxy — galaxy emerges |
| **T6** | **3.5-4 days** | **4-5 days** | Local Group — **the high point**; no extras after it |
| T7 | 1.0 days | 1.1 days | Local Supercluster — the first great loss |
| T8 | 1.3 days | 1.5 days | Cosmic Web — the voids, and the first threads snap |
| T9 | 1.1 days | 1.6 days | Filament — our own thread, lost from both ends |
| T10 | 1.2 days | 1.3 days | Causal Horizon — with the end |
| **Total** | **about 15 days** | **about 16 days** | Both leave T6 on about day 10 |

**Still to be changed with the numbers of T7:** the code has the old targets. `ENGAGED_TARGETS` in `game/src/engine/profiles.ts` and `Prototype/src/sim/profiles.js` goes to T11 and sums up to weeks, with a turn at T10, and `TIERS` in `game/src/engine/data.ts` has eleven tiers with the old names. The tests `profiles_smoke` on both sides check these targets and change with them. A player sees none of it yet.

**Both ways to play are right.** That whoever bought everything is through the way down about a day earlier is meant; it is not a mistake to tune away. The end is the same for all.

**Patient tapping makes the game a little shorter:** T3 to T6 together take 2 to 5 percent less time for about 25 minutes of it a day, and 10 to 15 percent less for two hours. For T7 and T8 the drafts say about 3 and 11, with every group caught. Whoever never taps loses nothing. The numbers stand in §5.

### 1.6 The investment-amplification mechanic

Recognize this as a design feature, not noise:

> Active sessions are **investment moments that compound forward**. Idle stretches are **harvest** of those investments. A player who invests heavily before walking away gets 20-30× more idle yield than one who AFKs immediately. This is the strategic depth that distinguishes Engaged from Casual play. Same content, different journey shapes.

Threshold and Completion paths emerge from this mechanic naturally:

- **Buying everything** = much invested in Act 1 = faster growth in Act 2.
- **Buying only what is needed** = less invested = a slightly slower Act 2.

Both leave T6 on about the same day, and from T7 on every extra bought before makes the way down a little faster. One player should feel it in one game; nobody compares two. So the gap between the two ways is tuned tightly only at T6 (about even) and on the way down. Before T6 it only has to feel like a real cost. (Until 2026-12-29 the two ways were to cross at T10.)

---

## 2. Mechanical Structure

### Upgrade types

Two kinds of upgrades, and the step between tiers:

- **Stackable upgrades** — buy multiple times; each level adds a multiplier or additive bonus. Example: *Solar Wind*. Always available within their tier; cost scales with each purchase. One tap buys one level.
- **One-shot upgrades** — buy once, permanent. Big moments, with a name of their own. Example: *Open Cluster*. Certain ones fill the progress line.
- **Tier-ups** — not an upgrade. When the progress line is full, *Consolidate* appears. It costs nothing. It starts the camera move, the arrival line and the next track, and brings the next tier's upgrades.

### Mass and the progress line

- **Mass** comes from tapping and by itself. It pays for every upgrade and is the only thing one spends.
- **Consolidation** is how far the progress line is filled. It grows only when certain named upgrades are bought (Galactic Bulge adds a little with each level). It cannot be spent or collected in any other way, and it never empties: a new tier begins about a third full (visual-design.md §11).

This leads players to the named upgrades, which carry the best sights and lines.

### Unlock structure

Up to T6 each tier brings 7 to 11 new upgrades, after it 3 to 7 (17 in all, with 106 levels). All of them are in the list from the start; only in T6 it grows in four steps (§3), and in T8 once. Earlier upgrades remain owned forever — their contributions continue to accrue through the cross-tier carry math, becoming negligible relative to later-tier scale but never going to zero. Their rows are hidden from the UI once the player advances past their tier; they cannot be bought or leveled any more. **What was not bought by then is gone for good.** The game says so once, in T1, in a line under *Consolidate*. The interface naturally focuses the player on the current tier's slate without forcing them to abandon what came before.

### Tier-ups

A tier-up is not in the upgrade menu. The button *Consolidate* appears when the progress line is full and there is a next tier, and a hurried tap does not trigger it. The player chooses when to press it; the game never moves on by itself. (Some players will wait and gather more mass first; this is intentional and fine.)

### Autoclickers

Several upgrades pull by themselves. They are seen working: something flows, falls or runs, calmly. Single pulls are not shown; in a finished T4 there are more than fifty every second. Nothing on the screen names them. What they bring is counted in mass per second, for it comes by itself like everything else there (visual-design.md §6). They stay in the engine as pulls because so the cards for tapping are worth buying also for somebody who does not tap: every automatic pull brings what those cards add to a tap. What only the hand gives they never get.

### Click multipliers

The mass of a tap grows with the click upgrades and is the same wherever the tap lands. Which upgrades strengthen it can be seen in the tap itself (visual-design.md §3).

### Tiered consolidation as formal device

An upgrade that fills the progress line in several steps: **Galactic Bulge** in T4, seven levels of 0.75 each. Each level is a new state of the center and has a line of its own.

This is **not** the pattern for every tier. The idea behind it is a rhyme: at the very end, when the stars of our galaxy go out, its middle goes dark in seven steps, as it was built ([plan for T7 to T10](t7-to-t11-plan.md) §5). Nobody has to buy anything for that.

### Soft caps and the descent

In T7 and T8 one still buys matter that falls together. From T9 on nothing falls together any more, and each named loss takes a fifth of mass per second. The prices of T9 and T10 allow for it, so nobody gets stuck, and no price changes on the screen. When the view goes inward, into T9 and into T10, the mass falls to what is there, and prices and income shrink alike, so nobody loses time.

---

## 3. The Upgrade Tree by Tier

Each tier has a mix of:
- 1–2 **passive pull** upgrades (Mass per second)
- 1–2 **click power** upgrades (Mass per click)
- 1–2 **autoclickers** (special pull events)
- 1–2 **one-shots** (structural, named, memorable)
- certain named upgrades that together fill the progress line

Counts are rough — some tiers have more, some fewer, depending on what's interesting at that scale.

---

### Tier 1 — Solar System

Light upgrade content. The goal here is to teach the loop: tap, gather mass, buy an upgrade, watch what changes. The first 10 minutes of gameplay live here.

**Two texts per upgrade.** The italic line is the **first-purchase line**: the narrator, once per game, when the upgrade is first bought (visual-design.md §7). The **card text** is the other register, clinical and always on the card. The card texts live in [voice-samples.md](voice-samples.md) §Clinical register.

| Upgrade | Type | Effect | First-purchase line |
|---|---|---|---|
| **Solar Wind** | Stackable passive | +Mass/sec | *A wind blows from us, out past every planet. Years later, a few of its particles come home without their charge.* |
| **Asteroid Belt** | Stackable passive | +Mass/sec | *This rock has circled us since before the planets were finished. For a million years Jupiter has stretched its path, and today it comes apart in our light.* |
| **Stellar Coupling** | Stackable click | +Mass/click | *Every second, the Earth falls three millimeters toward us. Every second, it misses.* |
| **Magnetosphere** | Stackable, max-5, completionist | +Mass/sec | *Our wind parts around an invisible shell and goes on. Inside is one small world, and all the life we know of.* |
| **Orbital Resonance** | One-shot, progress 0.4 | Passive rate +25% (`allMps: 1.25`) | *Once in its long year, Pluto comes inside Neptune's path. Neptune is always elsewhere. We hold them both, and in four billion years they have never met.* |
| **Heliopause** | One-shot, progress 0.6 | Fills the rest of the line to T2; Stellar Coupling ×1.5 | *Our wind ends here. Our pull does not. Beyond this edge, the rest of the galaxy waits.* |
| **First Photons** | One-shot, completionist | +Mass/sec, and more from every click | *Light, finally, at our surface. It set out from the core more than a hundred thousand years ago. The Earth is eight minutes away.* |

Progress line: 0.4 + 0.6 = 1.0 (T1 threshold).

---

### Tier 2 — Stellar Neighborhood

The first sense of scale beyond a single star system. Other stars become visible; the player starts to understand they're part of something larger.

**Two texts per upgrade.** The italic line is the **first-purchase line**: the narrator, once per game, when the upgrade is first bought (visual-design.md §7). The **card text** is the other register, clinical and always on the card. The card texts live in [voice-samples.md](voice-samples.md) §Clinical register.

**Stackables (5):**
1. **Stellar Kinematics** — passive, +Mass/sec — *A star passes through our farthest comets and does not stop. That was eighty thousand years ago. Another is coming.*
2. **Local Bubble** — passive, +Mass/sec, synergy B target — *Old supernovae carved this cavity, and we drifted in later. Iron from exploded stars falls to us even now, a few atoms at a time.*
3. **Microlensing** — click, +Mass/click — *One star brightens for nine months, then fades. A black hole of seven solar masses has passed in front of it, alone.*
4. **Roche Lobe Overflow** — APS (autoclicker), synergy B provider + synergy C target — *The lighter star was once the heavier. It has been emptying into the other for millions of years. We know which one we are.*
5. **Brown Dwarf** — passive, max-5, completionist, synergy C provider — *Seven light-years away is a neighbor that never became a star. It is colder than a room, and still cooling.*

**One-shots (4):**
6. **Binary Partner** — consolidation 0.6; synergy A provider (flat ×1.5 to Microlensing) — *Two suns circle a point where there is nothing. Each is held by the other.*
7. **Peculiar Velocity** — consolidation 0.9 — *Every star has a velocity. Most of ours is the galaxy's, more than two hundred kilometers a second. Eighteen are our own.*
8. **Open Cluster** — consolidation 1.0, T3 transition gate — *One cloud made three thousand stars. They are scattered now across nearly two thousand light-years. The Pleiades are the ones that stayed.*
9. **Moving Group** — completionist — *From here, seven stars make the Big Dipper. Five were born together and travel together. The other two are only passing, and the shape will pass with them.*

**Completionist stackable (1):**
10. **Wolf-Rayet Star** — stackable, max-3, **completionist** — click +Mass/click — *Every four months, a star like this blows away the mass of the Earth. It goes too fast for us to keep.*

   *Locked 2026-05-13 (writer + SD audit pass). Design role: third T2 completionist forcing 3 serial post-Consolidation saves; structural lever for the Comp-vs-Thr gap target. SD-vetted physics: WR stars (~10-25 M☉ each) shed mass via strong stellar winds (~10⁻⁵ M☉/yr; ~400-3000 km/s terminal velocity), enriched with carbon and nitrogen (CNO-cycle ash exposed by mass loss); WR lifetimes ~10⁵ yr; Galaxy hosts ~600. First Act 1 line carrying the "mass is leaving us" beat — foreshadows Act 2 loss without breaking T2's "we are building" surface. Buy-order slot: 10th, after Moving Group. Channel: addMpc (click-lift; chosen over passive to avoid redundancy with MG's allMps+allMpc compound). Standalone — no synergies.*

**Synergies (3):**

| | Provider | → Target | Math | Kind |
|---|---|---|---|---|
| A | Binary Partner | Microlensing | × 1.5 (flat) | One-shot, flat |
| B | Roche Lobe Overflow | Local Bubble | × 1.05^level | Stackable per-level, same-stat-family |
| C | Brown Dwarf | Roche Lobe Overflow | × 1.10^level | Stackable cross-stat (passive→APS) |

Consolidation math: 0.6 + 0.9 + 1.0 = 2.5 (T2 threshold).

**Numerical calibration table (post 2026-05-13 long-burn M☉ retune):**

| # | Name | Type | `initCost` | `costGrowth` | `maxLevels` | Per-level effect | Notes |
|---|---|---|---|---|---|---|---|
| 1 | Stellar Kinematics | passive +Mass/sec | 0.67 | 1.135 | 60 | `baseMps: 0.0148, selfMps: 1.115` | Dominant T2 stackable. selfMps 1.115 preserved from 2026-05-11 feel-tuning pass. 60 levels since 2027-01-01 (before: 99), see "Stellar Kinematics ends at 60" below. |
| 2 | Local Bubble | passive +Mass/sec | 2.0 | 1.135 | 99 | `addMps: 0.0111` | Synergy B receiver; cross-tier provider to T4 HII Region (additive +0.04/lvl). |
| 3 | Microlensing | click +Mass/click | 2.3 | 1.34 | 99 | `addMpc: 0.060` | Synergy A receiver (×1.5 flat from Binary Partner). Boosted 2026-05-13 from ÷135 baseline 0.0178 → 0.060 to lift T2 click share from ~3% to ~14% bot-Comp. |
| 4 | Roche Lobe Overflow | APS (autoclicker) | 4.0 | 1.42 | 99 | `addAps: 0.000667` | Synergy B provider (×1.05/lvl to Local Bubble) + Synergy C receiver. |
| 5 | Brown Dwarf | passive +Mass/sec, **completionist** | 37 | 2.28 | 5 | `addMps: 0.0741` | Synergy C provider (×1.10/lvl to Roche Lobe Overflow). Future cross-tier provider to T3 Subhalo. BD-L5 cost ≈ 1000 M☉ — this is the Reading B peak anchor (peak in-tier mass at bot Comp = BD-L5 save). |

| # | Name | Type | Consolidation | `initCost` | `costGrowth` | Effect | Notes |
|---|---|---|---|---|---|---|---|
| 6 | Binary Partner | One-shot | 0.6 | 16 | 1.00 | synergy: × Microlensing 1.5 flat | (kept from prior calibration) |
| 7 | Peculiar Velocity | One-shot | 0.9 | 28 | 1.00 | `allMps: 1.40` | (kept from prior calibration) |
| 8 | **Open Cluster** | **One-shot, T2→T3 transition gate** | 1.0 | **950** | 1.00 | `baseMps: 0.5` (since 2026-12-30, before: none) | *Why it gives mass:* whoever came back after a first night with much mass, bought only the three cards that fill the line and went on at once arrived in T3 with about 0.1 a second, and its first card costs 25,000: 95 hours with nothing to buy (now 10, at worst 18). In every later tier the longest wait was half a day. For whoever buys everything T3 is two or three hours shorter; nobody else notices. The owner said yes to it. `free_spender.test.ts` watches over it. **Massive bump from ÷135 baseline 46 → 950 to enforce the patient-universe rule.** OC is now the dominant gate save; saving for OC takes long enough that hyper-onboard 60-min single sessions cannot complete T2. The player must close the tab in T2 with progress made and return later. Reads structurally as: "an open cluster's gravitational consolidation is a multi-day act." |
| 9 | Moving Group | One-shot, **completionist** | 0.0 | **1000** | 1.00 | `baseMps: 0.358, allMpc: 1.30` | **Iter #14 (2026-05-13 pass #2): cost lifted 333 → 1000 (3×) with proportional baseMps lift 0.119 → 0.358** to make MG a discrete post-Consolidation save block (was a ride-along absorbed during the OC save). Lifts Comp-vs-Thr gap from +4.8% → +5.8%. Peak still anchored at BD-L5 (~1033 M☉). |
| 10 | **Wolf-Rayet Star** | **Stackable, max-3, completionist** | 0.0 | **1750** | **1.00** | `addMpc: 0.025` | **Added 2026-05-13 (T2 retune pass #3 / iter #23 → iter #24 tune-down).** Third T2 completionist; buy-order slot: 10th, after Moving Group. Standalone — no synergies. Channel: addMpc (click-lift; chosen over passive to avoid redundancy with MG's allMps+allMpc compound). Cost growth flat (1.00) — most peak-efficient shape per Comp-peak. **Iter #24 (PM 2026-05-13)**: initCost reduced 4500 → 1750 under the CD-2/NEW-1 reframe (pre-peak Comp-vs-Threshold gap is informational, not load-bearing). Reduction lands Comp peak at ~1750 M☉ (~1.84× the Pleiades-class named scale), within reasonable distance of the named scale while keeping Comp visibly distinct from Threshold's ~950 peak. |

**Verification metrics (iter #24 — WR initCost 1750, bot-100cpm × Completion, T1 handoff matched):**
- Active duration: 50m 50s (was 60m 57s at iter #23 WR=4500)
- Peak in-tier mass: **1748 M☉** — ~1.84× Pleiades-class; comfortable inside the ~2× named-scale guideline.
- Click share: 9.8% (was 8.4% at iter #23; modest lift from shorter WR save phase)
- Levels at exit: SK=58, LB=21, ML=16, RLO=6, BD=5, **WR=3**, all 4 one-shots owned + MG.

**Verification metrics (Threshold path, bot-100cpm):** active 48m 21s, peak 949 M☉ (named scale preserved), gap **+5.1%** (informational under the new philosophy; was +42.5% at iter #23).

**Calendar verification (engaged trajectory, iter #24; N=5 seed=1, max-days=30):**
- p1 (engaged × comp-hoarder) p50 = 4h 41m (target 2-8h band: ✓ in band)
- p3 (engaged × thr-hoarder)  p50 = 4h 41m (target 1.5-6h band: ✓ in band)
- p4 (engaged × thr-rusher)   p50 = 4h 41m (✓ in band)
- p15 (hyper-onboard × comp-hoarder) DNF 10/10 ✓ (patient universe preserved)

**Note on the gap as informational metric.** Per the CD-2/NEW-1 reframe locked 2026-05-13, pre-peak Comp-vs-Threshold gap is *felt opportunity cost on a single playthrough*, not *measured asymmetry across compared playthroughs*. Tight calibration is kept for T6 (about even) and for the way down. T2's +5.1% Comp-vs-Thr gap under iter #24 is honest reporting; it is not the calibration target.

**Reading B interpretation — preserved under iter #24, more comfortably than at iter #23:**
- **Structural-completion peak (Threshold path, OC purchase) ≈ 950 M☉** → Pleiades-class named scale.
- **Post-structural-completion peak (Completion path, WR clean-up) ≈ 1748 M☉** → ~1.84× the named scale during the completionist clean-up phase. Close enough to the named scale, unlike iter #23's 4.5×. Honors Reading B(a) more comfortably.

**Stellar Kinematics ends at 60** (the owner, 2027-01-01; before: 99 levels). Each level makes the whole card 11.5 percent stronger and the next one only 13.5 percent dearer, so it nearly paid for itself up to its end: levels 61 to 99 alone gave about 45 times what all of T2 gives at level 60. The owner stayed in T2 four hours longer, bought them all and was through T3 in 46 minutes. Hours in T3 before and now, one tap a second during visits, mean of 400 to 500 players each:

| | Three visits of 15 minutes a day | The engaged schedule |
|---|---|---|
| The four buyers the numbers are tuned with | not played | the same to the second |
| Always the cheapest, goes on the moment the line is full | 24 as before | 21 as before |
| The cheapest, but after a pause first spends what has gathered | 21 to 22, now 24 | 14 to 15, now 21 |
| Always the first card of the list that can be paid | 24, now 27 | 11 to 13, now 27 |
| The cheapest, stays eight hours | 2, now 21 | 0.5, now 19 |

- Who is slower now has lost a shortcut: they need about as long as everybody else.
- Staying a few hours to buy what is still open goes on being worth it. It just does not skip a tier any more.
- Whoever stops the card at 40, not knowing that there is more, comes to T6 about nine hours later. Stopping HII Region early costs the same.
- **What is left:** mass is carried over, so whoever waits long enough at a full line can pay the next one at once. At the end of T2 that takes one and a half to two and a half days, at the end of T4 one to four. It saves no time in all and has nothing to do with this card.
- The tables further below for players who buy freely, and those of §5, were measured before. Those for players who buy from the top of the list, take the extras first or buy at random can have moved, above all in T3. `free_spender.test.ts` and `hand_tap.test.ts` hold what is promised.

*Feel-tuning history.* Pre-2026-05-13 (spreadsheet-era v5-M values + Stellar Kinematics selfMps lift 1.10 → 1.115 on 2026-05-11): T2 gap landed at +95.8/+89.0% within the +80-100% band; T2 played at the pre-M☉ scale (peak ~135,000 M☉). The 2026-05-13 morning long-burn retune (iter #1-#13) ÷135 rescale on all numerical fields plus the OC bump to 950 (for patient-universe) and ML bump to 0.060 (for click share) implements the M☉ denomination + Reading B peak anchor + patient-universe rule. The 2026-05-13 afternoon iter #14 pass lifted Moving Group cost 333 → 1000 (with proportional baseMps preservation 0.119 → 0.358) to grow the Comp-vs-Thr gap from +4.8% → +5.8%. The 2026-05-13 iter #23 pass added the **Wolf-Rayet Star** completionist stackable (max-3, addMpc, no synergies, buy-order slot 10) at initCost=4500 costGrowth=1.00 addMpc=0.025 to widen the gap to +42.5% — but at the cost of Comp peak climbing to 4494 M☉ (4.5× the named scale). The 2026-05-13 iter #24 tune-down (same day, post the CD-2/NEW-1 reframe that retired the per-tier gap target as load-bearing) lowered WR initCost 4500 → 1750 to land Comp peak at ~1748 M☉ (~1.84× named scale) with the gap falling out at +5.1% — informational only. Stellar Kinematics' 1.115 selfMps exponent and WR's flat costGrowth preserved. MG iter #14 lift to 1000 preserved.

---

### Tier 3 — Dwarf Spheroidal *("almost entirely invisible, almost entirely gravity")*

**Locked 2026-05-13 evening — Step D numerical calibration landed.** New bridge tier at ~10⁵-10⁷ M☉ between T2 Stellar Neighborhood (10³) and T4 Galactic Arm (10¹⁰). The **first patient-universe return tier** — the player ends a session in T3 and returns tomorrow to accumulated mass. Calendar target: 24-48h Engaged Comp / 22-44h Engaged Thr. Defining physics: **dark-matter-dominated** (Draco M/L ~440 — the luminous part is the small part). The tier is where the narrative beat *"almost entirely invisible, almost entirely gravity"* lands (Draco Dwarf); mechanically it's where dark matter first does its work, in the Subhalo upgrade. Numerical values calibrated by sim-tuner Step D iter #10 (2026-05-13 evening) — 10 iterations across one-shot mass costs and the Subhalo cost-growth lever, with α and β at their anchor values. On 2026-12-23 Subhalo and Population II got lower limits and synergy B went from +0.03 to +0.015 per level (see "Calibration outcomes" below).

**Two texts per upgrade.** The italic line is the **first-purchase line**: the narrator, once per game, when the upgrade is first bought (visual-design.md §7). The **card text** is the other register, clinical and always on the card. The card texts live in [voice-samples.md](voice-samples.md) §Clinical register.

**Stackables (4):**

| # | Name | Type | `initCost` | `costGrowth` | `maxLevels` | Per-level effect | Notes |
|---|---|---|---|---|---|---|---|
| 1 | **Population II** | passive +Mass/sec | 25,000 | 1.135 | 20 | `baseMps: 8.0, selfMps: 1.12` | Synergy provider B: × Subhalo `1 + 0.015 × level` (additive). *Old stars, metal-poor, made before the universe had much else to make them from. The heavier ones burned out long ago. This is the light of survivors.* |
| 2 | **Subhalo** *(dark matter)* | multiplier on what earlier tiers give per second | 40,000 | 1.16 | 10 | `carryMpsMult: 1.08` (α=1.08 per level, chosen by the owner). Its effect is part of the rate on the screen. | Receives synergies B (Population II, additive `1 + 0.015 × level`) and C (T2 Brown Dwarf, additive `1 + 0.03 × level`). Synergies compound the per-level coefficient BEFORE exponentiation, so every level pays back more than its price grows: `maxLevels` is what bounds it. *The dark matter was here first. The gas fell in after it and became stars. We are the part that lit.* |
| 3 | **RR Lyrae** | click +Mass/click | 60,000 | 1.34 | 99 | `addMpc: 12.0`; for the hand `handSec: 0.04`, up to level 10 (§5) | Receives synergy A (Orphan Stream ×1.5 flat). A tap's own mass stays small beside what earlier tiers give per second, so since 2026-12-27 each level also gives the hand a share of that. *This star burned steadily for ten billion years. Now it brightens and dims within a day, every day. It does this only near the end.* |
| 4 | **Velocity Dispersion** *(completionist)* | APS (autoclicker), **completionist max-5** | 400,000 | 2.05 | 5 | `addAps: 0.20` | Synergy provider: × Population II 1.10/lvl (cross-stat completionist-extension, mirrors T4 HVC → DLD shape). Five serial saves post-Consolidation for the Comp-path completionist arc. *The stars here move too fast for their own weight to hold them, and they have not scattered.* |

**One-shots (4) in order:**

| # | Name | Type | Consolidation | `initCost` | Effect | Notes |
|---|---|---|---|---|---|---|
| 5 | **Orphan Stream** | One-shot | 0.9 | 100,000 | none (synergy-only) | Synergy A provider (×1.5 flat → RR Lyrae). Smallest consolidation-bearing one-shot; first early-tier gate piece. *This ribbon of stars was once a galaxy. We are not certain which.* |
| 6 | **Sculptor Dwarf** | One-shot | 1.5 | 400,000 | none | Reserved slot for a future T3 → T4 cross-tier synergy provider (per design intent; no synergy declared yet). Mid-cost mass gate between Orphan Stream and the bigger walls. *We can look straight through this galaxy and see others far behind it. Its stars are that few, that far apart, and still held.* |
| 7 | **Draco Dwarf** *(completionist anchor)* | One-shot, **completionist** | 0.0 | 8,000,000 | `allMps: 1.42` | Pure passive completionist anchor — mirrors T4 Globular Cluster role at T3 scale. Carries the tier's emotional weight. Cost sits above the transition gate so the Comp-path purchases Draco post-Consolidation. *Draco is almost entirely invisible, almost entirely gravity. Its stars only show where it is. So do ours.* |
| 8 | **Sagittarius Stream** *(T3→T4 transition gate)* | One-shot | 3.85 | 2,500,000 | none | Largest consolidation, second-largest mass cost (Draco is bigger). The gate the Threshold path primarily aims for. Visible structure in the 3D scene (merger-in-progress). *A galaxy like us is being taken apart by a larger one. Half its stars are gone already, some ahead, some behind, still close to its path.* |

**Synergies (3):**

| | Provider | → Target | Math | Kind |
|---|---|---|---|---|
| A | Orphan Stream (T3 one-shot) | RR Lyrae (T3 stackable) | × 1.5 (flat) | Within-tier flat one-shot → click stackable (mirrors T2 BP → Microlensing) |
| B | Population II (T3 stackable) | Subhalo (T3 stackable) | × (1 + 0.015 × level_Pop_II) | Within-tier stackable per-level, additive (β_B = 0.015, lower edge of the user-ratified band) |
| C | **T2 Brown Dwarf** (T2 stackable) | Subhalo (T3 stackable) | × (1 + 0.03 × level_BD) | **Cross-tier stackable → stackable, additive (β_C = 0.03 user-ratified).** Voice-coherent: BD was T2's unlit-mass upgrade; Subhalo is its named follow-on at the next mass scale. The second cross-tier synergy in the game (the first, T2 Local Bubble → HII Region, lives in the renumbered T4 slate). Attached via IIFE in `data.js` alongside the existing T4-targeted cross-tier. |

**Consolidation math:** 0.9 + 1.5 + 0.0 + 3.85 = **6.25** — matches engine `consolidationGrowth: 2.50`, T3→T4 budget = 1.0 × 2.5² = 6.25.

#### Subhalo — how dark matter works in the numbers

Subhalo has an engine field of its own, `carryMpsMult`: each level multiplies **what T1 to T3 give per second** and nothing else: T1 and T2 while the player is in T3, T3 as well from T4 on. What T4 and later tiers give is not touched. It never adds stars to the scene; it shows only as bent light (visual-design.md §3). The rate on the screen includes what it adds, so the numbers are always right.

- **α = 1.08 per level,** chosen by the owner on 2026-05-13. Allowed band ±20% (1.064 to 1.096).
- **β_B = 0.015, β_C = 0.03 (additive synergy coefficient per provider level).** Small on purpose: larger ones would make stacking the bonuses the best way to play and bury the dark matter under arithmetic. Allowed band 0.015 to 0.045; β_B sits at its lower edge since 2026-12-23.
- **Compounding rule (Step C engine extension):** per-level coefficient compounds incoming synergies BEFORE exponentiation. `α_eff_per_level = α × (1 + β_B × N_Pop_II) × (1 + β_C × N_BD)`, then the total factor = `α_eff_per_level^N_Subhalo`. The factor multiplies `carryMps` only; `sumMps` (active-tier self·syn sum) is untouched. The provider walk reaches across tiers, so Subhalo goes on working in T4 and later, always on what T1 to T3 give (`composeCarryChain` divides what comes from later tiers by the factor before `computeRates` multiplies).
- **Cross-tier synergy C** (T2 Brown Dwarf → T3 Subhalo) is the second cross-tier synergy in the game. The first was T2 Local Bubble → T4 HII Region (this synergy lives in the renumbered T4 slate; pre-2026-05-13 ladder reshape, HII Region was T3 and the synergy was the original T3 cross-tier introduction).

#### Calibration outcomes (2026-12-23: bounded for every way of buying)

The Step D numbers (iter #10, 2026-05-13) were tested only against the four calibrated buyers, who hardly buy Population II. A player who buys whatever is lit does, and each Subhalo then multiplied earlier income by 2 to 5 for a price that grows 16%.

| | Step D | 2026-12-23 |
|---|---|---|
| Subhalo `maxLevels` | 99 | **10** |
| Population II `maxLevels` | 99 | **20** |
| Synergy B, Population II → Subhalo | +0.03 per level | **+0.015 per level** |

Everything else stands: both prices, α = 1.08, synergy C.

**Calibrated buyers** (engaged schedule, median of 100 runs, hours). Targets: 24-48 h in both tiers for the two completion buyers; 22-44 h in T3 and 24-36 h in T4 for the two threshold buyers.

| Buyer | T3 before | T3 | T4 before | T4 |
|---|---|---|---|---|
| comp-hoarder | 30.7 | **30.8** | 27.0 | **28.8** |
| comp-rusher | 33.2 | **36.5** | 36.8 | **33.9** |
| thr-hoarder | 30.3 | **32.6** | 28.6 | **29.9** |
| thr-rusher | 30.3 | **30.7** | 34.6 | **33.2** |

On the moderate schedule all four become slower, the two completion buyers most: T3 51 → 65 h and 53 → 66 h, T4 25 → 43 h and 32 → 51 h. The two threshold buyers: T3 47 → 51 h and 44 → 50 h, T4 39 → 45 h and 39 → 47 h.

**Free spenders** (same schedule, one tap and at most one purchase a second, on to the next tier as soon as the gate opens; median of 100 runs).

| Buys | T3 peak before | T3 peak | T4 before | T4 |
|---|---|---|---|---|
| always the first lit card | past 10⁴⁰, run stopped | **2.9×10⁷ M☉** | – | **13.6 h** |
| always the cheapest | 1×10¹³ | **3.3×10⁷** | 0.1 h | **14.2 h** |
| always the dearest | 5×10⁶ | **4.6×10⁶** | 23.7 h | **26.0 h** |
| at random | 1×10⁷ | **8.7×10⁶** | 13.3 h | **19.7 h** |
| Subhalo and Population II above all | past 10⁴⁰, run stopped | **3.7×10⁷** | – | **13.5 h** |

- One in ten of the first and last kind still passes 2.5×10⁸, after a long night with everything bought. A player who computes the best purchase every second needs 10.6 h for T4. Staying four days in T3 with every card bought gives 2×10⁹ and a T4 of 8 h: more, but no runaway.
- **The two cards last through most of the tier.** The calibrated buyers reach Subhalo 10 after 18 to 24 h and Population II 20 after 23 to 27 h; the first-lit-card player after 7 to 8 h of a 10 h tier.
- **Mass:** Threshold peak ≈ 5×10⁶ M☉, Completion ≈ 4×10⁷ during the clean-up. Bot baseline (p17, seed 1): T1 11m 40s, T2 1h 8m unchanged, T3 done at 11h 41m (was 9h 36m).

**Levers compared.** Subhalo's price growth alone (1.3, 1.4, 1.5): still runs away. Price growth 1.5 with dearer Population II and a smaller bonus: holds for a player who moves on, 10³³ for one who stays four days. A limit on how many Population II levels the bonus counts: a new engine rule, and still needs a cap on Subhalo. Caps alone (Subhalo 15, Population II 10, bonus unchanged): the calibrated buyers hold, but the first-lit-card player has both cards at their end after 5.5 h. The two caps with the bonus halved change three numbers and no formula.

`game/src/test/engine/free_spender.test.ts` plays these players through the game's own engine on every test run.

**Locked harnesses (post-Step-D verification):**
- `save_migration_test`: 56/56 PASS (up from 53/53 — added v1/v2/v3 refused-load checks across the SAVE_VERSION 2→3 renumber and 3→4 rename bumps).
- `validate_offline`: 38/38 PASS.
- `validate_subhalo`: 28/28 PASS (NEW — identity, L1/L2/L3 parity, B/C synergy compounding, T3→T4 transition persistence, how the rates are shown, offline integration, edge cases, purity, strategy VPC parity).
- `profiles_smoke`: 396/396 PASS.

**Surfaced design tensions** (informational, not blocking):
1. T1 mass band ratio 0.60-0.71× is under the 0.7 floor — pre-existing T1 retune outcome at cpm-60 vs the cpm-100 bot reference; not introduced by Step D.
2. Click income share at T3 is small (~1.5 M/sec from clicks vs ~1000+ M/sec passive carry). Clicking was decorative at T3 until 2026-12-27; since then the hand gets a share of what comes by itself (§5).

**Report path:** `Simulator/reports/2026-05-13T20-44-37-276Z/` (raw.csv + report.md + step-d-landing.md).

---

### Tier 4 — Galactic Arm *("the arm, turning")*

The climbing tier. The player's structure becomes their home — the pinwheel becomes visible, star formation regions glow in the visual scene, and the mechanical content thickens. The player has the basic loop down; T4 adds depth without yet adding doubt. The voice seam at T4 sits at observer-stackables (we measure, we tug, we read) + structural-one-shots (we densify, we feed). The word *feed* in Active Nucleus is the only shadow allowed — it is the small forward-pointer to Act 2. T4→T5 is the last unambiguously *climbing* tier transition. *(Was T3 in the pre-2026-05-13 ladder; renumbered up by one with the Dwarf Spheroidal insertion. Slate + flavor preserved verbatim. Numerical values locked 2026-05-14 by the T4 retune workstream — sim-tuner Step D iter #9 — under Reading B + CD-2/NEW-1 loose-pre-peak reframe.)*

**Stackables (5):**

| # | Name | Type | `initCost` | `costGrowth` | `maxLevels` | Per-level effect | Notes |
|---|---|---|---|---|---|---|---|
| 1 | **Dust Lane Density** | passive +Mass/sec | 150,000 | 1.135 | 30 | `baseMps: 80, selfMps: 1.12` | Synergy provider B: × HII Region 1.06/lvl. *The dark bands thicken along our arm. Of every trillion photons of visible light that leave the center toward us, one arrives.* |
| 2 | **HII Region** | passive +Mass/sec | 30,000,000 | 1.07 | 75 | `addMps: 800, selfMps: 1.016` | Glow effect; receives synergies B and C (within-tier from DLD and High-Velocity Cloud) and D (cross-tier from Local Bubble). The first level is dear, so it comes after the first dust lanes: in the second visit for whoever has much, in the third for whoever has little. *Young stars light the gas they were born from. They strip its electrons away, and the electrons fall back. The falling is what glows.* |
| 3 | **Proper Motion** | click +Mass/click | 450,000 | 1.34 | 99 | `addMpc: 160`; for the hand `handSec: 0.025`, up to level 20 (§5) | Receives synergy A (Sagittarius B2 ×1.5 flat). *The center of the galaxy slides across our sky, a little every year. The center is almost still. We are the ones moving.* |
| 4 | **Spiral Density Wave** | APS (autoclicker) | 600,000 | 1.42 | 99 | `addAps: 2.00` | First T4 APS. *Stars drift into the arm, crowd together, and leave. We keep our shape while everything in us is replaced.* |
| 5 | **High-Velocity Cloud** | APS (autoclicker), **completionist** | 3,000,000,000 | 2.05 | 5 | `addAps: 4.00` | Synergy provider C: × HII Region 1.15/lvl (cross-stat): clouds like this one bring the disk fresh gas for new stars. Second APS family in T4 (completionist). **The biggest Comp-vs-Threshold lever in the slate** — its 3B mass commit and 5-level grind carry most of the path-split weight. *The Smith Cloud, a million suns of hydrogen, reaches our disk in about thirty million years. It may be our own gas, coming back.* |

**One-shots (4) in order:**

| # | Name | Type | Consolidation | `initCost` Mass | `costGrowth` | Effect | Notes |
|---|---|---|---|---|---|---|---|
| 1 | **Galactic Bulge** | **Tiered Consolidation** (NEW upgrade variant — first appearance in game) | 7 levels × 0.75 = **5.25** | 6,000,000 | 1.55 | `addMps: 60, selfMps: 1.20` (exponential per-level income; L1=60, L7=180) | A line for every level: **L1** *The center thickens. Gas falls inward on long orbits. Most of it misses the first time, and falls again.* **L2** *Stars form in the dense rush. The heaviest will be gone before the lightest have begun to burn.* **L3** *The core fills. Orbits crowd. Almost no two stars ever touch, and every path is bent by all the others.* **L4** *The motion settles into many directions at once. These stars will still be moving like this long after they have stopped shining.* **L5** *The new stars become old stars. Few are forming now. Much of the light is from suns like our first one, grown old.* **L6** *Iron, magnesium, the residue of generations. The bulge keeps what its stars made before they died.* **L7** *The center is quiet now. Old stars on tangled orbits. A sun's worth of gas still falls in each year, ten billion years after the first.* The card shows its level like any other, and never what a level contributes (card rule). See §2 note on tiered Consolidation as formal device. **Implementation note:** at the engine level Galactic Bulge is encoded as a stackable with `consolidation > 0` and `maxLevels > 1`. Strategy treats Consolidation-bearing stackables analogously to one-shots — buy when affordable, cheapest-level first. The exponential per-level income (selfMps 1.20) makes the consolidation purchase feel substantive mid-T4 rather than a pure progress tax. |
| 2 | **Sagittarius B2** | One-shot | 2.25 | 18,000,000 | n/a | synergy: × Proper Motion 1.5 flat | Named molecular cloud, three million solar masses, ~120 parsecs from the galactic center. Synergy provider A (within-tier flat one-shot → click stackable; mirrors T2 Binary Partner → Microlensing pattern). *Part of the taste of raspberries drifts in this cloud. It lasts only in the dark, and stars are beginning to shine inside.* |
| 3 | **Globular Cluster** | One-shot, *completionist* | **0.00** | 100,000,000,000 (100B) | n/a | `allMps: 1.42` | Pure passive completionist anchor — no consolidation gate. Channel: `allMps: 1.42` (mid-band). Deep-time anchor — obituary-grammar rehearsal for T5/T8. *A tight sphere of stars, twelve billion years old, older than most of our disk. Each time it passes through us, it comes out with fewer.* |
| 4 | **Active Nucleus** | One-shot, **T4→T5 transition gate** | **8.125** | 20,000,000,000 (20B) | n/a | none (consolidation-only) | *Our center brightens. Something massive at the heart of us begins to feed.* The single shadow word in T4. Do not soften *feed*. The most load-bearing single numerical value in the T4 slate — sized to land Threshold-path peak mass at gate-cross near 10¹⁰ M☉ named scale (Reading B target). Also provides cross-tier synergy E (× Sagittarius A* T5 ×1.5 flat). *(Was T3 → T4 in the pre-2026-05-13 ladder.)* |

**Consolidation math:** Galactic Bulge (7 × 0.75 = 5.25) + Sagittarius B2 (2.25) + Globular Cluster (0.00) + Active Nucleus (8.125) = **15.625** — matches engine `consolidationGrowth: 2.50`, T4→T5 budget = `1.0 × 2.5³ = 15.625`.

**Synergies (4 within-tier + 1 cross-tier outbound = 5 total):**

| | Provider | → Target | Math | Kind |
|---|---|---|---|---|
| A | **Sagittarius B2** (T4 one-shot) | **Proper Motion** (T4 stackable) | × 1.5 flat | Within-tier: flat one-shot → click stackable (mirrors T2 Binary Partner → Microlensing) |
| B | **Dust Lane Density** (T4 stackable) | **HII Region** (T4 stackable) | × 1.06 per level | Within-tier: stackable per-level same-family (both passive Mps; mirrors T2 Roche Lobe → Local Bubble shape) |
| C | **High-Velocity Cloud** (T4 completionist stackable) | **HII Region** (T4 stackable; until 2026-12-26 Dust Lane Density, × 1.10) | × 1.15 per level | Within-tier: stackable cross-stat (APS provider → passive target; mirrors T2 Brown Dwarf → Roche Lobe completionist-extension role) |
| **D** | **Local Bubble** (T2 stackable) | **HII Region** (T4 stackable) | × (1 + 0.04 × levels_of_Local_Bubble) — additive kind | **Cross-tier — first cross-tier synergy in the game** (spans T2 → T4; pre-renumber it was T2 → T3 across one tier). Felt encoding of "stats carry over between tiers." Encoded with `kind: "additive"` (engine extension to support `1 + addPerLvl × N` in addition to the existing multiplicative `m^N`). Physics verified per Zucker 2022 (Local Bubble swept the local ISM — its cavity boundary continues to shape star-forming regions at galactic-arm scale tens of Myr later); science-director Phase 1 cleared the two-tier span as physically honest. Used sparingly going forward — not propagated to every tier automatically. |
| **E** | **Active Nucleus** (T4 transition gate) | **Sagittarius A*** (T5 one-shot) | × 1.5 flat (multiplicative on Sgr A*'s `baseMps`) | **Cross-tier outbound — declared on the T4 provider, target lands in T5.** Resolves via the existing `synergyMult` provider-list path (no engine extension). Fires unconditionally once T5 is active since Active Nucleus is the T4→T5 transition gate (non-completionist). |

**Magnitude band:** T4 stackable flats sit at ~50–60× T2's first-stackable scale (DLD `baseMps: 80` × `selfMps: 1.12` vs T2 SK `baseMps: 2` × `selfMps: 1.115`; ramped output at typical play levels lands in the band). Stackable `initCost` opens in the 150K–600K Mass range, HII Region at 30M; HVC (completionist stackable) sits ~10⁴× the entry stackable to keep its 5-level grind weighty against late-T4 carry-amplified income.

**How much slower buying everything may be (loose before T6).** The pre-2026-05-13 +65–75% Completion-vs-Threshold band target was retired under the CD-2/NEW-1 reframe (tight only at T6 and on the way down; pre-peak gap is felt opportunity cost on a single playthrough). T4's Comp-vs-Threshold cumulative gap is **informational only** under the new philosophy. Sim-tuner Step D iter #9 did not chase a tight gap band at T4.

#### Calibration outcomes (prices of iter #9, 2026-05-14; HII Region and what High-Velocity Cloud strengthens, 2026-12-26)

**Calendar targets — all 4 engaged primary pairings inside their band** (median of 100 runs; before 2026-12-26: 30.2, 36.0, 29.9 and 33.2 h):

| Pairing | T4 calendar p50 | Target | Drift |
|---|---|---|---|
| p1 engaged × comp-hoarder | 30.6 h | 24-48h Engaged Comp | -15.0% |
| p2 engaged × comp-rusher  | 35.3 h | 24-48h Engaged Comp |  -1.9% |
| p3 engaged × thr-hoarder  | 29.9 h | 24-36h Engaged Thr  |  -0.3% |
| p4 engaged × thr-rusher   | 29.5 h | 24-36h Engaged Thr  |  -1.7% |

0% DNF across all 4 primary pairings. The medians move by two or three hours with the times of the visits; over 300 runs they are 31.8, 35.3, 30.3 and 31.1 h (before: 30.2, 37.4, 30.0 and 33.0).

**Stopping a card early costs little.** A card does not say how many levels it has, and the owner stopped HII Region at 50 of 75 without knowing that there were more. Until 2026-12-26 each of its levels made all of them 12% stronger and cost 13.5% more, 75 times over, so level 70 paid for itself as fast as level 10 and the last third brought nine tenths of what T4 gives. Now the levels add up almost evenly. In return the first one costs 30 million instead of 240,000, because the same strength from the start would cut T4 to half its length. High-Velocity Cloud strengthens HII Region, so that whoever buys everything still takes enough along into T5. Tried and left: dearer growth alone (T4 takes 42 to 47 h for those who buy everything, and stopping early still costs 2.4 days), 60 or 45 levels (still 2.0 and 1.8 days), the same even levels from 240,000 on (T4 in 6 to 17 h), new numbers for HII Region alone (T4 only 28 h for those who buy what is needed, T5 9 hours longer for everything).

| Left out, everything else bought | T1 to T6 without a break take longer by | Income at the end of T4 |
|---|---|---|
| HII Region 51 to 75, before | 2.8 days | 1/9.6 |
| **HII Region 51 to 75, now** | **0.7 days** | **1/2.1** |
| Dust Lane Density 21 to 30 | 0.8 days | 1/1.7 |
| High-Velocity Cloud 4 and 5 | 0.25 days | 1/1.3 |

With three visits a day of 15 minutes, whoever buys everything but stops HII Region at 50 leaves T6 0.7 days later than with all 75 (before: 3.0), and at 38 a day later (before: 4.1). `game/src/test/engine/free_spender.test.ts` makes sure, for every card whose levels end, that about half of the income or more stays without the last third.

**Players who buy whatever is lit** take longer in T4 than before: always the cheapest card 32 h instead of 22, always the first lit card 41 instead of 28, at random 26 instead of 25. Nobody gets stuck.

**Reading B mass anchors:**
- **Threshold-path peak** (at Active Nucleus gate-cross moment) ≈ **4.0–4.3×10¹⁰ M☉** — ~4× the 10¹⁰ named scale. The T4 named scale is ~10¹⁰; the Threshold peak lands at ~10¹⁰·⁶.
- **Completion-path peak** (at the late-tier completionist clean-up moment) ≈ **2.3–2.7×10¹¹ M☉** — ~30× over the named scale during the completionist clean-up phase. The HVC + GC + AN mass commit is ~30× Thr's commit, which drives the overshoot. Mirrors T2 iter #24 / T3 iter #10 Comp-peak overshoot pattern under Reading B(a). Acceptable under CD-2/NEW-1 loose pre-peak.

**Mass-band ratios across pairings: 2.3–4.6× above bot reference** (before 2026-12-26: 2.5–3.2×). The bot that buys only what is needed now peaks at 9.4×10⁹ M☉, right at the named scale, instead of 2×10¹⁰. This is **the lowest above-band overshoot of any tier so far** (T2 ~150×, T3 ~5×, T4 ~2-5×). T4's cost/income lever absorbs idle accumulation more effectively than any tier yet — consistent with Reading B's "peak mass at gate ≈ named scale" target.

**Comp-vs-Threshold gap (informational only under CD-2/NEW-1):** -4% cumulative for T2 to T4 on the hoarder pairings (p1 vs p3), +8% on the rusher pairings (p2 vs p4). Negligible at T4 under the loose-pre-peak reframe.

**Bot baseline** at canonical seed (p17 bot-60cpm × comp-hoarder seed=1): T1 11m 40s, T2 1h 8m, T3 11h 41m.

**Locked harnesses (post-Step-D verification):**
- `save_migration_test`: 56/56 PASS.
- `validate_offline`: 38/38 PASS.
- `validate_subhalo`: 28/28 PASS.
- `profiles_smoke`: 396/396 PASS.

**Iteration history (Step D, 9 iterations):**
- Key levers across the 9 iterations: AN initCost (1B → 30B → 20B), HVC initCost (1B → 2B → 3B), GC initCost (15B → 50B → 100B).
- HVC was the biggest Comp-vs-Thr lever (3B commit × 5 levels carries most of the felt path-split weight in Act 1).
- AN was the most load-bearing single value — sized to land Threshold peak at gate-cross near 10¹⁰ named scale.
- iter 7 attempted dividing all T4 incomes by 25 and hit `maxTicks` on the bot trajectory; iter 8 backed off the income cuts and adjusted cost/income ratios; iter 9 landed all 4 primary engaged pairings within band with 0% DNF.

**Note on tiered Galactic Bulge and the path split:** Threshold and Completion players both buy all 7 levels of Galactic Bulge — Bulge is shared infrastructure, not a path-distinguishing investment. The path split at T4 is carried by Globular Cluster (completionist one-shot, 0 consolidation, pure `allMps` payoff) plus the completionist stackable High-Velocity Cloud (steep cost progression, max 5). A Threshold player skips both; a Completion player takes both.

**Transition cost:** T4→T5 unlocked via Active Nucleus at the locked gate cost `initCost: 20B`, consolidation 8.125. Composition reaches 15.625 (= 1.0 × 2.5³) on AN purchase.

**Report path:** sim-tuner Step D landing report under `Simulator/reports/` (see `Simulator/reports/v1-progress.md` 2026-05-14 entry for raw N=50 percentiles).

---

### Tier 5 — Galaxy *("home, recognized")*

*As in the game since 2026-12-24: upgrades, numbers and lines. The owner may still swap single lines; the options not used are in [voice-samples.md](voice-samples.md#t5--the-options-not-used), with the card texts. What each upgrade looks like: [visual-design.md](visual-design.md) §3. The owner has not played the tier yet.*

After the arm, the whole galaxy comes into view: rotation, halo, bar, center, satellites, and the thin hot gas that wraps it all. The player learns that we are larger than we appear (Dark Matter Halo), that our center has weight (Sagittarius A*, announced by T4's Active Nucleus), and that more than sixty small galaxies go where we go. The register stays confident, still climbing. T5 stays calm to look at and keeps its black sky. When Sagittarius A* is bought, the view goes in to the black hole once (visual-design.md §3).

**Stackables (5):**

| # | Name | Type | Per-level effect | Synergy role | Notes |
|---|---|---|---|---|---|
| 1 | **Galactic Rotation** | passive +Mass/sec | `baseMps: 8000`, `selfMps: 1.12`, `initCost: 150M`, `costGrowth: 1.17`, `maxLevels: 35` (exponential per-level via selfMps; same shape as T4's Dust Lane Density and HII Region) | Receives A (×1.5 flat from Bar Structure); provides B (×1.06/lvl to Stellar Halo) | The turning of the disk. *At first our stars went every way, and we hardly turned at all. Within a billion years or two, the new ones were going round together. This is still that turning.* |
| 2 | **Stellar Halo** | passive +Mass/sec | `baseMps: 12000`, `selfMps: 1.12`, `initCost: 250M`, `costGrowth: 1.17`, `maxLevels: 35` | Receives B | Old, metal-poor stars in a wide cloud around the disk, many of them from small galaxies that fell in. *Some ten billion years ago, a galaxy fell into us. Many of these were its stars. They have been with us longer than they were ever with it.* |
| 3 | **Galactic Coupling** | click +Mass/click | `addMpc: 8000`, `initCost: 400M`, `costGrowth: 1.34`, `maxLevels: 25`; for the hand `handSec: 0.025`, up to level 20 (§5) | none | The tap of the galaxy, as T1's Stellar Coupling is that of the sun, and its line takes up the three millimeters of T1. *Every second, the star we began as falls toward our center by about the width of an atom. Nothing else keeps it here. It has been enough for four and a half billion years.* |
| 4 | **Galactic Fountain** | APS (autoclicker) | `addAps: 2`, `initCost: 600M`, `costGrowth: 1.42`, `maxLevels: 20` | Receives C (×1.10/lvl from Satellite Galaxies) | Exploding stars throw gas out of the disk, and it falls back. *At any moment, about a tenth of our disk's hydrogen is above it or below it, on its way up or coming down. We are never all in one place.* |
| 5 | **Satellite Galaxies** | APS (autoclicker), **completionist** (max 5) | `addAps: 30`, `initCost: 3T`, `costGrowth: 1.20`, `maxLevels: 5` (3.0, 3.6, 4.3, 5.2 and 6.2 trillion) | Provides C | One real small galaxy per level: Sagittarius Dwarf, Ursa Minor, Carina, Canes Venatici I, Leo I. Not the Magellanic Clouds, which belong to T6. *More than sixty small galaxies are known around us. There may be two hundred more, too faint to have been found. They go where we go all the same.* |

**One-shots (5) in order:**

| # | Name | Type | Consolidation | Effect | Cost | Synergy role | Notes |
|---|---|---|---|---|---|---|---|
| 1 | **Bar Structure** | One-shot | **3.75** | (synergy-only — no flat output) | `initCost: 30B` | Provides A (×1.5 flat to Galactic Rotation) | The Milky Way is a barred spiral. The line is the one quiet shadow of the tier. Within-tier flat one-shot → passive stackable (like T2 Binary Partner → Microlensing, T4 Sagittarius B2 → Proper Motion). *Our bar once turned faster. A quarter of its turning, or more, has gone into the dark matter around it, by pull alone. None of it is lost. None of it has come back.* |
| 2 | **Fermi Bubbles** | One-shot, **completionist anchor** | **0.00** | `allMps: 1.40` | `initCost: 1T` | none | Pure passive completionist anchor, like T4's Globular Cluster. Two lobes seen in gamma rays, about 25,000 light-years above and below the disk. What raised them, and when, is open. *Something at our center raised these two lobes, some millions of years ago. We were there, and cannot say what it was.* |
| 3 | **Sagittarius A*** | One-shot | **3.75** | `baseMps: 2.5M` (boosted ×1.5 when AN owned via synergy D) | `initCost: 200B` | Receives D (cross-tier from T4 Active Nucleus) | The MW's supermassive black hole, 4 million solar masses. *Four million suns are in there. It is almost nothing of what we are.* |
| 4 | **Hot Coronal Halo** | One-shot, **completionist** (NEW) | **0.00** | **compound: `allMps: 1.20` AND `allMpc: 1.20`** (same coefficient applied to both channels via two simultaneous declarations on the same upgrade) | `initCost: 3T` | none — stands alone | Gas of about two million degrees around the disk, seen in X-rays (XMM-Newton, eROSITA); an estimated 200 kpc out. The first upgrade that raises both the rate per second and the mass of a tap, and with it every pull that comes by itself, so all income grows by a fifth. `allAps` is left alone on purpose. *All around our disk is gas at two million degrees, so thin that water would freeze in it. Many of our oldest stars move through it, and it does not warm them.* |
| 5 | **Dark Matter Halo** | One-shot, **T5→T6 transition gate** | **31.5625** (the largest part of the progress line; opens the way to T6) | `allMps: 1.80` | `initCost: 1.5T` | none | The unseen mass that holds the galaxy together. The breath before the high point. *We are almost two million light-years across. Nearly everything in us that shines is in one small place in the middle.* |

**Synergies (3 within-tier + 1 cross-tier = 4 total):**

| | Provider | → Target | Math | Kind |
|---|---|---|---|---|
| A | **Bar Structure** (one-shot) | **Galactic Rotation** (stackable) | × 1.5 flat | Within the tier, flat |
| B | **Galactic Rotation** (stackable) | **Stellar Halo** (stackable) | × 1.06 per level | Within the tier, per level |
| C | **Satellite Galaxies** (completionist stackable) | **Galactic Fountain** (stackable) | × 1.10 per level | Within the tier, per level |
| **D** | **Active Nucleus** (T4 one-shot) | **Sagittarius A*** (one-shot) | × 1.5 flat on its `baseMps` | From T4 to T5: the *feeding center* of T4 strengthens the *named black hole* of T5. Everyone owns Active Nucleus in T5, because it opens the way there, so it always counts. |

Hot Coronal Halo stands alone.

**Progress line:** Bar Structure 3.75 + Sagittarius A* 3.75 + Dark Matter Halo 31.5625 = **39.0625** = 1.0 × 2.5⁴. Fermi Bubbles and Hot Coronal Halo add nothing.

**Why the extras add nothing to the line:** an extra that fills the progress line would shut out every player who buys only what is needed. No extra in T1 to T5 does.

#### Calibration outcomes (2026-12-24)

**Scale.** The Milky Way with its dark halo weighs about 10¹² M☉, and Dark Matter Halo costs 1.5×10¹². The line can only be filled with a mass of that order in hand. Everything else is priced below it, except Hot Coronal Halo and Satellite Galaxies, which come after it for most players, like Globular Cluster and High-Velocity Cloud in T4.

**Limits.** Galactic Rotation and Stellar Halo strengthen each other and would pay back more than their price grows; 35 levels each bound that. Until 2026-12-26 it was 45, and Satellite Galaxies cost twice as much. T5 now ends quieter, so that whoever buys everything does not rush through T6; T5 itself takes about as long as before: 74 and 78 hours for the two who buy everything, 55 and 56 for the two who buy only what is needed. With HII Region's new numbers, since the same day, it is 77 and 83, 58 and 56: whoever buys everything brings 1.1 to 1.2×10⁷ a second from T4 instead of 1.6 to 2.2. The table below is from before both. Galactic Coupling ends at 25 and Galactic Fountain at 20.

**What decides the length is what a player brings from T4.** Until 2026-12-24 Subhalo also multiplied what T4 gives, as soon as the player entered T5, and the rate jumped at the tier-up: 16-fold for the median player who bought only what was needed, 104-fold for one who bought everything. Now it multiplies only what T1 to T3 give, and the rate stays as it was. (The rise on entering T4 has the same cause and stays: what T3 gives comes under Subhalo there, and T4 is tuned with it.) Since the same day Dust Lane Density and HII Region end at 30 and 75 levels in T4, because a free spender drove them to 10¹⁰ a second. The middle of every kind of player now arrives with 10⁶ to 4×10⁷ a second.

Hours in T5, median and the middle 80 percent (100 runs; casual 40, free spenders 20, who buy one card a second). For those who buy everything the time runs until the last extra is bought, for all others until the progress line is full:

| Player | Before | Subhalo without the jump | Also Dust Lane Density at most 30 levels, HII Region 75: now |
|---|---|---|---|
| comp-hoarder | **11** (0.2 to 28) | 65 (17 to 88) | 72 (58 to 88) |
| comp-rusher | **12** (0.1 to 34) | 64 (16 to 101) | 75 (61 to 105) |
| thr-hoarder | **29** (12 to 51) | 61 (45 to 80) | 61 (38 to 77) |
| thr-rusher | **27** (10 to 55) | 59 (46 to 78) | 58 (31 to 78) |
| casual, buys everything | **118 to 125** | 153 to 162 | 162 to 166 |
| casual, only what is needed | **91 to 106** | 91 to 106 | 91 to 106 |
| always the first lit card | **2 minutes** | 1.5 (0.1 to 10) | 64 (44 to 88) |
| always the cheapest | **2 minutes** | 3 (0.7 to 16) | 50 (44 to 69) |
| always the dearest | **38** (3 to 63) | 54 (30 to 106) | 58 (33 to 105) |

The targets are 72 to 96 hours for buying everything and 48 to 72 for only what is needed. Both are met. T4 keeps its length for the four buyers (30, 36, 30 and 33 h instead of 29, 34, 30 and 33), takes 27 h instead of 13 for the first lit card, and T1 to T3 do not change at all.

**Whoever buys the extras on the way fills the line after 24 to 35 hours** and could go on to T6 then. The rest of the three days goes to Hot Coronal Halo and the five Satellite Galaxies, which cost more than all the rest together. So for them Dark Matter Halo is neither the last purchase nor the longest wait; it is both only for a player who buys just what is needed. T4 is built the same way: Globular Cluster costs five times Active Nucleus. No price inside T5 changes this, because these players earn 10¹³ a day and more.

**Mass at its highest:** 2×10¹² for the two threshold buyers, 3×10¹³ for the two completion buyers.

**Nobody gets stuck and nothing runs away.** With every card bought T5 itself gives 2 to 4×10⁸ a second, more for a player who brings many automatic pulls, and what was brought along grows threefold. Every run came to its end: one visit a day, never a tap, 30 days away, one favourite above all. Only someone who refuses every other card until all five Satellite Galaxies are bought waits for weeks or months.

**Taps.** The mass of a single tap is next to nothing here, less than one percent of what comes by itself in a second: 30 to 50 pulls a second come over from T4, each worth as much as a tap, and Galactic Coupling and Hot Coronal Halo raise both. What makes tapping worth it is the share for the hand (§5). With everything bought, one tap a second brings 1.4 times what comes by itself. Whoever plays without a break and taps gets through T5 in less than half the time.

`game/src/test/engine/free_spender.test.ts` and `parity.t5.test.ts` hold this.

**Kept for later tiers:**
- **T7:** Eridanus, *"we had not been counting."*
- **The end:** the middle of our galaxy goes dark in seven steps.
- The word *feed* is echoed at most once in T5. No line or card uses it now.

---

### Tier 6 — Local Group *(the high point)*

*Upgrades, numbers, lines, the picture, both camera moves and the tap are in the game since 2026-12-26. Open in normal play since 2026-12-30. Still missing: a test on a real phone. The whole plan with its reasons: [t6-design-plan.md](t6-design-plan.md). Reports, price list and the runs behind the numbers: `Simulator/reports/t6-plan/`. The owner may still swap single lines; the options not used are in [voice-samples.md](voice-samples.md#t6--the-options-not-used), with the card texts.*

There is another like us. Our galaxy hangs small and whole across from Andromeda, and the player lives beside Andromeda for days. When it is bought, the view goes past it once and stays on the other side. Until then "we" is our galaxy, from then on all of them. After T6 there are no new kinds of upgrades and no extras.

| # | Name | First price | Growth | Levels | Line | Per-level effect | What the narrator says |
|---|---|---|---|---|---|---|---|
| 1 | **Local Group Coupling** | 300 billion | 1.30 | 9 | | `addMpc: 15,000`, `handSec: 0.03` | *Light from nearly every other galaxy reaches us redder than it set out. Andromeda's reaches us a little bluer. Behind its light, Andromeda is coming, too.* |
| 2 | **Circumgalactic Medium** | 350 billion | 1.12 | 12 | | `addMps: 8M` | *Andromeda's gas reaches out more than half the distance between us, beyond the farthest of its known stars. If ours reaches as far, we have been touching it all this time.* |
| 3 | **Classical Novae** | 600 billion | 1.25 | 6 | | `addAps: 20` | *About once a week, a star in Andromeda flares up and fades again. It happens in us nearly as often, but our own dust hides much of it. We see Andromeda's better than our own.* |
| 4 | **Magellanic Clouds** | 1.5 trillion | | 1 | **7.65625** | `baseMps: 12M` | *As a pair, the two Clouds came nearest to us less than a hundred million years ago, probably for the first time. We thought they had always been with us.* |
| 5 | **Dwarf Galaxies** | 1.6 trillion | 1.09 | 8 | **2.5 each** | `addMps: 2M` | *Most galaxies are small, like this one. Every large one was, once. So were we.* |
| 6 | **Magellanic Stream** (extra) | 5.5 trillion | 1.05 | 3 | | `addAps: 20` | *The two Clouds passed through each other, and this gas was left between them. Some of our young stars began in it, and have never been in either Cloud.* |
| 7 | **Andromeda** | 5 trillion | | 1 | **30** | `allMps: 1.15` | *There is the galaxy we were. This light left it two and a half million years ago and has crossed all this dark, from us to us. We are the largest thing we have ever been.* |
| 8 | **Triangulum** | 2 trillion | | 1 | **20** | `baseMps: 12M` | *About a third of Triangulum's disk is still gas, and new stars are beginning all through it. It is as old as the rest of us, and its brightest stars are all new.* |
| 9 | **NGC 604** (extra) | 7 trillion | | 1 | | `allMps: 1.10`, `allMpc: 1.10` | *Around the star we began as, this gas would have stayed dark. Here, more than two hundred young stars light it, all thirteen hundred light-years of it.* |
| 10 | **Tidal Streams** (extra) | 5.5 trillion | 1.06 | 9 | | `addMps: 7M` | *Streams like this were small galaxies. Even Andromeda's brightest is about a thousand times fainter than the darkest night sky, and each was found star by star. Nothing here is too faint to belong to us.* |
| 11 | **Council of Giants** | 2.8 trillion | 1.10 | 4 | **5 each** | nothing in T6 | *The next large galaxies are about twelve million light-years away. They stand in a ring around us, and none of them is ours. From there, we are two bright spirals, close together.* |

**Progress line:** 7.65625 + 20 + 30 + 20 + 20 = **97.65625** = 1.0 × 2.5⁵. The extras add nothing.

**Real things, one per level.** Dwarf Galaxies: NGC 147, Antlia II, Fornax, Cassiopeia II, NGC 185, Andromeda IX, Andromeda XXII, Messier 32. Tidal Streams: Stream D, the richer part of Stream C, Eastern Shelf, Stream B, Triangulum Stream, North-East Structure, the poorer part of Stream C, Stream A, Giant Stellar Stream. Council of Giants: NGC 4945, Centaurus A, Circinus, Messier 83.

#### What is new in T6

- **The same for everybody** (`sameForAll`). The bonuses of T1 to T5 do not raise what these cards give. Andromeda and NGC 604 are bonuses themselves and raise everything, old and new.
- **The list grows in four steps** (`after`, `begun`), each card at its own place. Cards 1 to 6 are there on arrival. **Andromeda** comes when 4 and 5 are complete and 1, 2 and 3 have one level each. **Triangulum** and **Tidal Streams** come after Andromeda, **NGC 604** and **Council of Giants** after Triangulum. A card that has not come cannot be bought, is not lit and is nothing new within reach. Nothing in the game says what a card waits for.
- **Two cards also wait for the narrator.** What is said on arrival and of cards 1 to 5 is true only until Andromeda is bought, so its card comes when those lines have been read and are gone. Triangulum and Tidal Streams come when the view has crossed, or rests beyond because the crossing was cut off three times, and Andromeda's line can have been read. No card waits for the line of another card that short visits have cut off three times; the line of the arrival is always waited for. After ten minutes in view a card comes in any case. If Andromeda is bought while the line of one of the first five cards is still due, that line is not said any more. The owner allowed this on 2026-12-27, because it is very rare.
- **Only for the hand** (`handSec`). Each level of Local Group Coupling adds 3 percent of a second of everything that comes by itself to a tap, for at most one tap a second. What pulls by itself never gets it. Since 2026-12-27 the tap cards of T3 to T5 do the same (§5), and with all of them a tap here is worth 1.67 seconds. The number per tap at the top left includes it and stands still: it holds for one tap a second, and quicker ones bring less.
- **Council of Giants** gives nothing here. In T7 each level makes *Local Sheet* stronger, × 1.1.

#### Calibration outcomes (2026-12-25)

**Scale.** Andromeda costs 5×10¹² M☉, the upper end of what is measured for the whole group, and is the dearest thing anybody needs. Every extra costs more than that.

Three visits a day of 15 minutes, 60 runs of each kind, median, hoarder / rusher, with HII Region's numbers of 2026-12-26:

| | Only what is needed | Everything |
|---|---|---|
| Hours in T6 | 114 / 121 | 92 / 94 |
| Andromeda after | 91 / 96 h | 28 / 28 h |
| Left after Andromeda | 24 / 24 h | 65 / 66 h |
| Leaves T6 on day | 10.3 / 10.3 | 9.9 / 10.4 |
| Highest mass | 9.2 / 9.0 trillion | 25 / 25 trillion |

**About even** means here that both ways leave T6 on about the same day of the game. The targets are 4 to 5 days for only what is needed and 3.5 to 4 for everything.

**Whoever taps** is through sooner. With 25 minutes a day it is up to 5 hours less. With two hours a day T6 takes 73 to 79 hours for everything, a little less than its target, and 105 to 108 for only what is needed. Andromeda still comes on the second day for those who buy everything (after 26 to 34 hours), and 44 to 52 hours are left after it instead of 50 to 64. For only what is needed it is 24 hours in this table and 12 to 24 for others who play that way, whether they tap or not: it depends on whether the last purchases fall into the next visit or into the one a day later.

**The mass stands above that of the group for a while,** about twice for those who buy only what is needed, five times for those who buy everything. No price cures it.

**Nobody gets stuck** who buys one level of each of the first three cards, and nothing runs away. One who refuses them for ever waits in front of Andromeda in vain. Without the limit on the hand, ten taps a second without a break would finish the tier in four hours; with it they need 29, as one tap a second does (nobody tapping: 75).

`game/src/test/engine/t6.test.ts` holds this, `cards.test.ts` the list.

**T6 is the end of normal play until T7 is finished** (open since 2026-12-30): a full line, silence and no button. `LAST_FINISHED_TIER` in `game/src/engine/data.ts` says so. While a tier after it is being built, the dev panel has a switch that lets T6's own Consolidate appear.

---

### Tiers 7 to 10

Planned in the [plan for T7 to T10](t7-to-t11-plan.md), §3: seventeen cards, what each tier shows, what is lost in it, and draft lines. The owner said yes to it on 2026-12-29, and later that day to many small purchases instead of the 31 of the first plan.

**All numbers here are a draft.** They fit the days of §1, nothing more; the game's own engine has not played them. Prices in trillion M☉, from the first level to the last.

| Card | Levels | Price | Each level, a second | What one level shows |
|---|---|---|---|---|
| **T7** Local Sheet (tap) | 8 | 0.82 to 1.7 | 210 million | One large galaxy near us: IC 342, Messier 81, NGC 253, Messier 94, Maffei 1, NGC 6946, Messier 101, Messier 106 |
| Fornax Cluster | 8 | 2.1 to 3.6 | 440 million | First the group around Fornax A, then one galaxy each |
| Virgo Cluster | 15 | 4.5 to 41 | 1.4 billion | One of Messier's fifteen galaxies beside M87 |
| Messier 87 | 1 | 3.2 | 1.4 billion | The galaxy, and the flight |
| **T8** Warm-Hot Intergalactic Medium | 10 | 85 to 160 | 8 billion | One thread gets its thin gas |
| Shapley Supercluster | 5 | 680 to 2,100 | 96 billion | One of the five clusters that will become one: Abell 3554, 3556, 3558, 3560, 3562 |
| Coma Cluster | 4 | 510 to 840 | 50 billion | One of the groups around it |
| Perseus Cluster | 5 | 320 to 470 | 40 billion | First a group beside it, then a little more of the same |
| Centaurus Cluster | 5 | 190 to 300 | 20 billion | The same |
| Local Void | 3 | 520 to 640 | 80 billion | One real part of it turns black (seven are known) |
| Brightest Cluster Galaxies, later | 8 | 7,500 to 11,000 | 150 billion | In one knot many lights become one: the first purchase that leaves fewer lights than before |
| **T9** Fossil Groups | 8 | 230 to 260 | 800 million | One group near us becomes one light: NGC 5846, NGC 1407, Messier 96, 66, 106, 94 and 81, Centaurus A |
| Intracluster Light | 6 | 210 to 280 | 1.1 billion | A little more pale light between Virgo's galaxies |
| Local Group | 10 | 180 to 220 | 500 million | Some of our small galaxies set out for home |
| **T10** Dynamical Friction | 4 | 0.35 to 0.42 | 1.4 million | One of the last small galaxies sinks in |
| Black Hole Merger | 1 | 0.68 | 7 million | Two become one |
| Red Dwarfs | 5 | 0.42 to 0.53 | 1.4 million | Orange stars go, small red ones are left |

The names in the last column still need the check that comes before a tier is finished. Still open: T10 shows only two of the eight large galaxies of *Local Sheet*, IC 342 and Messier 81, but at least three of the others, Maffei 1, Messier 94 and NGC 253, are lost to us only in its time, too. The same is true of NGC 4945 and Circinus, seen since T6. And between Virgo and Messier 83 go Messier 101 and NGC 6946, bought in T7, and the groups around Messier 96, 66 and 106, bought in T9; no text says so yet.

- **106 levels, all of them needed:** 32, 40, 24 and 10. That makes about 11 purchases a visit in T7, 8 in T8, 5 in T9 and 3 in T10, one or two more for whoever bought everything, and seldom more than 20. With 130 levels up to 36 would fall into one visit of T7.
- **Most are bought at the start of a visit:** ten in the first three minutes in T7, seven in T8, five in T9, three in T10. Later come one or two. Prices cannot change that, because 6 to 11 hours of mass come in between two visits and 15 minutes in one. If it feels like a chore, a card could rest 40 seconds after each level, until its matter has arrived: then T7 has eight at the start and four later. The length stays the same, but whoever only looks in for three minutes needs a day more.
- **Two single cards,** so that they weigh. *Messier 87* is cheap on purpose: the first loss comes at the earliest a visit after its flight, and *Consolidate* a visit after that.
- **What else counts:** what *Council of Giants* does for *Local Sheet* is already in its 210 million. Each of the 15 extras of T2 to T6 makes everything bought here give 2 percent more. From T9 on each named loss takes a fifth of mass per second. The counter, the income and the prices are divided by 50 on the way into T9 and by 300 into T10, which brings the counter to about the true mass of each place.
- **Nobody gets stuck and nothing runs away:** eight ways of buying take 5.3 to 5.9 days for whoever bought only what is needed and 4.3 to 4.8 for whoever bought everything. A clicker day and night needs about three and a half.

How it was simulated: [the report](../Simulator/reports/t7-to-t11-plan/pace-hands.md). It gives Shapley eight levels; only five of its clusters surely stay together, so here it has five at the same cost in all, and the days came out the same.

#### Raw material from May 2026

*Sentences from the old notes on T7 to T11, before most of the rules. Their upgrades are gone: some slowed the loss, some had invented names. A writer may still use a thought from here. None of these lines is chosen, none was checked, and several break a rule (figures of speech, "we" that acts).*

- Galaxies that merge: *Galaxies meet. Two become one. We had not realized how much of progress was things ending.*
- Gas lost on the way into a cluster: *Falling galaxies leave their gas behind as they enter us. They arrive smaller than they were. We arrive larger.*
- The hot gas of a cluster: *Hot gas at millions of degrees fills the spaces between our galaxies. We can see ourselves now in invisible light.*
- Walls and voids: *The walls between voids thicken. We are gathering what was once spread thin.*
- A thread that grows longer: *We extend. The thread of us grows longer. There is more space within us than there used to be.*
- Nothing left to fall in: *Everything within reach has been pulled inward. We are running out of distant things.*
- Late taps: *There is less to pull. Each act of pulling carries more.* And: *We try, still. The trying is what we are.*
- Old light: *Light from a younger universe reminds us what bright was.*
- Watching: *We watch. We do not look away. It is the only thing left we can do.*
- The list after the end: *We name what we remember. Names are the smallest acts of holding.*
- Letting go: *We can let go now, if we wish. The universe will go quietly either way.*

---

## 4. The List of What Was Lost

While the universe lives, the names of lost places appear in the narrator's lines and dissolve, and the player has no record of them. After the end, a list of the twelve named losses appears and stays: the bow of light, Shapley, Coma, Perseus, Centaurus, Fornax, Virgo, Messier 83, Centaurus A, IC 342, Messier 81 and the last thread. It is the only record in the game.

- It gives players who reach the end a *thing*, something to look at after the universe has faded
- It turns the rule that nothing can be read again into a payoff: *you couldn't see what you'd lost, until now*
- In a second universe the names will be known

It comes by itself and is not bought. How it looks, and the way back beside it: visual-design.md §9 and the [plan for T7 to T10](t7-to-t11-plan.md) §5.

---

## 5. Taps Across the Game

How a tap looks and how its strength rises to T6 and then fades is described in visual-design.md §4.

### What a tap is worth

In T1 and T2 a tap has a mass of its own, and that is a lot there. Later it would be nothing, because what comes by itself grows much faster. So from T3 on the tap card of each tier also gives the hand a **share** (`handSec`): on top of its own mass, one tap brings so much of what comes by itself in a second.

- The shares add up over the tiers, because everything bought keeps working.
- At most one tap a second gets the share. Quicker ones bring their own mass alone. What pulls by itself never gets it.
- A finger is no clock. One second without a tap is kept for a later tap, never more than one, so that somebody who is now a little early and now a little late loses nothing.
- Levels beyond a certain number add nothing more to it (`handLevels`). They go on making each tap heavier, and with it every pull. So the share has an end, though two of the cards have up to 99 levels.
- The card says nothing of this, as no card says what it does in numbers.

| Card | For each level | Levels that count | Share at the end of the tier | An hour of waiting at the end of the tier, tapped through once a second (before 2026-12-27) |
|---|---|---|---|---|
| RR Lyrae (T3) | 0.04 s | 10 of 99 | 0.4 s | 34 to 44 minutes (38 to 58) |
| Proper Motion (T4) | 0.025 s | 20 of 99 | 0.9 s | 32 to 34 (60) |
| Galactic Coupling (T5) | 0.025 s | 20 of 25 | 1.4 s | 25 to 27 (60) |
| Local Group Coupling (T6) | 0.03 s | all 9 | 1.67 s | 22 to 25 (47 to 55) |

The share is that of a player who has bought everything. The hour is the median for each of eight ways of buying. In T3 it differs most, because a tap's own mass still counts there: with everything bought and ten levels of RR Lyrae it is 40 minutes, and less for somebody who has put more into tapping. At the beginning of T4 the hour is 42 to 47 minutes, of T5 32 to 34, of T6 25 to 27. T1 (38 minutes) and T2 (27) stay as they were.

### How much shorter patient tapping makes the game

The targets are the owner's (2026-12-27). Percent of calendar time in T3 to T6, compared with the same player on the same visits who never taps. One tap a second; mean of eight ways of buying with 120 players each: the four buyers the numbers are tuned with, always the cheapest, always the first lit card, at random, and everything.

| | Target | T3 | T4 | T5 | T6 | **Together** | Between the ways of buying |
|---|---|---|---|---|---|---|---|
| Never taps | as before | 0 | 0 | 0 | 0 | **0** | to the last digit |
| 25 minutes a day, in three visits of 15 | 2 to 5 | 4.4 | 4.6 | 3.0 | 3.2 | **3.6** | 1.7 to 5.3 |
| Two hours a day, in three visits of 40 | 10 to 15 | 10.3 | 15.0 | 11.9 | 14.3 | **13.4** | 10.6 to 18.4 |
| *25 minutes, before* | | 3.4 | 0.4 | 0 | 0.5 | *0.7* | |
| *Two hours, before* | | 8.6 | 1.2 | 0 | 1.8 | *2.1* | |

In days: 9.7 instead of 10.1, and 8.3 instead of 9.6. It depends a little on when one taps. The same 25 minutes in one visit a day save 5.9 percent, the two hours in a single evening 17.7. Whoever always buys the first lit card gains the most, 18. **Whoever leaves the tap cards aside gains next to nothing** (0.1 percent and 1), for it is these cards that make a tap strong. The progress line does not need them. A single tier can come out quite differently, because it ends in a visit and these lie hours apart.

**Day and night.** One tap a second without a break takes a player through T3 in 6 to 19 hours, T4 in 5.5 to 13, T5 in 13 to 28 and T6 in 29 to 41, from T4 on about twice as fast as without the share. The quickest is somebody who buys only what is needed and reckons with the taps when choosing a card. An auto-clicker with ten or forty taps a second is hardly faster from T4 on, because a second tap in the same second brings no more than a hundredth of a second of what comes by itself (at the beginning of T4 up to a tenth), and later a thousandth. In T3 it still brings its old full value, at the end of the tier mostly 0.1 to 0.5 seconds. So T3 is over in 1 to 12 hours with ten a second and in 20 minutes to 9 hours with forty, as before 2026-12-27. T4 takes the quickest of them more than 4 hours, T5 12 and T6 28.

**The cards.** None of the four decides everything for the hand. A player who buys everything but RR Lyrae and taps two hours a day needs 0.3 of 8.8 days more for T3 to T6; without Proper Motion 0.5. Galactic Coupling is the dear one to leave out, 2.5 days, but for whoever never taps just as much: it makes every pull heavier, and did so before. Stopping one of them at two thirds of the levels that count costs at most five hours more than it costs somebody who never taps. A player who buys nothing but tap cards until each has 25 levels needs months, as before.

`game/src/test/engine/hand_tap.test.ts` holds the shares, their end and the two targets. How it was measured, and how to do it again for a later tier: [Simulator/reports/tapping](../Simulator/reports/tapping/README.md).

### After the high point

There should be more to do on the way down than buying something every few hours (the owner, 2026-12-29). So taps thin the mist, there are groups to catch, and in T9 one can hold a thread ([plan for T7 to T10](t7-to-t11-plan.md) §2). The owner has played the mist and the groups in the trial (2026-12-30) and found the concept solid. What a tap takes is as in the trial. What taps and groups are worth, how often a group comes, all of T7, and holding a thread have not been tried; those numbers are first guesses. Whoever does none of it has exactly the days of §1. Nothing in the game says a word about it.

**What a tap is worth.** The same in T7 and T8 as at the end of T6, about 1.4 seconds of what comes by itself, a quarter of that in T9, an eighth in T10. (Until 2026-12-29 it was to be half in T8.) Once T8's mist has gone, a resting finger counts as one tap a second, so that nobody gets sore (not tried yet). After the last thread the figure leaves the screen.

**The mist** of T7 and T8. The first tap at a place takes 20 percent of the mist there, and each later one less. At most 55 percent goes before the first purchase and 75 after it, so a quarter always stays. The thought is the owner's: a tap helps less each time and never clears it all out.

Light left in the middle of a tapped place, in percent, measured in the trial:

| Taps at one place | 1 | 5 | 10 | 20 | 50 |
|---|---|---|---|---|---|
| Before the first purchase | 72 | 50 | 41 | 36 | 32 |
| After it | 76 | 48 | 37 | 29 | 22 |

This is the light one sees, not the mist itself. It falls a little lower, because part of the mist that stays has also moved out of the place.

- **A place:** on a phone a tap reaches about a fifth of the screen's width to each side (78 of 412 points), less and less toward an uneven edge. Quicker taps than one a second take no more.
- **The quarter** is our addition to it. Without it a hundred taps would clear a place out after all, and only what is bought is to make black.
- **Twenty percent** because the first tap has to be seen at once. Even shares of 5 or 8 percent were tried: one saw them only after many taps at one place.
- **Much tapping** leaves the purchases little mist to take, so each level also shows something of its own. How much is left at the end of T7 has to be worked out again with its numbers: the simulation reckoned with 5 percent and is no longer valid there. (What tapping saves in time, below, does not depend on it.)
- **The mass** of a tap is the same where little mist is left.

**The groups** of T7 and T8. One falls in every two and a half minutes in T7 and every three in T8, only while somebody is there, until T8's mist has gone. Touched, it brings what comes by itself in one minute. Two minutes would be too much. Missed, it brings nothing, and no price counts on it. The very last one, which comes to a stop in T8, brings nothing either way. (In the trial one comes every 45 seconds, only so that one meets some.) In T9 each level of *Local Group* sends some of our small galaxies home; touched, they are there at once. (Whether that brings mass, too, is open.)

**How much shorter it makes the way down,** in percent, with every group caught. The targets are those of T3 to T6: 2 to 5 and 10 to 15.

| | Taps alone, T7 and T8 | With the groups, T7 and T8 | With the groups, T7 to the end |
|---|---|---|---|
| 25 minutes a day | 1.9 | **3.2** | 3.0 |
| Two hours a day | 10.4 | **10.8** | 7.3 |

### What a tap does

Up to T6 both grow, what a tap is *worth* and what it *does*. On the way down the hand loses one thing after another, each for a reason one sees: it thins the mist until there is none, it holds a thread that goes all the same, it sends out a light that nobody answers (visual-design.md §4). No touch holds the end back ([plan](t7-to-t11-plan.md) §9).

---

## 6. What Upgrades That Pull by Themselves Look Like

They are seen working, calmly: something flows, falls or runs on its own clock. Single pulls are not shown.

- **Roche Lobe Overflow** (T2): gas streams from one star to its companion, all the time
- **Velocity Dispersion** (T3): stars leave short streaks in every direction
- **Spiral Density Wave** (T4): broad crests run along the arm
- **High-Velocity Cloud** (T4): gas falls onto the arm from faint clouds above it, each on its own clock
- **Galactic Fountain** (T5): torn plumes of gas rise from the pink regions and come down farther out
- **Satellite Galaxies** (T5): small galaxies stand around ours. They are not seen to move: one round takes them a billion years or more
- **Classical Novae** (T6): single stars in Andromeda flare up and slowly fade
- **Magellanic Stream** (T6): pale strands of gas from the Clouds around our galaxy

After T6 nothing new pulls by itself. The groups that fall in in T7 and T8 are no upgrade (§5).

---

## 7. The Progress Line as the Gate

The line fills only through certain named upgrades. So a player who buys only the many-level upgrades does not get on, and one who goes for the named ones does. That is meant: the named upgrades carry the best sights and lines. The step to the next tier costs nothing. How much each tier needs grows by 2.5 per tier: 1.0, 2.5, 6.25, 15.625, 39.0625 and so on.

---

## 8. What Is Still Missing

- For T6: a test on a real phone
- For T7: how much mist is left after a day of tapping, with a first tap that takes 20 percent (§5)
- Final prices, lines and card texts for T7 to T10, tier after tier, and how much each level adds to the progress line; with those of T7 also the targets and tier names in the code (§1)

---

## 9. Decided Against

- **Surprise upgrades** that only appear under certain conditions. They would feel out of place.
- **A look ahead** at what comes next. The disguise depends on the player not knowing.

*(What was still open here is answered: [where](open-points-t6-to-t11.md).)*
