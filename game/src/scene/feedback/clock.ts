// scene/feedback/clock.ts — wall-clock time helper.
//
// THREE.Clock.elapsedTime is canvas-scoped and does NOT match performance.now()
// (mixing the two gives negative elapsed values and silently broken timers). Any
// useFrame consumer that needs wall-clock time — and any cross-module timer
// that must agree with it — standardises on this.
export function nowSeconds(): number {
  return performance.now() / 1000;
}
