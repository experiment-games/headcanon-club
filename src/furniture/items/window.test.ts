import { describe, expect, it } from 'vitest';
import { createWallSurface } from '../../drawing/walls';
import { getDarkness, getSky } from '../../rendering/sky';
import type { Context2D, WallSide } from '../../types';
import window from './window';

const NOON = 12;
const HOURS = Array.from({ length: 24 }, (_value, hour) => hour);

/** Accepts everything that a window draws with, and ignores it. */
const context = new Proxy({}, { get: () => () => {}, set: () => true }) as Context2D;

/** The heights of the buildings in a window, from left to right on the screen. */
function getSkyline(side: WallSide, start: number, hour: number, hasSnow = false): number[] {
  const wall = createWallSurface(context, [0, 0], { side, position: 0, start, end: start + window.depth });
  const heights: number[] = [];

  wall.fill = (left, right, bottom, top) => {
    const isBuilding = bottom === window.glass.bottom && right - left === 0.25;

    if (isBuilding) {
      heights.push(top - bottom);
    }
  };

  window.draw(wall, { trim: '#ffffff', sky: getSky(hour), darkness: getDarkness(hour), hasSnow, now: 0 });

  return heights;
}

describe('the skyline in a window', () => {
  it.each(['left', 'right'] as const)('is the same at every hour on a %s wall', (side) => {
    const skyline = getSkyline(side, 2, NOON);
    expect(skyline).toHaveLength(8);
    expect(new Set(skyline).size).toBeGreaterThan(1);

    for (const hour of HOURS) {
      expect(getSkyline(side, 2, hour)).toEqual(skyline);
    }
  });

  it('continues in a window further along the wall', () => {
    expect(getSkyline('right', 2.5, NOON).slice(0, -2)).toEqual(getSkyline('right', 2, NOON).slice(2));

    // On a left wall, further along is to the left on the screen.
    expect(getSkyline('left', 2.5, NOON).slice(2)).toEqual(getSkyline('left', 2, NOON).slice(0, -2));
  });

  it('is the same under snow', () => {
    expect(getSkyline('right', 2, NOON, true)).toEqual(getSkyline('right', 2, NOON));
  });

  it('depends on the side of the wall', () => {
    expect(getSkyline('left', 2, NOON)).not.toEqual(getSkyline('right', 2, NOON));
  });
});
