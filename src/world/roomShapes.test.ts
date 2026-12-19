import { describe, expect, it } from 'vitest';
import { findPath } from './pathfinding';
import { isInsideRoom, switchRoom } from './room';
import { CASTLE_HALL_SHAPE, getWallColumns, ROOM_SHAPES } from './roomShapes';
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
    { side: 'left', position: 0, start: 4, end: 11 },
    { side: 'right', position: 4, start: 0, end: 4 },
    { side: 'left', position: 4, start: 0, end: 4 },
    { side: 'right', position: 0, start: 4, end: 11 },
  ]);
});
