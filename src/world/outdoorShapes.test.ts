import { describe, expect, it } from 'vitest';
import { CASTLE_SHAPE, GROUNDS_SHAPE, PIRATE_COVE_SHAPE, SPORTS_GROUNDS_SHAPE } from './outdoorShapes';
import { getGround, hasTile, isInsideShape } from './roomShapes';

describe.each([GROUNDS_SHAPE, SPORTS_GROUNDS_SHAPE, CASTLE_SHAPE, PIRATE_COVE_SHAPE])('$name', (shape) => {
  it('has rows of the same length, with only letters that stand for a kind of ground', () => {
    expect(new Set(shape.tiles.map((row) => row.length)).size).toBe(1);

    for (let y = 0; y < shape.depth; y++) {
      for (let x = 0; x < shape.width; x++) {
        expect(hasTile(shape, x, y), `${x},${y}`).toBe(getGround(shape, x, y) !== null);
      }
    }
  });

  it('has no walls', () => {
    expect(shape.walls).toEqual([]);
  });

  it('lets people come in on land', () => {
    expect(isInsideShape(shape, shape.door.x, shape.door.y)).toBe(true);
  });
});

it('keeps everyone out of the water', () => {
  expect(getGround(GROUNDS_SHAPE, 28, 18)).toBe('water');
  expect(isInsideShape(GROUNDS_SHAPE, 28, 18)).toBe(false);
  expect(getGround(PIRATE_COVE_SHAPE, 0, 0)).toBe('sea');
  expect(isInsideShape(PIRATE_COVE_SHAPE, 0, 0)).toBe(false);
});
