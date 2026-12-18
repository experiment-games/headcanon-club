import { ROOM_DEPTH, ROOM_WIDTH } from '../config';
import type { Spot, WallPoint, WallSide, WallSpan } from '../types';

/** Items on a wall snap to half tiles, like the stripes of the wallpaper. */
const STEPS_PER_TILE = 2;

function getWallLength(side: WallSide): number {
  return side === 'left' ? ROOM_DEPTH : ROOM_WIDTH;
}

/** The part of the wall that an item covers, or null if nothing can hang at this spot. */
export function getWallSpan({ depth }: { depth: number }, { x, y, rotation }: Spot): WallSpan | null {
  // Items look away from the wall, so each wall has only one possible rotation.
  const isOnLeftWall = rotation === 0 && x === 0;
  const isOnRightWall = rotation === 1 && y === 0;

  if (!isOnLeftWall && !isOnRightWall) {
    return null;
  }

  const side = isOnLeftWall ? 'left' : 'right';
  const start = isOnLeftWall ? y : x;
  const end = start + depth;
  const isWithinWall = start >= 0 && end <= getWallLength(side);

  return isWithinWall && Number.isInteger(start * STEPS_PER_TILE) ? { side, start, end } : null;
}

/** Where an item hangs when its middle is as close as possible to a point. */
export function getNearestWallSpot({ depth }: { depth: number }, { side, distance }: WallPoint): Spot {
  const snapped = Math.round((distance - depth / 2) * STEPS_PER_TILE) / STEPS_PER_TILE;
  const start = Math.max(0, Math.min(getWallLength(side) - depth, snapped));

  return side === 'left' ? { x: 0, y: start, rotation: 0 } : { x: start, y: 0, rotation: 1 };
}
