// b.js — instruments B, "from your pieces": every tone is won from the owner's two pieces (make/, table.mjs) and lies in tones/ as a loop
// of 13 to 23 seconds without a seam. A tone of the score takes the two loops nearest to its height, mostly one from each piece, each
// from another place, the second fainter and a little to the side. The loops are of different length, so the two never meet the same way
// again, and a tone that is held long goes over from one to the other. A soft filter opens as the tone comes, drifts, and closes as it goes. It is calculated in stage.js.
import { coming, dice, heardAt } from './tools.js';
import { createStage, warm } from './stage.js';
import { ringOf } from './voice.js';

export const name = 'from your pieces';

/** Loudness: amplitude at which a tone of a layer is as loud as the score asks (render.mjs b.js --levels). The loops all lie at -20 LUFS. */
const PEAK = { deep: 4.7, chord: 4.15, far: 4.6, song: 4.15, air: 3.4 };
/** The second loop against the first, and how far off it may be tuned, in cents. */
const SECOND = 0.4, APART = [1, 2.8];
/** The tone in a breath, against the breath. */
const IN_BREATH = 1.1;

export async function ready(ctx, base) {
  const { tones } = await (await fetch(base + 'tones/tones.json')).json();
  // The files hold nothing above 5000 Hz, and the deep ones nothing above 2500: decoded at a low rate they take a quarter of the memory.
  const loops = await Promise.all(tones.map(async (t) => {
    const bytes = await (await fetch(base + 'tones/' + t.file)).arrayBuffer(), copy = bytes.slice(0), rate = !t.breath && t.midi < 60 ? 8000 : 12000;
    let buffer; try { buffer = await new OfflineAudioContext(1, 1, rate).decodeAudioData(bytes); } catch { buffer = await ctx.decodeAudioData(copy); } // An old Safari knows no low rates.
    return { ...t, ring: ringOf([buffer.getChannelData(0)], buffer.sampleRate, Math.round(t.pre * buffer.sampleRate), Math.round(t.loop * buffer.sampleRate)) };
  }));
  await warm();
  const notes = loops.filter((t) => !t.breath), breaths = loops.filter((t) => t.breath);
  const nearest = (list, midi, cost = () => 0) => list.reduce((a, b) => (Math.abs(b.midi - midi) + cost(b) < Math.abs(a.midi - midi) + cost(a) ? b : a));

  return {
    name, loops,
    makeRoom: (ctx, out) => createStage(ctx, out),
    play(ctx, stage, e) {
      const roll = dice(e.grain);
      // What is held begins with a loop from the pads of Minor; what rings, and all that is cold, with one from the clear chords of Space.
      // A breath has a faint tone in it.
      const air = e.layer === 'air', struck = e.rings, likes = struck || air || e.cold > 0.5 ? 'space' : 'minor';
      // The breath itself lies no higher than F5, an octave under a high tone: higher up it would hiss.
      const breathes = e.midi > 77 ? e.midi - 12 : e.midi;
      const first = air ? breaths[Math.floor(roll() * breaths.length)] : nearest(notes, e.midi, (t) => (t.piece === likes ? 0 : 1.6)), second = nearest(notes.filter((t) => t !== first), e.midi, (t) => (t.piece === (air ? 'minor' : first.piece) ? 1.6 : 0));
      const share = air ? IN_BREATH : SECOND * (1 - 0.6 * e.cold), apart = () => (roll() < 0.5 ? -1 : 1) * (APART[0] + (APART[1] - APART[0]) * roll()), exact = 2 ** ((e.midi - second.midi) / 12), off = exact * 2 ** (apart() / 1200), where = roll();
      // The deep tones are open to 600 Hz at least: a small loudspeaker gives nothing below 400 Hz, and would lose them altogether.
      const full = Math.max(e.layer === 'deep' ? 600 : 240, Math.min(2600, e.hz * (1.3 + 5 * e.bright * (1 - 0.4 * e.cold)))), stands = e.at + e.swell, goes = stands + e.stand, long = !air && e.stand + 0.5 * (e.swell + e.fade) > first.loop + 4;
      const open = [[e.at, (struck ? 1.1 : 0.55) * full], [stands, full]], tune = [[stands, off]]; let blend = [[stands, share]], lead = 1;
      // While the tone stands three things drift: how far the filter is open, the share of the second loop, and how far apart the two are tuned, for
      // at an even distance they would beat evenly, and that is a pulse. What is struck loses its light first, as the chords of Space do.
      for (let t = stands + 4 + 4 * roll(); t < goes - 3; t += 4 + 5 * roll()) {
        open.push([t, full * 2 ** (1.1 * roll() - 0.65)]); tune.push([t, exact * 2 ** (apart() / 1200)]);
        if (!air && !long) blend.push([t, share * (0.5 + roll())]);
      }
      const begins = roll();
      if (long) { const a = stands + 0.3 * e.stand, b = stands + 0.7 * e.stand; lead = [[a, 1], [b, share]]; blend = [[a, share], [b, 1]]; } // Held longer than its loop lasts: in the middle the second one takes over, so that nothing comes round.
      if (struck) { const [from, was] = open.at(-1), to = stands + 0.6 * e.fade; for (let k = 1; k <= 10; k++) open.push([from + ((to - from) * k) / 10, was * ((0.45 * full) / was) ** (k / 10)]); } else open.push([e.ends, 0.5 * full]);
      const pan = (roll() < 0.5 ? -1 : 1) * (long ? 0.4 : 0.5 + 0.4 * roll()), heard = heardAt(stage.room, e.far), { dry, wet } = stage.room.send({ hz: e.hz, pan: e.pan, ...heard, breath: air });
      return stage.play({
        from: e.at, to: e.ends, level: coming(e, PEAK[e.layer] * 10 ** (e.db / 20)), pan: e.pan, dry, wet, filter: { open, edge: -5 }, joins: e.joins,
        parts: [{ ring: first.ring, pitch: 2 ** (((air ? breathes : e.midi) - first.midi) / 12), level: lead, at: begins }, { ring: second.ring, pitch: tune, level: blend, pan, at: where }],
      });
    },
  };
}
