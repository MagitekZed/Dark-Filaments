// render.mjs: plays the page's own engine (page/sound/engine.js) into a file, without a loudspeaker, and says what can be measured.
//
//   node render.mjs b                                     three minutes from the owner's pieces at the high point. Also: a (made by the browser), both
//   node render.mjs b --place 9 --seconds 300 --seed abc --visit 4
//   node render.mjs b --old --seldom --without            the old echo; half as many silences, twice as long; no beginnings of a melody
//   node render.mjs b --do "40:go 8; 60:lose; 100:piece; 130:buy; 140:echo old; 160:echo new; 170:silences seldom; 175:melody without"
//   node render.mjs b --levels                            one tone of each layer and height alone: is it as loud as the score asked?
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

const args = process.argv.slice(2), kind = args[0], opt = (name, other) => { const i = args.indexOf('--' + name); return i < 0 ? other : args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true; };
if (!['a', 'b', 'both'].includes(kind)) { console.log(fs.readFileSync(import.meta.filename, 'utf8').split('\n').slice(0, 12).join('\n')); process.exit(1); }
const rate = +opt('rate', 48000), place = +opt('place', 6), seconds = +opt('seconds', 180), old = !!opt('old', false), choices = { seed: String(opt('seed', 'first')), visit: +opt('visit', 0), place, old, seldom: !!opt('seldom', false), melody: !opt('without', false), volume: 1 };
const deeds = String(opt('do', '')).split(';').map((s) => s.trim()).filter(Boolean).map((s) => { const [, at, what] = /^([\d.]+)\s*:\s*(.+)$/.exec(s); return { at: +at, what }; });
const base = path.resolve(GROUND, String(opt('out', `out/${kind}${old ? '-old' : ''}-${place}${deeds.length ? '-do' : ''}`)));
fs.mkdirSync(path.dirname(base), { recursive: true });

const site = await serve(), browser = await open(), page = await browser.newPage(), faults = [];
page.on('pageerror', (e) => faults.push(e.message)); page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/favicon/.test(m.location().url) && faults.push(m.text()));
const soundOf = (raw) => { const f = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), n = f.length / 2; return { left: f.subarray(0, n), right: f.subarray(n), rate }; };
try {
  await page.goto(site.url);
  if (opt('levels', false)) {
    const rows = await page.evaluate(async ({ kind, old, rate }) => {
      const { midiOf, hzOf } = await import('/page/sound/score.js'), HERE = `${location.origin}/page/sound/`, from = old ? 'old/' : '', out = [];
      const CASES = { deep: ['F1', 'C2', 'Ab2', 'C3'], chord: ['C3', 'G3', 'Eb4', 'C5', 'G5'], air: ['C5', 'G5', 'Eb6'], far: ['Bb2', 'F3', 'Eb4', 'G5', 'F6'], song: ['G4', 'C5', 'G5'] };
      const kitOf = async (ctx, name) => { if (name !== 'both') return (await import(`${HERE}${from}${name}.js`)).ready(ctx, HERE); const [a, b, { join }] = await Promise.all([kitOf(ctx, 'a'), kitOf(ctx, 'b'), import(`${HERE}${from}both.js`)]); return join(a, b); };
      for (const [layer, pitches] of Object.entries(CASES)) for (const pitch of pitches) {
        const ctx = new OfflineAudioContext(2, rate * 14, rate), kit = await kitOf(ctx, kind), midi = midiOf(pitch), room = kit.makeRoom(ctx, ctx.destination);
        kit.play(ctx, room, { id: 1, layer, pitch, midi, hz: hzOf(midi), at: 0.5, swell: 3, stand: 9, fade: 1, ends: 13.5, rings: false, db: -26, bright: 0.45, cold: 0.2, pan: 0, far: { deep: 0.2, chord: 0.45, air: 0.7, far: 0.8, song: 0.45 }[layer], chord: 'Cm9', notes: ['C', 'Eb', 'G', 'D'], place: null, grain: 0.37 });
        room.tick?.(15); const b = await ctx.startRendering(); await fetch('/x', { method: 'POST', body: new Blob([b.getChannelData(0), b.getChannelData(1)]) }); out.push({ layer, pitch });
      }
      return out;
    }, { kind, old, rate });
    console.log('asked for -26 LUFS. A set is calibrated when every row is within 1.5 dB.');
    rows.forEach(({ layer, pitch }, i) => {
      const tmp = base + '-level.wav'; writeWav(tmp, soundOf(site.received[i])); const l = loudness(tmp); fs.unlinkSync(tmp);
      const some = l.m.filter((_, k) => l.at[k] > 5 && l.at[k] < 12), mid = 10 * Math.log10(some.reduce((s, v) => s + 10 ** (v / 10), 0) / some.length);
      console.log(layer.padEnd(6), pitch.padEnd(4), mid.toFixed(1).padStart(6), ' off by', (mid + 26).toFixed(1).padStart(5), ' trembles', (Math.max(...some) - Math.min(...some)).toFixed(1), 'dB');
    });
  } else {
    const info = await page.evaluate(async ({ kind, rate, seconds, choices, deeds }) => {
      const { createEngine } = await import('/page/sound/engine.js'), ctx = new OfflineAudioContext(2, Math.floor(rate * seconds), rate), engine = createEngine(ctx, ctx.destination, choices), marks = [], heard = new Map(), chords = [];
      const act = async (what) => {
        const [verb, word] = what.split(/\s+/); marks.push({ at: ctx.currentTime, text: what });
        const does = { go: () => engine.go(+word), end: () => engine.go(11), lose: () => engine.lose(), restore: () => engine.restore(), piece: () => engine.piece(), buy: () => engine.buy(), echo: () => engine.echo(word === 'old'), silences: () => engine.silences(word === 'seldom'), melody: () => engine.melody(word === 'with'), ground: () => engine.ground(word) }[verb];
        if (!does) throw new Error('unknown: ' + what); await does();
      };
      const look = () => { const { notes, score, zero } = engine.inside(); for (const [key, { tone }] of notes) if (!key.startsWith('old ')) heard.set(key, tone); const { chord } = score.look(ctx.currentTime - zero); if (chord !== chords.at(-1)?.text) chords.push({ at: ctx.currentTime, text: chord }); };
      await engine.ground(kind); look();
      const stops = [...new Set([...Array(Math.ceil(seconds / 0.4)).keys()].map((k) => Math.round((k * 0.4 * rate) / 128)).concat(deeds.map((d) => Math.round((d.at * rate) / 128))))].filter((k) => k > 0 && k * 128 < rate * seconds).sort((a, b) => a - b), left = [...deeds].sort((a, b) => a.at - b.at); let planning = 0;
      for (const k of stops) ctx.suspend((k * 128) / rate).then(async () => { const a = performance.now(); while (left.length && left[0].at <= ctx.currentTime + 0.003) await act(left.shift().what); engine.tick(); look(); planning += performance.now() - a; ctx.resume(); }).catch((e) => console.error(String(e)));
      const t0 = performance.now(), b = await ctx.startRendering(), ms = performance.now() - t0;
      await fetch('/x', { method: 'POST', body: new Blob([b.getChannelData(0), b.getChannelData(1)]) });
      return { ms, planning, chords, marks, heard: [...heard.values()].map(({ at, ends, layer, pitch, db, swell, stand, fade, chord, place }) => ({ at, ends, layer, pitch, db, swell, stand, fade, chord, place })) };
    }, { kind, rate, seconds, choices, deeds });
    const sound = soundOf(site.received[0]); writeWav(base + '.wav', sound);
    if (opt('mp3', false)) spawnSync(FF, ['-hide_banner', '-loglevel', 'error', '-y', '-i', base + '.wav', '-c:a', 'libmp3lame', '-q:a', '3', base + '.mp3']);
    let bad = 0, over = 0; for (const x of [sound.left, sound.right]) for (const v of x) { if (!Number.isFinite(v)) bad++; else if (Math.abs(v) > 1) over++; }
    const l = loudness(base + '.wav'), m = { I: l.I, LRA: l.LRA, low: l.low, high: l.high, peak: l.peak, ...breathing(l), ...measure(sound) };
    await picture(page, sound, l, base + '.png', `${path.basename(base)}   seed ${choices.seed}, visit ${choices.visit}, place ${place}${old ? ', old echo' : ''}`, [...info.chords, ...info.marks]);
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
    console.log(`not numbers ${bad}, above full scale ${over}. ${info.heard.length} tones. Work: ${((info.ms - info.planning) / seconds / 10).toFixed(2)} % of a core for the sound, ${(info.planning / seconds / 10).toFixed(2)} % for planning and calculating ahead.`);
    if (m.clicks.length) console.log('clicks at', m.clicks.slice(0, 12).map((c) => `${c.at}s +${c.over}dB`).join('  '));
    console.log([base + '.wav', base + '.png', base + '.json'].join('\n'));
  }
  if (faults.length) console.log('FAULTS', faults.slice(0, 8).join(' | '));
} finally { await browser.close(); site.close(); }
