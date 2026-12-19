import { TILE_HALF_HEIGHT, TILE_HALF_WIDTH } from '../config';
import { projectWallPoint } from '../drawing/walls';
import type { Vector, WallPlane, WallPoint, WallSpan } from '../types';
import { getWallColumns } from '../world/roomShapes';
import { room } from '../world/state';
import { view } from './view';

/** The screen position of a point on a wall. */
export function toWallScreen(plane: WallPlane, distance: number, height: number): Vector {
  return projectWallPoint([view.originX, view.originY], plane, distance, height);
}

/** The wall that is straight above or below a column of the screen, or else the one closest to it. There are none outside. */
function findWallAt(column: number): WallSpan | undefined {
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

  return { wall, distance, height: floorY - screenY };
}
