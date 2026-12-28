// BREATH. Every tone is a multiple of one deep F, so no two stand nearer than 43 Hz and nothing grinds; only pairs made on
// purpose drift. The low tone, the oldest light, is C (3 x F). Andromeda, a little deeper, is F (2 x F). Before the crossing the
// chord is F C G. The missing note is A (5 and 10 x F); until then even overtones that are an A are left out.
const { exp, min, max, sqrt } = Math, F = 43.6535, KEY = { 1: 1, 3: 1, 9: 0.8, 15: 0.3, 27: 0.25 }; // how strong an overtone may be, by the odd part of its number
// Shapes: how fast the overtones fall off, a floor, then hills as a body of wood or a throat has them: Hz, width, height
const SHAPE = {
  bow: [0.7, 0.3, 130, 0.6, 1, 270, 0.5, 0.9, 480, 0.5, 0.8, 1100, 0.5, 0.35, 2300, 0.4, 0.12],
  horn: [0.5, 0.25, 150, 0.55, 1, 480, 0.6, 0.5, 1100, 0.5, 0.2], choir: [1.2, 0.15, 420, 0.7, 1, 850, 0.4, 0.5, 2600, 0.3, 0.12], pure: [2.6, 1],
};
const shape = ([fall, a, ...hills], n, f) => { for (let i = 0; i < hills.length; i += 3) a += hills[i + 2] * exp(-((Math.log2(f / hills[i]) / hills[i + 1]) ** 2)); return a * n ** -fall; };
// The bed: group, tone (x F), shape, level dB, place, one breath in seconds, its depth, joins when so much is bought
const BED = [
  ['low', 3, 'bow', -32.2, 0, 67.3, 0.12, 0], ['and', 2, 'bow', -33.7, -0.25, 53.9, 0.15, 0],
  ['t5', 9, 'choir', -40.2, 0.3, 37.3, 0.45, 0], ['t5', 6, 'bow', -41.8, -0.35, 47.1, 0.5, 0.2],
  ['t5', 12, 'choir', -43.2, -0.5, 29.7, 0.6, 0.5], ['t5', 18, 'pure', -48.2, 0.55, 23.9, 0.8, 0.8],
  ['t6', 4, 'bow', -36.2, 0.35, 43.7, 0.3, 0], ['t6', 8, 'choir', -38.7, -0.4, 34.1, 0.4, 0], ['t6', 12, 'choir', -42.2, 0.5, 26.9, 0.6, 0],
  ['t6', 6, 'bow', -39.7, 0.15, 58.7, 0.5, 0.12], ['t6', 1, 'pure', -36.7, 0, 61.3, 0.5, 0.3], ['t6', 9, 'bow', -41.2, -0.55, 41.3, 0.6, 0.55],
  ['t6', 16, 'bow', -43.7, -0.2, 31.9, 0.7, 0.7], ['t6', 24, 'pure', -50.7, 0.6, 22.3, 0.8, 0.85],
  ['a', 5, 'bow', -38.2, -0.15, 49.3, 0.3, 0], ['a', 10, 'choir', -43.2, 0.25, 39.1, 0.45, 0],
];
// One string for each galaxy, its own for good: tone, shape, level dB, seconds to fade, a second tone that blooms after the
// touch, how much of it, its place when it answers
const TAP = {
  andromeda: [2, 'bow', -23, 2.4, 8, 0.65, -0.4], ours: [3, 'horn', -23.8, 2.2, 9, 0.3, 0.05], triangulum: [4, 'horn', -23.2, 2, 12, 0.2, 0.5],
  'large-cloud': [6, 'bow', -25.8, 1.8, 9, 0.3, 0.2], 'small-cloud': [8, 'choir', -23.2, 1.7, 12, 0.25, 0.3], m32: [9, 'bow', -24.6, 1.3, 18, 0.2, -0.3],
  'ngc-185': [12, 'choir', -25.2, 1.5, 18, 0.2, -0.6], fornax: [16, 'pure', -26, 1.6, 24, 0.2, 0.4], 'ngc-147': [18, 'choir', -24.6, 1.5, 12, 0.3, -0.7],
  antlia: [48, 'pure', -41, 2.4, 32, 0.4, 0.15], 'cas-ii': [24, 'choir', -33.3, 1.3, 16, 0.3, -0.45], 'and-ix': [32, 'choir', -36, 1.3, 24, 0.2, -0.25],
  'and-xxii': [36, 'pure', -38, 1.5, 18, 0.2, -0.1], small: [24, 'pure', -33.5, 1.2, 36, 0.9, 0], far: [20, 'pure', -33, 2.2, 10, 0.4, 0],
  dark: [6, 'gas', -22.5, 1.1, 6, 0.4, 0],
};
const create = (ctx, out) => {
  const { currentTime: now, sampleRate: rate } = ctx;
  const calm = (n, to) => { n.frequency.automationRate = n.detune.automationRate = 'k-rate'; n.connect(to); return n; }; // spares a phone much work
  const gain = (v, ...to) => { const g = ctx.createGain(); g.gain.value = v; to.forEach((t) => g.connect(t)); return g; };
  const filter = (type, f, q, to) => { const b = calm(ctx.createBiquadFilter(), to); b.Q.automationRate = 'k-rate'; b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const place = (p, to) => { const s = ctx.createStereoPanner(); s.pan.value = p; s.connect(to); return s; };
  const osc = (f, w, t, to) => { const o = calm(ctx.createOscillator(), to); o.frequency.value = f; if (w) o.setPeriodicWave(w); o.start(t); return o; };
  let seed = 604; const dice = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2147483648 - 1; };
  const waves = {}, wave = (kind, h) => waves[kind + h] ??= (() => {
    const re = new Float32Array(40), im = new Float32Array(40), part = [];
    for (let n = 1; n < 40 && n * h * F < 5200; n++) { let odd = n * h; while (odd % 2 === 0) odd /= 2; part[n] = shape(SHAPE[kind], n, n * h * F) * (odd === 5 && h % 5 === 0 ? 1 : KEY[odd] ?? 0); }
    const all = sqrt(part.reduce((s, a) => s + a * a, 0) / 2);
    part.forEach((a, n) => { re[n] = a / all * Math.cos(n * n * 1.6); im[n] = a / all * Math.sin(n * n * 1.6); });
    return ctx.createPeriodicWave(re, im, { disableNormalization: true });
  })();
  // A level that can be caught in the middle of any move, in every browser: straight lines only, and it remembers them
  const track = (v, ...params) => {
    let q = [[0, v]]; params.forEach((p) => p.setValueAtTime(v, 0));
    const at = (t) => { let i = q.length - 1; while (i && q[i][0] > t) i--; const a = q[i], b = q[i + 1]; return !b || t <= a[0] ? a[1] : a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); };
    const me = {
      at, move: (a, b, v) => me.to(a, q[q.length - 1][1]).to(b, v),
      to(t, v) { q.push([t, v]); params.forEach((p) => p.linearRampToValueAtTime(v, t)); return me; },
      cut(t) { const v = at(t); q = q.filter((x) => x[0] < t).slice(-1); params.forEach((p) => p.cancelScheduledValues(t)); return me.to(t, v); },
    };
    return me;
  };
  const moves = [], plan = (v, ...params) => { const p = track(v, ...params); moves.push(p); return p; };

  // Two filters that the crossing closes on one high tone, like an eye
  const master = gain(0), loud = plan(0, master.gain);
  const lp = filter('lowpass', 1397, -3, master), hp = filter('highpass', 1397, -3, lp), above = plan(4500, lp.detune), below = plan(-7000, hp.detune);
  // The room: large and nearly dark, its high tones fade first. Made at one rate (Q) and laid onto the device's own, or each
  // device would have other tones loud and soft
  const room = ctx.createConvolver(), Q = 44100, len = 5.5 * Q, ir = ctx.createBuffer(2, Math.round(5.5 * rate), rate);
  for (let c = 0; c < 2; c++) {
    const d = new Float32Array(len + 1), to = ir.getChannelData(c); let a = 0, b = 0, m = 0;
    for (let i = 0; i < len; i++) {
      const t = i / Q, k = 0.05 + 0.4 * exp(-t * 1.3);
      a += k * (dice() - a); b += k * (a - b); m += 0.012 * (b - m);
      d[i] = (b - m) * min(1, t / 0.05, (5.5 - t) / 1.5) * exp(-t * 1.2);
    }
    for (let i = 0; i < to.length; i++) { const x = i * Q / rate, n = Math.floor(x); to[i] = d[n] + (d[n + 1] - d[n]) * (x - n); }
  }
  room.buffer = ir; room.connect(hp);
  // Left and right can be drawn into one line and opened again the other way round, as seen from the other side
  const same = [], other = [], way = (to) => {
    const s = ctx.createChannelSplitter(2), m = ctx.createChannelMerger(2), into = gain(1, s); m.connect(to); into.channelCount = 2; into.channelCountMode = 'explicit';
    for (let i = 0; i < 4; i++) { const g = gain(i % 3 ? 0 : 1); s.connect(g, i >> 1); g.connect(m, 0, i & 1); (i % 3 ? other : same).push(g.gain); }
    return into;
  };
  const near = way(hp), far = way(room), straight = plan(1, ...same), crossed = plan(0, ...other);
  const side = (a, b, v) => { straight.move(a, b, (1 + v) / 2); crossed.move(a, b, (1 - v) / 2); };

  const drift = [31.3, 21.7].map((s) => { const g = gain(0.6); osc(1 / s, 0, now, g); return g; }), sway = gain(4); osc(4.6, 0, now, sway);
  const lungs = ctx.createPeriodicWave(new Float32Array(4), new Float32Array([0, 1, 0.2, 0.05]), { disableNormalization: true });
  const breathe = (s, depth, i, level, tone) => osc(1 / s, lungs, now + s * ((i * 0.618) % 1) * 0.6, gain(depth * level.value, level)).connect(gain(depth * 1100, tone.detune));
  const layers = BED.map(([group, h, kind, dB, p, s, depth, from], i) => {
    const on = gain(0, near, gain(i < 2 ? 0.17 : { bow: 0.4, choir: 0.9, pure: 1.1 }[kind], far)), have = gain(from ? 0 : 1, on), breath = gain(10 ** (dB / 20), have), tone = filter('lowpass', 650 + 115 * h, -3, breath);
    for (let k = 0; k < (h > 5 ? 2 : h > 1 ? 3 : 1); k++) { // the voice itself and one or two beside it
      const o = osc(h * F + [0, 1, -0.7][k] * (0.07 + h * 0.008), wave(kind, h), now, gain([1, 1, 0.75][k] * (k ? (i < 2 ? 0.12 : 0.28) : 1), place([p, p > 0 ? p - 0.8 : p + 0.8, -p / 2][k], tone)));
      if (i > 1) drift[k % 2].connect(o.detune); if (k && kind === 'choir') sway.connect(o.detune);
    }
    breathe(s, depth, i, breath.gain, tone); return { group, h, from, on: plan(0, on.gain), have: track(from ? 0 : 1, have.gain) };
  });
  // Air: the sound of a bow, without a tone
  const hiss = ctx.createBuffer(1, 13 * rate, rate), grains = hiss.getChannelData(0); for (let i = 0; i < grains.length; i++) grains[i] = dice();
  const noise = (t, speed, to) => { const n = ctx.createBufferSource(); n.buffer = hiss; n.loop = true; n.playbackRate.value = speed; n.connect(to); n.start(t); return n; };
  const airOn = gain(0, gain(0.3, near), far), air = gain(0.006, airOn), band = filter('bandpass', 620, 1.2, air); layers.push({ group: 't5', h: 14, from: 0, on: plan(0, airOn.gain) });
  [-0.5, 0.5].forEach((p, k) => noise(now, [1, 0.873][k], place(p, band))); breathe(33.7, 0.6, 3, air.gain, band);
  // The one thin high tone of the crossing: Andromeda's F, four octaves up
  const thread = gain(0, master, gain(0.5, far)), thin = plan(0, thread.gain); [0, 0.31].forEach((d, k) => osc(32 * F + d, 0, now, gain([1, 0.15][k], thread)));

  let mode = 't5', turn = 0; const bought = { t5: track(0), t6: track(0) };
  const there = (l) => ({ low: 1, t5: mode === 't5' ? 1 : 0.6, a: +(mode === 'beyond') })[l.group] ?? +(mode !== 't5');
  const begin = (t) => { const at = max(t, ctx.currentTime + 0.02); turn++; master.connect(out); moves.forEach((p) => p.cut(at)); return at; }; // never in the past, that would click
  const open = (a, b) => { above.move(a, b, 4500); below.move(a, b, -7000); };

  // A string that is touched again sounds on, there is never a second one beside it; and all share one loudness
  const live = {}; let still = [0, 0, 1, Infinity, Infinity]; // taps very soft from, till, how soft; softer till; the far ones without their A till
  const touch = (name, from, t, strength, pan) => {
    if (name === 'far' && t < still[4]) name = 'small';
    const [h, kind, dB, fade, h2, bloom, home] = TAP[name] ?? TAP.small, gas = kind === 'gas', dull = h * F * 1.4 + 12 * F; let v = live[name];
    if (!v || from >= v.end - 0.05) {
      const p = place(pan ?? home, master), send = gain(0.4, room), e = gain(0, p), e2 = gain(0, p), tone = filter(gas ? 'bandpass' : 'lowpass', gas ? h * F : dull, gas ? 2 : -3, e); p.connect(send);
      const a = gas ? noise(from, 1, tone) : osc(h * F + 0.2, wave(kind, h), from, tone), b = osc(h2 * F - 0.17, wave('pure', h2), from, e2), mine = { a, b, p, tone, e, e2, hits: [], end: 0, due: [] };
      b.onended = () => { [a, b, tone, e, e2, p, send].forEach((n) => n.disconnect()); if (live[name] === mine) delete live[name]; }; v = live[name] = mine;
    }
    const near = (o) => max(0, ...o.hits.map((h) => exp(-Math.abs(t - h) / 1.5))), crowd = Object.values(live).reduce((c, o) => o === v ? c : c + near(o), 0);
    const g = 10 ** (dB / 20) * strength * (t > still[0] && t < still[1] ? still[2] : t < still[3] ? 0.53 : 1) / sqrt((1 + 0.35 * crowd + 0.05 * crowd * crowd) * (1 + 2.2 * near(v)));
    v.hits = [...v.hits.filter((h) => h > from - 3 && Math.abs(h - t) > 0.3), t];
    v.due = [...v.due.filter((d) => d.t > t), { t, g, soft: gas ? 0.09 : pan === undefined ? 0.06 : 0.02 }].sort((x, y) => x.t - y.t);
    [v.e.gain, v.e2.gain, v.tone.frequency, v.tone.Q].forEach((p) => p.cancelScheduledValues(t));
    v.due.forEach(({ t, g, soft }, i) => {
      const next = v.due[i + 1]?.t ?? Infinity, top = t + 4.5 * soft, go = (p, x, at, slow) => at < next && p.setTargetAtTime(x, at, slow);
      go(v.e.gain, g, t, soft); go(v.e.gain, g * 0.5, top, 0.3); go(v.e.gain, 0, top + 0.6, fade); go(v.e2.gain, g * bloom, t + 0.05, 0.35); go(v.e2.gain, 0, t + 1.1, fade * 1.2);
      if (gas) { go(v.tone.Q, 2, t, 0.02); go(v.tone.Q, 25, t + 0.3, 0.5); } else { go(v.tone.frequency, dull * 2.5, t, soft); go(v.tone.frequency, dull, top, fade * 0.3); }
    });
    if (pan !== undefined) v.p.pan.setTargetAtTime(pan, t, 0.05);
    v.end = max(v.end, t + 1.7 + fade * 8); v.a.stop(v.end); v.b.stop(v.end);
  };

  return {
    start(from, at, seconds) {
      at = begin(at); const quiet = loud.at(at) < 0.001, s = max(1.5, seconds), b = at + (quiet ? 0.02 : s); mode = from; still = [0, 0, 1, from === 't5' ? Infinity : 0, from === 'beyond' ? 0 : Infinity];
      layers.forEach((l) => l.on.to(b, there(l))); open(at, b); side(at, b, from === 'beyond' ? -1 : 1); thin.to(b, 0); loud.to(at + s, 1);
    },
    fill(want, at, seconds) {
      for (const k of ['t5', 't6']) {
        const a = bought[k].at(at), b = want[k] ?? a; bought[k].cut(at).to(at + max(0.01, seconds), b);
        layers.filter((l) => l.group === k && l.from).forEach((l) => {
          const goal = b >= l.from ? 1 : 0; if (l.have.cut(at).at(at) === goal) return;
          const when = at + (a === b ? 0 : seconds * min(1, max(0, (l.from - a) / (b - a)))); l.have.move(when, when + 3, goal);
        });
      }
    },
    arrive(at) {
      at = begin(at); mode = 'beside'; still = [at + 8, at + 34, 0.42, at + 38, Infinity]; loud.to(at + 2, 1); open(at, at + 6); side(at + 8, at + 15, 1); thin.to(at + 2, 0);
      [...layers].sort((a, b) => b.h - a.h).forEach((l, i) => { // the highest go first
        if (l.group === 'low') l.on.to(at + 6, 1).move(at + 9, at + 15, 1.15).move(at + 34, at + 46, 1);
        else if (l.group === 'and') l.on.to(at + 5, 0).move(at + 16, at + 21.5, 1.4).move(at + 34, at + 46, 1);
        else l.on.move(at + i * 0.2, at + 4.5 + i * 0.2, 0);
      });
      layers.filter((l) => l.group[0] === 't').sort((a, b) => a.h - b.h).forEach((l, i) => l.on.move(at + 34 + i * 0.55, at + 39 + i * 0.55, there(l)));
    },
    cross(at) {
      at = begin(at); mode = 'beyond'; still = [at + 8, at + 18, 0.3, at + 40, at + 17]; loud.to(at + 2, 1); let n = 0;
      above.move(at + 4, at + 13.5, 150).move(at + 14.5, at + 21, 4500); below.move(at + 4, at + 13.5, -150).move(at + 14.5, at + 21, -7000);
      side(at + 4, at + 13.5, 0); side(at + 14.5, at + 21.5, -1); thin.move(at + 6, at + 12.5, 0.0115).to(at + 14.5, 0.0115).to(at + 20, 0);
      layers.forEach((l) => { // the deepest go first
        const deep = Math.log2(32 / l.h), a = { low: 14, and: 14.6, a: 16 }[l.group] ?? 15 + n++ * 0.2, late = l.group === 't6' || l.group === 'a';
        l.on.move(at + 9 - deep, at + 13.5 - deep * 0.4, 0).move(at + a, at + (l.group === 'a' ? 22 : a + 4.5), there(l) * (l.group === 'a' ? 0.65 : late ? 0.56 : 0.9)); l.on.move(at + 34, at + 46, there(l));
      });
    },
    tap({ at, touched, pan = 0, answers = [] }) { touch(touched, at, at, 1, pan); answers.forEach((a) => touch(a.from, at, at + a.after, 0.87)); },
    stop(at, seconds) { // when all is silent it is taken off the line and costs nothing
      at = begin(at); loud.to(at + max(0.05, seconds), 0); const mine = turn, bell = osc(1, 0, at, gain(0, out));
      bell.onended = () => { if (mine === turn) master.disconnect(); }; bell.stop(at + seconds + 1);
    },
  };
};
export const world = {
  name: 'Breath', create,
  say: 'Low strings, bowed very slowly, and voices far away, each rising and sinking in its own time, like one large, warm breath in the dark.',
};
