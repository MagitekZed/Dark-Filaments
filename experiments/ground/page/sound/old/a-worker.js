// a-worker.js: calculates the rings and the echo of a.js beside the picture, so that nothing stands still while it does.
import { LIST, makeRing, makeEcho } from './a-tables.js';
onmessage = ({ data }) => {
  LIST.forEach((ring, index) => { const sides = makeRing(ring); postMessage({ index, sides }, sides.map((s) => s.buffer)); });
  const echo = makeEcho(data); postMessage({ echo }, echo.sides.map((s) => s.buffer));
};
