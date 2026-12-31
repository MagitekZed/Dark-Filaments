// page.js: the buttons, the sliders and the picture. What sounds: sound/engine.js.
import { createEngine, LOSES_FROM } from './sound/engine.js';
import { alarm } from './sound/game/music.js';
import { Slope } from './sound/slope.js';

const $ = (id) => document.getElementById(id);

/** The places on the slider, one step apart: name, where on the course of the score, and what one hears there. */
const PLACES = [
  ['Sun', 0, 'The first sun. Few tones, all of them near.'],
  ['Galaxy', 4, 'More tones, and wider.'],
  ['High point', 6, 'The most tones, the warmest and the widest.'],
  ['Web', 8, 'Fewer and colder. Great places far away have a tone each.'],
  ['One thread', 9, 'Little is left, and the rests are long.'],
  ['Alone', 10, 'Something low, something thin and high, and long silences.'],
  ['The end', 11, 'One deep tone, and then nothing.'],
];
const GROUNDS = {
  a: ['made by the browser', 'Every sound in it is calculated. No recording is in it.'],
  b: ['from your pieces', 'Every tone in it is taken from Weightless Space or Weightless Minor, and played in new ways.'],
  both: ['both together', 'The long tones come from your pieces, the deep and the ringing ones from the browser.'],
  now: ['as it is now', 'As in the game today: the piece, one to two minutes of silence, the piece again.'],
};
const TASTES = [['full', 'How full', 'less', 'more'], ['warm', 'How warm', 'cooler', 'warmer'], ['silence', 'How much silence', 'less', 'more'], ['room', 'How wide the room', 'near', 'wide'], ['pace', 'How fast it changes', 'slower', 'faster']];
/** Counted in the score (150 visits at each place), for "As before" and "Half as many, twice as long": how many silences in a quarter of an hour, and how many seconds each. */
const SILENCES = { before: [[9, 21], [6.7, 16], [5.3, 15], [7.8, 22], [10.7, 30], [11.4, 49]], seldom: [[4.5, 42], [3.4, 33], [2.7, 29], [3.9, 44], [5.4, 60], [5.9, 91]] };
const TITLES = { space: 'Weightless Space', minor: 'Weightless Minor' };

const courseAt = (step) => { const i = Math.min(5, Math.floor(step)), [a, b] = [PLACES[i][1], PLACES[i + 1][1]]; return step >= 6 ? 11 : a + (Math.min(b, 10) - a) * (step - i); };

// ─── When it may sound ───

/** The sound is calculated at the rate of the loudspeaker, and some run at 192000 numbers a second: everything would cost four times as much there, and a long echo ten
 *  times. 48000 are more than an ear can hear, and the browser makes the rest of them. */
function openSound() {
  const Context = window.AudioContext ?? window.webkitAudioContext, ctx = new Context(); if (ctx.sampleRate <= 48000) return ctx;
  void ctx.close(); return new Context({ sampleRate: 48000 });
}
const ctx = openSound();
const all = new Slope(ctx, 0, ctx.destination);
const engine = createEngine(ctx, all.node, { place: courseAt(2), volume: 0.6, visit: Math.floor(Date.now() / 1000) % 1e6 });
// Otherwise the silent switch of an iPhone would silence it.
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* not there */ }

let begun = false, attended = false, callOff = null, seen = { clock: 0, at: 0 }, shaking = false, shakes = 0;
const visible = () => document.visibilityState === 'visible';
// Neither is ever waited for: without a tap an iPhone never answers.
const resume = () => void ctx.resume().catch(() => undefined);
/** Hidden: it goes in 0.3 seconds, and then everything stands still. Back: it goes on where it was. Unless it is to keep playing. */
function attend() {
  const now = begun && (visible() || $('keep').checked);
  if (now && !visible() && !beating) beat();
  stayAwake();
  if (now === attended) return;
  attended = now; callOff?.(); callOff = null;
  if (now) { resume(); all.to(1, 1.5); seen = { clock: ctx.currentTime, at: performance.now() }; return; }
  all.to(0, 0.3);
  callOff = alarm(ctx, ctx.currentTime + 0.35, () => { if (!attended) ctx.suspend().catch(() => undefined); });
}
/** Out of view a browser slows the clocks of a page down, but not the clock of the sound. So that one says when to plan on. */
let beating = false;
function beat() { beating = attended && !visible(); if (!beating) return; engine.tick(); alarm(ctx, ctx.currentTime + 1, beat); }

/** While it plays and is looked at, the screen does not go off by itself: with it, a phone would stop the sound. Not every browser or frame allows it. */
let lock = null, asks = false, refused = false;
async function stayAwake() {
  if (!attended || !visible() || engine.says().ended) { lock?.release().catch(() => undefined); lock = null; refused = false; return; }
  if (lock || asks || refused || !navigator.wakeLock || document.featurePolicy?.allowsFeature('screen-wake-lock') === false) return;
  asks = true;
  try { const got = await navigator.wakeLock.request('screen'); got.addEventListener('release', () => { if (lock === got) lock = null; }); lock = got; } catch { refused = true; }
  asks = false;
}
/** After a call an iPhone can say that it runs, and stand still. Then a pause helps. And whatever has stopped it: every tap wakes it. */
function wake() {
  if (!attended || shaking) return;
  if (ctx.state !== 'running') return resume();
  if (ctx.currentTime !== seen.clock) { seen = { clock: ctx.currentTime, at: performance.now() }; return; }
  if (performance.now() - seen.at < 700 || shakes++ > 3) return;
  shaking = true; ctx.suspend().catch(() => undefined);
  setTimeout(() => { shaking = false; seen.at = performance.now(); if (attended) resume(); }, 250);
}
document.addEventListener('visibilitychange', attend);
$('keep').addEventListener('change', () => { attend(); show(); });
document.addEventListener('touchstart', () => undefined, { passive: true }); // Only then an iPhone shows that a button is pressed.
for (const kind of ['pointerup', 'keydown']) addEventListener(kind, () => { shakes = 0; wake(); }, true);

engine.prepare('b').then(() => engine.prepare('both')).catch(() => undefined); // First the one that is chosen. What does not come is asked for again when it is wanted.

$('begin').addEventListener('click', () => {
  if (begun) return;
  begun = true; attend();
  document.body.classList.remove('waiting'); $('controls').inert = false; $('scene').tabIndex = 0; $('scene').focus({ preventScroll: true });
  choose($('controls').querySelector('[name=ground]:checked').value);
  setInterval(() => { engine.tick(); wake(); stayAwake(); show(); }, 400);
  requestAnimationFrame(draw);
});

// ─── What can be chosen ───

let ground = 'b', step = 2, waits = 0;
const tastes = Object.fromEntries(TASTES.map(([k]) => [k, 50]));

function choose(name) {
  ground = name;
  engine.ground(name).catch(() => { // The one that sounds stays chosen. If there is none, none is.
    if (ground !== name) return;
    ground = engine.says().mode ?? 'b';
    document.querySelectorAll('[name=ground]').forEach((r) => (r.checked = r.value === engine.says().mode));
  }).finally(show);
  show();
}
document.querySelectorAll('[name=ground]').forEach((r) => r.addEventListener('change', () => choose(r.value)));

/** The three that are to be compared, and of which of them the other one has sounded by now. The copied line says it, for whoever has heard only one of the two has not chosen. */
const tried = new Set();
const picked = (name) => document.querySelector(`[name=${name}]:checked`).value;
const pick = (name, what) => document.querySelectorAll(`[name=${name}]`).forEach((r) => r.addEventListener('change', () => { what(r.value); show(); }));
pick('silences', (value) => engine.silences(value === 'seldom'));
pick('melody', (value) => engine.melody(value === 'with'));
/** A press on With brings one soon also when it is chosen already. By key a browser does not count that as a press. */
function another() { const s = engine.says(); if (s.melody && !s.tune) { engine.melody(true); show(); } }
{ const r = document.querySelector('[name=melody][value=with]'); r.addEventListener('click', another); r.addEventListener('keyup', (e) => { if (e.key === ' ') another(); }); }
pick('echo', (value) => engine.echo(value === 'old').catch(() => { // The one that sounds stays chosen.
  if (picked('echo') === value) document.querySelector(`[name=echo][value=${engine.says().old ? 'old' : 'new'}]`).checked = true;
}).finally(show));

const slide = (input) => input.style.setProperty('--v', (input.value - input.min) / (input.max - input.min));
const go = () => { clearTimeout(waits); engine.go(courseAt(step)); show(); };
/** Between "Alone" and "The end" there is nothing: let go there, it falls to one of the two. */
function setPlace(value, settled) {
  step = settled && value > 5 ? (value > 5.5 ? 6 : 5) : value;
  if (settled) $('place').value = step;
  slide($('place'));
  clearTimeout(waits);
  if (settled) go(); else if (step <= 5) waits = setTimeout(go, 350);
  show();
}
$('place').addEventListener('input', (e) => setPlace(+e.target.value, false));
$('place').addEventListener('change', (e) => setPlace(+e.target.value, true));
PLACES.forEach(([name], i) => {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.style.setProperty('--i', i);
  b.addEventListener('click', () => setPlace(i, true)); $('places').append(b);
});

const press = (id, what) => $(id).addEventListener('click', () => { if ($(id).getAttribute('aria-disabled') === 'true') return; what(); show(); });
press('piece', () => engine.piece().finally(show));
press('lose', () => engine.lose());
press('buy', () => engine.buy());
press('restore', () => engine.restore());

$('volume').addEventListener('input', (e) => { slide(e.target); engine.volume(e.target.value / 100); show(); });

for (const [key, name, low, high] of TASTES) {
  const label = document.createElement('label'), text = document.createElement('span'), out = document.createElement('output'), input = Object.assign(document.createElement('input'), { type: 'range', min: 0, max: 100, step: 1, value: 50, id: key });
  text.textContent = name; out.htmlFor = key; const ends = [low, high].map((t) => Object.assign(document.createElement('span'), { className: 'end', textContent: t })); label.append(text, out, input, ...ends); $('tastes').append(label);
  input.setAttribute('aria-label', name);
  const set = (settled) => { tastes[key] = +input.value; slide(input); engine.taste({ [key]: input.value / 100 }, settled); show(); };
  input.addEventListener('input', () => set(false)); input.addEventListener('change', () => set(true));
}
press('middle', () => { for (const [key] of TASTES) { tastes[key] = $(key).value = 50; slide($(key)); } engine.taste(Object.fromEntries(TASTES.map(([k]) => [k, 0.5])), true); });

/** Both buttons copy the same line. */
async function copy(told) {
  const line = $('line'), text = line.value; let done = false;
  try { await navigator.clipboard.writeText(text); done = true; } catch { /* the frame or the browser does not allow it */ }
  const inTheLine = () => { line.focus({ preventScroll: true }); line.select(); try { return document.execCommand('copy'); } catch { return false; } };
  if (!done && $('adjust').open) done = inTheLine();
  else if (!done) { $('adjust').open = true; done = inTheLine(); if (done) { $('adjust').open = false; document.activeElement?.blur(); } else line.scrollIntoView({ block: 'center' }); } // What is folded away cannot be marked.
  for (const id of ['copied', 'copied-choices']) $(id).textContent = '';
  $(done ? told : 'copied').textContent = done ? 'Copied.' : 'The line is marked: copy it by hand.';
  clearTimeout(copied); copied = setTimeout(() => ($(done ? told : 'copied').textContent = ''), 6000);
}
let copied = 0;
press('copy', () => copy('copied')); press('copy-choices', () => copy('copied-choices'));

// ─── What stands there ───

const say = (el, text) => { if (el.textContent !== text) el.textContent = text; };
const about = (s) => (s < 12 ? 'in a few seconds' : s < 25 ? 'in about 20 seconds' : s < 45 ? 'in about half a minute' : s < 80 ? 'in about a minute' : s < 150 ? 'in about two minutes' : 'in a few minutes');

function status(s) {
  if (s.failed === 'ground') return 'This sound could not be loaded. Choose it again.';
  if (s.failed === 'page') return 'The old echo could not be loaded. It comes only when the page is loaded again.';
  if (s.failed === 'echo') return 'The old echo could not be loaded. Choose it again.';
  if (s.failed === 'piece') return 'The piece could not be loaded. Press again.';
  if (ctx.state !== 'running' && attended) return 'One moment. If nothing comes, tap once.';
  if (s.wanted !== s.mode || s.wantsOld !== s.old) return 'One moment.';
  if (s.today) return s.today.failed ? 'The piece could not be loaded. Tap here to try again.' : s.today.sounds ? `${TITLES[s.today.name]}, as in the game today.` : s.today.in !== null && s.today.in < 20 ? 'The piece begins in a moment.' : s.today.in === null ? 'One moment.' : 'Silence, as in the game today. The piece comes again after one to two minutes.';
  if (s.over) return s.ended ? 'Nothing sounds any more. Move the slider back, and it begins again.' : 'The last tones. After them nothing comes.';
  if (s.bought < 5) return 'Two soft tones, out of the chord of the moment.';
  if (s.guest) { const name = TITLES[s.guest.name]; return s.guest.phase === 'comes' ? `${name} is on its way.` : s.guest.phase === 'goes' ? `${name} sinks back into the ground.` : `${name}. It sinks back ${about(s.guest.left - 20)}.`; }
  if (s.coming) return 'One moment. The piece is being fetched.';
  if (s.pales) return `${s.pales} grows pale. Its tone comes a few times more, fainter each time. Then it is lost.`;
  const d = s.dropped;
  if (d?.all && d.ago < 55) return `${d.name} is lost, the last one. After a silence only one tone is left.`;
  if (d && d.back !== null && d.back > 0) return `${d.name} is lost. The ground comes back ${about(d.back + 4)}, without its tone.`;
  if (d && d.ago < 10) return `${d.name} is lost. Its tone does not come again.`;
  if (s.tune === 'sounds') return 'This is the beginning of a melody.';
  if (s.tune === 'soon') return 'The beginning of a melody comes in a moment.';
  // The first tone comes some seconds after the rest is over.
  if (s.rest !== null && s.rest > 3) return `A rest. It goes on ${about(s.rest + 6)}.`;
  if (s.quiet) return s.course > 8.5 && !s.soon ? 'Nothing sounds just now. It goes on by itself, within a minute.' : 'Nothing sounds just now. It goes on in a moment.';
  return taps < 3 ? 'Tap here: glass answers.' : '';
}

/** What to listen for in each of the three, and where one of them would change nothing. */
function compared(s) {
  const today = ground === 'now', end = step >= 5.99 && s.over, nothing = 'At the end it changes nothing.', [i, x] = [Math.min(4, Math.floor(step)), Math.min(1, step - Math.min(4, Math.floor(step)))];
  for (const [name, is] of [['silences', today || end], ['melody', today || end], ['echo', today || s.ended]]) for (const r of document.querySelectorAll(`[name=${name}]`)) r.disabled = is;
  say($('about-compare'), today ? 'This is for the music that composes itself.' : 'The music goes on while you switch.');
  const [many, long] = [0, 1].map((k) => { const list = SILENCES[picked('silences')]; return list[i][k] + (list[i + 1][k] - list[i][k]) * x; });
  say($('about-silences'), end ? nothing : s.lost.length || ['full', 'silence', 'pace'].some((k) => tastes[k] !== 50) ? 'This compares best with nothing lost, and with the sliders under Adjust in the middle.' : `Here about ${Math.round(many)} in a quarter of an hour, about ${Math.round(long / 5) * 5} seconds each.`);
  say($('about-melody'), end ? nothing : `${step > 4.5 ? 'One or two single tones, once or twice an hour.' : 'A few single tones, a few times an hour.'} A press on With brings them soon.`);
  say($('about-echo'), s.ended ? nothing : 'Listen to what is left of a tone when it ends. Both are equally loud.');
}
const off = (id, is) => { if ($(id).getAttribute('aria-disabled') !== String(is)) $(id).setAttribute('aria-disabled', is); };
function show() {
  const s = engine.says(), today = ground === 'now', nearest = PLACES[Math.round(step)];
  if (begun) say($('says'), status(s));
  say($('about-ground'), GROUNDS[ground][1]);
  say($('about-place'), nearest[2] + (s.lost.length > 3 && s.course >= LOSES_FROM && !s.over && !today ? ' But much of it is lost.' : ''));
  [...$('places').children].forEach((b, i) => b.setAttribute('aria-current', i === Math.round(step)));
  $('place').setAttribute('aria-valuetext', nearest[0]);
  off('piece', today || s.over || !!s.coming || s.guest?.phase === 'goes'); off('lose', today || s.over || !s.left || s.course < LOSES_FROM); off('buy', today || s.over);
  say($('piece'), s.guest && s.guest.phase !== 'goes' ? 'Let the piece sink back' : 'A new place opens');
  say($('lose'), s.pales ? 'Let it go now' : 'Something is lost');
  $('about-now').hidden = !today; $('about-early').hidden = today || s.course >= LOSES_FROM;
  say($('about-keep'), $('keep').checked ? 'It goes on in another tab or with the screen off, as far as the browser allows it.' : `It falls silent when the page is out of view, as in the game, and goes on where it was.${lock ? ' The screen stays on while the page is open.' : ''}`);
  compared(s);
  $('about-lost').hidden = !s.lost.length || today;
  say($('about-lost').firstElementChild, `Lost: ${s.lost.join(', ')}.`);
  for (const [key] of TASTES) { say(document.querySelector(`output[for=${key}]`), String(tastes[key])); $(key).disabled = today; }
  if (s.mode && !today) for (const [name, is] of [['silences', s.seldom], ['melody', !s.melody], ['echo', s.old]]) if (is) tried.add(name);
  const only = (name) => (tried.has(name) ? '' : ' (the other not tried)');
  const line = `Silences: ${picked('silences') === 'before' ? 'as before' : 'half as many, twice as long'}${only('silences')}. Melody: ${picked('melody') === 'with' ? 'with the beginnings' : 'without'}${only('melody')}. Echo: ${picked('echo')}${only('echo')}. Sound: ${GROUNDS[ground][0]}. Place: ${Math.abs(step - Math.round(step)) < 0.02 ? nearest[0] : `${PLACES[Math.floor(step)][0]} to ${PLACES[Math.ceil(step)][0]} ${Math.round((step % 1) * 100)}`}. Sliders: full ${tastes.full}, warm ${tastes.warm}, silence ${tastes.silence}, room ${tastes.room}, change ${tastes.pace}, volume ${$('volume').value}`;
  if ($('line').value !== line) $('line').value = line;
}

// ─── The free area ───

const scene = $('scene'), sky = $('sky'), pen = sky.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)');
let W = 0, H = 0, touches = [], taps = 0;
new ResizeObserver(() => { const r = Math.min(2, devicePixelRatio || 1); W = scene.clientWidth; H = scene.clientHeight; sky.width = W * r; sky.height = H * r; pen.setTransform(r, 0, 0, r, 0, 0); }).observe(scene);

function touch(x, y) {
  if (!begun) return;
  wake(); engine.tap(x, y); if (engine.says().today?.failed) engine.again();
  touches.push({ x, y, at: performance.now() }); if (touches.length > 24) touches.shift();
  taps++;
}
scene.addEventListener('pointerdown', (e) => { if (e.button) return; const r = scene.getBoundingClientRect(); touch((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); });
scene.addEventListener('keydown', (e) => { if (e.repeat || ![' ', 'Enter'].includes(e.key)) return; e.preventDefault(); touch(0.3 + 0.4 * ((taps * 0.618) % 1), 0.25 + 0.5 * ((taps * 0.382) % 1)); });

// ─── The picture: every tone is a point of light, the deep ones below and wide, the high ones above and small ───

const mix = (a, b, x) => a.map((v, i) => v + (b[i] - v) * Math.min(1, Math.max(0, x)));
const WARM = [255, 172, 98], WHITE = [255, 232, 204], BLUE = [178, 206, 255], RED = [255, 104, 66];
/** Deep is gold, high is blue-white. On the way down the blue goes first, and red is left. */
function colorOf(height, course) {
  const high = mix(BLUE, WHITE, (course - 6) / 2.5), up = height < 0.5 ? mix(WARM, WHITE, height * 2) : mix(WHITE, high, height * 2 - 1);
  return mix(up, RED, ((course - 7.5) / 2.5) * 0.75);
}
const sprites = new Map();
/** A soft point, made once for each color. */
function spriteOf(color) {
  const key = color.map((v) => Math.round(v / 12) * 12).join();
  let s = sprites.get(key);
  if (!s) {
    if (sprites.size > 60) sprites.clear();
    s = document.createElement('canvas'); s.width = s.height = 128; const c = s.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (let i = 0; i <= 12; i++) { const r = i / 12; g.addColorStop(r, `rgba(${key}, ${(Math.exp(-r * r * 5.2) - Math.exp(-5.2)) / (1 - Math.exp(-5.2))})`); }
    c.fillStyle = g; c.fillRect(0, 0, 128, 128); sprites.set(key, s);
  }
  return s;
}
/** How large (of the smaller side) and how bright each layer is, and its core. */
const LOOKS = { deep: [0.4, 0.42, 0], chord: [0.17, 0.62, 0.012], air: [0.55, 0.07, 0], far: [0.075, 0.85, 0.013], song: [0.09, 0.9, 0.014], piece: [0.13, 0.5, 0.01] };
const shown = new Map();
let last = 0;
const placeOf = (midi, pan) => [W * (0.5 + 0.44 * Math.max(-1, Math.min(1, pan))), (H - 62) * (0.95 - 0.85 * Math.max(0, Math.min(1, (midi - 33) / 56)))];

function draw(time) {
  requestAnimationFrame(draw);
  if (time - last < 30 || !W) return;
  const dt = Math.min(0.2, (time - last) / 1000); last = time;
  for (const light of shown.values()) light.goal = 0;
  if (attended) for (const l of engine.lights()) { const old = shown.get(l.key); shown.set(l.key, { ...l, goal: l.level, is: old?.is ?? 0 }); }
  pen.globalCompositeOperation = 'source-over'; pen.globalAlpha = 1; pen.clearRect(0, 0, W, H);
  const S = Math.min(W, H), course = Math.min(10, courseAt(step));
  pen.globalCompositeOperation = 'lighter';
  const put = (sprite, x, y, r, a) => { if (a < 0.003) return; pen.globalAlpha = Math.min(1, a); pen.drawImage(sprite, x - r, y - r, 2 * r, 2 * r); };
  // The places that have a tone of their own: always there, hardly to be seen, until they are lost.
  const places = engine.places(), names = [];
  for (const p of places) { const [x, y] = placeOf(p.midi, p.pan); put(spriteOf(colorOf((p.midi - 33) / 56, course)), x, y, 5, 0.4); }
  for (const [key, l] of shown) {
    l.is += (l.goal - l.is) * Math.min(1, dt * (l.goal > l.is ? 9 : l.layer === 'piece' ? 2.2 : 7));
    if (l.goal === 0 && l.is < 0.01) { shown.delete(key); continue; }
    const [size, bright, core] = LOOKS[l.layer], n = l.midi * 1.7 + l.pan * 9, move = still.matches ? 0 : 1;
    let [x, y] = placeOf(l.midi, l.pan); x += move * 5 * Math.sin(time / 9000 + n); y += move * 4 * Math.sin(time / 7000 + 2 * n);
    if (l.place) [x, y] = placeOf(l.midi, l.pan);
    const sprite = spriteOf(colorOf((l.midi - 33) / 56, Math.max(course, 6 + 4 * (l.cold - 0.3)))), a = l.is ** 0.9;
    put(sprite, x, y, S * size * (0.8 + 0.2 * l.is), a * bright * 0.7);
    if (core) put(sprite, x, y, Math.max(4, S * core * 1.6), a * bright);
    if (l.place && l.is > 0.06 && !names.some(([a, b]) => Math.abs(a - x) < 96 && Math.abs(b - y) < 17)) { names.push([x, y]); pen.globalAlpha = Math.min(0.72, l.is); pen.fillStyle = '#e8e4de'; pen.font = "400 13px 'Inter', system-ui, sans-serif"; pen.textAlign = x < 70 ? 'left' : x > W - 70 ? 'right' : 'center'; pen.fillText(l.place, x, y + 22); }
  }
  touches = touches.filter((t) => time - t.at < 1800);
  for (const t of touches) { const age = Math.max(0, (time - t.at) / 1000), a = Math.min(1, age / 0.07) * Math.exp(-age * 2.6); put(spriteOf(colorOf(1 - t.y, course)), t.x * W, t.y * H, S * 0.1, 0.75 * a); put(spriteOf(WHITE), t.x * W, t.y * H, 5, a); }
}

document.querySelectorAll('input[type=range]').forEach(slide);
show();
Object.assign($('begin'), { textContent: 'Begin', disabled: false, hidden: false });
