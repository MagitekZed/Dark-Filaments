# How the picture of the thread is made (for whoever builds T8 from it)

The picture is `game/src/trial/picture`. What the shell tells it: `game/src/trial/scene.ts`. When what happens: `story.ts`.

## The idea
Nothing is painted on. Matter spread evenly in a box falls together by its own gravity, and 184,000 points of it are kept at four times. Each purchase moves them on along their way. So the light on the thread is truly what is missing beside it.

## The data: `make/`, run by hand, never by the build
- `layout.mjs` says where much is to come and where nearly nothing (knots, our thread, the sights through the voids). `gravity.mjs` lets it fall. `find.mjs` looks for knots and threads in what came. `pack.mjs` writes it small, `unpack.ts` reads it.
- `node --max-old-space-size=6000 src/trial/picture/make/web.mjs 3`: 3 minutes, 3 GB. `OUT=<folder>` writes elsewhere, `LOOK=<file.png>` draws a quick picture, `CACHE=<folder>` keeps the fall (264 MB), and then what follows it takes 20 seconds.
- After moving a knot: `aim.mjs` first (1 minute). It says how far beside its place each knot ends; put that into `LEAD`.
- The places along our thread in `web.ts` (`GAPS`, `CLUMPS`) belong to this one web. A new web needs new ones: count the lights along the path. `thread_picture.test.ts` notices some of it, not all.

## What is drawn, all as added light
| File | What | How many |
|---|---|---|
| `gas.ts` | all matter as gas, in five small pictures from half to a 32nd as fine, laid over the window once | 184,000 points |
| `galaxies.ts` | a part of the same points, sharp | 120,000 |
| `lines.ts` | fine lines along `strands.ts`: 8 on ours, 2 on each other thread | 192 bands |
| `runners.ts` | galaxies that run along the strands, 62 large ones on ours, and we (three soft lights) | 8,000 points |

## `path.ts`: the one place that decides what a light does
- `DRAWS` and `fallen(place, pull)`: how far matter that began there has come. Each purchase has a place, and draws weakly from far around (1.4) and very hard close by (18), so that a knot is there at its own purchase and not before. The sixth draws hard (12) and only from the void on the left. That is why this void still has mist after the fifth. The shader and the finger (`fallen()` in the code) are made from the same numbers.
- Coma and Perseus are small in this web. `web.ts` (`RICH`) gives them what has fallen within 2 units around them, and `path.ts` draws it together into a crowd.
- `ours(s)`: the gaps, the paling, and the stump that goes out with Shapley. `passed(s, later)`: the dark. Gas goes first, small galaxies by chance, the large ones last and singly.
- `front(dark)`: the dark waits and then runs. It sets out at the first light one sees (`FIRST_LEFT` in `web.ts`, measured on the screen, belongs to this one web), so the seconds in the panel are the seconds on the screen: first light 4.2, last 11.8. The same function decides what a finger finds dark (`isOut`).
- `hanging(place, …)`: the ends of Shapley's other threads, for the finger; `others()` has the same numbers (`HANGS`).
- `others(place)`: everything that is not our thread. Fainter below, at both ends of a wide window, around us, and right behind or before Shapley.

## What cost the most time
- **The eye looks along z.** What lies far before or behind our thread, but in one line with it, is part of it for the eye and stays lit after the snap. So "beside our thread" is measured with z at about a third (`web.ts`, `strands.ts`, `find.mjs`), and Shapley's place is kept free in front and behind. Look at it with the sway, too, not only in stills.
- Narrower gas turns threads into strings of beads. Sharpness has to come from the galaxies and the fine lines.
- A small swarm with much gas is a ball. Shapley became a crowd only when its small swarms had hardly any.
- When the thread pales, its gas loses its gold (`paler`), but its galaxies only get redder (`older`): silver ones would be young stars. With the two gaps it still reads as a warning.
- `DIMS` in `web.ts` has all that dims a light by its place, for the shaders and for what a finger can touch.
- `runners.ts` adds up time, because the galaxies have to stop and stand. Stills therefore show them always at the same place; movement is seen only in the running page.

## Less movement
Nothing flies during a purchase: each light goes out here and comes up there, at a time of its own. The runners stand, the knots do not swarm, the view is still.

## Taps
Only threads at least 0.4 as bright as they could be can be touched (`TOUCHABLE`), or there would hardly be a void between them. By calculation 76 percent of a phone and 87 of a wide window are void. And only what is seen just now (`shinesFor` in `index.ts`): before its purchase a knot is mist, and round Shapley's place all is void after the snap. A tapped thing shines as its strongest tap, quick ones do not add up.

## Window shapes
The web is laid out as far as an upright phone and a window of 16 to 9 see it. `lens.ts` crops wider ones above and below, and comes closer in nearly square ones (`zoomFor`). There two dark corners are still seen while the list is open.

## For T8
- **Weight:** the script is 3.3 MB, 2.0 zipped, nearly all of it `web.bin` (1.6 MB, does not shrink further). It must load by itself.
- **Frame time:** more than half of it is the stage itself (layers, bloom), not the points. On the small chip, phone at full sharpness, of 9.65 ms: without the gas points 6.9, without the galaxies 8.1, without the runners 9.6, without any points 5.1; half of gas and galaxies 7.65; everything at half the sharpness 7.2. So half the points save no more than half the sharpness. A phone's chip may weigh points more, so only a real phone decides.
- **Packing:** the range coder in `unpack.ts` saves only 55 kB against columns packed by ordinary deflate (1.631 to 1.685 MB), and takes 0.3 s to read here, 1.9 s on a processor six times slower, against 9 ms. For T8: columns, read with `DecompressionStream('deflate-raw')` or zipped by the host. `lights()` (which knot, how far along) can be worked out once in `make/`.
- **Directions:** Coma and Perseus stand where a phone shows them over the open list, 47 and 71 degrees from Shapley as seen from us. In the sky it is about 60 and 155. Worse: in the plan Perseus is the far end of our own thread, opposite Centaurus as seen from us, and here it hangs beside us on a side thread. And the Local Void lies about 20 degrees from Shapley, in the sky about a right angle. This bends "place may not be false" and is the owner's and the science director's to decide. For T8: Perseus in `make/layout.mjs` opposite Centaurus and much nearer, us a little higher so that both fit above the open list.
- **Many snaps** ("dozens in a minute") are not prepared: only our thread knows its `s`. The strands have one for each thread, the gas and the galaxies do not.

