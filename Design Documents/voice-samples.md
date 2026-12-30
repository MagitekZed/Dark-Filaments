# Voice Samples — The Narrator

> Sample flavor text in the unified anonymous "we" narrator voice. Written to pressure-test the voice across the full arc of the game and to give us a reference to maintain consistency over the full 100–150 lines.

The narrator never identifies themselves. They are durable enough to have watched from before the first stars and to be present at the last. They are not a god. They grieve. They speak in first-person plural — *we* — until the very end.

**Version 0.14 · Last updated 2026-12-30**

The purchase lines of T1 to T6 stand in [gameplay-design.md](gameplay-design.md) §3 and in the game. How lines appear, where they stand and how long they stay: [visual-design.md](visual-design.md) §7 and §8.

## Changelog

- **0.14 (current)** — 2026-12-30: when the first great loss comes, and why the hand gets no lines on the way down (Writing Backlog). No line changed.
- **0.13** — 2026-12-29: the second half as the owner decided it: ten tiers, the draft of the first great loss without the "47 galaxies", twelve named losses, the last words on a visit of their own. The old drafts for T7 to T11 are kept as raw material; the new ones stand in the [plan for T7 to T10](t7-to-t11-plan.md).
- **0.12** — 2026-12-26: T6's arrival line, purchase lines, card texts and seven quiet lines are in the game, though the tier is still being built; the options not used are kept in a section of their own. After the facts were checked two purchase lines changed by a few words: Magellanic Clouds ("As a pair, the two Clouds") and Triangulum ("About a third"). So did the cards of Andromeda and Tidal Streams and the last quiet line, which no longer speaks of a trillion stars.
- **0.11** — 2026-12-25: T6's old arrival line points to the new proposals.
- **0.10** — 2026-12-24: T5's arrival line, purchase lines and card texts are in the game; the options not used are kept in a section of their own.
- **0.9** — 2026-12-24: the thirty quiet lines are in the game; what the two return lines have to do.
- **0.8** — 2026-12-24: the voice rules as decided in the rules review; the backlog brought up to date; notes at the drafts that go against a rule or against the science.
- **0.7** — **2026-12-23 — T4 clinical card lines written, fact-checked and in the game (9 lines); T5 lines drafted and fact-checked (10), not wired.** T2's arrival line and twelve T1-T3 card lines are the user's chosen texts.
- **0.6** — **2026-06-02 — Clinical register LOCKED for T1-T3 (25 lines) + calibration note locked.** The §Clinical register section is converted from TO-WRITE placeholder to LOCKED: it now carries the writer-agent-calibrated clinical-register note and all 25 verbatim T1-T3 clinical card one-liners (drafted + calibrated this session; wired into the `game/` scaffold at `game/src/ui/clinicalDescriptions.ts` — the persistent CLINICAL register of the Two-voice UI rule, distinct from the narrator's fading "we" prose which relocates to the first-purchase fade-in). §Writing Backlog: the "Clinical card descriptions for T1-T3" item is marked DONE; T4+ clinical lines remain TO-WRITE. **No narrator-voice content modified** (the clinical register is the OTHER voice and does not cross into the narrator's).
- **0.5** — **2026-05-14 UX workstream closing pass.** New §Clinical register section added near the end of the doc as a TO-WRITE placeholder under the **Two-voice UI** load-bearing rule (CLAUDE.md); the section is the canonical reference for clinical-voice samples once written. New §Writing Backlog section added near the end of the doc, enumerating tracked writing TO-WRITE items in approximate dependency order (clinical card descriptions T1-T3 first, T4+ tier-by-tier; T3 Dwarf Spheroidal scene description for visual-design.md §3; T5-T11 tier-up flavor lines; named-connection break lines for T4+ named one-shots; CMB through-line ~15-20 lines; welcome-back narrator lines; endgame "I" passage lock; clinical card descriptions T5-T11). **No existing narrator-voice content modified.**
- **0.4** — **2026-05-13 evening post-audit — T2 Stellar Neighborhood tier-up refreshed.** Writer-audit pass landed the one outstanding T1-T3 voice fix: *"Twelve solar masses, gathered"* → *"A thousand solar masses, gathered"* — Pleiades-class T2 end mass is ~10³ M☉, the original literal undersold the named scale by two orders of magnitude under the CD-1 M☉ unit lock. Three-sentence rhythm preserved; the "X solar masses, gathered" pattern parallels T4's "Ten billion suns" and T5's "Two hundred billion stars" across the tier-up spine. "A thousand" over "One thousand" keeps the soft vowel-opening and conversational register. Load-bearing third sentence "We are no longer just one sun" preserved verbatim. The REVISIT bracket from v0.2 is now resolved and removed.
- **0.3 (previous)** — **2026-05-13 evening — T3 Dwarf Spheroidal tier-up line LOCKED.** User selected Candidate 1 of three from the writer pass — "embedding" register. *We are inside something we cannot see. The stars we can count are the small part. The rest holds.* Three short sentences; verb-agency clean (physics-as-actor in sentences 2-3); stays clear of Draco Dwarf's "name" beat (the locked one-shot inside the tier carries that). Honors SD-2 (*dark matter is inferred, not rendered*) — the line gestures at gravitational embedding, not at luminosity. Bridge T2 → T4 works: T2 *"no longer just one sun"* (recognition of being-among) → T3 (recognition of being-embedded-in-something-invisible) → T4 *"part of a larger turning"* (recognition of being-part-of-a-structure). First patient-universe-return tier — sentence terseness lets the line land on a calendar return without overwhelming. Replaces the afternoon's TO-WRITE stub.
- **0.3 (afternoon)** — **2026-05-13 afternoon — T2/T3 reshape.** Morning pass had inserted T2 Stellar Association; user flagged Association/Neighborhood as semantically duplicative. After CD + SD re-vetting, the new T2 is **Stellar Neighborhood** (name moved down from old-T3, keeping the existing tier-up line verbatim — only the calendar target became 2-8h) and the new T3 is **Dwarf Spheroidal** (~10⁶·⁵ M☉; Draco / Ursa Minor anchor; dark-matter-dominated; TO-WRITE stub with SD's hierarchical-merger physics hook seed). T4-T11 unchanged from the morning renumber. Long-burn voice considerations + cosmological time-arc note both updated to reflect dSph at T3 and the dark-matter-inferred-not-rendered framing that the new T3 line will honor.
- **0.3-morning (retired)** — **2026-05-13 morning — 11-tier renumber with Stellar Association as T2.** All existing tier-up lines moved up by one ordinal: old-T2 line → new T3, etc. Retired same-day afternoon when Stellar Association/Stellar Neighborhood naming collision surfaced; see afternoon entry above. All existing tier-up lines moved up by one ordinal: old-T2 line → new T3, old-T3 → T4, old-T4 → T5, old-T5 (THE PEAK) → T6, old-T6 → T7, old-T7 → T8, old-T8 → T9, old-T9 (INVERSION) → T10, old-T10 → T11. The lines themselves are preserved verbatim — only their tier labels shifted. New T2 Stellar Association tier-up line is a Phase 2 writer workstream (placeholder with science-director's physics hook and candidate seed line in place). Long-burn voice considerations section + cosmological time-arc note both renumber-proofed.
- **0.2** — Long-burn design philosophy lock 2026-05-11. New "Long-burn voice considerations" subsection added — forward-pointing narrator lines now point across real time (days), not minutes; the peak (T5) lands days into play; the Eridanus pivot lands days after the peak. T2 tier-up line ("Twelve solar masses") flagged for surgical edit — the literal number is too small under the M☉ unit lock (T2 end mass ~10³ M☉). New cosmological-time-arc note added — narrator voice constraints for late tiers (event horizon language per SD-3; CMB cools monotonically per SD-4; heat death is asymptotic per SD-5).
- **0.1** — Initial ~25 sample lines pressure-testing the voice across the full arc. Verb-agency check added 2026-05-10 (physics-in-subject-slot principle; Brown Dwarf reference). T3 tier-up line revised 2026-05-10 ("Ten billion suns, quietly held" — order-of-magnitude corrected for a spiral arm). T4 tier-up gained fourth sentence 2026-05-11: *"We can feel the next gravity already."* — the load-bearing inhale before T5's peak exhale.

---

## What two weeks of play mean for the voice

- **Lines that point forward point across real time (days, not minutes).** When the T5 Galaxy tier-up says *"We can feel the next gravity already,"* the next gravity is days away. The narrator's voice gets the **temporal distance it was always written for**.
- **The high point (T6 Local Group) lands days into the play.** Its line is the most polished line in the game, partly because it has to carry awe across a relationship that has lasted real days.
- **The first great loss, the Eridanus Reach, lands days after it.** The narrator confessing *"We had not been counting"* lands about ten days after the player stopped paying attention to the hidden number — the not-counting itself is real-time-scale.
- **The narrator speaks to a present player (CD-5).** Lines that are due wait until the player is back. On return comes one of the quieter lines, never the loudest.
- **Heat death is asymptotic (SD-5).** The late voice implies approach, not arrival. *"Goodnight"* is the narrator's act, not the universe's; the universe continues, infinitely slowly, after the screen fades.

## Cosmological time-arc note (SD-3, SD-4, SD-5)

For T7 to T10 (Act 2), the narrator's voice is grounded in real cosmological epochs (see design-notes §16.5). Three constraints:

- **Event horizon, not particle horizon (SD-3).** "Causal Horizon" (the final tier, T10) and "causal threshold" (Eridanus Reach pivot) refer specifically to the cosmological **event horizon** — what we can ever reach — not the particle horizon (what we've seen). Avoid prose that conflates the two.
- **The oldest light only gets colder (SD-4).** **Its temperature only goes down, never bounces.** A line that suggests warming or rebound is wrong. It reaches us through all ten tiers and stops only at the end, when we are alone ([plan for T7 to T10](t7-to-t11-plan.md) §5).
- **Heat death is asymptotic (SD-5).** The late voice implies approach, not arrival. Avoid prose that frames heat death as an event ("when heat death arrives," "at the heat death"). Prefer *approach* language ("the hum fades," "the last warmth thins," "what remains continues, infinitely slowly").

---

## Act 1 — Arrival lines

### Tier 2 — Stellar Neighborhood
> There are others. A thousand solar masses of stars, within sixty light-years. We are no longer just one sun.

*(A thousand solar masses is the scale of a cluster like the Pleiades, and about what the stars within sixty light-years of the Sun add up to. The third sentence is the one the rest leads to.)*

### Tier 3 — Dwarf Spheroidal
> We are inside something we cannot see. The stars we can count are the small part. The rest holds.

*(Three short sentences, and in the second and third the physics acts. Draco Dwarf, inside the tier, keeps its own beat: *almost entirely invisible, almost entirely gravity*. The line leads from T2's "no longer just one sun" to T4's "part of a larger turning": among others, inside something, part of a shape.)*

### Tier 4 — Galactic Arm
> The arm turns. We are part of a larger turning now. Ten billion suns, quietly held.

### Tier 5 — Galaxy
> From inside, this was a pale band across the dark. Now we are all of it, two hundred billion stars from rim to rim. We can feel the next gravity already.

*(In the game; the owner may still swap it. It does what the camera does, from inside to outside, and takes the next step after T4's "part of a larger turning". The last sentence is the breath before the high point: literally true, it names nothing that belongs to T6 but points forward. Other options: [below](#t5--the-options-not-used).)*

### Tier 6 — Local Group *(the high point — the most polished line in the game)*
> For ten million light-years in every direction, there are only two galaxies this large. We are one of them. There is the other.

*(In the game; the owner may still swap it. First how rare we are, then that there is one more. The first two sentences belong to the seconds in which our galaxy is alone in the black, the last to the moment Andromeda stands whole. It is one half of a pair: "There is the other." here, "There is the galaxy we were." when Andromeda is bought. If one is swapped, look at the other again. Other options: [below](#t6--the-options-not-used).)*

*The arrival lines of T7 to T10 are not written yet. First drafts: [plan for T7 to T10](t7-to-t11-plan.md) §3.*

---

## The Pivot — the Eridanus Reach

> The Eridanus Reach has fallen below causal threshold.
>
> The galaxy whose light was bent there will not reach us again.
>
> We had not been counting.

*(The third sentence is the narrator confessing they hadn't been keeping track. It implies they should have been. The narrator realizes, at the same moment as the player, what has been happening. This is the only line in the game that is suddenly there, whole; every other one lights up from left to right. It comes after 24 of T7's 32 purchases, while somebody is there, and the bow of light goes dark after it. The name stays, as the part of our reach toward Eridanus. The second sentence is a draft of 2026-12-29: until then it spoke of "the 47 galaxies on its far side", which have no source.)*

---

## Raw material for Act 2

*Old drafts from May 2026, for tiers that are not built that way. None of them is chosen. The [plan for T7 to T10](t7-to-t11-plan.md) says what each tier shows and what is lost in it, and has newer drafts. Sentences should get shorter on the way down; most of these are too long for that.*

**Arriving somewhere**

> The cluster gathers. A thousand galaxies, give or take. We are growing into a shape we cannot see the edges of. There is more universe than there used to be in our reach. There is also less.

*(For T7 when it was a cluster. We are in none; the last two sentences may still be of use.)*

> We are a thread, hundreds of millions of light-years long. A vein of matter through a thinning dark. Every galaxy along us was once a separate thing. Every galaxy not along us is becoming one.

*(For T9. "A vein" is a figure of speech.)*

> The web takes shape, or what is left of it. We can see ourselves now — we are one strand of many, and the spaces between us are larger than any of us. We were always going to be this.

*(For the web, now T8.)*

> There is nothing further to gather. What remains within our reach is everything within our reach.

*(For the last tier.)*

**Losing something**

> The Boötes Filament has thinned past holding. The cluster on its far side fades from our cosmic horizon. We had a name for it once. We do not know if anyone there had a name for us.

> M87 has fallen out of contact. Six and a half billion solar masses, drifting. Its central black hole — older than most of the matter still within our reach — is now a private silence.

*(M87 is the middle of Virgo, which is lost in T9. The view goes to its black hole once, in T7.)*

> A galaxy whose name was never recorded leaves the observable universe at this moment. There is no one left who would have called it anything. We say the names we know. The ones we never learned, we cannot say goodbye to.

*("Observable universe" is never said: what counts is what can still be reached. The threads without a name go dark without a line of their own.)*

---

## Unprompted lines — when nothing happens

At most one per visit, after a quiet minute, and never the same one twice in one universe. They have no trigger; they are the narrator's voice in the quiet. The owner chose the thirty for T1 to T5 on 2026-12-24; the seven for T6 are the recommended ones and may still be swapped. They are in the game (`game/src/ui/quietLines.ts`), which speaks each tier's in this order; a change belongs in both places. A save remembers them by tier and number, so new ones go to the end of a tier and the order of the others stays as it is. The facts behind them are in the [science glossary](science-glossary.md). Those after T6 are old drafts, raw material for T7 to T10.

### T1 — Solar System
> A light comes to us from every side at once. It is older than any star. We were born in it. \*

> All over us, the surface lifts and drops, about every five minutes. There is sound inside us, and it cannot get out.

> Some of the water on the Earth is older than we are. It was ice between the stars before we were there to melt it.

> An old comet is on its way back to us from beyond Neptune. It will stay a few months, and be gone for seventy years.

### T2 — Stellar Neighborhood
> The star nearest to us was born about when we were, and burns far more slowly. For it, all of this is still the beginning.

> The oldest light is in all of the dark between the stars, a thousand photons to every thimbleful. Wherever we go, it is there before us. \*

> Most of the stars around us have worlds of their own. In their nights, we are one of the stars.

> We have been around the galaxy about twenty times. Each time, other stars were beside us.

> From the nearest star, we look four years younger. From the farthest of these, sixty. There is nowhere we can be seen as we are.

### T3 — Dwarf Spheroidal
> The stars here had been shining for some eight billion years when our sun began. We had taken that for the beginning.

> Millions of years pass in us between one exploding star and the next. This is a quiet year. Nearly all of ours are.

> Once, before any star, the oldest light was as warm as a summer day, everywhere. We were there already, thin gas in the dark. \*

> No star has begun in us for about ten billion years. There is no gas left to make one. We have what we have.

> The stars here swing out and back through us, some fifty million years to a crossing. Not one of them has ever come to rest.

> Nearly every star that has burned out in us still glows. Nothing burns in it now. It is only slow to go cold.

> Neutrinos that set out one second after the beginning go through us all the time. To them, we are hardly here.

### T4 — Galactic Arm
> The star we began as is still here, somewhere in us. From a hundred light-years away, it is already too faint to see.

> Between our stars are planets that have none. There may be more of them than there are stars. It is never day there.

> Most of the oldest light has touched nothing in almost fourteen billion years. For a little of it, we are the first thing in its way. \*

> A cloud gathers in us for millions of years, until its own young stars drive it apart. Nearly all of its gas begins again.

> Some of our stars have exploded, and the light of it is crossing us now. Where it has not arrived, they still shine.

> Our stars come from clouds some ten degrees above absolute zero. Nothing that shines in us began warm.

> What is left of one of our stars turns eleven times a second. It is slowing down, and what it loses lights the cloud around it.

### T5 — Galaxy
> Most of our stars are small and red. None of their kind has ever burned out. There has not been time.

> The oldest light is a little warmer on one side of us than on the other. The warmer side is where we are going. \*

> Waves in space itself are passing through us, so long that each one takes years. We stretch a little, and come back.

> In all of us, one new star begins every few weeks. We are old, and not finished.

> Left alone, an atom of hydrogen gives off one faint radio wave in eleven million years. We are so many that there is never a pause.

> Our stars have shone for thirteen billion years. With all the others, they have not made a tenth of the light that was there before them. \*

> Something disturbed our disk hundreds of millions of years ago. Many of its stars still rise and sink together. We have not settled yet.

*\* These belong to the thread about the oldest light: warm and near here, colder in the later tiers.*

### T6 — Local Group
> Every second, Andromeda falls toward us by about a thousandth of the width of an atom, and we fall about as far toward it. Once, it was moving away from us. This is all that turned it round.

> Most of the small galaxies around Andromeda stand on the side that faces us. We do not know why.

> When the oldest light set out, everything that is here now was glowing gas, sixteen thousand light-years across and as hot as the surface of a small star. Part of that light is ours. \*

> Light needs two and a half million years to cross this dark. In that time a galaxy turns by about a hundredth of the way round. What reaches us is old, and still nearly true.

> The oldest stars of the two great spirals are about the same age. We cannot tell which was the first to shine.

> All of these galaxies together are moving at about six hundred kilometers a second, measured against the oldest light. We do not feel it. Everything near us goes along. \*

> There are hundreds of billions of stars in all of this. Counted at one a second, they would take more than ten thousand years. We began with one.

*The first two speak from our galaxy and are left out once Andromeda is bought: then "we" is all of them.*

*\* These belong to the thread about the oldest light, here at its warmest.*

### transitional — first quiet doubt
> We have been gathering for a long time. We have only recently begun to wonder what the gathering is for.

### Act 2 — grief, specific
> There was a galaxy here once. We are no longer certain of its name.

> Andromeda is still with us. We mention this because it has not always seemed certain.

> Light from a structure that no longer reaches us arrives today. It has been traveling since before there were stars. We receive it. We have nothing to send back.

### late Act 2 — the narrator sounds tired
> We do not know how long we have been doing this.

> The smaller the universe becomes, the heavier each thing in it.

> Once, there were so many of us that we did not know each other's names. Now we know all of them.

---

## Endgame — the final connections

### second-to-last *(an old draft)*
> One bridge remains. A thread between us and what we have always been beside.

### the last connection breaks
> The last bridge has fallen.
>
> Everything that exists now exists alone.

### later in the same visit *(a draft from the plan)*
> The oldest light no longer reaches us. Nothing else is on its way.

### on the next visit, beside the first sun — the shift to singular
> I remain.
>
> I do not know for whom I am still recording this.
>
> If you are reading these words, then somewhere, against everything, a connection has held.
>
> Goodnight.

*(The "I" is doing the entire work of the ending. The earlier "we" is revealed in retrospect to have always been one voice, speaking on behalf of everything that could no longer speak for itself. The game does not name the narrator. It does not have to. The "you" is here on purpose: it is the only one in the game.)*

---

## What the voice is doing — the rules behind the lines

- **Fact and feeling.** Every line holds a true, exact fact and a feeling, with "we" inside the fact or in the turn at the end. If it could hang in a museum, or has no fact in it, it is not finished. The science is checked first, then the prose, and the owner picks the final text.
- **First-person plural until the very end.** *We, us, our.* No exceptions until the last words.
- **What "we" is.** Always the matter the player has become: the sun in T1, the small galaxy in T3, the arm in T4. In T8 it is all matter that fell together, and from there it shrinks to a thread, a galaxy, "I". It is never people.
- **The narrator stands in the present.** What is over is told as over, and the line ends in what is now or still to come. *"This star burned steadily for ten billion years. Now it brightens and dims within a day."* The step from "was" to "now" is where many lines get their feeling.
- **Numbers are weapons in Act 2, decorations in Act 1.** *"A thousand solar masses"* in Act 1 is a flourish. *"6.5 billion solar masses, drifting"* in Act 2 is an obituary.
- **Everything described is real.** It is named when the name does something for the line, and otherwise only described. Lines full of names read too much like facts, and few names now make each one count when it is lost.
- **Sentences shorten as the game descends.** The narrator runs out of breath.
- **No exclamation points. Ever.** The narrator is too old for exclamation points.
- **No second person.** The narrator never says *you*. The player is part of the *we* or they are not addressed at all. The one exception is the last words of the game.
- **No figures of speech.** The narrator describes things as they are. A comparison is allowed only if it is literally true. The grief is in the description.
- **Real names, real facts.** *Causal threshold. Solar masses. Cosmic horizon.* No invented terms.
- **The narrator confesses, never accuses.** *"We had not been counting"* — the narrator is implicated, not the player.
- **One line per upgrade.** There are no second versions. Galactic Bulge has one for each of its seven levels.
- **Verb-agency check.** When the narrator says *we*, the verb decides whether *we* reads as a structure (consequence of gravity) or as actors (a civilization with intent). If the sentence works with physics in the subject slot — *"the pull deepens"*, *"what was scattered keeps the same beat"* — prefer that. Reserve transitive acquisitive verbs (*pull, keep, catch, hold, take*) with *we* as subject for moments where the structural reading is intended (the late-tier collapse into *"we are the largest thing we have ever been"*). Stellar Coupling is the reference: *"Every second, the Earth falls three millimeters toward us"* — the falling is the Earth's; *we* is only where it falls.

---

## Authoring strategy for the full text

1. **Arrival lines** (nine, T2 to T10) — the most polished. These are the spine.
2. **The line of the high point** (T6) — the single most important line. Polish indefinitely.
3. **The first great loss, the Eridanus Reach** — the second most important line. Polish indefinitely.
4. **The other named losses** (eleven) — Act 2's heartbeat. Each one names something specific that is being lost. The threads without a name go dark without a line.
5. **Purchase lines** — T1 to T6 are in the game; T7 comes with its tier, and so on.
6. **Unprompted lines** (~30–50), among them the thread about the oldest light, which is written in one go.
7. **Endgame** (~5–10) — the singular voice, the goodnight. Most of these already drafted above.

Voice consistency is much easier when the most important lines exist first and the rest are calibrated against them.

---

## Clinical register (card texts)

Text that stays on the screen is factual: what a thing is, without "we", without "you", without feeling and without advice. The narrator's voice does not appear in it.

T1 to T6 are in the game (55 lines). The owner chose those of T1 to T4 and may still swap single ones of T5 and T6. T7 to T10 follow as each tier is built.

### How a card text is written

> A persistent card line states what the named object or phenomenon IS, in present tense, as a field-guide caption would — real cosmology only, with one concrete measurement or mechanism where it adds precision rather than clutter. No first or second person, no agency (it never describes the player pulling, holding, or reaching), no editorializing or feeling, and no metaphor that isn't literal physics. The quiet beauty is carried entirely by accurate specifics — a temperature, a velocity, a mass-to-light ratio — never by sentiment.

These lines are the persistent upgrade-card description (the card's clinical one-liner). They live UI-side in the `game/` scaffold at `game/src/ui/clinicalDescriptions.ts` (the engine's `desc` fields hold the *narrator's* purchase lines, not these). On the card they stand in Inter, the name above them in Cormorant Garamond. An upgrade without an entry shows no text on its card; the game never invents one.

### T1 to T3

**Tier 1 — Solar System**
- **Solar Wind** — Charged particles streaming outward from the stellar corona at roughly four hundred kilometers per second.
- **Asteroid Belt** — Rocky bodies orbiting between Mars and Jupiter, the largest a dwarf planet nine hundred and forty kilometers across.
- **Stellar Coupling** — Gravitational interaction binding the planets to the Sun, which holds more than ninety-nine percent of the solar system's mass.
- **Magnetosphere** — The region around a body where its own magnetic field dominates, turning the solar wind aside at its edge.
- **Orbital Resonance** — Bodies whose orbital periods relate as a ratio of small integers, perturbing one another in step.
- **Heliopause** — The boundary where the solar wind's pressure meets the interstellar medium, roughly a hundred and twenty times Earth's distance from the Sun.
- **First Photons** — Light from hydrogen fusion, which begins as a star's core nears ten million kelvin.

**Tier 2 — Stellar Neighborhood**
- **Stellar Kinematics** — The three-dimensional motion of nearby stars, derived from proper motion, radial velocity, and parallax distance.
- **Local Bubble** — A cavity in the interstellar medium, about a thousand light-years across, filled with thin, million-degree gas.
- **Microlensing** — A foreground mass bending and briefly brightening the light of a star behind it.
- **Roche Lobe Overflow** — Matter spilling from one star through the inner Lagrange point onto its close companion.
- **Brown Dwarf** — A substellar body too light for sustained hydrogen fusion, glowing faintly in the infrared as it cools.
- **Wolf-Rayet Star** — A massive evolved star that has lost most or all of its hydrogen envelope, its winds reaching thousands of kilometers per second.
- **Binary Partner** — A companion star sharing a gravitationally bound orbit about a common center of mass.
- **Peculiar Velocity** — A star's motion that remains after subtracting the bulk rotation of the galactic disk.
- **Open Cluster** — A few hundred to a few thousand stars, loosely bound, born from one molecular cloud.
- **Moving Group** — Stars dispersed across the sky that still share a common origin and space velocity.

**Tier 3 — Dwarf Spheroidal**
- **Population II** — Old, metal-poor stars formed in the early universe, before later generations enriched the gas.
- **Subhalo** — A smaller dark-matter halo bound within a larger one, its mass inferred from gravity alone.
- **RR Lyrae** — A pulsating horizontal-branch star, its period and brightness fixing distances across the halo.
- **Velocity Dispersion** — The spread of stellar line-of-sight velocities, a measure of total gravitating mass.
- **Orphan Stream** — A thin, cold stream of stars about a hundred and fifty kiloparsecs long, from a dwarf galaxy not yet identified.
- **Sculptor Dwarf** — A satellite galaxy eighty-six kiloparsecs out, holding two ancient stellar populations that differ in metal content and motion.
- **Draco Dwarf** — A satellite galaxy dominated by dark matter, with hundreds of solar masses for each solar mass in stars.
- **Sagittarius Stream** — Stars torn from a disrupting dwarf galaxy, wrapping more than once around the Milky Way.

*(Draco Dwarf: the card says "hundreds" because published mass-to-light ratios run from about 60 to 440.)*

### T4

**Tier 4 — Galactic Arm**
- **Dust Lane Density** — Interstellar grains mixed with molecular gas along a spiral arm, dense enough to block visible light.
- **HII Region** — A cloud of interstellar hydrogen ionized by the ultraviolet light of massive stars, as in the Orion Nebula.
- **Proper Motion** — The transverse part of a star's motion, measured as an angular rate in arcseconds per year.
- **Spiral Density Wave** — A spiral pattern of higher density rotating at one angular speed, while disk stars and gas orbit through it.
- **High-Velocity Cloud** — A neutral gas cloud in the galactic halo whose velocity departs from disk rotation, as in Complex C.
- **Galactic Bulge** — The dense central concentration of stars in a disk galaxy, extending well out of the disk plane.
- **Sagittarius B2** — A star-forming molecular cloud near the Milky Way's center, with more than fifty distinct molecules identified, many organic.
- **Globular Cluster** — Tens of thousands to millions of Population II stars, gravitationally bound, densest at the core, with almost no gas.
- **Active Nucleus** — A galactic center emitting strong non-stellar radiation, powered by accretion onto a compact mass.

*(Galactic Bulge is bought in seven levels, so its line has to be true at every one of them.)*

### T5

**Tier 5 — Galaxy**
- **Galactic Rotation** — The differential orbital motion of a galactic disk, inner stars completing each circuit sooner than outer ones.
- **Stellar Halo** — A sparse, extended distribution of stars surrounding the galactic disk, much of it accreted from smaller galaxies.
- **Galactic Coupling** — Gravitational interaction binding a galaxy's disk, bar, and halo, with angular momentum exchanged between them.
- **Galactic Fountain** — Circulation of interstellar gas between the disk and the lower halo, driven by clustered supernovae.
- **Satellite Galaxies** — Dwarf galaxies surrounding a more massive one, most of the Milky Way's giving off less light than a single blue supergiant star.
- **Bar Structure** — An elongated stellar structure through a galaxy's inner disk, found in roughly two-thirds of nearby spiral galaxies.
- **Fermi Bubbles** — Paired lobes of gamma-ray emission, each reaching about twenty-five thousand light-years from the disk, attributed to a past outflow from the galactic center.
- **Sagittarius A*** — The Milky Way's central supermassive black hole, its mass measured from the orbits of individual stars.
- **Hot Coronal Halo** — The hot, ionized phase of the circumgalactic medium, extending an estimated two hundred kiloparsecs from the galactic center.
- **Dark Matter Halo** — The extended gravitating mass that encloses a galaxy, inferred from orbital speeds its visible matter cannot account for.

*(In the game; the owner may still swap single ones. Satellite Galaxies does not say "bound", because for Leo I that is not certain, and names no galaxy. "Attributed" on the Fermi Bubbles and "estimated" on the Hot Coronal Halo have to stay: the cause of the one and the size of the other are not settled.)*

### T6

**Tier 6 — Local Group**
- **Local Group Coupling** — Gravitational interaction binding the Milky Way, Andromeda, and more than a hundred smaller galaxies into one group.
- **Circumgalactic Medium** — Diffuse gas surrounding a galaxy far beyond its disk, detected around Andromeda out to nearly two million light-years.
- **Classical Novae** — Eruptions on white dwarfs, caused by the fusion of hydrogen drawn from a close companion star.
- **Magellanic Clouds** — Two irregular galaxies near the Milky Way, the larger containing the Tarantula Nebula, the most luminous star-forming region of the Local Group.
- **Dwarf Galaxies** — Galaxies of about a thousand to several billion stars, by number the most common type.
- **Magellanic Stream** — Gas drawn out of the Magellanic Clouds, spanning together with its Leading Arm about two hundred degrees of the sky.
- **Andromeda** — The largest galaxy of the Local Group, a spiral about a hundred and fifty thousand light-years across, two and a half million light-years from the Milky Way.
- **Triangulum** — The third-largest galaxy of the Local Group, a spiral without a central bulge, about sixty thousand light-years across.
- **NGC 604** — An HII region in the Triangulum Galaxy, about thirteen hundred light-years across, ionized by more than two hundred massive stars.
- **Tidal Streams** — Stars pulled out of galaxies by the tides of another, strung out in streams and shells.
- **Council of Giants** — Large galaxies arranged in a ring around the Local Group, at a radius of about twelve million light-years.

*(In the game; the owner may still swap single ones.)*

---

## T5 — the options not used

T5's arrival line, purchase lines and card texts are in the game. The owner may still swap single ones. These are the other options, all checked for facts and voice. The number is the option's own, and 1 is always the one in the game. A swap goes into `data.ts` (and the prototype's `data.js`, word for word) or into `narratorLines.ts`, and into [gameplay-design.md](gameplay-design.md) §3.

**Arrival**
2. *We were part of this turning. Now we are all of it, two hundred billion stars, a hundred thousand light-years from rim to rim. We can feel the next gravity already.*
3. *Light took more than a hundred thousand years to leave the star we were. It takes no longer to cross our whole disk now, two hundred billion stars from rim to rim. We can feel the next gravity already.*
4. *We were one star once, less than five light-seconds wide. Now our disk alone is a hundred thousand light-years from rim to rim. Something beyond us is already pulling.*
5. *Two hundred billion stars, and nearly all of them were born in us. It would be easy to think that this is everything. We can feel the next gravity already.*

**Galactic Rotation**
2. *Ten thousand light-years from our center, a star goes round in ninety million years. At our rim it needs more than four hundred million. From outside it looks like one turning. It is billions.*
3. *Our disk is about a hundred times as wide as it is thick. Falling together made it flat. Going round is all that has kept it wide.*

**Stellar Halo**
2. *The farthest of these found so far is about a million light-years out, almost alone there. It is still one of ours.*
3. *Some of these stars were born in our disk, and thrown out of it when a galaxy fell into us, some ten billion years ago. They still come through it, and none of them stays.*

**Galactic Coupling**
2. *No one thing in us is heavy enough to hold the star we began as. Everything inside its path does it together, as heavy as a hundred billion suns. It pulls back, a little, on every one.*
3. *Our disk does not end where its stars do. Thin hydrogen goes on about twice as far, and shines in light no eye can see. The same pull has held it there all along.*

**Galactic Fountain**
2. *About a hundred stars exploded, close together, to throw this gas out of our disk. It needs a hundred million years to fall back. By then, stars that are not yet born will have burned out.*
3. *This gas falls back as more than went up. On its way, some of the thin hot gas around us cools onto it and comes down too. That part has never been in our disk before.*

**Satellite Galaxies**
2. *We were once as small as these. Since then gas has kept falling to us, for some thirteen billion years, and hardly any to them.*
3. *We have seen this small galaxy before, being taken apart by a larger one. We are the larger one now.*

**Bar Structure**
2. *These stars once went round our center in circles. Now billions of them go out and back along one long shape. Nothing from outside was needed. They drew each other into it.*
3. *As our bar slowed, its pull caught more and more stars, layer upon layer, and the newest are outermost. A tree keeps its years in the same order.*

**Fermi Bubbles**
2. *Millions of years ago, something began at our center. It has come twenty-five thousand light-years since, above our disk and below it, and it is still on its way out.*
3. *Together these two lobes are half as tall as our disk is wide. They shine in gamma rays, and no eye could see them. They have been a part of us for millions of years.*

**Sagittarius A***
2. *All of our stars go round this place. Almost none of them do so because of it.*
3. *The dark is where our light goes in. The rest bends around it and goes on.*

**Hot Coronal Halo**
2. *There may be as much of us in this gas as in all our stars. It shines in X-rays, where no eye would find it. From outside, we look much smaller than we are.*
3. *Our disk does not turn alone. The hot gas around it goes round the same way, a little more slowly, and reaches farther out than any light of ours would show.*

**Dark Matter Halo**
2. *Halfway out in our disk, a space as large as the Earth holds about a kilogram of dark matter. We are so large that it is most of what we are.*
3. *Most of us has never shone. It bends the light that passes, by less than a thousandth of a degree, and that is all it ever does to light.*

**What does not go together:**
- There should be one quiet shadow in the tier. It is Bar Structure 1. Satellite Galaxies 3 is a second, so it needs Bar Structure 2 or 3. It is also only true as long as the first level brings the Sagittarius Dwarf.
- Galactic Rotation 3 with Galactic Coupling 1; Galactic Coupling 2 with Sagittarius A* 2; Sagittarius A* 3 with Dark Matter Halo 3; Hot Coronal Halo 2 with Dark Matter Halo 1; Hot Coronal Halo 1 with Dark Matter Halo 2.
- Galactic Coupling 3 is written for its picture, the gas beyond the stars. The one in the game speaks of our first star instead.
- Dark Matter Halo 1 says "in one small place in the middle", while the disc fills most of the window. If that disturbs, the smallest change is: *Nearly everything in us that shines is in a twentieth of that, in the middle.*
- Dark Matter Halo 3 says how little light is bent, and the picture shows it bent far more (visual-design.md §3).
- The least certain facts are behind Hot Coronal Halo 3 (one measurement) and Galactic Fountain 3 (a model).

---

## T6 — the options not used

T6's arrival line, purchase lines, card texts and quiet lines are in the game. The owner may still swap single ones. These are the other options, all checked for facts and voice; the facts with their sources are in `Simulator/reports/t6-plan/texts.final.json`. The number is the option's own, and 1 is always the one in the game. A swap goes into `data.ts` (and the prototype's `data.js`, word for word), `narratorLines.ts`, `clinicalDescriptions.ts` or `quietLines.ts`, and into [gameplay-design.md](gameplay-design.md) §3.

**Arrival**
2. *When we were one sun, this light was already in our sky, no brighter than one faint star. It has been a trillion of them all along.*
3. *Two and a half million light-years away, another galaxy began about when we did. It has a trillion stars now. All this time it has pulled on us, and we on it. We were never the only one.*
4. *This is the gravity we felt. Two and a half million light-years away, a trillion stars go round a center that is not ours.*
5. *We are one whole galaxy now, from rim to rim. Past the rim are two and a half million light-years of dark. Past the dark, there is another like us.*
6. *Andromeda has been on its way to us for billions of years. Every second, it is more than a hundred kilometers nearer. There are two and a half million light-years of dark still between us.*

**Local Group Coupling**
2. *Not one in ten thousand galaxies sends us light that is bluer when it arrives than when it set out. Andromeda does. It is coming to us.*
3. *Every second, Andromeda is more than a hundred kilometers nearer, and its light reaches us a little bluer for it. Hardly any other galaxy's does.*

**Circumgalactic Medium**
2. *Light from far behind Andromeda comes through this gas on its way to us, and arrives with a little missing. What is missing shows how far the gas reaches. It is more than half the distance between us.*
3. *Out here, a space as large as the Earth holds less than a gram of this gas. All of it together may be heavier than all of Andromeda's stars. It is around us, too, and no eye would ever find it.*

**Classical Novae**
2. *This star had burned out. Then gas from the star beside it covered it, and for a few days it shines as brightly as fifty thousand suns. Afterwards it begins to gather again. We have many like it.*
3. *One star in Andromeda flares up every year, and may have done so for millions of years. Each time the light fades, the star is still there. A year later, its light reaches us again.*

**Magellanic Clouds**
2. *The Large Cloud has about a tenth of our mass, and it pulls. Our whole disk moves because of it, some thirty kilometers every second. We had thought of it as the one that is held.*
3. *The brightest place where stars are born, in us or anywhere near us, is in the Large Cloud, a galaxy far smaller than we are. If it were as near as the Orion Nebula, the Earth would have shadows from it at night.*

**Dwarf Galaxies**
2. *Some of these small galaxies made nearly all their stars more than ten billion years ago. Others are still making them today. All of us have had the same time.*
3. *Old star clusters circle in this small galaxy. By simple reckoning they should have sunk to its middle billions of years ago. They have not, and we are not sure why.*

**Magellanic Stream**
2. *This gas has left the two Clouds. It is as heavy as two billion suns, and reaches more than half of the way round our sky. Some of it may be ours one day.*
3. *More gas may come to us from here each year than we make into stars. We are more than thirteen billion years old, and something is still arriving.*

**Andromeda**
2. *That small spiral was all of us. Before that we were one arm of it, and before that one star, far too faint to find from here. We are the largest thing we have ever been.*
3. *There we are, small and whole, as we were two and a half million years ago. The light of what we are now has just set out. It has all this dark to cross, and both sides of it are us.*
4. *Andromeda, Triangulum, and between them the galaxy we were. Light needs six million years from one side of this to the other, and all of it is us. We are the largest thing we have ever been.*
5. *In this sky, the galaxy we were is four times as wide as the full moon is over the Earth. It has stood here for billions of years, with all of us in it. Now we are here, too.*
6. *There was never more than one gravity here. Andromeda, Triangulum, the galaxy we were and more than a hundred small ones have been in it for over ten billion years. We are the largest thing we have ever been.*

**Triangulum**
2. *The two larger spirals have a great black hole at the center. In Triangulum, none has ever been found. Its forty billion stars go round together all the same.*
3. *Triangulum is probably coming near Andromeda for the first time. Thin clouds of hydrogen already lie between the two, at least half of the way across. We cannot tell whose they are.*

**NGC 604**
2. *The stars that light this cloud are about three and a half million years old. When we were one sun, we were more than a thousand times older. This is how young we can still be.*
3. *Of all the places in us where stars are born, the two brightest are not in the large galaxies. One is in the Large Cloud. The other is here.*

**Tidal Streams**
2. *At least five small galaxies were drawn out into these streams, all of them while our first sun was already shining. Their stars still go the way the galaxies came.*
3. *In these streams, a star has no other within about a hundred light-years. After billions of years they still go the same way. From here, they are one golden band.*

**Council of Giants**
2. *This large galaxy is not one of us. It stands with others in a ring around us, twelve million light-years out, and we are inside, a little off the middle. We have company.*
3. *This light set out twelve million years ago, from a large galaxy that is not one of us. On all that way there was no other as large. We are the next it comes to.*

**Card texts**
- **Local Group Coupling** — Gravitational interaction among the galaxies of the Local Group, the two largest approaching each other at about a hundred and ten kilometers per second.
- **Circumgalactic Medium** — Thin, mostly ionized gas around a galaxy, observed through the light it absorbs from more distant quasars.
- **Classical Novae** — Sudden brightenings of white dwarfs that accrete hydrogen from a companion, an estimated forty to fifty a year in Andromeda.
- **Magellanic Clouds** — Two irregular galaxies near the Milky Way, about a hundred and sixty thousand and two hundred thousand light-years away.
- **Dwarf Galaxies** — Low-mass galaxies, accounting for all but three of the Local Group's more than one hundred known members.
- **Magellanic Stream** — Mostly ionized gas drawn out of the Magellanic Clouds, with a total mass of about two billion suns.
- **Andromeda** — A spiral galaxy about a hundred and fifty thousand light-years across, with most of its young stars in a ring around its center.
- **Andromeda,** as it was until 2026-12-26 — The largest galaxy of the Local Group, a spiral of about a trillion stars, two and a half million light-years from the Milky Way. *(The number NASA gives; no count stands behind it.)*
- **Triangulum** — A spiral galaxy of about forty billion stars near Andromeda, with no supermassive black hole detected at its center.
- **NGC 604** — A star-forming region in the Triangulum Galaxy, the second most luminous of the Local Group, about three and a half million years old.
- **Tidal Streams** — Bands of old stars in the halo of Andromeda, the remains of at least five smaller galaxies.
- **Council of Giants** — A ring of large galaxies surrounding the Local Group, among them the spiral Messier 83 and the elliptical Centaurus A.

**Quiet lines kept in reserve**
- *When a star in the Large Cloud exploded, its light was a hundred and sixty-eight thousand years on the way to the star we began as. Its neutrinos were there two or three hours earlier. The star had not been able to hold them.*
- *In Andromeda's sky, we are four times as wide as the full moon is over the Earth, with the two Clouds beside us. We have been there every night.*
- *When a star flares on one side of all this, its light needs six million years to the other. It always arrives.*

**What has to stay true:**
- The lines of Local Group Coupling, Circumgalactic Medium, Classical Novae, Magellanic Clouds and Dwarf Galaxies are said while "we" is our galaxy. Andromeda's card waits until they have been read, so any of their options may take that for granted.
- Triangulum, NGC 604, Tidal Streams and Council of Giants always speak after Andromeda: there "we" is all of them. The Magellanic Stream can come before or after, so its line must be true both times.
- "Probably" on the Magellanic Clouds and the "if" on the Circumgalactic Medium have to stay: neither is settled. "As a pair" has to stay, too: the Small Cloud by itself is still coming nearer.
- Dwarf Galaxies 1 says "like this one" of NGC 147, its first level. Magellanic Stream 1 speaks of the Bridge, its first level; if the Stream itself should come first, take 2.

**What does not go together:**
- There should be one quiet shadow in the tier. It is Local Group Coupling, in all its options. The third quiet line in reserve is a second one, and with Arrival 6 the news of the Coupling is gone.
- Arrival 6 with the first quiet line; Local Group Coupling 3 with the first quiet line; Dwarf Galaxies 3 with the second quiet line; Magellanic Clouds 1 with Triangulum 3; Magellanic Clouds 3 with NGC 604 3; Triangulum 1 with NGC 604 2. In each case the same thing is said twice.
- The second quiet line in reserve shows beforehand what one sees when Andromeda is bought, and with Andromeda 5 it is the same picture.
- With lines of earlier tiers: Circumgalactic Medium 3 with T5's Hot Coronal Halo; Tidal Streams 2 with T5's Stellar Halo; Triangulum 2 with T2's Binary Partner; Local Group Coupling 3 begins like T5's Galactic Coupling.
- A good second pair is Arrival 2 with Andromeda 2: one sun looks out, all of us look back.

---

## Writing Backlog

In the order in which they are needed:

**With T5**
- The owner's look at T5's lines and card texts. They are in the game; the options not used stand [above](#t5--the-options-not-used).
- The **return lines** for players who come back: quiet, never bad news first. The game has a place for two (`RETURN_LINES` in `quietLines.ts`): one after at least a minute away, one after half a day or more, the quieter of the two. They are the same in every tier and would come at every return, several times a day for two weeks. So either they bear that, or there have to be more of them, or they come more rarely.

**With T6**
- The owner's look at T6's lines and card texts. They are in the game; the options not used stand [above](#t6--the-options-not-used).

**With T7 to T10** (the [plan for T7 to T10](t7-to-t11-plan.md) has first drafts for part of it)
- The arrival lines of T7 to T10, sentences getting shorter from T7 on. T7's needs new words, since we are in no cluster
- The lines of the twelve named losses, first of all the Eridanus Reach
- The one line in T8 that says what the voids are, after the picture has shown it
- No line about what the hand does there (the mist, the groups, holding a thread, a light sent out): the game never explains it. And no line may say that a touch holds or slows anything, because it would not be true
- What is left of the thread about the oldest light: at least one line in each of the four tiers, and the one with which it ends, as one piece ([design-notes.md](design-notes.md) §6)
- The last words: four sentences, the most important in the game, to be settled for good

**With each later tier**
- Its purchase lines and card texts
