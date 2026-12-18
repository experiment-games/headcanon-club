import type { Context2D, Point, Vector } from '../types';
import { fillPolygon, projectPoint } from './pixels';

/** The part of the floor that an item lies on. Positions are in tiles from its back corner. */
export interface FloorSurface {
  context: Context2D;
  /** In tiles, after rotation. */
  width: number;
  depth: number;
  /** The tile of the room under the back corner, or null in a picture or preview. */
  tile: Point | null;
  toScreen: (x: number, y: number) => Vector;
  /** Fills the whole surface, except for a margin on every side. */
  fill: (margin: number, colour: string) => void;
}

export function createFloorSurface(
  context: Context2D,
  origin: Vector,
  { width, depth }: { width: number; depth: number },
  tile: Point | null,
): FloorSurface {
  const toScreen = (x: number, y: number) => projectPoint(origin, x, y);

  return {
    context,
    width,
    depth,
    tile,
    toScreen,
    fill(margin, colour) {
      const corners = [
        toScreen(margin, margin),
        toScreen(width - margin, margin),
        toScreen(width - margin, depth - margin),
        toScreen(margin, depth - margin),
      ];

      fillPolygon(context, corners, colour);
    },
  };
}
