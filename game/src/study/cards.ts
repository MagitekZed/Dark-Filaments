// study/cards.ts — the cards of T6 for the trial page, in the author's order: the texts recommended in the plan
// (t6/plan/texts.final.json) and the prices of its slate (slate.json). Written by tools/mkcards.mjs.

import type { Card } from './levels';

export interface CardText { name: Card; levels: number; cost: number; growth: number; /** What each level adds to the progress line. */ line_: number; text: string; line: string }
export const TEXTS: readonly CardText[] = [
  { name: 'Local Group Coupling', levels: 9, cost: 300000000000, growth: 1.3, line_: 0,
    text: 'Gravitational interaction binding the Milky Way, Andromeda, and more than a hundred smaller galaxies into one group.',
    line: 'Light from nearly every other galaxy reaches us redder than it set out. Andromeda\'s reaches us a little bluer. Behind its light, Andromeda is coming, too.' },
  { name: 'Circumgalactic Medium', levels: 12, cost: 350000000000, growth: 1.12, line_: 0,
    text: 'Diffuse gas surrounding a galaxy far beyond its disk, detected around Andromeda out to nearly two million light-years.',
    line: 'Andromeda\'s gas reaches out more than half the distance between us, beyond the farthest of its known stars. If ours reaches as far, we have been touching it all this time.' },
  { name: 'Classical Novae', levels: 6, cost: 600000000000, growth: 1.25, line_: 0,
    text: 'Eruptions on white dwarfs, caused by the fusion of hydrogen drawn from a close companion star.',
    line: 'About once a week, a star in Andromeda flares up and fades again. It happens in us nearly as often, but our own dust hides much of it. We see Andromeda\'s better than our own.' },
  { name: 'Magellanic Clouds', levels: 1, cost: 1500000000000, growth: 1, line_: 7.65625,
    text: 'Two irregular galaxies near the Milky Way, the larger containing the Tarantula Nebula, the most luminous star-forming region of the Local Group.',
    line: 'The two Clouds came nearest to us less than a hundred million years ago, probably for the first time. We thought they had always been with us.' },
  { name: 'Dwarf Galaxies', levels: 8, cost: 1600000000000, growth: 1.09, line_: 2.5,
    text: 'Galaxies of about a thousand to several billion stars, by number the most common type.',
    line: 'Most galaxies are small, like this one. Every large one was, once. So were we.' },
  { name: 'Magellanic Stream', levels: 3, cost: 5500000000000, growth: 1.05, line_: 0,
    text: 'Gas drawn out of the Magellanic Clouds, spanning together with its Leading Arm about two hundred degrees of the sky.',
    line: 'The two Clouds passed through each other, and this gas was left between them. Some of our young stars began in it, and have never been in either Cloud.' },
  { name: 'Andromeda', levels: 1, cost: 5000000000000, growth: 1, line_: 30,
    text: 'The largest galaxy of the Local Group, a spiral of about a trillion stars, two and a half million light-years from the Milky Way.',
    line: 'There is the galaxy we were. This light left it two and a half million years ago and has crossed all this dark, from us to us. We are the largest thing we have ever been.' },
  { name: 'Triangulum', levels: 1, cost: 2000000000000, growth: 1, line_: 20,
    text: 'The third-largest galaxy of the Local Group, a spiral without a central bulge, about sixty thousand light-years across.',
    line: 'More than a third of Triangulum\'s disk is still gas, and new stars are beginning all through it. It is as old as the rest of us, and its brightest stars are all new.' },
  { name: 'NGC 604', levels: 1, cost: 7000000000000, growth: 1, line_: 0,
    text: 'An HII region in the Triangulum Galaxy, about thirteen hundred light-years across, ionized by more than two hundred massive stars.',
    line: 'Around the star we began as, this gas would have stayed dark. Here, more than two hundred young stars light it, all thirteen hundred light-years of it.' },
  { name: 'Tidal Streams', levels: 9, cost: 5500000000000, growth: 1.06, line_: 0,
    text: 'Stars stripped from smaller galaxies by the tides of a larger one, strung out along their former orbits.',
    line: 'Streams like this were small galaxies. Even Andromeda\'s brightest is about a thousand times fainter than the darkest night sky, and each was found star by star. Nothing here is too faint to belong to us.' },
  { name: 'Council of Giants', levels: 4, cost: 2800000000000, growth: 1.1, line_: 5,
    text: 'Large galaxies arranged in a ring around the Local Group, at a radius of about twelve million light-years.',
    line: 'The next large galaxies are about twelve million light-years away. They stand in a ring around us, and none of them is ours. From there, we are two bright spirals, close together.' },
];
/** The arrival's line, in its two breaths: the second comes when Andromeda stands whole. */
export const ARRIVAL_LINE = ['For ten million light-years in every direction, there are only two galaxies this large. We are one of them.', 'There is the other.'] as const;
/** What the progress line of the tier needs in all. */
export const THRESHOLD = 97.65625;
