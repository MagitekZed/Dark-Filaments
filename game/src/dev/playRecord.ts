// dev/playRecord.ts — how a universe was played, in broad strokes, and the text the owner sends back
// (RecordTool.tsx). PURE: what it is told comes from recorder.ts. Unit-tested in
// src/test/engine/play_record.test.ts. Dev-only.
//
// The save knows when each tier began and ended, and what taps brought. It does not know what was bought
// when, how fast the clock ran, or whether anybody was there. That is kept here, for each tier.
// A universe that was begun before there was a record is followed from where it is.

import { DEFAULT_PARAMS, TIERS, UPGRADES } from '../engine';
import type { EngineSnapshot, EngineState } from '../engine';
import { CONSOLIDATION_EPS } from '../workers/engineCore';
import { hoursOf, lasting } from './durations';

/** One tier. All but `real` in game seconds. */
interface Stretch {
  /** Seconds in front of the game, by the clock on the wall. */
  real: number;
  /** Played at each live speed. */
  at: Record<string, number>;
  /** Of that, while the page was hidden and a dev tool ran the clock. */
  hidden: number;
  /** Nobody there: the page was closed, hidden or on the title. */
  away: number;
  /** Passed in the panel's jumps and skips. */
  jumped: number;
  /** Auto-click was on. */
  auto: number;
  /** Something could be bought and was not yet. */
  within: number;
  taps: number;
  autoTaps: number;
  visits: number;
  /** Mass that came by taps, and by itself. */
  byTaps: number;
  byItself: number;
  /** What frames took: milliseconds times seconds, those seconds, and the least sharp step there was. */
  frames: [sum: number, seconds: number, step: number];
  /** When its progress line was seen to be full, and whether a jump had filled it. */
  full: [tick: number, jumped: boolean] | null;
}
/** Who bought it: the player, auto-buy, a jump of the panel, or nobody saw it (the page closed right after). */
export type Buyer = 'hand' | 'auto-buy' | 'jump' | 'unseen';
type Bought = [name: string, level: number, tick: number, by: Buyer];
/** And the tier one was in then. */
type Gained = [taps: number, itself: number, tier: number];
/** What it was, and from which game second on. */
type Since<T> = Array<[what: T, tick: number]>;

export interface PlayRecord {
  /** When the universe was begun, in ms. That tells it from others. */
  born: number;
  /** The game second from which on it was followed. */
  since: number;
  /** The last one that was seen, and what there was then. */
  tick: number;
  tier: number;
  levels: Record<string, number>;
  within: boolean;
  /** Since when nobody was there, or null. */
  leftAt: number | null;
  /** A jump that has landed, from and to which second. Which tiers it went through, the next save says. */
  leap: [from: number, to: number] | null;
  gained: Gained;
  tiers: Record<number, Stretch>;
  bought: Bought[];
  /** The builds it was played with. */
  builds: Since<string>;
  /** What a tap was worth before upgrades. */
  worth: Since<number>;
}

/** What the game second just past was like. */
export interface Meanwhile {
  /** The game was before somebody's eyes, or a dev tool ran the clock. */
  played: boolean;
  /** Nobody saw the page. */
  hidden: boolean;
  /** Since the last time, by the clock on the wall. */
  realSec: number;
  speed: number;
  autoClick: boolean;
  autoBuy: boolean;
  jumping: boolean;
  /** Since the last time, all of them, and those of Auto-click. */
  taps: number;
  autoTaps: number;
  worth: number;
  frameMs: number;
  step: number;
}

/** Back after longer than this, it is another visit (ui/visit.ts). Followed from sooner than this on, it was from the start. */
const ANOTHER_VISIT = 600, AT_ONCE = 60;
/** While somebody plays, a snapshot never takes as long as this to come, in seconds. If it did, the page slept. */
const SLEPT = 5;

const owned = (levels: Record<string, number>) => Object.fromEntries(Object.entries(levels).filter(([, level]) => level > 0));
const gainedBy = (game: EngineState): Gained => [game.massGainedClicks, game.massGainedPassive + game.massGainedAuto, game.currentTier];
function stretch(r: PlayRecord, tier: number): Stretch {
  return (r.tiers[tier] ??= { real: 0, at: {}, hidden: 0, away: 0, jumped: 0, auto: 0, within: 0, taps: 0, autoTaps: 0, visits: 0, byTaps: 0, byItself: 0, frames: [0, 0, 0], full: null });
}

export function begin(game: EngineState, build: string): PlayRecord {
  const { sessionStart, tickCount, currentTier, levels } = game;
  const r: PlayRecord = {
    born: sessionStart, since: tickCount, tick: tickCount, tier: currentTier, levels: owned(levels), within: false, leftAt: null, leap: null,
    gained: gainedBy(game), tiers: {}, bought: [], builds: [[build, tickCount]], worth: [[DEFAULT_PARAMS.baseMpc, tickCount]],
  };
  stretch(r, currentTier).visits = 1;
  return r;
}

/** The page has opened again on the same universe. It may be older than the record, from a save code. */
export function goOn(r: PlayRecord, game: EngineState, build: string): PlayRecord {
  const { tickCount, currentTier, levels } = game;
  if (r.leap) land(r, game);
  if (tickCount < r.tick) {
    r.bought = r.bought.filter(([name, level, tick]) => tick <= tickCount && level <= (levels[name] ?? 0));
    r.levels = Object.fromEntries(Object.entries(r.levels).map(([name, level]) => [name, Math.min(level, levels[name] ?? 0)]));
    for (const tier of Object.keys(r.tiers).map(Number)) if (tier > currentTier) delete r.tiers[tier];
    r.since = Math.min(r.since, tickCount);
    takeBack(r, game);
    [r.tick, r.tier, r.gained, r.leftAt] = [tickCount, currentTier, gainedBy(game), null];
  }
  r.leftAt ??= r.tick;
  stretch(r, r.tier).away += tickCount - r.tick;
  buy(r, levels, r.tick, 'unseen');
  [r.tick, r.tier] = [tickCount, currentTier];
  if (r.builds.at(-1)![0] !== build) r.builds.push([build, tickCount]);
  return r;
}

/** Nobody knows which part of the tier the older save has undone, so of everything in it the same share goes. */
function takeBack(r: PlayRecord, { tickCount, currentTier, tierSnapshots }: EngineState): void {
  const t = stretch(r, currentTier), began = (tierSnapshots[currentTier - 1].startMs as number) / 1000;
  const told = Object.values(t.at).reduce((sum, sec) => sum + sec, 0) + t.away + t.jumped, left = (tickCount - Math.max(r.since, began)) / told;
  if (t.full && t.full[0] > tickCount) t.full = null;
  if (!(left < 1)) return;
  for (const of of ['real', 'hidden', 'away', 'jumped', 'auto', 'within', 'byTaps', 'byItself'] as const) t[of] *= left;
  for (const speed of Object.keys(t.at)) t.at[speed] *= left;
  [t.taps, t.autoTaps] = [Math.round(t.taps * left), Math.round(t.autoTaps * left)];
}

/** The time of a jump, for each tier it went through. */
function land(r: PlayRecord, game: EngineState): void {
  const [from, to] = r.leap!;
  for (const { tier, startMs, endMs } of game.tierSnapshots as unknown as Array<{ tier: number; startMs: number; endMs: number | null }>) {
    const passed = Math.min(to, endMs === null ? game.tickCount : endMs / 1000) - Math.max(from, startMs / 1000);
    if (passed > 0) stretch(r, tier).jumped += passed;
  }
  r.leap = null;
}

function buy(r: PlayRecord, levels: Record<string, number>, tick: number, by: Buyer): void {
  for (const { name } of UPGRADES) {
    const had = r.levels[name] ?? 0, has = levels[name] ?? 0;
    for (let level = had + 1; level <= has; level++) r.bought.push([name, level, tick, by]);
    if (has > had) r.levels[name] = has;
  }
}

/** With every snapshot. What has passed counts for the tier in which it began.
 *  @returns false if this cannot be the same universe any more */
export function follow(r: PlayRecord, snap: Pick<EngineSnapshot, 'tickCount' | 'currentTier' | 'levels' | 'affordable' | 'offlineReturn' | 'consolidation' | 'consolidationThreshold'>, m: Meanwhile): boolean {
  const passed = snap.tickCount - r.tick, t = stretch(r, r.tier);
  if (passed < 0 || snap.currentTier < r.tier) return false;
  // A snapshot from before the jump can still come after the button was pressed.
  const leapt = m.jumping && passed > m.speed * (m.realSec + 1);
  if (leapt) r.leap = [r.leap?.[0] ?? r.tick, snap.tickCount];
  else if (!m.played || m.realSec >= SLEPT || snap.offlineReturn) {
    t.away += passed;
    r.leftAt ??= r.tick;
  } else {
    if (r.leftAt !== null && r.tick - r.leftAt >= ANOTHER_VISIT) t.visits++;
    r.leftAt = null;
    if (m.hidden) t.hidden += passed;
    else t.real += m.realSec;
    t.at[m.speed] = (t.at[m.speed] ?? 0) + passed;
    if (m.autoClick) t.auto += passed;
    if (r.within) t.within += passed;
    if (m.frameMs > 0 && !m.hidden) {
      t.frames[0] += m.frameMs * m.realSec;
      t.frames[1] += m.realSec;
      t.frames[2] = Math.max(t.frames[2], m.step);
    }
  }
  t.taps += m.taps;
  t.autoTaps += m.autoTaps;
  buy(r, snap.levels, snap.tickCount, m.jumping ? 'jump' : m.autoBuy ? 'auto-buy' : 'hand');
  if (r.worth.at(-1)![0] !== m.worth) r.worth.push([m.worth, snap.tickCount]);
  const now = stretch(r, snap.currentTier);
  if (snap.currentTier !== r.tier) now.visits = 1;
  if (snap.consolidation + CONSOLIDATION_EPS >= snap.consolidationThreshold) now.full ??= [snap.tickCount, leapt];
  [r.tick, r.tier, r.within] = [snap.tickCount, snap.currentTier, snap.affordable.length > 0];
  return true;
}

/** Every few seconds, and right after a tier-up or a jump: what came by taps counts for the tier one was in the last
 *  time. What a jump brought nobody has played, so it counts for none. */
export function weigh(r: PlayRecord, game: EngineState): void {
  const now = gainedBy(game), [taps, itself, tier] = r.gained;
  if (r.leap) land(r, game);
  else {
    const t = stretch(r, tier);
    t.byTaps += now[0] - taps;
    t.byItself += now[1] - itself;
  }
  r.gained = now;
}

// ── the text ────────────────────────────────────────────────────────────────

/** What there is to say about the present, beside the save. */
export interface Present {
  snapshot: Pick<EngineSnapshot, 'mass' | 'mps' | 'mpc' | 'aps' | 'hand' | 'consolidation' | 'consolidationThreshold'>;
  copiedAt: Date;
  device: string;
  /** Of the dev panel, those that are not as recommended. */
  settings: string[];
  /** Lines of purchases that have not been said yet. */
  waiting: string[];
}

const num = (n: number) => (n === 0 ? '0' : n >= 1e6 || n < 1e-3 ? n.toExponential(3).replace('e+', 'e') : String(+n.toPrecision(5)));
const share = (part: number, whole: number) => (whole > 0 ? `${Math.round((100 * part) / whole)} %` : '-');
const each = (all: Since<string | number>) => all.map(([what, from], i) => (i ? `${what} from ${hoursOf(from)} h` : what)).join(', ');
const said = (parts: Array<string | false>) => parts.filter(Boolean).join(' · ');

/** To a few seconds in the first ten hours, later to half a minute: "0.047", "71.38". Fine enough to play the run again. */
const moment = (sec: number) => (sec / 3600).toFixed(sec < 36_000 ? 3 : 2);
const MARK: Record<Buyer, string> = { hand: '', 'auto-buy': 'a', jump: 'j', unseen: 'u' };

/** A card, its level, and when each of the last levels came. Those at the same moment are counted: "0.047*3". A jump tells
 *  its purchases only at its end, and that can be tiers later: then they came by the end of theirs. */
function cardLine(r: PlayRecord, name: string, level: number, began: number, ended: number): string {
  const times: Array<[at: string, many: number]> = [];
  for (const [of, , tick, by] of r.bought) {
    if (of !== name) continue;
    const at = moment(Math.max(0, Math.min(tick, ended) - began)) + MARK[by], before = times.at(-1);
    if (before?.[0] === at) before[1]++;
    else times.push([at, 1]);
  }
  return `  ${name} ${level}${times.length ? `: ${times.map(([at, many]) => (many > 1 ? `${at}*${many}` : at)).join(' ')}` : ''}`;
}

/** @param game the last save. It may be some seconds older than the record, so only the past is taken from it. */
export function writeOut(r: PlayRecord, game: EngineState, { snapshot, copiedAt, device, settings, waiting }: Present): string {
  const { mass, mps, mpc, aps, hand, consolidation, consolidationThreshold } = snapshot, tick = r.tick, inTier = (n: number) => UPGRADES.filter((u) => u.tier === n);
  const begins = (n: number) => (game.tierSnapshots[n - 1]?.startMs as number ?? tick * 1000) / 1000;
  const ends = (n: number) => { const ms = game.tierSnapshots[n - 1]?.endMs as number | null; return ms == null ? tick : ms / 1000; };
  const tiers = game.tierSnapshots.map(({ tier }) => tier);
  const real = Object.values(r.tiers).reduce((sum, t) => sum + t.real, 0);

  const lines = [
    'DARK FILAMENTS, HOW THIS UNIVERSE WAS PLAYED',
    said([`Copied ${copiedAt.toISOString().slice(0, 16)}Z`, `begun ${new Date(r.born).toISOString().slice(0, 16)}Z`, `build ${each(r.builds)}`]),
    device,
    `Settings now: ${settings.length ? settings.join(' · ') : 'as recommended'}`,
    ...(r.worth.length > 1 ? [`A tap was worth ${each(r.worth)}`] : []),
    r.since > AT_ONCE ? `Followed only from ${hoursOf(r.since)} h on, in T${tiers.findLast((n) => begins(n) <= r.since) ?? 1}. Before that only what the save knows.` : 'Followed from the start.',
    '',
    'NOW',
    said([`T${r.tier} ${TIERS[r.tier]?.name}`, `${lasting(tick - begins(r.tier))} in it`, `${lasting(tick)} of game time (${hoursOf(tick)} h)`, `${lasting(real)} in front of it`]),
    said([`progress ${num(consolidation)} of ${num(consolidationThreshold)}`, `mass ${num(mass)}`, `per second ${num(mps)}`, `per tap ${num(mpc)}`, hand > 0 && `once a second ${num(hand)} more`, `automatic taps ${num(aps)}`]),
    `Lines not said yet: ${waiting.length ? waiting.join(', ') : 'none'}`,
    '',
    'THE TIERS, in hours of game time',
  ];
  for (const n of tiers) {
    const snap = game.tierSnapshots[n - 1], t = r.tiers[n], over = snap.endMs != null;
    // The save does not know it if a jump filled the line, and the record not if it began later.
    const hit = (snap.consolidationHitMs as number | null ?? Infinity) / 1000, [seen, jumped] = t?.full ?? [Infinity, false], full = Math.min(hit, seen);
    const levels = inTier(n).reduce((sum, u) => sum + (r.levels[u.name] ?? 0), 0);
    lines.push(said([
      `T${n}: ${over ? 'lasted' : 'so far'} ${hoursOf(ends(n) - begins(n))}`,
      full < Infinity && `line full after ${hoursOf(full - begins(n))}${jumped && seen < hit ? 'j' : ''}`,
      over && snap.massAtEnd != null && `left with ${num(snap.massAtEnd as number)}`,
      `${levels} levels`,
    ]));
    if (!t) continue;
    const speeds = Object.entries(t.at).filter(([, sec]) => sec > 0), playing = speeds.reduce((sum, [, sec]) => sum + sec, 0);
    lines.push('    ' + said([
      `played ${hoursOf(playing)}${speeds.length ? ` (${speeds.map(([speed, sec]) => `${speed}x ${hoursOf(sec)}`).join(', ')})` : ''}`,
      t.hidden > 0 && `of it with the page hidden ${hoursOf(t.hidden)}`, `real ${lasting(t.real)}`, `away ${hoursOf(t.away)}`, t.jumped > 0 && `jumped ${hoursOf(t.jumped)}`, `visits ${t.visits}`,
      `auto-click ${hoursOf(t.auto)}`, `taps ${t.taps - t.autoTaps} by hand, ${t.autoTaps} by auto-click`,
      `taps brought ${share(t.byTaps, t.byTaps + t.byItself)}`, `something within reach ${hoursOf(t.within)}`,
      t.frames[1] > 0 && `a frame ${(t.frames[0] / t.frames[1]).toFixed(1)} ms${t.frames[2] ? `, sharpness down ${t.frames[2]}` : ''}`,
    ]));
  }
  lines.push('', 'THE CARDS: how many levels, and after how many hours in the tier each of them was bought', '(*3 three at once, a by auto-buy, j in a jump of the panel, by then at the latest, u not seen)');
  for (const n of tiers) lines.push(`T${n}`, ...inTier(n).map(({ name }) => cardLine(r, name, r.levels[name] ?? 0, begins(n), ends(n))));
  return lines.join('\n') + '\n';
}
