// late.js: lets a tone of these sets come in where it is just now, instead of at its beginning, for the change from one echo to the other. The sets themselves stay as they were:
// they get what they need from here, and write down their lines as ever. What lies before now is only counted through: how far each source has been read by
// now, and where each line stands.

const KINDS = { setValueAtTime: 'set', linearRampToValueAtTime: 'line', exponentialRampToValueAtTime: 'curve' };
const between = ([t0, v0], [kind, v1, t1], t) => (kind === 'set' || t1 <= t0 ? v0 : kind === 'line' ? v0 + ((v1 - v0) * (t - t0)) / (t1 - t0) : v0 * (v1 / v0) ** ((t - t0) / (t1 - t0)));

/** `e.joins`: { at, over, behind }: from second `at` on, in `over` seconds, and what is read lies `behind` seconds behind the tone. */
export function playLate(kit, ctx, room, e) {
  const { at, over, behind } = e.joins, params = [], sources = [];
  function param(is) { const one = { is, lines: [] }; for (const [name, kind] of Object.entries(KINDS)) is[name] = (v, t) => { one.lines.push([kind, v, t]); return is; }; params.push(one); return one; }
  const node = (is, ...names) => { for (const name of names) param(is[name]); return is; };
  /** Comes in as evenly as the other goes. */
  const door = (to) => { const g = ctx.createGain(); g.gain.value = 0; g.gain.setValueAtTime(0, at); for (let k = 1; k <= 8; k++) g.gain.linearRampToValueAtTime(1 - (1 - k / 8) ** 2, at + (over * k) / 8); g.connect(to); return g; };
  const makes = {
    createGain: () => node(ctx.createGain(), 'gain'), createStereoPanner: () => ctx.createStereoPanner(), createBiquadFilter: () => node(ctx.createBiquadFilter(), 'frequency'),
    createBufferSource() { const s = ctx.createBufferSource(), rate = param(s.playbackRate), one = { s, rate, from: 0, offset: 0, to: Infinity }; s.start = (from, offset = 0) => Object.assign(one, { from, offset }); s.stop = (to = 0) => { one.to = to; }; sources.push(one); return s; },
  };
  const doors = { get near() { return door(room.near); }, get far() { return door(room.far); }, places: room.places && new Proxy(room.places, { get: (all, i) => door(all[i]) }) };
  const voice = kit.play(makes, doors, e); for (const one of params) one.was = one.is.value;

  for (const { s, rate, from, offset, to } of sources) {
    delete s.start; delete s.stop; if (from >= at) { s.start(from, offset); s.stop(to); continue; }
    let read = 0, t = from, v = rate.was; const until = Math.max(from, at - behind); // How much of the sound has gone by: the line of its speed, added up.
    const go = (next, w, x) => { read += ((v + w) / 2) * (next - t); t = next; v = x; };
    for (const line of rate.lines) { if (line[2] >= until) { go(until, between([t, v], line, until), 0); break; } go(line[2], between([t, v], line, line[2]), line[1]); }
    if (t < until) go(until, v, 0);
    const a = s.loopStart, b = s.loopEnd || s.buffer.duration; s.start(at, a + ((offset - a + read) % (b - a))); s.stop(Math.max(to, at + 0.01));
  }
  for (const { is, was, lines } of params) {
    for (const name of Object.keys(KINDS)) delete is[name];
    let last = [-Infinity, was], i = 0; while (i < lines.length && lines[i][2] <= at) { last = [lines[i][2], lines[i][1]]; i++; }
    if (lines.length) is.setValueAtTime(i < lines.length && last[0] > -Infinity ? between(last, lines[i], at) : last[1], at);
    for (const [kind, v, t] of lines.slice(i)) is[Object.keys(KINDS).find((k) => KINDS[k] === kind)](v, t);
  }
  return voice;
}
