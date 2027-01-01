#!/bin/sh
# Everything again, about ten minutes: sh all.sh   (one table alone: see the lines below; results in out/)
cd "$(dirname "$0")" && export LAST=7
node patch.mjs && node ten.mjs                                   # T7 and the ten tiers into the copies of both engines
for s in arrive t7 sweep slow parity story_test mist top leaves; do sh build.sh $s || exit 1; done
node out/arrive.mjs all 60 > out/arrive.txt                      # the players at the full line of T6, from the first second of T1
node out/slow.mjs > out/slow.txt; node out/parity.mjs > out/parity.txt; node out/story_test.mjs > out/story.test.txt
for t in pace visits story order odd hand; do node out/t7.mjs $t 2 > out/$t.txt; done
node out/mist.mjs > out/mist.txt; node out/top.mjs > out/top.txt; node out/leaves.mjs | grep -v '^|' > out/leaves.txt
node out/sweep.mjs '[{"F":{"c":2.1,"g":1.08},"V":{"c":4.5,"g":1.17},"M":{"c":3.2}},{}]' > out/draft-and-new.txt
