// sound/ground/worker.ts — the Worker of the ground: calculates its sound beside the picture (calculate.ts).

import { attend, type ToWorker } from './calculate';

// A message to itself comes after those that are waiting. A timer would do the same, and lose 4 ms each time.
const { port1, port2 } = new MessageChannel();
let next: (() => void) | null = null;
port1.onmessage = () => next?.();

const answer = attend((message, transfer) => postMessage(message, { transfer: transfer as ArrayBuffer[] }), (what) => {
  next = what;
  port2.postMessage(null);
});
onmessage = ({ data }: MessageEvent<ToWorker>) => answer(data);
