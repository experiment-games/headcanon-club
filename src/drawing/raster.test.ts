import { describe, expect, it } from 'vitest';
import type { Vector } from '../types';
import { Raster } from './raster';

const SQUARE: Vector[] = [
  [0, 0],
  [4, 0],
  [4, 4],
  [0, 4],
];

describe('filling a raster', () => {
  it('keeps the surface that is closest to the camera, in any order', () => {
    const raster = new Raster<string>(4, 4);
    raster.fill(SQUARE, [2, 2, 2, 2], 'front');
    raster.fill(SQUARE, [1, 1, 1, 1], 'back');

    expect(new Set(raster.surfaces)).toEqual(new Set(['front']));
  });

  it('lets surfaces stick through each other', () => {
    const raster = new Raster<string>(4, 4);
    raster.fill(SQUARE, [2, 2, 2, 2], 'flat');
    raster.fill(SQUARE, [0, 4, 4, 0], 'sloped');

    expect(raster.surfaces.slice(0, 4)).toEqual(['flat', 'flat', 'sloped', 'sloped']);
  });

  it('ignores what falls outside', () => {
    const raster = new Raster<string>(2, 2);
    raster.fill(SQUARE, [1, 1, 1, 1], 'large');

    expect(raster.surfaces).toEqual(['large', 'large', 'large', 'large']);
    expect(raster.getIndex(2, 0)).toBe(-1);
  });
});
