// node long.mjs <port> <ground kind> <place 0..6> <mode: taps|same|hide> : 85 s in the installed Chrome, muted: load over time, breaks, jumps in what comes out, and how each tap sounds
import fs from 'node:fs'; import { chromium } from '../../lib.mjs'; import { serve } from '../../thread/shell/serve.mjs';
const S = process.env.GROUND ?? '..'; const [port, kind, place, mode] = process.argv.slice(2);
const site = await serve(`${S}/page`, +port), browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), guard = setTimeout(() => process.exit(3), 115000);
try {
  const page = await (await browser.newContext({ viewport: { width: 1600, height: 1000 } })).newPage(), cdp = await page.context().newCDPSession(page); let id = null; page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  cdp.on('WebAudio.contextCreated', ({ context }) => { if (context.contextType === 'realtime') id = context.contextId; }); await cdp.send('WebAudio.enable');
  await page.addInitScript(() => { const Old = window.AudioContext, connect = AudioNode.prototype.connect; window.__rec = []; window.__taps = [];
    window.AudioContext = class extends Old { constructor(...a) { super(...a); window.__ctx = this; const ctx = this; ctx.__in = ctx.createGain(); connect.call(ctx.__in, ctx.destination); const p = ctx.createScriptProcessor(4096, 2, 2); p.onaudioprocess = (e) => window.__rec.push(e.inputBuffer.getChannelData(0).slice()); connect.call(ctx.__in, p); connect.call(p, ctx.destination); } };
    AudioNode.prototype.connect = function (to, ...rest) { return connect.call(this, to === this.context?.destination && this.context.__in && this !== this.context.__in ? this.context.__in : to, ...rest); };
    addEventListener('pointerdown', () => { const t = performance.now(); queueMicrotask(() => window.__taps.push(performance.now() - t)); }, true); });
  await page.goto(site.url); await page.waitForSelector('#begin:not([disabled])', { timeout: 30000 }); await page.click('#begin'); await page.waitForTimeout(1500);
  if (kind !== 'both') await page.evaluate((k) => { const r = document.querySelector(`[name=ground][value=${k}]`); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }, kind);
  await page.evaluate((i) => document.querySelectorAll('#places button')[i].click(), +place); const box = await page.locator('#scene').boundingBox(), t0 = Date.now(), loads = []; let n = 0, bucket = [];
  const state = () => page.evaluate(() => { const c = window.__ctx, s = c.playbackStats ?? c.playoutStats; return [c.state, s?.underrunEvents, +(performance.memory?.usedJSHeapSize / 1e6).toFixed(0)]; });
  while (Date.now() - t0 < 80000) {
    const [u, v] = mode === 'same' ? [0.5, 0.5] : [0.1 + 0.8 * ((n * 0.618) % 1), 0.1 + 0.7 * ((n * 0.382) % 1)]; n++; await page.mouse.click(box.x + box.width * u, box.y + box.height * v);
    await page.waitForTimeout(n % 40 < 25 ? 220 : 110); try { bucket.push((await cdp.send('WebAudio.getRealtimeData', { contextId: id })).realtimeData.renderCapacity); } catch { /* */ }
    if (bucket.length >= 60) { bucket.sort((a, b) => a - b); loads.push(`${(100 * bucket[30]).toFixed(1)}/${(100 * bucket.at(-1)).toFixed(0)}`); bucket = []; }
  }
  const [st, breaks, mem] = await state(), b64 = await page.evaluate(async () => { const out = new Float32Array(window.__rec.length * 4096); window.__rec.forEach((a, i) => out.set(a, i * 4096)); const u = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(new Blob([out.buffer])); }); return u.split(',')[1]; });
  const file = `${S}/chop/long-${kind}-${place}-${mode}.f32`; fs.writeFileSync(file, Buffer.from(b64, 'base64')); const raw = fs.readFileSync(file), x = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4), d = new Float32Array(x.length), jumps = [];
  for (let i = 3; i < x.length; i++) d[i] = Math.abs(x[i] - 3 * x[i - 1] + 3 * x[i - 2] - x[i - 3]);
  for (let i = 1000; i < x.length - 1000; i++) { if (d[i] < 0.0002) continue; let s = 0; for (let k = -960; k <= 960; k += 8) if (Math.abs(k) > 8) s += d[i + k]; s /= 238; if (d[i] > 10 * s) { jumps.push([+(i / 48000).toFixed(2), +d[i].toFixed(4)]); i += 480; } }
  console.log(kind, 'place', place, mode, `${n} taps, state ${st}, breaks ${breaks}, memory ${mem} MB; load middle/most over time: ${loads.join(' ')}; jumps ${jumps.length} ${JSON.stringify(jumps.slice(0, 8))}`);
} catch (e) { console.log('FAILED', kind, place, mode, e.message.slice(0, 400)); } finally { clearTimeout(guard); await browser.close(); site.close(); }
