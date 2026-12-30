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
| `groups.ts` | the group that falls in | 5 to 7 points |
| `ember.ts` | the last light. While it is there, nothing else is drawn | 1 point |

## `path.ts`: the one place that decides what a light does
- `DRAWS` and `fallen(place, pull)`: how far matter that began there has come. Each purchase has a place, and draws weakly from far around (1.4) and very hard close by (18), so that a knot is there at its own purchase and not before. The sixth draws hard (12) and only from the void on the left. That is why this void still has mist after the fifth. The shader and the finger (`fallen()` in the code) are made from the same numbers.
- Coma and Perseus are small in this web. `web.ts` (`RICH`) gives them what has fallen within 2 units around them, and `path.ts` draws it together into a crowd.
- `hangsOn(place, …)`: what goes with Shapley and moves with it: the stump of our thread before the upper gap, and the near ends of its other threads.
- `leaving(place, …)`: Shapley goes light by light, and what hangs on it with it. It is the same dark that then comes along the thread, and it arrives here first: it crosses the crowd from beyond it toward our thread, so the far side goes first, the bright heart later, the stump last. A light's turn is its place on this way (`GOES.place`) and chance (`GOES.chance`), and chance has to be large for the gas as well: with little of it all the glow of the heart got red and went out together, like a lamp. Each light takes a fifth of the time, gets red and then is gone. `leftOf` and `redder` only ever take light away. The rule stands there twice, for the shaders and for the finger: `thread_picture.test.ts` reads the shader's text and compares them.
- The other order was tried, too: from outside in, the heart last as a red ember. It looks well, but it is a ball that shrinks, and there the dark goes away from us before it comes.
- `ours(s)`: the gaps and the paling. `passed(s, later)`: the dark. Gas goes first, small galaxies by chance, the large ones last and singly.
- `front(dark)`: the dark waits and then runs. It sets out at the first light one sees (`FIRST_LEFT` in `web.ts`, measured on the screen, belongs to this one web), so the seconds in the panel are the seconds on the screen: the first light goes after 2 percent of them, the last after 98. The same function decides what a finger finds dark (`isOut`); for Shapley and the stump `leaving` does, once the last ones there are half gone (`hasGone`).
- `hanging(place, …)`: the ends of Shapley's other threads, for the finger; `leaving()` and `others()` have the same numbers (`HANGS`).
- `beyond(place, …)`, `edge(far)`, `drawnAway(place, …)`: see the next part.
- `others(place)`: everything that is not our thread. Fainter below, at both ends of a wide window, around us, and right behind or before Shapley.

## The farthest first, and Shapley draws away
The owner, after the first trial: there are still filaments behind it, and it is to be the universe growing until we cannot see them any more, not them dying.

- **The farthest first.** While our thread pales, an edge comes in from beyond the picture (84 units from us) to a little inside Shapley's distance (23.8), and what is outside of it goes out: nothing farther than 22.3 is left. `far` in `story.ts` says how much of its way it has come, `edge()` where it is, `beyond()` how far a light is with going. The way takes 85 percent of the warning, and in most of the picture something goes between its fifth and its fifteenth second, after our thread has paled.
- **How far is far for the eye.** What stands above Shapley in the picture seems to be behind it, even if it is nearer to us. So a light counts as far away as it truly is or as it seems on the screen (`fromUs`), whichever is more. Shapley is equally far by both. The test looks at it from all ends of the sway.
- **No ring, no fuses.** Chance counts for more than the place: of the lights that are all to go, the first at a place go up to 12 units sooner than the last (`sooner`), each redder before it goes. So a thread gets thinner along all of its length. With 2 units, or with much only far out, one saw Shapley's arms stand alone in the black and burn down toward it. A fine line (`lines.ts`) has no lights of its own to lose, so it gets weaker as the lights beside it get fewer (`beyondAll`). What is nearer than all that has only the 2 units: a thread that crosses the edge ends in a few red lights, and these stay.
- **Nothing alone beside Shapley.** With the edge ending right at Shapley's distance a small clump beside the upper gap (22 to 23 units from us) was left, half gone and red, and it was the only light up there while everybody looked at Shapley. So the edge comes in 1.5 units farther. Before moving it, look at the seconds 5 to 8 of the snap.
- **Thin gas goes sooner** where it stands far up in the picture: some pale spots of it, all nearer to us than Shapley, were left alone in the black and looked like something far behind.
- **What stays** is nearly all below the middle of a phone: Centaurus, Coma, Perseus, we, and the threads around us. Less than a tenth of the length of the other threads. Above it is black.
- **"Another day" pressed early:** the edge goes on faster, and ever faster (`hurried`), and the snap begins only when it is there. Pressed as soon as the button listens, that is about four seconds at a warning of 20, up to eight at one of 60, and Shapley begins to go one second later. At first it went four times as fast at once: two thirds of the far light in half a second, like a switch, and then a second of nothing. What counts is the light on the screen, and most of that goes in the middle of the edge's way. `snap` still counts from the same moment, so nothing after it has changed. At a warning of 4 seconds the whole way takes 3.5.
- **Shapley draws away** straight along the line from us to it, up to 12 units at 100 percent, and gets up to 40 percent smaller, and weaker by as much as its face gets smaller, or it would be brighter with the same light on less room. 15 percent of the way is gone before the snap, the rest with even acceleration until its last light. It never slows down: whoever slows down seems to arrive. And it goes no farther than that, also if somebody gives it more time in the panel while it goes (`most`). The owner chose 60 percent, about 7 units, with 6 seconds for Shapley and 2 of black before the dark sets out (2026-12-30). At 50 percent it was about 90 points on a phone, but only a third of that while Shapley still has a body: less than 40 one hardly sees. At 100 its rim just touches the side of a phone's window while its last lights go, and it keeps clear of the buttons.
- The fine lines of its other threads would be drawn out like rubber where it parts from them, so they fade there. Points need nothing: each goes along or stays.
- **The finger** asks for places as they are without that (`shines`, `dark`) and looks for them where they have gone to (`Moves` in `find.ts`).

## What cost the most time
- **The eye looks along z.** What lies far before or behind our thread, but in one line with it, is part of it for the eye and stays lit after the snap. So "beside our thread" is measured with z at about a third (`web.ts`, `strands.ts`, `find.mjs`), and Shapley's place is kept free in front and behind. Look at it with the sway, too, not only in stills.
- Narrower gas turns threads into strings of beads. Sharpness has to come from the galaxies and the fine lines.
- One sees the large galaxies. When all of them had their turn late, Shapley seemed whole for two seconds and then went all at once. So they go only a little later than the small ones beside them (`GOES.last`), and the gas a little sooner, or it is a ball that glows by itself.
- A small swarm with much gas is a ball. Shapley became a crowd only when its small swarms had hardly any.
- When the thread pales, its gas loses its gold (`paler`), but its galaxies only get redder (`older`): silver ones would be young stars. With the two gaps it still reads as a warning.
- `DIMS` in `web.ts` has all that dims a light by its place, for the shaders and for what a finger can touch.
- `runners.ts` adds up time, because the galaxies have to stop and stand. Stills therefore show them always at the same place; movement is seen only in the running page.

## The hand in the mist: `mist.ts`
- Every light has a number of its own, `hand`, 0 at the beginning and 0.75 at most (0.55 before the first purchase, when the mist is thickest: more, and a place tapped often is a dark spot and not a void). The first tap at a place adds its full share, each after it less (`taken`), all of it in the middle and less toward the edge, through the whole depth. So taps never clear it out. The shaders read the numbers from a picture of one byte for each light (`uHand`).
- **What it does** (`now()` in `path.ts`): it counts only for the part of the way that is still to come, so once all is bought the picture is the same for everybody by itself. It dims a light fully and lets it go half as far as a purchase would (`GOES_ALONG`). All of the way was tried: where threads are to come a tap drew in more than it took, and the place got brighter under the finger.
- **It never shines.** How dense a light is, its color and whether it belongs to a crowd come only from what was bought (`t0`). Before that, 20 taps at one place lit up golden crumbs of a web that was not there yet. What belongs to a knot pales like the rest and stays where it is. At first it moved, too, and could therefore be taken only to 0.3: then Shapley's place was a pale heart in a dark ring.
- **The shape.** A round reach made a round hole, like a burn, however soft its edge. Now the mist gives way farther here and less far there (`uneven`), always at the same places, and that reads as torn mist. The reach is 0.95 hands (78 points on a phone 412 wide), a bell without a flat middle: about as wide as 48 points with a flat one, but without an edge. That matter bound for a thread resists more was tried, and changes nothing one can see.
- **How much.** The mist has pale and dark places of its own, and what a tap takes has to be stronger than those. With an even share (5 or 8 percent of what is left) one saw it only where one tapped again and again; 120 quick taps all over the picture left it as it was. So the first tap takes a lot, 20 percent, and is seen at once, and 15 calm taps here and there leave torn mist. In the middle of a tapped place on a phone 1, 5, 10, 20, 50 taps leave about 72, 50, 41, 36, 32 percent of the light before the first purchase, and after it 76, 48, 37, 29, 22.
- **Time.** `near()` first asks whether a light could be there at all; without it a phone's processor had to work through all 184,000 for each tap. One pass takes 0.18 seconds of frames, and quick taps wait for the next one together. On a processor six times slower than this one: 3.5 ms a frame at one tap a second, 7 at six (2.5 and 2.8 without the mist), and once, at the first tap, 50 to 70 ms.
- `thin()` also says how much there was still to take. From that comes the number of motes (`toAllSides` in `hands.ts`). They go to the nearest of **all** threads in their eighth, also to those too faint to be touched: with only the bright ones all motes flew to one side. Where nothing is seen yet they go at least 125 points, or they would go out where they were thrown to. Their throws, starts and sizes are as uneven as can be: eight alike stood around the finger like the hours of a clock.
- For pictures: `?at=bought1&t=4&taps=0.3,0.42,20` shows twenty taps at that place at once.

## The groups: `groups.ts`
- When: `falling()` in `story.ts`. Which way: `WAYS`, from the number of the group and how much was bought.
- **To be noticed** they had to become more than was planned. The last quarter of a thread is mostly 30 to 60 points on a phone with the list open, and in 40 seconds nobody sees that move. Now they go 8 to 13 units, with about twice the light of the large runners, and a little larger. And they set out beside their thread, in the void or in what is left of the mist, and near it all of the way: on the thread itself, among galaxies of their own color, only those found them who knew where to look. More light does not help there. Near Shapley nothing small can be told from the crowd.
- **The last one** (`LAST`) sets out as the streams begin to rest and slows with them, always on the same way to the same place. What is still under way at the sixth purchase falls in within 2.5 seconds. So the picture at the end is the same for everybody, whoever has caught what. It rests in the void between Coma and Perseus, away from all else a finger could mean and from our thread, which goes dark.
- A caught one is heard twice, at the touch and when it arrives: every other tap is heard at once, and a silent one seems to have missed.

## Holding the dark back
- `step()` in `story.ts` lets less time go by (`pace`), and the picture is told that shorter time. So all of it slows together, and at 0 nothing differs by a single bit. Lights under the finger, motes and music keep their own time.
- The light under a resting finger has a third of the strength of a tap's and is smaller, or it hides the place one wants to watch. Warm on a thing, cold in a void.
- `fingers.ts` knows who rests on the picture. The scene has `touch-action: none`, or a phone would take a finger away that wanders. Whoever lets go after resting has not tapped.

## Less movement
Nothing flies during a purchase: each light goes out here and comes up there, at a time of its own. What is far away goes out as ever, but Shapley stays where it is. The runners stand, the knots do not swarm, the view is still. A tap only dims the mist, without motes. A group comes up half way to its knot, stands there for its 40 seconds and goes out; touched, at once. The last one stands at its place from the beginning.

## Taps
Only threads at least 0.4 as bright as they could be can be touched (`TOUCHABLE`), or there would hardly be a void between them. By calculation 76 percent of a phone and 87 of a wide window are void. And only what is seen just now (`shinesFor` in `index.ts`): before its purchase a knot is mist, and round Shapley's place all is void after the snap. A tapped thing shines as its strongest tap, quick ones do not add up.

Once Shapley has begun to go nothing arrives there any more (`lost` in `scene.ts`). A tap on it, or on the stump that goes with it, leaves only its light, because a mote is larger and brighter than the last embers, and no more of that than there is left of Shapley, or a golden ball would stand there; and motes that the rest of the thread carries toward it go out on the way. When the heart has gone and the stump still shines, a finger finds the stump. The same holds for a thread that leads out of reach: its motes go out on the way, already a moment before its end does (`MEANWHILE` in `index.ts`), or they would arrive in the dark.

## Window shapes
The web is laid out as far as an upright phone and a window of 16 to 9 see it. `lens.ts` crops wider ones above and below, and comes closer in nearly square ones (`zoomFor`). There two dark corners are still seen while the list is open.

## For T8
- **The farthest first** is now true for everything beyond Shapley, but not yet for what is nearer: the dark runs along our thread down to Centaurus (6.7 units from us), while Coma (16.1) and Perseus (11.2) still shine. The owner has been told how it will be in the real tier: our own thread goes dark in stages, by distance, first with Shapley down to about as far from us as Coma is, then with Coma, then with Perseus. `edge()` can do that as it is, with a place to stop for each loss; the dark along our thread (`front()`) needs the same stops.
- **Drawing away:** here only Shapley does, and the far threads fade where they stand, so they alone do not say that it is the distance that grows. In truth everything draws away that is not held by our own pull, the farther the faster. With several losses it could be the same for each: `uAway` for one knot at a time.
- **On a wide window** some fine threads stay at the upper left and run out of the picture. They are nearer than Shapley, but look far away.
- **Motes** that are under way when a far thread goes: at a warning of 20 none arrives in the dark, at one of 4 or 8 a few do. `MEANWHILE` is a part of the edge's way and would have to be a time.
- **Weight:** the script is 3.3 MB, 2.0 zipped, nearly all of it `web.bin` (1.6 MB, does not shrink further). It must load by itself.
- **Frame time:** more than half of it is the stage itself (layers, bloom), not the points. On the small chip, phone at full sharpness, of 9.65 ms: without the gas points 6.9, without the galaxies 8.1, without the runners 9.6, without any points 5.1; half of gas and galaxies 7.65; everything at half the sharpness 7.2. So half the points save no more than half the sharpness. A phone's chip may weigh points more, so only a real phone decides.
- **Packing:** the range coder in `unpack.ts` saves only 55 kB against columns packed by ordinary deflate (1.631 to 1.685 MB), and takes 0.3 s to read here, 1.9 s on a processor six times slower, against 9 ms. For T8: columns, read with `DecompressionStream('deflate-raw')` or zipped by the host. `lights()` (which knot, how far along) can be worked out once in `make/`.
- **Directions:** Coma and Perseus stand where a phone shows them over the open list, 47 and 71 degrees from Shapley as seen from us. In the sky it is about 60 and 155. Worse: in the plan Perseus is the far end of our own thread, opposite Centaurus as seen from us, and here it hangs beside us on a side thread. And the Local Void lies about 20 degrees from Shapley, in the sky about a right angle. This bends "place may not be false" and is the owner's and the science director's to decide. For T8: Perseus in `make/layout.mjs` opposite Centaurus and much nearer, us a little higher so that both fit above the open list.
- **Many snaps** ("dozens in a minute") are not prepared: only our thread knows its `s`. The strands have one for each thread, the gas and the galaxies do not.

