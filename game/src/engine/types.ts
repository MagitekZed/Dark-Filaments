// engine/types.ts — engine type surface (scaffold plan §4.2).
//
// Types are added OVER the existing prototype shapes — the data model is NOT
// redesigned. These are the exact field names the prototype uses (verified
// against core.js, save.js, offline.js, runner.js). No computation lives here.

export interface Synergy {
  target: string;
  multiplier: number;
  kind?: 'additive';
}

export interface Upgrade {
  name: string;
  tier: number;
  initCost: number;
  costGrowth: number;
  maxLevels: number;
  consolidation: number;
  baseMps: number;
  addMps: number;
  selfMps: number;
  baseMpc: number;
  addMpc: number;
  selfMpc: number;
  baseAps: number;
  addAps: number;
  selfAps: number;
  allMps: number;
  allMpc: number;
  allAps: number;
  synergies: Synergy[];
  carryMpsMult?: number; // hidden channel (Subhalo, T3)
  completionist: boolean;
  /** What it gives is the same for everyone: the bonuses of earlier tiers do not raise it. */
  sameForAll?: boolean;
  /** Its card comes when these cards of the same tier are complete. */
  after?: string[];
  /** And when each of these cards of the same tier has at least one level. */
  begun?: string[];
  /** Only for the hand: what one tap adds for each level, as a share of a second of everything
   *  that comes by itself. It counts for one tap a second. */
  handSec?: number;
  /** Levels beyond this many no longer add to that share, so that it has an end. */
  handLevels?: number;
  /** What the narrator says of its first purchase, or of each level. */
  desc?: string;
  descByLevel?: string[];
}

export interface Carry {
  allMps: number;
  allMpc: number;
  allAps: number;
  carryMps: number;
  carryMpc: number;
  carryAps: number;
}

export interface EngineState {
  // canonical (SavePayload.game) names
  mass: number;
  consolidation: number;
  currentTier: number;
  levels: Record<string, number>;
  carry: Carry;
  consolidationThreshold: number;
  consolidationHitMs: number | null;
  totalClicks: number;
  sessionStart: number;
  totalPausedMs: number;
  massGainedClicks: number;
  massGainedPassive: number;
  massGainedAuto: number;
  tickCount: number;
  tierSnapshots: Array<{
    tier: number;
    levelsAtEnd: Record<string, number> | null;
    [k: string]: unknown;
  }>;
}

export interface Params {
  // mirrors DEFAULT_PARAMS
  tickIntervalMs: number;
  baseMpc: number;
  baseMps: number;
  consolidationThreshold: number;
  consolidationGrowth: number;
  cpm: number;
  saveVpcThreshold: number;
  longSaveTimeThresholdSec: number;
  longSaveTolerance: number;
  engagement: number;
  scenario: 'completion' | 'threshold';
  perTierEngagement: Record<number, number>;
  // worker-runtime additions (not persisted):
  // The dev auto-clicker taps from the main thread (dev/autoTap.ts). The engine is
  // told its rate only so auto-buy can value click upgrades; it earns nothing here.
  autoCpm?: number;
  autoclickerOn?: boolean;
  // Live auto-buy ("self-play"): when on, the worker runs strategy.decideAction
  // on the LIVE tick and applies buys/transitions — the same strategy the
  // offline/fast-forward auto-buy uses, but watchable in real time / at Live
  // speed. mode gates completionist purchases; saveVpc is the strategy's save
  // threshold. Pair with the autoclicker for click income.
  autoBuyOn?: boolean;
  autoBuyMode?: 'completion' | 'threshold';
  autoBuySaveVpc?: number;
  /** The dev panel lets the game go on into a tier that is not finished yet. */
  unfinishedToo?: boolean;
}

export interface TierMeta {
  name: string;
  act: number;
  peak: boolean;
}

// The snapshot the Worker posts. Display-shaped — derived, not the raw state.
export interface EngineSnapshot {
  seq: number; // monotonic; client drops stale snapshots
  // Taps counted into `mass` since the worker started. The client adds the ones it
  // has sent that are not in here yet, so a tap shows at once and is never counted twice.
  tapsCounted: number;
  mass: number;
  mps: number;
  mpc: number;
  aps: number;
  hand: number; // what a tap adds to mpc once a second (0 without an upgrade for it)
  handFree: number; // so many of the next taps get it
  open: string[]; // the cards that have come
  currentTier: number;
  consolidation: number;
  consolidationThreshold: number;
  consolidationReady: boolean; // the tier-up gate is open, and one may go on to the next tier
  levels: Record<string, number>;
  affordable: string[]; // upgrade names the player can afford right now
  recentPurchase: { name: string; tier: number; level: number } | null;
  recentTierUp: { fromTier: number; toTier: number } | null;
  causalConnections: number; // static placeholder in Act 1
  paused: boolean;
  // Total simulated in-game seconds (1 tick = 1 s; advanced by live ticks AND
  // by the offline/time-skip accrual). The sim second the current tier began
  // (from the active tierSnapshot). Both feed dev elapsed-time tracking and are
  // harmless data in prod — 1 sim second is 1 in-game calendar second, so these
  // compare directly against the per-tier calendar targets.
  tickCount: number;
  tierStartSec: number;
  sessionStart: number; // when the universe was born (ms): another one has another. Its music hangs on it
  // Welcome-back, on one snapshot after time away (closed, hidden or frozen page):
  offlineReturn: { elapsedSec: number; massGained: number } | null;
}

// Main → Worker action (scaffold plan §4.3). Defined here so the engine type
// surface is complete per the barrel's export list; the Worker (G2) consumes it.
export interface ProfileParams {
  cpm?: number;
  engagement?: number;
  allowPurchases?: boolean;
  mode?: 'completion' | 'threshold';
  saveVpcThreshold?: number;
  longSaveTimeThresholdSec?: number;
  longSaveTolerance?: number;
  perTierEngagement?: Record<number, number> | null;
  upgrades?: Upgrade[];
}

export type Action =
  | { type: 'INIT'; state: EngineState | null; params: Params; offlineSec: number }
  | { type: 'BUY'; upgrade: string }
  | { type: 'CLICK'; count?: number }
  | { type: 'SET_PARAMS'; patch: Partial<Params> }
  | { type: 'TIER_UP' }
  | { type: 'SKIP_TO_TIER'; tier: number }
  | { type: 'FINISH_TIER' }
  | { type: 'PLAY_UP_TO'; tier: number; card?: string }
  | { type: 'TIME_SKIP'; seconds: number; profileParams: ProfileParams }
  | { type: 'PAUSE'; paused: boolean }
  | { type: 'REQUEST_SAVE' }
  | { type: 'SET_TICK_HZ'; coreHz: number; snapshotHz: number };

export interface BuyLogEntry {
  tick: number;
  time_s: number;
  action: string;
  upgrade?: string;
  cost?: number;
  target?: string;
  tier: number;
}

export interface Milestone {
  tick: number;
  time_s: number;
  kind: string;
  tier?: number;
  name?: string;
  mass?: number;
}

/** A line the narrator owes: what it speaks of, and the level reached (of an arrival, the
 *  tier). The words are looked up when it is spoken. */
export interface DueLine {
  of: string;
  level: number;
  /** How often it has been begun and not been heard to the end. */
  begun?: number;
  /** How often the view was seen to set out to where it belongs (scene/moves/owed.ts): on the first
   *  flight in T5, or on one of the two moves of T6. */
  tries?: number;
}

export interface NarratorMemory {
  /** Lines not heard yet, the next one first. */
  due: DueLine[];
  /** The lines of quiet minutes this universe has heard, by tier and number: '4.2'. */
  quiet: string[];
}

// Save v5 payload (scaffold plan §4.6). Clean break from the prototype's v4:
// canonical carry.* names throughout — no mpsFloor/mpcFloor/apsFloor relics.
export interface SavePayloadV5 {
  version: 5;
  savedAt: number;
  schemaSig: string;
  game: EngineState;
  /** Kept by the page, not by the engine. Older saves have none. */
  narrator?: NarratorMemory;
  meta: { appBuild: string; lastTier: number };
}
