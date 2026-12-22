import { beforeEach } from 'vitest';
import { createRandom } from './random';

// Every test gets the same random numbers in every run, so that a test fails on every computer or on none. Run the
// tests with other numbers in TEST_SEED to find tests that only pass by luck.
const SEED = Number(import.meta.env.TEST_SEED ?? 1);

// Also for what is picked while the files of the game load.
Math.random = createRandom(SEED);

beforeEach(() => {
  Math.random = createRandom(SEED);
});
