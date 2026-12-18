import { TILE_HALF_HEIGHT, TILE_HALF_WIDTH } from '../config';
import { fillPolygon } from '../drawing/pixels';
import { projectWallPoint } from '../drawing/walls';
import type { Context2D, Vector, WallPoint, WallSide } from '../types';
import { view } from './view';

/** The screen position of a point on a wall: tiles from the back corner, and pixels above the floor. */
export function toWallScreen(side: WallSide, distance: number, height: number): Vector {
  return projectWallPoint([view.originX, view.originY], side, distance, height);
}

/** The point on the walls at a screen position. It may be above, below or past the end of the wall. */
export function getWallPointAt(screenX: number, screenY: number): WallPoint {
  const across = (screenX - view.originX) / TILE_HALF_WIDTH;
  const distance = Math.abs(across);

  return {
    side: across < 0 ? 'left' : 'right',
    distance,
    height: view.originY + distance * TILE_HALF_HEIGHT - screenY,
  };
}

/** Fills a rectangle on a wall. */
export function fillWall(
  context: Context2D,
  side: WallSide,
  start: number,
  end: number,
  bottom: number,
  top: number,
  colour: string,
): void {
  const corners = [
    toWallScreen(side, start, bottom),
    toWallScreen(side, end, bottom),
    toWallScreen(side, end, top),
    toWallScreen(side, start, top),
  ];

  fillPolygon(context, corners, colour);
}
