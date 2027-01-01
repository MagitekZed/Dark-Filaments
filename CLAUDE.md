# Dark Filaments — Project Charter

> An idle game that disguises a meditation on entropy and loss. The player thinks they are building a galactic empire. They are bringing about the heat death of the universe. The one idea to protect through every change is the **course of the game**: up, up, up, the high point, the first thinning, cold, silent.

The owner is not a programmer and decides everything about the design: every rule, every line of text, every look.

---

## Where to look

| Document | What it answers |
|---|---|
| [START-HERE](Design%20Documents/START-HERE-dark-filaments-project-primer.md) | The game on one page |
| [design-notes.md](Design%20Documents/design-notes.md) | The idea behind it: the course, the number, the narrator, sound |
| [gameplay-design.md](Design%20Documents/gameplay-design.md) | Upgrades, numbers, pace. T1 to T6 as in the game; T7 to T10 with draft levels and prices, and older notes as raw material |
| [visual-design.md](Design%20Documents/visual-design.md) | What each tier looks like, how taps answer, the screen, how lines appear |
| [voice-samples.md](Design%20Documents/voice-samples.md) | The narrator's lines, the card texts, what is still to be written |
| [science-glossary.md](Design%20Documents/science-glossary.md) | Every real thing named in T1 to T6, with sources |
| [t6-design-plan.md](Design%20Documents/t6-design-plan.md) | The complete plan for T6. The owner has said yes to all of it (2026-12-26) |
| [t7-to-t11-plan.md](Design%20Documents/t7-to-t11-plan.md) | The rough plan for T7 to T10 and the end, on the owner's own arc. The owner has said yes to it (2026-12-29) |
| [t7-design-plan.md](Design%20Documents/t7-design-plan.md) | The complete plan for T7, the first great loss. Eight questions in it wait for the owner (§13). What it rests on: `Simulator/reports/t7-plan/` |
| [sound-plan.md](Design%20Documents/sound-plan.md) | The sound of the whole game: what one hears in each tier, at the losses and at the end, and how it is built. The owner has decided the base, the sliders and its two questions (2026-12-30) |
| [open-points-t6-to-t11.md](Design%20Documents/open-points-t6-to-t11.md) | What the rules review left open for the second half. Answered by the plan for T7 to T10, §11 |
| [visual-capability-scoping.md](Design%20Documents/visual-capability-scoping.md) | What the game can draw, and with what |
| [engineering-plan-scaffold-v0.1.md](Design%20Documents/engineering-plan-scaffold-v0.1.md) | How `game/` is built. §11: what a new tier has to supply |
| [engineering-plan-long-burn-v1.md](Design%20Documents/engineering-plan-long-burn-v1.md) | The tuning tools in `Prototype/` (carried out as far as needed) |
| [Prototype/dark-filaments-t1-current-state.md](Prototype/dark-filaments-t1-current-state.md) | The prototype's numbers, formulas and tools. Canonical for `Prototype/` |
| [historical/](Design%20Documents/historical/) | Old versions, and the [progress notes of May to December 2026](Design%20Documents/historical/state-of-play-2026-05-to-12.md). Not valid any more |

---

## Load-bearing rules

The owner reviewed every rule on 2026-12-24, on 2026-12-26 and 27 allowed the exceptions T6 needs, on 2026-12-29 gave the second half its arc and its length, and on 2026-12-30, after playing the trial of one thread, settled how a thread snaps, and that a finger thins the mist and catches small groups. These hold, and they outrank every other document. A rule changes only when the owner says so, never silently: name the rule, what would be gained and what lost, and ask. Rules about the player do not bind tools the player never sees.

### What the game means

- **The course.** Up, up, up, the high point (T6), the first thinning, cold, silent. The high point is already the moment when the loss begins. Act 1 is T1 to T6, Act 2 is T7 to T10. There are ten tiers.
- **The second half.** All the gathering has made vast voids, and matter is left only along the threads between them. One sees it in T8, made by one's own purchases, before anything says it. Then the threads snap, one, a few, then many, until we are alone and there is nothing left that we can ever see or reach.
- **Nobody is to blame.** The player is matter and gravity. There is no villain. The empty places grow because things were pulled together.
- **The turn stays secret.** The game looks like a normal game about growing. It never hints at the turn and never explains its meaning. One line in T8 says what the voids are, after the picture has shown it. Practical things may be said plainly.
- **Real names, real facts.** Nothing is invented. Only the tap upgrades may join a plain word to a real place (Stellar Coupling). Before a tier is finished, its facts are checked against the newest measurements.
- **Mass is the only thing one spends.** It is counted in real solar masses (M☉), and each tier ends near the real mass of its place. On the way down the view goes inward twice, into T9 and into T10, and the counter falls to what is there; prices and income shrink alike, so nobody loses time. The progress line fills only through certain named upgrades and cannot be spent.
- **Everything bought keeps working.** Older upgrades go on giving mass, and later bonuses on everything raise them too; nothing is reset or frozen at a tier-up. Playing well brings the end closer. Two exceptions: what T6's own cards give is the same for everybody, so that nobody rushes through the high point; and from T9 on, when nothing falls together any more, each named loss takes a fifth of mass per second. Prices allow for it, and nobody gets stuck.
- **What was not bought is gone for good.** The game says so once, in T1, where Consolidate is first met: "What is not bought here stays behind." stands under it. After that it is never mentioned, and no gap in the scene points to it.
- **Two ways to play, both right.** Buying everything is slower at first, and both leave the top (T6) on about the same day. From T7 on every extra bought before makes the way down a little faster, so whoever bought everything is through about a day earlier. That is meant, not a mistake to tune away. The end is the same for all. Numbers are tuned tightly at T6 and on the way down; before T6 the extras must only feel like a real cost. The game never says so.
- **No way out.** Nothing one can buy slows the loss or changes the long number. After T6 there are no new kinds of upgrades and no extras: every card is needed to go on.
- **The number without a name.** A long number stands on the screen from the first minute. It has no name, nothing points at it, and it never moves before the first great loss (T7). Then it falls by one, and its name appears: *Causal Connections*. It counts the places held together by their own pull that can still be reached from here, so the first loss is truly one. From the next visit on it runs down with the age of the universe, no purchase moves it, and it ends at zero. Its value is true to about a factor of two.
- **The edge of reach** is what can ever be reached (the event horizon), not what has ever been seen.
- **The oldest light** (the cosmic microwave background) only ever gets colder.
- **The end is approached, never reached.** "Goodnight" is the narrator's act, not the universe's. The last picture is our galaxy alone, then the first sun, an ember that never quite goes out.
- **A game of about two weeks.** With three short visits a day about ten days up and about five down: falling is faster than climbing. One visit a day makes it about three and a half weeks. Patient tapping shortens it a little: T3 to T6 by 2 to 5 percent for 25 minutes a day, by 10 to 15 for two hours. Whoever never taps loses nothing.
- **The universe is patient.** Time never stops, not even in the menu, and mass grows while the player is away. The progress line moves only by purchases, and a tier-up happens only when the player presses the button. On the way down nothing with a name is lost while nobody is there: only nameless things go on being lost.
- **A quiet return.** Coming back leads straight into the game, without a message about what was earned. The narrator says one quiet line, never bad news first, and never speaks to an empty room.
- **Each universe is played once.** Starting again brings no bonus.

### The narrator

- **We, and at the very end I.** "We" until the last connection breaks, and only then "I". "We" is always the matter the player has become: the sun in T1, the small galaxy in T3, the arm in T4; in T8 it is all matter that fell together, and from there it shrinks to a thread, a galaxy, "I". It is never people.
- **Never "you", never blame.** The narrator admits its own part. The one "you" in the game is in the last words.
- **No exclamation points** anywhere in the game.
- **No figures of speech.** The narrator describes what is there. A comparison must be literally true.
- **Fact and feeling.** Every line holds a true, exact fact and a feeling, with "we" inside the fact or in the turn at the end. If it could hang in a museum, or has no fact in it, it is not finished. The owner picks the final text.
- **Two voices.** Text that fades is the narrator. Text that stays is factual: no "we", no "you", no feeling, no advice. Only the last words and the list of what was lost are the narrator's and stay.
- **What was said is gone.** Nothing can be read again while the universe lives: no log, no history, no replay. So a line stays long enough to be read twice. After the end, a list of everything lost appears.
- **No line is lost by accident.** Every line written for a purchase gets its time on the screen once, even if the game is closed or a tier-up comes in between. It is spoken at the first purchase; Galactic Bulge speaks at all seven levels. Named things speak before the others. One exception, because it is very rare: a line of T6's first five cards that short visits have cut off three times is not waited for any more, and is not said if Andromeda is bought before its turn. Nor is the line of the arrival, if ten minutes in view have brought Andromeda's card although nobody stayed long enough to read it. There are no second versions of lines.
- **A line and its thing belong together.** A purchase line comes with what it speaks of, stands beside it, does not cover it, and can be read over any background.
- **How lines appear.** In one soft wave of light from left to right, about as fast as one reads, never like typing. Only the line about the first great loss is suddenly there, whole. Lines stand still.
- **When nothing happens,** the narrator speaks at most once per visit, after a quiet minute, and never the same line twice in one universe.

### What one sees

- **A telescope image,** true to science and a little more beautiful. The game draws everything itself, without photos or paintings.
- **True colors.** Old stars are gold, amber and red, young stars blue-white, gas where stars are born pink. The sky is black in every tier; only in T6 the thin gas one buys turns it a very dark blue between the galaxies, and T7 and T8 begin with a pale mist, which the player's own purchases empty until it is black. A finger can thin it before they do, by about three quarters at most.
- **Size may be false, place and kind may not.** Things may be drawn far larger than they are. Nothing is put where it is not, and nothing is shown that does not exist. Four exceptions, allowed by the owner: the small galaxies of T5 stand nearer than they are, because otherwise they would be outside the picture, and those of T6 stand farther from their large galaxy than they are, because otherwise they would be inside it, both in their true direction; four small clouds of hydrogen in T6 stand nearer to Triangulum than they do; and from T7 on far places stand nearer than they are, in true direction and order, and galaxies nobody has mapped come from a fixed seed.
- **Light no eye can see** may be shown, thin and pale. **Dark matter is never drawn,** only the light it bends: thin and grey, to be found from the first level on by whoever looks, a little more with each level. The rates on the screen always include what it adds.
- **Full, then empty.** T4 stays as it is. T5 stays calm and keeps its black sky even with everything bought. T6 is more colorful than T4 and in the end a little brighter: two great galaxies with dark between them, not a picture that fills every corner. From T7 on the picture empties, until T10 is almost all black. Only T8 begins fuller than T7 ended.
- **The sun of T1** is never still and is the brightest single thing in the game. Its glow never hides what stands next to it.
- **One clear picture per tier.** What the next tier shows is there only as faint points in the sky. T6 has two pictures, before and after Andromeda, and its last purchase is four galaxies that are not ours, small and far behind.
- **Every purchase changes the picture,** and one can see what changed. A named thing appears as itself; more levels give more of the same; where a level is one real object, each level shows one. It grows or fades in at once, in full view. What was bought earlier is simply there. One exception, allowed by the owner: NGC 604 goes round with Triangulum, so on a wide window it can be behind the open list when it is bought.
- **What was bought stays** at its real place and size. After a tier or two it is too small to be seen by itself. If a bright thing goes out, one can see why. On the way down growing space carries far places away, also those one has bought, until they are gone.
- **Always the same.** A named thing looks the same for every player and on every visit. Places come from fixed seeds, never from `Math.random`; only small movements may vary, and in T7 and T8 the mist a finger has thinned, until the last purchase takes the rest.
- **One camera move.** A tier-up is one move through one space. The old place ends up small inside the new one, where it really is. Nothing cuts, jumps or flares. The view goes outward up to T8, and inward into T9, into T10 and at the very end: then the new place lies inside the old one, where it really is. Once a purchase moves the view as well: when Andromeda is bought in T6, it goes past it and stays on the other side. If this or the arrival in T6 was cut off three times before its line could be read, it is not played again: the view rests where it leads, and the line comes there.
- **A thread snaps,** the farthest first. Before it, the thread pales, a gap opens near each of its ends, and everything farther away than the far cluster goes dark quietly, from the outside in. Then the cluster draws away from us, faster and faster, and goes light by light, each one redder before it goes. After a moment of black the dark comes along the thread toward us, light by light; what is nearer goes later. What is lost is carried out of reach by growing space: it leaves, it does not burn out. In truth it takes billions of years; the order is true, the haste is ours. A thread never tears or springs back, and nothing flashes.
- **The view belongs to the game.** The player cannot turn it. The way back through all the places opens after the end.
- **What works by itself works calmly.** Something flows, falls or runs; single automatic taps are not shown. In T7, and in T8 while there is mist, a small group of galaxies falls into a knot now and then; in T9 only our own small galaxies come home. Touched, it arrives at once, and in T7 and T8 it brings what comes by itself in one minute. Missed, it arrives by itself. Nothing points to it.
- **The flight to a black hole.** When Sagittarius A* is bought in T5, the view goes in to it once, evenly and without rushing (13 seconds in, 5 there, 9 back), and shows it as it really is, with its line. If the game is closed before its line could be read, the flight begins again on return. After it was cut off three times it does not begin by itself any more: the view stays in T5, and the line comes there. A tap on the center still flies to the black hole, which nothing in the game says; later visits can be cut short. The owner kept it after playing it (2026-12-24), as long as it does not stay the only moment of its kind: M87*, the blazing one, is meant for T7, and the way back after the end is the third move of this kind.

### Tapping and buying

- **The whole screen is the tap.** There is no button for it. A tap answers to what it touches, in a way the real thing could, and shows the upgrades that strengthen it. The mass it gives is the same everywhere in the picture, except on a small group of galaxies that is falling in (T7, T8). From T3 to T6 the tap card of each tier also gives the hand a share of what comes by itself, for one tap a second, so that tapping stays worth it and nobody has to hurry. After the high point it becomes less.
- **Answered with light, hardly with movement,** in every tier. Fast tapping moves nothing further than one tap does and never turns the picture white. No large part of the picture flashes more than three times a second.
- **One word per action.** The tap says *Pull* (T1 to T3), *Bind* (T4, T5), *Gather* (T6, T7), *Hold* (T8, T9), *Reach* (T10). *Consolidate* is only the tier-up, *Upgrades* only the menu.
- **The word at the finger** shows at the first few taps of a visit, at the first few in a new tier, and again after a pause.
- **Four things on a card:** name, one factual sentence, cost, level. It never says how many levels there are: this is a game of discovery, and there is no wrong way to play. No effects in numbers, no advice, no sorting, no "best buy", no progress in percent. Cards within reach get one quiet warm tone, the same for all and without blinking. The order is the author's. Finished cards shrink to one row and keep their place. A tier shows its whole list from the start; only in T6 it grows in four steps, because some lines are true only before Andromeda, and in T8 once, and the list slides by itself to a new card that would be out of sight. If T5 with its ten cards feels like too much at once, it may grow there, too.
- **One tap, one level.** No holding, no "buy many".
- **Something new within reach:** when something never bought before can be bought, the thin line above *Upgrades* takes on the warm tone of the cards. It does not blink, count or name anything.
- **Prices hold for every way of buying.** No way of buying lets a tier run away without end.
- **What cannot be undone does not happen by a hurried tap.** This is above all for Consolidate.

### The screen

- **The upgrade menu** is a low list on a phone and a column at the side on a wide window. On a phone the picture moves over a little and stays whole. On a wide window nothing moves: the column lies over the picture, and the picture shows through it, more at its left than at its right. What is bought appears at once, with its line, while the menu stays open, and one can go on tapping the scene. *Upgrades* opens and closes it; it never closes by itself.
- **The name of the place** is one small, plain line at the top of that menu, and nowhere else.
- **Two rates under the mass.** Mass per second is all that comes by itself; while somebody taps it rises by what their taps bring, and sinks back softly. The other is what a tap brings. Automatic taps are named nowhere.
- **The progress line never empties.** During the camera move the filled part shrinks to the left and new room opens on the right. A new tier begins about a third full.
- **At rest.** After about half a minute without a touch everything on the screen dims until it is barely there, the long number too. Any touch brings it back at once. Consolidate stays clear enough to be noticed.
- **Nothing that does not work yet,** and nothing one cannot understand: no unexplained short forms, large numbers in words.
- **The game never nags.** No achievements, pop-up messages, badges, daily rewards or long introduction.
- **The title screen** appears only at the start of a new universe.
- **Two typefaces.** Cormorant Garamond for the narrator, the numbers and the names. Inter for factual text.

### How it runs

- **The upright phone comes first.** A wide screen gets its own view where it needs one.
- **Every phone shows the same things.** If one is too slow, the picture becomes less sharp. Nothing is left out, because in this game fewer stars means loss.
- **Less movement,** if the device asks for it or the player chooses it in the settings: the view stands still, a tier-up is a short blend, new things fade in where they are, taps are answered with light alone.
- **A universe is never lost by accident.** The game saves after every purchase and never overwrites a save it does not understand. A save code protects a universe from browsers that delete old saves. Before another universe takes its place the game asks, and it keeps the old one for one step back.
- **Tools for building** are realistic, only faster: they go through the real engine, never grant mass or levels, and are not in the finished game.

Older texts use codes for some of these: CD-2 two ways to play, CD-4 no log, CD-5 patient universe, CD-6 no choice after T6, CD-7 every purchase shows, SD-2 dark matter, SD-3 edge of reach, SD-4 oldest light, SD-5 end never reached, NEW-1 the turn at T10 (dropped on 2026-12-29), NEW-2 weeks (now about two).

---

## Voice rules (compact)

Full reference: [voice-samples.md](Design%20Documents/voice-samples.md).

- The narrator stands in the present. What is over is told as over, and the line ends in what is now or still to come.
- Everything described is real. It is named when the name does something for the line, and otherwise only described.
- On the way up a number is a flourish. On the way down it says how much is gone, and sentences get shorter.
- Let the physics act, not "we": "Every second, the Earth falls three millimeters toward us. Every second, it misses."
- Two lines set the measure for all others: first the arrival in T6, then the first great loss, the Eridanus Reach.

---

## Workflow

### Game — `game/`

- Before a commit: `npm run lint`, `npx vitest run`, `npm run build`, `node scripts/bundle-budget.mjs`, `npx playwright test`. CI runs all of them but the first. If Windows keeps port 4173 for itself, `PLAYWRIGHT_PORT` names another. Each tier's scene is a file of its own that loads by itself, and only `scene/tiers/registry.ts` may import one. The main file may have 310 kB zipped and has about 283.
- The parity tests compare the engine with the prototype's. A changed number goes into both `game/src/engine/data.ts` and `Prototype/src/sim/data.js`.
- React Three Fiber copies a `uniforms` prop into the material. To animate one, write to the live material's uniforms through a ref; writing to the prop object changes nothing on screen.
- A scene that writes a new kind of three.js element (`<torusGeometry>`) adds its class to `game/src/scene/stage/elements.ts`. A test says so if it is forgotten.
- T1 to T3 are drawn with 4 samples per pixel, T4 to T6 with one. On a slow device the picture gets less sharp by itself, so whoever counts in pixels asks `drawing` (`scene/stage/drawing.ts`). At the edge of a thin triangle a shader can receive its varyings far outside their range: clamp them before raising them to a power, or bloom spreads one pixel over the whole picture.
- Less movement: a scene asks `prefersReducedMotion()`, a stylesheet `@media (prefers-reduced-motion: reduce)`. Both follow the device and the player's own choice.
- In stylesheets write `backdrop-filter` and `mask` without a `-webkit-` twin. The build adds it; if both are written out it keeps only that one, and Chrome shows no blur.

### Numbers — `Prototype/` and `Simulator/`

- `sim-tuner` tunes a tier with the prototype's simulator (`node Prototype/src/test/harness.js --help`). Reports go to `Simulator/reports/`, real playtest logs are in `Simulator/playtests/` (the owner copies a run in the dev panel, *Playthrough*, and pastes it into the chat), `Simulator/legacy/` is the retired spreadsheet.
- Test every tier with free spenders too, not only with the simulated buyers (`game/src/test/engine/free_spender.test.ts`).
- After any change to the prototype's code, update its current-state document. If document and code disagree, show the owner both values and ask which one to keep.

---

## Tech stack (locked)

- **React 19 + TypeScript**, **Zustand** (state), **Vite**
- **Three.js (WebGL2) via React Three Fiber.** Standard depth buffer, no logarithmic one: the scenes' own shaders do not support it. WebGPU only if something proves impossible without it; no second renderer beside it.
- Styling is plain CSS (`game/src/ui/*.css`), without Tailwind.
- **localStorage** for the save, written only by `game/src/store/persistence.ts`
- **Web Audio API** for all sound, without a library
- **Online for the owner to try:** the trial build at [zedtlabs.dev/Dark-Filaments](https://zedtlabs.dev/Dark-Filaments/), on GitHub Pages, with the dev panel in it. Every push to `main` that touches `game/` replaces it (`.github/workflows/pages.yml`, `npm run build:trial`). The normal build never has the panel.
- Planned: static hosting (Netlify or Cloudflare Pages) at **darkfilaments.io**, with darkfilaments.com as a spare

Everything lives in text files that Claude Code can edit; hence no game engine such as Unity. The stack can change like a rule: with a strong reason, and by asking.

---

## State of play (2026-12-30)

- **Now:** the rules review is built for T1 to T5. The owner has played all six tiers through twice by hand, with the dev panel (2026-12-26 and 27).
- **Build order,** agreed with the owner: finish each tier completely (numbers, scene, transition, text), let them play it, then start the next. T1 to T6 are done. Then the second half, by its plan: the trial of one thread is done, next come T7 to T10 one after the other, T10 with the ending and the list of what was lost.
- **T1 to T4 are finished:** numbers, scenes, transitions, taps, and every line chosen by the owner. How each looks and answers: visual-design §3.
- **Pace of T3 and T4** stays: about 28 to 35 hours each for engaged players. Subhalo ends at 10 levels, Population II at 20, Dust Lane Density at 30 and HII Region at 75, and Subhalo multiplies only what T1 to T3 give. Without these limits a free spender runs away without end or finishes T5 in minutes. The owner agreed to the last three on 2026-12-24. Open Cluster in T2 gives a little mass itself since 2026-12-30 (the owner), or whoever hurried through T2 waited four days for the first card of T3. More: gameplay-design §3.
- **T5** is built: all ten upgrades, taps, lines, card texts and numbers (look: visual-design §3; how its parts are made: engineering plan §3). Since 2026-12-26 it ends a little quieter, so that T6 lasts: Galactic Rotation and Stellar Halo have 35 levels, and Satellite Galaxies cost half. Simulated players need about 77 to 83 hours for everything and 56 to 58 for only what is needed. The recommended texts are in; the owner may swap single ones, the other options stand in voice-samples.md.
- **T6 is open in normal play** (the owner, 2026-12-30). They said yes to all of [the plan](Design%20Documents/t6-design-plan.md) (2026-12-26). Built: numbers, cards, lines, the picture, taps, and both camera moves, the arrival (46 seconds) and the crossing past Andromeda (24). The owner has played it through three times by hand, at raised speed, and both moves stay as they are. The dev panel starts either move. T6 ends in silence, with a full line and no button, until T7 is finished (`LAST_FINISHED_TIER` in `engine/data.ts`). Still to come (plan §11): a real phone.
- **Sound for T1 to T6 is built** (2026-12-29; design-notes §12, engineering plan §3). The owner chose both pieces of music, made in their Suno account: *Weightless Space* and *Weightless Minor*. Since 2026-12-31 they come as passages at seven great moments of T1 to T6, and whole only if the music that composes itself cannot be had or the dev panel says so. Taps sound like glass, and glass carries the two moves of T6. Settings have a volume for each. Their direction for all music: minor and contemplative, no constant drone. Every new piece costs them credits, so prompt and settings are shown first. In the trial of the thread, which has the same music and the same glass, it played fine on their desktop (2026-12-30). It has been on no phone and in neither Safari nor Firefox.
- **The music that composes itself plays in T1 to T6** ([sound plan](Design%20Documents/sound-plan.md) §9, steps 2 and 3), made of tones from their two pieces, by the sliders the owner sent after listening to the [page](https://claude.ai/artifact/LxSNm4ghmKVQs5XwCPCEc5) (its code: `experiments/ground`). Their first words after a run with it (2027-01-01, more to come): the glass fits, it is not annoying, "which is huge", it is decent but could be better, and **their two pieces should be used more** (sound plan §10). In the dev panel, under *Sound*, a row leads to just before each great moment, and three sliders change how loud it is; the line under them is what they send back. Still tentative: every lost tone once more at the very end. Next: more of their pieces, as they say it, then step 4, answers to purchases and taps that fit.
- **The second half has a plan the owner said yes to** (2026-12-29, [t7-to-t11-plan.md](Design%20Documents/t7-to-t11-plan.md)): T7 Local Supercluster, T8 Cosmic Web, T9 Filament, T10 Causal Horizon, the end. Their six answers: plan §9. Prices and lines are drafts.
- **T7 has its complete plan** (2026-12-31, [t7-design-plan.md](Design%20Documents/t7-design-plan.md)). Nothing of it is built. The owner answers on a [page](https://claude.ai/artifact/WLKK3MchMLKYXq3aHbfwhq); building begins with their yes (plan §11).
- **The trial of one thread between two voids** has been played, and the owner found the concept solid (2026-12-30; `game/src/trial/HOW.md`, plan §8). The snap, the mist and the groups stay as they were in it, except that a group comes every 2½ to 3 minutes. Nothing holds the end back. What is open, the transitions above all, and what is not tried yet: plan §8 and §9.
- **Not written yet:** the two lines for coming back, after a short and after a long absence. Until then the narrator is silent on return.
- **Saving:** the worker counts every second once by the wall clock; time away counts up to 30 days; only the tab being played writes. Described at the top of `store/persistence.ts`.
- **Taps and motion of T5 and T6** are as the owner chose them with sliders on 2026-12-30: motes, in T6 a faint wave of light, and T6 moving 1.4 times as fast as T5 (visual-design §3, §4). Tapping is worth it from T3 on (gameplay-design §5), and mass per second rises while somebody taps, by the taps of the last three seconds (visual-design §6).
- **Waiting on the owner:**
  - The eight questions of the plan for T7.
  - Whether Stellar Kinematics (T2) ends at 60 levels instead of 99. Whoever stays in T2 and buys it to the end is through T3 in minutes (their run of 2027-01-01, `Simulator/playtests/README.md`).
  - The rest of what they heard: whether it is pleasant for hours, whether taps are loud enough beside the music, and what the sound plan asks at each great moment (§9), above all the strike that begins a passage in T2 to T5 and the 18 silent seconds after the crossing in T6.
  - A test on a real phone, an iPhone too: menu, wave of light, taps, copying and pasting a save code, sound (the silent switch, after a call, the two sliders), and T5 and T6 with everything bought (speed, heat, the thin glows). None of it has been on one.
- **Ideas for later,** in this order: quick taps join into a stream, rare surprises, a tiny buzz on phones that can.

---

## Working conventions

- **Words for the two ways to play:** *Threshold* buys only what the next tier needs, *Completion* also buys the extras ("completionist" upgrades).
- **Folders:** `game/` the real game, `Prototype/` and `Simulator/` the tuning tools, `Design Documents/`, `experiments/` early trials of the scenes, `.claude/agents/` the agents.
- **This file** is read in every session: keep it short. What is done moves into the documents; `doc-keeper` looks after both. Documents say what is true now, with one short changelog entry per change.
- **Old saves may stop working** with a new version while the game has only one tester.

### Agents

| Director | Field |
|---|---|
| `creative-director` | Writing, tone, look, ideas, the course of the game |
| `engineering-director` | Game, prototype, simulator, graphics, code |
| `science-director` | Real physics, names, facts |

Specialists: `rules-guardian` (vets a change against the rules), `writer` (lines and card texts), `sim-tuner` (numbers), `doc-keeper` (documents), `git-keeper` (commits and pushes). Directors call each other when a task crosses fields, and ask the owner for every design decision.

### Git

- Work ends up on `main`, and at the end of a session everything is pushed to `origin/main`. No branch is left lying around.
- `git-keeper` commits by itself but **always asks the owner before a push**. It starts only when the owner says the session is over. No force-push, no secrets in commits.
- Commit messages are short and plain, without exclamation points, and carry the co-author line.
