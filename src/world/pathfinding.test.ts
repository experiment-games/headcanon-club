import { beforeEach, describe, expect, it } from 'vitest';
import { findPath, getFacing } from './pathfinding';
import { addFurniture, switchRoom } from './room';
import { ROOM_SHAPES } from './roomShapes';
import { createRoom } from './state';

beforeEach(() => switchRoom(createRoom(ROOM_SHAPES.big)));

describe('findPath', () => {
  it('walks diagonally through an empty room', () => {
    expect(findPath({ x: 0, y: 0 }, { x: 2, y: 2 })).toEqual([
      { x: 1, y: 1 },
      { x: 2, y: 2 },
    ]);
  });

  it('does not cut corners', () => {
    addFurniture('plant', 1, 0);

    expect(findPath({ x: 0, y: 0 }, { x: 1, y: 1 })).toEqual([
      { x: 0, y: 1 },
      { x: 1, y: 1 },
    ]);
  });

  it('goes to the nearest tile when the target is taken', () => {
    addFurniture('plant', 3, 0);

    expect(findPath({ x: 0, y: 0 }, { x: 3, y: 0 })?.at(-1)).toEqual({ x: 2, y: 0 });
  });

  it('walks onto a seat, but not through it', () => {
    addFurniture('chair', 2, 0);

    expect(findPath({ x: 0, y: 0 }, { x: 2, y: 0 }, true)?.at(-1)).toEqual({ x: 2, y: 0 });
    expect(findPath({ x: 0, y: 0 }, { x: 4, y: 0 })).not.toContainEqual({ x: 2, y: 0 });
  });

  it('returns null for a seat that cannot be reached', () => {
    addFurniture('chair', 0, 0);
    addFurniture('plant', 1, 0);
    addFurniture('plant', 0, 1);

    expect(findPath({ x: 5, y: 5 }, { x: 0, y: 0 }, true)).toBeNull();
  });

  it('returns an empty path when already there', () => {
    expect(findPath({ x: 4, y: 4 }, { x: 4, y: 4 })).toEqual([]);
  });
});

describe('a floor with different heights', () => {
  beforeEach(() => switchRoom(createRoom(ROOM_SHAPES.stage)));

  it('is only crossed over the steps', () => {
    const path = findPath({ x: 8, y: 2 }, { x: 8, y: 3 })!;

    expect(path.at(-1)).toEqual({ x: 8, y: 3 });
    expect(path.filter(({ y }) => y === 3).some(({ x }) => x <= 1)).toBe(true);
  });

  it('is never climbed, not even to a seat', () => {
    addFurniture('table', 0, 3);
    addFurniture('table', 1, 3);
    addFurniture('chair', 8, 3);

    expect(findPath({ x: 8, y: 2 }, { x: 8, y: 3 }, true)).toBeNull();
    expect(findPath({ x: 8, y: 2 }, { x: 8, y: 5 })?.every(({ y }) => y <= 2)).toBe(true);
  });

  it('does not matter to someone who flies', () => {
    expect(findPath({ x: 8, y: 2 }, { x: 8, y: 3 }, false, true)).toEqual([{ x: 8, y: 3 }]);
  });
});

describe('getFacing', () => {
  it('turns in steps of 45 degrees', () => {
    expect([getFacing(1, 0), getFacing(1, 1), getFacing(0, 1), getFacing(-1, 0), getFacing(0, -1)]).toEqual([
      0, 1, 2, 4, 6,
    ]);
  });
});
