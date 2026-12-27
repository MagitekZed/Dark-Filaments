// ui/clinicalDescriptions.ts — the persistent clinical one-line upgrade
// descriptions (Two-voice UI rule: the CLINICAL register).
//
// These are the second of Dark Filaments' two voice registers. They are
// PRESENTATION, not engine content, so they live in the UI layer (the engine's
// `desc` fields are the OTHER register — the narrator's fading "we" prose, which
// relocates to the one-time first-purchase fade-in). The two registers do not
// cross.
//
// Clinical register (locked calibration): a card line states what the named
// object or phenomenon IS, present tense, as a field-guide caption would — real
// cosmology only, with one concrete measurement or mechanism where it adds
// precision. NO first or second person, NO agency (never the player pulling /
// holding / reaching), NO editorializing or feeling, NO metaphor that isn't
// literal physics, NO exclamation points. The quiet beauty is carried by the
// accurate specifics, never by sentiment.
//
// Drafted by the writer agent, grounded in Design Documents/science-glossary.md.
// T1–T6 (55 lines); T7+ attach as their tiers are built. A missing entry
// leaves the card without a text, never with invented prose.

export const CLINICAL_DESC: Record<string, string> = {
  // ── T1 Solar System ──
  'Solar Wind': 'Charged particles streaming outward from the stellar corona at roughly four hundred kilometers per second.',
  'Asteroid Belt': 'Rocky bodies orbiting between Mars and Jupiter, the largest a dwarf planet nine hundred and forty kilometers across.',
  'Stellar Coupling': "Gravitational interaction binding the planets to the Sun, which holds more than ninety-nine percent of the solar system's mass.",
  'Magnetosphere': 'The region around a body where its own magnetic field dominates, turning the solar wind aside at its edge.',
  'Orbital Resonance': 'Bodies whose orbital periods relate as a ratio of small integers, perturbing one another in step.',
  'Heliopause': "The boundary where the solar wind's pressure meets the interstellar medium, roughly a hundred and twenty times Earth's distance from the Sun.",
  'First Photons': "Light from hydrogen fusion, which begins as a star's core nears ten million kelvin.",

  // ── T2 Stellar Neighborhood ──
  'Stellar Kinematics': 'The three-dimensional motion of nearby stars, derived from proper motion, radial velocity, and parallax distance.',
  'Local Bubble': 'A cavity in the interstellar medium, about a thousand light-years across, filled with thin, million-degree gas.',
  'Microlensing': 'A foreground mass bending and briefly brightening the light of a star behind it.',
  'Roche Lobe Overflow': 'Matter spilling from one star through the inner Lagrange point onto its close companion.',
  'Brown Dwarf': 'A substellar body too light for sustained hydrogen fusion, glowing faintly in the infrared as it cools.',
  'Wolf-Rayet Star': 'A massive evolved star that has lost most or all of its hydrogen envelope, its winds reaching thousands of kilometers per second.',
  'Binary Partner': 'A companion star sharing a gravitationally bound orbit about a common center of mass.',
  'Peculiar Velocity': "A star's motion that remains after subtracting the bulk rotation of the galactic disk.",
  'Open Cluster': 'A few hundred to a few thousand stars, loosely bound, born from one molecular cloud.',
  'Moving Group': 'Stars dispersed across the sky that still share a common origin and space velocity.',

  // ── T3 Dwarf Spheroidal ──
  'Population II': 'Old, metal-poor stars formed in the early universe, before later generations enriched the gas.',
  'Subhalo': 'A smaller dark-matter halo bound within a larger one, its mass inferred from gravity alone.',
  'RR Lyrae': 'A pulsating horizontal-branch star, its period and brightness fixing distances across the halo.',
  'Velocity Dispersion': 'The spread of stellar line-of-sight velocities, a measure of total gravitating mass.',
  'Orphan Stream': 'A thin, cold stream of stars about a hundred and fifty kiloparsecs long, from a dwarf galaxy not yet identified.',
  'Sculptor Dwarf': 'A satellite galaxy eighty-six kiloparsecs out, holding two ancient stellar populations that differ in metal content and motion.',
  'Draco Dwarf': 'A satellite galaxy dominated by dark matter, with hundreds of solar masses for each solar mass in stars.',
  'Sagittarius Stream': 'Stars torn from a disrupting dwarf galaxy, wrapping more than once around the Milky Way.',

  // ── T4 Galactic Arm ──
  'Dust Lane Density': 'Interstellar grains mixed with molecular gas along a spiral arm, dense enough to block visible light.',
  'HII Region': 'A cloud of interstellar hydrogen ionized by the ultraviolet light of massive stars, as in the Orion Nebula.',
  'Proper Motion': "The transverse part of a star's motion, measured as an angular rate in arcseconds per year.",
  'Spiral Density Wave': 'A spiral pattern of higher density rotating at one angular speed, while disk stars and gas orbit through it.',
  'High-Velocity Cloud': 'A neutral gas cloud in the galactic halo whose velocity departs from disk rotation, as in Complex\u00a0C.',
  // Bought in seven levels, so it has to be true at every one of them.
  'Galactic Bulge': 'The dense central concentration of stars in a disk galaxy, extending well out of the disk plane.',
  'Sagittarius B2': "A star-forming molecular cloud near the Milky Way's center, with more than fifty distinct molecules identified, many organic.",
  'Globular Cluster': 'Tens of thousands to millions of Population II stars, gravitationally bound, densest at the core, with almost no gas.',
  'Active Nucleus': 'A galactic center emitting strong non-stellar radiation, powered by accretion onto a compact mass.',

  // ── T5 Galaxy ──
  'Galactic Rotation': 'The differential orbital motion of a galactic disk, inner stars completing each circuit sooner than outer ones.',
  'Stellar Halo': 'A sparse, extended distribution of stars surrounding the galactic disk, much of it accreted from smaller galaxies.',
  'Galactic Coupling': "Gravitational interaction binding a galaxy's disk, bar, and halo, with angular momentum exchanged between them.",
  'Galactic Fountain': 'Circulation of interstellar gas between the disk and the lower halo, driven by clustered supernovae.',
  'Satellite Galaxies': "Dwarf galaxies surrounding a more massive one, most of the Milky Way's giving off less light than a single blue supergiant star.",
  'Bar Structure': "An elongated stellar structure through a galaxy's inner disk, found in roughly two-thirds of nearby spiral galaxies.",
  'Fermi Bubbles': 'Paired lobes of gamma-ray emission, each reaching about twenty-five thousand light-years from the disk, attributed to a past outflow from the galactic center.',
  'Sagittarius A*': "The Milky Way's central supermassive black hole, its mass measured from the orbits of individual stars.",
  'Hot Coronal Halo': 'The hot, ionized phase of the circumgalactic medium, extending an estimated two hundred kiloparsecs from the galactic center.',
  'Dark Matter Halo': 'The extended gravitating mass that encloses a galaxy, inferred from orbital speeds its visible matter cannot account for.',

  // ── T6 Local Group ──
  'Local Group Coupling': 'Gravitational interaction binding the Milky Way, Andromeda, and more than a hundred smaller galaxies into one group.',
  'Circumgalactic Medium': 'Diffuse gas surrounding a galaxy far beyond its disk, detected around Andromeda out to nearly two million light-years.',
  'Classical Novae': 'Eruptions on white dwarfs, caused by the fusion of hydrogen drawn from a close companion star.',
  'Magellanic Clouds': 'Two irregular galaxies near the Milky Way, the larger containing the Tarantula Nebula, the most luminous star-forming region of the Local Group.',
  'Dwarf Galaxies': 'Galaxies of about a thousand to several billion stars, by number the most common type.',
  'Magellanic Stream': 'Gas drawn out of the Magellanic Clouds, spanning together with its Leading Arm about two hundred degrees of the sky.',
  'Andromeda': 'The largest galaxy of the Local Group, a spiral about a hundred and fifty thousand light-years across, two and a half million light-years from the Milky Way.',
  'Triangulum': 'The third-largest galaxy of the Local Group, a spiral without a central bulge, about sixty thousand light-years across.',
  'NGC 604': 'An HII region in the Triangulum Galaxy, about thirteen hundred light-years across, ionized by more than two hundred massive stars.',
  'Tidal Streams': 'Stars pulled out of galaxies by the tides of another, strung out in streams and shells.',
  'Council of Giants': 'Large galaxies arranged in a ring around the Local Group, at a radius of about twelve million light-years.',
};

export function clinicalDescFor(name: string): string {
  return CLINICAL_DESC[name] ?? '';
}
