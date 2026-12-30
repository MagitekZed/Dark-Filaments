# A sound that composes itself: the listening trial

The owner's idea (2026-12-29): music that the game makes by itself and that never repeats, with the finished pieces coming in at events. They listened on 2026-12-30 and want a version of it in the game; of the four grounds "from your pieces" comes slightly before "both together". What it is to become: design-notes §12.

- `page/` is the listening page as the owner has it. Nothing is built: serve the folder and open `index.html`. The two pieces are left out here, because they are the same files as in `game/src/sound/music/`; put them into `page/pieces/`.
- `page/sound/score.js` composes, `a.js` (made by the browser), `b.js` (from the owner's pieces) and `both.js` are the instruments, `engine.js` holds it all together. What they expect of each other: `score.md`.
- `page/sound/tones/` are loops won from the owner's two pieces with the tools in `make/`.
- `page/sound/game/` is the game's own glass and music, without types, made by `tools/compile.mjs`.
- `render.mjs`, `yardstick.*`, `lib/` render and measure without a loudspeaker.
- `measure/`: what it costs (`cost.mjs`), when it breaks off (`slow.mjs`, `device.mjs`, `long.mjs`). Nearly all of the work goes into the long echo.

The tools were written in a temporary folder, and some still have its address in them. Nothing here is part of the game's build.
