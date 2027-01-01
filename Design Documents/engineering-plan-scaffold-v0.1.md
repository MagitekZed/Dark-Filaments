# Dark Filaments — Engineering Plan: Scaffold v0.1 (Real Build Stand-Up)

> **Status (2026-12-24): carried out in May 2026.** Read §3 (what is where), §4 (the contracts), §11 (what a new tier has to supply) and §12 (traps): they say what is true now. The rest is the plan of May and explains why things are as they are. Where it describes something on the screen, [CLAUDE.md](../CLAUDE.md) and [visual-design.md](visual-design.md) are right.

> **2026-12-31:** the passages out of the finished pieces are wired in. How: §3, *How the sound is built*. The browser tests take another port if `PLAYWRIGHT_PORT` names one.

> **2026-12-30:** the scene of each tier is a file of its own and loads by itself. How: §3, *How a tier is loaded*. What a new tier has to do for it: §11.

> **2026-12-29:** the game gets ten tiers, not eleven, and takes about two weeks. What that changes in the code and is not done yet: §4.7 and the end of §11. Elsewhere "T5–T11" is the plan of May.

> **Status in May 2026:** locked plan for the next several sessions of engineering work. Stands up the real React + TypeScript + Three.js game build, ports the tuned engine in headless, absorbs the WebGL2 scene experiment, and structures everything so unbuilt tiers and surfaces attach incrementally on top. Authored 2026-05-21. Built on the 8 ratified architecture decisions (locked — not re-litigated here).

> **Scope (load-bearing):** v0.1 is the **app scaffold + the pieces already in hand**, not a shippable game. Calibration infrastructure stays in the `Prototype/` JS tool. Authoring gaps (most flavor text, T5–T11 numbers, audio, the 13-digit number, aesthetic-direction lock) are explicitly OUT — they attach onto the running scaffold afterward. This plan covers the structural build only.

---

## 1. Project framing

### What v0.1 IS

- A new `game/` directory: a real **React 19 + TypeScript + Vite** application, sibling to `Prototype/` and `experiments/` in the existing monorepo.
- The tuned T1–T4 engine (`data / core / runner / strategy / offline / save / sweep`) ported in as **pure, headless TypeScript** under `game/src/engine/`, with state shapes and function signatures kept **byte-identical** to the prototype so the calibration harnesses port over and prove parity.
- The engine running on a **Web Worker**, with a defined `postMessage` contract; the main thread reflects clicks optimistically for zero-latency tap feel.
- **Zustand**, sliced (`engine` / `ui` / `narrator` / `dev` / `audio`), with narrow selectors so engine ticks don't re-render the world.
- A **clean-break save** (SAVE_VERSION 5, no migration from the prototype's v4) in localStorage.
- The `experiments/galaxy-spike` WebGL2 scene (title→T1 cinematic, procgen solar system, T2 scene, click-feedback pull particles) **absorbed and refactored** into `game/src/scene/`, wired to read engine state, with the named-one-shot-on-purchase and stackable-particle-density content hooks **stubbed** for later authoring.
- **Vitest** for the ported engine harnesses (same fixtures, same assertions), **Playwright** for one UI smoke, **GitHub Actions CI** (typecheck + Vitest + Playwright + bundle-size budget).
- **Local-only** delivery: Vite dev server, on-demand Cloudflare quick tunnel for real-device testing. No hosting commitment.

### What v0.1 IS NOT

- Not a shippable game build. No full-arc playthrough; T5–T11 are not playable.
- Not a content pass. No flavor authoring, no aesthetic-direction lock, no audio.
- Not a calibration retune. The `Prototype/` JS simulator stays alive as the calibration tool; this scaffold does not replace it.
- Not a save-migration exercise. The prototype's v4 saves are abandoned; no back-compat code anywhere. (Standing principle for this whole phase: solo tester, breaking saves/schemas during development is always fine.)
- Not a WebGPU/TSL build. WebGL2 via R3F is the render stack; WebGPU is reserved only for a proven-unbuildable need (none yet).
- Not a deploy. No DNS, no Cloudflare Pages commitment, no production hosting.

### What we're building toward

By the end of v0.1: the real app boots to the title screen, runs the engine on a Worker, plays the T1→T2 arc with live engine-driven mass/MPS/MPC/consolidation, persists across browser sessions, accrues mass on return via the patient-universe offline path, and passes `tsc` + the 4 ported engine harnesses + a Playwright smoke in CI. Every unbuilt tier and surface has a documented seam to attach onto.

### Where this slots in

- **Now → v0.1:** this plan (~9–12 dev sessions, sequenced below).
- **After v0.1:** content attaches tier-by-tier and surface-by-surface (T5–T11 numbers via the existing sim-tuner workflow, flavor authoring, audio chain, Inventory artifact, the 13-digit number, aesthetic lock). Each rides the seams this plan establishes.

### Relationship to the existing artifacts

| Artifact | Disposition under v0.1 |
|---|---|
| `Prototype/src/sim/*.js` (engine) | **Source of the port.** Stays alive as the calibration tool's engine. The `game/` engine is a TS translation held byte-identical. The two diverge only when a deliberate retune lands in both. |
| `Prototype/src/test/*.js` (harnesses) | The 4 locked harnesses (`save_migration_test`, `validate_offline`, `validate_subhalo`, `profiles_smoke`) port to Vitest. The prototype copies stay as the calibration tool's gate. |
| `experiments/galaxy-spike/` | **Source of the scene.** Refactored into `game/src/scene/`. The experiment stays as a sandbox; `game/` becomes the canonical render home. |
| `Prototype/dark-filaments-t1.html` + `src/ui/*` | Not ported. The prototype's vanilla-JS UI is the calibration surface, superseded by the React UI in `game/`. |

---

## 2. System overview

Six systems compose v0.1. They connect through one boundary contract: the **Worker postMessage protocol**, which carries actions one direction and `EngineSnapshot` the other.

| System | Owner module(s) | Purpose |
|---|---|---|
| Headless engine | `game/src/engine/*` | Pure TS port of the tuned sim. Zero React/DOM/Three knowledge. Byte-identical to prototype. |
| Tick scheduler | `game/src/workers/engine.worker.ts` + `game/src/workers/engineClient.ts` | Engine ticks at 1 Hz inside the Worker; posts display snapshots at a few Hz; consumes purchase/click/skip actions. |
| State store | `game/src/store/*` | Zustand, sliced (`engine` / `ui` / `narrator` / `dev` / `audio`). Hydrates `engine` from Worker snapshots; UI subscribes via narrow selectors. |
| Save | `game/src/engine/save.ts` (codec) + `game/src/store/persistence.ts` (lifecycle) | SAVE_VERSION 5, localStorage, clean break from v4. |
| Cosmic scene | `game/src/scene/*` | R3F/WebGL2 scene absorbed from galaxy-spike; reads engine state via selectors; named-one-shot + stackable-density hooks stubbed. |
| UI chrome | `game/src/ui/*` | Everything that stands over the scene: readouts, upgrade menu, the narrator's lines, settings, title screen. |

### The connective tissue

The engine never touches the DOM, Three, or React. The Worker owns the only live engine instance. Everything the UI and scene see arrives as an immutable `EngineSnapshot` pushed through `postMessage`. The store hydrates from it; selectors slice it; the scene and chrome read the slices. Clicks are the one exception — reflected optimistically on the main thread for tap latency, then reconciled when the next authoritative snapshot lands.

This is the load-bearing boundary of v0.1. Get the snapshot shape and the action protocol right and everything else is plumbing around it.

---

## 3. What is where in `game/`

```
game/
  index.html              dark from the first moment
  eslint.config.js        also guards the borders between the folders
  scripts/bundle-budget.mjs   how large the main file, each tier and a first visit may be
  vite.shaders.ts         the build leaves out the comments inside the shaders
  src/
    main.tsx  App.tsx     title or game; the dev panel only on the dev server and in the trial build (§10)
    engine/               PURE: no React, no DOM, no Three
      data.ts             UPGRADES with the purchase lines, DEFAULT_PARAMS, SAVE_VERSION, TIERS
      core.ts  runner.ts  strategy.ts  offline.ts  sweep.ts  profiles.ts  save.ts
      types.ts  index.ts
    workers/
      engine.worker.ts    owns the live engine and its clock
      engineCore.ts       what it does, without a worker; unit-tested
      protocol.ts  engineClient.ts
    store/
      index.ts            five slices: engine, ui, narrator, dev, audio
      selectors.ts
      persistence.ts      when the game saves; the only file that touches localStorage
      bootDecision.ts     what to do with a stored save
      saveCode.ts         a universe as a short text
      openAgain.ts        the page opens again if there is no other way to a tier's scene; when: openAgainWhen.ts (pure)
    scene/
      CosmicCanvas.tsx    the one canvas, and the taps
      sceneParams.ts  cameraRig.tsx  layerState.ts
      whereabouts.ts      where on the screen the things are that the narrator speaks of; places/ has them for each tier
      stage/              Stage.tsx (the canvas, with the three.js classes in elements.ts only), layers, the one
                          bloom chain, getting a scene ready (warmUp.ts), how sharp it is drawn (sharpness.ts,
                          drawing.ts), the sky, nested tiers, room for the menu, less movement
      tiers/              T1 to T6, each a file of its own; registry.ts (loads them), bring.ts (asks again for one that
                          does not come), first.ts (asks for the one a visit begins with)
      transitions/        nestedMove.ts (the camera move), nestings.ts (where each tier sits in the next)
      moves/              the two moves of T6: moves.ts (draws them), ways.ts (the way of the eye, pure),
                          moveTimes.ts, moveState.ts, owed.ts (which is still to come), underWay.ts
      components/         solar/  neighbourhood/  dwarf/  arm/  galaxy/ (T5) and localGroup/ (T6), see below,
                          and what tiers share; flow.ts (the pace of what moves in T5 and T6) and steady.ts
                          (small stars that do not twinkle), see below
      flight/             the view into Sagittarius A* and back (T5)
      feedback/           taps: what is under the finger, motes, light. For T5 and T6: handful.ts, throws.ts,
                          handfulMesh.ts, see below. heard.ts: what a tap has touched, for the sound
      hooks/              owned levels, named one-shots, gliding to a new value
    sound/                the music, and the tones of taps and moves, see below
      start.ts            in the main file: brings the rest when the page is idle, and passes on every tap
      play.ts             when it may sound, how loud, and which music; the only one that knows the browser's AudioContext
      ground/             the music that composes itself, see below: ground.ts plays it, score.ts composes, stage.ts and
                          its Worker calculate the sound, tones/ holds what it is made of
      music.ts            the finished pieces, one at a time: comes, ends, rests, comes again. music/ holds the two files.
                          They play only if the ground cannot be had, or if the dev panel says so
      glass.ts            the voices, made by the browser
      tones.ts  cues.ts   which thing has which tone; what sounds when in the two moves of T6 (pure)
    ui/
      GameChrome.tsx      everything that stands over the scene
      UpgradeMenu.tsx  UpgradeCard.tsx  Consolidate.tsx  ConsolidationBar.tsx  MassReadout.tsx
      CausalConnections.tsx  ClickVerb.tsx  useAtRest.ts  touches.ts  format.ts
      handPace.ts         how fast the hand has tapped lately, by which mass per second rises (its clock: useHandPace.ts)
      visit.ts            when a new visit begins
      heldKeys.ts         a key held down counts once
      narrator.ts         when the narrator speaks
      narratorQueue.ts    which lines, in what order, how long
      linePlace.ts        where a line stands
      NarratorSurface.tsx  narrator.css   how it looks
      narratorLines.ts    arrival lines
      quietLines.ts       lines for quiet minutes and for coming back
      clinicalDescriptions.ts   card texts
      TitleScreen.tsx  SettingsGear.tsx  SettingsPanel.tsx  lessMovement.ts
      chrome.css  settings.css  fonts.css
    dev/                  the dev panel; not in the normal build
    test/engine/          Vitest
    test/ui/              Playwright, against the built game
```

CI is `.github/workflows/ci.yml` in the root of the repository.

**How T5 is built** (`scene/components/Galaxy.tsx` and `galaxy/`). `home.ts` is our galaxy as the player has made it; T6 shows the same one, small. The disc, its arms, the bar and the center are one piece, `createGalaxy.ts`. Everything else one buys in T5 is a part in a file of its own:

- `part.ts` — what all parts have in common: the interface `Part`, one set of shared uniforms, the GLSL every shader begins with, and `ORDER`, which alone decides what is drawn over what. Light is only ever added, without a depth test. A part that is not owned is still drawn, off the screen, so that its shader is ready before the purchase.
- `t5Look.ts` — levels to pictures, pure and tested. How many levels there are it reads from the engine, so new limits need no change here. Every part is built once at full size, and each of its pieces knows with which level it comes (`comesWith`). Two values follow the levels, one fast and one slow; what lies between them is new and has more light.
- `parts.ts` — builds and drives them: `rotation.ts`, `stellarHalo.ts`, `outerGas.ts` (Galactic Coupling), `fountain.ts`, `satellites.ts`, `fermiBubbles.ts`, `coronalHalo.ts`, `darkMatterHalo.ts`. Each hangs in the still sky, on the disc's tilted axis, or on the turning disc (`goesWith`).
- `tap.ts` — a tap: `tapTouches.ts` finds what is under the finger and how it answers, `tapSends.ts` says which motes it throws and where they land (both pure and tested), `tapShaders.ts` is the GLSL of the touched place. A part around the disc says itself where it can be touched and has a light for each place (`Touchable` in `part.ts`).
- `uOutside` goes to 0 while the view flies to the center (`flight/`), and every part multiplies its light by it.
- What moves in a part goes round a whole number of times in an hour, or only sways, so that nothing drifts away from its place. The halo, the small galaxies and the bubbles follow one shared count, `uFlow`; `haloWays.ts` holds the ways of the halo's stars (pure and tested). See "What turns and flows" below.
- Not yet measured on a phone. On the small graphics chip named below the dearest layers are the Outer gas, the light and the dust of the disc, and its 58,000 stars, about a millisecond each.

**How T6 is built** (`scene/components/LocalGroup.tsx` and `localGroup/`). `createGroup.ts` puts the whole picture together and drives it.

- `groupLook.ts` — levels to pictures, pure and tested, as `t5Look.ts` is for T5. A level may be a fraction, so a purchase only moves a number.
- `places.ts` — where everything stands, from the catalogs, in T5's own frame, and how much farther out what belongs to a large galaxy is drawn. `members.ts` and `smallOnes.ts` hold the facts about each.
- `disc.ts` draws any galaxy with a disc from a handful of numbers (`discPoints.ts`, `discShaders.ts`), so Andromeda and Triangulum are the same code. The rest has a file each: `clouds.ts`, `dwarfs.ts`, `smallRounds.ts` (the small ones nobody buys here), `magellanicStream.ts`, `tidalStreams.ts`, `hydrogen.ts` (Local Group Coupling), `thinGas.ts` (Circumgalactic Medium), `novae.ts`, `nebula.ts`, `giants.ts`, `farGalaxies.ts` (the sky).
- `ours.ts` — our galaxy, T5's own (`galaxy/home.ts`), with its extras or without. As long as T5 is on stage, too, it copies T5's turn, clocks and light in every frame. So the first picture of the arrival is the last one of T5.
- **Order.** There is no depth test, and the eye goes round everything. So just before each picture (`before()`, called through the scene's `onBeforeRender`) the large ones are put in order from the farthest to the nearest, and each turns its own layers to the side the eye is on. It follows whichever camera draws the scene, the rig's or that of a move. `veil.ts` lets a galaxy hide what stands behind it.
- **The eye.** `onStage.ts` is all that whoever draws a move needs: `takeEye()`, `lookFrom()`, `restEye()`, and `arrival.at`, the second of the arrival at which the picture is drawn. At rest `RestingEye` in `cameraRig.tsx` holds the camera.
- **The two moves.** `moves/moves.ts` draws them. The compositor asks it in every frame, for the tier-up from T5 (`fromT5`) and whenever T6 is alone on stage (`inT6`).
  - T6's scene contains T5's picture, so only that one scene is drawn, from the first frame on. T5 stays on stage until the view rests, because the galaxy turns as it does there and the move sets out from T5's camera, which goes on swaying. That way neither place nor speed jumps.
  - A move that is asked for later (`askFor`: the dev panel, or a game that was closed on the way) has no T5. The arrival then comes out of the dark. The crossing waits until the scene has been there for a second and a half.
  - **How often each is tried** is kept with the line it owes (`tries` in `DueLine`), for both moves and in the same way for the first flight of T5 (`flight/first.ts`). The narrator counts as soon as one can see the view move, and `persistence.ts` saves at once, because a phone throws a page away without a word. That is three seconds after it began, for the arrival also when it began at second 10, and with less movement as soon as the picture before has gone (`SEEN_AFTER` and `countsAt` in `moveTimes.ts`). From three on (`givenUp` in `narratorQueue.ts`) none of them is asked for any more, whether the line has been read or not, and T6 rests where the universe is. That turns over in the middle of the third try, while it still plays, so nothing on the screen may hang on it during a move or a flight.
  - Whoever buys Sagittarius A* or Andromeda or goes up into T6 for real has all tries, whatever the dev panel has shown before. Its buttons (`dev/showMove.ts`) use up nothing, because a line they bring begins with one try less. A tap on the center is not counted. With the game open in two tabs, each change from one to the other begins a move again and can use up a try; to tell that apart is not worth it.
  - **The line of the arrival at rest.** It is true only until Andromeda is bought, so that card always waits for it (`ui/cards.ts`), also after three tries. If Andromeda is owned all the same, through the dev panel or after the ten minutes of `useCards.ts`, and the arrival is not played any more, the line is not spoken.
  - Where the eye is depends only on the second of the move and the shape of the window, so a phone can be turned on the way.
  - While Settings is open a move stands still, as it does while the page is hidden. Its line, cut off meanwhile, comes again on the way.
  - However a move ends, `useMove.move` is null afterwards and the scene has its camera back: another tier, another universe, less movement chosen. `putRight()` ends one, too.
- **The tap.** `tapFind.ts` finds what is touched, `tapSends.ts` says which motes it throws and which the other galaxies send (pure and tested), `tapping.ts` lights the place and decides who answers when, `tapLight.ts` is the GLSL. The motes and the novae of a tap are drawn last of all, or the discs would hide them.
- **Building it** is cut into about 130 small steps (`groupPrewarm`), which run in idle moments of T5. What T5 has built already is shared. The first picture draws everything once without light, or the first purchase of each thing would begin with a jerk.
- **The thin gas** fills the whole window twice. How it lies is worked out into two small pictures (`thinGas.ts`), and again only every six seconds, in turn, while a new layer comes, or after the graphics card was taken away from the page. Each picture holds two moments, now and six seconds later, and the scene goes over from the one to the other.
- **What it costs.** It takes about one and a half times as long to draw as T4 or T5, the crossing no longer than the view after it. The dearest are the light, the dust and the middle of Andromeda and of Triangulum, about a millisecond each. Not yet measured on a phone.

**What turns and flows in T5 and T6** (`components/flow.ts`). In T5 a second stands for 1.45 million years; `KPC_PER_KMS` says what one km/s comes to in that. In T6 all of it but our own galaxy goes 1.4 times as fast (`FASTER_IN_T6`; the owner, 2026-12-30), so there a second stands for 2.03 million years. Seconds in the tables of T6 are at the pace of T5.

- **One count.** Nothing that flows is told the time in seconds, because the numbers of a shader get coarse if they grow. It is told how much of an hour (`ROUND`) is round, 0 to 1: `uFlow` in T5 (`part.ts`), `uRound` in T6 (`shared.ts`). Everything goes round a whole number of times until then, so the count starts over without a jump. T6 is only faster at going through it, 43 minutes instead of an hour, and the whole numbers stay. With less movement it does not go on. Our galaxy in T6 copies that of T5 while T5 is on stage (`parts.follow`).
- **A disc** (`localGroup/turning.ts`). `turned` holds how far each galaxy has turned, from 0 in every visit. In every frame `lieAt()` turns the group about its own axis: its lie, then the turn. So all that hangs in it goes along. The old stars and the novae go their own way against the arms, a whole number of rounds more or fewer until the count starts over (`goneRound()` in the vertex shader). The turn goes on with less movement, too.
- **Whoever asks where something in a disc is** has to say when: `turnedIn(name, seconds)`. `whereabouts.ts` does so for the line about NGC 604. The motes of a tap are drawn in the scene's own frame, so `carry()` in `tapping.ts` moves their landing places with the disc.
- **NGC 604 and the Tarantula** always face the eye. Their picture turns by `uSeenTurn`, or the galaxy would seem to slide away under them.
- **A stream** (`wayOf()` in `localGroup/flowing.ts`) is known to the shader by 32 places with equally many stars between them. A star that goes evenly from one to the next is slow in a knot and fast in a thin place, so the stream keeps its shape. At its end a star goes out, and it comes up at the other. The glow under the stars stays.
- **A small galaxy** (`swarming()` there): each star goes round the middle in a plane of its own and stays as far out as it is.
- **Gas** (`IN_TURN` there): two sets of the same threads. Each moves a short way about its place, and while one goes out the other comes up. Simply pushing the noise along ruined the look: the Bridge then had between 0.78 and 1.62 of its light. The half in `inTurn` is for graphics cards on which `mod(88, 88)` is 88 and not 0.
- **Small stars that move twinkle:** one of two pixels gives up to three times as much light on the middle of a pixel as between four. `steady()` (`components/steady.ts`), called last in a vertex shader, takes that out. It needs `HALF` from `stage/drawing.ts`, half the size of the picture in whole pixels. The points of T6 and of T5's small galaxies have it; the halo and our own disc do not.
- **What is outside the window** is not drawn: `leaveOut()` in `createGroup.ts` hides a whole disc, or its dozen layers would take the page as long as if one saw them. At rest these are nearly always IC 10 and NGC 6822.
- **What it costs,** measured on the fast computer it was made on, never on a phone: T5 no difference one could measure. In T6 none for the graphics card, and 5 to 12 percent more time of the page, 0.02 to 0.06 ms a frame. It came to 5.7 kB zipped.
- **Tests that need the discs of T6 to stand still** put 0 in the place of `FASTER_IN_T6` (`vi.mock` in `t6_tap.test.ts` and `heard.test.ts`).

**The motes of a tap in T5 and T6** (`feedback/`). T1 to T4 have motes of their own (`PullParticles.tsx`, `arm/armMotes.ts`), which all fall into one body or one arm.

- `handful.ts` — a tap writes down for each mote where it sets out, where it is thrown, where it lands and in how many seconds. From then on only its age moves, and one formula says where it is: `wayAt`, the same in the shader. So a tap costs 29 numbers a mote, and a frame one. While it hangs it goes on slowly (`drift`), along the arm or around what was touched: at rest a handful would look like confetti. With a landing place that is nearer to the eye than the start, `near` keeps its speed on the screen even.
- `throws.ts` — the ways motes go: up out of a disc and back, in from around the finger, out along a line, over from far away. It has no look of its own: how large they are, how fast they may be and how they drift is a `Look`, and T5, T6 and the trial of one thread each have theirs. Lengths are in hands (`handOf`: a fifth of a phone's width, at most 110 points). Only the speed of what crosses the picture goes by the window (`acrossThePicture`), or it would arrive too late on a large one. Where along an arm something lands is found on the screen, so that it lies beside the thumb wherever the arm runs, and in the window.
- `tapSends.ts` of each tier — a table: what was touched, and what it throws. The numbers in it are the owner's, found with sliders on 2026-12-30.
- `handfulMesh.ts` — draws them, one small quad each, in one draw call. The mesh is never hidden, or its shader would be compiled at the first tap.
- **Fast taps:** motes come out of a `Bucket` that fills up again with 16 to 18 a second in T5 and 13.5 in T6, and flying motes, flashes and stars each share one amount of light. A mote always keeps its slot until its star is out.
- **On the arrival** the pool of our galaxy in T6 copies that of T5 for as long as T5 is on stage (`Handful.follow`), so the motes fly on.
- **The faint wave in T6** (`tapping.ts`, "the wave") runs a tenth as far as the light there was before the motes and is three tenths as bright. One leaves with each answer of the others, so there is never more than one on its way across the dark (`uGoneFrom`, `uGoneLight`), and it is over in 0.8 seconds. In a disc it is a front (`uTapFront`). Our own galaxy shows it through `waveAt` in the shaders of T5, which only T6 writes: in T5 no wave runs.

**How sharp the picture is drawn** (`stage/sharpness.ts`, `stage/drawing.ts`). Every phone shows the same things; one that is too slow shows them less sharp.

- The scenes are drawn into smaller buffers, and the last pass spreads them over the canvas. The canvas itself never changes, or it would be empty for a moment. Bloom keeps the size of the canvas, or it would reach farther. Text is not part of it.
- There are steps of 0.89 of the width each, down to half the width where the screen has two pixels to a point (six steps), and to 0.7 where it has one (three). More than two pixels to a point are never drawn.
- The compositor hands every frame time to `Sharpness`, which is pure and has its tests with made-up phones. When frames take more than 20.5 ms for three seconds, it goes down one step, and then another every 0.7 seconds as long as that lasts. The slowest twelfth of the frames never counts, nor any frame while a tier is built or after the page was hidden.
- If the last step is no faster than a sharper one, the drawing was not what took the time: an iPhone that saves its battery shows 30 frames a second whatever they cost. Then it goes back to the sharpest step that is as fast, and leaves it at that until the frames get slower or faster. Going down and back takes about seven seconds.
- What takes the time can come and go: an open list, or 30 frames now and 60 then. So each time that going down has brought nothing, the frames have to be slow for twice as long before it is tried again (3 seconds, 6, 12 and so on), and what sharpness was lost for nothing comes back step after step without a wait. Another tier begins again with 3 seconds.
- After 30 good seconds one step up is tried. Each time that goes wrong the next try waits twice as long. Another tier begins again with a short wait. While the view is on a way of its own the picture gets no sharper.
- The step is kept for the tab (`sessionStorage`), not in the save. The dev panel shows it and can force one.
- **Light stays the same at every step,** the whole picture's within one percent in T4 to T6, two in T2 and T3, three in T1. Single things change more. From the first step on the last pass spreads each pixel over its neighbors, so the finest bright points lose less in white: the Tidal Streams get 10 to 30 percent lighter, and T5's finest disc stars darker. Side by side one sees coarser dots, and nothing vanishes. A point that would get smaller than its least size keeps that size and dims by as much. T3's glow comes from stars of a pixel or two, which lose their highest light in a less sharp picture, so there bloom begins earlier (`earlier` in `sceneParams.ts`).

**What is only light has one sample to a pixel.** The four samples of `LayerPass.ts` smooth edges. T4 to T6 have none, only stars, gas and dust (`onlyLight` in `sceneParams.ts`), and are drawn with one: the same picture for two thirds of the time. It also takes far less of the graphics card's memory: with T5 and T6 both on stage on a phone about 70 MB instead of 160.

**How a tier is loaded** (`tiers/registry.ts`, since 2026-12-30). The scene of each tier, with all that only it needs (shaders, points, its own taps, the flight of T5, the two moves of T6, the places the narrator's lines stand beside), is a file of its own. What several tiers share, the bundler puts into files of its own choosing. Zipped, the main file went from 444 kB to 283, and all that a first visit loads until its picture is there from 472 to 344.

- **The first one** is asked for before React begins (`first.ts`): the save says which tier it is. So it comes side by side with the engine's file.
- **The next one** is asked for three seconds after the present one has come to rest, or at once if the line is already full, and then its slow parts are built between the frames. In real play that is hours before it is needed.
- ***Consolidate* waits for it.** `selectConsolidation` says ready only when the next scene is there. Until then the line is full and there is no button, as at the end of the last finished tier. So the engine never goes on to where the picture cannot follow. Where it does so all the same (auto-buy in the dev panel), the old scene stays until the new one has come. If the universe is suddenly in another tier (a second tab has played on, the dev panel has jumped), the picture is dark until then.
- **If a file does not come** (`bring.ts`) it is asked for again, after pauses that grow from two seconds to a minute, and at once when the device is online again. Nothing is said about it. Chrome asks for such a file only once, and after a failure takes it for lost until the page opens again. So the site is asked first, by fetching the page itself, whether it answers at all; if it has not after ten seconds, that counts as no.
- **If the site answers and the file does not come,** a newer version of the game has been put online and the files of this one are gone, or the line broke in that very moment. Then only opening the page again helps (`store/openAgain.ts`). That happens when nobody looks. If the line is full and only the button is missing, half a minute without a touch is enough, too, but not while the list is open; and it happens at once if the present scene itself is missing. Everything is saved before, and the main file of the page that would come has to be there. If somebody is looking, the picture goes dark first, and comes back if they touch it or the line breaks meanwhile.
- **What it costs.** For the game this is a new visit. The sound is silent until the next tap, as after every opening. The narrator may say a second quiet line, never the same one, and the word shows at the first taps again. A line for coming back is not said because of it: all has been saved a moment before, and that needs a minute away.
- **Only for a scene.** If the file of the sound is lost in the same way, the page does not open again for it, and that visit is silent. It is fetched in the first seconds of a visit, so a new version would have to go online, or the line break, just then.
- **Never in a loop.** The tab remembers on which main file it has opened again for which tier, and does so once for each. If the scene has come, that is struck out. If it has not, the site is asked once a minute whether it has another main file by now: for some minutes after a new version was put online, the old page may still be given out.
- **Without any scene** the picture is black, and the numbers and the menu work.
- **What the rest of the game knows of a tier** stands in small files that import nothing of its scene: `sceneParams.ts`, `flight/flightState.ts`, `moves/moveState.ts`, `solar/shellAwaited.ts`. If anything else imports a part of a scene, that part is in the main file again. `main_file.test.ts` has the list of what may be there, and fails if something else comes in.

**How a visit opens.** Nothing is on stage until the engine has said which tier it is, and the file of its scene has come. Then that tier's slow parts are built a few milliseconds at a time, its shaders compile without blocking the page (`warmUp.ts`), it is drawn unseen twice, and comes up out of the black in 0.8 seconds. The title is there meanwhile, and the numbers as soon as the engine has said what they are: until then nothing stands at the edges, or the long number would jump from 0 to its value. The same holds for another universe and for the dev panel's *View tier*. Until the picture is up the narrator says nothing and gives up nothing it waits for (`comingUp` in `stage/drawing.ts`), or on a slow phone its line would stand over black and a move of T6 still to come would be lost.

**A tier-up while the visit is still opening** loses nothing (`onStage` in `layerState.ts`). *Consolidate* may be waiting, and is pressed before the first picture is there. The old tier's scene comes up first, then that of the new one is built, a little at a time, and the move begins.

**The longest wait for shaders** is ten seconds, for the first scene of a visit and for a tier-up (`LONGEST_MS` in `warmUp.ts`; before 2026-12-26 three). The old scene goes on living meanwhile. Only a driver that never says it is ready makes use of all of it, and after that the page stands still until the shaders are there.

**A texture that two scenes share** gets its color space where it is made. React Three Fiber marks as sRGB whatever is given to a `map`, so without that T4's clouds looked different when T1's nebula had been on stage before them and when not.

**Measured on a small chip** (the one built into an AMD Ryzen 9800X3D, two compute units, perhaps like a middling phone; milliseconds of its time for a frame of 412 x 915 points with two pixels to each, everything bought):

| | T1 | T2 | T3 | T4 | T5 | T6, first view | T6, last view | Crossing |
|---|---|---|---|---|---|---|---|---|
| Before 2026-12-26 | 13 | 14 | 6 | 32 | 21 | 36 | 43 | 35 to 38 |
| 2026-12-26 | 11 | 11 | 5 | 11 | 12 | 18 | 18 | 15 to 18 |
| 2026-12-26, last step of sharpness | 5 | 5 | 3 | 5 | 6 | 9 | 8 | |
| 2026-12-28, with what moves in T5 and T6 | | | | | 13 | 21 | 24 | |
| 2026-12-28, last step of sharpness | | | | | | | 10 | |

The last row but one was measured while the computer was in use, which alone takes about a tenth. What moves costs less than a millisecond: the version before it had 13, 21 and 24, too. The last view of T6 is dearer than on 2026-12-26 because on a phone it was lowered since, so that Triangulum fills more of the window; its dust and its light are now the dearest layers (2.3 and 1.4 ms). On a chip like this the picture gets less sharp there by itself.

**How the sound is built** (`sound/`, since 2026-12-29). What one hears: [design-notes](design-notes.md) §12.

- **A file of its own.** Everything but `start.ts` is loaded once the page is idle, about 25 kB zipped, and 6 kB more for the Worker of the music. `bundle-budget.mjs` has a limit for both together, one for the tones, and one for the largest passage. If it does not come, that visit is silent. No fault in it reaches the game.
- **When it may sound.** No browser lets a page sound before the first tap. Until then the AudioContext is there and stands still, and no music is fetched. While the page is hidden it is suspended, and music and silence go on afterwards where they were: everything is planned on the audio clock, never with the page's timers. Back in view it is silent for 0.6 seconds more: around a stop Chrome lets that clock run on for a moment without playing, and where the next half second of the ground begins one would hear a click (2026-12-31).
- **Which music** (`conduct()` in `play.ts`). The ground. If three of its tones in a row do not come, each within half a minute, before there are enough to begin with, or if its Worker dies, the finished pieces play, by their own rules (`turnOf` in `music.ts`), and nothing is said about it. Whenever the player comes back to the page the ground is tried again, and the piece goes on until it is here (`tryAgain()`). The dev panel's switch is `musicKind` in `store/audioSlice.ts`, kept with the volumes.
- **The ground** (`ground/`):

| File | What it does |
|---|---|
| `ground.ts` | The conductor. Asks the score every 0.4 seconds for the tones of the next 8, hands them on, and makes the owner's warmth, width and room. It begins, follows the game, sinks for the two moves of T6 and for the flight in T5, comes back, and lets the passages in |
| `loudness.ts` | How loud it is along the course, and how far it swells within a visit. Three numbers, which the dev panel can change |
| `moments.ts` | The seven great moments of T1 to T6: how one tells that one has come, which passage it has, and which one may be needed soon (pure) |
| `passage.ts`, `passages/` | The player of a passage, and the seven files, 0.7 to 3 MB each. They are cut out of the finished pieces without encoding them anew (`experiments/ground/make/passages.mjs`) |
| `score.ts` with `harmony.ts`, `ways.ts`, `pitches.ts`, `chance.ts` | Composes. Knows no sound, no clock and no window. The same universe, visit and calls give the same music |
| `course.ts` | Where the game stands, from 0 (the sun) to 6 (the high point), and which music belongs to this universe and this visit. All of it can be read from the save |
| `stage.ts` | The page's side of the calculation: tells the Worker what is new and plays finished sound, half a second at a time, up to 8 seconds ahead. So long the page may stand still. `breaks` counts how often sound came too late |
| `worker.ts`, `calculate.ts`, `made.ts`, `voice.ts`, `room.ts` | The Worker: tones from two loops each, one echo, all at 12,000 numbers a second |
| `tones.ts`, `tones/` | The 27 loops, 2.3 MB, fetched one after the other from the first tap on. It begins with the first eight. After that one that does not come is asked for as long as the page is open, at last every five minutes |

- **Passages** (sound plan §3). `momentNow()` in `play.ts` asks at every change of the store whether a great moment has come. Nothing of it is saved: a passage that was missed stays missed, unless the move it belongs to begins again.
  - *When.* The one of the first touch is fetched with that touch, and the tones of the ground only after it. The others are fetched ahead, as soon as Consolidate or Andromeda's card is within reach and the first eight tones are here, and begin a second after the tier-up (T2 to T5), 1.5 seconds after the arrival in T6, 16 after the crossing. Each waits up to 30 seconds for its file. Then the ground goes on without it.
  - *With the ground.* `piece()` in the score makes room, keeps to the passage's chords and leads out of it. With an arrival it comes into the music that is there. Everywhere else, and also if the tones are not here yet, it is the first thing of a new score.
  - *If the tones fail while one plays,* or their Worker dies, nobody is told as long as it plays: otherwise a second music would begin over it. The tones are tried again every ten seconds, and once more when it is over. Only then does a finished piece come.
  - *The slider.* Let go in the 16 seconds after the crossing, it brings the passage at once. Pulled to zero and up again in the middle of one, the passage goes on where it would be by now. One that was still on its way begins at its beginning.
  - *Memory.* It is decoded when its moment has come and given back as soon as it is over: 11 to 16 MB, 30 in T5, 39 after Andromeda.
- **The flight in T5.** `useFlight` says when the view sets out, is there and turns, and how long that takes this time (`lasts`). Only the volume of the ground sinks, and it comes back with the view; underneath its music goes on and does not rest. Before the hole one glass is rubbed (`AT_THE_HOLE` in `cues.ts`).
- **Beginning anew.** What the score has handed out lies 8 seconds ahead. So whatever has to be heard at once (the slider let go in a silence, another universe, a jump in the dev panel, the end of a move) does not change the score but writes a new one from there on. A purchase and a tier-up only tell it where the game stands.
- **What it costs** on a desktop at the high point, against a finished piece in the running game: 1.0 percent of a core more in the browser's audio thread, 0.6 in the Worker, next to nothing on the page. About 18 MB; a piece needs 58.
- **iPhone.** The silent switch counts, and somebody's own music goes on (`audioSession`). After a call the context can say that it runs and stand still. Then it is suspended and resumed, half a second after the player is back and at every tap. None of this has been on an iPhone.
- **A finished piece** is decoded whole, about 58 MB, because an `<audio>` element would stop the player's own music on Android. So there is one piece at a time, and never are two decoded at once. A piece is 4 to 4.5 MB to fetch. If that fails it is tried once more after a rest, and then whenever the player comes back or lets go of the slider.
- **Taps.** Each tier tells `feedback/heard.ts` by name what a tap has touched; T6 also says when the other galaxies answer. A new thing needs its line in `tones.ts`. All tones come from five notes of the key the music is in.
- **The two moves of T6** have a timetable in `cues.ts`, in seconds of the move (`onTheWay.t`). Whoever changes a move changes it too.
- **Two volumes** (`store/audioSlice.ts`), kept on the device under `dark-filaments:sound`, not in the save. At zero no music is kept, fetched or calculated (the Worker ends) and no tone is made.
- **Nothing is cut off.** Before the loudspeaker everything goes through a curve that changes nothing below three quarters of what it can do, and rounds off what would go above it (`ceiling()` in `play.ts`).
- **Never faster than 48,000 numbers a second** (`newContext()` in `play.ts`). A context takes the speed of the loudspeaker, and one of the owner's runs at 192,000. There four taps a second cost 27 percent of a core instead of 2.5, rendered without a loudspeaker. In the running game they cost about 11 at 48,000.
- **To measure it** without hearing it: `experiments/sound-t6/measure-glass.mjs`.

---

## 4. Module boundaries & API contracts

### 4.1 The engine's public surface (`game/src/engine/index.ts`)

The barrel re-exports exactly what the others need. **Only the Worker and the tests run the engine.** The store and the UI read its tables and pure helpers (`UPGRADES`, `TIERS`, `cost`) and its types; the scene reads only the store. This is the seam that keeps the engine pure.

```ts
// engine/index.ts — the complete public surface
export {
  UPGRADES, DEFAULT_PARAMS, SAVE_VERSION, TIERS,   // data.ts (TIERS = new tier metadata table, §4.7)
} from './data';
export {
  selfContrib, synergyMult, computeRates, cost,
  // computeMpc/Mps/Aps retained as named exports for harness parity even though
  // computeRates is the live path — the prototype exports them and parity asserts on them.
  computeMpc, computeMps, computeAps,
} from './core';
export {
  runSimulation, composeCarryChain, computeCarryover, upgradesForTier, TIER_CONFIGS,
} from './runner';
export {
  decideAction, classify, stackableVpc, oneShotVpc,
} from './strategy';
export { reconstructFromOfflineWindow } from './offline';
export {
  serializeState, deserializeState, computeSchemaSig,
} from './save';
export type {
  EngineState, SavePayloadV5, Upgrade, Carry, Params, EngineSnapshot,
  Action, TierMeta, BuyLogEntry, Milestone, DueLine, NarratorMemory,
} from './types';
```

**Hard rule (CI-enforceable via ESLint `no-restricted-imports`):** files under `engine/` may not import from `react`, `three`, `@react-three/*`, `zustand`, or any `../scene`/`../ui`/`../store`/`../workers` path. The engine compiles under `tsconfig.worker.json`-compatible libs (no DOM dependency beyond what the prototype already uses — note `localStorage` access in `save.ts` is guarded by `typeof localStorage` exactly as the prototype does, so it stays Worker- and Node-safe).

### 4.2 Engine types (`game/src/engine/types.ts`)

Types are added **over** the existing shapes — the data model is not redesigned. These are the exact field names the prototype uses (verified against `core.js`, `save.js`, `offline.js`).

```ts
export interface Upgrade {
  name: string; tier: number; initCost: number; costGrowth: number;
  maxLevels: number; consolidation: number;
  baseMps: number; addMps: number; selfMps: number;
  baseMpc: number; addMpc: number; selfMpc: number;
  baseAps: number; addAps: number; selfAps: number;
  allMps: number; allMpc: number; allAps: number;
  synergies: Array<{ target: string; multiplier: number; kind?: 'additive' }>;
  carryMpsMult?: number;                 // hidden channel (Subhalo, T3)
  completionist: boolean;
  desc?: string; descByLevel?: string[];   // the narrator's purchase line, or one for each level
}

export interface Carry {
  allMps: number; allMpc: number; allAps: number;
  carryMps: number; carryMpc: number; carryAps: number;
}

export interface EngineState {        // canonical (SavePayload.game) names
  mass: number;
  consolidation: number;
  currentTier: number;
  levels: Record<string, number>;
  carry: Carry;
  consolidationThreshold: number;
  consolidationHitMs: number | null;
  totalClicks: number;
  sessionStart: number;
  totalPausedMs: number;
  massGainedClicks: number;
  massGainedPassive: number;
  massGainedAuto: number;
  tickCount: number;
  tierSnapshots: Array<{ tier: number; levelsAtEnd: Record<string, number> | null; [k: string]: unknown }>;
}

export interface Params {             // mirrors DEFAULT_PARAMS
  tickIntervalMs: number; baseMpc: number; baseMps: number;
  consolidationThreshold: number; consolidationGrowth: number;
  cpm: number; saveVpcThreshold: number;
  longSaveTimeThresholdSec: number; longSaveTolerance: number;
  engagement: number; scenario: 'completion' | 'threshold';
  perTierEngagement: Record<number, number>;
  // worker-runtime additions (not persisted):
  autoCpm?: number; autoclickerOn?: boolean;
}

// The snapshot the Worker posts. Display-shaped — derived, not the raw state.
export interface EngineSnapshot {
  seq: number;                         // monotonic; client drops stale snapshots
  tapsCounted: number;                 // taps already in `mass`; the client adds the ones it has sent since
  mass: number;
  mps: number; mpc: number; aps: number;
  currentTier: number;
  consolidation: number;
  consolidationThreshold: number;
  consolidationReady: boolean;         // the gate is open, and there is a next tier
  levels: Record<string, number>;
  affordable: string[];                // upgrade names the player can afford right now
  recentPurchase: { name: string; tier: number; level: number } | null;   // for the narrator
  recentTierUp: { fromTier: number; toTier: number } | null;
  causalConnections: number;           // static placeholder in Act 1
  paused: boolean;
  tickCount: number; tierStartSec: number;   // for the dev panel's clock
  // Welcome-back, on one snapshot after time away (closed, hidden or frozen page):
  offlineReturn: { elapsedSec: number; massGained: number } | null;
}
```

### 4.3 Worker postMessage contract (`game/src/workers/protocol.ts`)

Both directions are explicit and versioned. The client and worker import this shared module so the contract cannot drift between them.

**Main → Worker (`Action`):**

```ts
type Action =
  | { type: 'INIT'; state: EngineState | null; params: Params; offlineSec: number }
        // state=null → fresh universe. offlineSec → boot-time reconstructFromOfflineWindow
        // (pure-idle: cpm 0, allowPurchases false) applied before ticking starts.
  | { type: 'BUY'; upgrade: string }            // purchase request; worker validates affordability authoritatively
  | { type: 'CLICK'; count?: number }           // tap income; count defaults 1 (batched taps)
  | { type: 'SET_PARAMS'; patch: Partial<Params> }   // dev param overrides
  | { type: 'TIER_UP' }                          // commit consolidation gate → next tier (carry recompose)
  | { type: 'SKIP_TO_TIER'; tier: number }       // dev only
  | { type: 'FINISH_TIER' }                      // dev only: buy what the tier still needs
  | { type: 'TIME_SKIP'; seconds: number; profileParams: ProfileParams }  // dev fast-forward
  | { type: 'PAUSE'; paused: boolean }
  | { type: 'REQUEST_SAVE' }                     // worker replies with SAVE payload (authoritative state)
  | { type: 'SET_TICK_HZ'; coreHz: number; snapshotHz: number };  // background throttle
```

**Worker → Main:**

```ts
type WorkerMessage =
  | { type: 'SNAPSHOT'; snapshot: EngineSnapshot }       // pushed at snapshotHz (default ~4 Hz)
  | { type: 'SAVE'; payload: SavePayloadV5 }             // reply to REQUEST_SAVE; also unasked after a purchase or a tier-up
  | { type: 'TRANSITION'; fromTier: number; toTier: number }  // discrete event: drives scene cinematic
  | { type: 'PURCHASE_OK'; upgrade: string; level: number }   // reconciles optimistic main-thread click/buy
  | { type: 'PURCHASE_REJECTED'; upgrade: string; reason: 'unaffordable' | 'maxed' | 'unknown' }
  | { type: 'JUMPED'; skip: SkipReport | null }         // dev only: a jump or skip is over; for a skip, the seconds and mass
  | { type: 'ERROR'; message: string };
```

**Cadence (locked):**
- **Core tick:** 1 Hz in foreground (`setInterval`-equivalent inside the Worker; counted against the wall clock, every second once, so neither drift nor a frozen page loses any). The engine math is 1 Hz by design — this matches the prototype exactly.
- **Snapshot post:** ~4 Hz (every ~250 ms), coalesced — only post if the snapshot differs meaningfully from the last (mass always changes, so this is effectively "post every 250 ms while unpaused, plus immediately on any discrete event").
- **Discrete events** (`TRANSITION`, `PURCHASE_OK/REJECTED`) post immediately, out of the snapshot cadence, so the scene reacts on the same frame as the player action.
- **Background:** a hidden page gets a snapshot every 5 s (`SET_TICK_HZ { coreHz: 1, snapshotHz: 0.2 }`); on visible, back to 4 Hz. Time does not depend on it. The browser may slow or freeze the Worker, and some phones stop `performance.now()` while they sleep, so the Worker counts by `Date.now()`: when it runs again it counts every second it missed, in one step (`catchUp` in `engine.worker.ts`). The main thread adds no time of its own while the page lives.

> **Risk flag (Decision 2 — Worker + offline duality):** time is counted in two places, and never the same second in both: by the Worker while the page lives, and by the boot path (`prepareReInit`, from the save's own date) when it did not. Both use the same step, `applyTick`. The boundary second at the handoff is counted once: the window is floored to whole seconds and the Worker starts its next second from `now` on INIT. `validate_offline.test.ts` asserts the handoff, and that one step equals the engine's second-by-second window.

**Two tabs:** only the tab being played writes the save. The rules are at the top of `store/persistence.ts`.

### 4.4 The Worker tick loop (`engine.worker.ts`)

The Worker holds the only mutable engine state. Its loop mirrors the prototype's playtest tick (the same `core.computeRates` → mass accrual → strategy-free player-driven purchases). Key point: **in the real game the player buys, not the strategy** — `decideAction` is NOT in the live loop. The Worker handles `BUY` actions directly (validate cost via `core.cost`, decrement mass, increment level, recompute consolidation). `decideAction`/`strategy.ts` is only used by `reconstructFromOfflineWindow` (when `allowPurchases` is true — which boot never sets) and by the harnesses. So in v0.1 the live game uses: `data`, `core`, `runner.composeCarryChain` (on tier-up), `save`. The full `strategy` + `sweep` modules port for harness parity but aren't on the live path.

### 4.5 Zustand slices (`game/src/store/`)

Sliced so an engine tick touching `mass` doesn't re-render the upgrade menu.

```ts
// engineSlice — hydrated by engineClient on each SNAPSHOT
interface EngineSlice {
  snapshot: EngineSnapshot | null;
  applySnapshot(s: EngineSnapshot): void;        // drops stale seq; sets snapshot
  tapsSent: number;                               // taps sent to the Worker since the page opened
  reflectClick(count: number): void;              // counts them, before they are posted
}
// uiSlice — which view, menu and panel are open
interface UiSlice {
  menuOpen: boolean;
  menuCover: { right: number; bottom: number };     // pixels the open menu takes
  activeModal: 'settings' | 'return' | null;
  lessMovement: 'off' | 'on' | 'device';            // kept on the device, not in the save
  appView: 'title' | 'game';
  tiersHere: number[]; tiersLost: number[];         // scenes that have come, and those that cannot be had any more (§3)
}
// narratorSlice — what the narrator still owes, and which quiet lines it has said.
// Saved with the universe. Who speaks when: ui/narrator.ts
// Each due line also says how often it was begun and cut off (narratorQueue.ts), and those of
// Sagittarius A*, of the arrival in T6 and of Andromeda how often the view was on its way there
// (scene/flight/first.ts, scene/moves/owed.ts).
interface NarratorSlice { narrator: { due: DueLine[]; quiet: string[] }; }
// devSlice — only meaningful on the dev route
interface DevSlice {
  showInspector: boolean; freeOrbit: boolean; forcedTier: number | null;
  timeSkipSeconds: number; /* … */
}
// audioSlice — how loud, 0 to 1. Kept on the device, not in the save
interface AudioSlice { musicVolume: number; tapVolume: number; }
```

**Hydration:** `engineClient` calls `store.getState().applySnapshot(snapshot)` on each `SNAPSHOT` message. Selectors (`selectors.ts`) read `snapshot.*`:

```ts
export const selectMass         = ({ snapshot, tapsSent }) => snapshot ? snapshot.mass + Math.max(0, tapsSent - snapshot.tapsCounted) * snapshot.mpc : 0;
export const selectRates        = (s) => ({ mps: s.snapshot?.mps ?? 0, mpc: s.snapshot?.mpc ?? 0, aps: s.snapshot?.aps ?? 0 });
export const byItself           = ({ mps, mpc, aps }) => mps + aps * mpc;   // mass per second on the screen, while nobody taps
export const selectTier         = (s) => s.snapshot?.currentTier ?? 1;
export const selectLevels       = (s) => s.snapshot?.levels ?? {};
export const selectConsolidation= (s) => ({ value: s.snapshot?.consolidation ?? 0, threshold: s.snapshot?.consolidationThreshold ?? 0, ready: !!s.snapshot?.consolidationReady && (s.forcedTier !== null || s.tiersHere.includes(s.snapshot.currentTier + 1)) });
export const selectAffordable   = (s) => s.snapshot?.affordable ?? [];
```

Components subscribe with `useStore(selectMass)` etc. — narrow slices, no whole-snapshot subscriptions. The optimistic-click reconciliation: `reflectClick` counts a tap as sent; each snapshot says how many of them its `mass` already includes (`tapsCounted`), and `selectMass` adds the rest at the current mass per tap. So a tap shows at once, no snapshot takes it back, and spending shows with the snapshot that follows it. The snapshot also says how many of the next taps get what only the hand gives (`handFree`), so that this shows at once, too. `ui/handPace.ts` counts by the same rule as the worker, without asking it: one tap a second, and one unused second is kept. The scene reads `selectTier`/`selectLevels`/`recentPurchase` only — **never the Worker directly.**

### 4.6 Save v5 payload (`SavePayloadV5`)

Clean break. Same structural shape as the prototype's v4 `SavePayload.game` (so `offline.ts` and the harnesses port unchanged), but `SAVE_VERSION = 5` and **`deserializeState` refuses anything `< 5` and anything `> 5`** — no migration code. The `mpsFloor/mpcFloor/apsFloor` → `carryMps/carryMpc/carryAps` translation that the prototype did at the boundary is **dropped**: the React engine uses canonical `carry.*` names natively from the start (the live state IS the canonical shape, since there's no legacy playtest UI feeding relic names). This is a genuine simplification the clean break buys us.

```ts
interface SavePayloadV5 {
  version: 5;
  savedAt: number;
  schemaSig: string;                  // FNV-1a over UPGRADES (tier:name|…), same algorithm as prototype
  game: EngineState;                  // canonical names throughout — no relic translation
  narrator?: NarratorMemory;          // added by persistence.ts; older saves have none
  meta: { appBuild: string; lastTier: number; };
}
```

**The save code** (`store/saveCode.ts`) is the whole save as a text: `DF5.<length>.<the save, compressed, in base64>.<checksum>`. New fields in the save are carried without extra work. `readSaveCode` tells apart a text that is no code, one that is cut, changed, older or newer.

**Another universe** takes the place of this one only through `replaceUniverse` (`store/persistence.ts`). It puts the present one aside under a key of its own, for one step back, and never touches the save of a newer version. The page then opens again on the other universe.

**Keeping it:** once something is owned, the game asks the browser once per visit not to clear its data. Firefox would put a question to the player, so it is not asked.

### 4.7 New tier metadata table (`TIERS` in `data.ts`)

**Still to be changed with the numbers of T7:** the table below is as in the code, with eleven tiers. By the [plan for T7 to T10](t7-to-t11-plan.md) it becomes: 7 *Local Supercluster*, 8 *Cosmic Web*, 9 *Filament*, 10 *Causal Horizon*, and 11 goes. With it go the targets for T7 to T11 in `engine/profiles.ts` (weeks, with a turn at T10), their twin in `Prototype/src/sim/profiles.js`, and what both `profiles_smoke` tests ask of them.

The prototype derives tier names ad hoc. The scaffold needs an explicit `tier → { name, sceneId, transitionInId }` table so the scene registry and chrome can resolve a tier without hardcoding. This is **new structure layered over the existing data, not a data-model change** — it reads the same tier numbers the engine already uses.

```ts
export const TIERS: Record<number, TierMeta> = {
  1: { name: 'Solar System',          act: 1, peak: false },
  2: { name: 'Stellar Neighborhood',  act: 1, peak: false },
  3: { name: 'Dwarf Spheroidal',      act: 1, peak: false },
  4: { name: 'Galactic Arm',          act: 1, peak: false },
  5: { name: 'Galaxy',                act: 1, peak: false },
  6: { name: 'Local Group',           act: 1, peak: true  },   // PEAK
  7: { name: 'Galactic Cluster',      act: 2, peak: false },   // Eridanus Reach pivot
  8: { name: 'Supercluster',          act: 2, peak: false },
  9: { name: 'Filament',              act: 2, peak: false },
  10:{ name: 'Cosmic Web',            act: 2, peak: false },   // INVERSION
  11:{ name: 'Causal Horizon',        act: 2, peak: false },   // final
};
```

---

## 5. The engine-port checklist (parity-gated)

**This is the first work and it gates everything else. The TS engine must produce byte-identical output to the prototype JS engine before any Worker, store, scene, or UI work proceeds.**

### 5.1 Mechanical port steps

1. **Copy, don't rewrite.** For each of `data / core / runner / strategy / offline / save / sweep`, copy the prototype `.js` body into the corresponding `.ts`, strip the IIFE wrapper + UMD shim, convert `global.DF.sim.X = {…}` to ES `export`. Preserve every comment (they document the calibration history and the load-bearing math). Preserve every numeric literal exactly.
2. **Resolve cross-module references.** The prototype's `deps()` pattern (`offline.js`, `runner.js` reach into `DF.sim.*` or `require()`) becomes plain `import { core } from './core'`. The lazy-resolution gymnastics go away — ES modules handle load order.
3. **Add types over shapes (`types.ts`).** Annotate the copied bodies. Do NOT change a single computation. Where the JS used `s.levels[u.name]` with implicit `undefined`, keep the `if (!N) continue` guards — they are load-bearing (an unowned upgrade reads `undefined`, falsy, skipped).
4. **`save.ts` clean-break edits:** drop the `mpsFloor→carryMps` translation; `SAVE_VERSION = 5`; `deserializeState` refuses `!= 5`. Everything else (FNV-1a `computeSchemaSig`, the localStorage guards) ports verbatim.
5. **ESLint guard:** add `no-restricted-imports` blocking `react`/`three`/`zustand`/scene/ui/store from `engine/**`.
6. **`tsc` clean** under strict TS (the spike's tsconfig is the baseline; `noUnusedLocals`/`noUnusedParameters` on). The prototype's unused-var-tolerant JS will surface a few — fix by removal, never by behavior change.

### 5.2 Porting the 4 harnesses to Vitest

Each prototype harness is a Node script using `require('../sim/X.js')` and a hand-rolled assert/counter. Port pattern:

- Replace `require('../sim/data.js')` (side-effect that attaches to `window.DF`) + `const X = require('../sim/X.js')` with `import * as engine from '../../engine'`.
- Wrap each existing assertion block in Vitest `test(...)` / `expect(...)`. **The assertion VALUES are copied verbatim** — these are the byte-identical fixtures (T1 11m 40s, T2 1h 8m, the 56/38/28/396 check counts, the exact mass/level outputs). The check COUNT must match: `save_migration` → 56, `validate_offline` → 38, `validate_subhalo` → 28, `profiles_smoke` → 396.
- `save_migration.test.ts` is the one that changes semantically (clean break): drop the v1/v2/v3-refused-load assertions, add v5-round-trip + `<5 refused` + `>5 refused`. The check count will differ from 56 here and that's expected and correct — document the delta.

### 5.3 The parity gate (`parity.test.ts`) — NEW, load-bearing

This is the proof that the TS port didn't drift. It runs **both engines** and asserts byte-equality.

- The prototype JS engine is loadable from Node today (UMD shims). Import it via a small fixture loader that `require`s the prototype files from `../../../Prototype/src/sim/` (relative path from `game/src/test/engine/`). The prototype stays in the repo, so this path is stable.
- For a battery of scenarios (T1 full run, T2 full run with carry, T3 with the Subhalo hidden channel, T4, a `reconstructFromOfflineWindow` pure-idle window, a `runSimulation` at the canonical seed/cpm), call the **same function on both engines** and `expect(tsResult).toEqual(jsResult)` on the full returned object (mass, levels, carry, consolidation, milestones).
- **Gate:** parity.test.ts must be green before E2 (Worker) starts. If it's red, the port has a bug and nothing downstream is trustworthy.
- Tolerance: **exact** for integer/level fields; the prototype already runs deterministic float math (no RNG in the core path; `runSimulation` is deterministic; only the harness's engagement-profile sampling uses seeded mulberry32, which we don't exercise in parity beyond fixed seeds). Use `toEqual` (exact) first; if IEEE-754 reordering from the IIFE-strip causes last-bit differences, fall back to `toBeCloseTo` at 12 sig-figs and document why — but the expectation is exact, since we're not reordering operations.

### 5.4 Verification before claiming the port done

- `tsc --noEmit` clean.
- All 4 ported harnesses green at their expected check counts (with the documented `save_migration` delta).
- `parity.test.ts` green (exact byte-equality across the scenario battery).
- ESLint `engine/**` import-purity rule green.

---

## 6. Scene absorption plan

The galaxy-spike is further along than a "spike" — it has a full T1 solar system, a full T2 stellar neighborhood with conditional upgrade components, a 10-second T1→T2 cinematic, a title screen, click-feedback pull particles, two UI chromes, and a ReturnModal. The absorption is a **refactor-in-place-then-move**, not a rebuild.

### 6.1 Move + restructure

1. **Lift the renderer config into `CosmicCanvas.tsx`.** The spike has a `<Canvas>` per scene (`MainScene`, `T1Scene`, `T2Scene`, `T5Scene`) each redefining camera/dpr/gl. Consolidate to one `CosmicCanvas` that takes a `tier` prop, mounts the tier's scene from `scene/tiers/registry.ts`, and owns the shared rig (Bloom, background layers, camera). **Use the standard depth buffer** (`gl={{ antialias: true }}`). *(Originally specced as `gl={{ logarithmicDepthBuffer: true }}` per Decision 8; reverted 2026-05-22 — see §12.4 for the root cause and rationale. Standard depth is correct-by-default for the stylized, per-tier-bounded scenes; the extreme-scale span is handled across tiers via separate scenes + transitions, never as one frame.)*
2. **Extract `sceneParams.ts` per tier.** NOTES.md flags the magic-number duplication explicitly (spin rate duplicated across `Galaxy.tsx`/`TwinklingStars.tsx`; the `rotation={[Math.PI/2.3, 0.18, 0]}` repeated across 5 BlackHole components). Pull every "must-match-across-components" constant into `sceneParams.ts` keyed by tier. This is the NOTES.md "couplings to fix in the real scaffold" task, done during absorption.
3. **Components move verbatim** into `scene/components/` (they're already clean R3F). The seeded-RNG + primitive-`useMemo`-deps pattern (NOTES.md "Bugs hit and fixed") is already in `Nebula.tsx`/`OpenCluster.tsx` — preserve it; it's the codebase pattern.
4. **Tier scenes** (`T1Scene`/`T2Scene`/`T5Scene` + `MainScene`'s composition) become `scene/tiers/T1SolarSystem.tsx` etc. `MainScene` and `T1Scene` overlap heavily (MainScene is the title→T1 unified canvas); fold MainScene's title-phase logic into `cameraRig.tsx` + `TitleScreen.tsx` and keep one T1 scene composition.
5. **Transitions:** one camera move through one space for every tier-up, in `scene/transitions/nestedMove.ts` and `nestings.ts` (§11). It has replaced the film that was made for T1 to T2 alone.

### 6.2 Wire to engine state (the key change)

Today the spike scenes drive themselves from mock controls (`T2Controls`, dev panels, hardcoded click economy in the chromes). In `game/` they read the engine:

- **Tier mounting:** `CosmicCanvas` reads `selectTier` → mounts `registry[tier]`. A `TRANSITION` worker message (or `recentTierUp` on the snapshot) triggers the cinematic via `transitionRegistry`.
- **Conditional upgrade components → `useNamedOneShots` hook (STUB).** The spike already mounts upgrade visuals conditionally (Wolf-Rayet activation, Microlensing, etc.). In `game/`, `useNamedOneShots.ts` subscribes to `selectLevels`, diffs against owned one-shots, and returns a mount/unmount list with a `freshStart` flag (the NOTES.md activation pattern). v0.1 wires the **mechanism** (purchase a one-shot → its scene component mounts with `freshStart=true`) and stubs the **content** (which component maps to which one-shot beyond the handful the spike already built). The CD-7 rule ("named one-shots are universe events") is satisfied structurally; per-tier content attaches later.
- **Stackable density.** Each tier scene reads the owned levels and maps them to its own look; no two tiers thicken in the same way. `useShownLevels` says what was there when the scene opened, `Swell` and `useGlide` let the rest arrive instead of pop (T2 is the example); `useSceneLevels` is the plain owned state.
- **Click feedback:** `PullParticles` + `pullEvents` move over; the tap handler calls `engineClient.send({type:'CLICK'})` AND `store.reflectClick(count)` (optimistic) AND fires a `pullEvents` spawn — the visual is independent of the authoritative income, so tap feel is instant.

### 6.3 TS-error cleanup (Decision 8 wants `tsc` passing in CI)

The brief flags two known errors; verified against the source:

1. **Unused `sgn` in `Galaxy.tsx`** (line 13: `const sgn = () => (Math.random() < 0.5 ? 1 : -1)`). Either delete it or use it — `noUnusedLocals` is on. Quick: delete if no consumer; grep confirmed it's declared.
2. **drei `OrbitControls` ref-type mismatch across ~6 scene files** (`MainScene`, `T1Scene`, `T1UITestScene`, `T2Scene`, `T2UITestScene`, `T5Scene` all carry `controlsRef`/`OrbitControlsImpl`). The spike works around it with a hand-rolled `type OrbitControlsImpl = { reset: () => void }`. In `game/`, fix once: a shared `useOrbitControlsRef()` hook in `cameraRig.tsx` typed against drei's actual `OrbitControlsChangeEvent`/`OrbitControlsProps['ref']` element type (`three-stdlib`'s `OrbitControls`), eliminating the per-file workaround. Since the curated-camera decision (NOTES.md) reserves free-orbit for dev/Inventory, most tier scenes won't even mount `OrbitControls` in shipped mode — the ref lives in `cameraRig.tsx` behind the `devSlice.freeOrbit` gate, so the mismatch is solved in exactly one place.

Run `tsc --noEmit` on the absorbed scene as the acceptance gate for the absorption phase.

### 6.4 Camera philosophy (carried from NOTES.md)

Curated camera by default; free orbit gated to dev (`devSlice.freeOrbit`) and the future Inventory artifact. `cameraRig.tsx` owns curated drift + transition tweens; `OrbitControls` mounts only when `freeOrbit` is true. This bakes the locked decision into the architecture rather than leaving it to each scene.

---

## 7. Phased implementation sequence

Phases written top-down so a fresh session executes in order. Owner column: `app-developer` does code execution under engineering-director supervision; `Plan`/architecture-level checks loop in as noted.

### Phase G0 — Repo + tooling stand-up
**Estimate:** 0.5 session. **Prereqs:** none. **Blocks:** everything.
- Create `game/` (sibling to `Prototype/`, `experiments/`). `npm create vite@latest` React-TS, then align deps to the spike's proven versions (R3F 9, drei 10, three 0.184, React 19 — **RESOLVED 2026-05-21: React 19 locked** in the tech stack via rules-guardian, matching the proven spike; the prior "CLAUDE.md says React 18" tension is gone. Pin React 19 + R3F 9 to the spike's versions).
- Add Vitest, Playwright, ESLint (port spike's config + add `engine/**` import guard).
- tsconfig project references: app / node / worker split.
- `vite.config.ts`: react plugin, `worker: { format: 'es' }`, build target.
- Skeleton `App.tsx` + `main.tsx` that renders "Dark Filaments" so the dev server boots.
- **Verify:** `npm run dev` serves; `tsc --noEmit` clean on the skeleton; `git` shows `game/` tracked.

### Phase G1 — Engine port + parity gate
**Estimate:** 1.5 sessions. **Prereqs:** G0. **Blocks:** G2, G3, G5. **The critical first deliverable.**
- §5.1 mechanical port of all 7 engine modules + `types.ts` + `index.ts` barrel.
- §5.2 port the 4 harnesses to Vitest.
- §5.3 build `parity.test.ts` against the prototype JS engine.
- **Verify (§5.4):** `tsc` clean; 4 harnesses green at expected counts; parity green; import-purity green. **Do not proceed to G2 until parity is green.**

### Phase G2 — Worker + store + optimistic clicks
**Estimate:** 1.5 sessions. **Prereqs:** G1. **Blocks:** G4 (UI), G6 (scene wiring).
- `protocol.ts` (the §4.3 contract), `engine.worker.ts` (the §4.4 tick loop — player-driven BUY, not strategy), `engineClient.ts`.
- Zustand slices (§4.5) + `selectors.ts`.
- Optimistic click reflection + reconciliation.
- A throwaway debug DOM readout (mass/MPS/tier) to prove the loop end-to-end before any real UI.
- **Verify:** open dev server, click → mass rises instantly (optimistic) and reconciles on next snapshot; BUY → level increments authoritatively, PURCHASE_REJECTED surfaces on unaffordable; manual tier-up via a temp button recomposes carry; `validate_offline.test.ts` extended with the re-INIT handoff parity assertion (§4.3 risk flag) and green.

### Phase G3 — Save + persistence + offline boot
**Estimate:** 1 session. **Prereqs:** G1 (save.ts), G2 (engineClient). **Blocks:** the patient-universe return + welcome-back.
- `persistence.ts`: boot-restore (read localStorage → INIT worker with `offlineSec = now - savedAt`, pure-idle accrual) + 10 s autosave (REQUEST_SAVE → write) + saves on hide, on `beforeunload`, after every purchase and tier-up, and as soon as the crossing in T6 counts as a try.
- Hidden, frozen and second tabs (§4.3).
- `offlineReturn` surfaced on the snapshot → the narrator (`ui/narrator.ts`; quiet, unannounced — load-bearing welcome-back rule).
- **Verify:** buy upgrades, refresh → state restored; close tab for a measured gap, reopen → mass accrued matches a hand-computed pure-idle window; `save_migration.test.ts` green; refusing a `version: 4` save starts fresh.

### Phase G4 — Scene absorption
**Estimate:** 2 sessions. **Prereqs:** G0 (can start in parallel with G1/G2; wiring needs G2). **Blocks:** nothing downstream; the visual layer.
- §6.1 move + restructure (CosmicCanvas, sceneParams, components, tiers, transitions).
- §6.3 TS-error cleanup (the `sgn` unused + the OrbitControls ref-type fix).
- §6.2 wire to engine state for T1/T2 (tier mount via selector, click feedback → engineClient, `useNamedOneShots`/`useStackableDensity` STUBS with the mechanism live for the upgrades the spike already built).
- **Verify:** `tsc` clean on absorbed scene; T1 scene renders driven by engine tier; tap fires PullParticles + engine CLICK; buying a one-shot the spike supports mounts its scene component with `freshStart`. **UI/feel verified by human — flag that the agent cannot verify visual feel.**

### Phase G5 — UI chrome on engine state
**Estimate:** 1.5 sessions. **Prereqs:** G2 (selectors), G4 (scene to layer over). **Blocks:** the Playwright smoke.
- Absorb the spike's `T1UIChrome`/`T2UIChrome`/`TitleChrome` into `ui/` as engine-driven components (§3 ui tree): MassReadout, ConsolidationBar, CausalConnections (static), UpgradeSheet + prose-first UpgradeCard (4 fields, affordability glow from `selectAffordable`), NarratorSurface (fading register), ClickVerb (rotating, clinical), SettingsGear (stub), TitleScreen.
- Replace all mock-economy reads with selectors.
- Tier-up gate: ConsolidationBar `ready` → a Consolidate affordance → `engineClient.send({type:'TIER_UP'})` → transition cinematic.
- **Verify:** chrome reads live engine; upgrade cards show real cost/level; affordability glow on real affordability; consolidation gate fires real tier-up. Human verifies feel.

### Phase G6 — Dev route + tooling
**Estimate:** 1 session. **Prereqs:** G2 (worker actions), G3 (offline for time-skip). **Parallelizable** with G5.
- `dev/DevRoute.tsx` mounted only when `import.meta.env.DEV` (tree-shaken from prod; since December 2026 also in the trial build). Env-gated route (e.g. `/dev` or a key-toggle like the spike's backtick).
- TierSkip (`SKIP_TO_TIER`), FastForward (`TIME_SKIP` via `reconstructFromOfflineWindow` with `allowPurchases` per a buyer profile), ParamOverrides (`SET_PARAMS`), SnapshotInspector, SceneSwitcher (force-mount any tier + free-orbit toggle for authoring).
- **Verify:** prod build (`vite build`) contains no dev code (grep the bundle); dev route skips tiers, fast-forwards, overrides params; free-orbit toggle works for scene authoring.

### Phase G7 — CI + Playwright smoke + bundle budget
**Estimate:** 1 session. **Prereqs:** G1–G5. **The acceptance gate for v0.1.**
- `playwright.config.ts` + `boot.smoke.spec.ts`: app boots to title → Begin → T1 chrome visible → a tap raises mass → a programmatic BUY increments a level → reload restores state → a forced consolidation fires a tier transition. (Drive the engine via a dev/test hook to avoid waiting real calendar time — e.g. a test-only `TIME_SKIP` or seeded high-mass INIT.)
- `.github/workflows/ci.yml`: on push → `tsc --noEmit` + `vitest run` + `playwright test` + bundle-size budget check (fail if `dist/` main chunk exceeds a set ceiling — pick an initial budget like 1.5 MB gzipped for the three-heavy build and tighten later).
- **Verify:** CI green on a clean push; intentionally break parity → CI red; bundle over budget → CI red.

### Critical path

```
G0 → G1 → G2 → G3 ┐
                  ├→ G7 (CI gate)
G0 → G4 ──────────┤
G2 → G5 ──────────┘
G2/G3 → G6 (parallel with G5)
```

- **Critical path:** G0 → G1 → G2 → G5 → G7 ≈ **6 sessions** (G3 and G4 parallelize against the path; G6 parallels G5).
- **Total work:** **~9–12 sessions.**
- **Parallelizable:** G4 (scene absorption) can run alongside G1/G2 since absorption + TS-cleanup don't need the engine wired until the end of G4. G6 (dev tooling) parallels G5 (UI). G1 is the one hard serialization point — nothing real proceeds until parity is green.

### Appendix: phase summary table

| Phase | Estimate | Prereqs | Output |
|---|---|---|---|
| G0 Repo + tooling | 0.5 | — | `game/` boots; tsc clean skeleton |
| G1 Engine port + parity | 1.5 | G0 | Headless TS engine; 4 harnesses + parity green |
| G2 Worker + store + clicks | 1.5 | G1 | Live tick loop off the render thread; sliced store |
| G3 Save + offline boot | 1.0 | G1, G2 | Persistence + patient-universe return |
| G4 Scene absorption | 2.0 | G0 (wire needs G2) | Engine-driven cosmic scene; TS errors gone |
| G5 UI chrome | 1.5 | G2, G4 | Prose-first chrome on live engine |
| G6 Dev route + tooling | 1.0 | G2, G3 | Env-gated tier-skip / fast-forward / overrides |
| G7 CI + smoke + budget | 1.0 | G1–G5 | GitHub Actions gate |

---

## 8. Testing strategy

| Layer | Tool | What it guards |
|---|---|---|
| Engine math | Vitest (`parity.test.ts`) | The TS port drifting from the tuned JS engine. Exact byte-equality across a scenario battery. The single most important test in the build. |
| Engine harnesses | Vitest (4 ported) | The T1–T4 numerical lock. Same fixtures, same assertions (56/38/28/396, with the documented `save_migration` clean-break delta). |
| Worker/offline duality | Vitest (`validate_offline.test.ts` + re-INIT handoff assert) | Mass double-counting at the offline→live handoff (§4.3 risk). |
| Save round-trip | Vitest (`save_migration.test.ts`, `persistence_boot.test.ts`, `save_code.test.ts`) | v5 round-trip; `<5`/`>5` refusal; what happens at the start; damaged save codes. |
| Browser | Playwright (`boot.smoke.spec.ts`, `settings.spec.ts`) | Ten walks through the built game: begin, tap, buy, reload, tier-up, hurried taps, dimming, the menu, two tabs, a newer save, settings. |
| Import purity | ESLint (`no-restricted-imports`) | `engine/**` accidentally importing React/Three/Zustand — the seam that keeps the engine portable. |
| Bundle size, no dev tools | CI budget check | Three.js + R3F bloat creeping past a ceiling, and the dev panel in the normal build. |
| Sound | Vitest (`play_ground.test.ts`, `play_moments.test.ts`, `ground_*.test.ts`, `play.test.ts`, `music.test.ts`, `tones.test.ts`, `cues.test.ts`, `heard.test.ts`), Playwright (`sound.spec.ts`) | When the ground begins, sinks, follows and gives way, and that it is what the owner heard on the page; which piece comes when, each passage once and at its moment, the flight, a context that stands still, a net that fails, tones for everything one can tap, silence before the first tap and while hidden. Whether it is beautiful: **human only**. |
| Sharpness, opening | Vitest (`sharpness.test.ts`, `warm_up.test.ts`) | A picture that swings between sharp and soft, or is seen half ready. |
| Visual feel | **Human only** | Camera, click feedback, narrator timing, chrome legibility. The agent explicitly cannot verify feel — this is called out per phase. |

**Locked harnesses (must stay green after any engine edit):** `parity.test.ts`, `validate_offline.test.ts`, `validate_subhalo.test.ts`, `profiles_smoke.test.ts`, `save_migration.test.ts`. The prototype's copies stay as the calibration tool's gate; the two sets diverge only when a deliberate retune lands in both.

---

## 9. CI config shape (`.github/workflows/ci.yml`)

```yaml
name: game-ci
on:
  push: { paths: ['game/**'] }
  pull_request: { paths: ['game/**'] }
jobs:
  build-and-test:
    runs-on: ubuntu-latest
    defaults: { run: { working-directory: game } }
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: npm, cache-dependency-path: game/package-lock.json }
      - run: npm ci
      - run: npx tsc -b --noEmit            # typecheck (project references)
      - run: npx vitest run                  # engine harnesses + parity
      - run: npx playwright install --with-deps chromium
      - run: npm run build                   # vite build (also typechecks via tsc -b)
      - run: npx playwright test             # webServer: vite preview (built artifact)
      - run: node scripts/bundle-budget.mjs  # fail if dist main chunk > ceiling
```

Notes: `paths: ['game/**']` keeps CI from firing on prototype/design-doc edits. `bundle-budget.mjs` reads `dist/` chunk sizes and exits nonzero past the ceiling. Playwright runs against the built artifact (`vite preview`) so the smoke validates the real bundle, not just dev mode.

---

## 10. Dev tooling (env-gated)

All dev tooling lives under `game/src/dev/` and mounts only on the dev server and in the trial build. The condition is written out in `App.tsx` and `TierLayer.tsx` with values Vite puts in, so the whole panel drops out of the normal build. `scripts/bundle-budget.mjs` searches every file in `dist/` for words that only the dev tools have, and fails if it finds one.

**The trial build** is the game as players get it, with the dev panel, for trying it away from the computer it is made on:

```
cd game
npm run build:trial        # into game/dist-trial/, which git ignores
```

The folder can be put as it is into any folder of a website: all addresses in it are relative. (For a fixed one, in PowerShell: `npm run build:trial -- --base=/some-folder/`. Git Bash would turn that address into a path on the disk.) To look at it here first: `npx vite preview --mode trial --port 4180`. The fonts come from Google, as in the normal build. A universe played there is kept by that site's address, apart from any other. T6 is reached by playing, or with *T6* in the panel, as on the dev server. Opened on a phone, the small *dev* button is at the right under the wheel; the buttons are large enough for a finger, the panel scrolls, and its × stays in view.

The tools map directly onto Worker actions:

| Tool | Worker action | Purpose |
|---|---|---|
| TierSkip | `SKIP_TO_TIER` | Jump to tier N to author/test higher-tier scenes without a full playthrough. |
| FastForward | `TIME_SKIP` (`applyTimeSkip`; purchases via `reconstructFromOfflineWindow`) | Math-based dev time-skip — the patient-universe rule's dev-tooling carve-out. |
| ParamOverrides | `SET_PARAMS` | Live-edit cpm/engagement/baseMpc for feel-tuning. |
| SnapshotInspector | — (reads store) | Raw `EngineSnapshot` view for debugging. |
| SceneSwitcher | (local) | Force-mount any tier scene + free-orbit toggle — the scene-authoring camera. |
| SharpnessTool | (local) | Shows how sharp the picture is drawn and what a frame takes; forces a step. |
| RecordTool | (local) | *Copy this run*: how the universe was played, as a text for the owner to paste into the chat, at any moment. How far the game is; for each tier how long it took, at which speeds, how long nobody was there, taps by hand and by Auto-click and what they brought; and when each level was bought. `recorder.ts` listens to the snapshots and keeps the record in the browser (`dev-play-record`), `playRecord.ts` is the pure part. What the save knows (when a tier began and ended) comes from the save, so a universe begun before the record is not lost, only less is known of it. Another universe puts the old record aside (*Copy the run before*), and it goes on if that universe comes back. What is kept has a `FORMAT`: whoever changes it counts that up, or an old record would be read as a new one. The online build tells it its commit (`VITE_BUILD` in `pages.yml`). |

This honors the dev-tooling carve-out in the load-bearing rules: tier-skip / fast-forward / debug speed are dev-only and never reach the player-facing build.

---

## 11. What a new tier has to supply

### Numbers and texts

1. **Its upgrades** in `engine/data.ts`, and the same ones in `Prototype/src/sim/data.js`: the parity tests compare the two word for word. The purchase line is `desc`; an upgrade with a line for each level has `descByLevel`. Add the tier to `TIERS_IMPLEMENTED` in `engine/runner.ts` and in the prototype's `runner.js`. *Consolidate* is offered in the tier before once `LAST_FINISHED_TIER` in `engine/data.ts` names this one, and that comes last. Until then *Consolidate at the end of T…* in the dev panel lets one through.
2. **Its arrival line** in `ui/narratorLines.ts`, its **quiet lines** in `ui/quietLines.ts` (spoken in the order in which they stand there), its **card texts** in `ui/clinicalDescriptions.ts`.

### The scene

3. **A scene** in a file of its own in `tiers/`, and its line in `FILES` (`registry.ts`). The file exports `tier`: the scene, its slow setup (`prewarm`, in small steps, with that of any tier whose things it shows: a visit may begin with it), and its places (9). Its sky goes into a `SkyBackdrop` that is a direct child of the scene. Nothing else may import the scene or a part of it (§3, *How a tier is loaded*). Large data, such as the 2 MB of points of T8, belongs into that file or one that it imports. If something has to be waited for, such as unpacking them, the file waits for it itself, with an `await` outside of any function: then the scene has come only once that is done, and `prewarm` need not wait, which it cannot. (No tier does this yet.) Then a limit for the tier in `scripts/bundle-budget.mjs`, which also counts data that is no code.
4. **Camera and bloom** in `sceneParams.ts`, and `onlyLight` if nothing in it has an edge. With less movement the camera stands where its circle begins, or at `stillFrom` in its framing if that is the better place.
5. **The place of the tier before inside it** in `transitions/nestings.ts`: spot, size, angle. The new scene holds a copy of what that tier built, at that same place, in a group named `NESTED_NAME` (`stage/nested.ts`), which takes over as the old scene goes. Build both from the same seeded data, so that they are the same objects (`dwarfStars.ts`, `openClusterStars.ts`, `galaxyArmPoint`). Where one component can draw both, it is exact (`SolarSystem.tsx`, with `sameThing` in its nesting).
6. **Its named one-shots** in `ONE_SHOT_NAMES` (`hooks/oneShotReconcile.ts`).
7. **Arrivals.** `useShownLevels` says what was there when the scene opened; only the rest makes an entrance. `Swell` grows a thing, `useGlide` moves a value. A glide keeps its speed when its target moves on, so levels bought in a hurry each carry it further.
8. **A row in `SUBJECT`** (`stage/room.ts`): which part of the picture has to stay in view above the open list of a phone. The column of a wide window moves nothing.
9. **Its things in `places/`:** `things` says where each upgrade's thing is and how far it reaches, so that its line can stand beside it. `heart` is the bright part of the picture that lines should keep off, `kept` what they must not cover.
10. **Taps** that answer to what they touch: what is found under the finger, on top of `feedback/touch.ts`, and a `tapSends.ts` of its own, a table of what each thing throws, on top of `feedback/throws.ts`. Then raise `LAST_TIER_WITH_LIGHT` in `ui/clickVerbs.ts`, or the word goes on showing at every tap.

### Rules for whatever is drawn

- **Fixed seeds** (`components/seeded.ts`), never `Math.random`, for everything that has a place.
- **Less movement:** ask `prefersReducedMotion()`. The view stands still, new things fade in where they are, a tap brings light and sends nothing across the picture. A disc goes on turning; what flows stands still.
- **Flashing:** many lights at once share their brightness, and what is drawn in large numbers twinkles no faster than about 2.5 times a second. Measure with 40 taps a second: less than a quarter of the picture may flash.
- **Points and the menu:** the open list of a phone can make the picture smaller. three gives points their size by distance alone, so `room.ts` tells its point materials the scale. A point shader of one's own that does not use `projectionMatrix[1][1]` has to multiply its size by `uLens[0]`.
- **Pixels:** whoever counts in them asks `drawing` (`stage/drawing.ts`), never the canvas, which stays large when the picture gets less sharp. A point has a least size and below it dims by the square of what it lacks. Then look at every step of the dev panel's *Sharpness*: the light has to stay the same. If the point moves and is small, end its vertex shader with `steady()` (§3).
- **Loops in shaders:** noise laid over itself in a loop takes its number from a uniform (`OCTAVES` in `sunShaders.ts`). With a fixed number Direct3D writes every turn out; one planet took five seconds to compile that way.
- **Sprites grow without limit** when the camera passes among them during a tier-up. Cap them with `distantPoints`, or `NEAREST` in the arm's shaders.
- **Slow drifts** run on the shared clock, not from the moment something is mounted, or they hop at the hand-over.

### Tests that know the tiers

`free_spender.test.ts` (no way of buying runs away), `bring.test.ts` (every tier that can be played has a scene, and *Consolidate* waits for it), `main_file.test.ts` (nothing of a scene is in the main file), `one_shot_reconcile.test.ts` (names match the engine's), `menu_room.test.ts`, `narrator_queue.test.ts`, `parity.test.ts` and its sisters for each tier. T5's scene has its own: `t5_look.test.ts`, `t5_around.test.ts`, `t5_tap.test.ts`, `t5_motion.test.ts`; T6's are `t6_look.test.ts`, `t6_places.test.ts`, `t6_ways.test.ts`, `t6_group.test.ts`, `t6_tap.test.ts`, `t6_turning.test.ts` (each disc in its measured sense) and `t6_flowing.test.ts`. The motes of both: `handful.test.ts`.

### How a tier-up works

Each tier renders in its own `THREE.Scene` (`stage/TierLayer.tsx`), put together by one permanent bloom chain (`stage/SceneCompositor.tsx`, `LayerPass.ts`). Which layers exist is decided by the pure reducer `layerState.ts`. One camera pose travels from the old view to the new (pure math in `transitions/nestedMove.ts`), and each scene is drawn through that pose in its own coordinates. The progress line uses the same time and easing.

### What leans on what

- The narrator finds the numbers by their classes `.dfui-mass` and `.dfui-stats`. The places of *Consolidate*, *Upgrades*, the long number and the wheel it takes for granted: whoever moves one of them changes `around()` in `NarratorSurface.tsx`.
- `handleSave` in `persistence.ts` adds the narrator's memory to a save before anything else, so that a save code holds the waiting lines too.
- `.dfui-root` ends where the open list of a phone begins (`menuCover` in the store). Beside the column it stays as large as the window: what stands at the right edge adds `--df-beside` to its `right`, and what stands in the middle uses `--df-centered`.

### Still to come

- For T7 to T10 ([plan](t7-to-t11-plan.md) §8). The trial of one thread between two voids is done: `game/src/trial`, with everything T8 needs to know in `HOW.md` there. Next: a tier-up that goes inward, for `nestedMove.ts` and `nestings.ts` only know the way out; one list of real places for all four; and a save that holds the clock, the losses, the mist and the end. What the hand does there ([plan](t7-to-t11-plan.md) §2, [visual-design](visual-design.md) §4) needs this:
  - **The mist taken by hand** has to be saved in T7 and in T8: a small map, 15 by 30 squares in 16 steps, about 300 characters. (Worked out when each tap took 5 percent. Now the first takes 20, and from the fourth or fifth on each takes less than one step, so the size has to be worked out again.) It belongs to the places in the picture, not to the window, so that a turned phone shows the same. It is dropped at the end of T7, and in T8 when the last mist goes. As a new field in the save it is in the save code without extra work
  - **The mist is never rubbed out.** In the trial every light already has its own way into the web; a tap counts only for the part of it that the purchases have left. It dims a light fully and moves it half as far as a purchase would. So nothing has to be put right for the last purchase. But no knot may appear under a finger before it is bought: what belongs to one pales and stays where it is
  - **The groups:** the engine gives their mass, once for each that has come, and only while somebody is there. To be saved: how many have come, so that they are the same ones for everybody. Small galaxies on their way home in T9 have simply arrived after a restart
  - **The hidden clock,** the age of the universe, has to be saved. The number, distances, colors, movement and all losses read this one clock, so that everything keeps the same order for everybody. It waits before each great moment, and it must be able to run from one to the next in a minute and a half, because up to three may come in one visit
  - **A resting finger** counts as one tap a second once T8's mist has gone. (Not tried yet.) The browser's own answer to a long press (its menu, selecting text) must stay away
  - **Visits:** the bow comes at the earliest a visit after the flight, *Consolidate* a visit after the bow. A visit ends after an hour away or untouched, which never happens with a clicker that does not stop. In the simulation each time somebody looks in counts as a visit; how the game is to notice that is open
  - **New to the engine:** 2 percent more for each extra, a fifth less after each named loss from T9 on, the change of size on the way inward, and the groups
- The numbers of T7 to T10 (`sim-tuner`, with the tool in `Prototype/`), and with those of T7 the tier names and targets (§4.7)
- The two lines for coming back (`RETURN_LINES` in `ui/quietLines.ts`)
- Sound for T7 to T10, and trying that of T1 to T6 on a real phone, in Safari and in Firefox
- Everything that moves the long number: one less at the first great loss, then down with the hidden clock to zero. Its value (`CAUSAL_CONNECTIONS_PLACEHOLDER` in `workers/protocol.ts`, 8,419,302,776,043) can stay: it is true to about a factor of two
- The losses of Act 2, the way back, the list of what was lost, more than one universe
- Hosting

---

## 12. Risks & implementation gotchas in the 8 decisions

Not re-litigating — surfacing real gotchas to handle during execution.

1. **Worker + offline duality (Decision 2).** Two paths advance mass (live tick, boot from a save). They must agree, and the handoff between them is where double-counting hides. *Mitigation:* §4.3 boundary-second discipline + a dedicated handoff parity assertion in `validate_offline.test.ts`. **Highest-attention item in the build.**
2. **Optimistic click vs authoritative snapshot (Decision 2/3).** The counter must rise at once with a tap, never jump back from one, and still come down when mass is spent. *Mitigation:* the store keeps no mass of its own, only how many taps it has sent. The snapshot says how many of those it has counted, and `selectMass` adds the difference to the authoritative mass. A purchase is never guessed at: it shows with the next snapshot. A tap and a purchase that race come out right either way, because the taps are counted, not their mass. (Showing the larger of two masses kept the counter up after spending.)
3. **React 19 lock (Decision 8/stack) — RESOLVED 2026-05-21.** The earlier React-18-vs-19 tension is gone: the tech stack now locks **React 19** (rules-guardian-vetted), matching the working spike (React 19 + R3F 9). *Residual gotcha to honor during execution:* R3F 9 targets React 19, so pin the spike's proven versions; do not downgrade to R3F 8 / React 18. Note the captured incompatibility — `@react-three/postprocessing` 3.0.4 throws an invalid-hook error under R3F 9 + React 19, so the spike (and v0.1) use a hand-rolled bloom pass instead (see §12.4 + NOTES.md). That is a postprocessing-library gotcha, not a reason to revisit the React 19 lock.
4. **`logarithmicDepthBuffer` — REVERTED 2026-05-22 (Decision 8 §12.4 amendment).** Decision 8 originally specced `logarithmicDepthBuffer: true` for forward-looking extreme-scale depth precision; G4 enabled it and re-verified bloom (the gotcha originally tracked here). It is now **OFF** (`CosmicCanvas.tsx` → `gl={{ antialias: true }}`). **Root cause:** the absorbed scenes use custom `ShaderMaterial`s (Star/Planet, hand-written GLSL) that do NOT implement the log-depth chunks, while built-in materials (e.g. the solar-prominence `pointsMaterial`) DO — two incompatible depth encodings in one buffer broke depth tests (prominences rendered on top of a planet transiting the sun). **Rationale for disabling rather than patching every shader:** the scenes are stylized and bounded per tier; the truly extreme scale span is handled ACROSS tiers via separate scenes + transitions, never as one frame, so standard depth is correct-by-default and needs no per-shader cooperation (the spike ran fine without it). Keeping log-depth would force every current AND future custom shader to remember the log-depth chunks or silently reintroduce the bug — a recurring footgun plus a `gl_FragDepth` perf cost for precision nothing currently uses. **If a future scene genuinely needs single-frame extreme precision, re-introduce log-depth SCOPED to that scene and make its shaders log-depth-aware then.** Engineering decision (engineering-director domain), user-approved; no load-bearing design rule depends on it, so no rules-guardian pass. The hand-rolled `UnrealBloomPass` via `useFrame` priority is unaffected by the revert.
5. **Engine purity vs `localStorage` in `save.ts` (Decision 1).** `save.ts` touches `localStorage`, which doesn't exist in a Worker or Node. The prototype already guards with `typeof localStorage === 'undefined'`. *Gotcha:* keep that guard; the codec functions (`encode/decode/serialize/deserialize`) stay pure and the I/O functions (`writeLocalSave` etc.) are the only impure ones — and persistence runs on the **main thread**, not the Worker, so the Worker never calls them. Be deliberate about which side owns localStorage I/O: **main thread (`persistence.ts`) owns it; the Worker only produces/consumes the `SavePayloadV5` object via `REQUEST_SAVE`/`SAVE` messages.**
6. **Clean-break carry-name simplification (Decision 4).** Dropping the `mpsFloor→carryMps` translation is correct and simpler, but it means `offline.ts` and the harnesses (which already speak canonical `carry.*`) port unchanged while `save.ts` loses code. *Gotcha:* make sure no ported test fixture asserts on the relic names — grep the harnesses for `mpsFloor`/`mpcFloor`/`apsFloor` during G1 and confirm none leak into v5 fixtures.
7. **Scene reads store, never Worker (Decision 3/8).** Easy to accidentally pass `engineClient` into a scene component for "convenience." *Mitigation:* the scene reads selectors only. No scene component imports `engineClient`; an ESLint rule blocks `workers/` imports from `scene/**`, with `CosmicCanvas` the one exception.
8. **Snapshot coalescing vs scene reactivity (Decision 2).** At ~4 Hz snapshots, a fast tap-buy might land between snapshots and feel laggy in the scene (the chrome is optimistic, but a one-shot's scene marker mounts off `recentPurchase` which only arrives on a snapshot). *Mitigation:* discrete events (`PURCHASE_OK`, `TRANSITION`) post immediately out-of-cadence (§4.3) so scene markers and cinematics fire on the action frame, not the next snapshot tick.

---

## 13. Pickup checklist for a fresh session

1. **Read `CLAUDE.md`** — load-bearing rules (especially: prose-first cards, two-voice UI, the static Act-1 number, named-one-shots-are-universe-events, the patient universe) and the locked tech stack.
2. **Read this plan end to end.**
3. **Read the 8 ratified architecture decisions** (in the task that spawned this plan / the design-doc header) — they are locked; build on them.
4. **Read `experiments/galaxy-spike/NOTES.md`** — the bug catalog (seeded-RNG/primitive-deps, R3F uniform-clone trap, `THREE.Clock` vs `performance.now`, frustum-culling sentinels, the bloom workaround, the optimize-deps cache gotcha) and the magic-number couplings to fix.
5. **Skim `Prototype/src/sim/core.js` + `save.js` + `offline.js`** — the math, the save shape, the load-bearing function. These are the port source of truth.
6. **Start with G0 (repo stand-up), then G1 (engine port + parity gate).** Do not start G2/G4/G5 until `parity.test.ts` is green — the parity gate is the foundation everything stands on.
7. **React version — RESOLVED 2026-05-21: React 19 locked** (§12.3). No longer a decision to surface; pin React 19 + R3F 9 to the spike's proven versions in G0.
8. **Default delegation:** code execution → `app-developer`; architecture-level checks (Worker contract, slice boundaries, scene registry shape) → `Plan`; any change touching load-bearing rules (e.g. the dev route as a non-player surface, the static-number rendering) → `rules-guardian`; scene/feel intent → `creative-director`; cosmology terms in `TIERS`/scene → `science-director`.
9. **After each phase:** update CLAUDE.md state-of-play via `doc-keeper`; the prototype's current-state.md is unaffected (the prototype isn't changing), but a new `game/` doc or a state-of-play bullet captures scaffold progress.

### Files to create first (G0 + G1)

- `game/package.json`, `game/tsconfig*.json`, `game/vite.config.ts`, `game/vitest.config.ts`, `game/eslint.config.js`
- `game/src/engine/{data,core,runner,strategy,offline,sweep,save,types,index}.ts` (ports of `Prototype/src/sim/*.js`)
- `game/src/test/engine/{save_migration,validate_offline,validate_subhalo,profiles_smoke,parity}.test.ts`

### Verification before claiming v0.1 done

- `tsc -b --noEmit` clean across all project references.
- All 5 locked Vitest harnesses green (parity + 4 ported, with documented `save_migration` clean-break delta).
- `boot.smoke.spec.ts` green (title → T1 → tap → buy → save round-trip → tier transition).
- `vite build` succeeds; dev code absent from `dist/`; bundle under budget.
- A human has verified T1/T2 visual feel (camera, click feedback, chrome legibility) — the agent cannot, and says so.
- CI green on a clean push to `game/**`.

---

*Authored 2026-05-21 as the scaffold stand-up plan. Built on the 8 ratified architecture decisions. The React version question is RESOLVED (2026-05-21: React 19 locked). Next pickup: a fresh session against G0 → G1.*
