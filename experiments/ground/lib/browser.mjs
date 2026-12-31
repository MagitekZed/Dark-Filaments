// lib/browser.mjs: a browser without a window and without a loudspeaker, a small server for it (ports 4331 to 4336), and pictures.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spectra, dB, nameOf, hzOf } from './audio.mjs';

export const GROUND = fileURLToPath(new URL('..', import.meta.url)).replaceAll('\\', '/').replace(/\/$/, '');
const GAME = `${GROUND}/../../game/`;
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg', '.html': 'text/html', '.css': 'text/css', '.m4a': 'audio/mp4', '.wav': 'audio/wav' };

/** Serves the folder ground/ (or `root`) under /, and the owner's two pieces from the game wherever somebody asks for them. */
export async function serve(root = GROUND) {
  const received = [];
  const server = http.createServer((q, r) => {
    const url = decodeURIComponent(q.url.split('?')[0]);
    if (q.method === 'POST') { const parts = []; q.on('data', (d) => parts.push(d)); q.on('end', () => { received.push(Buffer.concat(parts)); r.writeHead(200); r.end(); }); return; }
    if (url === '/') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html><title>ground</title>'); }
    const file = /\/pieces\/weightless-(space|minor)\.mp3$/.test(url) ? `${GAME}src/sound/music/${path.basename(url)}` : path.join(root, path.normalize(url));
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'cache-control': 'no-store', 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' }); r.end(fs.readFileSync(file));
  });
  for (let port = 4331; port <= 4336; port++) {
    const ok = await new Promise((done) => { server.once('error', () => done(false)); server.listen(port, '127.0.0.1', () => done(true)); });
    if (ok) return { url: `http://127.0.0.1:${port}/`, received, close: () => { server.closeAllConnections(); server.close(); } };
    server.removeAllListeners('error');
  }
  throw new Error('ports 4331 to 4336 are all taken');
}

/** Headless and muted, always. */
export async function open() {
  const { chromium } = createRequire(GAME + 'package.json')('@playwright/test');
  return chromium.launch({ headless: true, args: ['--mute-audio'] });
}

/** Spectrogram (from C1 to C9, a line at each C) over the loudness, as one png. `marks`: [{ at, text }]. */
export async function picture(page, sound, loud, file, title, marks = [], range = 75) {
  const { left, right, rate } = sound, x = left.map((v, i) => (v + right[i]) / 2), W = 1500, H = 560, seconds = x.length / rate;
  const SIZE = rate > 30000 ? 16384 : 8192, LOW = 24, HIGH = 120, hop = Math.max(256, Math.floor((x.length - SIZE) / W));
  const img = new Uint8Array(W * H).fill(0); let col = 0;
  for (const { pow } of spectra(x, SIZE, hop)) {
    if (col >= W) break;
    for (let y = 0; y < H; y++) {
      const a = (hzOf(LOW + ((HIGH - LOW) * (H - y - 1)) / H) * SIZE) / rate, b = (hzOf(LOW + ((HIGH - LOW) * (H - y)) / H) * SIZE) / rate;
      let p = 0; if (b - a < 1) { const i = Math.floor((a + b) / 2), f = (a + b) / 2 - i; p = (pow[i] ?? 0) * (1 - f) + (pow[i + 1] ?? 0) * f; } else for (let i = Math.floor(a); i < b && i < pow.length; i++) p = Math.max(p, pow[i]);
      img[y * W + col] = Math.max(0, Math.min(255, ((dB(p) + 20 + range) / range) * 255));
    }
    col++;
  }
  const s = loud.m.filter((_, i) => i % 2 === 0), at = loud.at.filter((_, i) => i % 2 === 0), st = loud.s.filter((_, i) => i % 2 === 0);
  const url = await page.evaluate(({ b64, W, H, col, s, st, at, seconds, title, LOW, HIGH, marks, foot }) => {
    const c = document.createElement('canvas'), L = 60, B = 200, T = 30; c.width = W + L + 12; c.height = T + H + 26 + B + 34; const g = c.getContext('2d');
    g.fillStyle = '#101014'; g.fillRect(0, 0, c.width, c.height);
    const raw = atob(b64), im = g.createImageData(W, H);
    for (let i = 0; i < W * H; i++) { const v = raw.charCodeAt(i) / 255; im.data[4 * i] = 255 * Math.min(1, v * v * 1.5); im.data[4 * i + 1] = 255 * v ** 2.2; im.data[4 * i + 2] = 255 * Math.min(1, 0.12 + v * 0.6) * (v > 0.02 ? 1 : 0.4); im.data[4 * i + 3] = 255; }
    g.putImageData(im, L, T); g.font = '12px sans-serif'; g.fillStyle = '#ddd'; g.fillText(title, L, 19);
    for (let m = LOW; m <= HIGH; m += 12) { const y = T + H - ((m - LOW) / (HIGH - LOW)) * H; g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(L, y, W, 1); g.fillStyle = '#aaa'; g.fillText('C' + (m / 12 - 1), 32, y + 4); }
    const per = (W * (col / W)) / seconds, step = seconds > 400 ? 60 : seconds > 120 ? 20 : 5, top = T + H + 26, Y = (v) => top + B - ((Math.max(-70, Math.min(-8, v)) + 70) / 62) * B, X = (t) => L + (t / seconds) * W;
    for (let t = 0; t <= seconds; t += step) { g.fillStyle = '#999'; g.fillText(t, X(t) - 6, T + H + 16); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(X(t), top, 1, B); }
    for (let v = -70; v <= -10; v += 10) { g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(L, Y(v), W, 1); g.fillStyle = '#aaa'; g.fillText(v, 30, Y(v) + 4); }
    const line = (a, color, w) => { g.beginPath(); a.forEach((v, i) => g[i ? 'lineTo' : 'moveTo'](X(at[i]), Y(v))); g.strokeStyle = color; g.lineWidth = w; g.stroke(); }; line(s, '#7aa2d8', 1); line(st, '#f0c070', 1.6);
    marks.forEach((m, i) => { g.fillStyle = 'rgba(255,120,120,.55)'; g.fillRect(X(m.at), T, 1, H); g.fillStyle = '#f99'; g.fillText(m.text, X(m.at) + 3, T + 12 + (i % 4) * 13); });
    g.fillStyle = '#ccc'; g.fillText(foot, L, c.height - 10); return c.toDataURL('image/png');
  }, { b64: Buffer.from(img).toString('base64'), W, H, col, s, st, at, seconds, title, LOW, HIGH, marks, foot: `Loudness in LUFS: blue 0.4 s, amber 3 s. In all ${loud.I} LUFS, range ${loud.LRA} LU, highest peak ${loud.peak} dBFS.  Above: C1 to C9.` });
  fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
}
