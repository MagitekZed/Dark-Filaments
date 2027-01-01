// test/yield.ts — runs before every unit test file (vitest.config.ts) and hands the event loop back after each test.
//
// Many tests here are one long calculation, and tests that follow each other are joined only by microtasks. Without this a file
// of them blocks its worker for as long as it lasts, and after 60 seconds of that Vitest gives up ("Timeout calling onTaskUpdate")
// and fails the run although every test has passed. It happens first on the slower computer at GitHub. What is left to
// see to: no single test may come near 60 seconds there, and it takes about twice as long there as here.

import { afterEach } from 'vitest';

const real = setImmediate; // Some tests put a clock of their own in its place.
afterEach(() => new Promise<void>((resolve) => void real(resolve)));
