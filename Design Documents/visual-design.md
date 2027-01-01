# Dark Filaments — Visual & UI Design

> The look, feel, and motion of the game. Stages, click reactivity, UI architecture, flavor text presentation, and the endgame visual landing.

This document covers what the player sees and how it moves. It is the companion to the [design notes](design-notes.md) and [voice samples](voice-samples.md) docs.

**Version 0.24 · Last updated 2026-12-30**

The rules behind this document are in [CLAUDE.md](../CLAUDE.md); where the two disagree, CLAUDE.md is right. How T7 to T10 and the end are to look is in the [plan for T7 to T10](t7-to-t11-plan.md); what is said here about them follows it.

## Changelog

- **0.24 (current)** — 2026-12-30: the music that composes itself goes on through a tier-up, and answers when its slider is let go (§6).
- **0.23** — 2026-12-30: no line of T2 lies over our sun or its partner any more where there is room beside them (§7; the owner, about the line of the open cluster).
- **0.22** — 2026-12-30: the taps and the motion of T5 and T6 as the owner chose them: smaller motes that fly farther and longer, a faint wave of light in T6, and T6 moving 1.4 times as fast (§3, §4).
- **0.21** — 2026-12-30: how something is lost, after the trial of one thread: the farthest first, drawing away, light by light (§3). The mist and the groups as tried, and nothing holds the end back (§4, §13).
- **0.20** — 2026-12-30: what a tap does on the way down: it thins the mist, catches a group, holds a thread, sends out a light (§4). *Hold* begins within T8 (§5).
- **0.19** — 2026-12-29: the second half as the owner decided it: ten tiers, the pale mist of T7 and T8 (§2), how a loss looks (§3), taps on the way down (§4), the end in two visits (§9), and the way inward (§11). The old notes on the pictures of T7 to T11 give way to the plan.
- **0.18** — 2026-12-29: Settings have a part for the sound, with two sliders (§6).
- **0.17** — 2026-12-27: what moves in T5 and T6. The other galaxies turn, and stars and gas flow; in T5 the halo, the small galaxies and the Fermi Bubbles move, too (§3). Where the line about NGC 604 stands (§7), and what goes on with less movement (§12).
- **0.16** — 2026-12-27: two rates under the mass instead of three. The first is all that comes by itself, and it rises while somebody taps (§6, "The two rates"). The first flight to the black hole, the arrival in T6 and the crossing past Andromeda do not begin again by themselves after they were cut off three times (§3, Tier 5 and Tier 6, §6 and §7). The one case in which a purchase line is not said (§7), and the exceptions to the rule about places (§1).
- **0.15** — 2026-12-26: a tap in T5 and T6 throws a handful of motes, and no light runs through the galaxies any more (§3, Tier 5 and Tier 6). Taps are measured by what arrives (§4). After a check the motes keep moving while they hang, have short tails while they are thrown, and show beside the finger with less movement, too.
- **0.14** — 2026-12-26: T6 on every window and with less movement. Andromeda's middle and the sun of T1 (§2), what a tap may light (§4), finished cards in one row and a list that moves softly (§6), where lines stand in T6, on small phones and when a phone is turned (§7).
- **0.13** — 2026-12-26: T6's picture and tap as built (§3, Tier 6), and how full it is, as the owner decided that day (§2). A list that slides to new cards (§6), and what a line must not cover (§7).
- **0.12** — 2026-12-26: the two moves of T6 as built (§3, Tier 6).
- **0.11** — 2026-12-26: a line in two breaths, and what the screen does during the two moves of T6 (§5, §6, §7, §11, §12).
- **0.10** — 2026-12-25: T6 points to its new plan.
- **0.9** — 2026-12-24: T5 is built. What all ten upgrades look like, what more levels do, how taps answer, its light and its limits (§3, Tier 5); dark matter in T5, the taps and the word at the finger brought up to date (§3, §4, §5).
- **0.8** — 2026-12-24: on a wide window the picture stays where it is when the upgrade menu opens, and shows through the column (§6, §7). The owner's wish after playing. The flight to the black hole stays (§3, Tier 5).
- **0.7** — 2026-12-24: menu, screen, lines, settings, streaks, bent light and T5's sky as built, with their sizes and times.
- **0.6** — 2026-12-24: the owner's decisions from the rules review are in: menu, word at the finger, progress line, how lines appear, the screen at rest, streaks, taps answered with light in every tier. §4, §6 to §8 and §10 to §13 rewritten.
- **0.5** — 2026-12-23: §3 Tier 4 — Galactic Arm rewritten to the scene as built (per-upgrade visuals, tap, camera, and the closer framing the user asked for); §3 Tier 5 — Galaxy rewritten to its new shape, checked against real barred spirals; and a new §3 passage on how one tier becomes the next. First cuts, awaiting the user's playtest.
- **0.4 (rolling)** — *(In-version edit 2026-06-02, T3 Dwarf Spheroidal scene landed — game/ scaffold "work the tiers" phase: §3 Tier 3 — Dwarf Spheroidal replaced its "scene + tap reactivity specs deferred" stub with the implemented v0.1 scene + tap-reactivity spec — a pressure-supported diffuse Population II swarm held by an inferred dark-matter well; the SD-2 decision that visible density is driven by the luminous population ONLY (Subhalo surfaces only as a strengthening lensing signature, never visible stars); per-upgrade visuals for RR Lyrae / Velocity Dispersion / Subhalo / Orphan + Sagittarius Streams / Sculptor + Draco companion dwarfs; recorded as a first cut, NOT a final aesthetic-direction lock (Subhalo lensing-ring legibility remains an open call). First authored scene after the absorbed spike scenes; the `useNamedOneShots` (CD-7 generic) + `useStackableDensity` hooks are now REAL here. No design intent changed; this records the implemented v0.1 scene against the existing SD-2 + CD-7 rule framing.)* — *(In-version edit 2026-05-22, return-straight-in decision — game/ scaffold post-G7 phase: §6 gained an "Entry & welcome-back (return-straight-in)" subsection — a restored save lands straight in the game (the dignified, unannounced welcome-back; affirms the existing rule, not a revision), only a fresh start shows the title (ceremonial first-entry threshold), the title is reserved as a future on-demand Settings destination, and save-code load + a player-facing Start-over are rehomed to Settings; the rejected every-return title gate is recorded. §6 Settings & meta gained a one-line tie-in. The Settings modal + save-token UX remain deferred / out of v0.1 scaffold scope.)* Closing pass after 2026-05-14 UX workstream. §9 Inventory artifact subsection rewritten as the hybrid surface (dim points + scroll, brightness-as-recency, curated spiral layout, two-line anchored-to-loss tap reveal with survivor revision, implicit-by-default activation, persistence semantics, Fork C composition note). §7 gained the first-purchase flavor-line paragraph (sibling pattern to drift-and-fade ambient interjections). §6 added a one-line reference to the new Prose-first upgrade cards rule in CLAUDE.md. §11 example numbers refreshed from current data.js engine state. *(In-version edit 2026-05-21, renderer lock to WebGL2: §1 "GLSL/TSL shader work" → "GLSL shader work" — GLSL is the WebGL2 register. Renderer-agnostic phrases ("GPU-driven", "shader work degrades gracefully") left untouched; no design intent changed.)*
- **0.3** — 2026-05-14 peak-tier renumber pass. The 2026-05-13 ladder reshape moved the peak from T5 → T6 (Local Group), the filament tier from T8 → T9, and the final tier from T10 → T11; this doc had been written under the prior 10-tier ladder. All ordinal tier references rephrased using the renumber-proof pattern from CLAUDE.md (named-scene first, "the PEAK tier" / "the final tier" instead of bare tier numbers where appropriate; bare ordinals shifted to the new ladder where they remain useful). §1 anchor-visuals bullets, §2 color-language tier references, §3 dark-matter rule, §3 per-tier headings (T3 Galactic Arm → T4; T4 Galaxy → T5; T5 Local Group → T6 PEAK; T6 → T7; T7 → T8; T8 Filament → T9; T9 → T10; T10 Causal Horizon → T11; new T3 Dwarf Spheroidal stub entry added pending future design pass), §4 click-feedback-curve table rows, §5 click-verb tier ranges, §6 tier-transition camera reference, §7 line-types table peak-line label + surface-taxonomy table peak entry + Inventory artifact T10→final-tier + CMB through-line 10→11 tiers, §10 tier-reuse-strategy three anchors + variants, §11 PEAK-tier-inflection subhead + body (T1–T5 → T1–T6; T5→T6 → T6→T7; T6–T10 → T7–T11) + Active Nucleus T3 → T4 + Galactic Bulge T3 → T4 + Andromeda Bound T5 → T6 PEAK + T4→T5 camera pull → T5→T6 into the PEAK + T10 final-tier reference relaxed. §13 open-question Tier 4→5 camera-framing reference updated. **No design intent changed.** Anchor scenes locked to named structures (Galaxy, Local Group, Filament); only the ordinal labels and reach-of-rule phrasing renumber-proofed.
- **0.2** — Long-burn design philosophy lock 2026-05-11. §3 gained the named-one-shot-in-scene intent (CD-7): every one-shot upgrade with a real-cosmology name corresponds to a visible structure that appears in the scene on purchase and remains until a named-connection break removes it. §3 also gained the dark-matter rendering rule (SD-2): dark matter is rendered through gravitational signatures (lensing distortion, orbital velocities, gas pooling), not direct luminosity — the T4 Dark Matter Halo is the first implementation case. §7 (no-log) sharpened: the scene is the universe, not a log; structures disappearing on named-connection breaks are the loss itself, not a record of it; the Inventory is the only post-completion textual record and is canonical. §9 gained the Inventory presentation note: chronological scroll, persistent past the final fade, returnable indefinitely. §11 verified accurate under long-burn (expanding bar, asymptotic 40% entry ratio, T5 motion inflection all hold).
- **0.1** — Initial visual & UI design. §7 six-surface taxonomy + registers-collapse principle + CMB through-line register + click-accelerated fade-out (open design idea) added 2026-05-10. §11 "Consolidation bar — HUD philosophy" (expanding-progress-bar design) added 2026-05-11 with the consolidation rename pass (term "cohesion" retired in favor of "Consolidation").

---

## 1. Visual Direction

**It looks like a telescope image:** true to science, and a little more beautiful than the real thing. Bright points on real black. Not photoreal, and not flat. The structures look *correct*.

The game draws everything itself, with its own shaders, without photos or painted images.

**Size may be false, place and kind may not.** Things may be drawn far larger than they are, so that one can see them. Nothing is put where it is not, and nothing is shown that does not exist. The exceptions the owner has allowed: the small galaxies of T5 (§3) and of T6, four clouds of hydrogen in T6 ([the plan](t6-design-plan.md), §13), and from T7 on far places, which stand nearer than they are, in true direction and order. Galaxies nobody has mapped come from a fixed seed.

**Light that no eye can see** may be shown, thin and pale: the Local Bubble, the shell around the Earth, and in T5 the Fermi Bubbles, the Hot Coronal Halo and the gas beyond the last stars. Dark matter gives off no light at all and is never drawn (§3).

**One clear picture per tier.** Every tier can be recognized at a glance: a sun with planets, our star among others, a round cloud of old stars, one arm, the whole galaxy. A tier shows what comes next only as faint points in its sky.

**Where the work goes.** Every tier is finished to the same standard before the next one begins. T6 still gets the most work.

---

## 2. Color and Fullness

**True colors.** Old stars are gold, amber and red. Young stars are blue-white. Gas where stars are born is pink. The sky is black in every tier, with stars in it. Two exceptions: in T6 the thin gas one buys turns it a very dark blue between the galaxies, and T7 and T8 begin with a pale mist, which the player's own purchases empty until it is black. A finger can thin it ahead of them, never by more than three quarters (§4).

**Full, then empty.** The picture fills up to T6 and empties again from T7 on, so that the emptiness means something when it comes.

- **T4** is full and colorful and stays as it is. Almost nothing in its picture is black.
- **T5** is calm: pale gold, soft blue and a wide black sky, even when everything is bought.
- **T6, the high point,** is more colorful than T4 and in the end a little brighter: two great galaxies with dark between them, not a picture that fills every corner. No single color is saved for it.
- **From T7 on** the picture empties and its color goes, until T10 is almost all black. Blue goes first, deep red last. Only T8, the web, begins fuller than T7 ended.

**Light.** The sun of T1 is the brightest single thing in the game, and its glow never hides what stands next to it. T6 may have more light in all, but not one brighter thing: the middle of Andromeda is held back until a patch of it, up to the size of the sun's own disc, is about as bright as the same patch of the finished sun is on average, and darker than that in its bright moments, tapped or not. Beyond that size it has more light, because it is larger. (Single stars over the arm of T4 are a little brighter still, each only a few pixels wide.)

This is the visual side of the course of the game. Sight thins on the same curve as sound.

---

## 3. Stage Visuals — Per Tier

What you see at each scale, and what it does when you tap.

### Every purchase changes the picture (CD-7, load-bearing)

Every purchase changes the picture, and one can see what changed. The scene is the universe putting itself together in Act 1 and coming apart in Act 2.

- **A named thing appears as itself.** Buying Open Cluster brings an open cluster.
- **More levels give more of the same.** Where a level is one real object, each level shows one: Brown Dwarf, Wolf-Rayet Star, High-Velocity Cloud.
- **What is built in steps grows with each step.** The seven levels of Galactic Bulge are seven states of the center, matching its seven lines.
- **Nothing appears suddenly.** What is bought grows or fades in at once, in full view, while the menu stays open. What a save brings along is simply there.
- **What was bought stays** at its real place and size. After a tier or two it is too small to be seen by itself. If a bright thing goes out, one can see why. (On the way down growing space carries far places away, also those one has bought: *How something is lost*, below.)
- **What was not bought is not marked.** No gap in the scene points to something that is missing.
- **Always the same.** A named thing looks the same for every player and on every visit. Only small movements in it are left to chance. In T7 and T8 the mist differs by what a finger has taken, until the last purchase takes the rest.
- **What works by itself works calmly.** Upgrades that pull by themselves are seen working: something flows, falls or runs. Single automatic pulls are not shown.

The scene is a universe, not a log.

**How something is lost** ([plan for T7 to T10](t7-to-t11-plan.md) §4). The first loss is a bow of light in T7: it stops glimmering, then turns gold, red and dark from end to end. From T8 on threads snap. What is lost is carried out of reach by growing space. It does not die, and it must look like leaving, not like burning out. In the picture stars burn out only in our own galaxy, in T10 and at the end (§9).

- *The warning.* The thread pales and a gap opens near each of its ends. Meanwhile everything farther away than the far cluster goes dark quietly, from the outside in. Nothing farther than a lost place still shines when it goes. In the trial what only seems to stand behind it goes, too, although it is nearer. That is not the true order and has to be looked at again when T8 gets its real directions.
- *The far cluster* draws away from us and looks smaller, faster and faster, never slowing down, for whatever slows down seems to arrive. It begins hardly noticeably during the warning. Then it goes light by light, in six seconds for Shapley. All at once it would be a lamp that is switched off.
- *A breath of black,* two seconds.
- *The dark* comes along the thread toward us, light by light.
- *Every light* gets redder before it goes. The thread never tears or springs back, and nothing flashes.
- *With less movement set* the cluster stays where it is and only goes dark.

How the trial does it: `game/src/trial/HOW.md`. In T8 our own thread goes dark in stages, by distance ([plan](t7-to-t11-plan.md) §8).

### Dark matter is never drawn (SD-2, load-bearing)

Dark matter gives off no light. It shows only by what it does: it bends light, and it holds fast stars together. The bent light can be seen from the first level on by whoever looks, and each level bends it a little more. It stays thin and grey, never a bright object. The rates on the screen always include what dark matter adds.

T3 is the first case (Subhalo, below). The **Dark Matter Halo of T5** is the second: galaxies far behind ours are seen a little drawn out, each along a circle around our middle. The halo itself is never drawn. It is bought once, so there are no levels in it.

### Tier 1 — Solar System
**Scene:** A bright central star, generous bloom. A few planets in real elliptical orbits, slow. A field of asteroids and dust visible as fine particles drifting toward the center. The camera goes around once in about one and a half minutes, rising above the planets' plane and sinking below it.

**The sun is never still** (owner, 2026-12-23): cells of plasma well up and sink back, small flares flash and fade every few seconds, light runs outward through the rays, loops of plasma climb and stretch away. It begins orange and restless, as a star does before it burns hydrogen; First Photons turns it, through one white flash, into a much brighter gold-white star whose face can still be read.

**Tap reactivity:** Bright motes start under the finger, curve around the sun and fall into it over the next few seconds, each ending in a small flash that the sun gains a little light from. Reactive and personal — it is plain to see what the tap did.

What is touched answers (owner, 2026-12-23):
- *The sun* — a flare bursts where it was touched and throws matter up, which falls back.
- *A planet* — it lights up, its air glows all the way around, and the motes circle it once or so before they peel off toward the sun. Earth, Jupiter and Saturn, which have magnetic fields, show their auroras; the shell around Earth and Jupiter lights up too, once Magnetosphere has raised it.
- *Either belt* — the rocks near the finger are knocked out of line, catch the light and drift back, and a few fall inward.
- *The comet* — it flares up and sheds ice, as real ones now and then do.
- *Nothing in particular* — the motes alone.

What strengthens a tap shows in it: Stellar Coupling adds motes and, with each level, lengthens the trails behind them, and First Photons turns them from ember orange to white-gold, with brighter landings. A tap's mass is the same whatever it touches.

### Tier 2 — Stellar Neighborhood
**Scene:** Your star is now a single bright point with bloom halo, off-center. Several other stars hang nearby in 3D space. A faint gas medium connects them — interstellar dust as a translucent shader-driven volume.

**Tap reactivity:** White-gold motes with short trails start under the finger, curve around the player's own sun, which now sits off to one side, and fall into it, each ending in a flash that is small next to the sun. A new T2 begins where a finished T1 leaves off, so nothing seems lost at the tier-up.

What is touched answers, as in T1:
- *The sun* — it flares where it was touched and throws matter up to one side, which falls back. The planets, belts and comet around it still answer as they did in T1, small.
- *Any other star* — it flares in its own color, and motes of that color are thrown up from it and stream across to our sun, however far away it is.
- *A Wolf-Rayet star* — a ragged shell of its wind is blown off and thins out as it grows. Quick taps leave several, one outside the other, as around the real WR 140.
- *A brown dwarf* — it glows up like an ember that is blown on, and dies down again.
- *The open cluster* — the stars near the finger sparkle one after the other, and each lets go of a few blue-white motes.
- *Gas between two stars* — it surges along the stream and lights up the star it lands on. So it does when the star that loses it is touched.
- *The edge of the Local Bubble* — a wave runs around the shell to the far side, and blue motes come off the wall.
- *Nothing in particular* — the motes alone.

What strengthens a tap shows in it: Microlensing adds motes and lengthens their trails, and bends the light of a star far behind around whatever star was touched, into arcs that close to a ring and open again. With Binary Partner the motes travel two by two, one circling the other. Each Wolf-Rayet Star turns them hotter, from gold to blue-white. With Moving Group they travel side by side, except those that circle a planet or leave the cluster. A tap's mass is the same whatever it touches.

**What each upgrade does:**
- *Stellar Kinematics* — a short, soft streak behind every star along its own motion, in the star's own light, no two alike. All are there from the first level. Each level lights them up for a moment and leaves them a little longer.
- *Local Bubble* — a thin blue shell around the sun and the stars closest to it, wider and clearer with each level, while the dust between the stars thins.
- *Microlensing* — now and then a point of light swells, swings around a star and fades; more often with each level.
- *Roche Lobe Overflow* — one neighbor turns out to have a close companion, with gas streaming between them, denser with each level. Once Binary Partner is owned, a second stream runs between it and the sun.
- *Brown Dwarf* — one dim red ember per level, the first beside the sun.
- *Wolf-Rayet Star* — one star per level turns hotter and larger, then throws out great plumes of its own wind; the first is just above the sun.
- *Binary Partner* — a second star beside the sun.
- *Peculiar Velocity* — the sun leaves a streak of its own, along its own motion.
- *Open Cluster* — some dozens of young blue-white stars coming out one by one, with a little blue cloud among them.
- *Moving Group* — the streaks of seven stars turn to one common way and grow longer. Wherever the camera is, that way is never seen end on. (A real star's motion does not change. But if the seven had gone the same way from the start, the purchase would show nothing.)

Nothing pops in. What is bought arrives over two to four seconds: streaks grow out of their stars, the bubble opens around the sun, the partner star swells from a point, brown dwarfs come out of the dark, gas streams brighten.

### Tier 3 — Dwarf Spheroidal
**Scene:** A diffuse, gas-poor swarm of old, metal-poor Population II stars — warm reds and ambers, no nebula glow (an ancient population), low surface brightness. The cloud is **pressure-supported, not rotating**: it does not spin like a disc or galaxy, it is *held*, breathing almost imperceptibly. At this scale the structure IS the player (the T3 "embedding" tier-up line — *the stars we can count are the small part; the rest holds*). The dark-matter well sits at the origin; the visible swarm is the small luminous part of a much larger inferred mass.

**Tap reactivity:** Clear blue motes start under the finger and fall into the cloud's gravitational center, the dark-matter well at the origin, each ending in a small flash. They are blue because a gold one would be lost among the old stars. The light is the falling matter's; the dark mass itself never brightens. Quiet, but plain to see from the first tap.

What is touched answers, mostly with light and hardly with movement (owner, 2026-12-24: the cloud must not warp under a tap):
- *The old stars* — those near the finger light up and lean toward it just a little, swing back and settle, each in its own time, as stars held by gravity alone would. However fast the taps, the cloud keeps its shape. The neighbors of T2, among them now, go with them.
- *An RR Lyrae star* — it pulses at once, higher than by itself, with its fast rise and slow fall, and the stars around it light up.
- *Sculptor or Draco* — the dwarf brightens, is drawn out a little toward the well and away from it by the tides, and loses a few stars to us. Draco's own arcs of bent light widen with it.
- *Either stream* — a ripple of blue light runs off along it both ways and draws it aside a little as it passes, and motes run with that before they fall in. Real streams carry kinks like this, probably where a dark clump has passed close by. A stream behind the cloud can be touched too, except where the bright core drowns it.
- *Subhalo's arcs* — they bulge outward a little where they were touched, gather more of the light behind them and spring back, as a lensed arc does beside a dark clump. That is how real subhalos are found. The clump is never drawn. The arcs also gain a little from every mote that reaches the well.
- *Nothing in particular* — the motes alone.

What strengthens a tap shows in it: each level of RR Lyrae adds motes and lengthens the trails behind them, and gives their light the variables' own beat, a fast rise and a slow fall about once a second; Orphan Stream sends them down one path, as one thin stream that goes past the well once, turns back and ends in it, except from a stream or the arcs, along which they run both ways first. The faster the taps, the fewer motes each one gets, so that all of them reach the well and the crowded center stays a crowd of stars. A tap's mass is the same whatever it touches.

**Dark matter in this tier:** the visible cloud thickens with the **luminous old population (Population II) only.** Buying **Subhalo** never adds stars; it shows only as bent light. That makes the thought of the tier literal: the stars one can count stay the small part.

**What each upgrade does:**
- *Population II* — more of the old stars.
- *RR Lyrae* — pulsating stars in the cloud, more with each level.
- *Velocity Dispersion* — short, soft streaks in the stars' own light, pointing every way: fourteen stars per level, seventy in the end.
- *Subhalo* — thin grey arcs of bent light around the cloud. One, at the lower left, can be found from the first level on by whoever looks. Each level lights the arcs up for a moment, leads them farther around, and draws out a few more far-off stars along the ring. They never close to a circle: that would be a thing.
- *Orphan Stream* and *Sagittarius Stream* — cold streams of stars as long thin arcs. Sagittarius is the grand one that wraps around, and it opens the way to T4.
- *Sculptor Dwarf* and *Draco Dwarf* — two small galaxies beside the cloud. Draco is mostly dark matter: a sparse scatter of stars with arcs of its own, fainter than ours at the first level.

### How one tier becomes the next
Every tier-up is one idea: the camera pulls back until everything the player built is a small part of something larger. It is one camera moving through one space, never two pictures dissolved into each other. The old scene really sits inside the new one, at a fixed place, size and angle, and whatever the player owned there is still there afterwards:

- **T1→T2:** the whole solar system, planets, belts, comet and all, ends up small beside its neighbors. It is the same thing drawn in both tiers, so the planets are on the same orbits before and after. The neighbors begin as points in T1's sky. Every star is drawn larger than true scale from out here (from far away a star is its glare), so the sun shrinks less than its planets do.
- **T2→T3:** the player's sun, its neighbors, and (if owned) its partner star and the open cluster with its blue cloud end up among the dwarf's old stars, off to one side.
- **T3→T4:** the dwarf, with its streams and companions, becomes a knot of old amber stars just above the arm.
- **T4→T5:** the arm *is* one of the galaxy's two arms, on the same curve, with its pink regions in the same places. The globular cluster and Sagittarius B2 stay where they were, small. The second arm fills in across the disc. The bright point of the Active Nucleus shines on in T5 until Sagittarius A* is bought. Nothing extra is drawn that would have to fade out, and the camera stays above the disc throughout.

Each move takes 9 seconds. Nothing cuts, snaps, flares or bursts outward. With less movement set, a tier-up goes dark for a moment and comes back in the new place, two seconds in all.

### Tier 4 — Galactic Arm
*(As built. The owner has decided that T4 stays as it is.)*

**Scene:** One stretch of one spiral arm, seen from just above it: a river of young blue-white stars, split lengthwise by a dark dust lane and beaded with pink star-forming regions, curving away around a quiet amber center in the upper left corner. Between the arm and the center lies the old disc, dim and threaded with trailing dust, never black. Only this one arm is ever drawn, and no bar; the whole galaxy is T5's reveal. The second arm would start in front of the center and curl around its left and far sides, so the frame stops short of both: seen from here it would really be there, and an empty place where it belongs reads as a mistake (owner, 2026-12-23). Where T3 was round, warm and still, T4 has direction. The camera sways a few degrees and never orbits, because the picture only works from this side.

**The physics it follows:** a trailing arm inside corotation, wound the same way as the T5 galaxy. Across it from the inner edge: dust, then pink, then blue. Stars pass through the arm; the arm is a pattern, not a thing. Nebulae, clusters and clouds are far larger than life so they can be seen.

**What each upgrade does:**
- *Dust Lane Density* — the broken dark thread becomes a continuous river with feathers.
- *HII Region* — 8 pink regions become 40, with more blue clusters around them.
- *Proper Motion* — stars leave short streaks along their true paths, brightest as a wave passes; taps carry further.
- *Spiral Density Wave* — broad crests run inward along the arm on their own: dust darkens, then pink, then blue.
- *High-Velocity Cloud* — one faint cloud per level over the dark side, each letting gas fall onto the arm on its own clock.
- *Galactic Bulge* — seven states matching its seven lines: gas falls in, young stars, crowding, orbits tangle, blue turns gold, deeper amber, still.
- *Sagittarius B2* — a dark cloud with fires inside, against the bulge.
- *Globular Cluster* — a tight old ball of stars above the disc.
- *Active Nucleus* — one steady point of warm white light, the only thing at the center allowed to glare. Seconds later its light crosses Sagittarius B2.

**Tap reactivity:** Motes burst out from under the finger, are drawn into the arm and run along it both ways, while a brightening travels ahead of them, gentler as the arm fills so its colors survive. The arm draws in across its width, too little to notice by itself. Bigger and more diffuse than in T1 to T3: everything around the finger answers, not one body. *(The arm's curve never tightens: that is the thing real spiral arms do not do.)*

What is touched answers with light, and hardly with movement: nothing is pulled out of its shape, and nothing races (owner, 2026-12-24):
- *A pink region* — it deepens in color, a blue-white star lights in it, and a ragged shell of glowing gas slowly spreads from there, as real ones do around a new hot star. Both fade back over a few seconds.
- *The dust lane* — it darkens, a little narrower, and a few new stars light along it: red at first, the way dust reddens them, then blue-white.
- *Anywhere else on the arm* — the wave and the motes alone.
- *The old disc* — a soft swell of light in its gas and stars, which the disc's turning draws out into a short trailing arc, the way spiral arms begin; it never winds into a whole spiral, which is T5's to show. The arm ripples when the motes reach it.
- *The center* — it swells with light, its stars go round a little faster for a moment, and the motes circle with them.
- *Sagittarius B2* — it flickers from inside, and new stars leave it to go round the center.
- *The Globular Cluster* — light runs outward from its core, and a few of its stars escape toward the arm, as they do from real ones.
- *The Active Nucleus* — gas falls in, and a front of light goes out through the disc. The high-velocity clouds and Sagittarius B2 light up as it passes them. This is real too: Sagittarius B2 still reflects an old flare from the center in X-rays, and gas far outside the disc glows from one.
- *A High-Velocity Cloud* — it glows, and lets gas fall onto the arm at once.
- *The dwarf we were* — it brightens, and some of its old stars are drawn off into the arm.

What strengthens a tap shows in it: Proper Motion adds motes and, with each level, lengthens the trails behind them and carries them farther along the arm, in keeping with the streaks it draws; Sagittarius B2 turns those drawn in from the arm, its dust, its nebulae, the disc and Sagittarius B2 itself from gold to the deep pink of newborn stars' gas, and each of these ends as a blue-white star; old stars stay old. Fast tapping shares out the light, so it never burns the picture out or fogs the dark disc. A tap's mass is the same whatever it touches.

### Tier 5 — Galaxy
*(As built on 2026-12-24. The owner has not played it with everything in it yet.)*

**Scene:** The whole galaxy from outside, three-quarters from above, slowly turning: a glowing disc, pale toward the center and blue toward the rim, with two main arms, dark dust along their inner edges, pink star-forming regions, blue knots on the outer edges, and two faint broken arms between them. This is a moment that should make players *stop and look*. They have been inside one arm; suddenly they are outside a galaxy, and that arm is one of its two.

**Calm on purpose.** T5 keeps its pale gold, its soft blue and its wide black sky even when everything is bought. The disc stays the picture: what lies over it is fine and thin, and what stands around it is far thinner than it is. The gas beyond the stars, the Fermi Bubbles and the Hot Coronal Halo shine only in light no eye can see, so they are pale: the gas in the disc's own blue, the bubbles grey with a breath of violet, the hot halo grey with a breath of blue. Any stronger color turns neon at so little light. Amber outside the disc means old: the stars of the halo and the small galaxies.

**Its light with everything bought.** About a third of T4's, and more than half of the picture is still nearly black; in T4 hardly any of it is. The limits: a mean brightness of 29 of 255 on a wide window and 24 on a phone, and 0.3 percent of the picture near white. Measured: 25 to 27, 22 to 24, and 0.1 to 0.3 percent. A new thing in T5 has to fit under them. Only the dev panel's *Finish this tier*, which lets everything arrive at once, is too bright for some seconds.

**Its sky** is black and always the same. Other galaxies are what T6 is there to show, so here there are at first only three faint smudges: the small galaxies Leo I, Leo A and Sextans, in their true directions, drawn larger than life. Leo A and Sextans stand at their true distances. Leo I is drawn nearer than it is, because it comes nearer to being seen with the last level of Satellite Galaxies and has to stay in the window for that. Andromeda, Triangulum and the two Magellanic Clouds are not in the picture. T5 looks at our galaxy from the south, and they are on that side too. They come in T6 (the owner, 2026-12-24).

**The physics it follows** (checked against measurements of real barred spirals, 26 sources; the facts behind each upgrade: [science-glossary.md](science-glossary.md), T5):
- The gaps between the arms are about a third as bright as the arms, not black. The arms hold only about a fifth of a galaxy's light; the rest is disc, bulge and bar.
- The player's arm keeps T4's curve exactly (20 degrees, typical of galaxies of this type). The far arm winds differently and ends sooner: in real pairs the two never match.
- Arms leave the ends of the bar and dissolve outward; they do not start or stop.
- **No jets.** Sagittarius A* has no confirmed jet.
- **The black hole cannot be seen from here.** Its disc and shadow are millions of times too small, so only the stars around it show that it is there.

**What each upgrade does:**
- *Before anything is bought* — a complete unbarred spiral, as about a quarter of real ones are. Its round bulge is the one built in T4, and both arms wind on into it.
- *Galactic Rotation* — the turning becomes visible. Soft trails lie along the stars' circles, each as long as the way a star has gone in the last eleven seconds, in muted blue and pale gold. Most are hardly there; together they comb the disc the way it turns. All are equally long, because nearly everything in the disc moves at the same speed. Inside the ends of the bar there are none: stars there do not go in circles. 26 clear ones come with the first level, 386 are there in the end, and nothing ever goes faster.
- *Stellar Halo* — old stars around the disc, pale gold to dull red, few of them clear. They stand in a wide cloud that leans against the disc, and the disc turns inside it. Each star goes a long, narrow way of its own, slowest far out, and the cloud stays as it is. The first level brings the cloud. Every other level brings one group more, in some of the early ones two: a long thin stream, a piece of a shell, or a wide loose cloud, as the stars of small galaxies that fell in still stand together. In a stream they run along it, in a shell they come out as far as its edge, turn and fall back, in a loose cloud they go round each other.
- *Galactic Coupling* — the arms go on beyond their stars, as pale, cloudy, torn gas. That is hydrogen, which reaches about twice as far as the stars. The first level carries the two main arms out, every other level carries one of the four arms a piece farther. Far out the gas bends out of the plane of the disc, one way on one side and, less, the other way on the far side, as the real one does. The galaxy simply looks larger. What it does to a tap is described below.
- *Galactic Fountain* — gas rises from the pink regions, pink at the foot, parts into threads, turns pale and blue-grey, and gives out torn before it is all the way down, farther out along the arm. The first level brings four large ones, far apart, every other level one more, 23 in the end. The gas takes about a minute for the way, a hundred million years in truth.
- *Satellite Galaxies* — one real small galaxy with each level, the nearest first: the Sagittarius Dwarf, long and ragged, which is being pulled apart now and stands before the disc; Ursa Minor, the longest of the others; Carina, paler; Canes Venatici I, wide and thin; Leo I, round and dense, where the faint smudge was. Each is a soft glow with a grain of fine stars, no two alike, and comes within five seconds. Its stars swarm, each its own way round the middle; one sees it only after looking for some seconds. The Sagittarius Dwarf loses stars at both ends: they go out along its tails, in about 200 seconds.
- *Bar Structure* — over ten seconds the bulge's own stars draw out into a bar, its two dust lanes straighten and run on into the arms, and then a small ring of new stars lights at the center, fed by the bar.
- *Sagittarius A** — the bright point of the Active Nucleus goes quiet over about six seconds. What is left is a handful of stars circling a point where nothing can be seen, fastest when closest: how the real one was found. They are drawn far larger than life.
- *Fermi Bubbles* — two pale clouds rise from the center in nine seconds, one above the disc and one below it, which shines through from behind. They are narrow and brightest where they leave the center and open upward in torn streams, without an outline and without a jet. While they rise one sees clearly that they are two. Afterwards the upper one is a violet haze, and the lower one can hardly be told from the disc. The finer clouds in them go on rising, from the center to the top in about a hundred seconds; their shape, their large clouds and the streams at their foot stay.
- *Hot Coronal Halo* — a very thin, uneven glow spreads outward from the disc in ten seconds, its front a little brighter. What stays is hardly to be seen. It is the quietest purchase of the tier.
- *Dark Matter Halo* — from the disc outward to the edge of the window, 96 small pale galaxies come up within eleven seconds, all of them far behind ours, each first a faint round spot and then drawn out a little along a circle around our middle. Six long arcs stand close to the disc. None is in front of it.

**With more levels.** Every level brings a piece of its own, more of them early. What is new has more light for some seconds than it will keep. With each new level of Galactic Rotation, Stellar Halo and Galactic Fountain, all of their older pieces brighten for some seconds too, so that also a late level is seen on a phone. Once settled a single late level changes almost nothing; one notices the sum. Of many levels bought in a hurry each has less extra light, and nothing flickers.

**What moves in it.** The disc turns once in 157 seconds, with its arms, dust and pink regions. The trails of Galactic Rotation, the fountains, the hot halo and the stars around Sagittarius A* moved from the start. The halo, the small galaxies and the Fermi Bubbles do since 2026-12-27, when the owner asked what else in T5 could. T5 stays calm: its light is what it was, and every group of stars keeps its place.
- *The pace:* a second stands for 1.45 million years. The small galaxies go at it. The halo goes at about a third of it, its streams slower still, because fourteen hundred small lights at full pace would swarm like flies. The gas in the bubbles would be at the top in 7 to 20 seconds, and that would be a jet.
- *Left still, on purpose:* the ring of new stars can hardly be seen beside the circling ones, Sagittarius B2 and the stars inside the globular cluster are too small, the grain of the bulge would only sparkle, and the bent galaxies are far behind. The gas beyond the stars turns with the disc, and that is enough. The disc's own old stars do not overtake its arms as those of Andromeda do: to show that is what Galactic Rotation is for.

**Where the picture is not exact.**
- The small galaxies are drawn nearer than they are, or they would stand outside the window for part or all of the time. In kiloparsecs from our center: the Sagittarius Dwarf 12 instead of 19, Ursa Minor 12 instead of 72, Carina 12 instead of 105, Canes Venatici I 13 instead of 211, Leo I 114 instead of 262. Direction, shape and order are true. This is an exception to the rule that nothing is put where it is not. The owner allowed it on 2026-12-24.
- The far galaxies behind the dark halo are drawn out far more than they really are. From where T5 looks, by a rough reckoning of our own, one could not see it at all. So no text says how much.
- The Fermi Bubbles are drawn about 32,000 light-years high; their card says about twenty-five thousand. Both values are in use.

**The flight to the center** (`game/src/scene/flight`; tried and kept by the owner on 2026-12-24, as long as it does not stay the only moment of its kind). M87*, the great blazing one, is meant for T7, and the way back after the end (§9) is the third move of this kind. The moment Sagittarius A* is bought, the view goes in to it, once: 13 seconds in, 5 there, 9 back. The galaxy grows, the bar and its dust slide past, the light of the middle dims evenly to a warm fog in which more and more stars come up, the circling ones come near and pass on all sides, and only then the middle turns out to be dark. The view drifts on slowly while it is there, so that the stars behind glide round the dark. Then it goes back out the same way. What was bought around the disc and over it is gone while the view is near, and comes back on the way out.
- *The pace.* The way in makes everything about a thousand times larger, so what one feels is how many times larger the picture gets in a second. The owner found 5 seconds much too fast (35 times in a second at the fastest) and 10 still fast (6 times). Now it is even: it lifts off softly, the picture doubles every second, a little less while the circling stars pass, since they are near and cross the picture faster than it grows, and the last three and a half seconds settle. On the way back it never gets more than three times smaller in a second. In every second something opens or comes toward the eye.
- *What is seen there* is Sagittarius A* as it is now, quiet and dim: thin gas in an uneven ring, brighter where it comes toward the eye, and the stars behind it bent around the dark. Light runs as it does past a hole that does not turn. No blazing disc, no jet. Sizes are false, as everywhere: the hole is far too large for its distance from the stars, which also makes the way shorter. So is the pace: gas so near takes half an hour or more to go round, here half a minute. The colors are false, too, and it is not the view from Earth, from where the gas is seen to go round the other way.
- *Nothing competes with it.* The menu steps aside, the rest of the screen dims, and the only words are its line: beside the dark at about a third of the height, or above it on a phone. It begins while the view still settles, once the ring stands there, is whole for about four seconds, and is gone before the light comes back. No bright star passes behind it. The first flight begins so that the circling ones are out of the picture by then, and on a phone those beyond the hole glide up and down its sides. If the line can no longer be read before the view leaves, because Settings was open or the page was hidden, it is spoken in T5. Menu and numbers are back as soon as the whole galaxy is in view again, while the view still settles. When the menu is back, it sells nothing to someone who is still tapping.
- *Later* a tap on the center goes there again, if it is one alone: people tap there for mass, too. A tap cuts it short: the view turns round at once and softly, and the galaxy is back within five seconds, sooner if it had not come far. The first time cannot be cut short. Nothing in the game says that one can go there again. Loading a save plays nothing, with one exception: if the game was closed during the first flight, before its line could be read, that flight begins again on return, and Sagittarius A* comes as if just bought (the owner's wish, 2026-12-24). After it was cut off three times it does not begin by itself any more (the owner's decision, 2026-12-27). Then T5 is simply there with Sagittarius A* in it, and the line comes there like any other, until it could be read once. A tap on the center still goes there, and if the line is still owed, it is spoken there. Whoever leaves before the third second of the flight, when one can first see it move (with less movement about the first), has not used up a try. A flight that began with a tap never counts as one.
- *With less movement set* nothing flies: the one picture gives way to the other, and back. Chosen on the way, it ends the flight at once.

**Tap reactivity** (*Bind*): What is touched lights up within a tenth of a second, in its own color, and what is dark stays dark. At the same moment a handful of motes comes out from under the finger. They rise out of the disc, hang for a moment, drifting on a little, and fall back into it, faster and faster, and land one by one between about two and four seconds after the tap, each in a small flash that leaves a new star for a second or two. Their tails are short while they are thrown and grow as they fall: with long ones a handful looked like a firework. None ever stands still in the air. The handful is as large as the hand, not as the galaxy: they hang about 75 to 100 points from the finger on a phone, and land beside it, not under it, and in the window. They are small: on a phone their soft heads are four to nine points across. Nothing in the disc turns faster, and nothing is pulled out of shape. (The owner, 2026-12-26: the wave of light that ran through the whole disc before was too big, and nothing in it could be felt. With sliders they then found how large the motes are, how far they fly and how long: 2026-12-30.)

What is touched answers:
- *An arm* — its blue light, for a stretch along it. The motes slide into the arm to both sides, more of them outward, and lie there like beads.
- *A pink region* — it deepens, and the motes go up steeply and come down farther out, a small fountain.
- *The dust lane* — it darkens. Dark red motes fall in from around the finger, and where they land along the lane new stars light, red at first, then blue-white.
- *The disc between the arms* — a soft swell. The motes drift the way the disc turns and sink back without leaving a star. Where one of the two broken arms runs, it answers as an arm.
- *The bar* — it lights softly where it is touched, and the motes slide down its dust lane to the center. The small ring of new stars there lights up as they arrive. Before the bar is bought, the round bulge answers as the center.
- *The center* — the circling stars brighten, or the point of the Active Nucleus while it still shines. Amber motes fall toward it from around; once Sagittarius A* is owned they go out before they are there. Then a single tap also starts the flight.
- *Sagittarius B2* — it flickers, and its motes end as new stars.
- *The Globular Cluster, the dwarf we were, a small galaxy* — it swells, and some of its stars swing out, circle on a little and fall back in. The Sagittarius Dwarf loses them at both ends, as it really does.
- *A Fermi Bubble* — it brightens, and thin gas rises in it from above the finger, opens like the bubble itself and is gone.
- *The black sky* — pale motes hang in the dark for a moment and fall to the nearest part of the disc, which they reach after two and a half to five and a half seconds. Nothing in the disc lights before that. If the dark halo is owned, the bent galaxy nearest to the finger brightens.

Gas ends in a flash and a star. Old stars collide with nothing: they go out among the others.

What strengthens a tap shows in it. More levels of Galactic Coupling bring more motes, 10 without it and 15 from level 15 on, with longer tails, and carry them farther along the arm; half of that is there after three levels. Sagittarius B2 turns them from ember to the pink of newborn stars, as in T4. With the Hot Coronal Halo three more come out of nothing above the finger, over arms, regions, dust and disc, and rain down with the others: more comes back than went up. A tap's mass is the same whatever it touches.

The faster the taps, the fewer motes each one gets: with everything bought 18 at one tap a second, 9 at two, 3 or 4 at five, and never fewer than 3 from real fingers. Nothing is thrown farther by it, and none is cut off. Flying motes, flashes and stars each share one amount of light. T5 stays calm: a single tap changed at most about six percent of the picture, even faintly, when the motes were larger, and now about half as much. With less movement set no mote flies: the place lights up, the handful comes up softly around the finger, stands there for half a second and goes out, and then the stars come up where the motes would have landed.

### Tier 6 — Local Group *(the high point; gets the most work)*
*Built, and open in normal play since 2026-12-30. Why it is as it is, how bright and how colorful it was measured to be, and what every level brings: [the plan for T6](t6-design-plan.md), §2 to §5.*

**Scene:** two places for the eye, days in each. *Beside Andromeda:* it fills about half the window, a cream-white heart in dusty gold, dark lanes, and one ring of blue-white star clouds with pink in it. Ours is small and whole across from it, just as the player left it in T5, and Triangulum stands pale in the corner. *Between the others,* once Andromeda is bought: Andromeda on one side, Triangulum on the other, ours between them, and four galaxies that are not ours far behind. At rest the view swings a little about Andromeda, so slowly that one hardly notices.

**What moves.** Every galaxy turns where it stands, and stars and gas flow (since 2026-12-27; the owner had missed it). It is slow and always there. The pace is one for all but ours: a second stands for 2.03 million years, and nothing goes faster than in truth. That is 1.4 times the pace of T5; the owner tried it out and chose it (2026-12-30). Ours goes on as it did in T5, so against the others it turns too slowly, at five sevenths of the pace. The whole list is in [the plan](t6-design-plan.md), §2.
- *The discs* turn in their true sense: Andromeda once in 202 seconds, Triangulum in 135, the Large Cloud in 164. The Small Cloud does not turn. Arms, dust and pink regions keep together, and the old stars run ahead of them inside and fall behind outside. That is what makes a disc look alive and not like a turning plate. On a window of 1920 px Andromeda's rim goes about 24 px a second.
- *The golden streams* flow, the largest in to Andromeda. The gas of the Magellanic Stream runs along its strands, the clouds of hydrogen churn, and the thin gas drifts too slowly for the eye.
- *NGC 604 and the Tarantula* open outward in threads that curl, slowed to about 40 seconds, or they would boil. The stars of the small galaxies swarm. Of the four far galaxies Messier 83 and Circinus turn.
- *They keep their places.* Andromeda would be 18 percent nearer after ten minutes at this pace, and T6 gives no hint of what becomes of the two. Every visit begins as all of it stands in our sky today.
- *No twinkling.* The small stars are drawn so that they keep nearly the same light while they cross from pixel to pixel. In Andromeda's gold that has helped least.

**What one buys** opens out of what stood there pale, or comes where nothing was: torn clouds of hydrogen, thin gas in a very dark blue, single stars that flare up in Andromeda, the two Clouds, eight small galaxies, the strands of the Magellanic Stream; after the crossing Triangulum in blue and pink, its great cloud NGC 604, nine golden streams of single stars, and the four far galaxies. Triangulum opens from the middle outward. When it is nearly open every other galaxy sends it a mote.

**Tap reactivity** (*Gather*): the touched place lights up, and a handful of motes rises from it and falls back, as in T5: 11 of them, a little larger than there and thrown a little farther, about 120 points from the finger on a phone. They land between about two and three seconds after the tap. Meanwhile the others answer. One galaxy after another, the nearest first, lets a mote go in its own color, and it falls to where one tapped: gold from Andromeda and the old small ones, blue-white from ours, blue from Triangulum, pink-white from the Large Cloud. What was not bought yet, here or in T5, answers, too, in pale light. (The faint small galaxies that no card opens send old stars, as all small ones do.) Each level of Local Group Coupling lets one more answer, with the ninth all of them do. They land one by one, between one and four seconds after the tap, however large the window, in a ring around the finger, or in the middle of a small galaxy, and their stars keep the color of their home, so one can count who has answered. After the crossing the three great ones send two each, in file, and the touched place shines again softly: first after about a second, or if the faint wave (below) reaches no other galaxy, at once, together with the first light; and then as they arrive. The discs turn meanwhile and carry along what will land in them.

In Andromeda's gold the gas falls onto one star beside the finger until it flares as a nova. In the dark the thin gas draws together into one drop beside the finger, and the drop falls to the nearest great galaxy. The drops of quick taps are smaller, and each forms and lands at a place of its own. The four far galaxies brighten, but nothing comes from them: they are not ours. What is bought is greeted in the same way: every other galaxy sends it one mote. What each touched thing does is in [the plan](t6-design-plan.md), §5.

With the answers a faint wave of light leaves the touched place. It runs a tenth as far as the one there was before the motes and is three tenths as bright (the owner's choice, 2026-12-30): only a little way through its galaxy and into the dark beside it, where the gas shines a little as it passes, and is over within a second. What it reaches there answers: a small galaxy close by shines a little, and through a great one whose rim is close by a fainter wave runs once. No light runs through all of the picture, and no great galaxy lights up as a whole; where its mote sets out its rim shines a little. The others answer at most once a second, just as the bonus for the hand counts once a second. With less movement set the place and the galaxies that answer light up, the handful comes up around the finger and goes out again, and then the new stars come up.

**The two moves** (`game/src/scene/moves`), the longest of the game. What happens at which second is in §4 of the plan. The dev panel starts both at any time and can change how long they take.

- *The arrival from T5, 46 seconds.* It sets out from where T5 is seen from at that moment, and no picture gives way to another: our galaxy goes on turning as it did and shrinks, with everything the player has built. If the game was closed before the line could be read, the next visit comes out of the dark at second 10, where ours hangs alone in the black. After it was cut off three times it is not played again: from the first picture on the view rests beside Andromeda, the progress line is short, and the line comes there, in its two breaths, until it could be read once.
- *The crossing past Andromeda, 24 seconds,* the moment it is bought. The view stays beyond it. If the game was closed before its line could be read, it begins again on the next visit, after a second and a half beside Andromeda. After it was cut off three times it is not played again: from the first picture on the view rests on the other side, and the line comes there, in the same place, until it could be read once.
- Whoever leaves in the first three seconds of either, before one can see that something moves, has not used up a try. With less movement set it counts as soon as the picture has changed. A page that was only hidden goes on with the same try.
- Nothing answers a tap on the way, though it gives its mass, and neither move can be cut short. While Settings is open it stands still. A phone can be turned meanwhile: the way goes on in the new shape. A slow device takes longer, and nothing is left out.
- *With less movement set* they are three still pictures and two (§12). Chosen on the way, it leaves out the rest.

### Tiers 7 to 10

Their pictures, the ways into them, and what goes dark in each: [plan for T7 to T10](t7-to-t11-plan.md) §3 and §4. In short:

| Tier | What one sees |
|---|---|
| T7, Local Supercluster | Virgo, a swarm of gold; across from it two tiny spirals, Andromeda and us; pale mist, and far off a thin blue bow of light |
| T8, Cosmic Web | Fine lace, we a point in the middle. The voids are softly filled at first and turn black by what one buys |
| T9, Filament *(the title explains itself)* | Our own thread of orange lights. The view stands still, and space grows |
| T10, Causal Horizon | One round, deep red galaxy; around it four dim giants and five faint points in a row |

Into T7 and T8 the view goes outward, into T9 and T10 inward. How each is built comes here when it is.

*Raw material from the older notes:* wisps of gas hang between the groups of galaxies (T7); most of T8 is gaps rather than threads.

---

## 4. How Taps Answer

**With light, and hardly with movement, in every tier.** Things may stir a little and settle again. Each answer is something the real thing could do. What is touched answers, and the upgrades that strengthen a tap can be seen in it. The mass is the same wherever the tap lands, so nobody has to hunt for the best spot. The one exception is a group that is falling in, in T7 and T8 (below).

- Fast tapping moves nothing further than one tap does, and never turns the picture white or fogs the dark. Many taps at once share their light, and no answer is cut off.
- From T1 to T6 a tap throws a handful of motes, and one can follow a single one from the finger to where it lands. What is felt has to be seen beside the finger, which hides about 9 mm.
- No large part of the picture flashes more than three times a second, however fast someone taps. Measured at up to 40 taps a second, about 13 percent of the picture does so in T1, 2 in T2, 5 in T3, 11 in T4, and less than half of one in T5 and T6 (again on 2026-12-30), small spots where many motes land. The limit is 25. With less movement none does. When ten places in T5 or T6 are tapped at once, thirty times a second, no more of the picture turns white than 0.03 percent, and never more than 0.05 (2026-12-26).
- With less movement set, taps are answered with light alone: what was touched lights up, and no mote travels. In T5 and T6 the motes come up beside the finger, stand there and go out.

**The curve.** Taps grow until T6 and then weaken, until in T10 almost nothing happens. The game never says so; the player just feels it. What is measured is not how far a light reaches but **what arrives**. (Until December 2026 it was the reach of the light. The owner found waves through whole galaxies too big, and nothing in them one could feel. In T6 they kept a faint wave that runs a tenth as far.) T1 to T6 are built (§3). The rest follows the [plan for T7 to T10](t7-to-t11-plan.md) (§2, §3) and is described below:

| Tier | What arrives |
|---|---|
| 1–3 | A handful, all of it, in one body |
| 4 | A handful, all of it, along one arm |
| 5 | A handful, all over the disc, and a little more than went up |
| 6 | A handful, and one from every galaxy that answers |
| 7 | A handful, to the nearest places on all sides, and some of the mist with it. The less mist is left, the fewer |
| 8 | The same, until we realize. After that threads and knots still get theirs; in a void the tap leaves its small light, and nothing comes |
| 9 | They run along our thread and stop at the gap |
| 10 | One small light sets out. It is not seen to arrive, and nothing answers |

### On the way down

*The owner said yes to the idea on 2026-12-29. The mist and the groups of T8 are described as they were in the trial they played on 2026-12-30 (`game/src/trial/HOW.md`). What is said of T7, holding a thread, and the light sent outward are a proposal that has not been tried. The numbers behind it all: [gameplay-design.md](gameplay-design.md) §5.*

The hand loses what it can do, one thing after another. Each ends once, in full view, for a reason one sees in the picture. So it never feels as if the game had run out of things to do, and nothing on the screen speaks of it.

**Thinning the mist** (T7, and T8 until we realize)
- *At once:* a soft light under the finger.
- *Within three seconds:* up to eight motes leave the place on all sides, run to the nearest threads and land there with a glimmer. Some of the mist follows. They never come to the finger and do not all run to one thread, for matter leaves a void outward on every side. Where no thread can be seen yet, they go out softly at the end of their way.
- *After:* the place is thinner and stays so. The first tap is seen at once, each later one there takes less. On a phone a tap reaches about a fifth of the screen's width to each side, less and less toward the edge, and farther here and less far there. So it looks like torn mist and not like a round hole.
- *It never shines.* A tap brings no thread and no knot into the picture before it is bought. What belongs to a knot only pales.
- *Where nearly nothing is left:* one mote instead of eight. Light, tone and mass stay the same.
- **A purchase takes far more,** in one sweep of about five seconds across a whole void, and only purchases make black. Hands that tap much leave it little mist, so each level also shows something of its own.
- **The same for everybody in the end.** A tap only lets some matter fall sooner that would have fallen anyway. With the last purchase the rest goes, part into the threads, part thinned by growing space.

**A group that falls in** (T7, and T8 until we realize)
- Five to seven warm lights set out beside their thread, in the void or in the rest of the mist, and fall into its knot in about 40 seconds. They go a good way (in the trial between a third and a little over half as far as Shapley is from us), and are a little larger and about twice as bright as the large galaxies that run along the threads. On the thread itself only those found them who knew where to look. In T7 it is mostly a single galaxy with its small ones, or a loose handful, because few whole groups really arrive in that time.
- Nothing else travels as one body, and that is how one notices it. No sound, no glow, no word. A tap within 8 mm is enough, so most people will find it by accident.
- *Touched,* it brightens at once and is in the knot two seconds later. One hears it twice, at the touch and when it arrives, with a tone only groups have, and the knot glimmers. *Missed,* it arrives by itself. In truth it takes many hundred million years; the haste is ours, as with the snap.
- One at a time, only while somebody is there, the same ones for everybody.
- *The last one,* in T8, is farther out. As the streams come to rest it slows and stands. Touched, it brightens for a moment and stays where it is.
- In T9 only our own small galaxies still come home, some with each level of *Local Group*, two minutes on the way. Touched, they are there at once.

**Holding** (T8 after that, and T9)
- A finger rests on a thread. It brightens there at once, and in two seconds the light has spread to the next gap on each side. Motes run along it and stop at the gap.
- It is only light. It closes no gap and brings nothing nearer. When the stretch goes, it goes under the finger, too. The light there stays a second longer, alone.

**A light sent outward** (T10)
- A tap leaves a soft light under the finger and sends one small light from our galaxy toward the touched place, one a second at most. Toward a neighbor still in reach one can follow it for about four seconds, redder and fainter, each time a little longer. It is gone before it arrives, and nothing glimmers back. Toward a lost place, or into empty black, it is gone before half the way.
- Of what one sees, nine can be reached at first, four giants and five small galaxies in a row, after each loss one fewer. After the last thread nothing sets out. A tap on our own galaxy still lets a star shine.

With less movement set, no mote travels and no light sets out, and the mist grows thinner without moving. A group does not run then. It comes up half way to its knot, stands there as long as it would run, and goes out as the knot glimmers; touched, it does so at once.

**No touch holds the end back** ([plan](t7-to-t11-plan.md) §9).

---

## 5. The Word at the Finger

A small word says what the tap does. It appears at the finger, drifts up a little and fades.

| Tiers | Word |
|---|---|
| 1–3 | *Pull* |
| 4–5 | *Bind* |
| 6–7, and 8 while there is mist | *Gather* |
| 8 after that, and 9 | *Hold* |
| 10 | *Reach* |

**When it shows:** three times at the start of a visit, three times in a new tier, and once more after a minute without a tap. Otherwise light alone answers. A visit begins when the page opens or comes back after more than ten minutes, as for the narrator. There are never two words at once. A tap on one of the narrator's lines says no word; the next tap beside it does. Nor does a tap while the view is under way by itself (§6). A word seen thousands of times is no longer read; a rare one is noticed when it changes.

Nothing points out the change from one word to the next. *Hold* begins within T8, once there is nothing left to gather. The first time *Hold* appears under the finger, the player may pause. That pause is the descent introducing itself.

The word is small, serif and white, with the same dark glow as the narrator's lines (§7). On a touch screen it starts just above the fingertip, which would hide it. Where it would cross the Consolidate button or the long number, it starts just above them. With less movement set it fades without drifting.

There is no button for tapping. The whole picture is what one taps.

**One word per action, never shared.** *Consolidate* belongs to the tier-up button alone, in every tier. *Upgrades* is a small fixed label at the bottom edge that opens and closes the menu.

---

## 6. The Screen

The 3D scene fills the whole screen at all times. There is no frame around it. The cosmos is the interface.

### What is always there
A few quiet things lie over the scene:

- **The mass** — top left, with its unit. Below it stand two rates: M☉/s and M☉/tap (see below).
- **The progress line** — one thin line along the top edge, without a number (§11).
- **The long number** — in the opposite corner, small, without a name. Nothing points at it. Its name, *Causal Connections*, appears beside it at the first great loss.
- ***Upgrades*** — a small word at the bottom edge. A touch on it opens and closes the menu.
- **The settings wheel** — small, top right.

*Consolidate* joins them when the tier is ready. That is all: no second number, no sparks, no status bars, no notifications.

Text that stays on the screen is factual: no "we", no "you", no exclamation points. Nothing is there that does not work yet, and nothing one cannot understand: no unexplained short forms.

### How numbers are written
Three decimals under 1, two under 10, one under 1,000, then whole numbers with commas, and from a million on a word: *3.16 billion M☉*. No letters for thousands or millions, and no powers of ten. The mass and the rates keep their decimals, so that one sees them move. Costs drop what says nothing: *950*, *233 million*. Rates under 1 show three digits. While such a small rate rises and sinks with the taps, it keeps the decimals that it has at rest and that one tap is written with, so that it does not change its length at every step.

### The two rates
*246.97 million M☉/s · 577,209 M☉/tap*, in every tier. The first number is everything that comes by itself, and while somebody taps it rises by what their taps bring a second. The second is what one tap brings. That some upgrades tap by themselves is only a way of doing the sum. Nothing on the screen says so, and what those taps bring is in the first number.

The first number lives, like the meter for damage a second in other games:

- **It is what really comes in.** Every tap stands for the time since the one before it, and the pace of the hand is the average of that over the last three seconds, times what a tap is worth now. So a steady hand sees a number that stands still: at one tap a second it is what comes by itself and one tap more, from the first tap on. At five a second it rises for three seconds, and then only its last digits change now and then. Quicker taps count with what they really bring, which is less where a card makes only one tap a second stronger.
- **A finger is no clock.** The pace is rounded to a tenth of a tap and changes only when it is off by more than that, so small unevenness does not show. What only the hand gives goes to one tap a second, and one second without a tap is kept for a later one: so a hand that taps a little faster than once a second sees that part stand quite still.
- **It goes up at once and down softly.** When the next tap is overdue (after about 1.3 seconds at one tap a second) the number sinks for three seconds, softly at first and softly at the end, until it is back at what comes by itself. At the high point it comes down from nearly three times that, and a tap that is only a little late is hardly seen to be. It never shows less than what comes by itself, and no tap takes it down by a step one would notice.
- **A single tap** shows its whole worth for 1.3 seconds and then sinks. That is longer than it is worth, on purpose: otherwise the first tap could hardly be seen.
- **A purchase or a tier-up** changes the number at once, in one step. Whoever comes back to the page finds it at rest.
- **A little brighter** while it stands above what comes by itself (94 percent white instead of 78), and nothing else: no color, no arrow, no plus sign, no word. It changes at most ten times a second, and not at all while nobody taps.
- **Nothing beside it moves.** On a wide window the first number keeps the room of the widest it may be, so the second does not go to and fro. A new universe begins with *0.0000 M☉/s* and not with *0*, so that the first tap moves nothing. It is pushed aside once at most in a visit, and then keeps its new place: when quick taps give the first number more digits than one tap a second would. On a phone the two stand one under the other.

Three seconds count: the owner's choice (2026-12-27), between a number that jumps and one that lags behind.

### At rest
After half a minute without a touch, the mouse or a key, everything on the screen dims over four seconds to 14 percent, the long number too. If that number alone stayed bright, the game would point at it. When a tier is ready, *Consolidate* keeps its dark backing and only its letters and its border dim, to about 60 percent, so that it can be noticed. Any touch brings everything back at once and also does what it was meant to do. The one exception is *Consolidate*: it cannot be undone, and its note could not be read in the dark, so the touch that wakes the screen only wakes it. Nothing dims while the menu is open, or before the first tap of a new universe. The narrator's lines never dim.

### While the view is under way by itself
On the flight in T5 and on the two moves of T6 (the arrival, 46 seconds, and the crossing past Andromeda, 24) nothing competes with the picture. Everything on the screen dims to 14 percent within a second, *Consolidate* is gone, the open menu steps aside, and no word shows at the finger. Taps go on giving mass. Only the line that belongs to the move is spoken. A line that is on the screen as it begins makes way, and comes again afterwards if it could not be read.

Afterwards the menu is back as it was, and sells nothing to someone who is still tapping. The screen comes back at the end of the arrival, and after the crossing as soon as its line can have been read once. Neither of the two can be cut short. If the game is closed before the line could be read, the next visit begins the flight or the crossing again, and the arrival at second 10, where ours hangs alone in the black. After one of the three was cut off three times it does not begin by itself any more: the view rests, the screen is there, and the line is spoken there (§3). (An ordinary tier-up leaves the screen as it is.)

### The upgrade menu
- **Shape:** a low list on a phone, 30 percent of the height. In a window wider than high, a phone held sideways included, a column at the right, 300 to 380 px wide. It has no box and no edge: the dark behind the cards thins out into the sky.
- **On a phone the picture makes room.** It moves into the free part above the list within 0.7 seconds, and gets smaller only if what must stay in view would not fit. T4 keeps its upper left corner. In T6 our galaxy stays clear of the word *Upgrades*, on short phones too. What stands at the bottom edge of the screen moves up with it.
- **On a wide window nothing moves.** The picture goes on under the column, sharp, and is seen through it: the dark is next to nothing where the column begins and grows toward the right, to about 60 percent. It is pure black, so that nothing of it shows over a black sky. Every word has a soft dark of its own, so that it can be read over T4's arm with everything bought. A thing that stands behind the column when it is bought, or comes there as the view turns, stays where it is and shows through.
- **What the column would cover steps beside it:** the settings wheel and the long number. The progress line runs on across the whole window, and *Upgrades* and *Consolidate* stay in the middle. In a window so narrow that they would run into the column, under about 850 px, they go aside together, as far as they must. Under 1200 px the number stands above *Upgrades*, and on a phone held sideways under the wheel. On a small phone held sideways the mass and the rates are smaller, too.
- **Buying:** one tap, one level. No question first, no holding, no "buy many". What is bought appears at once in the scene, with its line, while the menu stays open.
- **The scene stays alive.** One can go on tapping it while the menu is open. Time does not pause for shopping.
- ***Upgrades* opens and closes it.** On a keyboard Escape closes it too. It never closes by itself; only a tier-up closes it, so that the camera move can be seen in the whole window. If it is opened again during the move, the picture of a phone makes room for it then too.
- **At its top** stands the name of the place, *Dwarf Spheroidal* for example, as one small, plain line that scrolls away with the cards. It stands nowhere else.
- **A card** shows four things: name, level and cost in one row, one factual sentence below. Where they do not fit, level and cost go under the name together. No advice, no calculations, no sorting. The order is the author's. Cards within reach have one quiet warm tone, the same for all.
- **Finished cards** shrink to one row, the name and *Owned* or *Maxed*, also where a long name leaves little room, and keep their place. They do so a moment after the last tap in the menu. While cards move, a tap counts only for a card that was under it before.
- **In T6 the list grows** in four steps ([gameplay-design.md](gameplay-design.md) §3). A new card fades in at its place, a moment after the last tap in the menu. If its name and price would be out of sight, the list slides just far enough to show them. (The owner said yes to the sliding on 2026-12-26.) With less movement nothing slides: what has moved comes up from dim where it is now, in half a second.
- Only the upgrades of the current tier are in it. What was not bought before a tier-up is gone for good.

### Something new within reach
When something the player has never bought can be bought, the thin line above *Upgrades* takes on the quiet warm tone of the cards. It does not blink, count or name anything. (In a new universe it breathes gently after a few taps, until the menu is opened for the first time.)

### Consolidate
The button appears when the progress line is full and there is a next tier. The game never moves on by itself.

Because the step cannot be undone, a hurried tap does not trigger it. The button takes no tap within half a second of another one, nor just after it has appeared or moved. Such a tap goes through to the scene and counts there.

In T1, where the button is met for the first time, one plain line stands under it as long as something there can still be bought: "What is not bought here stays behind." No later tier mentions it.

A tier-up is not a separate screen. It is the camera move of §3, and the arrival line appears *during* it. The progress line moves with it (§11). With it a passage out of one of the owner's pieces begins, and the music takes on the color of the new tier underneath; only for the arrival in T6 it sinks away, glass stands in for it, and the passage comes afterwards ([design notes](design-notes.md) §12).

### Beginning and coming back
- **A new universe** begins at the title screen. It appears only then, as long as nothing has happened yet. *Begin* starts, *Return* takes a save code, and the wheel opens the settings.
- **Coming back** leads straight into the game, without a menu in front of it and without a message about what was earned. The mass reads what it reads. The universe was always running, and the player simply enters it again. The narrator says one quiet line (still to be written).

A gate at every return ("Continue / Start over") was considered and rejected: it breaks the feeling that the universe simply went on, and it invites players to think in runs.

### Settings
The wheel opens them, a panel over the darkened scene. They hold only what works:

- **Sound:** a slider for the music and one for the taps, under one plain sentence: "The music comes and goes, with silence in between." Both begin at 60 percent, and all the way to the left is off. A change is heard at once. When the slider is let go one tap is heard, or a tone of the music if it was silent, and it goes on from there, so that nobody has to judge silence. Not in the two moves of T6, where the silence is meant. Both are kept on the device, not in the save.
- **Less movement:** off, on, or as the device says. It is kept on the device, not in the save.
- **Save code:** copy one, or use one. It is a text of about 1,000 to 1,500 characters that holds the whole universe, the lines still waiting included. It protects a universe, because some browsers delete the saved game of a page that was not opened for a week, and it carries one to another device. The time since it was made counts as time away, up to 30 days. A code that is cut, changed, or from another version is refused with a plain sentence that says so.
- **The universe put aside,** if there is one: bring it back.
- **Start over.**

A code and starting over put another universe in the place of this one. The game asks first. The button that says yes takes no tap for a second and a half after the question or after any other tap. The old universe is put aside, for one step back. Only one is kept: if another was put aside before, the question says that it is then gone for good.

Credits join when there are any. Finished universes are to be kept, without dates; that comes with the ending ([plan for T7 to T10](t7-to-t11-plan.md) §5).

### What is not on the screen
No achievements, no pop-up messages, no "new upgrade available", no badges, no daily rewards, no explanations on hover, no long introduction. The game trusts the player to find things. It does not nag.

---

## 7. Flavor Text Presentation (the most important visual system)

The flavor text is the narrator's voice rendered as light in the dark. It is not UI. It is part of the cosmos.

### Typography
- **Cormorant Garamond** for the narrator, the numbers and the names. The narrator is a witness, and witnesses use letterforms with history. **Inter** for factual text.
- **White**, the color of the brightest stars. The text is part of the cosmic light.
- **Size** varies by the kind of line (see the table below).

### Readable over any background
Not a stroke. Not a box. **A soft dark glow** beneath the text, inverted bloom. The text *displaces light* around itself. Over black sky the glow is hardly visible; it shows itself where the text lies over something bright. It is a tight shadow around the letters and a soft cloud along each row, without an edge. Every line must be readable over any background, also over the bright arm of T4 and the galaxy of T5: a contrast of at least 4.5 behind each word, and at least 3 against the brightest spots.

### How lines appear, stay and go
**Every line lights up in one soft wave from left to right,** row after row, about as fast as one reads (0.4 seconds, and 0.115 for each word). It must be one wave of light. Letter after letter would look like typing. With less movement set, the line fades in as a whole.

**A line can come in two breaths:** first one part, and later the rest in a wave of its own, under it and a little apart. It is one line in one place. The room for all of it is there from the start, so the first part does not move when the second comes, and all of it goes together. So far only the arrival in T6 has it: two sentences at second 11, while we are alone in the black, and "There is the other." at 22.4, when Andromeda stands whole. All of it goes from second 34 on. These are seconds of the move, not of the clock, so that line and picture stay together on a slow computer. Where the arrival is not played any more (§3, Tier 6), the line stands beside Andromeda on a wide window, smaller than on the way, and over its upper rim on an upright phone. The second part comes as soon as the first can have been read, and all of it goes as any other line does.

**Only the line about the first great loss is suddenly there, whole.** It is the narrator interrupting themselves, and it can only be noticed because every other line comes in the wave.

**A line stays long enough to be read twice:** half a second for each word, and at least eight seconds. There is no way to call it back.

**It goes more slowly than it came.** The text does not snap away; it *dissolves*, the same way the structures it describes dissolve. That takes four seconds, and the next line waits a little more than one.

**Lines stand still.** Only the small word at a tap drifts. A line moves only if the window changes or the menu opens or closes while it is there: on a phone with the picture, on a wide window only to get out of the way of the column and of what steps beside it. If something only just touches it, because the numbers at the top get larger as the column of a small phone closes, it goes up or down by those few points and not across the picture. If a phone is turned while a line is read, the picture is another one at once, and the line stands at its new place at once, too, without sliding there.

**Where a line stands** is worked out as it begins: beside its thing, and off the places the thing will come to in the next twelve seconds of the turning view. (For NGC 604, which goes round with Triangulum, it is twenty.) It keeps clear of the numbers, the menu and *Consolidate*, and of the bright middle of the picture if it can. In T2 it does not lie over our sun or its partner, because the dark behind the letters would put them out; in a window lower than about 800 pixels, with the list open, there is not always room for that. (There the line about the open cluster may be narrower and stand beside the sun.) If its thing is behind the column of upgrades, it stands as near as it can beside the column, never under it. A line about nothing in particular stands in the upper third. On a phone with the menu open there is little room; there a line can stand farther from its thing, or over the edge of a large one. In T6 a line keeps off our galaxy, which is so small that it would be gone, off the bright middles of the two others, and off the small galaxies that were bought. Where there is no room for all of that it lies over the disc of a large one: so it is on a phone held sideways with the column open. (Only on the smallest phones, 360 px wide and less, a long line can still reach over part of ours, and with the menu open the line about NGC 604 lies on the cloud about half of the time.) Beside the numbers at the top a line keeps 40 px away, or its rows would read on from them. The lines of the two moves in T6 have places made for them, because their pictures are always the same; that of the arrival only during the arrival itself.

### Kinds of lines

| Kind | Place | Size | How it goes |
|---|---|---|---|
| **Arrival in a tier** | Centered, high in the picture, in the sky above what it announces | Large (26pt); down to 18pt where the window is low | Slowly |
| **The line of the high point (T6)** | Across the dark, between ours below and Andromeda above | Largest in the game: 32pt, 26pt on windows under 1,100 px, and on an upright phone as large as the dark allows (18 to 26pt) | With the view, as it sets out again |
| **The crossing past Andromeda (T6)** | Beside our galaxy on a phone, in the dark under it on a wide window, clear of the column | Second largest: 26pt, down to 14pt on a small phone | Slowly; it stands longer than the screen is away |
| **Purchase line** | Beside what it speaks of, never covering it; if that has no place of its own, in the upper third | 16pt | Slowly |
| **Unprompted line, and the line on return** | Centered in the upper third | 16pt | Slowly |
| **The first great loss** | Center | Large (28pt) | Slowly; it is the only one that is there at once, whole |
| **Any other loss** | Where the lost thing was | Medium (18–22pt) | In place |
| **The last words** | Center | Medium-large (24pt) | Never (see §9) |

### Purchase lines

Every line written for a purchase gets its time on the screen once: at the first purchase of its upgrade, and for Galactic Bulge at each of its seven levels. More levels of the same upgrade do not speak again. There are no second versions of lines.

- **A line and its thing belong together.** The line comes when the thing it speaks of comes, also while the menu is open. (Magnetosphere's waits up to 30 seconds for the Earth to come into the picture.)
- **None is lost by accident.** Lines that are still waiting survive a tier-up and the closing of the game. One that was cut short before it could be read comes again, those of the flight in T5 and of the two moves of T6 also when the flight or the move itself is not played any more. Buying several levels of Galactic Bulge in a row lets all of them speak, one after another. One exception, which the owner allowed because it is very rare: the lines of T6's first five cards are true only until Andromeda is bought. One of them that short visits have cut off three times is not waited for any more, and if Andromeda is bought before its turn comes, it is not said. The line of the arrival is true only until then, too, and Andromeda's card always waits for it. Only after ten minutes in view does the card come all the same, and whoever then buys Andromeda without having read that line does not get it any more (allowed by the owner on 2026-12-27).
- **Order:** named things speak before upgrades with many levels. Galactic Bulge counts among the latter, or its seven lines would keep everything else waiting for two minutes. An arrival line does not wait; the line on the screen makes way for it.

### Named-connection breaks — text occupies the loss

When a named connection breaks, the flavor text appears *in the area where the now-lost structure used to be visible.* The text doesn't just announce the loss; it occupies the space the loss left behind. Then it fades — and that area of space remains empty.

This is one of the most important small touches in the entire game. It is the difference between *being told something is gone* and *seeing the gap where it was*.

### No log, no history (CD-4, load-bearing)

What the narrator says fades and is not stored. There is no way to scroll back. Some players will hate this. But it is the only behavior that fits the theme: what is gone cannot be called back, and a list of past lines would be a record of things that have left.

**The scene is the universe — it is not a log.** Things appear in it and leave it, and it keeps no notes on what it used to contain.

Two things stay:
- The last words (§9).
- The **list of what was lost**, after the end (§9). It is the only record in the game.

### Fewer kinds on the way down

Act 1 has the full range of lines: some large and centered, some beside a thing, some off to the side. In Act 2 the differences disappear one by one, and at the end there is one kind left: text that no longer fades.

### The thread about the oldest light

One or two quiet lines in every tier, all ten of them. They look and behave like any other unprompted line, so that nobody notices the thread at first. One recognizes them only by what they speak of. Those of T1 to T6 are in the game; the others come with their tiers.

---

## 8. When Nothing Happens

**At most one unprompted line per visit,** after a minute without a purchase, a tier-up or another line, once nobody has tapped for 20 seconds, and never the same line twice in one universe. It makes way for a purchase within half a second, and counts as heard only once it could be read; one that is cut short comes on another visit. A rare line is listened to, and the planned lines last for the whole game. A visit begins when the page opens or comes back after more than ten minutes. The thirty lines for T1 to T5 are in the game ([voice-samples.md](voice-samples.md)); each tier's come in their written order.

**Only to a present player.** The narrator never performs to an empty room. An unprompted line comes only if there was a touch in the last three minutes. If nobody is there, the lines wait.

**A hidden mercy:** whoever comes back after a long time is met by one of the *quieter* lines. The narrator does not greet a returning player with the worst news. The narrator waits. The game has room for two such lines, one after at least a minute away and one after half a day or more. They are not written yet, and until then nothing is said on return.

---

## 9. The Endgame Visual Landing

This is the single most important moment in the entire visual design, and it inverts every rule the game has established.

*The course of the end is the owner's decision of 2026-12-29; its times are in the [plan for T7 to T10](t7-to-t11-plan.md) §5 and come from playing it, not from a rule. The swap of what stays and what fades has been its core since May 2026.*

Throughout the game, **the universe has been (apparently) permanent and the text has been ephemeral.** Stars persist. Galaxies persist. Filaments persist. The text fades.

At the endgame, this relationship swaps.

### Sequence

1. **Alone.** A visit after the last purchase only five small galaxies in a row are left, the last thread. They go one by one, each with its glass tone, and the long number falls to zero. *The last bridge has fallen. Everything that exists now exists alone.*
2. **One red galaxy in the black,** for as long as one likes. Nothing has to be pressed.
3. **Home, on the next visit.** Mass, number and menu fade for good. The stars of the galaxy go out, the heavier first, its middle in seven steps, as it was built. The dead stars drift apart, and the view stays with one: the first sun, an ember.
4. Beside it the narrator speaks for the last time, in singular voice. The text lights up from left to right like every line, but far more slowly:

   > *I remain.*
   > *I do not know for whom I am still recording this.*
   > *If you are reading these words, then somewhere, against everything, a connection has held.*
   > *Goodnight.*

5. **The words stay.** For ten minutes the ember loses half its light again and again. It never reaches black. White serif, and one last light. The save remains. The player closes the tab when they are ready.

### What this does

- The relationship between matter and meaning swaps. The words outlast the stars.
- The universe goes quietly — not malicious, not violent. It just turns its lights off.
- The player has nothing to *do* meanwhile. They watch. This is the vigil the game has been preparing them for since the first quiet line.
- "Goodnight" is the narrator's act, not the universe's. The ember is still there.

Apart from the list of what was lost, these are the only words of the narrator that stay. A mercy. The universe takes everything else; it leaves the words. They are also the only place in the game where the narrator says "you".

### The way back, and the list of what was lost

**Decided:** during the game the view belongs to the game, and there is no way back. After the end the way back opens. It begins at the ember, with any touch or when the game is opened again, and leads out through every place, all of them dark. Every place really sits inside the next one, so the journey is the tier-ups once more. Each lost thing, and each thing bought once in T1 to T6, is a faint point where it stood. Touched, it shines once and says its line again. The way back ends at the ember, with *A new universe* under it.

**Decided earlier, and still valid:** after the end a list of everything that was lost appears (called the *Inventory* in older texts). It holds the twelve named losses, in their order, without filter or search. It stays for ever and can be opened again weeks or months later.

*Raw material for it, from May 2026:* a line that stands over it all, once: *"We name what we remember. Names are the smallest acts of holding."*

---

## 10. What Tiers Share

Every tier gets a scene of its own and is finished to the same standard before the next one begins. Tiers share only what really is the same thing: the sky, the lights of a tap, and each tier's place inside the next. T7 to T10 share one list of real places.

T6 gets the most work.

---

## 11. The Progress Line

One thin line along the top edge of the screen shows how far the player is on the way to the next tier. It has no number beside it. It fills only through the named upgrades that count for it.

### It never empties

At a tier-up the filled part shrinks to the left, and new room opens on the right. A new tier begins about a third full. It says the same as the camera: what was built becomes a small part of something larger, and it stays. An empty line would say that the past is gone.

The line shows everything built since T1 against everything needed for the next step. The needed amount grows by 2.5 per tier (1.0, 2.5, 6.25, 15.625 and so on), which gives:

| Tier begins at | |
|---|---|
| T1 | empty |
| T2 | 1.0 of 3.5, about 29 percent |
| T3 | 3.5 of 9.75, about 36 percent |
| T4 | 9.75 of 25.375, about 38 percent |
| later tiers | close to 40 percent |

There are no marks between tiers. That the part of T1 shrinks to almost nothing is right: it is small compared with what came after, but it is still there. A scale that gives every tier the same width would take away the feeling of growing room, which is the point of the line.

### At a tier-up

The line is full. The player presses *Consolidate*. During the camera move the filled part shrinks and the room opens, while the arrival line appears. The scene grows, the line grows, the narrator speaks: one breath. The line shrinks by the same factor every instant, like the camera's distance, and over the same nine seconds. On the long way from T5 to T6 it waits until the view goes on to Andromeda, and draws together with it, from second 32 to 46. With less movement set, it is right at once.

### After T6

The same movement, but it hesitates: slower, cooler, with less color from tier to tier. That is only noticed because it always moved the same way before. How exactly is settled as T7 to T10 are built, and also what the line does when the view goes inward, into T9 and into T10: there the old place does not become a small part of something larger. The line goes with the universe at the end, not with the words.

### Small cases

- **Galactic Bulge** and other upgrades built in steps add a little with each level.
- **The first great loss** does nothing to the line. The long number carries that moment.
- **Buying everything or only what is needed** makes no difference to the line.

### Why

The line does not know that it also describes the end. It never comments and never accuses. The same thing reads differently in Act 2 than in Act 1 because the *player* has changed.

---

## 12. Phones, and Less Movement

- **The upright phone comes first.** The picture uses the full height; text and buttons keep to the corners and the edges. A wide screen gets its own view where it needs one.
- **Every phone shows the same things.** If a phone is too slow, the picture becomes less sharp. Nothing is left out: in this game fewer stars means loss, and a slow phone must not say that by accident.
- **Buttons** are large enough for a thumb (44px or more).
- **The menu** opens with a touch on *Upgrades*. There is no swipe from the bottom edge; on most phones that leaves the app.

**Less movement.** If someone has set their device to show less movement, or chosen it in the settings, the game follows: the view stands still in every tier, a tier-up goes dark for a moment and comes back in the new place, the arrival in T6 is three still pictures and the crossing two, each giving way to the next through black in two seconds, new things fade in where they are, lines fade in as a whole, and taps are answered with light alone. The slow circling of the whole picture is what makes some people unwell. The galaxies themselves go on turning, from T4 to T6. What flows in and around them stands still in T5 and T6: trails, fountains, streams, the stars of the halo and of the small galaxies, gas. T2 is then seen from the side that shows the most of what can be bought.

---

## 13. Open Visual Questions

1. **How long the end takes.** The times in the plan are a first guess. The real ones come from playing it: long enough to feel deliberate, short enough that nobody thinks it is broken.
2. **The progress line on the way inward** (§11).
3. **Whether the last light keeps its light** while a finger rests on it. To be asked when the end is built ([plan for T7 to T10](t7-to-t11-plan.md) §9).
4. **The long number before its name.** Is it the same white as everything else, or slightly dimmer? Does it *look* different after its name has appeared?
5. **The transitions between the parts of T8.** The owner found the concept of the trial solid, and these still in need of work ([plan](t7-to-t11-plan.md) §8).

What else is still open is at the end of [open-points-t6-to-t11.md](open-points-t6-to-t11.md).

---

*Companions: [design notes](design-notes.md), [voice samples](voice-samples.md), [gameplay design](gameplay-design.md).*
