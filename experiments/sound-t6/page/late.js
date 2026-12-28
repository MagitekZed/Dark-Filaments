// late.js: lets a sound world begin in the middle of something, as if it had been there all along.
//
// A world only ever plans ahead: "in 14 seconds the low tone goes down". If it is told about a move that began 20 seconds ago,
// it would begin it now. So for one moment its clock is set back. Everything it plans is written down instead of being
// carried out. Then it is worked out where each level would stand by now, and only the rest is handed to the browser.
// The worlds know nothing of this and need nothing for it.
const KINDS = ['setValueAtTime', 'linearRampToValueAtTime', 'setTargetAtTime'];

/** Plays what `play` tells a world as if it were `then` on the clock of ctx. From the time it returns all of it is right. */
export function late(ctx, then, play) {
  const P = AudioParam.prototype, own = {}, plans = new Map(), undo = [];
  const plan = (p) => plans.get(p) ?? plans.set(p, []).get(p);
  const swap = (o, name, f) => { const was = o[name]; o[name] = f(was); undo.push(() => { o[name] = was; }); };
  for (const kind of KINDS) swap(P, kind, (was) => { own[kind] = was; return function (value, t, slow) { plan(this).push({ kind, value, t, slow }); return this; }; });
  swap(P, 'cancelScheduledValues', () => function (t) { plans.set(this, plan(this).filter((e) => e.t < t)); return this; });
  // What should have begun long ago begins now; what should have ended long ago is never heard.
  for (const C of [AudioScheduledSourceNode, AudioBufferSourceNode]) if (Object.hasOwn(C.prototype, 'start')) swap(C.prototype, 'start', (was) => function (t = 0, ...more) { return was.call(this, Math.max(0, t), ...more); });
  swap(AudioScheduledSourceNode.prototype, 'stop', (was) => function (t = 0) { return was.call(this, Math.max(0, t)); });
  Object.defineProperty(ctx, 'currentTime', { value: then, configurable: true });
  try { play(); } finally { undo.reverse().forEach((f) => f()); delete ctx.currentTime; }

  const at = ctx.currentTime + 0.03;
  for (const [p, events] of plans) {
    events.sort((a, b) => a.t - b.t);
    let v = p.value, since = -Infinity, pull = null, next = 0;
    const stands = (t) => (pull ? pull.value + (v - pull.value) * Math.exp(-(t - since) / pull.slow) : v);
    for (; next < events.length && events[next].t <= at; next++) {
      const e = events[next];
      if (e.kind === 'setTargetAtTime') { v = stands(e.t); pull = e; } else { v = e.value; pull = null; }
      since = e.t;
    }
    const e = events[next], here = e?.kind === 'linearRampToValueAtTime' && since > -Infinity ? stands(since) + (e.value - stands(since)) * (at - since) / (e.t - since) : stands(at);
    own.setValueAtTime.call(p, here, at);
    if (pull) own.setTargetAtTime.call(p, pull.value, at, pull.slow);
    for (; next < events.length; next++) { const { kind, value, t, slow } = events[next]; own[kind].call(p, value, t, ...(slow === undefined ? [] : [slow])); }
  }
  return at;
}
