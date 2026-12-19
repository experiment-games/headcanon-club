import type { GroundKind, Point } from '../types';
import { findPath, isPassable } from './pathfinding';
import { getGround } from './roomShapes';
import { room } from './state';

// For tests. They look for a place that is right for them, so that they still work after someone changes a room.

/** Finds the first tile of the current room that is right. */
export function findPlace(isRight: (tile: Point) => boolean): Point {
  const { width, depth } = room.shape;

  for (let i = 0; i < width * depth; i++) {
    const tile = { x: i % width, y: Math.floor(i / width) };

    if (isRight(tile)) {
      return tile;
    }
  }

  throw new Error(`There is no such place in ${room.shape.name}`);
}

/** Whether someone can walk to a tile from where people come in. */
export function isReachable({ x, y }: Point): boolean {
  const { door } = room.shape;
  const end = findPath(door, { x, y })?.at(-1) ?? door;

  return isPassable(x, y, false) && end.x === x && end.y === y;
}

/** Whether a tile and everything around it are made of this kind of ground. */
export function isSurroundedBy(ground: GroundKind, { x, y }: Point): boolean {
  return [-1, 0, 1].every((stepX) =>
    [-1, 0, 1].every((stepY) => getGround(room.shape, x + stepX, y + stepY) === ground),
  );
}
