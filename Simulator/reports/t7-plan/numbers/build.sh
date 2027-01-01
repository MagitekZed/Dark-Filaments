#!/bin/sh
# bundles sim/<name>.ts into out/<name>.mjs with the esbuild of the game's packages (only read)
cd "$(dirname "$0")" && mkdir -p out && "${WT:-wt/t7}/game/node_modules/.bin/esbuild" sim/$1.ts --bundle --platform=node --format=esm --target=node22 --outfile=out/$1.mjs --log-level=warning
