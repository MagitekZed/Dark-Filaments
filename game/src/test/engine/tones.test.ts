// Which thing has which tone (sound/tones.ts), and what a hand hears that goes on tapping.
import { describe, expect, it } from 'vitest';
import { SMALL } from '../../scene/components/localGroup/smallOnes';
import { ANSWER, bodyOf, createHand, HAND, hzOf, isKnown, loudAt, ORDER, pitchesOf, shineOf, toneOf, type Pitch, type Step } from '../../sound/tones';

const counted = (name: string, many: number) => Array.from({ length: many }, (_, i) => `${name}${i}`);
/** Every name the scenes send (scene/feedback/heard.ts). */
const NAMES = [
  'sun', ...counted('body', 8), 'belt0', 'belt1', 'comet', 'nothing',
  ...counted('light', 22), 'gas0', 'gas1', 'cluster', 'bubble',
  ...counted('pulsator', 14), 'Sculptor Dwarf', 'Draco Dwarf', 'Orphan Stream', 'Sagittarius Stream', 'lens', 'cloud', 'space',
  'nucleus', 'center', 'sgrB2', 'globular', 'dwarf', ...counted('cloud', 5), ...counted('region', 40), 'arm', 'dust', 'disc',
  'bar', 'region', 'beside', 'fermi-bubbles', 'dark-matter-halo', 'Sagittarius Dwarf', 'Ursa Minor', 'Carina', 'Canes Venatici I', 'Leo I',
  'andromeda', 'triangulum', 'milky-way', 'large-cloud', 'small-cloud', 'ic-10', 'ngc-6822', ...SMALL.map(({ name }) => name),
  'NGC 4945', 'Centaurus A', 'Circinus', 'Messier 83', 'stream', 'hydrogen', 'gas', 'sample',
];
const WHO_ANSWERS = ['andromeda', 'milky-way', 'triangulum', 'large-cloud', 'small-cloud', 'NGC 147', 'Antlia II', 'Fornax Dwarf', 'Cassiopeia II (Andromeda XXX)', 'NGC 185', 'Andromeda IX', 'Andromeda XXII', 'Messier 32'];
const STEPS: readonly Step[] = [0, 1, 2];
/** Half tones above a C, and how far beside a piano's note, in half tones. */
const placeOf = (hz: number) => { const n = 69 + 12 * Math.log2(hz / 440), near = Math.round(n); return { note: ((near % 12) + 12) % 12, off: Math.abs(n - near) }; };
const FIVE = [0, 3, 5, 7, 10];

describe('the tone of a thing', () => {
  it('is known for every name the scenes send', () => {
    expect(NAMES.filter((name) => !isKnown(name))).toEqual([]);
  });

  it('is one of the five notes that fit the music, and so are its fifth, its octave and its overtone', () => {
    expect(hzOf('C4')).toBeCloseTo(261.63, 1);
    for (const of of [...NAMES, 'something nobody knows']) for (const step of STEPS) {
      const { hz, shine } = toneOf(of, step);
      for (const each of [hz, shine.hz]) {
        const { note, off } = placeOf(each);
        expect(FIVE).toContain(note);
        expect(off).toBeLessThan(0.001);
      }
    }
  });

  it('has no overtone that rubs against the five', () => {
    // Only pure multiples: they may lie up to a fiftieth of a half tone beside the piano's note.
    for (const of of NAMES) for (const step of STEPS) {
      const { hz, body } = toneOf(of, step);
      body.forEach((loud, i) => {
        if (!loud) return;
        const { note, off } = placeOf(hz * (i + 1));
        expect(FIVE, `${of}, multiple ${i + 1}`).toContain(note);
        expect(off).toBeLessThan(0.02);
      });
    }
  });

  it('is always the same, also under the other name a galaxy has in T5', () => {
    for (const of of NAMES) expect(toneOf(of)).toEqual(toneOf(of));
    expect(toneOf('Ursa Minor')).toEqual(toneOf('Ursa Minor Dwarf'));
    expect(toneOf('Carina')).toEqual(toneOf('Carina Dwarf'));
    expect(toneOf('something nobody knows')).toEqual(toneOf('something nobody knows'));
  });

  it('is the same for the black sky of T5 whether light is bent in it or not', () => {
    expect(toneOf('dark-matter-halo')).toEqual(toneOf('beside'));
  });

  it('is no louder where nothing is than on the disc beside it', () => {
    expect(toneOf('beside').loud).toBeLessThanOrEqual(toneOf('disc').loud);
    expect(toneOf('gas').loud).toBeLessThan(toneOf('andromeda').loud);
  });

  it('is F for Andromeda, C for the Milky Way and G for Triangulum', () => {
    expect(['andromeda', 'milky-way', 'triangulum'].map((of) => pitchesOf(of)[0])).toEqual(['F3', 'C4', 'G4']);
  });

  it('is deep for what is large and high for what is small', () => {
    const planets = [4, 5, 6, 2, 1, 3, 0, 7].map((n) => toneOf(`body${n}`).hz);
    expect(planets).toEqual([...planets].sort((a, b) => a - b));
    expect(toneOf('sun').hz).toBeLessThan(planets[0]);
    // The small galaxies by the weight of their stars, but for two that have a sound of their own.
    const small = SMALL.filter(({ name }) => name !== 'Antlia II' && name !== 'NGC 147' && !WHO_ANSWERS.includes(name));
    const heavy = small.filter(({ suns }) => suns > 5e7), light = small.filter(({ suns }) => suns < 5e5);
    expect(Math.max(...heavy.map(({ name }) => toneOf(name).hz))).toBeLessThan(Math.min(...light.map(({ name }) => toneOf(name).hz)));
    expect(toneOf('Triangulum IV').loud).toBeLessThan(toneOf('triangulum').loud);
  });

  it('comes slowly from gas, with breath, and never sooner than in 15 thousandths of a second', () => {
    for (const of of ['gas', 'gas0', 'cloud2', 'bubble', 'hydrogen', 'stream', 'beside', 'dust']) {
      expect(toneOf(of).up).toBeGreaterThanOrEqual(0.2);
      expect(toneOf(of).air).toBeGreaterThan(0.4);
    }
    expect(Math.min(...NAMES.map((of) => toneOf(of).up * 0.8))).toBeGreaterThanOrEqual(0.015);
  });

  it('is never harsh: nothing over 5000 Hz', () => {
    for (const of of NAMES) for (const step of STEPS) expect(toneOf(of, step).shine.hz).toBeLessThan(5000);
  });

  it('can be heard on a phone, whose loudspeaker gives nothing under 200 Hz', () => {
    for (const of of NAMES) {
      const { hz, body, loud } = toneOf(of), heard = body.map((v, i) => (hz * (i + 1) > 200 ? v * loud : 0));
      expect(Math.max(...heard), of).toBeGreaterThan(0.015);
    }
  });

  it('is another one for each galaxy that answers, and no two of them are so near that they are rough', () => {
    const all = WHO_ANSWERS.map((of) => toneOf(of).hz).sort((a, b) => a - b);
    expect(new Set(all).size).toBe(WHO_ANSWERS.length);
    for (let i = 1; i < all.length; i++) expect(all[i] - all[i - 1]).toBeGreaterThan(45);
  });
});

describe('the overtones of a glass', () => {
  it('leave out the fifth multiple, and the third one of G', () => {
    for (const pitch of ['C2', 'F2', 'C3', 'F3', 'G3', 'C4'] as Pitch[]) expect(bodyOf(pitch)[4] ?? 0).toBe(0);
    expect(bodyOf('G3')[2]).toBe(0);
  });
  it('lie well above the tone', () => {
    for (const pitch of ['C3', 'F3', 'Bb3', 'Eb4', 'G4', 'C5', 'F6'] as Pitch[]) expect(shineOf(pitch) / hzOf(pitch)).toBeGreaterThan(2.2);
  });
  it('and a high tone need less strength', () => {
    expect(loudAt(1000)).toBeLessThan(loudAt(500));
  });
});

describe('a hand that goes on tapping', () => {
  const tapping = (of: string, every: number, seconds: number) => {
    const hand = createHand();
    return Array.from({ length: Math.round(seconds / every) }, (_, i) => hand.tap(of, 10 + i * every)).filter((tone) => tone !== null);
  };

  it('hears the tone of the thing first, and again after a pause', () => {
    const hand = createHand(), own = toneOf('sun').hz;
    expect(hand.tap('sun', 1)!.hz).toBe(own);
    const next = [2, 3, 4, 5, 6].map((at) => hand.tap('sun', at)!.hz);
    expect(new Set(next).size).toBeGreaterThan(1);
    expect(hand.tap('sun', 6 + HAND.rests + 0.1)!.hz).toBe(own);
    expect(hand.tap('andromeda', 9)!.hz).toBe(toneOf('andromeda').hz);
  });

  it('hears it move between three tones, always in the same uneven order, at home most often', () => {
    const three = pitchesOf('sun').map(hzOf), heard = tapping('sun', 0.4, 30).map(({ hz }) => three.indexOf(hz));
    expect(heard.slice(0, ORDER.length)).toEqual([...ORDER]);
    expect(tapping('sun', 0.4, 30)).toEqual(tapping('sun', 0.4, 30));
    const often = STEPS.map((step) => ORDER.filter((each) => each === step).length);
    expect(often[0]).toBeGreaterThan(often[1]);
    expect(often[1]).toBeGreaterThan(often[2]);
    // No short piece of it comes twice in a row.
    for (let long = 2; long <= 5; long++) for (let i = 0; i + 3 * long <= ORDER.length; i++) {
      const piece = ORDER.slice(i, i + long).join();
      expect([ORDER.slice(i + long, i + 2 * long).join(), ORDER.slice(i + 2 * long, i + 3 * long).join()]).not.toEqual([piece, piece]);
    }
  });

  it('hears quick taps no louder than slow ones, and rounder', () => {
    // What sounds in a second, as strength times strength.
    const strength = (every: number) => tapping('sun', every, 20).reduce((sum, { loud, hz }) => sum + (loud / loudAt(hz)) ** 2, 0) / 20;
    for (const many of [3, 5, 8, 10, 15]) expect(strength(1 / many)).toBeLessThan(strength(0.5) * 1.05);
    const [, , slow] = tapping('sun', 0.5, 3), [, , quick] = tapping('sun', 0.1, 3);
    expect(quick.up).toBeGreaterThan(slow.up * 1.3);
    expect(quick.shine.loud).toBeLessThan(slow.shine.loud * 0.7);
    // Not denser either: never more than seven sounds a second, and the tone does not race.
    expect(tapping('sun', 0.05, 10).length).toBeLessThanOrEqual(70);
    const tones = tapping('sun', 0.05, 10).map(({ hz }) => hz);
    expect(tones.filter((hz, i) => i > 0 && hz !== tones[i - 1]).length).toBeLessThanOrEqual(36);
  });

  it('hears a tap among many a little fainter in the end, but never lets one go unheard', () => {
    const long = tapping('sun', 1, 100), own = toneOf('sun').hz, home = long.filter(({ hz }) => hz === own);
    expect(home.at(-1)!.loud / home[0].loud).toBeGreaterThan(0.7);
    expect(home.at(-1)!.loud / home[0].loud).toBeLessThan(0.85);
    // Two fingers at once on two things.
    const hand = createHand();
    hand.tap('andromeda', 1);
    expect(hand.tap('triangulum', 1)!.loud).toBeGreaterThan(toneOf('triangulum').loud * 0.35);
  });

  it('gets no answer from what still rings, and answers are fainter than what is touched', () => {
    const hand = createHand();
    hand.tap('andromeda', 1);
    expect(hand.answer('andromeda', 1.5)).toBeNull();
    const answer = hand.answer('triangulum', 3)!;
    expect(answer.loud).toBeCloseTo(toneOf('triangulum').loud * ANSWER.loud);
    expect(answer.far).toBe(true);
    expect(hand.answer('triangulum', 3.5)).toBeNull();
    expect(hand.answer('triangulum', 3 + ANSWER.rings + 0.1)).not.toBeNull();
  });
  it('hears no more than some six answers a second, however many come', () => {
    const hand = createHand();
    let heard = 0;
    for (let s = 0; s < 20; s++) WHO_ANSWERS.forEach((of, k) => { if (hand.answer(of, s + 1.4 + ((k * 5) % 13) * 0.26)) heard++; });
    expect(heard / 20).toBeLessThan(6);
    expect(heard / 20).toBeGreaterThan(3);
  });
});
