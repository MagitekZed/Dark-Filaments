// render.mjs: plays a set of instruments with the score into a file, without a loudspeaker, and says what can be measured.
//
//   node render.mjs plain.js                              three minutes at course 6
//   node render.mjs plain.js --course 2 --seconds 300 --seed abc --from 600
//   node render.mjs plain.js --do "40:course 8; 80:lose Shapley; 130:piece space 77 158; 260:pale Virgo; 270:hush 6 30; 340:end"
//   node render.mjs plain.js --solo deep,chord            only some layers
//   node render.mjs plain.js --levels                     one tone of each layer and height alone: is it as loud as the score asked?
//   more: --rate 48000  --out out/name  --mp3 (a small copy)
//
// Writes out/<name>.wav, .png (spectrogram with what was done, loudness below) and .json, and prints the measures beside
// those of the owner's two pieces. Nothing is ever played aloud: no window, muted, OfflineAudioContext.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { FF, loudness, writeWav } from './lib/audio.mjs';
import { measure, breathing } from './lib/measure.mjs';
import { GROUND, open, picture, serve } from './lib/browser.mjs';

const args = process.argv.slice(2), file = args[0], opt = (name, other) => { const i = args.indexOf('--' + name); return i < 0 ? other : args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true; };
if (!file || file.startsWith('--')) { console.log(fs.readFileSync(import.meta.filename, 'utf8').split('\n').slice(0, 13).join('\n')); process.exit(1); }
const kitUrl = path.relative(GROUND, path.resolve(file)).replaceAll('\\', '/'), rate = +opt('rate', 44100), levels = !!opt('levels', false);
const course = +opt('course', 6), seconds = +opt('seconds', 180), seed = String(opt('seed', 'first')), from = +opt('from', 0), solo = opt('solo', '') || null;
const deeds = String(opt('do', '')).split(';').map((s) => s.trim()).filter(Boolean).map((s) => { const [, at, what] = /^([\d.]+)\s*:\s*(.+)$/.exec(s); return { at: +at, what }; });
const base = path.resolve(GROUND, String(opt('out', `out/${path.basename(file, path.extname(file))}-c${course}${deeds.length ? '-do' : ''}${solo ? '-' + String(solo).replaceAll(',', '-') : ''}`)));
fs.mkdirSync(path.dirname(base), { recursive: true });

const site = await serve(), browser = await open(), page = await browser.newPage(), faults = [];
page.on('pageerror', (e) => faults.push(e.message)); page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/favicon/.test(m.location().url) && faults.push(m.text()));
try {
  await page.goto(site.url);
  // Counts what a set of instruments uses, in the page.
  await page.evaluate(() => {
    window.used = { made: {}, playing: [], kits: 0 }; const P = BaseAudioContext.prototype;
    for (const n of ['Gain', 'Oscillator', 'BufferSource', 'BiquadFilter', 'StereoPanner', 'Convolver', 'Delay', 'WaveShaper', 'DynamicsCompressor', 'ConstantSource', 'IIRFilter', 'ChannelMerger', 'ChannelSplitter', 'Panner', 'Analyser']) { const was = P['create' + n]; P['create' + n] = function (...a) { used.made[n] = (used.made[n] ?? 0) + 1; return was.apply(this, a); }; }
    const S = AudioScheduledSourceNode.prototype, start = S.start, stop = S.stop, B = AudioBufferSourceNode.prototype.start;
    const began = (node, at) => { node.log = { from: at ?? 0, to: Infinity }; used.playing.push(node.log); };
    S.start = function (at) { began(this, at); return start.call(this, at ?? 0); };
    AudioBufferSourceNode.prototype.start = function (at, ...more) { began(this, at); return B.call(this, at ?? 0, ...more); };
    S.stop = function (at) { if (this.log) this.log.to = Math.min(this.log.to, at ?? 0); return stop.call(this, at ?? 0); };
  });

  if (levels) {
    const rows = await page.evaluate(async ({ kitUrl, rate }) => {
      const { ready } = await import('/' + kitUrl), { midiOf, hzOf } = await import('/score.js'), out = [];
      const CASES = { deep: ['F1', 'C2', 'Ab2', 'C3'], chord: ['C3', 'G3', 'Eb4', 'C5', 'G5'], air: ['C5', 'G5', 'Eb6'], far: ['Bb2', 'F3', 'Eb4', 'G5', 'F6'], song: ['G4', 'C5', 'G5'] };
      for (const [layer, pitches] of Object.entries(CASES)) for (const pitch of pitches) {
        const ctx = new OfflineAudioContext(2, rate * 14, rate), kit = await ready(ctx, '/' + kitUrl.replace(/[^/]*$/, '')), midi = midiOf(pitch);
        const all = ctx.createGain(); all.connect(ctx.destination); const room = kit.makeRoom(ctx, all);
        kit.play(ctx, room, { id: 1, layer, pitch, midi, hz: hzOf(midi), at: 0.5, swell: 3, stand: 9, fade: 1, ends: 13.5, rings: false, db: -26, bright: 0.45, cold: 0.2, pan: 0, far: { deep: 0.2, chord: 0.45, air: 0.7, far: 0.8, song: 0.45 }[layer], chord: 'Cm9', notes: ['C', 'Eb', 'G', 'D'], place: null, grain: 0.37 });
        const b = await ctx.startRendering(); await fetch('/x', { method: 'POST', body: new Blob([b.getChannelData(0), b.getChannelData(1)]) }); out.push({ layer, pitch });
      }
      return out;
    }, { kitUrl, rate });
    console.log(`asked for -26 LUFS. A set is calibrated when every row is within 1.5 dB.`);
    rows.forEach(({ layer, pitch }, i) => {
      const raw = site.received[i], f = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), n = f.length / 2;
      const tmp = base + '-level.wav'; writeWav(tmp, { left: f.subarray(0, n), right: f.subarray(n), rate }); const l = loudness(tmp); fs.unlinkSync(tmp);
      const some = l.m.filter((_, k) => l.at[k] > 5 && l.at[k] < 12), mid = 10 * Math.log10(some.reduce((s, v) => s + 10 ** (v / 10), 0) / some.length);
      console.log(layer.padEnd(6), pitch.padEnd(4), mid.toFixed(1).padStart(6), ' off by', (mid + 26).toFixed(1).padStart(5), ' trembles', (Math.max(...some) - Math.min(...some)).toFixed(1), 'dB');
    });
  } else {
    const info = await page.evaluate(async ({ kitUrl, rate, course, seconds, seed, from, solo, deeds }) => {
      const { ready } = await import('/' + kitUrl), { compose } = await import('/score.js'), { createPlayer } = await import('/player.js');
      const ctx = new OfflineAudioContext(2, Math.floor(rate * seconds), rate), t0 = performance.now(), kit = await ready(ctx, '/' + kitUrl.replace(/[^/]*$/, '')), readyMs = performance.now() - t0;
      const score = compose(seed, course), marks = [], heard = [], pieces = {};
      for (const { what } of deeds) { const [verb, name] = what.split(/\s+/); if (verb === 'piece') pieces[name] ??= await fetch(`/pieces/weightless-${name}.mp3`).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)); }
      if (from) score.until(from);
      const chords = [], player = createPlayer(ctx, ctx.destination, kit, score, { zero: -from }), seen = score.until;
      score.until = (t) => { const r = seen(t); if (solo) r.tones = r.tones.filter((e) => solo.split(',').includes(e.layer)); for (const e of r.tones) heard.push({ ...e, at: e.at - from }); return r; };
      const act = (what) => {
        const [verb, ...rest] = what.split(/\s+/), name = rest.join(' '); marks.push({ at: ctx.currentTime, text: what });
        if (verb === 'course') { const end = player.course(+rest[0]); if (end) marks.push({ at: end - from, text: 'nothing' }); }
        else if (verb === 'lose') { const x = player.lose(name); if (x) marks.push({ at: x.back - from, text: 'back' }); }
        else if (verb === 'pale') score.pale(name);
        else if (verb === 'end') marks.push({ at: player.course(11) - from, text: 'nothing' });
        else if (verb === 'hush') marks.push({ at: player.hush(+(rest[0] ?? 6), +(rest[1] ?? 30)) - from, text: 'back' });
        else if (verb === 'piece') { const p = player.piece(rest[0], pieces[rest[0]], { from: rest[1] && +rest[1], to: rest[2] && +rest[2] }); if (p) marks.push({ at: p.start - from, text: `in at ${p.offset}` }, { at: p.stop - from, text: 'out' }); }
        else throw new Error('unknown: ' + what);
      };
      const stops = [...new Set([...Array(Math.ceil(seconds / 2)).keys()].map((k) => k * 2).concat(deeds.map((d) => d.at)))].filter((t) => t > 0 && t < seconds).sort((a, b) => a - b);
      player.tick();
      for (const at of stops) ctx.suspend(at).then(() => { for (const d of deeds) if (d.at === at) act(d.what); player.tick(); const c = score.look(player.now()); if (c.chord !== chords.at(-1)?.text) chords.push({ at: Math.max(0, score.inside().chords.findLast((x) => x.at <= player.now()).at - from), text: c.chord }); ctx.resume(); }).catch((e) => console.error(String(e)));
      const t1 = performance.now(), b = await ctx.startRendering(), ms = performance.now() - t1;
      await fetch('/x', { method: 'POST', body: new Blob([b.getChannelData(0), b.getChannelData(1)]) });
      let most = 0; for (const p of used.playing) most = Math.max(most, used.playing.filter((o) => o.from <= p.from && o.to > p.from).length);
      return { ms, readyMs, chords, made: used.made, mostSources: most, marks, heard: heard.map(({ at, ends, layer, pitch, db, swell, stand, fade, chord, place }) => ({ at, ends, layer, pitch, db, swell, stand, fade, chord, place })) };
    }, { kitUrl, rate, course, seconds, seed, from, solo, deeds });
    const raw = site.received[0], f = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), n = f.length / 2, sound = { left: f.subarray(0, n), right: f.subarray(n), rate };
    writeWav(base + '.wav', sound);
    if (opt('mp3', false)) spawnSync(FF, ['-hide_banner', '-loglevel', 'error', '-y', '-i', base + '.wav', '-c:a', 'libmp3lame', '-q:a', '3', base + '.mp3']);
    let bad = 0, over = 0; for (const v of f) { if (!Number.isFinite(v)) bad++; else if (Math.abs(v) > 1) over++; }
    const l = loudness(base + '.wav'), m = { I: l.I, LRA: l.LRA, low: l.low, high: l.high, peak: l.peak, ...breathing(l), ...measure(sound) };
    const { chords } = info;
    await picture(page, sound, l, base + '.png', `${path.basename(base)}   seed ${seed}, course ${course}${from ? ', from second ' + from : ''}`, [...chords, ...info.marks]);
    fs.writeFileSync(base + '.json', JSON.stringify({ measures: m, ...info }, null, 1));
    const yard = JSON.parse(fs.readFileSync(path.join(GROUND, 'yardstick.json'), 'utf8')), Y = [yard['weightless-space'], yard['weightless-minor']], row = (text, g, d = 1) => console.log(text.padEnd(58), ...[m, ...Y].map((x) => { const v = g(x); return (typeof v === 'number' ? v.toFixed(d) : String(v)).padStart(10); }));
    console.log(' '.repeat(58), 'this'.padStart(10), 'space'.padStart(10), 'minor'.padStart(10));
    row('loudness in all, LUFS', (x) => x.I); row('range of loudness, LU', (x) => x.LRA); row('highest peak, dBFS', (x) => x.peak); row('swings within 20 s, dB', (x) => x.swingIn20s);
    row('quiet (20 dB below the whole), part of the time', (x) => x.quietShare, 2); row('longest quiet, s', (x) => x.longestRest);
    row('middle of the spectrum, Hz', (x) => x.centreHz, 0); row('  how far it wanders, Hz', (x) => x.centreMovesHz, 0); row('below 80 Hz, dB against all', (x) => x.below80dB); row('above 2 kHz', (x) => x.above2kdB); row('above 5 kHz', (x) => x.above5kdB);
    for (const s of [1, 5, 15, 30, 60]) row(`changes within ${s} s, dB per half tone`, (x) => x.moves[s]); row('stays the same at most, s', (x) => x.sameFor.longest, 0);
    row('roughness, mean', (x) => x.roughMean, 3); row('  its loudest tenth', (x) => x.rough90, 3); row('noise against tones, 300 to 3000 Hz, dB', (x) => x.noisiness);
    row('inner life of a tone (0.4 to 6 times a second)', (x) => x.life, 3); row('  flutter (faster)', (x) => x.flutter, 3); row('steepest rise in 0.1 s, usual, dB', (x) => x.riseDbIn100ms.usual); row('pulse (0 none, 1 a clock)', (x) => x.pulse.strength, 2);
    row('left and right alike (1 mono)', (x) => x.leftRightAlike, 2); row('clicks', (x) => x.clicks.length, 0);
    console.log(`not numbers ${bad}, above full scale ${over}. ${info.heard.length} tones, at most ${info.mostSources} sources at once, made ${JSON.stringify(info.made)}. Ready in ${info.readyMs.toFixed(0)} ms, ${(seconds * 1000 / info.ms).toFixed(0)} times faster than real time.`);
    if (m.clicks.length) console.log('clicks at', m.clicks.slice(0, 12).map((c) => `${c.at}s +${c.over}dB`).join('  '));
    console.log([base + '.wav', base + '.png', base + '.json'].join('\n'));
  }
  if (faults.length) console.log('FAULTS', faults.slice(0, 8).join(' | '));
} finally { await browser.close(); site.close(); }
