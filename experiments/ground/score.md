# The score: how the ground composes itself, and how to play it

`score.js` only decides which tone comes when. It makes no sound, knows no clock and takes all chance from the seed: the same seed, visit and calls give the same music, however often it is asked.

## How it composes

- **Harmony.** Ten chords of C natural minor (Cm9, Cm7/G, Abmaj7, Eb9, Ebmaj7, Fm9, Bbsus, and open fifths on F, E flat and C), 25 to 90 s each. The next one shares two or more notes with the last. What sounds like an ending is rare. A step or a row of three that came lately hardly comes again.
- **Form.** Sections of about one to five minutes, each of one kind: *wide, glow, depth, lights, song, breath*. After each a real rest (T6 about 8 to 22 s, T10 45 to 130 s). In about half of the sections the voices come and go together, in **waves** of 25 to 50 s that sink nearly into silence, as Space does. In the others each goes its own way and the whole drifts.
- **Layers.** `deep`: one low tone, there about a third of the time. `chord`: up to six voices that move by small steps, each with its own length of tone. `air`: a breath, faint. `far`: single tones that ring. `song`: the first one to five tones of a melody that belongs to this universe, never finished, 2 to 8 times an hour.
- **Course.** 0: two or three near tones. 6: up to six voices from G2 to G5, and the far tones. From 7 fewer, colder, softer, with longer rests. 10: something low, something thin and high, the middle empty, silent 70% of the time. 11: a last G, one deep C, nothing (104 s).
- **Places.** Each has one tone, always from the same side, in turns of its own (38 to 84 s, about every other one is heard). The heavier, the deeper: Shapley Bb2, Coma F3, Perseus Bb3, Virgo Eb4, Centaurus F4, Fornax Bb4; NGC 3109 G5, Sextans A Bb5, Sextans B C6, Antlia Dwarf Eb6, Leo P F6. **A lost tone is gone from every layer, and the harmony with it:** without Coma no F minor, without Fornax no B flat below the five small ones, without Virgo no third any more, only C, G and D. After the last one only C.
- **Taps.** All five glass tones always fit. `fits(t)` says how cleanly.

## The score

```js
import { compose } from './score.js';
const score = compose(seed, course, { visit: 0, lost: [] }); // visit: another number each time the player comes back
score.until(t)              // { tones, releases }: all that begins before second t, each once. t only grows.
score.course(value, now)    // any time. Over about half a minute it becomes the new kind. 11: the end; returns when all is over
score.lose(place, now, { breaks, silence: 24 }) // { pitch, hz, pan, at, back, cut } or null. The great ones break the music off, the small ones not
score.pale(place)           // from now on its tone is faint and cold
score.piece('space'|'minor', now, { from, to, lead: 9 }) // { piece, offset, start, stop, levels } or null (one is playing)
score.hush(now, seconds, silence) // for the two moves of T6. Returns when it is back
score.fits(now)             // [{ note: 'G', fit: 0 to 1, inChord }], best first.   score.fit('Eb4', now)
score.look(now)             // chord, section, resting, over, sounding: for a page that shows it
```

A **tone**:

| Field | |
|---|---|
| `id`, `layer` | `deep` `chord` `air` `far` `song` |
| `pitch`, `midi`, `hz` | `'Eb4'`, 63, 311.1 |
| `at`, `swell`, `stand`, `fade`, `ends` | seconds. It comes within `swell`, stands, is gone at `ends` |
| `rings` | true: it falls at once and then ever more slowly (far, song). The exact shape is `levelAt(tone, t)` in score.js |
| `db` | loudness in **LUFS while it stands**, echo included. The score decides the balance, not the instrument |
| `bright` 0 to 1, `cold` 0 to 1 | how many overtones; warm and alive to thin and bare |
| `pan` -1 to 1, `far` 0 to 1 | far: 0 beside us, 1 only echo |
| `chord`, `notes` | the harmony it stands in, for sounds that carry a whole chord |
| `grain` 0 to 1 | its own chance. Use this instead of Math.random |
| `voice`, `place`, `last` | which chord voice (0 low to 5 high); whose tone; the very last one |

A **release** `{ id, at, seconds }`: this tone, already fetched, goes sooner.

Heights: deep Ab1 to C3, chord G2 to C6 (mostly C3 to C5), air Bb4 to Eb6, far Bb2 to F6, song C4 to C6. Lengths: deep and chord 11 to 70 s (mostly 30), air 36, far 15, song 11. Notes only C D Eb F G Ab Bb; D only from D4 up, A flat only to Ab3.

## The instruments (the interface for both sets)

A module with `name` and:

```js
export async function ready(ctx, base) → kit   // once for each context: waves, or files fetched from `base` (the module's folder) and decoded
kit.makeRoom(ctx, out) → room                  // the one shared room: { near: AudioNode, far: AudioNode }, what goes in comes out at `out`
kit.play(ctx, room, tone) → voice              // tone.at and tone.ends are already times of ctx
voice.ends                                      // time of ctx at which nothing of it is left
voice.fade(at, seconds)                         // goes sooner, from any point, without a click. Before its beginning: never sounds. Never makes it longer
```

A voice stops its sources and disconnects its nodes by itself at the end. No timers, no Math.random, no node that runs on without a tone except the room. At most about 4 sources and 12 nodes for a tone (up to 12 tones at once). Standing loudness within 1.5 dB of `db`: `node render.mjs <set> --levels`.

**tools.js** does most of it, for both: `frame(ctx, room, tone, peak)` gives `{ input, use(source, offset), voice }` with the envelope, place, fade and letting go done; `calculatedRoom(ctx, out, options)`; `dice(tone.grain)`. **plain.js** is a complete set in 40 lines to copy from. `calculatedRoom` is evened out for the tones of the score: an echo made of chance answers some held tones up to 8 dB louder than others, and this one all within about 1.5 dB. Another room should be checked for that.

**player.js** joins score, set and context: `createPlayer(ctx, out, kit, score)`, then `tick()` twice a second (it plans 6 s ahead), and `player.course / lose / pale / piece / hush / stop`. A piece plays 3 dB below its file.

## What is proved (prove.mjs, prove2.mjs, prove3.mjs)

Five seeds, 3 hours at each whole step of the course, and 40 hours of random jumps, losses and pieces:

- Tones at once: 2 at the sun, 4 at T6, 1 at T10 on average; never more than 12 anywhere, and 4 at T10.
- Half tones, low whole tones, tritones and close steps in the depth are clearly together for at most 1 s, while one goes and the other comes.
- Rests of 5 s and more: about 38 an hour at the sun (silent 25% of the time), 22 at T6 (12%), 41 at T10 (70%, up to four minutes).
- Three chords in a row come again within half an hour in at most 1% of cases, four in none that shows.
- In 24 hours no three minutes share more than 48% of their tones with any other three (usually 18 to 25%).
- A lost tone is gone after 3 s and never comes back. After the end nothing comes.
- Under a piece a tone of the ground stands a half tone beside one of the piece's in 0.7% of the time, at most 5 tones, almost none of them low.
- A day costs 0.14 s of computing, and it never remembers more than 157 things.

**Only an ear can say:** whether the waves breathe or pump, whether the far tones please or tinkle at T6, whether the beginnings of a melody are wanted at all, whether the rests are too long, whether a piece grows out of the ground or merely follows it, and whether any of it is beautiful.

## For the game, later

- Sextans B has G5 in tones.ts, the same as NGC 3109, and Leo P is not in it. For the last five to have a tone each, Sextans B goes to C6 and Leo P gets F6.
- A lost pitch stays away only in the ground. Glass may still touch it: `score.lost()` lists the places.

## After the reviews (2026-12-30)

`page/sound/score.js` is the newest score. This file and `ground/score.js` describe the one before. What is different:

- **Waves.** In two of three some tones stand on for 12 to 20 s into the next chord. The third sinks as before. Fewest waves at the high point.
- **Weather.** Two slow swells (about 15 and 40 minutes) move loudness, height, brightness, fullness and the rests. `jump()` always begins at the same point of it.
- **A place's own tone** asks only whether it rubs, not whether it stands in the chord.
- **`pale(place, now, is = true)`**: the tone comes every 10 to 14 s, fainter each time; what would hide it goes, and there is no rest for 45 s. `is` false takes it back.
- **Each great loss** makes the chord voices 6 percent rarer. When only C, G and D are left there are three chords instead of one (*C open*, *G open*, *C five*).
- **A piece** gets two leading tones on its way in and two on its way out, and the ground is 4 dB fainter just after it.
- **Course.** Quieter and thinner below 5, fuller at 6, darker and colder from 7 on.
