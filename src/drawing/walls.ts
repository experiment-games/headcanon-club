import type { Context2D, Vector, WallSide, WallSpan } from '../types';
import { shadeColour } from './colour';
import { fillPolygon, projectPoint } from './pixels';

/** The screen position of a point on a wall: tiles from the back corner, and pixels above the floor. */
export function projectWallPoint(origin: Vector, side: WallSide, distance: number, height: number): Vector {
  return side === 'left' ? projectPoint(origin, 0, distance, height) : projectPoint(origin, distance, 0, height);
}

/** The left wall gets less light than the right one. */
export function shadeWall(side: WallSide, colour: string): string {
  return side === 'left' ? shadeColour(colour, -0.12) : colour;
}

/**
 * The part of a wall that an item hangs on. Positions across it are in tiles from its left edge on the screen,
 * so that nothing is mirrored on the left wall, where the distance from the back corner grows to the left.
 */
export interface WallSurface extends WallSpan {
  context: Context2D;
  toScreen: (across: number, height: number) => Vector;
  fill: (left: number, right: number, bottom: number, top: number, colour: string) => void;
}

export function createWallSurface(context: Context2D, origin: Vector, span: WallSpan): WallSurface {
  const { side, start, end } = span;

  const toScreen = (across: number, height: number) =>
    projectWallPoint(origin, side, side === 'left' ? end - across : start + across, height);

  return {
    ...span,
    context,
    toScreen,
    fill(left, right, bottom, top, colour) {
      const corners = [toScreen(left, bottom), toScreen(right, bottom), toScreen(right, top), toScreen(left, top)];
      fillPolygon(context, corners, colour);
    },
  };
}
