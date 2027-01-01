# T7, Local Supercluster: the facts, checked 31 December 2026

**Marks:** S sure, L likely, A argued, C own calculation. Gyr = billion years from now, Mly = million light-years.

**Where the catalogue values come from.** Strasbourg's servers are down after a security incident, and their own [front page](https://cds.unistra.fr/) names the mirrors. I used the one in South Africa for SIMBAD and VizieR. NED was down (503). Facts about single galaxies come mostly from Wikipedia or agency pages, not from the papers. Most papers were read as abstract or excerpt.

**Files to build from** (in `facts/`):
- `t7-galaxies.json`: place in supergalactic x, y, z (Mpc), size, tilt and color of every galaxy below
- `t7-filaments.json`: the 13 mapped threads around Virgo as points
- `calc.py`, `virgo.py`, `dirs.py`, `grp.py`: the sums

---

## 0. What has to change in the rough plan

| # | In the plan | What is true | Proposal |
|---|---|---|---|
| 1 | Virgo is "fifty-four million light-years" away | The newest measurement (Webb) gives 52.7 ± 0.8 ± 1.5 for the cluster and 53 for M87 ([Anand 2024](https://arxiv.org/html/2408.16810v2)) S | "fifty-three million" |
| 2 | *Local Sheet* holds NGC 6946 and Messier 101 | NGC 6946 belongs to another structure, the Pegasus Spur. M101 stands in the "fringes", 8 Mly above ([Tully, Nov 2026](https://arxiv.org/html/2611.07284)) S | Take **Messier 82 and Messier 64** instead. Both are on the ring of 2014 |
| 3 | The bow is simply there | That bow exists only for someone at our place (C). Seen from Andromeda's place the far galaxy would already stand 38 arc seconds beside where it has to be, and the bow's radius is 18 | An exception to ask the owner for: the picture shows it as seen *from our galaxy*. It is also a fine fact for a line |
| 4 | "The galaxy … will not reach us again" | Its old light goes on arriving for tens of Gyr. Only what it sends from now on never comes | "can no longer reach us" (§3) |
| 5 | Long number: 8.4 trillion, then "runs down with the clock" | The bow goes at 0.6 to 0.8 Gyr. Counted from today, the number would have to drop by a trillion at that moment | Let the value on the screen hold at the bow's moment and run from there (§5) |
| 6 | The number counts "places held together by their own pull" | 8.4 trillion is right only down to about 50 million suns. From 10 million up it is 37 trillion, from 100 million 4.4 (C) | Put the lower limit into the glossary |
| 7 | M87* weighs 6.5 billion suns | By its ring 6.5 ± 0.7. By its stars 5.38 ± 0.26, newest with Webb ([Nov 2026](https://arxiv.org/abs/2611.05486)) A | In text "more than five billion" |
| 8 | gameplay-design: Virgo alone about 1.2 × 10¹⁵ | 6.3 to 7.4 × 10¹⁴ ([Kashibadze 2020](https://arxiv.org/abs/2002.12820)) S | Correct it |
| 9 | Two tiny spirals during all of T7 | By 3 Gyr Andromeda is well under 1 Mly away instead of 2.5 (C, rough) | Let the two draw together, or keep the picture at "today" and say so in the plan |
| 10 | T10: Messier 83, Centaurus A, IC 342, Messier 81 go one by one | Tully 2026: Centaurus A and M83 "will surely merge", M81 and IC 342 likely | Not T7, but to be solved before T10 |
| 11 | T9: the group around Messier 106 goes on its own | The same paper: the groups of M106, M51 and NGC 5055, and probably M101, will fall **into Virgo** | For T9. My simple sum says less (§2), so A |

---

## 1. The cards

Directions are seen from our galaxy. Colors are B minus V, freed of dust where RC3 gives it: about 0.95 gold, 0.75 cream, 0.55 white with blue arms, 0.45 blue-white. Sizes are RC3 (the edge at 25 mag) times distance.

### Local Sheet, 8 levels: recommended list and order
All stand close to one plane. From T6 the ring already has NGC 4945, Centaurus A, Circinus and M83.

| | Galaxy | Mly | SGL / SGB | Size, thousand ly | Kind, color | A fact |
|---|---|---|---|---|---|---|
| 1 | IC 342 | 11.3 (A: 7 to 13) | 11 / 0 | 70, more without our dust | Open spiral, face-on, blue-white | Hidden behind the dust of our own disc |
| 2 | Messier 81 | 11.8 to 12.1 | 41 / 1 | 94 | Spiral, gold heart (0.82) | Gas bridges lead to M82 and NGC 3077 |
| 3 | Messier 82 | 11.5 | 41 / 1 | 38 | Edge-on, dusty (0.89), red plumes of gas | Its middle makes stars ten times as fast as our whole galaxy |
| 4 | NGC 253 | 11.8 | 272 / −5 | 94 | Spiral, nearly edge-on, dusty (0.85) | Its new stars blow its own gas out |
| 5 | Messier 94 | 14.2 | 76 / 9 | 46 | Bright ring of young stars round a cream heart (0.72) | |
| 6 | Messier 64 | 14.2 | 96 / 6 | 41 | Cream (0.71), one dark band | Two discs of gas turn against each other |
| 7 | Maffei 1 | about 18.7 | 359 / 1 | about 125 (L) | Large elliptical, gold | Nobody knew it before 1967; our dust dims it about 75 times |
| 8 | Messier 106 | 24.7 (the surest of all) | 69 / 6 | 134 | Spiral (0.55) | As large as Andromeda. Probably falls into Virgo one day. We do not |

- **Distances:** [Cosmicflows-4](https://vizier.idia.ac.za/viz-bin/VizieR?-source=J/ApJ/944/94); [PHANGS](https://ar5iv.labs.arxiv.org/html/2012.00757) for IC 342 (3.45 Mpc). Cosmicflows-4 itself has 2.24 Mpc for IC 342, out of line with everybody else.
- **Maffei 1** has no good distance of its own. 18.7 is that of its neighbor Maffei 2 ([Anand 2019](https://ar5iv.labs.arxiv.org/html/1901.05981)). Most encyclopedias still say 9 to 11.
- **M106** is in the Local Sheet as Tully uses the name in 2026. By [McCall 2014](https://arxiv.org/abs/1403.3667), whose sheet ends about 17 Mly from the ring's middle, it would be outside. The strict alternative is Maffei 2, which makes exactly McCall's twelve together with T6's four.
- **The ring:** 3.75 Mpc in radius, the sheet only ±0.23 Mpc thick. A study of [2026](https://arxiv.org/abs/2602.21008) finds such a ring very unusual in simulations (more than 2.7 sigma).
- **Single facts:** Wikipedia pages of each galaxy.

### Fornax Cluster, 8 levels
The cluster is 62.9 Mly away, ± 2.3 ([Webb 2024](https://arxiv.org/html/2405.03743v2)), at SGL 262.5, SGB −42.1, with (7 ± 2) × 10¹³ suns. It stands **on the other side of us from Virgo**, 132 degrees away from it and 106 Mly from it. Order from the rim inward. Offsets are from NGC 1399 on the sky, position angle from north over east. I put all of them at the cluster's distance.

| | Galaxy | Offset | Size | Kind, color | A fact |
|---|---|---|---|---|---|
| 1 | Group of NGC 1316 (Fornax A) with 1317, 1310, 1326 | 3.6°, 240° = 4.0 Mly | 220 | Round, dusty, gold (0.87); 1310 blue-white | Falls in for the first time. Thin hot gas already joins it to the cluster ([eROSITA 2025](https://arxiv.org/html/2503.02884)) |
| 2 | NGC 1350 | 2.4°, 320° = 2.6 Mly | 96 | Ringed spiral (0.77) | Membership L |
| 3 | NGC 1365 | 1.2°, 235° = 1.3 Mly | 205 | Great barred spiral (0.59) | One of the largest spirals known |
| 4 | NGC 1427A | 0.38°, 118° = 0.4 Mly | 42 | Irregular, blue | A tail of gas 230,000 ly long ([MeerKAT 2024](https://arxiv.org/html/2407.09082v1)) |
| 5 | NGC 1380 | 0.63°, 319° = 0.7 Mly | 88 | Lenticular, edge-on, gold (0.92) | Dust disc in its middle |
| 6 | NGC 1387 | 0.32°, 260° = 0.35 Mly | 52 | Lenticular, round, gold (0.98) | A bridge of stars leads to NGC 1399 |
| 7 | NGC 1404 | 0.16°, 152° = 0.18 Mly | 61 | Elliptical, gold (0.95) | Passed NGC 1399 about 1.2 Gyr ago and is close to coming past again ([Sheardown 2018](https://www.arxiv.org/abs/1809.02134)) |
| 8 | NGC 1399 | center | 127, halo past 1,200 | Elliptical, gold (0.95) | 60 percent of its light is in its halo, mostly from others ([Iodice 2016](https://arxiv.org/abs/1602.02149)) |

Fornax A's group weighs about half as much as the cluster itself (group catalogue, 3.6 against 7.4 × 10¹³).

### Virgo Cluster, 15 levels
Center M87 at SGL 102.9, SGB −2.3. Offsets from M87. Recommended order from the rim inward: many spirals first, gold last.

| | Galaxy | Mly | Offset, angle | Size | Kind, color | A fact |
|---|---|---|---|---|---|---|
| 1 | M61 | 55 ± 10 | 8.2°, 196° = 7.6 Mly | 104 | Face-on spiral, blue-white (0.50) | Eight exploding stars seen in it. It stands where galaxies stream in from the south |
| 2 | M85 | 58 | 5.9°, 347° = 5.5 | 119 | Lenticular, gold (0.88) | Shells left by a merger |
| 3 | M98 | 53 ± 5, poor | 4.8°, 302° = 4.5 | 151 | Spiral almost from its edge (0.59) | Comes toward us |
| 4 | M49 | 53.8 | 4.4°, 183° = 4.1 | 160 | Elliptical, gold (0.95) | The brightest of all. Head of its own half of the swarm |
| 5 | M100 | 49.6 ± 1.6 | 3.9°, 331° = 3.6 | 107 | Two great arms (0.65) | |
| 6 | M99 | 43 ± 9 | 3.6°, 305° = 3.3 | 67 | One arm drawn out (0.51) | Falls in for the first time, fast |
| 7 | M60 | 53.2 | 3.3°, 105° = 3.0 | 115 | Elliptical, gold (0.95) | Black hole of 4.5 billion suns. A spiral stands before or behind it |
| 8 | M59 | 47.9 | 2.8°, 105° = 2.6 | 75 | Elliptical, long, gold (0.92) | Its core turns against the rest |
| 9 | M91 | 52.9 ± 1.2 | 2.4°, 28° = 2.2 | 83 | Strong bar (0.76) | Little gas left |
| 10 | M88 | about 53, poor | 2.0°, 8° = 1.9 | 106 | Tilted spiral (0.60) | Nearest to the center in 0.2 to 0.3 Gyr, so *within T7* |
| 11 | M58 | 64 to 68 | 1.8°, 109° = 1.7 | 117 | Barred spiral, pale (0.74) | Has lost much of its gas |
| 12 | M90 | 51 ± 8 | 1.7°, 62° = 1.5 | 143 | Spiral with smooth, empty arms (0.59) | Its gas trails behind it for 260,000 ly |
| 13 | M84 | 56.4 | 1.5°, 290° = 1.4 | 106 | Round, gold (0.94) | Two jets |
| 14 | M86 | 55 (Webb), 62 by another method | 1.3°, 296° = 1.2 | 143 | Elliptical, gold (0.90) | Falls through at 1,550 km/s, *toward* us |
| 15 | M89 | 50.2 | 1.2°, 82° = 1.1 | 75 | Almost perfectly round, gold (0.94) | Shells and a stream of stars |

- **Sources:** M49, 59, 60, 84, 86, 89 and 87 from [Webb](https://arxiv.org/html/2408.16810v2), ± 2 Mly each. The spirals from [PHANGS](https://ar5iv.labs.arxiv.org/html/2012.00757). M85 from Cosmicflows-4. M98 from [NGVS 2024](https://arxiv.org/html/2403.16235).
- **Depth is weak for the spirals.** Draw their true places on the sky and a depth of a few Mly. M58 and M99 at their listed distances would stand outside the swarm.
- **Members known:** 3,680, in a survey published in [October 2026](https://mauinow.com/2026/10/21/canada-france-hawai%ca%bbi-telescope-discovers-more-than-2100-previously-unknown-galaxies/) (press). Older texts say 1,300 to 2,000.
- **Stars between its galaxies:** 7 to 15 percent of its light, old and reddish ([Mihos 2017](https://arxiv.org/abs/1611.04435)).

### Messier 87 and its black hole
| | Value | |
|---|---|---|
| Distance | 53 Mly | S |
| The galaxy | 129,000 ly to the usual edge, faint halo to 490,000; gold (0.93); about 12,000 globular clusters | S |
| | Swallowed a medium-sized galaxy, probably a spiral, in the last billion years ([ESO](https://eso.org/public/news/eso1525/)) | L |
| Mass of the hole | 5.4 or 6.5 billion suns | A |
| Ring | 43.9 ± 0.6 millionths of an arc second, the same in 2017, 2018 and 2021 ([EHT 2025](https://arxiv.org/abs/2509.24593)): about 715 times Earth to Sun, four light-days across | S |
| What changes | The bright side wanders from year to year. The spiral of its magnetic fields had turned the other way round by 2021 | S |
| Gas once around | 9 to 34 days by spin and mass (C); at Sagittarius A* minutes | L |
| Spin | About 0.8, probably more ([2025](https://arxiv.org/pdf/2505.17035)); other methods only exclude near zero | A |
| Jet | At least 5,000 ly, almost light speed, points nearly at us. In 2021 its foot was seen at the ring for the first time. Webb saw the faint one on the other side, about 6,000 ly out ([2025](https://arxiv.org/html/2507.18716v2)) | S |
| Jet sways in 11 years | Found in 2023. A [December 2026 paper](https://arxiv.org/abs/2612.06406) says 16 years are too few to know | A |

The well-known orange is not its color. The ring was seen in radio waves. To an eye the jet would be blue-white beside golden stars.

---

## 2. What else one sees

- **Shape.** Virgo holds 20 percent of the bright galaxies, a flat disc 40, loose clouds the other 40; the disc's sides are as 6 : 3 : 1 ([Tully 1982](https://ui.adsabs.harvard.edu/abs/1982ApJ...257..389T/abstract)). About 147 Mly across ([Wikipedia](https://en.wikipedia.org/wiki/Virgo_Supercluster)). We stand near its edge. S
- **The Local Void** begins 3 Mly from us, covers 40 percent of our sky and is about 225 × 165 × 195 Mly, on the + side of SGZ. Most of the matter in our galaxy must have come out of it ([Tully 2019](https://ar5iv.labs.arxiv.org/html/1905.08329)). S
- **We stand in a thread** stretched toward Virgo and pressed by the void ([Libeskind 2015](https://arxiv.org/abs/1503.05915)). That it runs on to Fornax I found only in Wikipedia: A.
- **13 mapped threads** around Virgo ([Castignani 2022](https://arxiv.org/abs/2110.13797)). The nearest to us is the Ursa Major Cloud: 67 Mly long, from 12 Mly beside us toward Virgo. The W-M sheet behind Virgo does not feel it ([Kim 2016](https://arxiv.org/abs/1611.00437)).
- **We move away from Virgo** at about 1,070 km/s: one light-year every 280 years. Without its pull it would be 135 (± 50) to 185 km/s more. So it has slowed us by roughly a tenth to a seventh. S
- **What stays bound to it:** by a simple sum what is now within 27 Mly of it (C). Tully 2026 says up to 39. We are at 53, so out either way. S
- **What falls in during T7** (to 3 Gyr): what is now within about 14 Mly of it (C). In the group catalogue that is 7 larger groups with some 90 galaxies, and 9 groups around Fornax. About 16 in all is the order of what a player can catch. They come along threads, many from the south. The group of NGC 4636 arrives within 0.5 to 1 Gyr.
- **The mist is real:** about three quarters of all ordinary matter is thin gas between the galaxies ([Connor 2025](https://www.arxiv.org/abs/2409.16952)). On average one atom in four cubic meters (C). Around Virgo it was seen once, tentatively, and it gives practically no light: this is "light no eye can see".
- **What "emptying" is in truth:** by the bow all loose matter is 1.15 times thinner, by 3 Gyr 1.8 times, and most of that is growing space (C). Falling together takes only what is close to a cluster. So: the mist beside a knot goes into it, the rest only thins.
- **The swarm is not still.** By 3 Gyr Virgo's galaxies have crossed it about once. Today's places are true only today.

**What T8 shows behind it** (distances rounded, from general knowledge):

| | SGL / SGB | Mly | |
|---|---|---|---|
| Coma, with Leo beside it | 90 / 8, 92 / −11 | 320, 310 | **Right behind Virgo**, 17 and 13 degrees from it |
| Centaurus | 156 / −11 | 126 | |
| Shapley | 149 / −1 | 650 | |
| Hydra | 139 / −38 | 173 | |
| Perseus | 348 / −14 | 238 | Almost opposite |

**For the view.** Virgo, we and Fornax make a slightly bent line, we in the middle. Seen from the side, an upright phone can have Virgo on top, us in the middle, Fornax below, and the bow on Fornax's side (22 degrees from it, 137 from Virgo). Looking straight at Virgo from our side, the bow would be behind the camera.

---

## 3. The bow

**It is RCSGA 032727-132609, and I found no better one.** Nothing in Eridanus nearer to our edge has a bow.

| | | |
|---|---|---|
| Where | Right ascension 51.86°, declination −13.44°; SGL 291.9, SGB −39.8 | S |
| The galaxy | Redshift 1.703; light left 10 Gyr ago; really **two galaxies merging**, making stars fast, hence blue ([Wuyts 2010](https://arxiv.org/abs/1005.2621), [2014](https://arxiv.org/abs/1312.1564)) | S |
| The cluster in front | RCS2 032727-132623, redshift 0.564; light left 5.6 Gyr ago; about 10¹⁵ suns. It stays in reach until 14 to 15 Gyr (C) | S |
| How it looks | A thin arc, [nearly 90 degrees](https://science.nasa.gov/asset/hubble/hubble-sees-giant-lensed-galaxy-arc/), 38 arc seconds long (a fiftieth of the moon's width), west of the cluster's center; blue with a few reddish knots | S |
| Seen **five times** | Three images side by side make the arc, a small one stands on the other side, a fifth hides in the light of the middle galaxy ([Sharon 2012](https://ar5iv.labs.arxiv.org/html/1202.0539)) | S |
| Last signal that can reach us | **0.82 Gyr** (Planck), **0.63** (DESI), 0.73 (fast expansion). Its own motion changes that by 0.01 | C, L |

**What is lost.** Not the picture. Whatever happens there after that moment never arrives here. The old light goes on coming, redder and weaker, almost for ever, and at last seems to stand still ([Loeb 2001](https://arxiv.org/abs/astro-ph/0107568)). By 3 Gyr one would hardly see a difference. The minute in which it goes dark is the game's haste. All five images have to go, so the small one opposite goes, too. "From end to end" is not wrong: the images take different ways, and the same moment arrives by them decades apart (C, rough).

**The owner's line, word for word**
- *"The Eridanus Reach has fallen below causal threshold."* True only if the name means the **outermost** part of our reach toward Eridanus. If it means the whole part toward Eridanus, almost all of it is still there. Proposal: change the glossary, not the line.
- *"The galaxy whose light was bent there will not reach us again."* "Light was bent there" is true. The rest is doubtful (§0, 4). Smallest change: *"can no longer reach us."* Their decision.
- *"We had not been counting."* Nothing to check.
- **Minus one** is true: two galaxies becoming one are one bound place.

**What the quiet line before it may truly say** (facts, not finished text; none hints at a loss):
- Toward Eridanus stands a thin blue bow. It is one galaxy, and we see it five times.
- A cluster in front bends its light around itself.
- The light of both left before our first sun was lit (10 and 5.6 Gyr ago; the Sun is 4.6).
- From nowhere else in this picture would it be a bow.

---

## 4. Time

| True age | Purchase (proposal) | What happens |
|---|---|---|
| 0 | The flight to M87* | All of it as it is today |
| 0.2 to 0.3 | 8 to 10 | M88 nearest to the middle of Virgo |
| 0.5 to 1 | 18 on | The group of NGC 4636 arrives in Virgo |
| **0.7** | **24: the bow** | About 0.03 Gyr each purchase up to here. Oldest light 2.60 K, today 2.73 |
| 1 to 1.8 | 25 to 27 | Our first sun is 10 to 18 percent brighter; the third planet loses its seas ([3D models: not before 1.5](https://www.smithsonianmag.com/smart-news/weve-got-15-billion-years-left-habitable-earth-180949360/); [about 1.8](https://arxiv.org/pdf/2605.22404)) L |
| 2.4 (1.6 to 3.6) | about 30 | The Large Cloud falls into our galaxy ([Cautun 2019](https://arxiv.org/abs/1809.09116)) L |
| **3** | *Consolidate* | Oldest light 2.23 K. Virgo at 64 Mly instead of 53. Our sun 35 percent brighter |

- **Andromeda** is 2.3 Mly away at the bow, about 1.5 at 2 Gyr, and 0.4 to 0.9 at 3 (C, simple model; the true value is probably larger). One galaxy with us after 5.1 Gyr, 94 percent within ten ([Wu, Dec 2026](https://arxiv.org/abs/2612.10982)); about 6 to 7 in every run ([Wempe and Laporte, Dec 2026](https://arxiv.org/abs/2612.35499)). [Sawala](https://arxiv.org/abs/2612.07969) finds the new data hard to fit with the known mass. So nothing meets in T7.
- **Star birth** goes on in T7. Galaxies that fall into Virgo lose their gas and turn from blue to gold. Blue goes first, truly.
- **The big if.** All dates need dark energy to stay as it is. DESI leans 3.1 sigma toward a weakening one; a new DESI analysis of [July 2026](https://www.desi.lbl.gov/2026/07/30/new-desi-dr2-lyman-alpha-results-shed-light-on-dark-energy/) fits the standard picture again. Open, more in 2027.

---

## 5. The long number

- **What it counts:** places held together by their own pull, from about 50 million suns up, that can still be reached. My rerun of the earlier script gives 8.3 trillion (Planck) and 7.7 (DESI), so 8,419,302,776,043 may stay. True to a factor of two.
- **How it falls** (C). Left as the plan has it; right with the value starting at the bow, which I recommend, because nothing jumps:

| Gyr | From today | From the bow | Lost a year |
|---|---|---|---|
| 0 | 8.42 trillion | 8.42 | |
| 0.7 | 7.42 | **8.42** | 1,340 / 1,520 |
| 1 | 7.03 | 8.0 | 1,260 / 1,430 |
| 2 | 5.88 | 6.7 | 1,050 / 1,190 |
| **3** | **4.92** | **5.6** | 870 / 990 |
| 73 | 28 million | 31 million | |
| 100 | 264,000 | 300,000 | |

- "About 5 trillion after T7" holds either way.
- *"More than a thousand go every year. It was so before, too."* True almost to the end of T7 if the value starts at the bow, otherwise only until about 2.2 Gyr. "About a thousand" is safe in both.

---

## 6. The mass

**About 10¹⁵ suns is right**, good to about half. Literature: about 10¹⁵ to 1.5 × 10¹⁵. Own sum of all larger groups: 0.8 × 10¹⁵ within 53 Mly of us, 1.2 within 65. Virgo alone has 6.3 to 7.4 × 10¹⁴, Fornax 0.7, our group 0.05.

---

## 7. A dozen true facts for whoever writes the lines

1. Of everything that leaves Virgo behind, we are slowed the way one is slowed by what cannot stop one: a tenth less speed, and still away. One light-year further every 280 years.
2. M86, M90 and M98 come toward us, out of a swarm that leaves us. They fall through Virgo faster than Virgo goes.
3. Messier 106, as large as Andromeda and only half as far from us as Virgo, will probably fall into Virgo. We will not.
4. Almost everything in our galaxy once came out of the emptiness beside us. It begins three million light-years away and covers four tenths of our sky.
5. The bow is one galaxy seen five times.
6. From no other galaxy in the picture is it a bow. Only here do the two stand one behind the other.
7. The light of the bow left before our sun was lit. So did the light of the cluster that bends it.
8. In Virgo, between the galaxies, there are stars that belong to none of them.
9. M90 still has its arms, but almost no gas to fill them. What it lost trails behind it for a quarter of a million light-years.
10. At the black hole of our own galaxy gas goes round in minutes. At M87's it takes days to weeks.
11. The ring of M87* is four light-days wide and kept its size in every year it was measured. Only its light wanders.
12. Three quarters of all ordinary matter is in no galaxy at all: one atom in four cubic meters.
13. When the long number falls for the first time, about four more places have gone within that same day (C).

---

**Not checked, or weak:** the distances behind "what T8 shows"; the size of Maffei 1; whether NGC 1350 belongs to Fornax; the color of NGC 1427A (no measured value); the depth of most Virgo spirals; how far Andromeda is at 3 Gyr. The places and depth in the two files have these same weaknesses.
