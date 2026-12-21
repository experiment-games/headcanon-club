import { fillPolygon, projectPoint } from '../drawing/pixels';
import type { Character, Context2D, Point, Vector } from '../types';
import { getFloorUnder, getPosition } from '../world/characters';
import { getFloorHeight, getHeightOn, hasTile } from '../world/roomShapes';
import { room } from '../world/state';
import { TILE_HALF_HEIGHT, TILE_HALF_WIDTH, WALL_HEIGHT } from '../config';

/** How the room fits on the screen. Everything is in low-resolution pixels, which are scaled up by a whole number. */
export interface View {
  scale: number;
  width: number;
  height: number;
  /** Where the back corner of the room is. */
  originX: number;
  originY: number;
}

export const view: View = { scale: 2, width: 0, height: 0, originX: 0, originY: 0 };

/** The screen position of a point in the room (x and y in tiles, and z in pixels above the floor there). */
export function toScreen(x: number, y: number, z = 0): Vector {
  return projectPoint([view.originX, view.originY], x, y, z + getFloorHeight(room.shape, x, y));
}

/** Where a point of a tile is on the screen, on the floor, which can slope. 0 and 1 are the edges along x and y. */
export function getTileCorner(tile: Point, acrossX: number, acrossY: number): Vector {
  const x = tile.x + acrossX;
  const y = tile.y + acrossY;

  return projectPoint([view.originX, view.originY], x, y, getHeightOn(room.shape, tile, x, y));
}

/** Fills a diamond in the middle of a tile, which slopes along with it. Half of its width is at most 16 pixels. */
export function fillTile(context: Context2D, tile: Point, halfWidth: number, colour: string): void {
  const start = (1 - halfWidth / TILE_HALF_WIDTH) / 2;
  const end = 1 - start;
  const corners: Vector[] = [
    getTileCorner(tile, start, start),
    getTileCorner(tile, end, start),
    getTileCorner(tile, end, end),
    getTileCorner(tile, start, end),
  ];

  fillPolygon(context, corners, colour);
}

/** Whether any part of an area on the floor is in the view, or of the wall behind it. */
export function isAreaInView({ x, y }: Point, { width, depth }: { width: number; depth: number }): boolean {
  const origin: Vector = [view.originX, view.originY];
  const [left] = projectPoint(origin, x, y + depth);
  const [right] = projectPoint(origin, x + width, y);
  const [, top] = projectPoint(origin, x, y, room.shape.highestFloor + WALL_HEIGHT);
  const [, bottom] = projectPoint(origin, x + width, y + depth);

  return right >= 0 && left <= view.width && bottom >= 0 && top <= view.height;
}

/** The point at a screen position that is this high, in pixels. */
export function getPointAt(screenX: number, screenY: number, height: number): Point {
  const acrossTiles = (screenX - view.originX) / TILE_HALF_WIDTH;
  const downTiles = (screenY - view.originY + height) / TILE_HALF_HEIGHT;

  return { x: (acrossTiles + downTiles) / 2, y: (downTiles - acrossTiles) / 2 };
}

/** The tile at a screen position. It may be outside the room. The side of a higher floor belongs to its tile. */
export function getTileAt(screenX: number, screenY: number): Point {
  const toTile = ({ x, y }: Point) => ({ x: Math.floor(x), y: Math.floor(y) });

  // Goes away from the camera, until it comes to a floor.
  for (let height = room.shape.highestFloor; height > 0; height--) {
    const point = getPointAt(screenX, screenY, height);
    const tile = toTile(point);

    if (hasTile(room.shape, tile.x, tile.y) && getFloorHeight(room.shape, point.x, point.y) >= height) {
      return tile;
    }
  }

  return toTile(getPointAt(screenX, screenY, 0));
}

/** The screen position of a character's feet. */
export function getCharacterPosition(character: Character): Vector {
  const [x, y] = getPosition(character);

  return projectPoint([view.originX, view.originY], x + 0.5, y + 0.5, getFloorUnder(character));
}
