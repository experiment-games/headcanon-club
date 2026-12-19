import { describe, expect, it } from 'vitest';
import { CASTLE_SHAPE, GROUNDS_SHAPE, PIRATE_COVE_SHAPE, SPORTS_GROUNDS_SHAPE } from './outdoorShapes';
import { getOutskirts, type OuterTile, OUTSKIRTS_REACH } from './outskirts';
import { STRAIGHT_DIRECTIONS } from './pathfinding';
import { hasTile, isWater } from './roomShapes';

function findTile(tiles: OuterTile[], x: number, y: number): OuterTile | undefined {
  return tiles.find((tile) => tile.x === x && tile.y === y);
}

describe.each([GROUNDS_SHAPE, SPORTS_GROUNDS_SHAPE, CASTLE_SHAPE, PIRATE_COVE_SHAPE])(
  'the land around the $name',
  (shape) => {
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
        for (let y = 0; y < shape.depth; y++) {
          const neighbours = hasTile(shape, x, y) ? STRAIGHT_DIRECTIONS : [];

          for (const [stepX, stepY] of neighbours) {
            const isCovered = hasTile(shape, x + stepX, y + stepY) || findTile(tiles, x + stepX, y + stepY);

            expect(isCovered, `${x + stepX},${y + stepY}`).toBeTruthy();
          }
        }
      }
    });
  },
);

it('is only sea around an island', () => {
  expect(new Set(getOutskirts(PIRATE_COVE_SHAPE).map(({ ground }) => ground))).toEqual(new Set(['sea']));
});

describe('the land around the club grounds', () => {
  const tiles = getOutskirts(GROUNDS_SHAPE);

  it('continues the path at the gate as a lane', () => {
    expect(findTile(tiles, 8, GROUNDS_SHAPE.depth + 3)?.ground).toBe('lane');
    expect(findTile(tiles, 6, GROUNDS_SHAPE.depth + 3)?.ground).not.toBe('lane');
  });

  it('continues the road to the castle', () => {
    expect(findTile(tiles, GROUNDS_SHAPE.width + 3, 6)?.ground).toBe('lane');
  });

  it('continues the lake', () => {
    expect(findTile(tiles, 33, 27)?.ground).toBe('water');
  });

  it('goes on as high as the place next to it', () => {
    expect(findTile(tiles, 5, GROUNDS_SHAPE.depth + 2)?.floor.height).toBe(GROUNDS_SHAPE.highestFloor);
    expect(findTile(tiles, GROUNDS_SHAPE.width + 3, 6)?.floor.height).toBe(0);
    expect(findTile(tiles, 11, GROUNDS_SHAPE.depth + 2)?.floor).toEqual(GROUNDS_SHAPE.floors.at(-1)![11]);
  });

  it('has water that is equally high everywhere', () => {
    const waterTiles = tiles.filter(({ ground }) => isWater(ground));

    expect(new Set(waterTiles.map(({ floor }) => floor.height))).toEqual(new Set([0]));
  });

  it('starts with a meadow next to grass', () => {
    expect(findTile(tiles, -1, 15)?.ground).toBe('meadow');
  });

  it('only limits how tall things are in front of the place', () => {
    expect(findTile(tiles, -3, 3)?.clearance).toBe(Infinity);
    expect(findTile(tiles, 10, -3)?.clearance).toBe(Infinity);
    expect(findTile(tiles, 5, GROUNDS_SHAPE.depth)?.clearance).toBeLessThan(20);
    expect(findTile(tiles, 5, GROUNDS_SHAPE.depth + 11)?.clearance).toBeGreaterThan(80);
  });
});
