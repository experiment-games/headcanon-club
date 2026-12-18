import type { Spot, WallPoint, WallSpan } from '../types';

/** Items on a wall snap to half tiles, like the stripes of the wallpaper. */
const STEPS_PER_TILE = 2;

export function isSnapped({ start }: WallSpan): boolean {
  return Number.isInteger(start * STEPS_PER_TILE);
}

/** The part of a wall that an item covers, or null if it doesn't look away from a wall. The room may have no wall there. */
export function getWallSpan({ depth }: { depth: number }, { x, y, rotation }: Spot): WallSpan | null {
  switch (rotation) {
    case 0:
      return { side: 'left', position: x, start: y, end: y + depth };
    case 1:
      return { side: 'right', position: y, start: x, end: x + depth };
    default:
      return null;
  }
}

/** Where an item hangs when its middle is as close as possible to a point. */
export function getNearestWallSpot({ depth }: { depth: number }, { wall, distance }: WallPoint): Spot {
  const snapped = Math.round((distance - depth / 2) * STEPS_PER_TILE) / STEPS_PER_TILE;
  const start = Math.max(wall.start, Math.min(wall.end - depth, snapped));

  return wall.side === 'left'
    ? { x: wall.position, y: start, rotation: 0 }
    : { x: start, y: wall.position, rotation: 1 };
}
