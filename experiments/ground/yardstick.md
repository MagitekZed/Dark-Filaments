# Yardstick: the owner's two pieces in numbers

Measured on the mp3 files of the game (`yardstick.mjs`, `measuring/`), pictures in `pieces/`. In the game both are about 9 dB fainter still (volume 0.6, squared). Both are tuned to A = 440 Hz (0 and 1 cent off).

| | Space (T1 to T5) | Minor (T6) | How to read it |
|---|---|---|---|
| Loudness in all | -18.3 LUFS | -18.1 LUFS | the ground aims at -23 (T6) to -27 (T1), so a piece stands out by a few dB |
| Range of loudness | 21 LU | 3.8 LU | |
| Swing within 20 s | 33 dB | 4 dB | Space breathes once in 10 s, Minor hardly |
| Highest peak | -6.2 dBFS | -7.7 dBFS | |
| Strength by octave, C1 C2 C3 C4 C5 C6 C7, dB against all | -35 -5 -3 -7 -13 -40 -66 | -2 -7 -14 -12 -16 -31 -48 | both live below the C above the middle |
| Above 2 kHz / 5 kHz | -65 / -73 dB | -49 / -68 dB | very dark. More than about -45 / -65 will sound like another room |
| Middle of the spectrum, and how far it wanders | 205 Hz, 77 | 105 Hz, 59 | |
| Changes within 1, 5, 15, 30, 60 s (dB per half tone) | 8, 20, 21, 16, 15 | 3, 8, 11, 12, 12 | below the values of Minor it stands still |
| The same at most for | 5 s | 45 s | |
| Inner life: how much each tone trembles, 0.4 to 6 times a second | 0.39 | 0.24 | **plain sines have 0.07 to 0.15. This and the next two are where a cheap synthesizer shows** |
| Flutter, faster than that | 0.15 | 0.15 | plain sines 0.01 to 0.02 |
| Noise against tones, 300 to 3000 Hz | -34 dB | -28 dB | plain sines -50 to -64: recordings are never this clean |
| Roughness, mean / loudest tenth | 0.136 / 0.192 | 0.119 / 0.154 | up to here it is in keeping |
| Steepest rise in 0.1 s, usual | 9 dB | 5 dB | Space is struck, Minor swells |
| Pulse (0 none, 1 a clock) | 0.17 | 0.12 | below 0.2 there is none. Even beating also raises it |
| Left and right alike (1 is mono) | 0.78 | 0.87 | not wider than about 0.7 |

**How a chord of Space goes:** there in 0.6 s, stands about 3 s, then falls by 3 dB a second. The high goes first: above C5 it is 11 dB down after 1.5 s and 32 after 4 s, while C3 to C4 still stand.

## Harmony

**Space**: 30 chords, each struck once and left to fade, one in 10 s, down to -45 LUFS between them. C natural minor, always with common tones: Cm9, Ebmaj7, Abmaj7, Ebmaj7/Bb, Fm, Cm7/G, Fm, Cm/G, and round again (80 s), four times, a little different each time. Its D stands on top (D4, D5).

**Minor**: Cm9 0, Ebmaj7 8, Abmaj7 16, Eb 25, Fm9 33, Abmaj9 41, Fm9 51, **C 61 to 90**, Eb 90, Abmaj7 100, Fm 110, **D flat major 7 120 to 130** (the only note outside the key), C 130, Fm 141, **C 151 to 240** (one and a half minutes on C with G and D), Fm 240, Ab 250, C 260 to the end. Its depth reaches C1.

All of it is in `PIECES` in score.js, chord by chord.

## Doors

| | Good seconds to come in | Good seconds to go out |
|---|---|---|
| Space | 0 (has its own soft beginning), 77.3, 158.5, 237.7: each in the silence before a Cm9 | 77.3, 116, 158.4, 237.6: in the silence after a chord; 299.5 its own end |
| Minor | 0, 89.7, 239.9: just before a new chord. It has no silences, so it needs about 14 s to come | 88, 178, 236: on the long C, over 16 to 18 s; 300 its own end |

Good stretches: Space 77 to 158 (81 s), 0 to 158, 158 to 299; Minor 90 to 178 (88 s), 0 to 88, 240 to 300.
