import { describe, expect, it } from 'vitest';
import { createGlide } from './glide';

const FRAME = 1 / 60;
const FAR = 500;

describe('createGlide', () => {
  it('follows something that moves without falling behind', () => {
    const glide = createGlide();

    for (let i = 0; i < 60; i++) {
      expect(glide.follow([i * 2, i], i * FRAME, FAR)).toEqual([i * 2, i]);
    }
  });

  it('takes a moment to get to another place, also if that moves', () => {
    const glide = createGlide();
    glide.follow([0, 0], 0, FAR);
    let [lastX] = glide.follow([100, 0], FRAME, FAR);

    expect(lastX).toBeLessThan(20);

    for (let i = 2; i < 90; i++) {
      const [x] = glide.follow([100 + i, 0], i * FRAME, FAR);

      expect(x).toBeGreaterThan(lastX);
      lastX = x;
    }

    expect(lastX).toBeCloseTo(189, 0);
  });

  it('goes there at once if it is too far away', () => {
    const glide = createGlide();
    glide.follow([0, 0], 0, FAR);

    expect(glide.follow([FAR + 1, 0], FRAME, FAR)).toEqual([FAR + 1, 0]);
  });

  it('looks straight at a target if asked to', () => {
    const glide = createGlide();
    glide.follow([0, 0], 0, FAR);

    expect(glide.snapTo([100, 0], FRAME)).toEqual([100, 0]);
    expect(glide.follow([100, 0], FRAME * 2, FAR)).toEqual([100, 0]);
  });
});
