import { TILE_HALF_HEIGHT, TILE_HALF_WIDTH } from '../config';
import { projectWallPoint } from '../drawing/walls';
import type { RoomShape, Vector, Wall, WallPlane, WallPoint, WallSpan } from '../types';
import { findWall, getWallColumns } from '../world/roomShapes';
import { room } from '../world/state';
import { raiseOrigin } from './ledges';
import { view } from './view';

/** The origin to draw a part of a wall from, so that its heights start at the floor along it. */
export function getWallOrigin(origin: Vector, shape: RoomShape, span: WallSpan): Vector {
  return raiseOrigin(origin, findWall(shape, span, span.start)?.base ?? 0);
}

/** The screen position of a point on a wall, with its height from the base of the wall. */
export function toWallScreen(plane: WallPlane, distance: number, height: number): Vector {
  const base = findWall(room.shape, plane, distance)?.base ?? 0;

  return projectWallPoint([view.originX, view.originY], plane, distance, base + height);
}

/** The wall that is straight above or below a column of the screen, or else the one closest to it. There are none outside. */
function findWallAt(column: number): Wall | undefined {
  const { walls } = room.shape;

  return walls.find((wall) => column < getWallColumns(wall).right) ?? walls.at(-1);
}

/** The point on the walls at a screen position. It may be above, below or past the end of the wall. Null outside. */
export function getWallPointAt(screenX: number, screenY: number): WallPoint | null {
  const column = (screenX - view.originX) / TILE_HALF_WIDTH;
  const wall = findWallAt(column);

  if (!wall) {
    return null;
  }

  const distance = wall.side === 'left' ? wall.position - column : wall.position + column;
  const floorY = view.originY + (wall.position + distance) * TILE_HALF_HEIGHT;

  return { wall, distance, height: floorY - wall.base - screenY };
}
