# The sound of Tier 6: three trials

Three sound worlds the owner could compare by ear, made on 2026-12-28. They are made by the browser itself (Web Audio),
without libraries or sound files. The owner chose Glass, without its constant tone. The game has glasses of its own, for taps
and for the two moves of T6 (`game/src/sound/`); nothing here is part of it.

| File | What it is |
|---|---|
| `brief.md` | What is decided about the sound of T6, the limits, and the few words every world understands |
| `breath.mjs`, `glass.mjs`, `one-tone.mjs` | The worlds A Breath, B Glass and C Organ |
| `render.mjs` | Plays a scene without loudspeakers and measures it: `node render.mjs breath.mjs beyond` |
| `page/` | The listening page. In it the worlds are called `breath.js`, `glass.js` and `one-tone.js`. Its four films of the real scenes (30 MB) are not kept here, only on the page the owner has. |
| `measure-glass.mjs` | Plays the game's own glasses without loudspeakers and measures them: `node measure-glass.mjs <folder> sun@5` |
| `music/prepare.sh` | Makes the two music files of the game from the WAV files Suno gives |

Known: measured only, heard by nobody before the owner; not tried on a real phone or in Safari or Firefox. On a phone's own
loudspeaker Glass is clearly softer than Breath. On the page Glass is raised by 0.8 dB so that all three are equally loud.

## The theme as notes (`theme/`)

The chosen theme is "The Oldest Light (theme 2)", 3:29, made in Suno on 2026-12-28. `write-theme.mjs` holds its melody, at half speed and without chords, and writes it as a MIDI file; `play-theme.mjs` plays it with one plain bowed tone. Suno can play from a MIDI file, but on 2026-12-29 it refused these three times (v6.1 twice, v6.1-wild once), without a reason and without a charge. Its check against known songs is one possible cause.
