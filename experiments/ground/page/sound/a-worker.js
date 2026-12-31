// a-worker.js: calculates the rings of a.js beside the picture, so that nothing stands still while it does.
import { LIST, makeRing } from './a-tables.js';
onmessage = () => LIST.forEach((ring, index) => { const sides = makeRing(ring); postMessage({ index, sides }, sides.map((s) => s.buffer)); });
