// Shared by the parity.*.test.ts files: loads the prototype JS engine next to
// the TS port and runs both over the same scenario. Not a test file itself.
//
// The battery is split across files because Vitest runs files in parallel
// workers: the full-tier simulations take seconds each and grow with every
// tier. When T5's numbers land, add a parity.t5.*.test.ts rather than growing
// an existing file.
//
// The prototype JS engine is loaded once per worker via createRequire (the
// prototype's UMD shims populate globalThis.DF.sim.* AND module.exports, so a
// CommonJS require resolves the whole dependency chain — data → core → strategy
// → runner → offline). Path from game/src/test/engine/ to Prototype/src/sim/ is
// four levels up: engine → test → src → game → repo-root.

import { it, expect, afterEach } from 'vitest';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import * as path from 'node:path';
import * as tsRunner from '../../engine/runner';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Any = any;

export interface ProtoEngine {
  runner: Any;
  core: Any;
  offline: Any;
  data: Any;
}

function loadPrototype(): ProtoEngine {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const simDir = path.resolve(here, '..', '..', '..', '..', 'Prototype', 'src', 'sim');
  const require = createRequire(import.meta.url);
  // Load in dependency order; each UMD file attaches to globalThis.DF.sim.*
  // and returns its module.exports. data must load before save/runner/offline.
  require(path.join(simDir, 'data.js'));
  require(path.join(simDir, 'core.js'));
  require(path.join(simDir, 'strategy.js'));
  const runner = require(path.join(simDir, 'runner.js'));
  const offline = require(path.join(simDir, 'offline.js'));
  const core = require(path.join(simDir, 'core.js'));
  const data = (globalThis as Any).DF.sim.data;
  return { runner, core, offline, data };
}

export const proto: ProtoEngine = loadPrototype();

export const PARAMS = { cpm: 100, engagement: 1.0, saveVpcThreshold: 1.5 };

// T3/T4 full runs span tens of thousands of 1 Hz ticks on BOTH engines. These
// are deterministic, not flaky — the timeout just needs headroom on slow CI.
export const HEAVY_RUN_TIMEOUT_MS = 60000;

// Hand the event loop back between simulations. Every scenario here is one long
// synchronous loop, and consecutive tests are joined only by microtasks, so
// without this the worker is blocked for the whole file. Vitest's worker RPC
// gives up after 60 s of that and fails the run ("Timeout calling
// onTaskUpdate") even though every test passed. That kept CI red from G7 on.
export const yieldToEventLoop = () => new Promise<void>((resolve) => setImmediate(resolve));

/** Call once at the top of each parity file. */
export function yieldBetweenTests() {
  afterEach(yieldToEventLoop);
}

export type Mode = 'completion' | 'threshold';
const runCache = new Map<string, Promise<{ ts: Any; js: Any }>>();

// Both engines over one tier from a cold start. Cached per file, because some
// scenarios need the same run. Consumers that hand a result back to an engine
// must pass a structuredClone.
export function runBoth(tier: number, mode: Mode): Promise<{ ts: Any; js: Any }> {
  const key = `${tier}:${mode}`;
  let run = runCache.get(key);
  if (!run) {
    run = (async () => {
      const ts = tsRunner.runSimulation(PARAMS, { tier, mode });
      await yieldToEventLoop();
      const js = proto.runner.runSimulation(PARAMS, { tier, mode });
      return { ts, js };
    })();
    runCache.set(key, run);
  }
  return run;
}

/** One full-tier run on both engines, compared byte for byte. */
export function itMatchesPrototype(tier: number, mode: Mode) {
  it(`runSimulation T${tier} ${mode}: headline + finalState identical`, async () => {
    const { ts, js } = await runBoth(tier, mode);
    // Full headline object: mass, peak, levels, consolidation, exitReason,
    // transitioned, clickShare, mass-by-source, threshold tick.
    expect(ts.headline).toEqual(js.headline);
    // finalState: mass, levels, consolidation, counters, threshold tick.
    expect(ts.finalState).toEqual(js.finalState);
  }, HEAVY_RUN_TIMEOUT_MS);
}
