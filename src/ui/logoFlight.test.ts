import { describe, expect, it } from 'vitest';
import { listLogoSpots } from './logoFlight';

const LARGE = { left: 431, top: 200, size: 6 };
const SMALL = { left: 16, top: 17, size: 1 };

describe('listLogoSpots', () => {
  const spots = listLogoSpots(LARGE, SMALL, 14);

  it('goes from one place to the other', () => {
    expect(spots).toHaveLength(14);
    expect(spots[0]).toEqual(LARGE);
    expect(spots.at(-1)).toEqual(SMALL);
  });

  it('only has whole sizes on whole pixels', () => {
    for (const { left, top, size } of spots) {
      expect([left, top, size].every(Number.isInteger)).toBe(true);
    }
  });

  it('never gets larger on the way, and has every size', () => {
    const sizes = spots.map(({ size }) => size);
    expect(sizes).toEqual([...sizes].sort((first, second) => second - first));
    expect(new Set(sizes)).toEqual(new Set([6, 5, 4, 3, 2, 1]));
  });
});
