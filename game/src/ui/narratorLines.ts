// ui/narratorLines.ts — what the narrator says on arriving in a tier, by that tier. A tier
// without a line is reached in silence. (The lines for purchases are with the upgrades, in
// engine/data.ts.)

export const TIER_UP_LINES: Readonly<Record<number, string>> = {
  2:
    'There are others. ' +
    'A thousand solar masses of stars, within sixty light-years. ' +
    'We are no longer just one sun.',
  3:
    'We are inside something we cannot see. ' +
    'The stars we can count are the small part. ' +
    'The rest holds.',
  4:
    'The arm turns. ' +
    'We are part of a larger turning now. ' +
    'Ten billion suns, quietly held.',
  5:
    'The pinwheel takes shape. ' +
    'Two hundred billion stars and the dust between them. ' +
    'From the inside, a galaxy looks like home. ' +
    'We can feel the next gravity already.',
};
