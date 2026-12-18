import { describe, expect, it } from 'vitest';
import type { BoxBounds } from '../types';
import { cutToTile } from './geometry';

const FOOTPRINT = { width: 1, depth: 2 };

function createBox(minY: number, maxY: number): BoxBounds {
  return { minX: 0.1, minY, minZ: 0, maxX: 0.9, maxY, maxZ: 8 };
}

describe('cutting a box to a tile', () => {
  it('divides a box that covers two tiles where the tiles meet', () => {
    const box = createBox(0.1, 1.9);
    expect(cutToTile(box, [0, 0], FOOTPRINT)).toEqual(createBox(0.1, 1));
    expect(cutToTile(box, [0, 1], FOOTPRINT)).toEqual(createBox(1, 1.9));
  });

  it('leaves nothing on a tile that the box does not reach', () => {
    expect(cutToTile(createBox(0.1, 1), [0, 1], FOOTPRINT)).toBeNull();
    expect(cutToTile(createBox(1, 1.9), [0, 0], FOOTPRINT)).toBeNull();
  });

  it('keeps what sticks out of the item', () => {
    const box = createBox(-0.2, 2.2);
    expect(cutToTile(box, [0, 0], FOOTPRINT)).toEqual(createBox(-0.2, 1));
    expect(cutToTile(box, [0, 1], FOOTPRINT)).toEqual(createBox(1, 2.2));
  });
});
