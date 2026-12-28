# The sound of Tier 6: a trial the owner can listen to

Dark Filaments is an idle game and a quiet meditation on loss. The player is matter and gravity: first the sun (T1), at the
end of the way up the Local Group of galaxies (T6). T6 is the high point. The owner is not a programmer, decides everything
about the design, and will judge the sound BY EAR. None of us can hear. So we build three different sound worlds that are all
right by the rules and by measurement, and a page on which the owner can compare them to the real pictures.

Nothing of this goes into the game yet. Everything lives in this folder.

## What is decided already (owner said yes to the plan for T6)

- T6 is the fullest sound of the game and still calm: no drums, no beat, no melody, no swell that breaks open. Full means
  many layers, not more volume. Nothing in it may sound like a goodbye, sad or threatening. The game never hints at the turn.
- **Before the crossing the chord is open and lacks its middle note. Afterwards the note is there and stays.** Same key.
- **The arrival (46 s):** while the view draws back from our galaxy (0 to 10 s) T5's sound thins out. In the seconds of black
  (10 to 16) only the low tone is left. When Andromeda comes in (16 to 22) a second tone joins it, A LITTLE DEEPER. The
  narrator's line (first two sentences at 11, "There is the other." at 22.4, gone at 34 to 38) stands over these two tones and
  nothing else. From 34 to 46 the view goes on to Andromeda and the sound of T6 opens.
- **The crossing (24 s):** 0 to 4 the view lifts off; 4 to 14 Andromeda's disc narrows to a line of light (14 s) and the sound
  narrows with it to one thin high tone; ours is hidden behind it from 9 to 12.5 and comes out at 13; 14 to 22 it opens from the
  other side. When home is in view again the missing note is there, SOFTLY. The line begins at 22.6 and stands 18 s: quiet then.
- **A tap:** the touched galaxy gives one soft round tone; the others answer in the order in which their motes arrive (1.3 to
  5 s after the tap), each in its own sound. All belong to the chord. The four far galaxies and the dark: the dark has a tone,
  too, of torn gas drawing together.
- **Each galaxy keeps its own tone for good,** so that a later tier can let one stay silent without a word about it.
- The low tone is the oldest light (the cosmic microwave background). It is the same in the whole game: warm at the title,
  largest here, later cooler and thinner, in the end silent. It never gets warmer or higher.
- T5, which comes before: one calm galaxy in a black sky, holding its breath. Few layers, much air, the same low tone.

## Limits that come from the game

- Plain Web Audio, no libraries, no audio files: the game's main file has 7 kB left. A world is one ES module of at most about
  12 kB source. (Whether generated sound replaces the pre-made tracks that were planned is the owner's decision later.)
- **It runs by itself for hours** in a page whose timers are slowed down: the bed is made of nodes that go on alone (slow
  oscillators with periods that have no common beat), never of setTimeout or setInterval. It must not audibly repeat within ten
  minutes. No Math.random: what is chosen comes from fixed numbers, so every player hears the same world.
- **A phone:** its loudspeaker gives almost nothing under about 200 Hz. The low tone needs overtones by which one hears it
  there, and nothing important may exist only below that. At most about 60 oscillators and one reverb (an impulse made in code)
  for the bed; a tap adds at most 12 nodes per sounding tone and gives them back when it is over.
- Mono from a phone must sound right: no cancelling between left and right.
- **Loudness:** bed about -26 to -22 LUFS for `beyond` with everything bought, `beside` 1 to 3 below, `t5` 4 to 7 below. True
  peak never over -6 dB, also not with fast tapping. A tap stands clearly above the bed but softly: a peak of 4 to 8 dB over the
  bed's level in its own range, attack at least 15 ms, no click at the start or end. Ten taps a second must not get loud, harsh
  or blurred into noise: tones share one amount of loudness. No change of any level is sudden (at least 0.05 s, for layers of
  the bed at least 1.5 s).
- Nothing harsh: little above 6 kHz, no roughness from close low notes (beats slower than about 1 a second between deliberate
  pairs are good, 15 to 40 Hz are not).

## The interface (every world is the same to the page and to render.mjs)

```js
export const world = {
  name: 'Breath',              // one plain word
  say: 'One plain sentence for the owner: what it is made of and how it feels.',
  create(ctx, out) {           // ctx: AudioContext or OfflineAudioContext, out: where to connect. Nothing sounds yet.
    return {
      start(from, at, seconds) {},   // 't5' | 'beside' | 'beyond': comes up out of silence. All times are ctx times.
      fill({ t5, t6 }, at, seconds) {}, // 0..1 each: how much is bought. With T6 more layers join, one by one, none louder.
      arrive(at) {},                 // the whole 46 s, from wherever it is; ends as 'beside'
      cross(at) {},                  // the whole 24 s; ends as 'beyond'
      tap({ at, touched, pan, answers }) {}, // touched: 'andromeda' 'triangulum' 'ours' 'large-cloud' 'small-cloud' 'small' (any
                                     // small galaxy) 'far' 'dark'. pan -1..1. answers: [{ from, after }] (after: seconds after the
                                     // tap; from: a name as above or 'm32' 'ngc-185' 'fornax' 'ngc-147' 'antlia' 'cas-ii' 'and-ix' 'and-xxii')
      stop(at, seconds) {},
    };
  },
};
```
start(), arrive(), cross() may be called again later and out of order (the owner jumps about on the page): each cancels what the
others had planned (cancelAndHoldAtTime or an own safe way) and goes on from the level there is, without a click.

## Tools

`node render.mjs <world file> <scene> [folder]` renders t5, beside, beyond, arrive, cross, taps, fast, fill or long to a
.wav in seconds, measures loudness, range, peak and clipping, prints the level of each second, and draws the spectrum
(.png, logarithmic, 20 Hz to 16 kHz): LOOK at these pictures with the Read tool. The move in `arrive` and `cross` begins at
second 6 of the file. ffmpeg: ffmpeg. Write your own small measuring
scripts (node) where you need more: single partials over time, beating, left against right, a phone's loudspeaker (high pass
200 Hz), the same after ten minutes.

## How to work

- **The owner is playing the game on this computer right now.** Keep it light: one browser at a time, no long loads, nothing
  heavy side by side. Scripts finish in about a minute.
- Write only in your own folder below this one (and the file you are asked for). Do not touch O:/Projects/... at all (reading is
  fine), nor S/wt/... except to read or to run the dev server from S/wt/sound/game if you are the one who films. Never ports
  5173, 5175, 5191, 5197, 5198. No git. Stop what you started, by its id.
- In Git Bash never `python - <<EOF` (it hangs): write node script files. Quote paths.
- No sound out of the loudspeakers: never play audio aloud on this computer. Rendering is silent. In a page use a muted browser
  (Chromium flag --mute-audio).
- Do not imitate an existing piece of music. Do not use any outside service.
- Say plainly what you checked by measurement, what you only believe, and what only an ear can tell.
