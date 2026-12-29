# Dark Filaments — Design Notes

> A long-burn idle clicker that disguises a meditation on entropy, loss, and the cost of consolidation. The player thinks they're building a galactic empire. They're actually causing the heat death of the universe. Not an evening's entertainment — an artifact the player keeps with them for weeks.

**Version 0.19 · Last updated 2026-12-29**

The rules that follow from this are in [CLAUDE.md](../CLAUDE.md); where the two disagree, CLAUDE.md is right. What is still open for T6 to T11 is in [open-points-t6-to-t11.md](open-points-t6-to-t11.md).

## Changelog

- **0.19 (current)** — 2026-12-29: the sound of T1 to T6 is built: two pieces of music with silence in between, glass for the taps and for the two moves of T6 (§12, §13, §15).
- **0.18** — 2026-12-27: mass per second is all that comes by itself and rises while somebody taps, so that one sees what one's own hand does (§9).
- **0.17** — 2026-12-24: T5 is built; its quiet shadow is in Bar Structure (§15, §18).
- **0.16** — 2026-12-24: the black hole of T5 was tried and stays; one universe is put aside when another takes its place; the quiet lines of T1 to T5 are written.
- **0.15** — 2026-12-24: the owner's decisions from the rules review are in (mass is the only currency, the long number never moves before the first loss, dark matter shows only in the light, calm tier-ups, the voice rules). Outdated milestones and ideas removed.
- **0.14** — **2026-05-25 menu/start music audio note (creative-director audio consultation).** §12 Tone & Atmosphere gained a new "Menu / start music" subsection directly beneath the Audio chain block: the title/menu track is the warm head of the slow-crossfading ambient chain — the CMB hum at its warmest and most present, before the descent; the title is the ceremonial first-entry threshold for a new universe (returning players land straight in the game, per the 2026-05-22 return-straight-in decision); instrumental space-ambient drone, no beat/melody/resolution, loopable under the ~2-min crossfade; must hold warmth + patient awe only, never telegraph cooling/sadness/resolution/peak-swell. Includes a "Generation prompt (Suno)" block (working title *The Oldest Light* + alternates + the exact style prompt, so the artifact is reproducible) and a forward-pointer proposing the recurring CMB-hum sonic motif as a deliberate authoring constraint across the Suno chain (to scope with engineering-director when the audio chain is built). Noted lightly as the seed for a future consolidated "Audio" section. No prose or slate changes elsewhere.
- **0.13** — **2026-05-21 React 19 lock (rules-guardian-vetted tech-stack revision; same-day sibling to the WebGL2 renderer lock).** §13 Tech Stack UI line changed from "React 18 + TypeScript" to "React 19 + TypeScript". React 19 matches the proven scene experiment (`experiments/galaxy-spike/` running React 19 + React Three Fiber 9 + drei 10 + three 0.184, hardware-verified on a Samsung S22 Ultra) and supersedes the original React-18 pin; React Three Fiber 9 targets React 19. rules-guardian confirmed no load-bearing rule depends on React 18 — renderer/version-only revision, no design intent changed. (Captured scaffold gotcha unaffected: `@react-three/postprocessing` 3.0.4 is incompatible with R3F 9 + React 19; the spike ships a hand-rolled bloom workaround instead — see engineering-plan-scaffold-v0.1.md.)
- **0.12** — **2026-05-21 renderer lock to WebGL2 (rules-guardian-vetted tech-stack revision).** §13 Tech Stack renderer line changed from "Three.js with WebGPU/TSL" to "Three.js (WebGL2) via React Three Fiber" with the conditional framing (WebGPU/TSL reserved for graphical needs that prove unbuildable in WebGL2; no dual-renderer or fallback path maintained). §16 Risks: the "WebGPU adoption / test the WebGL fallback path" item rewritten as resolved — single-renderer decision makes the fallback-test risk moot; WebGL2's ~97-98% mobile reach removes the adoption risk. "Three.js's logarithmic depth buffer" language in §13 kept verbatim (WebGL2-native feature). No design intent changed; renderer-API-only revision.
- **0.11** — **2026-05-14 UX workstream closing pass.** §18 5th idea-capture entry added: "Dim points + Fork C as one design idea" — the Causal Connections mystery number and the Inventory artifact reframed as one composition presented in two parts, separated by the endgame fade; canonical presentation surface is visual-design.md §9 hybrid composition. §16.5 cosmological time-arc subsection gained a forward pointer to visual-design.md §9: the time-arc gains a presentation surface in the Inventory's curated spiral layout (T1 near screen center, T11 at periphery), encoded spatially (radial position by tier) and temporally (brightness-as-recency across the deep field of dim points). No other prose or slate changes.
- **0.10** — **CD T1-T3 holistic review closing pass landed 2026-05-13 evening.** Verdict: "T1-T3 is ready to lock as a group; proceed to T4 retune." Two narrow content edits: (1) §9 closing paragraph on Subhalo UX surfacing promoted from "Phase 2 sim-tuner / engineering-director question" to "named parallel workstream running alongside the T4 numerical retune"; (2) new §18 "Idea captures" section appended — four creative-direction surfaces preserved for future workstreams (Mass-counter-vs-stats-line teachable pattern; "we are doing this" sibling line for T5; Moderate engagement-profile creative-design surface; Cosmological time-arc weight for Draco / Inventory artifact). Each capture preserves description + proposed workstream timing + originating context. No prose or slate changes elsewhere.
- **0.9** — **11-tier ladder locked 2026-05-13 (afternoon reshape).** Final shape: T1 Solar System → **T2 Stellar Neighborhood** (now at the 2-8h day-1-bridge calendar slot; name stays from prior 10-tier ladder) → **T3 Dwarf Spheroidal NEW** (~10⁶·⁵ M☉; Draco / Ursa Minor anchor; dark-matter-dominated) → T4 Galactic Arm → ... → T6 Local Group PEAK → ... → T10 Cosmic Web INVERSION → T11 Causal Horizon. Morning pass had inserted Stellar Association at ~10²·⁵ M☉; retired same-day when Association/Neighborhood naming collision surfaced and the actual 10³ → 10¹⁰ mass cliff was identified as the more meaningful gap to fill. Full rationale in gameplay-design.md v0.4 changelog. Cosmological time-arc table (§16.5) renumbered to 11 tiers with new T3 Dwarf Spheroidal anchored at "stelliferous, present (dark-matter-dominated relics)". Per-tier calendar targets in §1.5 rewritten for the new shape. All §3 / §7 / §9 / §17 references to ordinal tiers renumbered or rephrased as renumber-proof. Phase 2 deferred: new T3 Dwarf Spheroidal upgrade slate design (creative + science + writer), data.js engine renumber, sim-tuner calibration to produce 24-48h T3 calendar. Cosmological time-arc table (§16.5) renumbered to 11 tiers; new T2 anchored at "stelliferous, present (co-natal sibling drift)" with associations dispersing over ~10⁷-10⁸ yr. Per-tier calendar targets in §1.5 rewritten for 11-tier shape (T1 Solar System 8-15min · **T2 Stellar Association 2-8h (NEW bridge)** · T3 Stellar Neighborhood 24-48h · ... · **T6 Local Group PEAK** · ... · **T10 Cosmic Web INVERSION** · T11 Causal Horizon final). All §3 / §7 / §9 / §17 references to ordinal tiers renumbered or rephrased as renumber-proof (e.g. "Tier 10 Inventory" → "final-tier Inventory"; "Act 1 T1-T5" → "Act 1 = T1 through the PEAK tier"). Tiers' canonical names referenced explicitly where renumber-proofing would lose clarity. Phase 2 deferred: new T2 Stellar Association upgrade slate design (creative + science + writer), data.js engine renumber, sim-tuner calibration to produce 2-8h T2 calendar.
- **0.8** — Long-burn pacing model refined 2026-05-11. Continuous-bot active-time totals (~154h Threshold / ~196h Completion) retired in favor of **calendar-time-by-engagement-profile** framing. §1.5 "Tamagotchi for entropy" totals reframed: ~5-6 weeks engaged Completion / ~7-8 weeks engaged Threshold (Casual: ~7-8 weeks Comp / ~9-10 weeks Thr; Drift: ~10-12+ weeks, may not finish). Total active engagement (engaged profile) ~25-30h Completion / ~15-20h Threshold. Per-tier calendar targets and the investment-amplification mechanic now live in `gameplay-design.md` v0.4 (§1.6). Design philosophy, the 14 load-bearing rules, the inversion shape, and M☉ targets per tier are unchanged.
- **0.7** — Long-burn design philosophy lock 2026-05-11. Genre reframed from focused evening-length experience to long-burn idle clicker (~154h Threshold / ~196h Completion active play, 1-2 months idle). New §1.5 "Tamagotchi for entropy" genre reframe. §3 emotional curve preserved but pacing recontextualized across deep time. §7 Two Acts reframed as Act 1 (decision-phase, T1-T5) / Act 2 (witness-phase, T6-T10) with no new strategic mechanics in T6-T10. Two paths now articulated as two endings (Threshold = contemplative ~154h; Completion = catastrophic ~196h with compressed Act 2). §9 Inventory expanded as canonical post-completion artifact (chronological, returnable indefinitely, ~40-60+ named structures). §6 CMB through-line workshop priority raised — Act 2 has only three content channels (named-connection breaks, baseline progress, CMB through-line). New §17 cosmological time-arc per tier added (T6 ~10¹¹ yr through T10 ~10⁴⁰-10¹⁰⁰⁺ yr). Solar mass unit lock referenced. T6-T10 stub design now stale pending redesign.
- **0.6** — New §6 Cosmological Through-Line (~15-20 CMB flavor lines across the full arc; the literal physical signal that connected the whole universe, fading — needs fleshing-out during writing-in-volume). §9 Upgrade tree captured with reference to gameplay design doc. The Inventory mechanic added — a Tier 10 one-shot that reveals a chronological list of every named structure the game has lost. Open questions resolved from gameplay design pass: discovery events skipped (too "game-y"), upgrade preview skipped (preserves the disguise), The End button kept with caveats (revisit during prototyping), hidden upgrades / branching paths skipped (would harm narrator coherence), Inventory contents includes all named structures including those lost while idle.

---

## 1. The Core Concept

Dark Filaments is two games stacked on top of each other.

The first is a competent, satisfying, completely normal idle clicker about cosmic ambition. You harness your solar system. You bind nebulae to your gravity. You merge galaxies. Numbers go up. Upgrades unlock. Tier names sound triumphant. It feels good. As you go deeper, it doesn't just stay good — it gets *grand*. The music swells. The visuals overwhelm. You feel something close to awe.

The second is what's actually happening. By pulling matter together into ever-larger clumps, you're emptying the spaces between them — and those empty regions, the supervoids, are growing. The cosmic web is *real physics*: matter clumps along thinning filaments, and the gaps inflate. Eventually the filaments become too thin to hold. Galaxies, star groups, finally individual stars become **causally disconnected** — separated by so much expanding space that no light or signal can ever pass between them again. The universe doesn't end with a bang. It ends with everything being alone forever.

The player learns this gradually, through a single number that stood still for weeks and then begins to fall — and they realize, looking back, that the most triumphant moment of the game was already the moment when too much had been pulled together.

The title's meaning surfaces at the same time. *Dark Filaments* sounds, on the store page, like atmospheric sci-fi. By the Filament tier (T9) it means something specific: the cosmic web's threads — the structures of matter the player has spent the whole game becoming, and which are unraveling around them.

---

## 1.5 The Long-Burn — Tamagotchi for Entropy

Dark Filaments is a long-burn idle clicker that occupies cosmological deep-time. Not an evening's entertainment — an artifact the player keeps with them for weeks. The universe runs whether watched or not; the player checks in, makes a decision or two, watches a structure that did not exist this morning appear in the scene. Days later, watches one disappear. The arc of play is the arc of a relationship with something dying slowly enough that the dying becomes the relationship.

Calibration targets are **calendar time at engagement profile**, not continuous active minutes. The Engaged profile (3× check-ins/day at 15 min — ~45 min daily active) completes a Completion playthrough in **~5-6 weeks**; a Threshold playthrough in **~7-8 weeks**. The Casual profile (1× check-in/day at 15 min) extends to ~7-8 weeks Comp / ~9-10 weeks Thr. The Drift profile (2-3× per week at 10 min) runs ~10-12+ weeks and may not finish. Total active engagement across an engaged Completion playthrough is **~25-30 hours**; ~15-20 hours for Threshold. Calendar targets per tier (engaged player who buys everything): T1 Solar System 8-15min · **T2 Stellar Neighborhood 2-8h (day-1 bridge)** · **T3 Dwarf Spheroidal 24-48h (first patient-universe return)** · T4 Galactic Arm 1-2 days · T5 Galaxy 3-4 days · **T6 Local Group PEAK 5-7 days** · T7 Galactic Cluster 4-6 days · T8 Supercluster 5-7 days · T9 Filament 4-6 days · **T10 Cosmic Web 3-4 days (buying everything has become the faster way)** · T11 Causal Horizon 2-3 days. How long the second half really is will be settled with T6 to T11. See `gameplay-design.md` §1.6 for the investment-amplification mechanic underneath: active sessions compound into idle yield, and Completion's inversion at T10 falls out of that math naturally.

### Two ways to play

Both are right, and the game never says so. What one sees that is different, and what a player in between gets, is an [open point](open-points-t6-to-t11.md).

- **Buying only what is needed (Threshold) → a slow, quiet ending.** ~7-8 weeks for an engaged player. *"We are still here, barely."* The slow meditation. The player watches the universe thin without trying to fill it.
- **Buying everything (Completion) → a fast, hard ending.** ~5-6 weeks for an engaged player, with a compressed descent. It is slower at first and has become the faster way by T10. That turn is the central thought of the game made measurable: the better one plays, the sooner the universe ends. It has to be felt by one player in one game, as things that go faster than they should. Nobody plays twice side by side. So numbers are tuned tightly only at T6 (about even), T10 and T11; before T6 the extras must only feel like a real cost.

The same upgrade tree produces both endings. The player chooses with their purchases. The game does not signal which is "correct."

### The patient universe (offline model)

Mass accumulates continuously while the player is away. The progress line does not move without a purchase. A player who checks in once a day finds a richer mass pool waiting; they decide what to do with it. The narrator does not perform to an empty room: lines that are due wait until the player is back. A player who returns after a long absence is greeted by a quieter line, never the loudest.

### What this changes structurally

- Forward-pointing narrator lines now point across real time (days, not minutes). The high point (T6) lands days into play, and the first great loss days after it. The narrator's voice gets the temporal distance it was always written for.
- A save code is part of the model: the universe persists across browser sessions, devices, and absences. Closing the tab is closing a door, not ending a run.
- Speedrun, idle-skip, and accelerated-time modes are not first-class. Any player-facing "faster path" undermines the thesis — the universe's death takes time. Dev tooling (tier-skip, fast-forward, debug speed multipliers) remains in scope under the existing dev-tooling carve-out; the constraint is on player-facing surfaces only.

---

## 2. The Player Is Matter

This is the keystone shift, and it makes everything else work.

In real cosmology, voids don't *do* anything — they're regions of underdensity. What actually happens is **matter clumps under gravity**, and the clumping leaves voids behind. The player isn't the antagonist; they're just gravity, doing what gravity does. The game's tragedy isn't that someone chose to destroy the universe. It's that the universe destroys itself by trying to organize.

**Mechanically:**
- You play as the gravitational pull of an initial structure (your solar system → galaxy → group → cluster → supercluster).
- Clicking and upgrading pulls matter inward, builds connections, grows your structure.
- This is real progression. The numbers are honest. You really are getting bigger and more powerful.
- And every time you do, somewhere offscreen, the spaces between things get a little wider.

**Narratively:** the framing in the early game leans into cosmic ambition — "harness," "bind," "consolidate," "dominion." Players read this as a power fantasy. They're not wrong, exactly. They just don't see what the power is doing.

---

## 3. The Emotional Curve (load-bearing)

The architectural principle that ties together pacing, audio, visuals, and writing.

The game is **not** flat-then-sad. It is:

> **up → up → up → peak → first thinning → cold → silent**

Act 1 doesn't just *fail to get sad* — it gets actively grander. By the time the player is consolidating the Local Group, the experience should be at its most triumphant. Music at its fullest. Visuals at their most overwhelming. The player should be feeling something close to awe.

**That peak is what makes the descent hurt.** The player doesn't fall from neutral into loneliness. They fall from awe into loneliness. And the structural twist of the game is that *the peak is already the moment the descent has begun.* The most triumphant beat in the game is the moment when so much matter has been pulled together that the universe has thinned past recovery.

If only one design idea from this document survives every revision: it's this curve.

---

## 4. The Hidden Number

A single, unlabeled, 13-digit number sits somewhere unobtrusive on the screen from the very first minute.

It is enormous. It never moves in the first half of the game. Players will assume it's flavor, a placeholder, a future endgame target, or some kind of cosmic statistic. They will ignore it. Nothing in the game points at it, and it dims with everything else when nobody touches the screen.

It represents the number of **causal connections** remaining in the universe.

**It moves for the first time at the first great loss, in T7.** A great loss (a *named-connection break* in older texts) is a written event of Act 2: a named place, far away, falls out of reach for ever because space grows. It is not the loss of an upgrade. At that moment, and never before, the number falls by one, and its name fades in beside it: *Causal Connections.* The naming is itself the reveal.

From then on it falls, and

> **the better you play, the sooner it is over.**

There is no upgrade that slows it. There is no resource you can spend to halt it. Players who look for a way out find none, and that is part of the story.

How it falls after the first loss, whether it reaches nothing, and what its true value should be are [open points](open-points-t6-to-t11.md). The value on the screen today is a stand-in.

---

## 5. The Narrator

Every line of flavor text is spoken by a single anonymous voice. **First-person plural — "we"** — until the very end of the game, when it shifts to "I."

**Who they are:** never identified. Durable enough to have watched from before the first stars and to be present at the last. Not a god. They grieve. **"We" is always the matter the player has become:** the sun in T1, the small galaxy in T3, the arm in T4. It is never people.

**Why it matters structurally:** the Act 1 → Act 2 tonal shift becomes *character development*, not a voice change. Same diarist. Different chapter of grief. This solves a real authoring problem: instead of writing two voices and trying to blend them, we write one character whose mood evolves.

**The narrator is on matter's side, not the player's.** They're grateful in Act 1; devastated in Act 2 as that same binding causes the separations. The narrator never says *you did this*. But their grief is the indirect indictment.

**The endgame "I" reveal.** After the last connection breaks:

> *I remain. I do not know for whom I am still recording this.*

The earlier "we" reveals itself, in retrospect, to have always been one voice speaking on behalf of everything that could no longer speak for itself. The narrator is never named.

---

## 6. The Thread About the Oldest Light *(a sketch, to be written in one go)*

A subset of the flavor text — roughly 15–20 lines out of the ~150 total — follows a recurring observational thread that runs the entire length of the game. **The thread is the cosmic microwave background (CMB).**

### Why the CMB

The CMB is the oldest light in the universe — a faint thermal signal from the moment the universe became transparent, 380,000 years after the Big Bang. It is the only signal that ever connected every part of the cosmos. It is real, omnipresent, and slowly fading as cosmic expansion stretches its wavelengths longer and cooler.

The CMB is, in a literal physical sense, the universe's only universal voice. It is *also* exactly what the game's narrator is metaphorically — a presence that has been there from the beginning, that connects everything, that is gradually thinning as the game progresses. The narrator's tracking of it across the arc is not a metaphor for the game; **it's the same thing the game is, expressed in physics.**

### The arc of the through-line

The narrator returns to the CMB across all eleven tiers, with the *register* of the references following the emotional curve:

- **Early Act 1** — the CMB is mentioned as ambient warmth. *"The cosmic microwave background hums. It has hummed for thirteen billion years. It is the oldest light there is."* Curiosity, casual reverence.
- **Mid Act 1** — the CMB is mentioned as a thing that connects everything. *"Every part of the universe shares this one signal. We are not alone in hearing it."* Optimism.
- **The high point (T6, Local Group)** — the CMB is mentioned at maximum amplitude, full and rich. *"It fills every cubic centimeter of us. We are bathed in the universe's first morning."* Awe.
- **Early Act 2** — the narrator notes, almost in passing, that the CMB is colder than it used to be. *"The microwave hum has cooled by a fraction. We had not noticed when."* The first time the narrator implicates themselves in not-noticing.
- **Mid Act 2** — the CMB has thinned. *"What was warm is becoming faint. Soon the only universal signal will not reach us either."*
- **Late Act 2** — the CMB is barely detectable. *"We strain to hear it. The first light is dying back into the dark."*
- **Endgame** — the CMB is gone, or nearly so. *"The hum that connected everything is ending. After it, only silence between us."*

The reader who follows the CMB across the game watches the narrator *learn cosmology in real time* — wonder, comprehension, mourning. The thread makes the disconnected flavor text cohere into a single sustained meditation, without telling a story or introducing characters.

### How to find the through-line

The thread is **not legible on first encounter.** Most players reading their first CMB line will register *cool detail* and move on. Only the player who reads carefully, or who reads the list of what was lost after the end, will piece together that the narrator was tracking one specific thing the entire time.

This is the right shape for the game's whole design ethos: rewards for close attention, never demanded.

### What still needs work

Treat this section as a sketch, not a spec. Two things in it are already known to be wrong: light does not "hum", and by the time table of §16.5 this light can no longer be detected at T8, not T11 ([open points](open-points-t6-to-t11.md)). The first warm lines belong in T1 to T5. Open questions:

- **Exact line count.** "15–20" is a rough guess. Could be tighter (10–12) or looser (25–30) depending on how often the thread should surface.
- **Placement strategy.** Should the CMB lines fall at consistent intervals, or cluster around certain emotional beats? Probably a mix — some scheduled, some opportunistic.
- **Vocabulary discipline.** "Cosmic microwave background" is a real term but a mouthful. May need shorter phrasings ("the microwave hum," "the first light," "the ancient warmth") that the careful reader recognizes as referring to the same thing. Worth establishing those phrases early so they read as cohesive when reused.
- **One thread or several?** The CMB is the chosen spine. But other secondary motifs (recession velocity / cosmic expansion, specific recurring named structures like M104 or Boötes, the narrator's own relationship to time) might appear lightly underneath. To be decided. **Probably keep singular for v1** to make the writing tractable; revisit for v2.
- **Should the narrator ever explicitly *connect* the CMB to the game's mechanics?** I.e., should there be a late-game line that says, in effect, *"the signal that connects us is fading because we have pulled everything too tightly"?* This would close the loop neatly — too neatly. The game doesn't explain itself anywhere else; the through-line probably shouldn't either. Likely no.

Act 2 has no new choices, so it lives from three things: the great losses, the progress that goes on, and this thread. The thread carries weight. It is not optional flavor.

---

## 7. The Two Acts — Decision-Phase and Witness-Phase

The game has no chapter breaks. The player crosses from Act 1 to Act 2 without being told. Some players will notice the moment. Others will look back and not be sure when it happened.

The acts are also two phases of player agency. **Act 1 (T1 through the PEAK tier) is the decision-phase** — the player is buying, choosing, optimizing, watching their universe assemble. Strategic choice peaks at the peak tier, then locks. **Act 2 (post-peak through the final tier) is the witness-phase** — no new strategic mechanics, no completionist upgrades, no path-distinguishing investments after the peak. The player witnesses what they built; they do not negotiate with it. The absence of choice in Act 2 IS the emotional content of Act 2. (Act 1 is T1 to T6, Act 2 is T7 to T11.)

### Act 1 — Ascent / decision-phase (T1 to T6)

A confident, polished, fun idle clicker that *gets grander as it goes*. The genre conventions are *played straight*:

- Every tap is answered with light, and every purchase can be seen. There is a new goal every few minutes in T1 and on the first evening, and every few hours from T3 on
- A tier-up is one calm camera move of nine seconds. It grows by what it shows, not by noise: everything built so far becomes a small part of something larger
- Flavor text is grand, embodied, and physical
- UI is clean, readable, energizing
- The hidden number sits there and does not move

The act of playing this section well is what *causes* Act 2. The choice to take the Completion path in Act 1 commits the player to the compressed Act 2 (and the catastrophic ending).

### Act 2 — Descent / witness-phase (T7 to T11)

Nothing announces the shift. What changes:

- The narrator's voice quiets. Same "we." Different mood.
- A little less arrives after a tap each time
- The first **named connection breaks.** *"The Eridanus Reach has fallen below causal threshold..."* The hidden number drops by one, and the player suddenly knows what the number is.
- From here, losses come faster, the sound thins, and the picture empties
- The narrator's **unprompted lines**, at most one per visit, turn from wonder to grief. Some of them belong to the thread about the oldest light

There is no boss, no climax, no triumph. Act 2 is a vigil.

### Endgame

The screen is mostly black, with a few small bright pockets in their own corners. Audio has thinned to near-silence.

The final connections fall. The narrator shifts to "I."

Whether the player ends it with a button called *The End*, or the last connection breaks by itself once somebody is there, is an [open point](open-points-t6-to-t11.md).

When the last connection falls, the game shows:

> *The last bridge has fallen. Everything that exists now exists alone.*
>
> *I remain. I do not know for whom I am still recording this.*
>
> *If you are reading these words, then somewhere, against everything, a connection has held.*
>
> *Goodnight.*

The universe then fades, very slowly, over many minutes. The text never fades. The save persists indefinitely. The end is approached and never reached: "Goodnight" is the narrator's act, not the universe's. After it, the way back through all the places opens (visual-design.md §9).

---

## 8. One Universe Per Save

No traditional prestige. Each save is one universe, finite and final.

Players can start a new universe whenever they want. Starting again brings no bonus. A finished universe isn't a failed run — it's a completed one, and it should be kept. How finished universes are kept and shown is an [open point](open-points-t6-to-t11.md). Today the game holds one, and puts the one it replaces aside for one step back.

Optional cross-universe thread (a memory-fragment carried between saves): **deferred**. Adds emotional weight but breaks the self-contained-universe principle.

---

## 9. Core Loop, Resources, Upgrades

### The loop

**Active:** Tap anywhere on the scene to pull matter in.
**Passive:** Your structure attracts matter on its own at a rate set by upgrades.
**Away:** Mass keeps growing. What happens to the losses of Act 2 while nobody is there is an [open point](open-points-t6-to-t11.md).

### Mass is the only currency

**Mass** is gathered by tapping and by itself, and it pays for every upgrade. It is the only thing the player spends.

**Consolidation** is not a second currency. It is how far the progress line at the top is filled. It grows only when certain named upgrades are bought, and it cannot be spent or collected in any other way. This leads players to the named upgrades, which carry the best sights and lines.

### Upgrade structure

Two kinds of upgrades — **stackable** (many levels) and **one-shot** (bought once, named, memorable). A few named ones are built in steps, like Galactic Bulge.

Each tier brings 7 to 10 new upgrades. Earlier-tier upgrades are owned forever — their effects carry forward through the cross-tier stat math — but they leave the visible menu once the player advances past their tier. What was not bought by then is gone for good; the game says so once, in T1, in a line under *Consolidate*. The past keeps working, quietly, while attention moves to what's new.

Tier-ups are not in the upgrade menu and cost nothing. The button *Consolidate* appears when the progress line is full. The player chooses when to press it; the game never moves on by itself.

**No upgrade affects the hidden Causal Connections counter.** Players who comb the upgrade tree looking for one find nothing. That absence is part of the reveal.

The complete upgrade tree is detailed in the [gameplay design doc](gameplay-design.md). This doc references but does not duplicate it.

### What cannot be seen

The game is called *Dark Filaments*, and much of what moves the universe gives off no light: dark matter, and later the growing of space. Such things are never drawn as things. They show by what they do. **Dark matter** bends light and holds fast stars together, and whoever looks can find that from the first level of Subhalo on.

**The numbers never hide anything.** The rates on the screen are always right and include what dark matter adds. A bent arc of light around an empty place says it better than a wrong number, which some players would take for a mistake. Mass per second is all that comes by itself, whatever way it comes, and while somebody taps it rises by what their taps really bring. So one sees what one's own hand does, and nobody has to add anything up ([visual-design.md](visual-design.md) §6).

### The list of what was lost (the Inventory)

After the end the player can look at everything that was lost: each place with its name and its lines. The list stays when the universe is gone, and can be opened again weeks or months later. It is the only record in the game.

It gives the player who reached the end a *thing*. It turns the rule that nothing can be read again into a payoff (*you couldn't see what you'd lost, until now*). And it is a place to return to.

A small mercy. The only one in the game large enough to outlast the universe. How it looks and what exactly it holds: visual-design.md §9 and the [open points](open-points-t6-to-t11.md).

---

## 10. The Click — Verbs of Progression (locked)

There is no button for tapping. A word appears at the finger and fades: at the first taps of a visit and of a new tier, and after a pause (visual-design.md §5). It has an arc:

| Tier | Click verb |
|---|---|
| 1–3 | **Pull** |
| 4–5 | **Bind** |
| 6–7 | **Gather** |
| 8–9 | **Hold** |
| 10–11 | **Reach** |

The word changes at a tier transition, unannounced. The drift from acquisitive to preservational happens while the player isn't watching.

The player's last verb is *Reach.* The first great loss is *the Eridanus Reach.* Same word, two meanings — one act of contact, one act of severance.

---

## 11. Voice & Flavor Text

### Voice rules

- **Fact and feeling.** Every line holds a true, exact fact and a feeling, with "we" inside the fact or in the turn at the end. If it could hang in a museum, or has no fact in it, it is not finished. The owner picks the final text.
- **First-person plural until the very end.** *We, us, our*, always the matter the player has become. Then "I".
- **The narrator stands in the present.** What is over is told as over, and the line ends in what is now or still to come.
- **Everything described is real.** It is named when the name does something for the line, and otherwise only described.
- **Numbers are weapons in Act 2, decorations in Act 1.**
- **Sentences shorten as the game descends.**
- **No exclamation points. Ever.**
- **No second person, no blame.** The narrator admits its own part. The one "you" is in the last words.
- **No figures of speech** unless they are literally true.

The full reference is [voice-samples.md](voice-samples.md).

### When nothing happens

The narrator may speak without a purchase or a tier-up, but rarely: at most one line per visit, after a quiet minute, never the same line twice in one universe, and only to a present player. In Act 1 these are observations of wonder; in Act 2 they are where the most devastating lines can land — because they arrive when the player isn't expecting an event.

### Authoring strategy

Write in this order:

1. **Arrival lines** (~10) — the spine. Most polished. Write first.
2. **The line of the high point** (T6, Local Group) — polish indefinitely.
3. **The pivot — Eridanus Reach** — second most important line in the game.
4. **Through-line CMB lines** (~15–20) — write across the full arc together so the narrator's growing comprehension reads as a single thread.
5. **Named-connection breaks** (~30–50) — Act 2's heartbeat. Mood batches.
6. **Unprompted lines** — the thirty for T1 to T5 are in the game; the later tiers need theirs. One per visit at most.
7. **Purchase lines** — T1 to T5 are in the game. The owner chose those of T1 to T4 and may still swap single ones of T5.
8. **Endgame** (~5–10).

The CMB through-line in particular should be drafted as a continuous body, then dispersed into placement, rather than written line-by-line in narrative position. Treating it as a single composition first preserves coherence; placement is a separate problem.

---

## 12. Tone & Atmosphere

### Visual

- **Act 1:** the picture fills. T4 is full and colorful, T5 holds its breath with a calm galaxy in a black sky.
- **The high point (T6):** fuller, brighter and more colorful than anything before, and the longest camera move.
- **Act 2:** the picture empties and its color goes.
- **Endgame:** mostly black; small bright pockets in their own areas; nothing connects.

Details: visual-design.md §2.

### Sound, as built for T1 to T6

Low, quiet music that comes and goes, and soft glass under the finger. Nothing sounds all the time. It is in minor: not sad, but contemplative.

- **Music.** *Weightless Space* in T1 to T5, *Weightless Minor* in T6, both made with Suno, five minutes long. A piece plays once, then there are one to two minutes of silence, then it plays again. It is on from the start, but nothing sounds before the first tap, because browsers forbid it.
- **Taps.** Everything one can touch has its tone, always the same one, like a glass touched with felt. The large and near is deep, the small is high. All tones are in the key of the music (C minor), so that none sounds wrong. In T6 the other galaxies answer in turn. Fast tapping gets no louder.
- **The two moves of T6.** The music fades, and a few rubbed glasses carry the moment. The arrival has one deep C in the black, and an F joins it as Andromeda comes in. The crossing narrows to one thin high tone while the disc is a line, and opens with the E flat that was missing until then. The music comes back after the arrival, and after the crossing once its line has gone.
- **How loud** is chosen in Settings (visual-design §6).

How it is made: [engineering plan](engineering-plan-scaffold-v0.1.md) §3. The owner has yet to hear it in the game.

### Older ideas for the sound

*What follows was written before the owner chose the sound of T1 to T6. For T7 to T11 nothing is decided. The owner wants no constant drone.*

A chain of about 30 to 100 ambient tracks from Suno along the course of the game: warm, fuller, grandest, first thinning, cold, silent, with slow blends of about two minutes between them.

### Menu / start music

*(Creative-director audio consultation, 2026-05-25. Seed for a future consolidated "Audio" section if/when audio gets a focused workshop.)*

**Menu / start music.** The title/menu track is the warm head of the slow-crossfading ambient chain (§12) — the cosmic microwave background hum at its warmest and most present, before the descent. It sits at the beginning end of the emotional curve: full, rich, and beautiful, with the descent only latent. Because returning players now land straight in the game, the title screen is the *ceremonial first-entry threshold* for a new universe — a held breath before a weeks-long slow burn, with the live warm golden solar system rendered behind it. The track is instrumental space-ambient drone, not a structured song: a single sustained, breathing low hum with slow sub-bass swells, distant glassy bells and bowed pads overhead, immense cathedral reverb, no beat, no melody, no resolution — one evolving, loopable texture authored to fade seamlessly under the ~2-minute Web Audio crossfade. The CMB hum is the chain's sonic signature: the same low tone the menu carries at full warmth is the tone the rest of the game spends the entire arc cooling — swelling to awe at the peak (T6 Local Group), thinning and chilling through Act 2, and dying back into silence at the endgame ("the first light is dying back into the dark"). The menu must hold warmth and patient awe only; it must not telegraph cooling, sadness, resolution, or the swell reserved for the peak — the descent is felt later, not previewed at the door.

#### Generation prompt (Suno)

Working title: *The Oldest Light* (alternates: *Thirteen Billion Years*, *The Ancient Warmth*). "Surface of Last Scattering" was considered and reserved for a later peak/endgame cue — the word *Last* telegraphs ending at the threshold, where the menu wants unspoiled warmth.

Suno style prompt (instrumental; exclude drums/percussion/beat/vocals/melody): "Instrumental space ambient / drone — the cosmic microwave background as a single held, warm, thirteen-billion-year hum. A deep sustained sine-and-cello drone foundation, just barely breathing, with slow sub-bass swells that rise and recede over a minute or more. Sparse, distant glassy bell tones and bowed-string pads drift far overhead, never quite forming a melody. Immense weightless cathedral reverb; everything sounds vast and unhurried, as if heard from inside something enormous. No percussion, no beat, no rhythm, no chord progression, no resolution — one slowly evolving texture that only ever deepens. The mood is patient cosmic awe, vast and beautiful, with the faintest undertow of impermanence held far beneath the warmth, never surfacing. Analog warmth, subtle tape hiss, gentle low-frequency air. Seamless, loopable, no fade-in or fade-out — it should feel like a sound that was already playing before it began."

**Forward-pointer — recurring-hum sonic motif (proposed).** The single low CMB-hum tone the menu carries at full warmth should be the same tone the whole game cools across the arc (menu full warmth → peak max amplitude → Act 2 thinned/chilled → endgame silence), which means the hum should be a deliberate authoring constraint across the Suno chain. To be scoped with engineering-director when the audio chain is built.

---

## 13. Tech Stack (locked)

- **React 19 + TypeScript** for UI
- **Zustand** for state management
- Plain CSS for styling (Tailwind was in the plan and is not used)
- **Three.js (WebGL2) via React Three Fiber** for the 3D cosmic scene (WebGPU/TSL reserved for specific graphical needs that prove unbuildable in WebGL2; no dual-renderer or fallback path maintained in the meantime)
- **Web Audio API** for all sound, without a library
- **Vite** as build tool and dev server
- **Static deployment** to Netlify or Cloudflare Pages
- **`localStorage`** for save state
- **Mobile-first responsive design**

### Domain & branding

- **darkfilaments.io** — primary
- **darkfilaments.com** — defensive
- **@darkfilaments** — claim on every relevant platform

### Mobile-first

Mobile is the primary form factor. Phone-in-pocket-checking-in-on-the-dying-universe is more on-theme than the desktop monitor experience.

### Tiers in one space

Each tier has its own scene in its own coordinates, and the old scene has a real place, size and angle inside the new one. A tier-up is one calm camera move of nine seconds through that one space, never a blend of two pictures (visual-design.md §3).

### Why not native engines

The Claude Code workflow is the deciding factor. Web stack means every piece of state lives in a text file Claude Code reads and edits.

---

## 14. Inspirations

- **Universal Paperclips** — structural template
- **A Dark Room** — slow reveal, atmosphere through restraint
- **Spaceplan** — short, cosmic, narrative-driven idle
- **Mountain** (David OReilly) — pure experience
- **Outer Wilds** — deepest mechanic as deepest theme
- **Kurzgesagt** — visual reference
- **Brian Eno's Ambient series** — particularly *Apollo: Atmospheres and Soundtracks*

---

## 15. Order of Work

Each tier is finished completely (numbers, scene, transition, text) and played by the owner before the next one begins.

1. T1 to T4 — done
2. T5 — built and played. The first sound, for T1 to T6, is built too
3. T6 to T11 planned together on paper, starting from the [open points](open-points-t6-to-t11.md)
4. T6, the high point
5. T7 with the first great losses
6. T8 to T10
7. T11 with the ending, the way back and the list of what was lost

---

## 16. Risks

- **Act 1 has to be genuinely good and genuinely grand.**
- **The peak moment is high-stakes.** The Local Group tier transition is doing more work than any other single moment.
- **Reveal pacing.** Too early → just a sad game. Too late → players quit.
- **One shot per playtester.** Three or four naive testers is what you have.
- **Voice consistency at scale.** 100–150 lines is real authorial work.
- **The CMB through-line is unproven.** It's a strong idea on paper; whether it actually surfaces for players in practice depends entirely on placement and writing craft. Marked as needs-fleshing-out for a reason.
- **The high point after T4.** T4 is already full and colorful. If T6 ends up weaker, the emptying after it will be felt less.
- **AI audio curation labor.** Real authorial work despite the AI assist.
- **Filament conflict.** A 2020 Steam puzzle game called *Filament* exists. Manageable but real.

---

## 16.5 Cosmological Time-Arc Per Tier

The narrator's voice is anchored in real cosmological time. T1 to T6 are now. For T7 to T11 this table is a sketch with known faults: the merger with Andromeda is no longer certain, at the time given for T8 nothing outside our own group can be reached any more, and almost all stars are out by T9 or T10. It has to be planned again together with the colors ([open points](open-points-t6-to-t11.md)).

| Tier | Scale | Cosmic epoch | Approximate time |
|---|---|---|---|
| T1 | Solar System | Stelliferous Era, present | Now |
| T2 | Stellar Neighborhood | Stelliferous, present | Now to near-future |
| T3 | Dwarf Spheroidal | Stelliferous, present (dark-matter-dominated relics) | Now (dSphs are the surviving fossils of mergers ~10⁹-10¹⁰ yr ago) |
| T4 | Galactic Arm | Stelliferous, present | Now to near-future |
| T5 | Galaxy | Stelliferous, present-to-medium-future | Now to ~10⁹-10¹⁰ yr |
| T6 | Local Group | Stelliferous, present (the high point) | Now |
| T7 | Galactic Cluster | Stelliferous twilight | ~10¹¹ yr |
| T8 | Supercluster | Late Stelliferous; most non-LG galaxies past event horizon | ~10¹²-10¹³ yr |
| T9 | Filament | Stelliferous end / Degenerate begins | ~10¹⁴ yr |
| T10 | Cosmic Web | Degenerate Era | ~10¹⁵-10⁴⁰ yr |
| T11 | Causal Horizon | Black Hole Era → Dark Era | ~10⁴⁰-10¹⁰⁰⁺ yr |

The narrator's late voice implies approach to heat death, not arrival. Heat death is asymptotic — "Goodnight" works because it is the narrator's act, not the universe's; the universe continues, infinitely slowly, after the screen fades. The oldest light only ever gets colder.

The "Causal Horizon" of the final tier refers specifically to the cosmological **event horizon** (what we can ever reach), not the particle horizon (what we've seen). In a Λ-dominated universe these diverge; the design specifically commits to event horizon as the player's true horizon.

---

## 17. Open Questions

- **Everything about T6 to T11:** [open-points-t6-to-t11.md](open-points-t6-to-t11.md).

---

## 18. Ideas Kept for Later

### One shadow per tier

Sagittarius Stream's line carries T3's shadow: *"A galaxy like us is being taken apart by a larger one. Half its stars are gone already, some ahead, some behind, still close to its path."* The galaxy being lost is like us, and the larger one is what we are about to become. T4 has *feed* (Active Nucleus). T5 has Bar Structure: *"Our bar once turned faster. A quarter of its turning, or more, has gone into the dark matter around it, by pull alone. None of it is lost. None of it has come back."* An exact fact about motion that is not lost and still does not return, with nothing explained. If the owner swaps that line, another one has to carry the shadow ([voice-samples.md](voice-samples.md#t5--the-options-not-used)).

### Players with one visit a day

Simulated players who look in once a day see fewer purchases and fewer lines per week, and longer stretches of nothing. Once T6 has its numbers, look at whether that reads as *the contemplative way to play* or as *the impoverished one*, and spread the losses and unprompted lines accordingly.

### Draco, and how old it is

Dwarf galaxies like Draco are what is left of mergers billions of years ago. The lines of T3 stay in the present on purpose. The list after the end could give Draco that depth: *older than its visible parts; here when the merger ended; here, still.*

---

## Companion documents

- [voice-samples.md](voice-samples.md) — the narrator's lines and the card texts
- [visual-design.md](visual-design.md) — what one sees, how taps answer, the screen
- [gameplay-design.md](gameplay-design.md) — the upgrades of all eleven tiers and their numbers
- [open-points-t6-to-t11.md](open-points-t6-to-t11.md) — what is still to be settled
