// engine.js: what sounds on the page, and when. It knows no window and no document, so it also runs in an OfflineAudioContext.
//
//   tones ─ room (stage.js, or old/) warmth ─ width ─ duck ─┐
//   the owner's piece as a guest ─────────────────── ear ───┤
//   the owner's piece as in the game today ───────── ear ───┼─ volume ─ safety ─ out
//   glass of the taps, glass of a loss (game/glass.js) ─────┘
//
//   The score (score.js) goes on whatever plays it: changing the ground changes only the instruments, in the middle of the music.
//   Everything hangs on the clock of the context. If that stands still, all of it stands still, and goes on where it was.

import { compose, levelAt, midiOf, pitchOf, hzOf, PLACES, FIVE } from './score.js';
import * as a from './a.js';
import * as b from './b.js';
import { join } from './both.js';
import { createGlass } from './game/glass.js';
import { Music, alarm, gainOf, pieceOf } from './game/music.js';
import { Slope } from './slope.js';

/** Seconds that are planned ahead. */
const AHEAD = 2.5;
/** Seconds in which one ground melts into the other, and one place of the game into another. */
const MELTS = 5, MOVES = 8;
/** Seconds in which the tones go over from one echo into the other. And so long after one such change the next one has to wait: whoever presses quickly
 *  back and forth would otherwise pile up many times the same tones. */
const OVER = 1.2, APART = 1;
/** What sounds is changed so many seconds from now at the earliest. The sound goes on while the page thinks, and a fade that began in the past would be a step. */
const SOON = 0.03;
/** dB. The ground, against what the score asks, and a piece as a guest, against its file. So a piece is as loud as in the game today, and the
 *  ground two to three dB below it. */
const GROUND = 2, GUEST = 0;
/** The sets in old/ against the new ones, dB, so that both are equally loud, and how wide they stand. */
const OLD = { a: 0, b: 0, both: 0.45 }, WIDE = { a: 1, b: 1, both: 0.75 };
/** The stretches of the pieces for "A new place opens", one after the other. The score takes the good door next to each second. */
const STRETCHES = { space: [[77, 158], [158, 238], [0, 77]], minor: [[90, 178], [240, 300], [0, 88]] };
/** In this order they are lost, as in the plan. */
const ORDER = ['Shapley', 'Coma', 'Perseus', 'Centaurus', 'Fornax', 'Virgo', 'Leo P', 'Antlia Dwarf', 'Sextans A', 'Sextans B', 'NGC 3109'];
/** Before this place on the course nothing is lost. */
export const LOSES_FROM = 5.5;
/** Seconds of silence after a loss, by the course: always longer than the rests are there. */
const SILENCE = [[8, 24], [9, 44], [10, 60]];
/** A great place that is going to be lost is heard a few times more, fainter each time. After so many seconds it goes, as soon as there is music that can
 *  break off, and at the latest after so many. */
const WARNING = [27, 38];
/** LUFS of the glass of a great loss by itself, at `loud` 0.85. */
const RINGS = { Shapley: -18.5, Coma: -19.1, Perseus: -21.8, Centaurus: -24, Fornax: -25.5, Virgo: -22.4 };
/** Things of the game (its tones.ts) by their tone, for whoever taps. */
const GLASSES = { C3: 'nucleus', F3: 'bar', G3: 'NGC 4945', Bb3: 'body5', C4: 'arm', Eb4: 'ngc-6822', F4: 'ic-10', G4: 'dwarf', Bb4: 'NGC 185', C5: 'large-cloud', Eb5: 'globular', F5: 'small-cloud', G5: 'NGC 3109', Bb5: 'Sextans A', C6: 'Leo I', Eb6: 'Cetus Dwarf', F6: 'Leo II' };

const HERE = new URL('./', import.meta.url).href;
const bend = (x, low, high) => (x < 0.5 ? low + (1 - low) * x * 2 : 1 + (high - 1) * (x - 0.5) * 2);
const power = (dB) => 10 ** (dB / 20);
const along = (points, x) => { let a = points[0]; if (x <= a[0]) return a[1]; for (const b of points) { if (x <= b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1); a = b; } return a[1]; };
/** Numbers from 0 to 1 that look like chance and are always the same for one number. */
const scatter = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

export const LOSSES = ORDER;

export function createEngine(ctx, out, { seed = 'Dark Filaments', visit = 0, place = 6, taste = {}, volume = 0.6, old = false, seldom = false, melody = true, pieces = new URL('../pieces/', import.meta.url).href } = {}) {
  const gain = (v, ...to) => { const g = ctx.createGain(); g.gain.value = v; to.forEach((x) => g.connect(x)); return g; };

  // ─── The way out ───

  /** Below three quarters of full scale it changes nothing. What would go above it is rounded off and never clipped. */
  const safety = ctx.createWaveShaper(), curve = new Float32Array(4097);
  for (let i = 0; i < curve.length; i++) { const x = ((i - 2048) / 2048) * 2, over = Math.abs(x) - 0.75; curve[i] = over <= 0 ? x : Math.sign(x) * (0.75 + 0.2 * Math.tanh(over / 0.2)); }
  safety.curve = curve; safety.connect(out);
  const loud = new Slope(ctx, gainOf(volume), gain(0.5, safety));
  const duck = new Slope(ctx, 1, loud.node);
  // Left and right as middle and side: `side` below 1 brings them together.
  const ground = gain(power(GROUND)), deepEnd = ctx.createBiquadFilter(), highEnd = ctx.createBiquadFilter(), split = ctx.createChannelSplitter(2), merge = ctx.createChannelMerger(2), straight = [gain(1), gain(1)], across = [gain(0), gain(0)];
  ground.channelCount = 2; ground.channelCountMode = 'explicit';
  deepEnd.type = 'lowshelf'; deepEnd.frequency.value = 260; highEnd.type = 'highshelf'; highEnd.frequency.value = 650;
  ground.connect(deepEnd).connect(highEnd).connect(split); merge.connect(duck.node);
  for (const side of [0, 1]) { split.connect(straight[side], side); straight[side].connect(merge, 0, side); split.connect(across[side], side); across[side].connect(merge, 0, 1 - side); }
  const ear = ctx.createAnalyser(); ear.fftSize = 8192; ear.smoothingTimeConstant = 0.6; ear.connect(loud.node);
  const guests = gain(1, ear), today = gain(1, ear), glass = createGlass(ctx, gain(1, loud.node), gain(1, loud.node));

  // ─── The instruments, each made ready once ───

  const kits = {}, rooms = {}, keyOf = (name, old) => (old ? `${name} old` : name);
  /** The ones with the old echo are only fetched when somebody wants to hear them. A browser remembers for good that a module did not come, and never asks for it again. A file
   *  that is asked for by itself it does ask for again. So first each file has to come, and only then they are loaded as modules. If that fails all the same, only
   *  loading the page again helps: `stuck`. */
  const FILES = { a: ['a.js', 'a-tables.js', 'tools.js', 'late.js'], b: ['b.js', 'tools.js', 'late.js'], both: ['both.js'] };
  let stuck = false;
  const come = (name) => Promise.all(FILES[name].map((file) => fetch(`${HERE}old/${file}`).then((r) => { if (!r.ok) throw new Error(`${r.status} ${file}`); return r.arrayBuffer(); })));
  const asModule = (load) => load.catch((e) => { stuck = true; throw e; });
  const setOf = (name, old) => (!old ? { a, b, both: { join } }[name] : come(name).then(() => asModule(name === 'a' ? import('./old/a.js') : name === 'b' ? import('./old/b.js') : import('./old/both.js'))));
  async function make(name, old) {
    if (name !== 'both') {
      const kit = await (await setOf(name, old)).ready(ctx, HERE); if (!old) return kit;
      const { playLate } = await asModule(import('./old/late.js')); return { ...kit, play: (ctx, room, e) => (e.joins ? playLate(kit, ctx, room, e) : kit.play(ctx, room, e)) };
    }
    const [x, y, both] = await Promise.all([kitOf('a', old), kitOf('b', old), setOf('both', old)]); return both.join(x, y);
  }
  const kitOf = (name, old) => (kits[keyOf(name, old)] ??= make(name, old).catch((e) => { delete kits[keyOf(name, old)]; throw e; }));
  /** A room is only calculated with while it is connected. a.js and both share one. */
  function roomOf(name, kit, old) {
    const key = keyOf(name === 'b' ? 'b' : 'a', old);
    if (!rooms[key]) { const hold = gain(1), wet = gain(wetness(), hold), room = kit.makeRoom(ctx, hold); room.echo.disconnect(); room.echo.connect(wet); rooms[key] = { key, room, hold, wet, on: false, used: 0 }; }
    const r = rooms[key], loud = old ? power(OLD[name]) : 1, { gain: g } = r.hold; g.cancelScheduledValues(ctx.currentTime); if (r.on) g.setTargetAtTime(loud, ctx.currentTime, 0.5); else g.value = loud;
    if (!r.on) { r.hold.connect(ground); r.on = true; }
    r.used = Infinity;
    return r;
  }
  /** What is left of its echo goes in the last seconds before it is taken away (tick): cut off, it would be a faint click where nothing else sounds. */
  function leaveRoom(r, until) { if (r) { r.used = until; r.hold.gain.setTargetAtTime(0, until + 5, 0.8); } }

  // ─── What is ───

  /** 'a', 'b', 'both', or 'now': as in the game today. null: nothing has begun. */
  let mode = null, wanted = null, wantsOld = old, goneOver = -99, kit = null, room = null, score = null, zero = 0, run = 0, visits = visit;
  let course = place, tastes = { full: 0.5, warm: 0.5, silence: 0.5, room: 0.5, pace: 0.5, ...taste }, composedWith = { ...tastes };
  const lost = [], notes = new Map();
  let guest = null, coming = null, over = false, endsAt = 0, backAt = null, failed = null, bought = 0, lastBuy = -99, dropped = null, paling = null, newAt = -99;
  const turns = { space: 0, minor: 0 };
  const now = () => ctx.currentTime - zero;

  // ─── The ground ───

  /** A tone of the score, its times already those of ctx. */
  function sound(key, tone) { notes.set(key, { tone, voice: kit.play(ctx, room.room, tone), gone: null, behind: tone.joins?.behind ?? room.room.lag ?? 0 }); }
  function fade(note, when, seconds) { const at = Math.max(when, ctx.currentTime + SOON); note.voice.fade(at, seconds); if (!note.gone || at + seconds < note.gone.at + note.gone.seconds) note.gone = { at, seconds, from: shareOf(note, at) / (entered(note, at) || 1) }; }
  const fadeAll = (seconds) => { const t = ctx.currentTime; for (const note of notes.values()) fade(note, t, seconds); };
  /** About how loud the ground is, by its plan, without the last of the echo. LUFS at full volume. */
  function loudAt(t) {
    let p = 0; for (const note of notes.values()) p += 10 ** (note.tone.db / 10) * (levelAt(note.tone, t) * shareOf(note, t)) ** 2;
    return GROUND + 10 * Math.log10(p + 1e-9) + 20 * Math.log10(Math.max(1e-4, duck.value));
  }
  /** About how loud it was on the average in these last seconds. */
  const lately = (seconds) => { const t = ctx.currentTime; let p = 0; for (let k = 0; k <= 8; k++) p += 10 ** (loudAt(t - (seconds * k) / 8) / 10) / 9; return 10 * Math.log10(p); };
  const loudest = (seconds) => { const t = ctx.currentTime; let most = -90; for (let k = 0; k <= 8; k++) most = Math.max(most, loudAt(t - (seconds * k) / 8)); return most; };
  /** Nothing is to be heard: the last tone is some seconds away. */
  const quiet = () => !guest && loudest(4) < -48;
  /** How far one that has gone over has come in. */
  const entered = ({ gone, tone: { joins } }, t) => (joins ? 1 - (1 - Math.min(1, Math.max(0, (Math.min(t, gone?.at ?? t) - joins.at) / joins.over))) ** 2 : 1);
  const shareOf = (note, t) => entered(note, t) * (!note.gone || t <= note.gone.at ? 1 : note.gone.from * Math.max(0, 1 - (t - note.gone.at) / note.gone.seconds) ** 2);

  function plan() {
    const t = ctx.currentTime, { tones, releases } = score.until(t - zero + AHEAD);
    for (const e of tones) {
      const at = e.at + zero, late = Math.max(0, t + 0.03 - at); // Only if the page has slept.
      if (at + late + 3 > e.ends + zero) continue;
      const stand = Math.max(0, e.stand - late);
      sound(`${run} ${e.id}`, { ...e, at: at + late, stand, ends: at + late + e.swell + stand + e.fade });
    }
    for (const r of releases) { const note = notes.get(`${run} ${r.id}`); if (note) fade(note, Math.max(t, r.at + zero), r.seconds); }
    ahead();
  }
  /** All that begins within AHEAD is known now: it can be calculated. */
  function ahead() { const t = ctx.currentTime + AHEAD; for (const r of Object.values(rooms)) if (r.on) r.room.tick?.(t); }
  /** Another beginning: what sounds goes, and the same universe goes on at another place of its music. */
  function fresh(after = 0.1) {
    fadeAll(MELTS); run++;
    const at = Math.min(10, course);
    score = compose(seed, at, { visit: visits++, lost, taste: tastes, seldom, melody }); composedWith = { ...tastes }; score.jump(at, 0, 1); zero = ctx.currentTime + after; newAt = ctx.currentTime;
    rise(1.5);
    over = course >= 11; if (over) endsAt = score.course(11, 0) + zero;
    plan();
  }
  let aside = 0;
  /** A tone that goes on by itself and is no longer the one the score means. */
  const setAside = (key, note, gone) => { notes.delete(key); notes.set(`old ${aside++} ${key}`, { ...note, gone }); };
  /** The same tones in the other echo, each just where it is. What one hears of it directly does not change, but for the half dB and the
   *  width by which the old "both together" differs (OLD, WIDE). */
  function goOver() {
    for (const [key, note] of [...notes]) {
      const { tone } = note, at = ctx.currentTime + SOON;
      if (note.gone || tone.ends < at + OVER) { setAside(key, note, note.gone); continue; } // It is going, or nearly over: it stays where it is.
      if (tone.at > at) { note.voice.fade(ctx.currentTime, 0.02); sound(key, { ...tone, joins: undefined }); continue; }
      note.voice.fade(at, OVER); setAside(key, note, { at, seconds: OVER, from: 1 });
      sound(key, { ...tone, joins: { at, over: OVER, behind: note.behind } });
    }
  }
  /** The same tones, from where they are, by other instruments. */
  function remake() {
    const t = ctx.currentTime;
    for (const [key, note] of [...notes]) {
      const { tone } = note, { at, ends, swell, stand } = tone;
      if (at > t) { note.voice.fade(t, 0.02); if (!note.gone) sound(key, tone); else notes.delete(key); continue; }
      const is = levelAt(tone, t), left = ends - t;
      note.voice.fade(ctx.currentTime + SOON, MELTS + 1);
      if (note.gone || tone.rings || left < 7 || t > at + swell + stand + 0.4 * tone.fade) { setAside(key, note, note.gone ?? { at: t, seconds: MELTS + 1, from: 1 }); continue; }
      const comes = 3.5, goes = Math.min(tone.fade, left - comes);
      sound(key, { ...tone, joins: undefined, at: t + 0.03, swell: comes, stand: Math.max(0, left - comes - goes), fade: goes, ends, db: tone.db + (t < at + swell ? 0 : 20 * Math.log10(Math.max(0.3, is))), lit: is });
    }
  }
  function sink(seconds) { backAt = null; duck.to(0, seconds); }
  function rise(seconds) { backAt = null; duck.to(1, seconds); }

  // ─── The owner's pieces ───

  /** Only one is kept decoded, for it takes 58 MB. */
  let held = null;
  function decoded(name) {
    if (held?.name === name) return held.buffer;
    const mine = held = { name, buffer: null };
    return (mine.buffer = fetch(`${pieces}weightless-${name}.mp3`).then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.arrayBuffer(); }).then((bytes) => new OfflineAudioContext(2, 1, 24000).decodeAudioData(bytes)).catch((e) => { if (held === mine) held = null; throw e; }));
  }
  /** As in the game today: the game's own code. */
  const music = new Music(ctx, today, { fetch: async (name) => name, decode: decoded });
  let playing = null;
  const belongs = () => pieceOf(Math.round(course));

  /** It is not lost after all: the listener has gone elsewhere. */
  function spare() { if (paling) { score.pale(paling.name, now(), false); paling = null; } }
  /** A place is lost now: silence at once, its glass, and the ground comes back without its tone. The five small ones break nothing off. */
  function goes(name) {
    const p = PLACES[name], t = ctx.currentTime, before = guest && !guest.going && t > guest.from ? -18 : lately(6), r = score.lose(name, now(), { silence: along(SILENCE, course) * bend(tastes.silence, 0.5, 1.6) });
    paling = null;
    if (!r) return null;
    const all = lost.push(name) === ORDER.length, deep = r.hz < 300;
    if (!p.small) { cut(0.9); sink(0.9); backAt = r.back + zero - 0.6; }
    // At most 4 dB above what was there before, but always to be heard. And it swells, for in the sudden silence a struck one would startle.
    const loud = p.small ? 0.7 : 0.85 * power(Math.min(0, Math.max(-30, before + 4) - RINGS[name]));
    const rings = () => glass.goOn([{ pitch: r.pitch, loud, up: p.small ? 0.06 : deep ? 0.2 : 0.16, down: p.small ? 1.5 : deep ? 3.4 : 2.6, pan: 0.6 * r.pan }]);
    if (p.small) rings(); else alarm(ctx, r.at + zero, rings);
    dropped = { name, at: t, pitch: r.pitch, back: p.small ? null : r.back + zero, all };
    plan();
    return dropped;
  }

  function bring(name, buffer) {
    const [from, to] = STRETCHES[name][turns[name]++ % STRETCHES[name].length], p = score.piece(name, now(), { from, to });
    if (!p) return;
    dropped = null;
    if (duck.value < 1 || backAt) rise(3);
    const source = ctx.createBufferSource(), level = ctx.createGain(), g = level.gain, l = power(GUEST);
    source.buffer = buffer; source.connect(level).connect(guests); g.value = 0;
    p.levels.forEach(([t, v], i) => g[i ? 'linearRampToValueAtTime' : 'setValueAtTime'](v * l, t + zero));
    source.start(p.start + zero, p.offset); source.stop(p.stop + zero + 0.05);
    const mine = guest = { name, source, g, levels: p.levels.map(([t, v]) => [t + zero, v * l]), from: p.start + zero, to: p.stop + zero, going: false };
    source.onended = () => { source.disconnect(); level.disconnect(); source.buffer = null; if (guest === mine) guest = null; };
    plan();
  }
  /** The piece goes within so many seconds, from any place. */
  function cut(seconds) {
    coming = null;
    if (!guest || (guest.going && ctx.currentTime + seconds > guest.to - 0.5)) return;
    const { source, g, levels } = guest, t = ctx.currentTime + SOON, i = levels.findIndex(([at]) => at > t), [x, y] = [levels[i - 1], levels[i]], is = i === 0 ? 0 : i < 0 ? levels.at(-1)[1] : x[1] + ((y[1] - x[1]) * (t - x[0])) / (y[0] - x[0]), s = Math.min(seconds, guest.to - t);
    if (t < guest.from) { source.onended = null; source.stop(); source.disconnect(); guest = null; return; }
    if (s <= 0.05) return;
    g.cancelScheduledValues(t); g.linearRampToValueAtTime(is, t);
    const goes = [[t, is], ...[1, 2, 3, 4, 5, 6, 7, 8].map((k) => [t + (s * k) / 8, is * (1 - k / 8) ** 1.5])]; goes.slice(1).forEach(([at, v]) => g.linearRampToValueAtTime(v, at));
    guest.levels = [[t - 1, is], ...goes];
    source.stop(t + s + 0.02); guest.going = true; guest.to = t + s;
  }

  // ─── The room, the warmth ───

  const wetness = () => power((tastes.room - 0.5) * (tastes.room < 0.5 ? 24 : 10));
  function furnish(seconds = 0.4) {
    const t = ctx.currentTime, to = (param, v) => { param.cancelScheduledValues(t); param.setTargetAtTime(v, t, seconds / 3); };
    to(deepEnd.gain, (tastes.warm - 0.5) * 6); to(highEnd.gain, (0.5 - tastes.warm) * 14);
    // As loud as before, for whatever is louder seems better.
    to(ground.gain, power(GROUND + (0.5 - tastes.warm) * 4.6 - Math.max(0, tastes.room - 0.5) * 7 + Math.max(0, 0.5 - tastes.room) * 1.2));
    const side = (old ? WIDE[mode] ?? 1 : 1) * bend(tastes.room, 0.25, 1.3);
    straight.forEach((g) => to(g.gain, (1 + side) / 2)); across.forEach((g) => to(g.gain, (1 - side) / 2));
    for (const r of Object.values(rooms)) to(r.wet.gain, wetness());
  }

  async function play(name, is) {
    wanted = name; wantsOld = is; failed = null;
    const late = () => wanted !== name || wantsOld !== is || (name === mode && is === old);
    if (late()) return;
    let next = null;
    if (name !== 'now') try { next = await kitOf(name, is); } catch (e) { if (wanted === name && wantsOld === is) { failed = is && stuck ? 'page' : name === mode ? 'echo' : 'ground'; wanted = mode; wantsOld = old; } throw e; }
    if (late()) return;
    if (name === mode && ctx.currentTime < goneOver + APART) { await new Promise((go) => alarm(ctx, goneOver + APART, go)); if (late()) return; }
    const was = mode, before = room; mode = name; old = is;
    if (name === 'now') {
      cut(MELTS); fadeAll(MELTS); ahead(); leaveRoom(before, ctx.currentTime + MELTS); kit = room = null; backAt = null;
      playing = belongs(); music.begin(playing, was ? 2 : 0);
      return;
    }
    if (was === 'now') { music.fadeOut(MELTS); music.off(); playing = null; }
    kit = next; room = roomOf(name, next, is);
    if (before && before !== room) leaveRoom(before, ctx.currentTime + (name === was ? OVER : MELTS + 2));
    furnish(was ? 2 : 0.01);
    if (!was || was === 'now') return fresh(was ? 1 : 0.1);
    // In a rest there would be nothing to compare: it ends.
    if (name === was) { goneOver = ctx.currentTime; goOver(); if (!paling && backAt === null) score.goOn(); plan(); return; }
    const silent = quiet() || (!guest && score.look(now()).resting); remake(); ahead();
    if (silent && !over && !paling && backAt === null) { score.jump(course, now(), 4); newAt = ctx.currentTime; plan(); }
  }

  const engine = {
    /** Gets the instruments of a ground ready, before anything sounds. */
    prepare: (name) => (name === 'now' ? Promise.resolve() : kitOf(name)).then(() => undefined),

    /** Plans ahead, and lets go of what is over. Twice a second or more. */
    tick() {
      const t = ctx.currentTime;
      if (score && mode && mode !== 'now') plan();
      if (backAt !== null && t >= backAt) rise(0.5);
      if (paling && (t > paling.at + WARNING[1] || (t > paling.at + WARNING[0] && loudAt(t) > -32))) goes(paling.name);
      ahead();
      for (const [key, note] of notes) if (note.voice.ends < t) notes.delete(key);
      for (const r of Object.values(rooms)) if (r.on && r.used + 9 < t) { r.hold.disconnect(); r.on = false; }
    },

    /** Which ground: 'a', 'b', 'both' or 'now'. Resolves when it is there. The last wish counts. */
    ground: (name) => play(name, wantsOld),
    /** The new echo, or the one of old/. The music goes on where it is. */
    echo: async (is) => { if (wanted && wanted !== 'now') await play(wanted, is); else old = wantsOld = is; },

    /** Half as many silences, each twice as long, or as ever. */
    silences(is) { seldom = is; if (score && !over) { score.silences(is); if (mode && mode !== 'now') plan(); } },
    /** With the beginnings of a melody or without. With: one comes soon. Without: what sounds of one goes. */
    melody(is) {
      melody = is; if (!score || over) return;
      score.melody(is); if (!mode || mode === 'now') return;
      if (!is) for (const note of notes.values()) if (note.tone.layer === 'song') fade(note, ctx.currentTime, 1.5);
      if (is && !paling && backAt === null) score.goOn();
      plan();
    },

    /** Where in the game, 0 to 11 (score.js). 11 is the end. */
    go(to) {
      const was = course; course = to; lastBuy = -99;
      if (mode === 'now') { if (belongs() !== playing) music.begin((playing = belongs()), 6); return; }
      if (!score || !mode || to === was) return;
      if (over) { if (to < 11) fresh(1); return; }
      if (Math.abs(to - was) < 0.3 && to < 11) { score.course(to, now(), 6); return; } // A trifle disturbs nothing.
      spare(); dropped = null;
      if (to >= 11) { cut(9); rise(2); over = true; endsAt = score.course(11, now()) + zero; plan(); return; }
      cut(MOVES); score.jump(to, now(), MOVES); newAt = ctx.currentTime; if (backAt !== null || duck.value < 1) rise(2);
      plan();
    },

    /** The owner's piece grows out of the ground, for about one and a half minutes. If one is there, it sinks back now. */
    async piece() {
      failed = null; lastBuy = -99;
      if (!score || over || mode === 'now' || coming) return;
      spare();
      if (guest) { if (!guest.going) { cut(8); score.jump(course, now(), 8); newAt = ctx.currentTime; plan(); } return; }
      // Space is the piece of the way up and of the very end, Minor that of the high point and of the way down.
      const name = course < 5.5 || course >= 9.5 ? 'space' : 'minor', mine = coming = { name };
      try { const buffer = await decoded(name); if (coming === mine && !over && mode !== 'now' && !guest) bring(name, buffer); } catch { if (coming === mine) failed = 'piece'; } finally { if (coming === mine) coming = null; }
    },

    /** The next place is going to be lost. A great one grows pale first: its tone comes a few times more. Asked again meanwhile, it goes at once; and so it
     *  does in the middle of a piece. */
    lose() {
      const name = ORDER.find((n) => !lost.includes(n)); lastBuy = -99;
      if (!name || !score || over || mode === 'now' || !mode || course < LOSES_FROM) return null;
      if (PLACES[name].small || guest || paling || backAt !== null) return goes(name);
      score.pale(name, now()); paling = { name, at: ctx.currentTime }; dropped = null; plan();
      return { name, pales: true };
    },
    /** All that is lost is there again. */
    restore() { lost.length = 0; dropped = null; paling = null; if (score && mode !== 'now' && !over) { cut(MELTS); fresh(1); } },

    /** A small answer: two tones that stand in the chord of the moment, like a light that goes on. */
    buy() {
      const t = ctx.currentTime;
      if (!score || over || mode === 'now' || !mode || t - lastBuy < 0.3) return null;
      lastBuy = t;
      const l = score.look(now()), gone = new Set(lost.flatMap((n) => [PLACES[n].pitch, ...PLACES[n].takes]).map(midiOf)), quiet = duck.value < 0.5, fits = [], n = bought++;
      for (let m = 60; m <= 84; m++) { const pitch = pitchOf(m), note = pitch.slice(0, -1); if (FIVE.includes(note) && (quiet || l.notes.includes(note)) && !gone.has(m) && score.fit(pitch, now()) > 0.7) fits.push(m); }
      const low = fits.filter((m) => m <= 72), first = low[Math.floor(scatter(n) * low.length)] ?? fits[0];
      if (first === undefined) { lastBuy = -99; return null; }
      const above = fits.filter((m) => m - first >= 3 && m - first <= 12 && m - first !== 6), second = above[Math.floor(scatter(n + 0.5) * above.length)], c = Math.min(10, l.course), both = [first, second].filter((m) => m !== undefined);
      if (quiet) { both.forEach((m, i) => alarm(ctx, t + 0.02 + 0.7 * i, () => glass.goOn([{ pitch: pitchOf(m), loud: 0.6, up: 0.4, down: 1.6, pan: i ? 0.3 : -0.2 }]))); return both; }
      const mine = [...notes.entries()].filter(([key, x]) => key.startsWith('buy') && !x.gone);
      if (mine.length > 5) mine.slice(0, mine.length - 5).forEach(([, x]) => fade(x, t, 1.5));
      both.forEach((midi, i) => { const at = t + 0.05 + 0.75 * i, swell = 0.5 + 0.2 * i, stand = 0.3, goes = 7; sound(`buy ${n} ${i}`, { id: -1, layer: 'far', pitch: pitchOf(midi), midi, hz: hzOf(midi), at, swell, stand, fade: goes, ends: at + swell + stand + goes, rings: true, db: -27 - 1.5 * i - 0.4 * Math.abs(6 - c), bright: 0.55, cold: Math.max(0, (c - 6) / 5), pan: i ? 0.3 : -0.2, far: 0.55, chord: l.chord, notes: l.notes, place: null, grain: scatter(n * 2 + i + 3) }); });
      ahead();
      return both;
    },

    /** A tap on the free area. x and y from 0 to 1, y from the top. The higher, the higher; and of the tones near there one that stands in the harmony. */
    tap(x, y) {
      const wish = 48 + (1 - y) * 41, l = score && mode !== 'now' && !over ? score.look(now()) : null, gone = new Set(lost.map((n) => PLACES[n].pitch));
      let best = null;
      for (const [pitch, of] of Object.entries(GLASSES)) {
        if (gone.has(pitch)) continue;
        const cost = Math.abs(midiOf(pitch) - wish) + (l ? (l.notes.includes(pitch.slice(0, -1)) ? 0 : 4) + 8 * (1 - score.fit(pitch, now())) : 0);
        if (!best || cost < best.cost) best = { cost, pitch, of };
      }
      glass.tap({ of: best.of, x });
      return best.pitch;
    },

    /** The five of "Adjust", 0 to 1 each. `settled`: the slider was let go. */
    taste(values, settled = false) {
      tastes = { ...tastes, ...values }; furnish();
      if (!score) return;
      score.taste(tastes);
      if (!settled || mode === 'now' || over || !['full', 'silence', 'pace'].some((k) => Math.abs(tastes[k] - composedWith[k]) > 0.04)) return;
      composedWith = { ...tastes };
      // What is planned would last for half a minute yet. So one hears it soon; but nothing that is just happening is disturbed.
      if (!guest && backAt === null) { score.jump(course, now(), MOVES); newAt = ctx.currentTime; plan(); }
    },
    volume(v) { loud.to(gainOf(v), 0.08); },
    /** The piece of the game today could not be loaded: it is asked for again. */
    again() { if (mode === 'now') music.again(); },

    /** What is, in a few words for the page. Times in seconds from now. */
    says() {
      const t = ctx.currentTime, l = score && mode && mode !== 'now' ? score.look(now()) : null, on = music.on, song = l && melody ? [...notes.values()].filter((n) => n.tone.layer === 'song' && !n.gone) : [];
      return {
        mode, wanted, old, wantsOld, seldom, melody, course, over,
        tune: song.some((n) => n.tone.at <= t) && song.some((n) => n.tone.at > t || levelAt(n.tone, t) > 0.05) ? 'sounds' : (l?.tuneSoon && !over) || song.some((n) => n.tone.at > t) ? 'soon' : null, ended: over && t > endsAt, failed, lost: [...lost], left: ORDER.length - lost.length,
        coming: coming?.name ?? null, guest: guest && { name: guest.name, phase: guest.going ? 'goes' : t < guest.from ? 'comes' : t > guest.to - 20 ? 'goes' : 'plays', left: guest.to - t },
        dropped: dropped && { ...dropped, ago: t - dropped.at, back: dropped.back === null ? null : dropped.back - t },
        rest: l && l.resting && !over ? Math.max(0, l.back - now()) : null,
        today: mode === 'now' ? { name: playing, sounds: !!on && t >= on.from, in: on && t < on.from ? on.from - t : null, failed: music.failures > 0 && !music.getting && !music.held } : null,
        pales: paling?.name ?? null, soon: t < newAt + 20, bought: t - lastBuy, quiet: !!l && quiet(),
      };
    },

    /** What sounds just now, for a picture: [{ key, midi, pan, level 0 to 1, layer, cold, place }]. */
    lights() {
      const t = ctx.currentTime, d = duck.value, list = [];
      for (const [key, note] of notes) { const { tone } = note, level = Math.max(levelAt(tone, t), tone.lit && t < tone.at + tone.swell ? tone.lit : 0) * shareOf(note, t) * d; if (level > 0.004) list.push({ key, midi: tone.midi, pan: tone.pan, level, layer: tone.layer, cold: tone.cold, place: tone.place }); }
      if (guest || mode === 'now') list.push(...hear());
      return list;
    },
    /** The places that have a tone here and are not lost: where their light stands. */
    places() {
      if (!score || !mode || mode === 'now' || over) return [];
      const { mirror } = score.look(now()), side = bend(tastes.room, 0.35, 1.25);
      return ORDER.filter((n) => !lost.includes(n) && course >= PLACES[n].from - 0.5).map((n) => ({ name: n, midi: midiOf(PLACES[n].pitch), pan: PLACES[n].pan * mirror * side }));
    },
    /** For measuring. */
    nodes: { ear, duck, loud }, inside: () => ({ notes, score, rooms, guest, zero }),
  };

  /** The tones that stand out in a piece that is playing. */
  const spectrum = new Float32Array(ear.frequencyBinCount);
  function hear() {
    ear.getFloatFrequencyData(spectrum);
    const at = (midi) => { const i = Math.round((hzOf(midi) * ear.fftSize) / ctx.sampleRate); return Math.max(spectrum[i - 1], spectrum[i], spectrum[i + 1]); }, list = [];
    for (let m = 43; m <= 86; m++) {
      if (!['C', 'D', 'Eb', 'F', 'G', 'Ab', 'Bb'].includes(pitchOf(m).slice(0, -1))) continue;
      const v = at(m); if (!(v > -74) || v < at(m - 1) - 1 || v < at(m + 1) - 1) continue;
      list.push({ key: `piece ${m}`, midi: m, pan: 1.5 * (scatter(m) - 0.5), level: Math.min(1, ((v + 74) / 38) ** 1.3), layer: 'piece', cold: 0, place: null });
    }
    return list;
  }

  furnish(0.01);
  return engine;
}
