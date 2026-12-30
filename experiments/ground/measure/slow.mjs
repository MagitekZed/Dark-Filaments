// node slow.mjs <page folder> <ground|thread> <port> <burn 0..1,...> : part of the sound's own time is taken away, as on a slower device; how often does the sound break off? Muted.
import { chromium } from '../../lib.mjs'; import { serve } from '../../thread/shell/serve.mjs';
const [folder, which, port, burns, taps = '1'] = process.argv.slice(2), site = await serve(folder, +port), guard = setTimeout(() => process.exit(3), 110000);
const one = async (burn) => {
  const browser = await chromium.launch({ args: ['--mute-audio', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  try {
    const page = await (await browser.newContext({ viewport: { width: 1000, height: 800 } })).newPage(); page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
    await page.addInitScript((burn) => {
      // so many rounds take one millisecond
      const work = (n) => { let x = 1.1; for (let i = 0; i < n; i++) x = Math.sqrt(x * 1.0001 + i % 3); return x; }; work(3e6); const a = performance.now(); work(2e7); const perMs = 2e7 / (performance.now() - a);
      const code = `registerProcessor('burn', class extends AudioWorkletProcessor { constructor(o){super();this.n=o.processorOptions.n;this.x=0;} process(i,o){ let x=1.1; for(let i=0;i<this.n;i++) x=Math.sqrt(x*1.0001+i%3); this.x=x; o[0][0][0]=x*1e-30; return true; } })`;
      const Old = window.AudioContext; window.AudioContext = class extends Old { constructor(...a) { super(...a); const ctx = this; (window.__all ??= []).push(ctx);
        window.__burn = () => ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))).then(() => { new AudioWorkletNode(ctx, 'burn', { numberOfInputs: 0, processorOptions: { n: Math.round(perMs * burn * 128000 / ctx.sampleRate) } }).connect(ctx.destination); }); } };
    }, burn);
    await page.goto(site.url);
    if (which === 'ground') { await page.waitForSelector('#begin:not([disabled])', { timeout: 30000 }); await page.click('#begin'); } else { await page.waitForFunction(() => document.documentElement.dataset.thread === 'ready', null, { timeout: 30000 }); await page.mouse.click(300, 300); }
    await page.waitForTimeout(5000); if (burn) await page.evaluate(() => window.__burn()); await page.waitForTimeout(1500);
    const stats = () => page.evaluate(() => window.__all.reduce((s, c) => { const x = c.playbackStats ?? c.playoutStats; return { events: s.events + x.underrunEvents, lost: s.lost + x.underrunDuration, all: x.totalDuration }; }, { events: 0, lost: 0, all: 0 }));
    const box = which === 'ground' ? await page.locator('#scene').boundingBox() : { x: 150, y: 100, width: 600, height: 500 }, said = [];
    for (const tapping of [false, true]) { const a = await stats(); for (let n = 0; n < 24; n++) { if (tapping && taps === '1') await page.mouse.click(box.x + box.width * (0.1 + 0.8 * ((n * 0.618) % 1)), box.y + box.height * (0.1 + 0.7 * ((n * 0.382) % 1))); await page.waitForTimeout(250); } const b = await stats(); said.push(`${tapping ? 'tapping' : 'quiet'}: ${b.events - a.events} dropouts, ${(100 * (b.lost - a.lost) / (b.all - a.all)).toFixed(1)} % of the time silent`); }
    console.log(`${which} with ${Math.round(100 * burn)} % taken away: ${said.join('; ')}`);
  } catch (e) { console.log('FAILED', e.message.slice(0, 300)); } finally { await browser.close(); }
};
for (const b of burns.split(',').map(Number)) await one(b);
clearTimeout(guard); site.close();
