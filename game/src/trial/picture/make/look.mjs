// make/look.mjs — a quick picture of places, without a browser: to choose among many.

import fs from 'node:fs';
import zlib from 'node:zlib';

export const EYES = {
  phone: { at: [0, 0, 40], fov: 44, roll: 0, width: 412, height: 915 },
  wide: { at: [2.76, 3.29, 36], fov: 36, roll: 50, width: 1280, height: 800 },
};

/** points(add): calls add(x, y, z, light) for each. Light is as the square of the distance, and dies at both ends of the depth. */
export function look(eye, points, { gain = 1, scale = 0.5 } = {}) {
  const w = Math.round(eye.width * scale), h = Math.round(eye.height * scale), sum = new Float32Array(w * h), warm = new Float32Array(w * h);
  const s = Math.sin((eye.roll * Math.PI) / 180), c = Math.cos((eye.roll * Math.PI) / 180), f = h / 2 / Math.tan((eye.fov * Math.PI) / 360);
  points((x, y, z, light, heat = 0) => {
    const dx = x - eye.at[0], dy = y - eye.at[1], d = eye.at[2] - z;
    if (d < 4) return;
    // As the shell rolls it: up is (-sin, cos).
    const X = (dx * c + dy * s) * (f / d) + w / 2, Y = h / 2 - (-dx * s + dy * c) * (f / d), i = Math.floor(X - 0.5), j = Math.floor(Y - 0.5), u = X - 0.5 - i, v = Y - 0.5 - j;
    if (i < 0 || j < 0 || i >= w - 1 || j >= h - 1) return;
    const l = (light * f * f) / d / d, o = j * w + i;
    for (const [q, m] of [[o, (1 - u) * (1 - v)], [o + 1, u * (1 - v)], [o + w, (1 - u) * v], [o + w + 1, u * v]]) { sum[q] += l * m; warm[q] += l * m * heat; }
  });
  const out = Buffer.alloc(w * h * 3);
  for (let i = 0; i < w * h; i++) {
    const v = gain * sum[i], t = sum[i] ? warm[i] / sum[i] : 0, b = Math.log(1 + 30 * v) / Math.log(1 + 30 * 8), g = Math.min(1, b) ** 1.25;
    out[3 * i] = 255 * Math.min(1, g * (0.62 + 0.75 * t)); out[3 * i + 1] = 255 * Math.min(1, g * (0.78 + 0.1 * t)); out[3 * i + 2] = 255 * Math.min(1, g * (1.05 - 0.6 * t));
  }
  return { w, h, data: out };
}

export function beside(pictures, gap = 6) {
  const h = Math.max(...pictures.map((p) => p.h)), w = pictures.reduce((s, p) => s + p.w + gap, -gap), data = Buffer.alloc(w * h * 3, 60);
  let x = 0;
  for (const p of pictures) { for (let y = 0; y < p.h; y++) p.data.copy(data, (y * w + x) * 3, y * p.w * 3, (y + 1) * p.w * 3); x += p.w + gap; }
  return { w, h, data };
}

export function png(file, { w, h, data }) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) data.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  const chunk = (type, body) => { const b = Buffer.concat([Buffer.from(type), body]), n = Buffer.alloc(4), crc = Buffer.alloc(4); n.writeUInt32BE(body.length); crc.writeUInt32BE(zlib.crc32(b)); return Buffer.concat([n, b, crc]); };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 4 })), chunk('IEND', Buffer.alloc(0))]));
}
