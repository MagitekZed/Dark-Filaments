// node measure/device.mjs [new|old] [seconds] [rate] : on the REAL loudspeaker output of this computer, but silent: all that leaves the page goes through a gain of 0, and whatever would get past
// it is refused. How much of the time it has does the sound need, and does it break off? Needs an installed Chrome. MUTED=1: without the real output, to try the script.
import { begin, breaks, open, serve, tapper } from './kit.mjs';
const [echo = 'new', seconds = '20', rate = '0'] = process.argv.slice(2), site = await serve(), browser = await open(process.env.MUTED ? {} : { channel: 'chrome', ignoreDefaultArgs: ['--mute-audio'], args: [] });
try {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage(), cdp = await page.context().newCDPSession(page); let id = null;
  cdp.on('WebAudio.contextCreated', ({ context }) => { if (context.contextType === 'realtime') id = context.contextId; }); await cdp.send('WebAudio.enable');
  await page.addInitScript((rate) => {
    const Real = window.AudioContext, connect = AudioNode.prototype.connect; HTMLMediaElement.prototype.play = () => Promise.reject(new Error('silent')); if (window.speechSynthesis) window.speechSynthesis.speak = () => undefined;
    window.AudioContext = class extends Real { constructor(o) { super(rate ? { sampleRate: rate } : o); window.theCtx = this; this.mute = this.createGain(); this.mute.gain.value = 0; connect.call(this.mute, this.destination); } }; window.webkitAudioContext = window.AudioContext;
    AudioNode.prototype.connect = function (to, ...more) { if (!(to instanceof AudioDestinationNode) || this.context instanceof OfflineAudioContext) return connect.call(this, to, ...more); if (!this.context.mute) throw new Error('not silent'); return connect.call(this, this.context.mute, ...more); };
  }, +rate);
  await begin(page, site.url, { echo }); const tap = await tapper(page);
  for (const tapping of [false, true]) {
    const a = await breaks(page), loads = [], end = Date.now() + 500 * +seconds; while (Date.now() < end) { if (tapping) await tap(); await page.waitForTimeout(tapping ? 200 : 50); try { loads.push((await cdp.send('WebAudio.getRealtimeData', { contextId: id })).realtimeData.renderCapacity); } catch { /* not yet */ } }
    const b = await breaks(page); loads.sort((x, y) => x - y); console.log(`${echo} echo at ${b.rate}, ${tapping ? 'tapping' : 'at rest'}: ${b.breaks - a.breaks} breaks; of its time the sound needs usually ${(100 * loads[loads.length >> 1]).toFixed(1)}, at most ${(100 * loads.at(-1)).toFixed(0)} %`);
  }
} finally { await browser.close(); site.close(); }
