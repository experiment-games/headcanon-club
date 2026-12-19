import { describe, expect, it } from 'vitest';
import { GROUNDS_SHAPE, SPORTS_GROUNDS_SHAPE } from './outdoorShapes';
import { getOutskirts, type OuterTile, OUTSKIRTS_REACH } from './outskirts';
import { hasTile } from './roomShapes';

function findTile(tiles: OuterTile[], x: number, y: number): OuterTile | undefined {
  return tiles.find((tile) => tile.x === x && tile.y === y);
}

describe.each([GROUNDS_SHAPE, SPORTS_GROUNDS_SHAPE])('the land around the $name', (shape) => {
  const tiles = getOutskirts(shape);

  it('is only where the place is not', () => {
    expect(tiles.some(({ x, y }) => hasTile(shape, x, y))).toBe(false);
  });

  it('has every tile once, no further away than it reaches', () => {
    expect(new Set(tiles.map(({ x, y }) => `${x},${y}`)).size).toBe(tiles.length);
    expect(Math.max(...tiles.map(({ distance }) => distance))).toBeLessThanOrEqual(OUTSKIRTS_REACH);
  });

  it('surrounds the place', () => {
    for (let x = 0; x < shape.width; x++) {
      expect(findTile(tiles, x, -1) ?? hasTile(shape, x, -1)).toBeTruthy();
      expect(findTile(tiles, x, shape.depth)).toBeDefined();
    }
  });
});

describe('the land around the club grounds', () => {
  const tiles = getOutskirts(GROUNDS_SHAPE);

  it('continues the path at the gate as a lane', () => {
    expect(findTile(tiles, 16, GROUNDS_SHAPE.depth + 3)?.ground).toBe('lane');
    expect(findTile(tiles, 14, GROUNDS_SHAPE.depth + 3)?.ground).not.toBe('lane');
  });

  it('continues the lake', () => {
    expect(findTile(tiles, 33, 27)?.ground).toBe('water');
  });

  it('starts with a meadow next to grass', () => {
    expect(findTile(tiles, -1, 15)?.ground).toBe('meadow');
  });

  it('only limits how tall things are in front of the place', () => {
    expect(findTile(tiles, -3, 3)?.clearance).toBe(Infinity);
    expect(findTile(tiles, 10, -3)?.clearance).toBe(Infinity);
    expect(findTile(tiles, 10, GROUNDS_SHAPE.depth)?.clearance).toBeLessThan(20);
    expect(findTile(tiles, 10, GROUNDS_SHAPE.depth + 6)?.clearance).toBeGreaterThan(80);
  });
});
