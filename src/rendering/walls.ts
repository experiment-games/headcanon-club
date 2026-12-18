import { fillPolygon } from '../drawing/pixels';
import type { Context2D, Vector } from '../types';
import { toScreen } from './view';

/** The left wall runs along the y axis, the right wall along the x axis. */
export type WallSide = 'left' | 'right';

/** The screen position of a point on a wall: tiles from the back corner, and pixels above the floor. */
export function toWallScreen(side: WallSide, distance: number, height: number): Vector {
  return side === 'left' ? toScreen(0, distance, height) : toScreen(distance, 0, height);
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
