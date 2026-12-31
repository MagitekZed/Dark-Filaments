// node measure/cost.mjs : what the sound costs, in percent of one core of this computer, rendered as fast as possible. "sound" is work that has to be done in the very moment,
// "planning" lies ready two seconds ahead. The numbers are for the computer they were measured on; what counts is how they stand to one another.
import { render } from './kit.mjs';
const job = (label, more, opts = {}) => ({ label, kind: 'b', seconds: 40, ...more, opts: { place: 6, visit: 3, ...opts } }), say = ({ label }, { sound, planning }) => label && console.log(label.padEnd(62), `${sound.toFixed(2).padStart(6)} % sound ${planning.toFixed(2).padStart(6)} % planning`);
const heard = { deeds: [[5, 'echo', true], [10, 'echo', false]] }, twice = [];
await render([job('', { seconds: 15 }), // The first one is slow: the browser is still getting ready.
  job('new echo, from the pieces, high point', {}), job('  one thread', {}, { place: 9 }), job('  made by the browser', { kind: 'a' }), job('  both together', { kind: 'both' }),
  job('old echo, from the pieces, high point', {}, { old: true }), job('  one thread', {}, { place: 9, old: true }), job('  made by the browser', { kind: 'a' }, { old: true }), job('  both together', { kind: 'both' }, { old: true }),
  job('new echo at 192000 numbers a second', { rate: 192000, seconds: 20 }), job('old echo at 192000 numbers a second', { rate: 192000, seconds: 20 }, { old: true })], say);
await render([job('', { seconds: 60, ...heard }), job('', { seconds: 120, ...heard })], (_, one) => twice.push(one.sound));
console.log(`new echo, in the second minute after the old one was heard      ${(2 * twice[1] - twice[0]).toFixed(2).padStart(4)} % sound`);
