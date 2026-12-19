import { describe, expect, it } from 'vitest';
import { findPath } from './pathfinding';
import { isInsideRoom, switchRoom } from './room';
import { CASTLE_SHAPE, GROUNDS_SHAPE, PIRATE_COVE_SHAPE, SPORTS_GROUNDS_SHAPE } from './outdoorShapes';
import {
  CASTLE_HALL_SHAPE,
  createShape,
  getFloorHeight,
  getHeightOn,
  getWallColumns,
  getWallHeight,
  hasTile,
  isStepLevel,
  ROOM_SHAPES,
} from './roomShapes';
import { createRoom } from './state';

describe.each([...Object.values(ROOM_SHAPES), CASTLE_HALL_SHAPE])('the shape $name', (shape) => {
  it('has rows of the same length', () => {
    expect(new Set(shape.tiles.map((row) => row.length)).size).toBe(1);
  });

  it('has one wall behind every column of the screen, so that no wall hides the floor', () => {
    const columns = shape.walls.map(getWallColumns);

    columns.slice(1).forEach(({ left }, i) => expect(left).toBe(columns[i].right));
  });

  it('has a left wall behind the door', () => {
    const { x, y } = shape.door;
    const isBehindDoor = shape.walls.some(
      ({ side, position, start, end }) => side === 'left' && position === x && y >= start && y < end,
    );

    expect(isBehindDoor).toBe(true);
  });

  it('can be walked through completely', () => {
    switchRoom(createRoom(shape));

    for (let x = 0; x < shape.width; x++) {
      for (let y = 0; y < shape.depth; y++) {
        if (isInsideRoom(x, y)) {
          expect(findPath(shape.door, { x, y })?.at(-1) ?? shape.door).toEqual({ x, y });
        }
      }
    }
  });
});

it('finds the walls around a nook', () => {
  expect(ROOM_SHAPES.nook.walls).toEqual([
    { side: 'left', position: 0, start: 4, end: 11, base: 0 },
    { side: 'right', position: 4, start: 0, end: 4, base: 0 },
    { side: 'left', position: 4, start: 0, end: 4, base: 0 },
    { side: 'right', position: 0, start: 4, end: 11, base: 0 },
  ]);
});

describe.each([
  ...Object.values(ROOM_SHAPES),
  CASTLE_HALL_SHAPE,
  GROUNDS_SHAPE,
  SPORTS_GROUNDS_SHAPE,
  CASTLE_SHAPE,
  PIRATE_COVE_SHAPE,
])('the floor of the shape $name', (shape) => {
  it('has a height for every tile', () => {
    expect(shape.floors.map((row) => row.length)).toEqual(shape.tiles.map((row) => row.length));
  });

  it('never gets higher towards the front, where it would hide who is behind it', () => {
    for (let y = 0; y < shape.depth; y++) {
      for (let x = 0; x < shape.width; x++) {
        for (const [front, end] of [
          [
            { x: x + 1, y },
            { x: x + 1, y: y + 1 },
          ],
          [
            { x, y: y + 1 },
            { x: x + 1, y: y + 1 },
          ],
        ]) {
          if (hasTile(shape, x, y) && hasTile(shape, front.x, front.y)) {
            for (const corner of [front, end]) {
              const height = getHeightOn(shape, front, corner.x, corner.y);

              expect(height, `${x},${y}`).toBeLessThanOrEqual(getHeightOn(shape, { x, y }, corner.x, corner.y));
            }
          }
        }
      }
    }
  });

  it('is level at the door', () => {
    expect(shape.floors[shape.door.y][shape.door.x]).toMatchObject({ slopeX: 0, slopeY: 0 });
  });
});

describe('steps', () => {
  const shape = createShape('test', {
    name: 'Test',
    door: { x: 0, y: 0 },
    tiles: ['#####', '#####'],
    levels: ['22>>0', '22000'],
  });

  it('go down evenly from one level to the next', () => {
    expect([1.5, 2, 2.5, 3, 3.5, 4.5].map((x) => getFloorHeight(shape, x, 0.5))).toEqual([16, 16, 12, 8, 4, 0]);
  });

  it('are the only way down', () => {
    expect(isStepLevel(shape, { x: 1, y: 0 }, { x: 2, y: 0 })).toBe(true);
    expect(isStepLevel(shape, { x: 3, y: 0 }, { x: 4, y: 0 })).toBe(true);
    expect(isStepLevel(shape, { x: 1, y: 1 }, { x: 2, y: 1 })).toBe(false);
    expect(isStepLevel(shape, { x: 2, y: 0 }, { x: 2, y: 1 })).toBe(false);
  });

  it('have a wall that starts where they do, and ends as high as all others', () => {
    const walls = shape.walls.filter(({ side }) => side === 'right');

    expect(walls).toMatchObject([
      { start: 0, end: 4, base: 16 },
      { start: 4, end: 5, base: 0 },
    ]);
    expect(new Set(walls.map((wall) => wall.base + getWallHeight(shape, wall))).size).toBe(1);
  });

  it('need a level at both ends', () => {
    expect(() => createShape('test', { name: 'Test', door: { x: 0, y: 0 }, tiles: ['###'], levels: ['1>>'] })).toThrow(
      'Steps need a level',
    );
  });
});
