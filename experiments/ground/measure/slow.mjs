// node measure/slow.mjs [new|old] [taken away: 0,0.5,0.8,...] [rate] : a part of the sound's own time is taken away, as on a slower device. How often does it break off, at rest and while somebody taps? Muted.
import { begin, breaks, open, recorder, serve, tapper } from './kit.mjs';
const [echo = 'new', shares = '0,0.5,0.8,0.9', rate = '0'] = process.argv.slice(2), site = await serve();
for (const share of shares.split(',').map(Number)) {
  const browser = await open();
  try {
    const page = await (await browser.newContext({ viewport: { width: 1000, height: 800 } })).newPage(); await page.addInitScript(recorder, +rate); await begin(page, site.url, { echo });
    // So many rounds take one millisecond. The worklet then works that long in each of its turns.
    if (share) await page.evaluate(async (share) => {
      const work = (n) => { let x = 1.1; for (let i = 0; i < n; i++) x = Math.sqrt(x * 1.0001 + (i % 3)); return x; }; work(3e6); let each = 0; for (let k = 0; k < 12; k++) { const a = performance.now(); work(3e6); each = Math.max(each, 3e6 / (performance.now() - a)); }
      const ctx = window.theCtx, code = `registerProcessor('burn', class extends AudioWorkletProcessor { constructor(o) { super(); this.n = o.processorOptions.n; } process(i, o) { let x = 1.1; for (let i = 0; i < this.n; i++) x = Math.sqrt(x * 1.0001 + (i % 3)); o[0][0][0] = x * 1e-30; return true; } })`;
      await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))); new AudioWorkletNode(ctx, 'burn', { numberOfInputs: 0, processorOptions: { n: Math.round((each * share * 128000) / ctx.sampleRate) } }).connect(ctx.destination);
    }, share);
    await page.waitForTimeout(1500); const tap = await tapper(page), said = [];
    for (const tapping of [false, true]) { const a = await breaks(page); for (let n = 0; n < 24; n++) { if (tapping) await tap(); await page.waitForTimeout(250); } const b = await breaks(page); said.push(`${tapping ? 'tapping' : 'at rest'}: ${b.breaks - a.breaks} breaks, ${((100 * (b.silent - a.silent)) / (b.all - a.all || 1)).toFixed(1)} % of the time silent`); }
    console.log(`${echo} echo at ${(await breaks(page)).rate}, ${Math.round(100 * share)} % taken away: ${said.join('; ')}`);
  } finally { await browser.close(); }
}
site.close();
