import { describe, expect, it } from 'vitest';
import type { Vector } from '../types';
import { grounds } from '../world/state';
import { getPinPositions } from './mapPicture';

/** The picture is twice as wide as it is high, so distances down count for half. */
function getDistances(points: Vector[]): number[] {
  const pins = getPinPositions(grounds.shape, points);

  return pins.flatMap((pin, i) =>
    pins.slice(i + 1).map((other) => Math.hypot(other.left - pin.left, (other.top - pin.top) / 2)),
  );
}

describe('the pins on the map', () => {
  it('stay where they are if there is space between them', () => {
    const [near] = getPinPositions(grounds.shape, [[5, 5]]);
    const [same] = getPinPositions(grounds.shape, [
      [5, 5],
      [30, 30],
    ]);

    expect(same).toEqual(near);
  });

  it('move apart if they would cover each other', () => {
    const distances = getDistances([
      [29, 12],
      [35, 13],
      [42, 16],
    ]);

    expect(Math.min(...distances)).toBeGreaterThan(0.105);
  });
});
