// ONE TONE. Everything is an overtone of one tone of 27.5 Hz that never sounds itself, in whole numbers.
//  4 the oldest light (sounds 4, 8 and 16), and the dark between the galaxies
//  3 Andromeda, a fourth below it (heard most at 6)   18 M32, 36 NGC 185, 48 NGC 147, 54 Cassiopeia II, 72 Andromeda IX
//  8 ours         16 Large Cloud, 24 Small Cloud, 32 Fornax: multiples of 8         64 Antlia, alone at the edge
//  12 Triangulum  96 Andromeda XXII, a multiple of 12         27 all the small ones without a name
//  10 nobody's: the missing note, there once all are in view      20 the four far galaxies, heard only through the room
// Before the crossing every number is made of twos and threes alone: no 5.
// Each galaxy is two pipes, the second out of tune by one turn in 14 to 35 seconds. So each swells at its own pace, for
// hours, without a clock, and the whole never comes back to where it was.
const F = 27.5, LOUD = 1.33, RICH = [0, .4, .25, .16, .08, 0, .04], DEEP = [0, .2, .2, 0, .3, 0, .12, 0, .08, 0, 0, 0, .04], SOFT = [0, .4, .2, .06], THIN = [0, .88];
// number, level, seconds of one swell, second pipe, room, how far a tap lets it out, seconds it sinks back, place before and after the crossing, from which share of T6
const V = {
  dark: [4, .012, 29.3, [0, .5, .5, .3, .3, 0, .12, 0, .08], 0, .027, 1.7, 0, 0, .36],
  andromeda: [6, .035, 23.9, DEEP, 0, .038, 1.6, .15, -.4],
  ours: [8, .018, 19.7, RICH, 0, .037, 1.6, -.3, -.08],
  home: [10, .019, 33.1, SOFT, 1, 0, 1, 0, 0],
  triangulum: [12, .016, 17.3, SOFT, 1, .046, 1.5, .45, .42],
  'large-cloud': [16, .0085, 13.9, SOFT, 1, .024, 1.3, -.4, .1, 0],
  m32: [18, .0055, 14.9, THIN, 1, .062, 1.1, .3, -.3, .14],
  far: [20, .008, 26.3, SOFT, 2, .024, 1.8, 0, .1, .85],
  'small-cloud': [24, .005, 19.1, THIN, 1, .027, 1.2, -.2, .16, .07],
  fornax: [32, .005, 21.7, THIN, 1, .0195, 1, -.5, 0, .3],
  'ngc-185': [36, .0043, 16.7, THIN, 1, .02, 1, .4, -.5, .22],
  'ngc-147': [48, .0034, 27.7, THIN, 1, .0103, .9, -.1, -.2, .44],
  'cas-ii': [54, .003, 22.3, THIN, 1, .0142, .9, .5, -.55, .52],
  antlia: [64, .0025, 31.3, THIN, 1, .0148, .8, -.6, .3, .6],
  'and-ix': [72, .0021, 25.1, THIN, 1, .0085, .8, .05, -.35, .67],
  'and-xxii': [96, .0013, 34.7, THIN, 1, .0058, .8, .6, .6, .74],
  small: [27, .0016, 28.7, THIN, 1, .022, 1, 0, 0, .9],
};
const NAMES = Object.keys(V), SCENE = {
  t5: { low: .67, ours: .9, rest: 0 },
  beside: { low: .86, andromeda: .9, ours: .75, triangulum: .55, home: 0, far: 0, rest: .95 },
  beyond: { low: 1, andromeda: .82, rest: 1 },
};
const clamp = (v) => Math.min(1, Math.max(0, v)), level = (scene, n) => V[n][1] * (SCENE[scene][n] ?? SCENE[scene].rest);
const opened = (n, b) => (n === 'ours' ? .7 + .3 * b.t5 : n === 'triangulum' ? .7 + .3 * b.t6 : V[n][9] === undefined ? 1 : clamp((b.t6 - V[n][9]) / .13));

export const world = {
  name: 'Organ',
  say: 'One row of pure notes, like those hidden in a single string: every galaxy has its own, still and clear like a far organ, and a touch lets that one note come forward.',
  create(ctx, out) {
    let g = null, imp, gas, bought = { t5: 1, t6: 0 }, homeAt = Infinity, soft = [], crowd = 0, last = 0;

    // Every change is a row of soft approaches and can be cut anywhere.
    const now = (at) => Math.max(at, ctx.currentTime), go = (p, v, at, sec) => { p.cancelScheduledValues(at); p.setTargetAtTime(v, at, sec / 3); };
    const follow = (p, at, pts) => {
      p.cancelScheduledValues(at); let was = NaN; const H = .4, end = pts[pts.length - 1][0];
      const curve = (t) => { let i = 0; while (i < pts.length - 1 && pts[i + 1][0] <= t) i++; const a = pts[i], b = pts[i + 1]; if (!b || t <= a[0]) return a[1]; const x = (t - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * x * x * (3 - 2 * x); };
      for (let t = 0; t <= end; t += H) { const v = curve(t + H); if (v !== was) p.setTargetAtTime(v, at + t, t < 2 ? .7 : .3); was = v; }
    };

    const build = (at) => {
      const src = [], R = ctx.sampleRate, Q = 44100, gain = (v, ...to) => { const n = ctx.createGain(); n.gain.value = v; to.forEach((t) => n.connect(t)); return n; };
      const osc = (hz, parts, turn, ...to) => { const o = ctx.createOscillator(); o.frequency.value = hz; o.setPeriodicWave(ctx.createPeriodicWave(Float32Array.from(parts, (a) => a * Math.sin(turn)), Float32Array.from(parts, (a) => a * Math.cos(turn)), { disableNormalization: true })); src.push(o); to.forEach((t) => o.connect(t)); return o; };
      let seed = 1947; const noise = () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1;
      const all = gain(0, out), hush = gain(1, all), room = ctx.createConvolver();

      // the room: six seconds, getting darker, stronger in the middle than at the sides, so mono loses nothing.
      // Made at one rate and laid onto the device's own, or each device would have other tones loud and soft.
      if (!imp) {
        const l = new Float32Array(6 * Q + 1), r = l.slice(); let m = 0, s = 0;
        for (let i = 0; i < 6 * Q; i++) { const t = i / Q, k = .04 + .3 * Math.exp(-t / 1.1), e = Math.min(1, t / .09) * Math.exp(-t / 1.25) * clamp((6 - t) * 2); m += k * (noise() - m); s += k * (noise() - s); l[i] = e * (m + .6 * s); r[i] = e * (m - .6 * s); }
        imp = ctx.createBuffer(2, 6 * R, R); [l, r].forEach((c, j) => { const d = imp.getChannelData(j); for (let i = 0; i < d.length; i++) { const x = i * Q / R, n = Math.floor(x); d[i] = c[n] + (c[n + 1] - c[n]) * (x - n); } });
      }
      room.buffer = imp; room.connect(gain(.8, hush));
      const near = gain(1, hush, gain(.22, room)), wide = gain(.8, hush, gain(.6, room)), buses = [near, wide, room];

      // the low tone, the same in the whole game: three pipes, whose overtones pass each other at paces of their own
      const low = gain(0, hush, gain(.1, room));
      osc(4 * F, [0, .014, .021, 0, .0035], 0, low); osc(4 * F + .0262, [0, .003, .0035, 0, .0012], 2, low); osc(4 * F - .0166, [0, .002, .0025, 0, .001], 4, low);

      const v = {};
      NAMES.forEach((n, i) => {
        const [k, , turn, parts, bus, , , place] = V[n], pan = ctx.createStereoPanner(); pan.pan.value = place; pan.connect(buses[bus]);
        const fill = V[n][9] === undefined && n !== 'ours' && n !== 'triangulum' ? null : gain(opened(n, bought), pan), scene = gain(0, fill ?? pan), hit = gain(0, pan), color = gain(0, pan);
        v[n] = { pan: pan.pan, fill: fill?.gain, scene: scene.gain, hit: hit.gain, color: color.gain, tune: osc(k * F, [0, 1, .06], 0, scene, hit).detune }; osc((k * F + 1 / turn) / (parts === DEEP ? 2 : 1), parts, i * 2.4, scene, color);
      });

      // the dark: torn gas is noise, drawn together until it is a tone
      if (!gas) { gas = ctx.createBuffer(1, 11 * Q, Q); const d = gas.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = noise(); }
      const blow = ctx.createBufferSource(), band = ctx.createBiquadFilter(), puff = gain(0, wide); blow.buffer = gas; blow.loop = true; blow.playbackRate.value = .47; src.push(blow);
      band.type = 'bandpass'; band.frequency.value = 16 * F; band.Q.value = 30; blow.connect(band); band.connect(puff);

      // the line of light: Andromeda's tone, three and four octaves up
      const line = [24, 48].map((k) => { const n = gain(0, wide); osc(k * F, [0, 1], 0, n); osc(k * F + .19, [0, .25], 1, n); return n.gain; });
      src.forEach((o) => o.start(at));
      return { src, all: all.gain, hush: hush.gain, low: low.gain, v, q: band.Q, puff: puff.gain, line };
    };

    const api = {
      start(from, at, seconds) {
        at = now(at); const fresh = !g, sec = fresh ? .1 : Math.max(2, seconds); g ??= build(at);
        for (const n of NAMES) { const v = g.v[n]; go(v.scene, level(from, n), at, sec); go(v.tune, 0, at, sec); go(v.pan, V[n][from === 'beyond' ? 8 : 7], at, sec); }
        go(g.low, SCENE[from].low, at, sec); g.line.forEach((p) => go(p, 0, at, sec)); go(g.hush, 1, at, sec);
        homeAt = from === 'beyond' ? at : Infinity; soft = []; go(g.all, LOUD, at, fresh ? Math.max(.2, seconds) : 2);
      },
      fill(b, at, seconds) {
        const old = bought; bought = { ...old, ...b }; if (!g) return; at = now(at);
        for (const n of NAMES) {
          const p = g.v[n].fill; if (!p) continue; if (seconds < 2) { go(p, opened(n, bought), at, 1.8); continue; }
          follow(p, at, Array.from({ length: 25 }, (_, i) => { const x = i / 24; return [x * seconds, opened(n, { t5: old.t5 + (bought.t5 - old.t5) * x, t6: old.t6 + (bought.t6 - old.t6) * x })]; }));
        }
      },
      arrive(at) {
        if (!g) api.start('t5', at, 2); at = now(at); homeAt = Infinity; soft = [[at + 8, at + 36, .42]]; const S = SCENE.t5.low;
        NAMES.forEach((n, i) => {
          const v = g.v[n], s = level('t5', n), e = level('beside', n), wait = 34 + i * .45;
          follow(v.scene, at, n === 'andromeda' ? [[0, 0], [15.6, 0], [21.6, .84 * e], [34, .84 * e], [44, e]] : [[0, s], [1, s], [8.4, 0], [wait, 0], [Math.min(46, wait + 7), e]]);
          go(v.pan, V[n][7], at + 9, 1); go(v.tune, 0, at, 2);
        });
        // The second tone comes in a hair too deep and swells against its own place, slowly, until both stand still.
        const cents = 1200 * Math.log2(1 - .2 / (6 * F)); follow(g.v.andromeda.tune, at, [[0, 0], [9, 0], [13, cents], [19, cents], [28, 0]]);
        follow(g.low, at, [[0, S], [8, S], [16, .8], [34, .8], [46, SCENE.beside.low]]); g.line.forEach((p) => go(p, 0, at, 2)); go(g.hush, 1, at, 2); go(g.all, LOUD, at, 2);
      },
      cross(at) {
        if (!g) api.start('beside', at, 2); at = now(at); homeAt = at + 17; soft = [[at + 4, at + 41, .6], [at + 8, at + 18, .3]]; const S = SCENE.beside.low;
        // The row closes from below to one thin tone and opens again from below, now with the missing note.
        const way = { dark: [2, 9, 16, 21], andromeda: [5, 13.4, 14.6, 20], ours: [3, 9, 15, 21], triangulum: [3.5, 10.5, 16.5, 21.5], home: [0, 1, 16.5, 22.4], far: [0, 1, 20, 24] };
        NAMES.forEach((n, i) => {
          const [a, b, c, d] = way[n] ?? [3 + i * .3, 8 + i * .28, 17 + i * .2, 21.5 + i * .16], s = level('beside', n), e = level('beyond', n), v = g.v[n];
          follow(v.scene, at, n === 'ours' ? [[0, s], [a, s], [b, 0], [12.8, 0], [15, .12 * e], [d, e]] : [[0, s], [a, s], [b, 0], [c, 0], [d, e]]);
          go(v.pan, V[n][8], at + 12.8, 1.2); go(v.tune, 0, at, 2);
        });
        follow(g.low, at, [[0, S], [3, S], [12, .02], [13.6, .02], [19, .9], [24, SCENE.beyond.low]]);
        follow(g.line[0], at, [[0, 0], [5, 0], [10.5, .009], [13.6, 0]]); follow(g.line[1], at, [[0, 0], [5.5, 0], [11.6, .006], [14.8, .006], [19.5, 0]]);
        follow(g.hush, at, [[0, 1], [20, 1], [22.6, .74], [40.6, .74], [50, 1]]); go(g.all, LOUD, at, 2);
      },
      tap({ at, touched, pan = 0, answers = [] }) {
        if (!g) return; at = now(at);
        crowd = crowd * Math.exp(-Math.max(0, at - last) / 1.3) + 1; last = at; const share = Math.max(.5, crowd ** -.27);
        // A tap makes nothing new: the pipe that sounds anyway is let out, so quick taps never pile up. The second pipe hardly moves: every tap sounds the same.
        const sound = (name, t, much, rise, place) => {
          const n = name === 'far' && t < homeAt ? 'antlia' : name, v = g.v[n]; if (!v) return;
          const peak = V[n][5] * much * Math.min(1, ...soft.map(([a, b, held]) => (t > a && t < b ? held : 1))), long = V[n][6], swell = (p, high, up, hold, down) => { p.setTargetAtTime(high, t, up); p.setTargetAtTime(0, t + hold, down); };
          if (place !== undefined) v.pan.setTargetAtTime(place * .7, t, .05);
          swell(v.hit, peak, rise, rise * 4, long); swell(v.color, peak * .1 / Math.max(...V[n][3]), rise, rise * 3, long * .4);
          if (n === 'dark') { g.q.setTargetAtTime(1.2, t, .02); g.q.setTargetAtTime(40, t + .12, .45); swell(g.puff, .055 * much, .08, .9, .9); }
        };
        sound(touched, at, share, .035, pan); answers.forEach((a) => sound(a.from, at + a.after, share * .85, .09));
      },
      stop(at, seconds) {
        if (!g) return; at = now(at); const was = g; g = null; homeAt = Infinity; seconds = Math.max(.2, seconds);
        go(was.all, 0, at, seconds * .6); was.src.forEach((o) => o.stop(at + seconds * 1.8 + .3));
      },
    };
    return api;
  },
};
