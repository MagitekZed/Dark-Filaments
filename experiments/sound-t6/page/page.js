// page.js: the listening page. The sound's own clock (ctx.currentTime) and the film's clock are kept together here.
// The three worlds stand in breath.js, glass.js and one-tone.js, all with the same few words: start, fill, arrive, cross, tap, stop.
import { late } from './late.js';

const $ = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)], wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const over = $('#over'), picture = $('#picture'), IDS = ['breath', 'glass', 'one-tone'];

// The five moments. from: how the sound stands before a move. rests: the second of the film from which the view stands still.
// few and all: how much is bought, for the switch. Before the crossing not everything of Tier 6 can be bought.
const PLACES = {
  t5: { few: { t5: 0.3, t6: 0 }, all: { t5: 1, t6: 0 }, text: 'One galaxy in a black sky. This is the sound of the tier before. Taps are silent here.' },
  arrival: { move: 'arrive', from: 't5', next: 'beside', rests: 48, few: { t5: 0.3, t6: 0 }, all: { t5: 1, t6: 0 }, text: 'The view draws back into the dark, and Andromeda comes in. After about a minute the next moment begins by itself.' },
  beside: { few: { t5: 1, t6: 0.1 }, all: { t5: 1, t6: 0.5 }, text: 'Tap the picture. What is touched sounds first. Then the others answer, the nearest first.' },
  crossing: { move: 'cross', from: 'beside', next: 'beyond', rests: 26, few: { t5: 1, t6: 0.1 }, all: { t5: 1, t6: 0.5 }, text: 'The view goes past Andromeda and stays on the other side. Then the next moment begins by itself.' },
  beyond: { few: { t5: 1, t6: 0.25 }, all: { t5: 1, t6: 1 }, text: 'Everything is in view now. Tap the picture here, too.' },
};
const START = 2; // both moves begin at this second of their film
const NAMES = { andromeda: 'Andromeda', triangulum: 'Triangulum', ours: 'Our galaxy', 'large-cloud': 'The Large Magellanic Cloud', 'small-cloud': 'The Small Magellanic Cloud', m32: 'Messier 32', antlia: 'Antlia II', 'cas-ii': 'Cassiopeia II', 'ngc-185': 'NGC 185', 'ngc-147': 'NGC 147', 'and-ix': 'Andromeda IX', 'and-xxii': 'Andromeda XXII', dark: 'The dark between the galaxies' };
const COLOR = { andromeda: '255,206,128', triangulum: '140,180,255', ours: '205,220,255', 'large-cloud': '255,190,220', 'small-cloud': '190,215,255', far: '235,215,190', dark: '150,180,235' }, OLD = '255,214,160';

let worlds, zones, ctx = null, volume, curtain, ear, heard;
let place = 't5', full = true, now = null, leaving = []; // now: the world one hears. leaving: those that still fade
let move = null;     // { kind, zero, film }: the last move, and when its second 0 was on the sound's clock
let since = 0, before = 0, restAt = 0, gaps = [], drift = 0, stuck = 0, empty = 0, waiting = false, lastFilm = -1, taps = 0, answered = -9;
const film = (p = place) => $(`[data-film=${p}]`), isMove = () => !!PLACES[place].move, bought = (p = place) => PLACES[p][full ? 'all' : 'few'];
const calls = { arrive: 'arrival', cross: 'crossing' };
const EVEN = { glass: 1.1 }; // Glass is a little softer than the other two over long stretches. For a fair comparison all three are equally loud here.

// ── the sound ────────────────────────────────────────────────────────────────
const loudness = () => (+$('#loud').value / 72) ** 2; // 72 is as loud as the game would be, the end of the slider twice that
function wake() {
  if (ctx) return;
  try { navigator.audioSession.type = 'playback'; } catch { /* only newer iPhones know this */ }
  ctx = new (self.AudioContext ?? self.webkitAudioContext)({ latencyHint: 'balanced' });
  volume = new GainNode(ctx, { gain: loudness() }); curtain = new GainNode(ctx, { gain: 0 }); ear = new AnalyserNode(ctx, { fftSize: 2048 }); heard = new Float32Array(2048);
  curtain.connect(volume).connect(ctx.destination); volume.connect(ear);
  ctx.onstatechange = () => { if (running && ctx.state !== 'running') hold('user', true); }; // a phone call, for example
}

/** A new world, already where the old one is: at the same second of the same move, or in the same resting place. */
function make(id) {
  const bus = new GainNode(ctx, { gain: 0 }), sources = [], first = !now, t = ctx.currentTime; bus.connect(curtain); let w, at = t;
  const build = () => { // what sounds is noted, so that it can be ended for good later
    for (const k of ['createOscillator', 'createBufferSource']) ctx[k] = () => { const n = BaseAudioContext.prototype[k].call(ctx); sources.push(n); return n; };
    w = worlds[id].create(ctx, bus); delete ctx.createOscillator; delete ctx.createBufferSource;
  };
  const here = PLACES[place];
  if (first) { build(); w.fill(bought(), t, 0); w.start(here.from ?? place, t + 0.05, 2.5); }
  else if (move && t - move.zero < 90) at = late(ctx, move.zero - 4.5, () => {
    build(); const kind = calls[move.kind]; w.fill(bought(kind), move.zero - 4, 0); w.start(PLACES[kind].from, move.zero - 4, 2); w[move.kind](move.zero);
    if (place !== kind) w.fill(bought(), restAt, 8);
  });
  else at = late(ctx, t - 7, () => { build(); w.fill(bought(), t - 6.5, 0); w.start(here.from ?? place, t - 6.5, 2); });
  return { id, w, bus, sources, at };
}
function choose(id) {
  wake(); holds.delete('user');
  if (now?.id !== id) {
    const was = now; now = make(id); now.bus.gain.setTargetAtTime(EVEN[id] ?? 1, now.at, was ? 0.22 : 0.05);
    // Whoever goes to and fro quickly would soon have ten worlds sounding at once, and a phone cannot work that out. Only the last one may take its time to fade.
    for (const l of leaving) { l.bus.gain.setTargetAtTime(0, now.at, 0.06); l.until = Math.min(l.until, now.at + 0.4); }
    if (was) { was.bus.gain.setTargetAtTime(0, now.at, 0.45); leaving.push({ ...was, until: now.at + 3.2 }); }
    else { ready(film('arrival')); if (place !== 't5') go(place); }
  }
  paint(); settle();
}

// ── standing still and going on: sound and film always together ─────────────
const holds = new Set(); let running = false, settling = false;
function hold(why, yes) { if (yes) holds.add(why); else holds.delete(why); paint(); settle(); }
async function settle() {
  if (!ctx || !now || settling) return; settling = true;
  while (running !== !holds.size) {
    const t = ctx.currentTime;
    if (running) {
      const s = holds.has('film') ? 0.12 : holds.has('hidden') ? 0.6 : 0.3;
      curtain.gain.cancelScheduledValues(t); curtain.gain.setTargetAtTime(0, t, s / 7); await wait(s + 0.03);
      if (!holds.size) { curtain.gain.setTargetAtTime(1, ctx.currentTime, 0.1); continue; }
      running = false; film().pause?.(); await Promise.race([ctx.suspend(), wait(1)]);
    } else {
      const v = film();
      if (isMove() && move && !v.ended) { // the film goes to where the sound stands
        const s = t - move.zero + START;
        if (Math.abs(s - v.currentTime) > 0.04) { v.currentTime = s; await Promise.race([new Promise((r) => v.addEventListener('seeked', r, { once: true })), wait(1.5)]); }
      }
      await Promise.race([ctx.resume(), wait(2)]);
      if (ctx.state !== 'running') { holds.add('user'); paint('The browser does not let the sound begin. Touch A, B or C again.'); break; }
      running = true; gaps = []; drift = 0; stuck = 0; begin(v); curtain.gain.setTargetAtTime(1, ctx.currentTime, 0.12);
    }
  }
  settling = false;
}
document.addEventListener('visibilitychange', () => hold('hidden', document.hidden));

// ── the films ────────────────────────────────────────────────────────────────
function ready(v) { if (v.preload !== undefined && v.preload !== 'auto') v.preload = 'auto'; return v; }
const waited = () => (performance.now() - since) / 1000, loaded = (v) => (v.buffered.length ? v.buffered.end(v.buffered.length - 1) : 0);
/** Is so much of the film there that it will not have to stop again? Over a slow line that takes a little longer. */
function enough(v) {
  const ahead = loaded(v) - v.currentTime, left = v.duration - v.currentTime, pace = (loaded(v) - before) / Math.max(0.1, waited());
  const resting = v.networkState === 1; // the browser itself has stopped loading, because it holds enough
  return ahead > left - 0.5 || (v.readyState > 2 && (resting || ahead > 4 + left * clamp(1 - pace / 1.2, 0, 1)));
}
// Some phones load nothing before a film is told to play. So after a while it is told.
function begin(v) { if (v.play && v.paused && (enough(v) || waited() > (loaded(v) ? 40 : 2))) v.play().catch((e) => { if (e.name === 'NotAllowedError' && v === film()) hold('user', true); }); }
/** The new picture comes up softly over the old one, which stays until it is covered. */
function show() {
  const v = ready(film()), was = $('#picture .on'); since = performance.now(); before = v.play ? loaded(v) : 0; if (was === v) return;
  all('.under').forEach((e) => { e.classList.remove('under'); e.pause?.(); }); was.classList.replace('on', 'under'); v.classList.add('on');
}
function clear() { const v = film(), old = $('.under'); if (old && waited() > 1.4 && (!v.play || v.readyState > 1)) { old.classList.remove('under'); old.pause?.(); } }
function go(p) {
  place = p; waiting = false; move = null; gaps = []; drift = 0; stuck = 0; items.length = 0; taps = 0; said = '';
  const v = film(); if (v.play) { v.pause(); v.playbackRate = 1; if (v.currentTime) v.currentTime = 0; }
  show();
  if (now) { holds.delete('user'); const t = ctx.currentTime; now.w.start(PLACES[p].from ?? p, t, 1.8); now.w.fill(bought(), t, 3); }
  paint(); settle();
}
/** The move is over: into the resting place that follows. The world has arrived there by itself. */
function rest() {
  place = PLACES[place].next; restAt = ctx.currentTime; const v = film(); if (v.currentTime) v.currentTime = 0;
  show(); begin(v); now.w.fill(bought(), restAt, 8); paint();
}

// Ten times a second: is the film where the sound is? The film is the one to give way, by running a little faster or slower.
setInterval(() => {
  clear(); if (!ctx || !now) return;
  const t = ctx.currentTime, v = film();
  leaving = leaving.filter((l) => { if (t < l.until) return true; l.w.stop(t, 0.05); l.sources.forEach((n) => { try { n.stop(); } catch { /* never begun */ } }); l.bus.disconnect(); return false; });
  if (!document.hidden) { ear.getFloatTimeDomainData(heard); const loud = 10 * Math.log10(heard.reduce((s, x) => s + x * x, 0) / 2048 + 1e-9); $('#glow').style.setProperty('--much', running ? clamp((loud + 52) / 26, 0, 1).toFixed(2) : 0); }
  if (holds.has('film') && !settling && (enough(v) || waited() > (loaded(v) ? 40 : 5))) hold('film', false);
  if (!running || !v.play) return;
  if (v.paused && !v.ended) begin(v);
  empty = v.readyState < 3 && !v.ended ? empty + 1 : 0; // the film plays, but nothing more of it has come
  const late = !holds.size && !v.ended && ((v.paused && waited() > 1.5) || empty > 15); if (late !== waiting) { waiting = late; paint(); }
  if (!isMove()) return;
  const s = v.currentTime; $('#along i').style.transform = `scaleX(${clamp(s / (v.duration || 60), 0, 1)})`;
  const opens = move && s >= PLACES[place].rests; if (opens !== picture.classList.contains('open')) paint();
  stuck = s === lastFilm && !v.ended ? stuck + 1 : 0; lastFilm = s;
  if (move) {
    const next = film(PLACES[place].next);
    if (s > 6 && next.preload !== 'auto') { ready(next); next.play().then(() => next !== film() && next.pause()).catch(() => {}); }
    if (v.ended || s > v.duration - 1.3) { if (next.readyState > 2 || t - move.zero > v.duration + 2) rest(); return; }
    if (stuck > 2) { since = performance.now(); before = loaded(v); hold('film', true); return; }
    drift += (t - move.zero - (s - START) - drift) * 0.3;
    v.playbackRate = Math.abs(drift) > (v.playbackRate === 1 ? 0.025 : 0.008) ? clamp(1 + drift * 0.6, 0.88, 1.12) : 1;
  } else if (stuck) { gaps = []; } else if (s > 0.3) {
    gaps.push(t - s); if (s < 1.1) return; // the clocks are read several times and the middle one is taken
    const zero = Math.max(gaps.sort((a, b) => a - b)[gaps.length >> 1] + START, t + 0.03), kind = PLACES[place].move; move = { kind, zero }; drift = 0; now.w[kind](zero);
  }
}, 100);

// ── tapping ──────────────────────────────────────────────────────────────────
const tapsOpen = () => now && running && (place === 'beside' || place === 'beyond' || (move && isMove() && film().currentTime >= PLACES[place].rests));
/** What stands at this place of the picture, by the rule in zones.json. near: how far a finger may miss, as a share of the width. */
function find(list, px, py, near) {
  const off = (z) => { const a = z.turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), dx = px - z.x, dy = (py - z.y) * 9 / 16; return Math.hypot((dx * c + dy * s) / z.rx, (dy * c - dx * s) / z.ry); };
  return list.find((z) => off(z) <= 1) ?? list.map((z) => [(off(z) - 1) * z.rx, z]).filter(([d]) => d < near).sort((a, b) => a[0] - b[0])[0]?.[1];
}
function touch(px, py, finger) {
  const scene = zones[PLACES[place].next ?? place], width = picture.clientWidth, z = find(scene.zones, px, py, finger ? 10 / width : 0), t = ctx.currentTime;
  let answers = z ? z.answers : scene.dark.answers;
  if (!answers) { // a small galaxy without a list of its own: as at the nearest one that has one
    const by = scene.zones.filter((o) => o.answers?.length).map((o) => [Math.hypot(o.x - px, (o.y - py) * 9 / 16), o]).sort((a, b) => a[0] - b[0])[0][1];
    answers = [{ from: by.name, after: 1.3, sets: 0.2 }, ...by.answers];
  }
  if (t - answered < 1) answers = []; else if (answers.length) answered = t; // as in the game: the others answer at most once a second
  if (!full) answers = answers.slice(0, 4);
  now.w.tap({ at: t, touched: z?.is ?? 'dark', pan: clamp(px * 2 - 1, -1, 1) * 0.8, answers: answers.map(({ from, after }) => ({ from, after })) });
  taps++; said = `${NAMES[z?.name ?? 'dark'] ?? z.name}. Taps so far: ${taps}`; $('#taps').textContent = said;
  items.push({ ring: true, x: px, y: py, t, color: COLOR[z?.is ?? 'dark'] ?? OLD });
  let n = 0;
  for (const a of answers) {
    const home = scene.zones.find((o) => o.name === a.from);
    [a.after, ...(a.more ?? [])].forEach((after, k) => { const turn = n++ * 2.4 + px * 9; items.push({ x: px, y: py, home, sets: t + (a.sets ?? 0.2) + k * 0.15, t: t + after, turn, far: 24 + (n * 7) % 13, color: COLOR[a.from] ?? OLD }); });
  }
  draw();
}
picture.addEventListener('pointerdown', (e) => {
  if (e.button || !tapsOpen()) return;
  const r = picture.getBoundingClientRect(); touch((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, e.pointerType === 'touch');
});

// A soft ring where one tapped, and small lights that come from the others and land around it.
const items = [], canvas = $('#lights'), pen = canvas.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)'); let drawing = 0, said = '';
function spot(x, y, r, color, a) { if (a <= 0.004) return; const g = pen.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${color},${a})`); g.addColorStop(0.35, `rgba(${color},${a * 0.45})`); g.addColorStop(1, `rgba(${color},0)`); pen.fillStyle = g; pen.fillRect(x - r, y - r, 2 * r, 2 * r); }
function draw() {
  cancelAnimationFrame(drawing); const w = picture.clientWidth, h = picture.clientHeight, dpr = Math.min(2, devicePixelRatio || 1), t = ctx.currentTime;
  if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
  pen.setTransform(dpr, 0, 0, dpr, 0, 0); pen.clearRect(0, 0, w, h); pen.globalCompositeOperation = 'lighter';
  for (let i = items.length; i--;) {
    const o = items[i], x = o.x * w, y = o.y * h, age = t - o.t;
    if (age > 1.8) { items.splice(i, 1); continue; }
    if (o.ring) {
      const k = 1 - Math.exp(-age * 2.6), fade = Math.min(1, age / 0.06) * (1 - age / 1.8) ** 2, r = still.matches ? 24 : 9 + 31 * k;
      pen.strokeStyle = `rgba(${o.color},${0.75 * fade})`; pen.lineWidth = 1.6; pen.beginPath(); pen.arc(x, y, r, 0, 7); pen.stroke();
      pen.strokeStyle = `rgba(${o.color},${0.16 * fade})`; pen.lineWidth = 9; pen.stroke(); continue;
    }
    const lx = x + Math.cos(o.turn) * o.far, ly = y + Math.sin(o.turn) * o.far;
    if (age >= 0) { spot(lx, ly, 13, o.color, 0.9 * Math.min(1, age / 0.08) * (1 - age / 1.8) ** 2); pen.fillStyle = `rgba(255,255,255,${0.8 * (1 - age / 1.8) ** 2})`; pen.fillRect(lx - 0.8, ly - 0.8, 1.6, 1.6); } // landed
    else if (o.home && t > o.sets && !still.matches) { // on its way, slowly at first
      const k = ((t - o.sets) / (o.t - o.sets)) ** 2, hx = o.home.x * w, hy = o.home.y * h, bend = 0.12 * Math.sin(Math.PI * k);
      spot(hx + (lx - hx) * k + (ly - hy) * bend, hy + (ly - hy) * k - (lx - hx) * bend, 5, o.color, 0.6 * Math.min(1, (t - o.sets) / 0.4));
    }
  }
  if (items.length) drawing = requestAnimationFrame(draw);
}

// ── the page ─────────────────────────────────────────────────────────────────
function paint(note) {
  const paused = holds.has('user');
  for (const b of all('#worlds button')) b.setAttribute('aria-pressed', b.dataset.id === now?.id);
  for (const b of all('#places button')) b.setAttribute('aria-pressed', b.dataset.place === place);
  for (const b of all('[data-full]')) b.setAttribute('aria-pressed', !!+b.dataset.full === full);
  $('#pause').textContent = paused ? 'Go on' : 'Pause'; $('#pause').disabled = !now;
  $('#along').classList.toggle('none', !isMove()); picture.classList.toggle('open', !!tapsOpen());
  $('#text').textContent = isMove() && tapsOpen() ? PLACES[PLACES[place].next].text : PLACES[place].text; $('#taps').textContent = said;
  const text = note ?? (!worlds ? 'Loading the sounds.' : !now ? 'Choose a sound: A, B or C.' : holds.has('film') || waiting ? 'The film is still loading.' : paused ? 'Paused' : '');
  if (text) over.textContent = text; over.classList.toggle('on', !!text);
}
for (const b of all('#worlds button')) b.onclick = () => choose(b.dataset.id);
for (const b of all('#places button')) b.onclick = () => go(b.dataset.place);
for (const b of all('[data-full]')) b.onclick = () => { full = !!+b.dataset.full; now?.w.fill(bought(), ctx.currentTime, 6); paint(); };
$('#pause').onclick = () => hold('user', !holds.has('user'));
$('#loud').oninput = () => volume?.gain.setTargetAtTime(loudness(), ctx.currentTime, 0.05);
self.trial = () => ({ ctx, volume, place, move, running, film: film(), now, leaving, holds: [...holds] }); // for measuring

paint();
try {
  const [found, ...made] = await Promise.all([fetch('./zones.json').then((r) => r.json()), ...IDS.map((id) => import(`./${id}.js`))]);
  zones = found; worlds = Object.fromEntries(IDS.map((id, i) => [id, made[i].world]));
  for (const b of all('#worlds button')) { const { name, say } = worlds[b.dataset.id]; b.querySelector('strong').textContent = name; b.querySelector('span').textContent = say; b.disabled = false; }
  paint();
} catch (e) { console.error(e); paint('The sounds could not be loaded. Load the page again.'); }
