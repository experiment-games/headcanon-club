import { describe, expect, it } from 'vitest';
import { getOutskirts, type OuterTile, OUTSKIRTS_REACH } from './outskirts';
import { STRAIGHT_DIRECTIONS } from './pathfinding';
import { PUBLIC_ROOMS } from './publicRooms';
import { createShape, hasTile, isWater } from './roomShapes';
import { pirateCove } from './state';

const OUTDOOR_SHAPES = PUBLIC_ROOMS.map(({ room }) => room.shape).filter(({ isOutdoors }) => isOutdoors);

/** A hill with a path over it to the front, steps down to the right, and a lake there. */
const HILL = createShape('hill', {
  name: 'Hill',
  door: [2, 5],
  isOutdoors: true,
  tiles: [',,==,,,,', ',,==,,,,', ',,==,,,,', ',,==,,~~', ',,==,,~~', ',,==,,~~'],
  levels: ['2222>>00', '2222>>00', '2222>>00', '2222>>00', '2222>>00', '2222>>00'],
});

function findTile(tiles: OuterTile[], x: number, y: number): OuterTile | undefined {
  return tiles.find((tile) => tile.x === x && tile.y === y);
}

describe.each(OUTDOOR_SHAPES)('the land around the $name', (shape) => {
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
});

it('is only sea around an island', () => {
  expect(new Set(getOutskirts(pirateCove.shape).map(({ ground }) => ground))).toEqual(new Set(['sea']));
});

describe('the land around a hill', () => {
  const tiles = getOutskirts(HILL);

  it('continues a path that reaches the edge as a lane', () => {
    expect(findTile(tiles, 2, HILL.depth + 3)?.ground).toBe('lane');
    expect(findTile(tiles, 0, HILL.depth + 3)?.ground).not.toBe('lane');
  });

  it('continues a lake', () => {
    expect(findTile(tiles, 7, HILL.depth + 3)?.ground).toBe('water');
  });

  it('goes on as high as the place next to it', () => {
    expect(findTile(tiles, 1, HILL.depth + 2)?.floor.height).toBe(HILL.highestFloor);
    expect(findTile(tiles, HILL.width + 2, 1)?.floor.height).toBe(0);
    expect(findTile(tiles, 4, HILL.depth + 2)?.floor).toEqual(HILL.floors.at(-1)![4]);
  });

  it('has water that is equally high everywhere', () => {
    const waterTiles = tiles.filter(({ ground }) => isWater(ground));

    expect(new Set(waterTiles.map(({ floor }) => floor.height))).toEqual(new Set([0]));
  });

  it('starts with a meadow next to grass', () => {
    expect(findTile(tiles, -1, 2)?.ground).toBe('meadow');
  });

  it('only limits how tall things are in front of the place', () => {
    expect(findTile(tiles, -3, 3)?.clearance).toBe(Infinity);
    expect(findTile(tiles, 3, -3)?.clearance).toBe(Infinity);
    expect(findTile(tiles, 1, HILL.depth)?.clearance).toBeLessThan(20);
    expect(findTile(tiles, 1, HILL.depth + 11)?.clearance).toBeGreaterThan(80);
  });
});

describe('the city around the top of a tower', () => {
  const TOWER = createShape('tower', {
    name: 'Tower',
    door: [0, 0],
    isOutdoors: true,
    tiles: ['pppppp', 'rrrrrr', 'pppppp', 'pp,,pp', 'pppppp'],
    levels: ['000000', '000000', '000000', '000000', '000000'],
  });
  const tiles = getOutskirts(TOWER);

  it('is far below it on all sides', () => {
    expect(new Set(tiles.map(({ ground }) => ground))).toEqual(new Set(['city']));
    expect(Math.max(...tiles.map(({ floor }) => floor.height))).toBeLessThan(-100);
  });

  it('has a bridge straight ahead of a road, at both ends, and nowhere else', () => {
    expect(findTile(tiles, 9, 1)?.bridgeFrom).toEqual({ x: 5, y: 1 });
    expect(findTile(tiles, -4, 1)?.bridgeFrom).toEqual({ x: 0, y: 1 });
    expect(tiles.filter(({ y, bridgeFrom }) => bridgeFrom && y !== 1)).toEqual([]);
  });
});
