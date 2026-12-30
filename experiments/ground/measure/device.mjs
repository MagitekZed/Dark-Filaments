// node device.mjs <page folder> <ground|thread> <port> <seconds> [latencyHint] : on the REAL sound device, but silent: everything that leaves the page goes through a gain of 0. The page is refused if anything could get past it.
import { chromium } from '../../lib.mjs'; import { serve } from '../../thread/shell/serve.mjs';
const [folder, which, port, seconds, hint] = process.argv.slice(2);
const site = await serve(folder, +port), browser = await chromium.launch({ channel: 'chrome', ignoreDefaultArgs: ['--mute-audio'], args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), guard = setTimeout(() => process.exit(3), 60000);
try {
  const page = await (await browser.newContext({ viewport: { width: 1600, height: 1000 } })).newPage(), cdp = await page.context().newCDPSession(page); let id = null; page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  cdp.on('WebAudio.contextCreated', ({ context }) => { if (context.contextType === 'realtime') id = context.contextId; }); await cdp.send('WebAudio.enable');
  await page.addInitScript((hint) => {
    const Old = window.AudioContext, connect = AudioNode.prototype.connect; window.__loose = 0;
    // no other way for sound out of the page
    HTMLMediaElement.prototype.play = () => Promise.reject(new Error('silent')); if (window.speechSynthesis) window.speechSynthesis.speak = () => undefined;
    window.AudioContext = class extends Old { constructor(o) { super(hint ? { ...o, latencyHint: isNaN(+hint) ? hint : +hint } : o); (window.__all ??= []).push(this); this.__mute = this.createGain(); this.__mute.gain.value = 0; this.__mute.gain.setValueAtTime = () => undefined; connect.call(this.__mute, this.destination); } };
    window.webkitAudioContext = window.AudioContext;
    AudioNode.prototype.connect = function (to, ...rest) { if (to instanceof AudioDestinationNode && this.context instanceof Old && !(this.context instanceof OfflineAudioContext)) { if (!this.context.__mute) { window.__loose++; throw new Error('not silent'); } return connect.call(this, this.context.__mute, ...rest); } return connect.call(this, to, ...rest); };
  }, hint ?? null);
  await page.goto(site.url);
  if (which === 'ground') { await page.waitForSelector('#begin:not([disabled])', { timeout: 30000 }); await page.click('#begin'); } else { await page.waitForFunction(() => document.documentElement.dataset.thread === 'ready', null, { timeout: 30000 }); await page.mouse.click(300, 300); }
  await page.waitForTimeout(6000);
  const box = which === 'ground' ? await page.locator('#scene').boundingBox() : { x: 200, y: 100, width: 700, height: 500 };
  const stats = () => page.evaluate(() => window.__all.filter((c) => c.state === 'running').map((c) => { const s = c.playbackStats ?? c.playoutStats; return { rate: c.sampleRate, base: +c.baseLatency.toFixed(4), out: +c.outputLatency.toFixed(4), breaks: s.underrunEvents, lost: +s.underrunDuration.toFixed(3), all: +s.totalDuration.toFixed(1) }; }));
  for (const tapping of [false, true]) {
    const a = await stats(), loads = [], end = Date.now() + seconds * 500; let n = 0, every = 0;
    while (Date.now() < end) { if (tapping) { n++; await page.mouse.click(box.x + box.width * (0.1 + 0.8 * ((n * 0.618) % 1)), box.y + box.height * (0.1 + 0.7 * ((n * 0.382) % 1))); } await page.waitForTimeout(tapping ? 200 : 50); try { const d = (await cdp.send('WebAudio.getRealtimeData', { contextId: id })).realtimeData; loads.push(d.renderCapacity); every = d.callbackIntervalMean; } catch { /* */ } }
    const b = await stats(); loads.sort((x, y) => x - y);
    console.log(which, hint ?? 'as it is', tapping ? `tapping (${n})` : 'quiet', `breaks ${b[0].breaks - a[0].breaks}, silent ${(1000 * (b[0].lost - a[0].lost)).toFixed(0)} ms of ${(b[0].all - a[0].all).toFixed(1)} s; load middle ${(100 * loads[loads.length >> 1]).toFixed(1)} most ${(100 * loads.at(-1)).toFixed(0)} %; asked every ${(1000 * every).toFixed(2)} ms`, JSON.stringify(b[0]));
  }
  console.log('loose ends', await page.evaluate(() => window.__loose));
} catch (e) { console.log('FAILED', which, e.message.slice(0, 500)); } finally { clearTimeout(guard); await browser.close(); site.close(); }
