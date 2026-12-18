import type { Context2D, Vector, WallPlane, WallSide, WallSpan } from '../types';
import { shadeColour } from './colour';
import { fillPolygon, projectPoint } from './pixels';

/** The screen position of a point on a wall, given the screen position of tile 0,0. */
export function projectWallPoint(
  origin: Vector,
  { side, position }: WallPlane,
  distance: number,
  height: number,
): Vector {
  return side === 'left'
    ? projectPoint(origin, position, distance, height)
    : projectPoint(origin, distance, position, height);
}

/** The left wall gets less light than the right one. */
export function shadeWall(side: WallSide, colour: string): string {
  return side === 'left' ? shadeColour(colour, -0.12) : colour;
}

/**
 * The part of a wall that an item hangs on. Positions across it are in tiles from its left edge on the screen,
 * so that nothing is mirrored on a left wall, where y grows to the left.
 */
export interface WallSurface extends WallSpan {
  context: Context2D;
  toScreen: (across: number, height: number) => Vector;
  fill: (left: number, right: number, bottom: number, top: number, colour: string) => void;
}

export function createWallSurface(context: Context2D, origin: Vector, span: WallSpan): WallSurface {
  const { side, start, end } = span;

  const toScreen = (across: number, height: number) =>
    projectWallPoint(origin, span, side === 'left' ? end - across : start + across, height);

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
