import { fillPolygon, projectPoint } from '../drawing/pixels';
import type { Character, Context2D, Point, Vector } from '../types';
import { getPosition } from '../world/characters';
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

/** The screen position of a point in the room (x and y in tiles, z in pixels). */
export function toScreen(x: number, y: number, z = 0): Vector {
  return projectPoint([view.originX, view.originY], x, y, z);
}

/** Fills a diamond in the middle of a tile. The sizes are in pixels. */
export function fillTile(
  context: Context2D,
  { x, y }: Point,
  halfWidth: number,
  halfHeight: number,
  colour: string,
): void {
  const [screenX, top] = toScreen(x, y);
  const middle = top + TILE_HALF_HEIGHT;

  fillPolygon(
    context,
    [
      [screenX, middle - halfHeight],
      [screenX + halfWidth, middle],
      [screenX, middle + halfHeight],
      [screenX - halfWidth, middle],
    ],
    colour,
  );
}

/** Whether any part of an area on the floor is in the view, or of the wall behind it. */
export function isAreaInView({ x, y }: Point, { width, depth }: { width: number; depth: number }): boolean {
  const [left] = toScreen(x, y + depth);
  const [right] = toScreen(x + width, y);
  const [, top] = toScreen(x, y, WALL_HEIGHT);
  const [, bottom] = toScreen(x + width, y + depth);

  return right >= 0 && left <= view.width && bottom >= 0 && top <= view.height;
}

/** The tile at a screen position. It may be outside the room. */
export function getTileAt(screenX: number, screenY: number): Point {
  const acrossTiles = (screenX - view.originX) / TILE_HALF_WIDTH;
  const downTiles = (screenY - view.originY) / TILE_HALF_HEIGHT;

  return { x: Math.floor((acrossTiles + downTiles) / 2), y: Math.floor((downTiles - acrossTiles) / 2) };
}

/** The screen position of a character's feet. */
export function getCharacterPosition(character: Character): Vector {
  const [x, y] = getPosition(character);

  return toScreen(x + 0.5, y + 0.5);
}
