// GLASS. Rubbed glasses and bells nobody strikes, above one warm low tone (C, 132 Hz). Every tone is a pure ratio of F, C, G, D.
// The middle note is A: before the crossing it is nowhere, not even as an overtone. Per note: Hz, and which multiples of Hz / first
// sound. (The overtones of real glass fit nothing; these are ground to fit the chord.)
const NOTE = { F: [352, 4, 9, 18], C: [264, 9, 20, 40], G: [396, 3, 8, 12], D: [1760 / 3, 5, 12, 24], A: [440, 5, 12, 24] };
const table = (s) => s.trim().split('\n').map((r) => r.trim().split(' ').map((x) => (isNaN(x) ? x : +x)));

// The bed: group, kind, note, octave, loudness, side, seconds a round, begins at, joins from and to (share of its tier bought)
const BED = table(`
  deep low C .5 .052 0 47 .2
  other low F .25 .041 0 59 .1
  home glass C 1 .018 .2 41 .5
  t6 glass F 1 .018 -.45 53 .9
  line sky F 4 .0032 -.1 83 .3
  t5 glass C 2 .017 .5 37 .05
  t5 sky G 4 .0024 -.7 71 .4 .05 .25
  t5 glass G 2 .011 -.6 43 .55 .25 .5
  t5 light C 4 .016 .6 31 .8 .5 .7
  t5 light G 4 .01 -.4 41 .45 .75 1
  t6 light F 2 .019 -.7 29 .7 0 .12
  t6 glass D 1 .015 .65 47 .4 .1 .24
  t6 light D 2 .013 .75 37 .25 .2 .34
  t6 light F 4 .011 -.55 43 .6 .3 .44
  t6 glass F 2 .013 .35 61 .15 .4 .54
  t6 light G 2 .017 .3 34 .1 .5 .64
  t6 sky C 8 .0016 .8 97 .2 .6 .74
  t6 light C 8 .0065 -.85 53 .35 .7 .82
  t6 light D 4 .0055 .9 59 .75 .78 .9
  t6 light C 4 .015 -.2 39 .9 .86 1
  note stay A 1 .016 .3 67 .65`);
const KIND = { low: [.45, .5, .85, .18], glass: [.2, .36, .12, .6], stay: [.4, .5, .65, .6], sky: [.4, .5, .45], light: [.055, .2, 0] }; // up, down, rest, a second tone
const T6 = { deep: 1, other: 1, home: 1, t5: .85, t6: 1, line: 1 }, STAND = { t5: { deep: .7, t5: 1 }, beside: { ...T6, deep: .86, other: .86 }, beyond: { ...T6, note: 1 } };

// Each galaxy's own glass, for good: note, octave, loudness, seconds up, ring, side, overtone, beat in Hz (the dark's two tones draw together)
const GALAXY = Object.fromEntries(table(`
  andromeda F .5 .106 .05 1.5 -.5 .12 .35
  triangulum G 1 .064 .04 1.2 .6 .24 .5
  ours C 1 .09 .045 1.3 .1 .24 0
  large-cloud C 2 .049 .035 1 .2 .2 0
  small-cloud F 2 .042 .04 .8 .3 .2 .9
  m32 G 2 .043 .03 .55 -.45 .3 0
  ngc-185 D 1 .045 .06 .8 -.65 .12 0
  ngc-147 D 2 .018 .12 .8 -.75 .08 1.1
  fornax C 4 .02 .06 .7 -.15 .14 0
  antlia F 1 .073 .22 1.2 .35 .1 .8
  and-xxii G 4 .0113 .05 .5 .7 .08 0
  and-ix C 8 .011 .07 .45 -.3 .05 0
  cas-ii D 4 .01 .05 .4 -.8 .05 0
  small F 4 .014 .035 .6 0 .12 0
  far A 2 .028 .09 1.2 .1 .1 .4
  dark C .5 .125 .4 1.1 0 .06 -2`).map(([name, ...rest]) => [name, rest]));
const { min, max, exp, sin, cos, abs } = Math, clamp = (x) => min(1, max(0, x)), soft = (x) => x * x * (3 - 2 * x);

export const world = {
  name: 'Glass',
  say: 'Rubbed glasses and small bells that nobody strikes, far overhead, with one warm low tone beneath them: clear, airy, and still in between.',
  create(ctx, out) {
    const rate = ctx.sampleRate, soon = (at) => max(at, ctx.currentTime + .01), kept = {}, keep = (key, make) => (kept[key] ??= make());
    const gain = (v, ...to) => { const g = ctx.createGain(); g.gain.value = v; to.forEach((n) => g.connect(n)); return g; };
    const calm = (n, hz, to) => { n.frequency.automationRate = n.detune.automationRate = 'k-rate'; n.frequency.value = hz; if (to) n.connect(to); return n; };
    const filter = (type, hz, q, to) => { const f = calm(ctx.createBiquadFilter(), hz, to); f.type = type; f.Q.value = q; return f; };
    const osc = (w, hz, to, t) => { const o = calm(ctx.createOscillator(), hz, to); if (w) o.setPeriodicWave(w); o.start(t); return o; };
    const aside = (x, to) => { const p = ctx.createStereoPanner(); p.pan.value = x; p.connect(to); return p; };
    const wave = (re, im) => ctx.createPeriodicWave(re, im, { disableNormalization: true });
    const tones = (parts) => keep(parts.join(), () => { const im = new Float32Array(41); for (const [k, v] of parts) im[k] = v; return wave(new Float32Array(41), im); });
    // One slow round as a wave, and its mean. Waves are slow to make: each is kept.
    const round = (id, up, down, rest, begin) => keep(id, () => {
      const re = new Float32Array(40), im = new Float32Array(40); let mean = 0;
      for (let u = 0; u < 1; u += 1 / 256) {
        const y = (rest + (1 - rest) * (u < up ? soft(u / up) : soft(clamp(1 - (u - up) / down)) ** 1.5)) / 256; mean += y;
        for (let k = 1; k < 40; k++) { const w = 2 * Math.PI * k * (u + begin); re[k] += 2 * y * cos(w); im[k] += 2 * y * sin(w); }
      }
      return [mean, wave(re, im)];
    });

    // A level that knows its course, so that any call can break it off without a jump. params: [param, at 0, at 1]. Then
    // go(t, [after, value], ...): softly to each value in turn; without a value it stays until then.
    const level = (first, ...params) => {
      let way = [[0, first]]; const real = ([, a, b], v) => a + (b - a) * v; params.forEach((p) => p[0].setValueAtTime(real(p, first), 0));
      const add = (t, v) => { way.push([t, v]); params.forEach((p) => p[0].linearRampToValueAtTime(real(p, v), t)); };
      return (t, ...steps) => {
        const after = way.find((w) => w[0] >= t); way = way.filter((w) => w[0] < t).slice(-60); const [t0, v0] = way.at(-1) ?? after;
        let a = t, v = after && t > t0 ? v0 + (after[1] - v0) * (t - t0) / (after[0] - t0) : v0; params.forEach((p) => p[0].cancelScheduledValues(t)); add(t, v);
        for (const [s, to = v] of steps) { const b = max(t + s, a + .01); for (let k = 1; k < 9; k++) add(a + (b - a) * k / 8, v + (to - v) * soft(k / 8)); a = b; v = to; }
      };
    };

    // The room, an echo that darkens, without deep tones. Made at one rate (Q) and laid onto the device's own, so that it is the same everywhere. And air, the breath of a finger on glass.
    const room = ctx.createConvolver(), echo = ctx.createBuffer(2, rate * 4.5, rate), air = ctx.createBuffer(1, rate * 7, rate); let seed = 604;
    const chance = () => (seed = seed * 16807 % 2147483647) / 1073741823.5 - 1;
    const Q = 44100; for (const side of [0, 1]) { let y = 0, z = 0; const e = new Float32Array(Q * 4.5 + 1); e.forEach((_, i) => { if (i === Q * 4.5) return; const t = i / Q; y += (chance() - y) * (.5 * exp(-t * .7) + .06); z += (y - z) * .04; e[i] = (y - z) * exp(-t * 1.1) * soft(clamp(t / .06)) * soft(clamp((4.5 - t) / 2.5)); }); echo.getChannelData(side).forEach((_, i, d) => { const x = i * Q / rate, n = Math.floor(x); d[i] = e[n] + (e[n + 1] - e[n]) * (x - n); }); }
    air.getChannelData(0).forEach((_, i, e) => { e[i] = chance(); }); room.buffer = echo; room.connect(gain(.9, out));

    let bed = null, told = null, known = Infinity; // known: when the A may be heard
    const share = (l) => (l.to ? clamp((told[l.group] - l.from) / (l.to - l.from)) : 1);
    const grow = (t) => {
      const all = [], sides = [], run = (...a) => { const o = osc(...a, t); all.push(o); return o; };
      const end = gain(0, out, gain(.55, room)), low = filter('lowpass', 1900, -3, end), mix = filter('highpass', 1050, -3, low);
      // Left and right are as one stands: exchanged before the crossing, alike in the middle of it.
      const drift = run(null, 1 / 113, null), finger = ctx.createBufferSource(); finger.buffer = air; finger.loop = true; finger.start(t); all.push(finger);
      const layers = BED.map(([group, kind, note, octave, loud, side, secs, begin, from, to], i) => {
        const course = gain(0, mix), part = gain(0, course), [f, a, b, c] = NOTE[note], hz = f * octave, [up, down, rest, second] = KIND[kind], [mean, w] = round(i, up, down, rest, begin), breath = gain(mean, part);
        drift.connect(gain((i % 2 ? .2 : -.2) / secs, run(w, 1 / secs, breath.gain).frequency)); // so they never fall into step
        const bell = kind === 'light', simple = kind === 'sky' ? [1] : kind !== 'low' ? [1, .09] : i ? [1, .85, .2, .4, 0, .03] : [1, .5, .08, .09]; // the low F leaves out its fifth multiple, the A
        const tune = tones(bell ? [[a, 1], [b, .16], [c, .02]] : simple.map((v, k) => [k + 1, v]));
        const put = (v, x, off) => { const p = aside(-x, breath); p.pan.automationRate = 'k-rate'; sides.push([p.pan, -x, x]); run(tune, (hz + off) / (bell ? a : 1), gain(v * loud, p)); };
        put(1, side, 0); if (second) put(second, -side, .09 + i % 5 * .04);
        if (kind === 'glass') finger.connect(filter('bandpass', hz * b / a, 9, gain(loud * .22, breath)));
        return { group, i, from, to, course: level(0, [course.gain, 0, 1]), part: level(0, [part.gain, 0, 1]) };
      });
      return { all, layers, end, outer: level(0, [end.gain, 0, 1]), open: level(1, [mix.detune, 0, -6900], [low.detune, 0, 3800]), turn: level(0, ...sides) };
    };

    // What sounds of a galaxy: [wave, loudness, ring, Hz beside]. Touched, its overtone dies first; an answer is one wave.
    const sound = (name, answer) => keep(name + answer, () => {
      const [note, octave, , , ring, , over, beat] = GALAXY[name], [f, a, b, c] = NOTE[note], body = [[a, 1], [2 * a, octave < 1 ? .5 : f * octave < 300 ? .25 : .06]];
      const shine = (v) => (octave < 1 ? [[c, v]] : [[b, v], [c, v * .12]]); // the lowest leave one out: it would rub
      if (answer) return [[tones([...body, ...shine(over * .6)]), beat ? 1.15 : 1, ring, 0]];
      return [[tones(body), beat ? .7 : 1, ring, min(beat, 0)], [tones(shine(over)), 1, ring * .32, 0], ...(beat ? [[tones(body), .4, ring, abs(beat)]] : [])];
    });
    for (const name in GALAXY) [true, false].forEach((a) => sound(name, a));

    const voices = new Set(), tail = gain(.6, room), stage = gain(1, out, tail), hands = gain(1, out, tail), hand = level(1, [hands.gain, 0, 1]);
    // One glass touched with felt: four to eight nodes, given back when silent. All that rings shares one loudness.
    const touch = (name, t, strength, { pan, answer = false, led } = {}) => {
      const who = name === 'far' && t < known ? 'antlia' : GALAXY[name] ? name : 'small', [note, octave, loud, quick, ring, side, , beat] = GALAXY[who], [f, a] = NOTE[note], up = led ?? quick;
      const own = [...voices].filter((v) => v.name === name); if (answer && own.some((v) => abs(v.t - t) < .6)) return;
      let sum = 0; for (const v of voices) if (v.t <= t) sum += (v.now * exp((v.t - t) / v.ring)) ** 2;
      const now = strength * loud / Math.sqrt(1 + sum / .003), hold = gain(now, aside(pan ?? side, led ? stage : hands)), hz = f * octave + .5; // or it could cancel the bed
      const all = sound(who, answer).map(([w, v, len, off]) => {
        const g = gain(0, hold), o = osc(w, (hz + off) / a, g, t), fade = t + up + len * 4; if (beat < 0) o.frequency.setTargetAtTime(hz / a, t + .2, .45);
        g.gain.setValueAtTime(0, t); for (let k = 1; k < 9; k++) g.gain.linearRampToValueAtTime(v * soft(k / 8), t + up * k / 8);
        g.gain.setTargetAtTime(0, t + up, len); g.gain.setTargetAtTime(0, fade, .09); o.stop(fade + .8); return [o, fade];
      });
      const me = { name, t, now, ring, led, damp(s) { hold.gain.setTargetAtTime(0, s, .09); all.forEach(([o, fade]) => o.stop(min(s, fade) + .8)); } };
      own.forEach((v) => (v.t <= t ? v.damp(t) : me.damp(v.t))); voices.add(me); all[0][0].onended = () => { hold.disconnect(); voices.delete(me); };
    };
    const begin = (t, open, from, ...steps) => { known = from; voices.forEach((v) => v.led && v.t > t && v.damp(t)); hand(t, [.3, 1], ...steps); bed.outer(t, [open, 1]); };

    const start = (from, at, seconds) => {
      const t = soon(at), fresh = !bed, s = fresh ? 0 : max(seconds, 1.5), there = +(from === 'beyond'); told ??= { t5: 1, t6: there }; bed ??= grow(t); begin(t, max(seconds, .05), there ? 0 : Infinity);
      for (const l of bed.layers) { l.course(t, [s, STAND[from][l.group] ?? 0]); if (fresh) l.part(t, [0, share(l)]); }
      bed.open(t, [s, 1]); bed.turn(t, [s, there]);
    };
    return {
      start,
      fill(now, at, seconds) {
        const was = told ?? { t5: 1, t6: 0 }, t = soon(at); told = { ...was, ...now };
        for (const l of bed?.layers ?? []) if (l.to) {
          const old = was[l.group], way = told[l.group] - old, [a, b] = [l.from, l.to].map((x) => (way ? clamp((x - old) / way) * seconds : 0)).sort((x, y) => x - y);
          l.part(t, [a], [max(b, a + 1.5), share(l)]);
        }
      },
      // To 8 all but the low tone goes. From 16 a deeper one is with it. 34 to 46 T6 opens.
      arrive(at) {
        const t = soon(at); if (!bed) start('t5', at, 2); begin(t, 2, Infinity, [5], [8, .35], [34], [40, 1]);
        for (const { group, i, course } of bed.layers) {
          const to = STAND.beside[group] ?? 0, n = i % 7, s = 34 + i * .38, way = { deep: [[3], [12, .67], [34], [46, to]], other: [[7, 0], [16.2], [22, .63], [34], [46, to]] };
          course(t, ...(way[group] ?? [[.4 + n * .55], [3.2 + n * .65, 0], [s], [s + 4, to]]));
        }
        [['andromeda', 35], ['ours', 38.4], ['m32', 43]].forEach(([name, s]) => touch(name, t + s, .5, { led: 2.2 }));
        bed.turn(t, [9], [14, 0]); bed.open(t, [6, 1]);
      },
      // 4 to 14 all closes in on one high tone in the middle, 14 to 22 it opens again. Quiet until 41.
      cross(at) {
        const t = soon(at); if (!bed) start('beside', at, 2); begin(t, 2, t + 17, [5], [8, .35], [18], [22, .8], [41], [48, 1]);
        for (const { group, i, course } of bed.layers) {
          const to = STAND.beyond[group], n = i % 6 * .6, last = [[41], [48, to]], low = [[8], [13.7, .25], [14.5], [21, .86], ...last];
          const way = { deep: low, other: low, line: [[5], [13, 22], [14.5], [21, to]], home: [[4], [9, 0], [13], [17, to * .83], ...last], note: [[4, 0], [16.5], [22.4, .8], ...last] };
          course(t, ...(way[group] ?? [[4 + n], [9 + n, 0], [14.6 + n], [19 + n, to * .71], ...last]));
        }
        touch('ours', t + 14.8, .3, { led: 1.8 });
        bed.open(t, [3.5], [13.7, 0], [14.3], [21.5, 1]); bed.turn(t, [4], [13.5, .5], [14.5], [21.5, 1]);
      },
      tap({ at, touched, pan = 0, answers = [] }) {
        const t = soon(at); touch(touched, t, 1, { pan: pan * .8 });
        for (const { from, after } of answers) touch(from, t + after, .75, { answer: true });
      },
      stop(at, seconds) {
        const t = soon(at), s = max(seconds, .05); hand(t, [s, 0]); voices.forEach((v) => (v.led || v.t > t) && v.damp(t)); if (!bed) return;
        const { all, end, outer } = bed; bed = null; outer(t, [s, 0]); all.forEach((o) => o.stop(t + s + .1)); all[0].onended = () => end.disconnect();
      },
    };
  },
};
