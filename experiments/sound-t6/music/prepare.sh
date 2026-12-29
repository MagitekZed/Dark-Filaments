#!/bin/sh
# From the two WAV files Suno gives (not in git, 58 MB each) to the MP3 files of the game:
#   sh prepare.sh <folder with the WAV files> <game/src/sound/music>
# Weightless Space begins with a full chord and ends in the middle of one: it comes in softer, over three chords, and fades
# over its last three. Weightless Minor has its own soft beginning. In it some piano notes begin with a tick of 30 ms far above
# everything else (most of all at 4:00, 4:10 and 4:20): the low pass softens those. Then both are equally loud (-18 LUFS).
# 24 kHz, because the music itself ends at about 4 kHz, and the game holds a whole piece decoded: 58 MB instead of 115.
in=$1; out=$2
make() { ffmpeg -hide_banner -loglevel error -y -i "$in/$1.wav" -af "$3,aresample=24000" -map_metadata -1 -c:a libmp3lame -q:a 2 -id3v2_version 0 -write_xing 1 "$out/$2.mp3"; }
make tiers1-5-weightless-space weightless-space "volume='pow(10,(-1.3-8*pow(max(0,1-t/28),1.5))/20)':eval=frame,afade=t=out:st=275:d=24.4:curve=hsin" &
make tier6-weightless-minor weightless-minor "lowpass=f=4500:p=2,lowpass=f=6500:p=2,volume=-3.8dB,afade=t=out:st=277:d=22.8:curve=hsin" &
wait
