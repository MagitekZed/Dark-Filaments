# The score: how the ground composes itself, and how to play it

`page/sound/score.js` only decides which tone comes when. It makes no sound, knows no clock and takes all chance from the seed: the same seed, visit and calls give the same music, however often it is asked.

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
const score = compose(seed, course, { visit: 0, lost: [], taste: {}, seldom: false, melody: true }); // visit: another number each time the player comes back
score.until(t)              // { tones, releases }: all that begins before second t, each once. t only grows.
score.course(value, now)    // any time. Over about half a minute it becomes the new kind. 11: the end; returns when all is over
score.lose(place, now, { breaks, silence: 24 }) // { pitch, hz, pan, at, back, cut } or null. The great ones break the music off, the small ones not
score.pale(place, now, is = true) // it is going to be lost: its tone comes every 10 to 14 s, fainter each time. false: it is not, after all
score.piece('space'|'minor', now, { from, to, lead: 9 }) // { piece, offset, start, stop, levels } or null (one is playing)
score.jump(value, now, seconds)  // another place at once: a new section begins there
score.taste(values)         // the five sliders
score.silences(seldom)      // true: half as many silences, twice as long. From now on; what sounds goes on
score.melody(is)            // false: its tones are planned as ever, but not handed out. true, also when it is true already: one comes soon
score.goOn()                // if it is silent just now, it goes on. A silence after a loss stays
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

## Half as many silences, twice as long

Silences come from the rest after each section (four to six in a quarter of an hour) and from gaps inside a section, where all voices sink together (two to five). With `seldom` sections and rests have lengths of their own (`SELDOM`), chosen by calculation so that the sum stays the same, and where a gap would come inside a section one voice is asked to sing (`watch`). No silence is longer than two minutes. The table: README.md. Without `seldom` the score is the same as before, tone for tone.

**With and without a melody.** Without `seldom` everything else stays the same, tone for tone. With `seldom` it does not: `watch` listens for the melody too, and where its tones are left out another voice may be asked to sing. A beginning that was asked for (`melody(true)`) may stand beside two tones more than are usual at that place, otherwise one would wait for minutes at the end of the course.

## The instruments (the interface for both sets)

A module with `name` and:

```js
export async function ready(ctx, base) → kit   // once for each context: waves, or files fetched from `base` (the module's folder) and decoded
kit.makeRoom(ctx, out) → stage                 // stage.js: tick(t) calculates all that is known up to second t; echo: the node its echo comes out of; lag: how far it lies behind
kit.play(ctx, room, tone) → voice              // tone.at and tone.ends are already times of ctx
voice.ends                                      // time of ctx at which nothing of it is left
voice.fade(at, seconds)                         // goes sooner, from any point, without a click. Before its beginning: never sounds. Never makes it longer
```

`tone.joins` { at, over, behind }: the tone comes in at second `at`, in its middle, read as far as it would be by then. So the echo can be changed under a held tone: what is heard directly does not change, except in "both together", by about half a dB. What is left of the echo that was left fades after five seconds and is taken away after nine.

**How it is calculated.** `voice.js` reads the loops of a tone number by number, `room.js` is the echo (sixteen delays that hand on to one another), both at 12,000 numbers a second. `stage.js` calculates half a second at a time, about two seconds ahead, and gives the browser finished sound. If something changes, all from there on is calculated again and takes its place at one moment. Each tone is sent into the echo so that it comes back equally loud at every height (`room.send`). `engine.js` calls `tick` for it and wants the context at 48,000 at most.

**The old sets** (`page/sound/old/`) use the browser's own nodes and one long echo that every sound is folded with; `tools.js` there has `frame()` and `calculatedRoom()`. Their room has no `tick`. Standing loudness within 1.5 dB of `db` for nearly all heights: `node render.mjs b --levels`, with `--old` for the old ones. "Both together" with the old echo gets 0.45 dB more, so that it is as loud as with the new one.

## What was proved (by scripts that are not kept here)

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

**In the game** `piece()` is another (`game/src/sound/ground/score.ts`): `at` is now and not 8 seconds ahead, it comes a second later or at once, one that plays gives way to it, it may be the first thing of a score, and under it the ground keeps to its chords. `swell(dB)` is new there: how far the weather moves the loudness.

## For the game, later

- Sextans B has G5 in tones.ts, the same as NGC 3109, and Leo P is not in it. For the last five to have a tone each, Sextans B goes to C6 and Leo P gets F6.
- A lost pitch stays away only in the ground. Glass may still touch it: `score.lost()` lists the places.

## After the reviews (2026-12-30)

The numbers above are from before the reviews. What is different since:

- **Waves.** In two of three some tones stand on for 12 to 20 s into the next chord. The third sinks as before. Fewest waves at the high point.
- **Weather.** Two slow swells (about 15 and 40 minutes) move loudness, height, brightness, fullness and the rests. `jump()` always begins at the same point of it.
- **A place's own tone** asks only whether it rubs, not whether it stands in the chord.
- **`pale()`**: what would hide the tone goes, and there is no rest for 45 s.
- **Each great loss** makes the chord voices 6 percent rarer. When only C, G and D are left there are three chords instead of one (*C open*, *G open*, *C five*).
- **A piece** gets two leading tones on its way in and two on its way out, and the ground is 4 dB fainter just after it.
- **Course.** Quieter and thinner below 5, fuller at 6, darker and colder from 7 on.
