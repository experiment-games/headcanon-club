import { TILE_HALF_HEIGHT, TILE_HALF_WIDTH } from '../config';
import { createSpriteCanvas } from '../drawing/canvas';
import { createFloorSurface } from '../drawing/floors';
import { createWallSurface } from '../drawing/walls';
import type { Vector, WallSide } from '../types';
import type { FlatDefinition, Surroundings, WallDefinition, WallSurroundings } from './definition';
import { getFootprint } from './geometry';

/** A drawing of one item, with room for an outline around it. */
export interface ItemImage {
  canvas: HTMLCanvasElement;
  /** Where the spot of the item is inside the image, at floor height. */
  originX: number;
  originY: number;
}

export function createFlatImage(definition: FlatDefinition, rotation: number, variant: number): ItemImage {
  const { width, depth } = getFootprint(definition, rotation);
  const origin: Vector = [depth * TILE_HALF_WIDTH + 1, 1];
  const { canvas, context } = createSpriteCanvas(
    (width + depth) * TILE_HALF_WIDTH + 2,
    (width + depth) * TILE_HALF_HEIGHT + 2,
  );
  const floor = createFloorSurface(context, origin, { width, depth }, null);
  const surroundings: Surroundings = {
    musicOn: false,
    beat: 0,
    isDark: false,
    hasSnow: false,
    now: 0,
    isCalm: false,
  };
  definition.draw(floor, surroundings, variant);
  definition.drawMoving?.(floor, surroundings, variant);

  return { canvas, originX: origin[0], originY: origin[1] };
}

export function createWallImage(
  definition: WallDefinition,
  side: WallSide,
  surroundings: WallSurroundings,
  variant: number,
): ItemImage {
  const { depth, bottom, top } = definition;
  const origin: Vector = [side === 'left' ? depth * TILE_HALF_WIDTH + 1 : 1, top + 1];
  const { canvas, context } = createSpriteCanvas(
    depth * TILE_HALF_WIDTH + 2,
    top - bottom + depth * TILE_HALF_HEIGHT + 2,
  );
  const wall = createWallSurface(context, origin, { side, position: 0, start: 0, end: depth });
  definition.draw(wall, surroundings, variant);
  definition.drawMoving?.(wall, surroundings, variant);

  return { canvas, originX: origin[0], originY: origin[1] };
}
