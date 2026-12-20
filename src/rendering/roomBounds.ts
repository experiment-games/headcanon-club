import { TILE_HALF_HEIGHT, TILE_HALF_WIDTH, WALL_HEIGHT } from '../config';
import type { RoomShape, Vector } from '../types';
import { hasTile } from '../world/roomShapes';

export interface Bounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export const FLOOR_THICKNESS = 6;

/** Space around a room for the thickness of its walls, and for what stands on top of them. */
export const IMAGE_MARGIN = 14;

export function listTiles(shape: RoomShape): Vector[] {
  return shape.tiles.flatMap((row, y) =>
    [...row].flatMap((_letter, x): Vector[] => (hasTile(shape, x, y) ? [[x, y]] : [])),
  );
}

/** How far a room reaches on the screen from its tile 0,0, which doesn't have to be part of the room. */
export function getRoomBounds(shape: RoomShape): Bounds {
  const tiles = listTiles(shape);
  const columns = tiles.map(([x, y]) => x - y);
  const rows = tiles.map(([x, y]) => x + y);

  return {
    left: (Math.min(...columns) - 1) * TILE_HALF_WIDTH,
    right: (Math.max(...columns) + 1) * TILE_HALF_WIDTH,
    top: Math.min(...rows) * TILE_HALF_HEIGHT - shape.highestFloor - WALL_HEIGHT,
    bottom: (Math.max(...rows) + 2) * TILE_HALF_HEIGHT + FLOOR_THICKNESS,
  };
}
