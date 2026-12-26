// ui/quietLines.ts — what the narrator says when nothing has been bought. The facts behind
// the lines: science-glossary.md. Where there is no line the narrator keeps silent.

/** By tier: spoken after a quiet minute, at most one per visit, each only once in a universe
 *  and in this order (narrator.ts). A save remembers them by tier and number, '4.2': new ones
 *  go to the end of a tier. */
export const QUIET_LINES: Readonly<Record<number, readonly string[]>> = {
  1: [
    'A light comes to us from every side at once. It is older than any star. We were born in it.',
    'All over us, the surface lifts and drops, about every five minutes. There is sound inside us, and it cannot get out.',
    'Some of the water on the Earth is older than we are. It was ice between the stars before we were there to melt it.',
    'An old comet is on its way back to us from beyond Neptune. It will stay a few months, and be gone for seventy years.',
  ],
  2: [
    'The star nearest to us was born about when we were, and burns far more slowly. For it, all of this is still the beginning.',
    'The oldest light is in all of the dark between the stars, a thousand photons to every thimbleful. Wherever we go, it is there before us.',
    'Most of the stars around us have worlds of their own. In their nights, we are one of the stars.',
    'We have been around the galaxy about twenty times. Each time, other stars were beside us.',
    'From the nearest star, we look four years younger. From the farthest of these, sixty. There is nowhere we can be seen as we are.',
  ],
  3: [
    'The stars here had been shining for some eight billion years when our sun began. We had taken that for the beginning.',
    'Millions of years pass in us between one exploding star and the next. This is a quiet year. Nearly all of ours are.',
    'Once, before any star, the oldest light was as warm as a summer day, everywhere. We were there already, thin gas in the dark.',
    'No star has begun in us for about ten billion years. There is no gas left to make one. We have what we have.',
    'The stars here swing out and back through us, some fifty million years to a crossing. Not one of them has ever come to rest.',
    'Nearly every star that has burned out in us still glows. Nothing burns in it now. It is only slow to go cold.',
    'Neutrinos that set out one second after the beginning go through us all the time. To them, we are hardly here.',
  ],
  4: [
    'The star we began as is still here, somewhere in us. From a hundred light-years away, it is already too faint to see.',
    'Between our stars are planets that have none. There may be more of them than there are stars. It is never day there.',
    'Most of the oldest light has touched nothing in almost fourteen billion years. For a little of it, we are the first thing in its way.',
    'A cloud gathers in us for millions of years, until its own young stars drive it apart. Nearly all of its gas begins again.',
    'Some of our stars have exploded, and the light of it is crossing us now. Where it has not arrived, they still shine.',
    'Our stars come from clouds some ten degrees above absolute zero. Nothing that shines in us began warm.',
    'What is left of one of our stars turns eleven times a second. It is slowing down, and what it loses lights the cloud around it.',
  ],
  5: [
    'Most of our stars are small and red. None of their kind has ever burned out. There has not been time.',
    'The oldest light is a little warmer on one side of us than on the other. The warmer side is where we are going.',
    'Waves in space itself are passing through us, so long that each one takes years. We stretch a little, and come back.',
    'In all of us, one new star begins every few weeks. We are old, and not finished.',
    'Left alone, an atom of hydrogen gives off one faint radio wave in eleven million years. We are so many that there is never a pause.',
    'Our stars have shone for thirteen billion years. With all the others, they have not made a tenth of the light that was there before them.',
    'Something disturbed our disk hundreds of millions of years ago. Many of its stars still rise and sink together. We have not settled yet.',
  ],
  6: [
    'Every second, Andromeda falls toward us by about a thousandth of the width of an atom, and we fall about as far toward it. Once, it was moving away from us. This is all that turned it round.',
    'Most of the small galaxies around Andromeda stand on the side that faces us. We do not know why.',
    'When the oldest light set out, everything that is here now was glowing gas, sixteen thousand light-years across and as hot as the surface of a small star. Part of that light is ours.',
    'Light needs two and a half million years to cross this dark. In that time a galaxy turns by about a hundredth of the way round. What reaches us is old, and still nearly true.',
    'The oldest stars of the two great spirals are about the same age. We cannot tell which was the first to shine.',
    'All of these galaxies together are moving at about six hundred kilometers a second, measured against the oldest light. We do not feel it. Everything near us goes along.',
    'There are more than a trillion stars in all of this. Counted at one a second, they would take more than thirty thousand years. We began with one.',
  ],
};

/** The first two of T6 speak from our galaxy, and are left out once Andromeda is ours, too. */
export const quietAfter = (number: string, levels: Readonly<Record<string, number>>): boolean =>
  ['6.1', '6.2'].includes(number) && levels.Andromeda > 0;

/** Spoken on coming back after a minute or more, and after half a day or more: the longer
 *  the absence, the quieter the line. Not written yet. */
export const RETURN_LINES = { short: '', long: '' };
