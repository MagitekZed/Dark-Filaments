// node cost.mjs <port> <page folder> : what each part of the sound costs, in percent of one core of this computer, by rendering it as fast as possible
import { chromium } from '../../lib.mjs'; import { serve } from '../../thread/shell/serve.mjs';
const [port, folder] = process.argv.slice(2), site = await serve(folder, +port, { '/blank.html': '<!doctype html><title>x</title>' });
const browser = await chromium.launch({ args: ['--mute-audio'] }), guard = setTimeout(() => process.exit(3), 100000);
try {
  const page = await browser.newPage(); page.on('pageerror', (e) => console.log('PAGEERROR', e.message)); await page.goto(site.url + 'blank.html');
  const out = await page.evaluate(async () => {
    const { createEngine } = await import('/sound/engine.js'), { createGlass } = await import('/sound/game/glass.js'), RATE = 48000, rows = [];
    const run = async (label, seconds, set, every = 0.5) => {
      const ctx = new OfflineAudioContext(2, RATE * seconds, RATE), step = await set(ctx); let inside = 0;
      for (let t = every; t < seconds; t += every) ctx.suspend(Math.round(t * RATE / 128) * 128 / RATE).then(() => { const a = performance.now(); step?.(ctx.currentTime); inside += performance.now() - a; ctx.resume(); });
      const a = performance.now(); await ctx.startRendering(); const all = performance.now() - a;
      rows.push(`${label}: ${((all - inside) / seconds / 10).toFixed(2)} % sound, ${(inside / seconds / 10).toFixed(2)} % planning`);
    };
    const engine = (kind, place, change) => async (ctx) => { const e = createEngine(ctx, ctx.destination, { place, visit: 3 }); await e.ground(kind); change?.(e, ctx); return () => e.tick(); };
    for (const kind of ['both', 'a', 'b']) await run(`${kind}, high point`, 60, engine(kind, 6));
    await run('both, sun', 60, engine('both', 0)); await run('both, thread', 60, engine('both', 9));
    // without the echo
    await run('both, high point, without its echo', 60, engine('both', 6, (e) => { for (const r of Object.values(e.inside().rooms)) r.hold.disconnect(); }));
    await run('both, high point, nothing planned: only what always runs', 60, async (ctx) => { const e = createEngine(ctx, ctx.destination, { place: 6 }); await e.ground('both'); for (const n of e.inside().notes.values()) n.voice.fade(0, 0.02); return null; });
    const taps = (n) => async (ctx) => { const g = createGlass(ctx, ctx.destination, ctx.destination); let k = 0; const names = ['nucleus', 'arm', 'dwarf', 'large-cloud', 'globular', 'NGC 3109', 'Leo I', 'NGC 4945']; return () => { for (let i = 0; i < n; i++) g.tap({ of: names[k++ % 8], x: 0.5 }); }; };
    await run('glass, nobody taps', 30, taps(0), 0.25); await run('glass, 4 taps a second', 30, taps(1), 0.25);
    return rows;
  });
  console.log(out.join('\n'));
} catch (e) { console.log('FAILED', e.message.slice(0, 900)); } finally { clearTimeout(guard); await browser.close(); site.close(); }
