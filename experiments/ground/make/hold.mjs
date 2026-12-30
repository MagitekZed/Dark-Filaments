// hold.mjs: does one hear the loop? Holds single tones for 60 s, longer than nearly all of the score, with the set, in its room, and asks whether their strength comes back after
// some time: the likeness (1: the same) of the envelope of the first partials with itself, at any distance from 5 to 26 s, beside that at the length
// of the first loop. One loop alone comes back with 0.94 to 0.99.
import { open, serve } from '../lib/browser.mjs';
import { hzOf } from '../lib/audio.mjs';
import { envelope } from './inner.mjs';
const rate = 24000, tones = [36, 43, 48, 55, 60, 63, 67, 72, 79, 84], site = await serve(), browser = await open(), page = await browser.newPage(); page.on('pageerror', (e) => console.log(e.message)); page.on('console', (m) => m.type() === 'error' && console.log(m.text()));
const alike = (a, lag) => { let ab = 0, aa = 0, bb = 0, ma = 0; for (const v of a) ma += v / a.length; for (let i = 0; i + lag < a.length; i++) { const p = a[i] - ma, q = a[i + lag] - ma; ab += p * q; aa += p * p; bb += q * q; } return ab / Math.sqrt(aa * bb); };
try {
  await page.goto(site.url);
  for (const one of [false]) for (const midi of tones) {
    const loops = await page.evaluate(async ({ midi, one, rate }) => {
      const { ready } = await import('/b.js'), { hzOf, pitchOf } = await import('/score.js'), ctx = new OfflineAudioContext(2, rate * 62, rate), kit = await ready(ctx, '/'), used = [];
      const was = ctx.createBufferSource.bind(ctx); ctx.createBufferSource = () => { const s = was(), go = s.start.bind(s); s.start = (...a) => { used.push((s.loopEnd - s.loopStart) / s.playbackRate.value); go(...a); }; return s; };
      if (one) { const g = ctx.createGain.bind(ctx); let k = 0; ctx.createGain = () => { const x = g(); k++; if (k === 8) x.mute = true; return x; }; }
      const room = one ? (() => { const g = ctx.createGain(); g.connect(ctx.destination); return { near: g, far: g }; })() : kit.makeRoom(ctx, ctx.destination);
      const e = { id: 1, layer: midi < 48 ? 'deep' : 'chord', pitch: pitchOf(midi), midi, hz: hzOf(midi), at: 0, swell: 4, stand: 52, fade: 4, ends: 60, rings: false, db: -20, bright: 0.6, cold: one ? 1.66 : 0.1, pan: 0, far: 0.4, notes: [], chord: '', grain: 0.61 };
      kit.play(ctx, room, e); const b = await ctx.startRendering(); await fetch('/x', { method: 'POST', body: b.getChannelData(0) }); return used;
    }, { midi, one, rate });
    const raw = site.received.at(-1), x = Float64Array.from(new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength))), said = [];
    for (const h of [1, 2, 3]) {
      const f = hzOf(midi) * h, { amp, fps } = envelope(x, rate, f, Math.min(6, f * 0.02)), a = amp.slice(Math.round(6 * fps), Math.round(54 * fps)); let best = [0, 0];
      for (let lag = Math.round(5 * fps); lag < 26 * fps; lag++) { const v = alike(a, lag); if (v > best[0]) best = [v, lag / fps]; }
      said.push(`${h}: most ${best[0].toFixed(2)} at ${best[1].toFixed(1)} s, at the loop ${alike(a, Math.round(loops[1] * fps)).toFixed(2)}`);
    }
    console.log(one ? 'one loop' : 'the set ', String(midi).padEnd(3), 'loops', loops.map((l) => l.toFixed(1)).join(' and ').padEnd(14), said.join('   '));
  }
} finally { await browser.close(); site.close(); }
