import { TILE_HALF_HEIGHT, TILE_HALF_WIDTH } from '../config';
import { createSpriteCanvas } from '../drawing/canvas';
import { createWallSurface } from '../drawing/walls';
import type { Vector, WallSide } from '../types';
import type { FlatDefinition, WallDefinition, WallSurroundings } from './catalogue';
import { getFootprint } from './geometry';

/** A drawing of one item, with room for an outline around it. */
export interface ItemImage {
  canvas: HTMLCanvasElement;
  /** Where the spot of the item is inside the image, at floor height. */
  originX: number;
  originY: number;
}

export function createFlatImage(definition: FlatDefinition, rotation: number): ItemImage {
  const { width, depth } = getFootprint(definition, rotation);
  const origin: Vector = [depth * TILE_HALF_WIDTH + 1, 1];
  const { canvas, context } = createSpriteCanvas(
    (width + depth) * TILE_HALF_WIDTH + 2,
    (width + depth) * TILE_HALF_HEIGHT + 2,
  );
  definition.draw(context, origin, width, depth, null, { musicOn: false, beat: 0 });

  return { canvas, originX: origin[0], originY: origin[1] };
}

export function createWallImage(definition: WallDefinition, side: WallSide, surroundings: WallSurroundings): ItemImage {
  const { depth, bottom, top } = definition;
  const origin: Vector = [side === 'left' ? depth * TILE_HALF_WIDTH + 1 : 1, top + 1];
  const { canvas, context } = createSpriteCanvas(
    depth * TILE_HALF_WIDTH + 2,
    top - bottom + depth * TILE_HALF_HEIGHT + 2,
  );
  definition.draw(createWallSurface(context, origin, { side, position: 0, start: 0, end: depth }), surroundings);

  return { canvas, originX: origin[0], originY: origin[1] };
}
