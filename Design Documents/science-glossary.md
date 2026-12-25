# Dark Filaments — Science Glossary

> Reference document for all locked science terms used in the game.
> Current scope: T1 to T5. T6 to T11 follow as they are built.

**Version 0.5 · 2026-12-24**

## Changelog

- **0.5 (current)** — 2026-12-24: T5: the tier, its ten upgrades and the small galaxies it shows, with the facts behind its lines, card texts and picture. The entries that pointed ahead to T5 are settled. Corrected: the mass and distance of Sagittarius A*, and the age and cause of the Fermi Bubbles, which are open.
- **0.4** — 2026-12-24: Subhalo's effect is part of the rates on the screen; dark matter shows only in the light it bends.
- **0.3** — 2026-05-14 T4 retune landing pass. **Sgr B2 corrected T5 → T4** at three sites: forward-pointer block (Sgr B2 entry removed from forward-pointers and promoted to a full T4 entry in the new T4 section body); cross-references block (chain re-ordered to chronological-by-tier: Sgr Stream T3 → Sgr B2 **T4** → Sgr A* T5); precision-risk #6 (T5 reference → T4 reference; retune landing date noted). **Active Nucleus entry added to T4 body** per science-director Phase 1 recommendation, with the "Active Nucleus" (design name) vs "Active Galactic Nucleus" (literal astronomical term) gloss. **T4 entities glossed** (Phase 1 scope): Galactic Arm (tier definition), Dust Lane Density, HII Region, Proper Motion, Spiral Density Wave, High-Velocity Cloud, Galactic Bulge (with tiered-consolidation per-level physical-arc context), Globular Cluster. Forward-pointer block now contains only T5+ entities (Sgr A*, Hot Coronal Halo). No T1-T3 prose corrections.
- **0.2** — 2026-05-13 evening post-audit. Added Wolf-Rayet Star to T2 section (was missing — added to design in iter #23 same day glossary v0.1 was drafted). Added Sgr A* / Sgr B2 forward-pointer entries (T5 territory under 11-tier ladder). Added Sgr B2 mass precision-risk note flagged for T5 retune. No T1-T3 prose corrections — T1-T3 physics audited clean.
- **0.1** — 2026-05-13. Initial T1-T3 glossary pass — tier definitions, all T1-T3 upgrade entries, named structures in flavor, cross-references, precision risks 1-5, sources.

## How to use this doc

Each entry captures the **name as it appears in the game**, what **type** of element it is (tier name / stackable / one-shot / named structure in flavor), the **tier(s)** in which it appears, a **short physics or astronomy definition**, the **design reason** for placing it where it sits, and a **real-world anchor** (catalog name, paper, or canonical value).

This is a curator's reference, not narrator prose. Definitions are kept to one or two sentences. Where the real anchor is precise (Draco mass-to-light = ~440), the number is cited. Where the term is loose or generic (Stellar Neighborhood as a category rather than a specific catalog object), that looseness is flagged.

Sources are linked inline. The "Precision risks" section at the end flags any term whose in-game framing is more specific than the published literature strictly supports.

This doc may eventually become a player-facing artifact (an extension of the Inventory reveal at T11, or a no-log carve-out). For now it's a curator's reference for the design team.

---

## T1 — Solar System (~1 M☉)

**Type:** Tier name
**What it is:** The Sun plus its bound system — eight planets, asteroid belt, Kuiper belt, Oort cloud, the heliosphere. Total mass ~1.0014 M☉; the Sun dominates by orders of magnitude. The bound radius to the gravitational influence (the Hill sphere of the Sun against the galaxy) extends to roughly 1–2 light-years.
**Why it fits:** The smallest scale at which "we" is meaningful as a structure. T1 is the tutorial tier; the player begins as a star with planets.
**Anchor:** [Solar System (Wikipedia)](https://en.wikipedia.org/wiki/Solar_System); 1 M☉ = 1.989×10³⁰ kg (IAU 2015 nominal).

### T1 upgrades

**Solar Wind** — *Stackable, T1.* The continuous outflow of charged particles (mostly protons and electrons) from the Sun's corona at ~400 km/s, carrying ~10⁹ kg/s of mass into the solar system and shaping the heliosphere. Fits T1 because it's the smallest-scale "we reach outward" effect a single star has on its surroundings; first upgrade in the game. [Solar wind (NASA)](https://science.nasa.gov/heliophysics/focus-areas/solar-wind/).

**Asteroid Belt** — *Stackable, T1.* The region between Mars and Jupiter containing millions of rocky bodies; total mass ~3% of the Moon (~2.4×10²¹ kg, ~0.0004 M☉ — small but visually iconic). Composed of C-type, S-type and M-type asteroids with the largest, Ceres, ~940 km across. Fits T1 because it's the most familiar non-stellar mass reservoir in our own system. [Asteroid belt (NASA)](https://science.nasa.gov/solar-system/asteroids/).

**Stellar Coupling** — *Stackable click, T1.* Loose framing of gravitational coupling — the Sun's mass interacting with bound bodies through Newtonian gravity. The naming is consistent with the cross-tier "Coupling" family (T5 Galactic Coupling, T6 Group Coupling, etc.) that frames each tier's click upgrade as the player's gravitational pull at that scale. Generic term rather than a specific catalog reference; honest "physics in the subject slot" framing of the player's agency. (Precision-risk: see flagged terms below.)

**Magnetosphere** — *Stackable completionist, T1.* The region around the Sun (or any magnetized body) where its magnetic field dominates over the surrounding plasma; for the Sun, this is the heliosphere; for Earth, it's the magnetic cavity extending to ~10 Earth radii sunward and a long tail downwind. Charged particles arc and return along field lines rather than escaping. Fits T1 as the invisible shell around the one world we know to be alive: the solar wind parts around it and goes on. [Magnetosphere (NASA)](https://science.nasa.gov/heliophysics/focus-areas/magnetosphere-ionosphere/).

**Orbital Resonance** — *One-shot, T1.* A configuration where orbiting bodies exert regular periodic gravitational influence on each other because their orbital periods relate as a ratio of small integers (e.g., Jupiter's moons Io:Europa:Ganymede = 1:2:4; Neptune:Pluto = 2:3). Pluto comes inside Neptune's path, and because of the ratio Neptune is always elsewhere when it does. Fits T1 because it formalizes the design's "things in our system stay in our system" intuition mechanically — the resonance keeps mass bound. [Orbital resonance (Wikipedia)](https://en.wikipedia.org/wiki/Orbital_resonance).

**Heliopause** — *One-shot, T1 transition gate.* The boundary where the solar wind's pressure equals that of the surrounding interstellar medium — the outermost edge of the Sun's direct influence. Crossed by Voyager 1 in August 2012 at ~121 AU. Beyond it is true interstellar space. Fits T1 perfectly as the *transition gate*: it is literally the edge of our reach as a solar system, the threshold to the next scale. [Heliopause (NASA Voyager)](https://voyager.jpl.nasa.gov/mission/interstellar-mission/).

**First Photons** — *One-shot completionist, T1.* In stellar context: the moment a protostar's core temperature crosses the hydrogen-fusion threshold (~10⁷ K) and the first thermonuclear photons begin diffusing outward. The Sun's "first light" event ~4.6 Gyr ago. Fits T1 as the rhetorical completionist anchor — the moment "we" began as a star, retroactively claimed. [Star formation (NASA)](https://science.nasa.gov/universe/stars/).

---

## T2 — Stellar Neighborhood (~10³ M☉)

**Type:** Tier name
**What it is:** A few-hundred-parsec volume around the Sun containing the local disk's nearest stars, gas, and dust. The "neighborhood" is a generic descriptor anchored on the Pleiades-class open cluster scale (600–4,000 M☉) — a Pleiades-sized stellar association would be ~10³ M☉, comfortably matching the tier target.
**Why it fits:** Bridges the day-1 calendar gap between Solar System (~1 M☉) and Dwarf Spheroidal (~10⁶·⁵ M☉). The phrase "we are not alone" lands here — a few thousand other suns.
**Anchor:** [Pleiades (Wikipedia)](https://en.wikipedia.org/wiki/Pleiades) (M45, ~800 M☉, ~135 pc); [Solar neighborhood (Wikipedia)](https://en.wikipedia.org/wiki/Solar_neighbourhood).
**Precision note:** "Stellar Neighborhood" is not a single cataloged object. It's a category name anchored on Pleiades-class objects but reads loose by design — see flagged terms.

### T2 upgrades

**Stellar Kinematics** — *Stackable passive, T2.* The study of stellar motions in three-dimensional space: proper motion (transverse, measured on the sky), radial velocity (along the line of sight, measured spectroscopically), and parallax-derived distance. Each local star has its own vector through the galaxy. Fits T2 as the moment "we" first measure that other stars are *moving*. [Stellar kinematics (Wikipedia)](https://en.wikipedia.org/wiki/Stellar_kinematics).

**Local Bubble** — *Stackable passive, T2.* A cavity in the local interstellar medium ~1000 light-years across (current best estimate), filled with hot (~10⁶ K) X-ray-emitting plasma at very low density (~0.05 atoms/cm³). Formed by a series of supernovae from the Scorpius–Centaurus association ~14 Myr ago. The Sun has been transiting it for the last 5–10 Myr. Fits T2 as the *first named structure* in the local interstellar medium. [Local Bubble (Wikipedia)](https://en.wikipedia.org/wiki/Local_Bubble); [Phys.org overview](https://phys.org/news/2025-04-blew-local.html).
**Precision note:** The card says about a thousand light-years (Zucker et al. 2022, *Nature* 601, 334). Older books give three hundred.

**Microlensing** — *Stackable click, T2.* Gravitational lensing on a stellar scale: a foreground star's gravity bends the light of a more distant background star, briefly brightening it as the alignment passes. Used in Galactic surveys (OGLE, MACHO) to detect planets and dark compact objects. Fits T2 because it requires *two stars in alignment* — the click is the moment of crossing. [Microlensing (NASA)](https://science.nasa.gov/exoplanets/microlensing/); [Wikipedia](https://en.wikipedia.org/wiki/Gravitational_microlensing).

**Roche Lobe Overflow** — *Stackable APS, T2.* In a close binary system, the Roche lobe is the volume around each star where material is gravitationally bound to that star. If a star expands past its Roche lobe, mass flows through the inner Lagrange point (L1) onto its companion. The mechanism behind cataclysmic variables, X-ray binaries, and Type Ia supernova progenitors. Fits T2 as the *autoclicker* — a continuous mass stream between two bodies, the donor and the accretor. [Roche lobe (Wikipedia)](https://en.wikipedia.org/wiki/Roche_lobe).

**Brown Dwarf** — *Stackable max-5 completionist, T2.* A substellar object whose mass (~13–80 Jupiter masses, ~0.012–0.08 M☉) is too low to sustain hydrogen fusion but high enough for brief deuterium fusion. Cool, infrared-bright, "mass that never lit." Spectral types L, T, Y. Fits T2 as the completionist anchor on **unlit gravitating mass** — a physical first cousin to dark matter, foreshadowing T3's Subhalo. [Brown dwarf (NASA)](https://science.nasa.gov/exoplanets/brown-dwarfs/); [Wikipedia](https://en.wikipedia.org/wiki/Brown_dwarf).

**Wolf-Rayet Star** — *Stackable max-3 completionist, T2.* A class of massive (~10–25 M☉) evolved hot stars whose outer hydrogen envelope has been stripped by intense stellar winds (mass-loss rate ~10⁻⁶–10⁻⁴ M☉/yr; wind speed ~400–3,000 km/s), exposing the products of CNO-cycle and helium burning at the surface. Subdivided into WN (nitrogen-dominant), WC (carbon-dominant), and WO (oxygen-dominant) spectral types. WR phase lifetime ~10⁵ yr; ends typically as a Type Ib/Ic supernova. The Milky Way hosts ~600 known WR stars. Fits T2 as the third completionist — first Act 1 line carrying the "mass is leaving us" beat; foreshadows Act 2 loss without breaking T2's "we are building" surface. Sources: [Wolf–Rayet star (Wikipedia)](https://en.wikipedia.org/wiki/Wolf%E2%80%93Rayet_star); [Sander & Vink 2020, MNRAS (arXiv 1910.12886)](https://arxiv.org/abs/1910.12886).

**Binary Partner** — *One-shot, T2.* A companion star in a bound binary system. Roughly half of all Sun-like stars are in binaries or higher multiples. Fits T2 because the moment "we have a companion" is the most direct rendering of "we are not alone." Synergy provider to Microlensing — a partner is what makes the alignment readable. [Binary star (Wikipedia)](https://en.wikipedia.org/wiki/Binary_star).

**Peculiar Velocity** — *One-shot, T2.* A star's velocity component *not* shared with the local galactic rotation — the residual after subtracting bulk disk rotation. The Sun's peculiar velocity is ~13 km/s relative to the Local Standard of Rest. Fits T2 as the moment "we read our own motion," distinguishing what's individually ours from what we inherit from the galaxy. [Peculiar velocity (Wikipedia)](https://en.wikipedia.org/wiki/Peculiar_velocity).

**Open Cluster** — *One-shot, T2 transition gate.* A loosely gravitationally bound group of a few hundred to a few thousand stars formed from the same molecular cloud, typically a few light-years across. Open clusters dissolve over hundreds of millions of years as stars wander off. Examples: Pleiades, Hyades, Beehive Cluster. Fits T2 as the *transition gate* — most of one cloud's stars scatter, and a few stay held. [Open cluster (Wikipedia)](https://en.wikipedia.org/wiki/Open_cluster); Pleiades = M45.

**Moving Group** — *One-shot completionist, T2.* A group of stars that share a common space motion and origin — they were born together but have since drifted apart enough to no longer look like a cluster. Examples: Ursa Major Moving Group, AB Doradus Moving Group. Fits T2 as the completionist coda — the *drift resolves*; even apparent dispersion has a shared origin. [Stellar kinematics (Wikipedia, §Moving groups)](https://en.wikipedia.org/wiki/Stellar_kinematics#Moving_groups).

---

## T3 — Dwarf Spheroidal (~10⁵–10⁷ M☉)

**Type:** Tier name
**What it is:** A class of small, gas-poor, dark-matter-dominated satellite galaxies of larger hosts like the Milky Way. Examples: Draco, Ursa Minor, Sculptor, Sextans, Carina, Leo I, Leo II, Fornax. Stellar masses 10⁵–10⁷ M☉; total masses (including dark matter) reach 10⁸ M☉ — mass-to-light ratios up to ~440 in Draco's case make them the most dark-matter-dominated objects known.
**Why it fits:** The first patient-universe return tier — the player ends a session in T3 and returns to find mass has accumulated. The narrative beat *"almost entirely invisible, almost entirely gravity"* (Draco Dwarf) lands at the most dark-matter-dominated galaxy class in the Local Group.
**Anchors:** [Draco Dwarf (Wikipedia)](https://en.wikipedia.org/wiki/Draco_Dwarf); [Walker, "Dark Matter in Milky Way Dwarf Satellites" (NED level-5 review)](https://ned.ipac.caltech.edu/level5/Sept17/Walker/Walker5.html); Mateo (1998), *ARA&A* 36, 435.

### T3 upgrades

**Population II** — *Stackable passive, T3.* Old, metal-poor stars (low abundance of elements heavier than helium) formed in the early universe, before successive stellar generations enriched the interstellar medium. Found predominantly in the galactic halo, in globular clusters, and in dwarf spheroidals. Contrasts with Population I (young, metal-rich, in the disk). Fits T3 because dwarf spheroidals are *almost entirely* Population II — the surviving fossils of the earliest star formation. [Stellar population (Wikipedia)](https://en.wikipedia.org/wiki/Stellar_population).

**Subhalo** — *Stackable passive, T3.* A smaller dark matter halo bound within a larger one — predicted by ΛCDM cosmology to populate galaxy halos in their thousands. Some host visible dwarf galaxies; most are dark. The "missing satellites problem" is the tension between predicted and observed counts. Fits T3 because it is never drawn: it shows only as arcs of bent light, which is how real ones are found. [Subhalo / Dark matter halo (Wikipedia)](https://en.wikipedia.org/wiki/Dark_matter_halo); [Missing satellites problem (Wikipedia)](https://en.wikipedia.org/wiki/Missing_satellites_problem).

**RR Lyrae** — *Stackable click, T3.* Horizontal-branch pulsating variable stars with periods of ~0.2–1.0 days, old (>10 Gyr) and metal-poor. Their well-defined absolute magnitude makes them standard candles for distance measurement out to ~100 kpc. Abundant in globular clusters and dwarf spheroidals. Fits T3 as the click upgrade — the click rhythm and the star's pulsation rhyme. [RR Lyrae variable (Wikipedia)](https://en.wikipedia.org/wiki/RR_Lyrae_variable).

**Velocity Dispersion** — *Stackable APS completionist, T3.* The statistical spread of line-of-sight velocities of stars within a gravitationally bound system. For a virialized system, σ² ∝ M/R, which lets observers infer total dynamical mass from observed motions. In dwarf spheroidals, the measured σ (~10 km/s, far higher than visible mass would predict) is the **smoking gun** for dark matter. Fits T3 as the completionist autoclicker — stars too fast for their own weight to hold, and held. [Velocity dispersion (Wikipedia)](https://en.wikipedia.org/wiki/Velocity_dispersion).

**Orphan Stream** — *One-shot, T3.* A long, cold stellar stream in the Milky Way halo discovered independently in 2006 by Belokurov et al. (SDSS) and Grillmair — named "Orphan" because no obvious progenitor was identified at discovery (later associations with Grus II and the Chenab Stream remain debated). Extends ~150 kpc across the sky; ~2° wide. Fits T3 because it is **a galaxy that died and left a shape** — the obituary grammar T2 was rehearsing. [Belokurov et al. 2007, ApJ 658, 337](https://iopscience.iop.org/article/10.1086/511302); [Piercing the Milky Way: an all-sky view of the Orphan Stream (Koposov et al. 2019)](https://academic.oup.com/mnras/article/485/4/4726/5318650).

**Sculptor Dwarf** — *One-shot, T3.* A dwarf spheroidal galaxy ~86 kpc from the Milky Way in the constellation Sculptor, discovered by Shapley in 1937. Stellar mass ~10⁶ M☉, mass-to-light ratio ~10 (less DM-dominated than Draco but still substantial). Contains two distinct stellar populations of differing age and metallicity — early evidence of episodic star formation in dSph systems. Fits T3 as a *resolvable* dwarf galaxy — its stars can be told apart at this distance, and are so sparse that other galaxies show through it. [Sculptor Dwarf Galaxy (Wikipedia)](https://en.wikipedia.org/wiki/Sculptor_Dwarf_Galaxy).

**Draco Dwarf** — *One-shot completionist, T3.* A dwarf spheroidal ~80 kpc from the Milky Way in the constellation Draco, discovered by Wilson in 1955. Among the most dark-matter-dominated objects known: mass-to-light ratios from kinematic analyses span ~60 (Mateo 1998) to ~440 (high-end estimates from later velocity-dispersion studies); the Milky Way halo's most extreme DM-to-stars ratio per resolved system. Fits T3 perfectly as the upgrade carrying the tier's emotional weight — almost entirely invisible, almost entirely gravity. [Draco Dwarf (Wikipedia)](https://en.wikipedia.org/wiki/Draco_Dwarf); [Mateo 1998, ARA&A](https://ned.ipac.caltech.edu/level5/Sept17/Walker/Walker5.html).

**Sagittarius Stream** — *One-shot, T3 transition gate.* The most prominent tidal stellar stream around the Milky Way, produced by ongoing disruption of the Sagittarius dwarf spheroidal galaxy (discovered by Ibata, Gilmore, & Irwin 1994). Wraps the galaxy more than 360° in the sky; both leading and trailing arms span the celestial sphere. The progenitor is ~25 kpc from the Sun and ~19 kpc from the Galactic center, being torn apart over each ~1 Gyr orbit. Fits T3 as the transition gate — a galaxy like the one the player has built, taken apart by a larger one. [Ibata, Gilmore, & Irwin 1994, Nature 370, 194](https://www.nature.com/articles/370194a0); [Sagittarius Stream (Wikipedia)](https://en.wikipedia.org/wiki/Sagittarius_Stream).

---

## T4 — Galactic Arm (~10¹⁰ M☉)

**Type:** Tier name
**What it is:** A major spiral structure of a galaxy — a coherent density-wave-driven concentration of stars, gas, dust, and ongoing star formation winding outward from the galactic center. The Milky Way hosts roughly four major arms (Perseus, Scutum-Centaurus, Sagittarius, Norma, plus the Local/Orion spur) containing on the order of 10¹⁰ M☉ of stellar content across the spiral structure (Milky Way total disk ~6 × 10¹⁰ M☉).
**Why it fits:** The "arm, turning" tier — the player's structure becomes a place they can recognize as home, intermediate between the dark-matter-dominated dSph (T3) and the full galaxy (T5). The named anchor "Ten billion suns, quietly held" lands here as a ~10³·⁵× climb from dSph, dramatic from named scale and quiet verb rather than absolute cliff size.
**Anchor:** [Spiral arms (Wikipedia)](https://en.wikipedia.org/wiki/Spiral_galaxy#Spiral_arms); [Milky Way structure (Wikipedia)](https://en.wikipedia.org/wiki/Milky_Way#Structure); Reid et al. 2019, ApJ 885, 131 (BeSSeL VLBI mapping of MW spiral arms).

### T4 upgrades

**Dust Lane Density** — *Stackable passive, T4.* The dark, ribbon-like bands threading along spiral arms — concentrations of cold molecular gas and interstellar dust (silicates, graphite, ices) obscuring background starlight in the visible. Dust lanes typically front the spiral density wave on its leading edge; star formation begins inside them. Fits T4 as the dust scaffolding within which everything in the arm forms. [Dust lane (Wikipedia)](https://en.wikipedia.org/wiki/Dust_lane); [Interstellar dust (Wikipedia)](https://en.wikipedia.org/wiki/Cosmic_dust).

**HII Region** — *Stackable passive, T4.* A region of ionized hydrogen (H II = "H-two", hydrogen with one electron stripped) around young O- and B-type stars, where ultraviolet photons ionize the surrounding gas to ~10⁴ K. The classic pink emission glow of star-forming regions; examples include the Orion Nebula (M42), Eagle Nebula (M16), Carina Nebula (NGC 3372). Lifetime ~10⁷ yr, ending when the massive stars exhaust their fuel. Fits T4 as the youngest light in the arm — *the pink glow*. [H II region (Wikipedia)](https://en.wikipedia.org/wiki/H_II_region); [Orion Nebula (Wikipedia)](https://en.wikipedia.org/wiki/Orion_Nebula).

**Proper Motion** — *Stackable click, T4.* The transverse component of a star's motion across the sky, measured in arcseconds per year — the angle a star has moved against more distant background. Combined with radial velocity (line-of-sight, spectroscopic) it gives the full 3D space velocity. Gaia DR3 catalogues proper motions for ~1.5 billion stars. Fits T4 as the click upgrade — even the galactic center slides across the sky, because the Sun moves. [Proper motion (Wikipedia)](https://en.wikipedia.org/wiki/Proper_motion); [Gaia mission (ESA)](https://www.esa.int/Science_Exploration/Space_Science/Gaia).

**Spiral Density Wave** — *Stackable APS, T4.* The Lin–Shu (1964) model of spiral arms as standing wave patterns of mass density rotating at a fixed pattern speed slower than the disk's circular orbital speed. Gas and stars pile up at the wave's crest; the wave passes through the disk material rather than being a fixed clump. Triggers star formation at the leading edge. Fits T4 as the APS — stars drift into the arm, crowd together, and leave; the autoclicker rhythm is the wave passing. [Density wave theory (Wikipedia)](https://en.wikipedia.org/wiki/Density_wave_theory); Lin & Shu 1964, ApJ 140, 646.

**High-Velocity Cloud** — *Stackable max-5 completionist, T4.* A neutral hydrogen (H I) cloud whose line-of-sight velocity is incompatible with Galactic rotation — typically Vlsr > 90 km/s — and which is therefore inferred to be infalling onto the disk from outside or to be a tidal remnant. Complex C is a prominent example (~10⁶ M☉, ~10 kpc above the disk, infalling at ~150 km/s). HVCs supply fresh gas that refuels disk star formation. Fits T4 as the completionist APS — gas that arrives on its own. The purchase line is about the Smith Cloud (below). [High-velocity cloud (Wikipedia)](https://en.wikipedia.org/wiki/High-velocity_cloud); Wakker & van Woerden 1997, ARA&A 35, 217.

**Galactic Bulge** — *One-shot (tiered consolidation, 7 levels), T4.* The dense, roughly spheroidal concentration of stars at the center of disk galaxies. The Milky Way bulge is ~2 × 10¹⁰ M☉, ~2 kpc in radius, dominated by old (~10 Gyr) Population II stars on randomized orbits supported by velocity dispersion rather than rotation. The MW bulge is also a "pseudobulge" / "boxy bulge" — partly the result of bar instability rather than pure dissipative collapse. Fits T4 as the tiered-consolidation upgrade — the only T4 one-shot with a 7-level physical-arc per-level flavor sequence (inward gas flow → first star formation → orbital crowding → dispersion → main sequence aging → metal enrichment → quiet center) corresponding to the actual chronological assembly of the bulge over its multi-Gyr history. [Galactic bulge (Wikipedia)](https://en.wikipedia.org/wiki/Galactic_bulge); [Milky Way bulge (Wikipedia)](https://en.wikipedia.org/wiki/Milky_Way#Galactic_bulge); Kormendy & Kennicutt 2004, ARA&A 42, 603.

**Sagittarius B2** — *One-shot, T4.* The most massive molecular cloud complex in the Milky Way, ~3 × 10⁶ M☉ in the dense central core (with the full complex extending to ~10⁷ M☉ total gas mass on some studies), spanning ~45 pc (~150 ly), located ~120 pc (~390 ly) from the Galactic center. Chemically the richest known interstellar molecular environment: methanol (CH₃OH), ethanol (CH₃CH₂OH), vinyl alcohol (C₂H₃OH), formaldehyde, glycolaldehyde, formic acid, ethyl formate, propanenitrile, and 50+ other complex organic molecules detected. Sites of ongoing massive star formation (Sgr B2(N), Sgr B2(M)). Fits T4 as a named one-shot — ethyl formate is the "taste of raspberries" of its line; provides synergy A (→ Proper Motion ×1.5 flat). Distinct from Sgr A* (T5 supermassive black hole) and Sgr Stream (T3 dwarf-spheroidal stream); the three share the Sagittarius constellation name but are astronomically distinct objects. [Sagittarius B2 (Wikipedia)](https://en.wikipedia.org/wiki/Sagittarius_B2); [Belloche et al. 2013, A&A 559, A47](https://www.aanda.org/articles/aa/full_html/2013/11/aa21956-13/aa21956-13.html) (molecular line survey).

**Globular Cluster** — *One-shot completionist, T4.* A tightly gravitationally bound spherical aggregation of ~10⁴–10⁶ Population II stars formed roughly contemporaneously, typically 10–13 Gyr old, with little gas or dust remaining. The Milky Way hosts ~150 known globulars distributed roughly spherically in the halo. M13 (Hercules Cluster), Omega Centauri, 47 Tucanae are prominent examples. Older than most of the disk; binds tight. Fits T4 as the completionist anchor — pure passive `allMps` multiplier with 0 consolidation, the rhetorical deep-time pause before the T4→T5 gate. [Globular cluster (Wikipedia)](https://en.wikipedia.org/wiki/Globular_cluster); [Harris 1996 catalogue (Wikipedia)](https://en.wikipedia.org/wiki/List_of_globular_clusters).

**Active Nucleus** — *One-shot, T4 transition gate.* Design name for what astronomy calls an **Active Galactic Nucleus (AGN)** — the central region of a galaxy hosting a supermassive black hole that is actively accreting matter and radiating with luminosity exceeding the surrounding stellar contribution. Subclasses (Seyfert galaxies, quasars, blazars, radio galaxies) differ mainly by viewing angle, accretion rate, and jet orientation per unified models. The Milky Way's central black hole (Sgr A*, T5) is quiet now. It flared up a few hundred years ago, and the Fermi Bubbles may be a trace of a much stronger time some millions of years ago, but what raised them is open. Fits T4 as the transition gate — *"something massive at the heart of us begins to feed"* foreshadows T5's Sgr A* by one tier; the design uses "Active Nucleus" rather than "Active Galactic Nucleus" because the literal term reads as a label rather than a moment. Provides cross-tier synergy E (→ Sagittarius A* T5 ×1.5 flat). [Active galactic nucleus (Wikipedia)](https://en.wikipedia.org/wiki/Active_galactic_nucleus); [Urry & Padovani 1995, PASP 107, 803](https://iopscience.iop.org/article/10.1086/133630) (unified model).

---

## T5 — Galaxy (~10¹² M☉)

**Type:** Tier name
**What it is:** The Milky Way as a whole: a barred spiral galaxy of 100 to 400 billion stars in a disk about 100,000 light-years wide and about 1,000 thick, with a bar, gas, old stars and small galaxies around it, all inside a halo of dark matter. In all about 1.2 × 10¹² M☉ (most methods give 0.7 to 1.6 × 10¹²). Stars are 2.6 to 6 × 10¹⁰ of that, depending on the study.
**Why it fits:** The arm of T4 turns out to be one of two main arms. (The game draws two strong arms and two broken ones between them. Counts of the real ones differ; T4's entry above gives four.) Seen from inside, the disk is the pale band across the sky, and that is how the arrival line begins. The masses beyond it do pull on it, so *"We can feel the next gravity already"* is literally true.
**Anchor:** [How big is our galaxy (NASA)](https://science.nasa.gov/universe/stories/quick-reads/how-big-is-our-galaxy-the-milky-way/); [DESI 2026](https://arxiv.org/abs/2611.05518) for the mass; [Hunt & Vasiliev 2025](https://arxiv.org/abs/2501.04075), a review.

*How far these facts were checked (2026-12-24): the sources of the lines in the game were opened twice, mostly their abstracts, except GRAVITY 2022, DESI 2026, Zhang 2025 and MPE 2023, which were opened once, like those of the card texts and the picture. "Own calculation" means that we worked the number out from published ones.*

### T5 upgrades

**Galactic Rotation** — *Stackable passive, T5.* The disk does not turn as one piece. From about 5 to 25 kpc out the speed changes little (229 km/s at the Sun's distance, falling by 1.7 km/s with every kpc), so inner stars finish a round sooner: about 90 million years at 10,000 light-years from the center, about 215 at the Sun, more than 400 at the rim (own calculation). The oldest stars born here move in all directions, with only a slight common turn; the common turning arose within one to two billion years, and the line is about that. Fits T5 as the motion that everything else in the tier shares. [Belokurov & Kravtsov 2022](https://arxiv.org/abs/2203.04980) (the beginning of the turning); [Eilers et al. 2019](https://arxiv.org/abs/1810.09466) and [Melchiorri & Ruchika 2026](https://arxiv.org/abs/2608.10189) (speeds).

**Stellar Halo** — *Stackable passive, T5.* Old stars in a wide, slightly flattened cloud around the disk, about 1.4 × 10⁹ M☉, a few percent of all stars. Beyond about 50,000 light-years more than four of five were born in two small galaxies that fell in; close to the disk up to about 60 percent were born here. The last large merger was about ten billion years ago, so its stars have been here longer than in their old galaxy, which is what the line says. The cloud leans against the disk by 25 degrees (2022) or 43 (2025). Fits T5 as what is left of those who came before. [Lu et al. 2026](https://arxiv.org/abs/2607.02940) (the date); [Naidu et al. 2020](https://arxiv.org/abs/2006.08625) (the shares); [Deason et al. 2019](https://arxiv.org/abs/1908.02763) (the mass); [Han et al. 2022](https://arxiv.org/abs/2208.04327) and [Li et al. 2025](https://arxiv.org/abs/2512.01350) (the shape).

**Galactic Coupling** — *Stackable click, T5.* Not a standard term: it belongs to the "Coupling" family of tap upgrades (precision risk 2). What the card describes is real: disk, bar and halo pull on each other and pass turning from one to the other. The line gives the pull that holds the Sun: a measured 2.69 × 10⁻¹⁰ m/s², which makes 1.35 × 10⁻¹⁰ m in the first second, about the width of a hydrogen atom (own calculation, counted as in T1's three millimeters). The picture shows the hydrogen beyond the stars: it reaches about twice as far as they do, shines at 21 cm, still has arms, and its rim is bent. Fits T5 as the tap of a whole galaxy. [Gaia Collaboration, Klioner et al. 2026](https://arxiv.org/abs/2612.06165) (the pull); [Chiba & Schönrich 2021](https://arxiv.org/abs/2102.08388) (bar and halo); [Kalberla & Dedes 2008](https://arxiv.org/abs/0804.4831) and [Levine, Blitz & Heiles 2006](https://arxiv.org/abs/astro-ph/0605728) (the hydrogen).

**Galactic Fountain** — *Stackable APS, T5.* About a hundred supernovae close together throw gas out of the disk. It rises for some fifty million years, seldom higher than 6,500 light-years, and falls back for as long. About a tenth of the disk's hydrogen is above or below it at any moment, which is the line. In the leading model it brings back 10 to 20 percent more than went up, cooled out of the hot gas around the disk. Fits T5 as the autoclicker: gas that goes up and comes down by itself. [Fraternali 2017](https://arxiv.org/abs/1612.00477), a review; [Melioli et al. 2008](https://arxiv.org/abs/0805.1138) (the hundred supernovae); [Marasco et al. 2012](https://arxiv.org/abs/1109.1010).

**Satellite Galaxies** — *Stackable max-5 completionist, T5.* Small galaxies around the Milky Way. 66 were listed in 2025, and the best estimate is about 265 in all, most of them too faint to have been found; the line says "more than sixty" and "may be two hundred more". 52 of the 66 are fainter than Rigel, a single blue supergiant, which is what the card says (own count from the table). Whether all of them are bound is not certain: Leo I may be passing by. The five levels show the Sagittarius Dwarf, Ursa Minor, Carina, Canes Venatici I and Leo I (below). The Magellanic Clouds are kept for T6. Fits T5 as the extra that shows we have company. [Tan et al. 2025](https://arxiv.org/abs/2509.12313) (the list); [University of Washington, November 2026](https://www.washington.edu/news/2026/11/05/rubin-observatory-milky-way-satellites/); [Pace 2025, Local Volume Database](https://arxiv.org/abs/2411.07424) (places, shapes and brightness in the picture).

**Bar Structure** — *One-shot, T5.* The long shape of old stars through the middle of the disk, 3.5 to 5 kpc from the center to each end. It is not a thing but billions of stars on long narrow paths, drawn into line by their own common gravity some eight to ten billion years ago. It has slowed by more than 24 percent, its turning having passed to the dark matter around it: that is the line, and the one quiet shadow of the tier. About two thirds of nearby spiral galaxies have a bar if weak ones are counted, about one third if not. Fits T5 as its first named step: the round bulge built in T4 is drawn out into it. [Chiba & Schönrich 2021](https://arxiv.org/abs/2102.08388) and [Zhang et al. 2025](https://arxiv.org/abs/2502.02642) (the slowing); [Sanders et al. 2024](https://arxiv.org/abs/2311.00035) (the age); [Wegg et al. 2015](https://arxiv.org/abs/1504.01401) (the length); [the bar fraction over 12 billion years, 2025](https://arxiv.org/abs/2510.07407).

**Fermi Bubbles** — *One-shot completionist, T5.* Two lobes above and below the galactic center, about 25,000 light-years each, found in gamma rays in 2010. No eye could see them. What raised them is open, the black hole or many exploding stars at once; so is their age, with estimates from 2 to 30 million years. So the line says "some millions of years ago" and "cannot say what it was", and the card says "attributed". There is no confirmed jet. Fits T5 as something that happened at our center and left a shape. [Sarkar 2024](https://arxiv.org/abs/2403.09824), a review; [Churazov et al. 2026](https://arxiv.org/abs/2603.20740); [NASA 2010](https://www.nasa.gov/universe/nasas-fermi-telescope-finds-giant-structure-in-our-galaxy/).

**Sagittarius A\*** — *One-shot, T5.* The black hole at the center of the Milky Way, 4.30 × 10⁶ M☉, known to a quarter of a percent from the orbits of single stars, and about 8.2 kpc from the Sun. That is about four millionths of the whole galaxy, and its own pull decides only within a few light-years: *"It is almost nothing of what we are."* It is quiet now and takes in very little. The Event Horizon Telescope showed its shadow in 2022. The flight shows it as it is now, with a thin ring of gas and no jet. Receives synergy E from Active Nucleus (T4). Not to be confused with Sagittarius Stream (T3) and Sagittarius B2 (T4). [GRAVITY Collaboration 2022](https://arxiv.org/abs/2112.07478) (the mass); [Event Horizon Telescope 2022, Paper V](https://arxiv.org/abs/2311.09478).

**Hot Coronal Halo** — *One-shot completionist, T5.* The hot part of the gas around the galaxy, about two million kelvin, with fewer than a thousand particles in a cubic meter, seen in soft X-rays (O VII, O VIII; XMM-Newton, eROSITA). Mapped to about 100 kpc from the center; an estimated 200 kpc in all. Its mass is uncertain by nearly a factor of ten, so no text gives it. A body warmed by this gas alone would stay at about one degree above absolute zero, so water would freeze in it (own calculation): the line. What heated it, the fall inward or outbursts from the center, is argued. Fits T5 as the thing one can hardly see. [Max Planck Institute for Extraterrestrial Physics 2023](https://www.mpe.mpg.de/7978605/news20231214); [Sipma et al. 2026](https://arxiv.org/abs/2611.37499); [Locatelli et al. 2024](https://arxiv.org/abs/2310.10715) and [Zheng et al. 2024](https://arxiv.org/abs/2401.17310) (the X-ray maps); [arXiv 2404.00129 (2024)](https://arxiv.org/abs/2404.00129) (200 to 250 kpc).

**Dark Matter Halo** — *One-shot, T5 transition gate.* The dark matter that holds the galaxy together, most of its 1.2 × 10¹² M☉. Its edge lies about 292 ± 61 kpc out, 950,000 light-years, so it is almost two million light-years across, about twenty times as wide as the disk: the line. The card rests on speeds: stars and gas far out go round too fast for what shines to hold them. No particle of it has been identified. In the picture it is never drawn; only the light of galaxies behind it is seen drawn out, which is called weak lensing and is how such halos are weighed. For a galaxy like ours the real effect is tiny, so no text says how much. Fits T5 as the gate: most of us has never shone. [Deason et al. 2020](https://arxiv.org/abs/2002.09497) (the edge); [DESI 2026](https://arxiv.org/abs/2611.05518) (the mass).

*Drawn from memory and not looked up: which side of the gas rim is bent more, that stars of the halo still stand together in streams and shells of their own, that Leo I made stars until about a billion years ago, and that Carina made its stars in two or three separate times. No text leans on them.*

---

## Named structures in flavor (T1–T5 prose)

Structures that appear in narrator prose or upgrade flavor but are not themselves upgrade names.

**Sun** — *T1 implicit.* The G2V main-sequence star at the center of the Solar System. 1.0 M☉, ~4.6 Gyr old, ~5,778 K surface, ~1 AU from Earth. The "we" of T1 is, mechanically, the Sun and its bound system. [Sun (NASA)](https://science.nasa.gov/sun/).

**Lagrange points (inner Lagrange point, L1)** — *T2 Roche Lobe Overflow card.* The five gravitationally distinguished points in the restricted three-body problem. L1 sits between two bodies and is the point through which Roche lobe overflow occurs in close binaries. [Lagrangian point (Wikipedia)](https://en.wikipedia.org/wiki/Lagrange_point).

**Local Standard of Rest** — *T2 Peculiar Velocity flavor (implicit).* The reference frame moving with the average motion of stars in the Sun's neighborhood; peculiar velocity is measured against it. [LSR (Wikipedia)](https://en.wikipedia.org/wiki/Local_standard_of_rest).

**Scorpius–Centaurus association** — *T2 Local Bubble flavor (implicit).* The nearest OB association to the Sun (~140 pc), source of the supernovae that excavated the Local Bubble. [Scorpius–Centaurus Association (Wikipedia)](https://en.wikipedia.org/wiki/Scorpius%E2%80%93Centaurus_association).

**Ursa Major Moving Group** — *T2 Moving Group line.* The nearest moving group, with five of the seven stars of the Big Dipper; ~80 stars sharing kinematics from a common ~300 Myr-old origin. [Ursa Major Moving Group (Wikipedia)](https://en.wikipedia.org/wiki/Ursa_Major_Moving_Group).

**Pluto and Neptune** — *T1 Orbital Resonance line.* Neptune goes around three times while Pluto goes around twice, so the two never come near each other, although Pluto spends about twenty of its 248 years inside Neptune's distance from the Sun. [Pluto (Wikipedia)](https://en.wikipedia.org/wiki/Pluto).

**Scholz's Star** — *T2 Stellar Kinematics line (unnamed there).* Passed through the Sun's outer comets about eighty thousand years ago. The next one coming that close is Gliese 710, in about 1.3 million years. [Scholz's Star (Wikipedia)](https://en.wikipedia.org/wiki/Scholz%27s_Star).

**WISE 0855−0714** — *T2 Brown Dwarf line (unnamed there).* The coldest brown dwarf known, 7.4 light-years away and about 285 K. [WISE 0855−0714 (Wikipedia)](https://en.wikipedia.org/wiki/WISE_0855%E2%88%920714).

**Smith Cloud** — *T4 High-Velocity Cloud line.* More than 10⁶ M☉ of hydrogen, about 3 kpc long, reaching the disk in roughly 27 to 30 million years. Its sulfur matches the outer Milky Way, so it may be gas the disk once threw out; the origin is debated. [Smith's Cloud (Wikipedia)](https://en.wikipedia.org/wiki/Smith%27s_Cloud).

**Milky Way halo** — *T3 framing throughout.* The roughly spherical extended region around the Milky Way disk containing old stars, globular clusters, dwarf satellites, stellar streams, and the bulk of the dark matter halo. [Galactic halo (Wikipedia)](https://en.wikipedia.org/wiki/Galactic_halo).

**Sagittarius dwarf spheroidal (Sgr dSph)** — *T3 Sagittarius Stream context.* The progenitor of the Sagittarius Stream; an ongoing tidal disruption event ~19 kpc from the center. It is the first level of T5's Satellite Galaxies. Distinct from but related to the Sagittarius B2 (T4) / Sagittarius A* (T5) references that share the constellation name. [Sagittarius Dwarf Spheroidal Galaxy (Wikipedia)](https://en.wikipedia.org/wiki/Sagittarius_Dwarf_Spheroidal_Galaxy).

**Ursa Minor, Sextans, Carina, Leo I, Leo II, Fornax** — *T3 Dwarf Spheroidal tier framing (implicit).* The other classical Milky Way dSph satellites in the same class as Draco / Sculptor. Ursa Minor, Carina and Leo I are levels 2, 3 and 5 of T5's Satellite Galaxies, and Leo I and Sextans are among the three faint smudges in its sky. Distances from the center: Ursa Minor 72 kpc, Sextans 89, Carina 105, Leo I 262. [Dwarf spheroidal galaxy (Wikipedia)](https://en.wikipedia.org/wiki/Dwarf_spheroidal_galaxy).

**Galactic center** — *T4 Sagittarius B2 and Active Nucleus context (implicit).* The dynamical center of the Milky Way, ~8.2 kpc from the Sun in the direction of the constellation Sagittarius. Hosts the supermassive black hole Sgr A* (T5), the nuclear star cluster, and dense molecular cloud complexes including Sgr B2 (T4) and Sgr A West. [Galactic Center (Wikipedia)](https://en.wikipedia.org/wiki/Galactic_Center).

**Perseus, Scutum-Centaurus, Sagittarius, Norma arms** — *T4 Galactic Arm tier framing (implicit).* The four major spiral arms of the Milky Way as resolved by maser parallax measurements (BeSSeL VLBI survey). The Sun sits in the Local / Orion Spur, an inter-arm structure between Sagittarius and Perseus. [Milky Way spiral arms (Wikipedia)](https://en.wikipedia.org/wiki/Milky_Way#Spiral_arms); Reid et al. 2019, ApJ 885, 131.

**Canes Venatici I** — *T5 Satellite Galaxies, level 4 (shown, not named).* A wide, thin dwarf spheroidal 211 kpc from the center. [Local Volume Database](https://arxiv.org/abs/2411.07424).

**Leo A** — *T5 sky, one of the three faint smudges.* A small irregular galaxy about 800 kpc away, not a satellite of ours.

**The galaxy that fell in (Gaia-Sausage-Enceladus)** — *T5 Stellar Halo line (unnamed there).* The last large merger of the Milky Way, about ten billion years ago. [Helmi et al. 2018](https://arxiv.org/abs/1806.06038); [Lu et al. 2026](https://arxiv.org/abs/2607.02940); doubts about the date: [Donlon et al. 2024](https://arxiv.org/abs/2310.09376).

**Rigel** — *T5 Satellite Galaxies card ("a single blue supergiant star").* Absolute magnitude −7.8 in visible light.

**Forward-pointers (out of T1–T5 scope, flagged for future passes):**
- **Eridanus Reach** (Act 2 pivot; T7 territory) — the constellation Eridanus is real; "Eridanus Supervoid" is a real candidate void (~1 Gpc across, low CMB cold-spot association). The game uses the framing "Eridanus Reach" with intent. Will be glossed in the T7+ pass.
- **Andromeda, Triangulum** — referenced in voice-samples T6 peak but out of T1–T5 scope.
- **The Magellanic Clouds** — come with T6. T5 looks at our galaxy from the south, where they are, so they stand behind the view.

---

## Cross-references

Terms that appear in upgrade names **and** in flavor or other tiers' prose:

- **Heliopause (T1 upgrade)** → conceptually re-echoed in "causal threshold" / "Causal Horizon" (T7 pivot, T11 final tier). Both name the **edge of what we can ever reach** at radically different scales. (Different physics; same emotional shape.)
- **Brown Dwarf (T2 stackable)** → **Subhalo (T3 stackable)**: the cross-tier synergy is the felt encoding of "unlit gravitating mass at one scale becoming unlit gravitating mass at the next." Voice-coherent: same physics-of-the-unseen, two tiers apart.
- **Velocity Dispersion** appears as a T3 stackable (the dark-matter-signal autoclicker) AND in voice-samples as a T6 Local Group one-shot (the click-multiplier-on-streak mechanic). Same term, two referents at two scales. This is by design — galaxy-group velocity dispersion is the cluster-scale analog of dwarf-galaxy velocity dispersion. Worth flagging to creative-director for naming distinctness if the T6 redesign keeps the same term.
- **Sagittarius Stream (T3 transition gate)** → **Sagittarius B2 (T4 one-shot)** → **Sagittarius A\* (T5 one-shot)**: three different "Sagittarius" referents at three tiers (chronological by tier). T3 = dwarf-spheroidal stream; T4 = a named molecular cloud ~120 pc from the Galactic center; T5 = the Milky Way's supermassive black hole. Astronomically distinct objects sharing the constellation name. Worth noting in player-facing material so the names don't read as a recurring upgrade family when they're not.
- **Active Nucleus (T4 transition gate)** → **Sagittarius A\* (T5 one-shot)**: the cross-tier synergy E. T4's "something massive at the heart of us begins to feed" is the foreshadow; T5's Sgr A* is the name. Voice-coherent: T4 names the *moment* (feeding center inferred from luminosity), T5 names the *object* (the black hole directly).
- **Population II (T3 stackable)** → **Stellar Halo (T5 stackable)**: the Stellar Halo is *by definition* a Population II structure at galactic scale. Coherent cross-tier scaling.
- **Dark matter / mass-to-light ratio** appears as the **subject** of T3 (Subhalo, Draco Dwarf, Velocity Dispersion) and the **scaffold** of T5 (Dark Matter Halo). T3 is where we learn that most of what holds us cannot be seen; T5 is where the dark matter *holds the galaxy together*. Same physics, intentional repetition at different scales.
- **Active Nucleus (T4)** → **Fermi Bubbles (T5)**: one after the other, not cause and trace. What raised the lobes is open, and the T5 line says so.

---

## Precision risks (honest flags)

Terms and statements whose in-game framing is more specific than the published literature strictly supports:

1. **"Stellar Neighborhood" (T2 tier name).** Not a single cataloged object — it's a generic descriptor. Reads loose by design (the design-doc lock note says "Pleiades-class but not a single catalog name"). **No correction needed**; flagged so it's clear this is the only tier name in T1–T3 that isn't a specific astronomical referent.

2. **"Stellar Coupling" (T1 stackable click).** Generic framing of gravitational interaction; not a standard astronomical term. The "Coupling" naming family across tiers (T1 Stellar Coupling, T5 Galactic Coupling, T6 Group Coupling, etc.) is a *design* convention, not an astronomy convention. **No correction needed**; flagged for awareness. The poetic license here is in *arrangement* (the consistent naming family), not invention.

3. **"Subhalo" as an upgrade (T3).** Subhalos are a real, well-published ΛCDM prediction. That each one multiplies what earlier tiers give is a rule of the game, not physics. **No correction needed**; flagged because the *mechanic* is fictional even though the *physics* is real.

4. **"Some ten billion years ago" (T5 Stellar Halo line).** The majority view, 8 to 11 in several studies. One group puts the visible traces under three billion years. **No correction needed** unless that view wins.

5. **The slowing of the bar (T5 Bar Structure line).** That it slowed, and why, is well supported; whether it still slows is argued (one study ends it six to seven billion years ago, [Haywood et al. 2024](https://arxiv.org/abs/2403.08963)). So the line says "has gone" and never "is going".

6. **The width of an atom (T5 Galactic Coupling line).** Rests on one measurement of December 2026. The value of 2020 was about a seventh smaller and would still make "about the width of an atom".

---

## Sources

Core references used in this glossary:

- [Solar wind (NASA Heliophysics)](https://science.nasa.gov/heliophysics/focus-areas/solar-wind/)
- [Voyager Mission — Heliopause](https://voyager.jpl.nasa.gov/mission/interstellar-mission/)
- [Asteroid Belt (NASA Solar System)](https://science.nasa.gov/solar-system/asteroids/)
- [Orbital resonance (Wikipedia)](https://en.wikipedia.org/wiki/Orbital_resonance)
- [Pleiades / M45 (Wikipedia)](https://en.wikipedia.org/wiki/Pleiades)
- [Local Bubble (Wikipedia)](https://en.wikipedia.org/wiki/Local_Bubble)
- [Phys.org, "What blew up the local bubble?" (2025)](https://phys.org/news/2025-04-blew-local.html)
- [Gravitational microlensing (NASA)](https://science.nasa.gov/exoplanets/microlensing/)
- [Roche lobe (Wikipedia)](https://en.wikipedia.org/wiki/Roche_lobe)
- [Brown dwarf (NASA Exoplanets)](https://science.nasa.gov/exoplanets/brown-dwarfs/)
- [Stellar kinematics (Wikipedia)](https://en.wikipedia.org/wiki/Stellar_kinematics)
- [Peculiar velocity (Wikipedia)](https://en.wikipedia.org/wiki/Peculiar_velocity)
- [Open cluster (Wikipedia)](https://en.wikipedia.org/wiki/Open_cluster)
- [Stellar population (Wikipedia)](https://en.wikipedia.org/wiki/Stellar_population)
- [Dark matter halo / subhalo (Wikipedia)](https://en.wikipedia.org/wiki/Dark_matter_halo)
- [RR Lyrae variable (Wikipedia)](https://en.wikipedia.org/wiki/RR_Lyrae_variable)
- [Velocity dispersion (Wikipedia)](https://en.wikipedia.org/wiki/Velocity_dispersion)
- [Belokurov et al. 2007, "The Orphan Stream"](https://iopscience.iop.org/article/10.1086/511302)
- [Koposov et al. 2019, "Piercing the Milky Way: an all-sky view of the Orphan Stream"](https://academic.oup.com/mnras/article/485/4/4726/5318650)
- [Sculptor Dwarf Galaxy (Wikipedia)](https://en.wikipedia.org/wiki/Sculptor_Dwarf_Galaxy)
- [Draco Dwarf (Wikipedia)](https://en.wikipedia.org/wiki/Draco_Dwarf)
- [Walker, "Dark Matter in Milky Way Dwarf Satellites" (NED review)](https://ned.ipac.caltech.edu/level5/Sept17/Walker/Walker5.html)
- [Ibata, Gilmore, & Irwin 1994, *Nature* 370, 194 — Sagittarius dwarf discovery](https://www.nature.com/articles/370194a0)
- [Sagittarius Stream (Wikipedia)](https://en.wikipedia.org/wiki/Sagittarius_Stream)
- [Dwarf spheroidal galaxy (Wikipedia)](https://en.wikipedia.org/wiki/Dwarf_spheroidal_galaxy)
- [Spiral galaxy (Wikipedia)](https://en.wikipedia.org/wiki/Spiral_galaxy)
- [Milky Way (Wikipedia)](https://en.wikipedia.org/wiki/Milky_Way)
- [Density wave theory (Wikipedia)](https://en.wikipedia.org/wiki/Density_wave_theory)
- [H II region (Wikipedia)](https://en.wikipedia.org/wiki/H_II_region)
- [Orion Nebula (Wikipedia)](https://en.wikipedia.org/wiki/Orion_Nebula)
- [Cosmic dust (Wikipedia)](https://en.wikipedia.org/wiki/Cosmic_dust)
- [Proper motion (Wikipedia)](https://en.wikipedia.org/wiki/Proper_motion)
- [Gaia mission (ESA)](https://www.esa.int/Science_Exploration/Space_Science/Gaia)
- [High-velocity cloud (Wikipedia)](https://en.wikipedia.org/wiki/High-velocity_cloud)
- [Galactic bulge (Wikipedia)](https://en.wikipedia.org/wiki/Galactic_bulge)
- [Sagittarius B2 (Wikipedia)](https://en.wikipedia.org/wiki/Sagittarius_B2)
- [Belloche et al. 2013, A&A 559, A47 — Sgr B2 molecular line survey](https://www.aanda.org/articles/aa/full_html/2013/11/aa21956-13/aa21956-13.html)
- [Globular cluster (Wikipedia)](https://en.wikipedia.org/wiki/Globular_cluster)
- [Active galactic nucleus (Wikipedia)](https://en.wikipedia.org/wiki/Active_galactic_nucleus)
- [Urry & Padovani 1995, PASP 107, 803 — AGN unified model](https://iopscience.iop.org/article/10.1086/133630)
- [Galactic Center (Wikipedia)](https://en.wikipedia.org/wiki/Galactic_Center)
- [Fermi Bubbles (Wikipedia)](https://en.wikipedia.org/wiki/Fermi_bubbles)
- T5: with each entry above

---

## The facts behind the quiet lines (T1 to T5)

Checked 2026-12-24. The lines themselves are in [voice-samples.md](voice-samples.md).

- **T1, the oldest light: from every side.** The cosmic background radiation set out about 380,000 years after the beginning, 13.8 billion years ago, long before the first stars. It arrives almost equally from all directions. The sun formed 4.6 billion years ago, inside it. Today it stands at 2.7 kelvin, 2.7 degrees above absolute zero. *Planck 2018 results I (arXiv 1807.06205); Fixsen 2009 for the temperature*
- **T1, Sound inside the sun.** Sound waves made by the boiling gas are trapped inside the sun, because they bend and reflect back near the surface. Patches of the surface move up and down with a typical period of five minutes, about 3 thousandths of a swing per second. It happens in patches, not everywhere in step. *NASA Marshall, Helioseismology page (solarscience.msfc.nasa.gov); NASA JPL on Ulysses*
- **T1, Water older than the sun.** The share of heavy hydrogen in Earth's water cannot be explained by water made only around the young sun. The models give at least 7 percent of the ocean water as ice from the cloud before the sun, and 30 to 50 percent if that cloud was like the ones observed today. In 2025 the same inheritance was measured in the disk around the young star V883 Orionis. In liquid water the molecules constantly swap their hydrogen, so it is the water as a substance that is older, not each single molecule. *Cleeves et al. 2014, Science (arXiv 1409.7398); Leemker et al. 2025, Nature Astronomy (arXiv 2510.19919)*
- **T1, A comet on its way back.** Halley's Comet reached its farthest point, 35 times the Earth's distance from the sun, on 9 December 2023. It passes the sun next on 28 July 2061. That is 37.6 years for the way in. One full orbit takes about 75 years. By own calculation it comes closer than Neptune's distance around 2041. Both lines stay true until 2061. *Orbit data as reported by EarthSky and Universe Today, December 2023, and Wikipedia, Halley's Comet. Own calculation for 2041*
- **T2, The nearest star has hardly begun.** Proxima Centauri is about 4.85 billion years old, with an uncertainty of about a billion years. The sun is 4.6 billion. The sun shines steadily for about ten billion years, Proxima for about four trillion, so it has used about a thousandth of its time. *Wikipedia, Proxima Centauri, with the literature named there; Barnes et al. 2016 (arXiv 1608.06919) for the age and its uncertainty*
- **T2, the oldest light: the space between is full.** At 2.725 kelvin there are 411 background photons in every cubic centimeter. The thin cloud around the sun has about 0.3 hydrogen atoms in the same space, the hot gas beyond it far fewer. A thimble holds about two and a half cubic centimeters, which makes about a thousand photons and less than one atom. *Fixsen 2009 (temperature; photon number recalculated from it); OpenStax Astronomy 20.6 (gas density)*
- **T2, One star among others.** Counts give on average at least one planet per star, and about two and a half close-in ones for small red stars. These are averages, so how many stars have none is not known exactly. "Planets are the rule, not the exception" is the accepted summary. Seen from the nearest star the sun would be among the brightest in the sky. From sixty light-years it would be of magnitude 6.2, just at the limit of the naked eye. *Cassan et al. 2012, Nature (arXiv 1202.0903); Dressing and Charbonneau 2015 (arXiv 1501.01623). Brightness: own calculation*
- **T2, Around the galaxy.** At today's distance and speed the sun needs roughly 210 to 230 million years for one orbit, which makes 20 to 22 orbits in 4.6 billion years. If the sun was born closer to the center, as some studies find, it was a few more. Neighboring stars differ from it in speed by tens of kilometers a second. In one orbit that carries them thousands of light-years apart. *Reid et al. 2019, ApJ 885, 131 (arXiv 1910.03357): 8.15 kiloparsecs, 236 km/s. Own calculation for the turns and the drift*
- **T2, Seen only as we were.** Light from the sun reaches Proxima Centauri after 4.2 years. The neighborhood in the arrival line of T2 reaches sixty light-years out. Light needs time to arrive anywhere, so every view shows the past. In four years the sun moves on by billions of kilometers. *Distance from Gaia; speed of light. Own calculation*
- **T3, Older than our beginning.** The stars of dwarf galaxies like Draco, Ursa Minor and Sculptor are mostly 11 to 13 billion years old. The sun is 4.6 billion years old. The difference is about six and a half to eight and a half billion years. *Dolphin 2002, seven dwarf spheroidals (arXiv astro-ph/0112331); Sato et al. 2025 on Ursa Minor (arXiv 2505.13161); Aparicio et al. 2001 on Draco (arXiv astro-ph/0108159)*
- **T3, A quiet year.** Among old stars only one common kind of explosion is left, a white dwarf that ignites. For old stars the measured rate is about 2 to 10 in a hundred trillion per year for each solar mass. For a galaxy of a few million suns that gives one in several million to some tens of millions of years. *Maoz et al. 2012 (arXiv 1206.0465) and Maoz and Mannucci 2012 (arXiv 1111.4492). Own calculation for a galaxy this small*
- **T3, the oldest light: when space was warm.** Between 10 and 17 million years after the beginning, the background radiation stood between 0 and 100 degrees Celsius everywhere. By then it was infrared, so to an eye space was dark. There was only thin gas, and the gas itself was already cooling faster than the light. The first stars came later, the very earliest perhaps after 30 million years, most after a hundred million or more. *Loeb 2014, The Habitable Epoch of the Early Universe (arXiv 1312.0613); Pritchard and Loeb and others on the gas cooling away from the light at about 150 times stretching*
- **T3, No new stars.** Ursa Minor and Sculptor made nearly all their stars in one early burst that was over roughly ten billion years ago. Studies differ by a few billion years, and in Draco a small part of the stars may be younger. Searches for hydrogen in such galaxies near the Milky Way find practically none. *Bettinelli et al. 2019 (arXiv 1906.07042) and de los Reyes et al. 2022 (arXiv 2110.01690) on Sculptor; Sato et al. 2025 on Ursa Minor (arXiv 2505.13161); Spekkens et al. 2014 on the missing hydrogen (arXiv 1410.0028)*
- **T3, Always on the way.** Stars in such a galaxy swing through it in all directions, at about nine kilometers a second. Draco's bright part is about 1,400 light-years across, which gives 47 million years for one crossing. In twelve billion years that makes a little more than a hundred trips there and back. A few stars go around rather than through. *Size and speeds of Draco from Walker et al. 2009 and McConnachie 2012. Own calculation for the times, repeated*
- **T3, Burned out and still warm.** Stars up to about eight times the sun's mass leave a white dwarf that only cools. The oldest known ones, after 11 to 12 billion years, are still at three to four thousand degrees. No fully cold one can exist yet. The heaviest stars, about one in twenty of those that have ended, left neutron stars or black holes instead. *Wikipedia, Black dwarf and WD 0346+246, with the literature named there. The one in twenty is own calculation*
- **T3, What passes through us.** Neutrinos parted from all other matter about one second after the beginning. About 340 of them are in every cubic centimeter of space. They almost never touch anything, and only gravity bends their paths a little. So far they are known only from their traces in the background radiation and in the first elements, not caught one by one. *Wikipedia, Cosmic neutrino background and Neutrino decoupling; Planck 2018 for the indirect evidence*
- **T4, The star we began as.** From a hundred light-years the sun would be of magnitude 7.3. The naked eye reaches about 6 to 6.5. The sun lies in the Local Arm. *Absolute magnitude of the sun, 4.83; Xu et al. 2016 on the Local Arm (arXiv 1610.00242). Own calculation, repeated*
- **T4, Planets without a star.** Such planets show themselves for hours when they bend the light of a star behind them. One count gives about 21 for every star, with a range from 8 to 44, and it includes planets very far from a star. A model from 2025 gives about 1.2. Both are uncertain, which is why the lines say "may" and "perhaps". *Sumi et al. 2023, Astronomical Journal (arXiv 2303.08280); Guo, Ida and Ogihara 2025 (arXiv 2511.03246)*
- **T4, the oldest light: the first thing in its way.** Only about 5 in 100 of these photons have hit anything since they set out. Some newer analyses allow up to about 9. The rest came straight through. A very small part is taken up by dust and gas in an arm like this. *Planck 2018: optical depth 0.054 (arXiv 1807.06205). The 5 in 100 follow from it by own calculation*
- **T4, Gas that has to wait.** Clouds in galaxies like ours last about 5 to 30 million years. Between 1 and 10 percent of their gas becomes stars. Then the young stars drive the rest apart. *Chevance et al. 2020 (arXiv 1911.03479): 10 to 30 million years; Kim et al. 2022, 54 galaxies (arXiv 2206.09857): 5 to 30 million years, 1 to 8 percent*
- **T4, Light of exploded stars.** In our galaxy a heavy star explodes about once or twice in a hundred years, nearly always in or near an arm. An arm is tens of thousands of light-years long. So at any time the light of a good number of explosions, probably dozens, is on its way along it. Dust hides much of it from the eye. *Rozwadowska et al. 2021: 1.63 in a hundred years, give or take 0.46 (arXiv 2009.03438). Own calculation for the light on its way*
- **T4, Stars begin in the cold.** The dense knots of gas that become stars are at about 8 to 15 kelvin, also where heavy stars form. In warmer gas the pressure holds small knots up against their own gravity. The very oldest stars began in somewhat warmer gas, because the oldest light itself was then above ten kelvin. *Peretto et al. 2010 (Herschel, dark clouds with 8 to 15 kelvin); Enoch et al. 2008 (arXiv 0805.1075); ALMASOP 2021 (arXiv 2012.08737)*
- **T4, A core that is slowing.** The Vela pulsar is the core of an exploded star about 940 light-years from the sun, in our arm. It turns once in 89 thousandths of a second. The energy it loses by slowing lights the cloud Vela X. About every three years it jumps forward a tiny step, but even in such a year it loses more than it gains. Its age is uncertain: usually given as 11,000 years, with estimates from about 5,000 to several tens of thousands. *Wikipedia, Vela Pulsar; Weiler and Panagia 1980 on Vela X; Dodson et al. 2003 for the distance; Lyne et al. 1996, Nature 381, 497, for the doubt about the age*
- **T5, Small red stars.** About three of every four stars are red dwarfs. Even the larger ones burn for longer than the 13.8 billion years the universe has existed, the smallest for trillions of years, up to about twelve. *Adams, Laughlin and Graves 2004, Red Dwarfs and the End of the Main Sequence; Wikipedia, Red dwarf*
- **T5, the oldest light: the side we move toward.** The center of our galaxy moves at 565 kilometers a second (give or take 5) against the background radiation. Because of this motion the light ahead is about 0.005 degrees warmer than the average, one part in 530, and behind it is as much cooler. *Planck 2018 results I, Table 3 (arXiv 1807.06205). The part in 530 is own calculation, repeated*
- **T5, Waves in space itself.** In 2023 several groups found signs of gravitational waves that need years for one swing. They showed in the steady ticking of dead stars across our galaxy. The evidence is strong but, as of 2026, still just short of what physicists call a discovery. Pairs of giant black holes are the likeliest source, but this is not proven, so neither line names one. *NANOGrav 15-year data set, 2023 (arXiv 2306.16213); state in 2026: arXiv 2602.14014 and 2512.08666*
- **T5, New stars in a year.** Our galaxy turns about two suns' worth of gas into stars each year. Most new stars are smaller than the sun, so that makes about six or seven stars, one every seven or eight weeks. A newer measurement gives four to eight suns' worth, which would be about one star every two to four weeks. *Astronomy magazine, Ask Astro (six to seven stars a year); Evans et al. 2022, AAS Nova (1.65 to 1.9 suns a year); Siegert et al. 2023, as reported by Science News (four to eight suns a year). Weeks: own calculation*
- **T5, An atom that waits.** In a hydrogen atom the spin of the electron can turn over. The atom then gives off a radio wave 21 centimeters long. Left to itself, this takes 11 million years on average. The galaxy holds so much hydrogen that it glows in this wave all the time. The glow is radio light, which no eye can see. *Wikipedia, Hydrogen line: rate 2.9 x 10^-15 per second, which gives 11.0 million years (recalculated)*
- **T5, the oldest light: more than all the stars.** The light of all galaxies of all times, with the part that dust has turned into heat, carries about 20 times less energy than the background radiation. Older estimates reach up to a tenth. This compares what is left of both today. *Driver et al. 2016, ApJ 827, 108 (about 20 times smaller); Hauser and Dwek 2001 for the older, higher values*
- **T5, Still settling.** Every star in the disk moves up and down through it. The Gaia telescope found that many near the sun still do so partly in step, in a common spiral pattern. That is the trace of a disturbance about 200 to 900 million years ago, perhaps longer. The small Sagittarius galaxy is the main suspect. Newer data point to more than one disturbance, some perhaps from inside the galaxy. *Antoja et al. 2018, Nature; Hunt et al. 2022, Multiple phase spirals suggest multiple origins (arXiv 2206.06125); overview of the newer dates in arXiv 2501.12436*
