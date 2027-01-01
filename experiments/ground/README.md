# A sound that composes itself: the listening trial

The owner's idea (2026-12-29): music that the game makes by itself and that never repeats, with the finished pieces coming in at events. They listened on 2026-12-30 and want a version of it in the game, rather "from your pieces" than "both together". What it is to become: [sound-plan.md](../../Design%20Documents/sound-plan.md). This folder is step 1 of its §9.

**What went into the game** (step 2, 2026-12-30, `game/src/sound/ground/`): the set "from your pieces" with the new echo, the silences as before, the beginnings of a melody, and the owner's sliders. `score.js` became `score.ts` with its tables, `b.js` became `made.ts`, `voice.js`, `room.js` and `stage.js` kept their names and calculate in a Worker, and of `engine.js` the part that begins, follows, sinks and comes back became `ground.ts`. The tones were copied. Left out: the other two sets, the old echo, "half as many, twice as long", the sliders. The game's tests compare its score with `page/sound/score.js`, so that file stays as it is.

**And then the passages** (step 3, 2026-12-31): `make/passages.mjs` cuts the seven of T1 to T6 out of the owner's two pieces, for `game/src/sound/ground/passages/`. How one comes and goes is the one part of the score that the game has of its own: on the page a piece grew out of the ground for half a minute, in the game it comes at once, at a great moment. The other difference is how far the weather moves the loudness: 3.4 dB on the page, 1.4 in the game. The tests leave out the first and set the second as it was here. All the rest is compared tone for tone.

- `page/` is the listening page with the three comparisons: silences as before, or half as many and twice as long; with or without the beginnings of a melody; the new echo or the old one. Nothing is built: serve the folder and open `index.html`. The two pieces are left out here, because they are the same files as in `game/src/sound/music/`; put them into `page/pieces/`.
- `page/sound/score.js` composes. `a.js` (made by the browser), `b.js` (from the owner's pieces) and `both.js` are the instruments, `voice.js`, `room.js` and `stage.js` calculate their tones and their echo, `engine.js` holds it all together. What they expect of each other: `score.md`.
- `page/sound/old/` are the instruments with the old echo, as they were on 2026-12-30 before the change. They are fetched only when somebody chooses *Old*, and `late.js` lets a tone go over in its middle.
- `page/sound/tones/` are loops won from the owner's two pieces with the tools in `make/`.
- `page/sound/game/` is the game's own glass and music of 2026-12-30, without types, made by `tools/compile.mjs`.
- `render.mjs`, `yardstick.*`, `lib/` render and measure without a loudspeaker.
- `measure/`: what it costs (`cost.mjs`, `device.mjs`), when it breaks off (`long.mjs`, `slow.mjs`), the two echoes side by side (`echo.mjs`), the silences counted (`silences.mjs`).

The tools need the packages of `game/` (Playwright, esbuild) and `ffmpeg`. Some in `make/` were written in a temporary folder and expect files that are not here. Nothing here is part of the game's build.

## What was learned

- **The loudspeaker's rate.** `new AudioContext()` takes the rate of the current output, and one of the owner's runs at 192,000 numbers a second. The page now asks for 48,000 at most. More cannot be heard.
- **What it costs,** percent of one core of a desktop, from the pieces at the high point (`cost.mjs`):

| | at 48,000 | at 192,000 |
|---|---|---|
| Old echo | 4.1 | 39 rendered; 51 to 67 in the running page |
| New echo | 0.9, of which 0.4 lies ready two seconds ahead | 5.9 |

- **The echo was a little more than half of the work,** not nearly all of it, as it said here before: that test had cut off the tones as well.
- **Why it was choppy, very likely.** The old page at 192,000 had 8 to 20 steps a minute in its wave with nobody touching it, more on a busier computer, and the browser counts none of them as a break. They are in the echo, not in what is heard directly: the browser seems to finish the later part of a long echo beside the sound, and sometimes too late. At 48,000 there were none, except after one or two in 100 quick changes to the old echo and back, very faint. The clearest of these lay exactly on the borders of blocks of 8,192 numbers. That fits: a browser calculates the later part of a long echo in blocks. The new echo had none (`long.mjs`).
- **New against old:** equally loud within 0.1 dB on the average from the pieces. In single visits they differ more: 6 of 28 by over half a dB, at *Alone* by up to 1.4 (`echo.mjs`). Chosen here, the old echo gives the same numbers as the old page, only "both together" is made 0.45 dB louder. There the old echo often has a very faint, fast crackle under deep tones (11 of 22 visits; "made by the browser" 1 of 22). It was in the old page too. The new echo and "from the pieces" have none.
- **Silences** come from two places in the score: the rest after each section, and gaps inside a section where the voices sink together. Doubling the rests alone would not have halved the number. `silences.mjs`:

| In 15 minutes | As before | Half as many, twice as long |
|---|---|---|
| Sun | 9.0 of 21 s, 22 % silent | 4.5 of 42 s, 21 % |
| Galaxy | 6.7 of 16 s, 13 % | 3.4 of 33 s, 12 % |
| High point | 5.3 of 15 s, 9 % | 2.7 of 29 s, 8 % |
| Web | 7.8 of 22 s, 20 % | 3.9 of 44 s, 19 % |
| One thread | 10.7 of 30 s, 37 % | 5.4 of 60 s, 36 % |
| Alone | 11.4 of 49 s, 63 %, now and then over 2 minutes | 5.9 of 91 s, 60 %, never over 2 minutes |

- **The two are only a fair pair with the five sliders in the middle and nothing lost.** With the slider for silence at 0 "twice as long" is the shorter one (Sun: 6 s against 14). Once places are lost, "as before" is silent for longer in all (*One thread* with four lost 44 % against 36, *Alone* with six lost 70 against 61). The page says so.
- **A press on *With*** brings the beginning of a melody, also when *With* is chosen already: usually after 3 to 7 seconds, one in a hundred after 8 to 23, under a piece about 20 seconds after its end.

Nobody but the owner can say how any of it sounds.
