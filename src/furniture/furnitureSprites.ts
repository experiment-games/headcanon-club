import { TILE_HALF_HEIGHT, TILE_HALF_WIDTH } from '../config';
import { createModelSprites } from '../drawing/modelSprites';
import type { Area } from '../drawing/paint';
import type { Sprite, Vector } from '../types';
import type { SolidDefinition, SurroundingPart } from './definition';
import { getFootprint, rotatePoint } from './geometry';
import { buildModel, PARTS } from './model';

/** What people can be in has a second layer that is drawn in front of them. */
type Layer = 0 | 1;

/** The part of an item that is equally far from the camera, in one layer. It is only as large as what is on it. */
export interface FurnitureSprite extends Sprite {
  /** Where the back corner of the item is, from the top left corner of the sprite. It can be outside of it. */
  originX: number;
  originY: number;
  /** How much closer to the camera its tiles are than the back tile of the item: x + y in tiles. */
  tileDepth: number;
  layer: Layer;
}

/** Space above the floor for the tallest item in a room. */
const DEFAULT_HEIGHT = 62;

/** Keeps the surface of a part that ends where two tiles meet on its own tile. */
const TILE_MARGIN = 1e-3;

const spriteCache = new Map<string, FurnitureSprite[]>();

function getLayer(part: SurroundingPart | undefined, rotation: number): Layer {
  switch (part) {
    case 'back':
      return rotation >= 2 ? 1 : 0;
    case 'left':
      return rotation === 1 || rotation === 2 ? 1 : 0;
    case 'right':
      return rotation === 0 || rotation === 3 ? 1 : 0;
    case 'front':
      return rotation <= 1 ? 1 : 0;
    case 'top':
      return 1;
    default:
      return 0;
  }
}

/** Finds the tile under a point. What sticks out of the item belongs to the tile next to it. */
function limitToTiles(position: number, tileCount: number): number {
  return Math.max(0, Math.min(tileCount - 1, Math.floor(position - TILE_MARGIN)));
}

function createSprites(
  definition: SolidDefinition,
  rotation: number,
  variant: number,
  frame: number,
  hasSnow: boolean,
): FurnitureSprite[] {
  const footprint = getFootprint(definition, rotation);
  const { width, depth } = footprint;
  const { height = DEFAULT_HEIGHT, depthBelow = 0 } = definition;
  const origin: Vector = [depth * TILE_HALF_WIDTH + 1, height + 1];
  const backwards = (4 - rotation) % 4;

  const sprites = createModelSprites(buildModel(definition, variant, frame), {
    width: (width + depth) * TILE_HALF_WIDTH + 2,
    height: height + depthBelow + (width + depth) * TILE_HALF_HEIGHT + 3,
    origin,
    toScene: ([x, y]) => rotatePoint(x, y, rotation, definition),
    toModel: ([x, y]) => rotatePoint(x, y, backwards, footprint),
    // From back to front, because an outline goes on the last sprite that it touches.
    spriteCount: (width + depth - 1) * 2,
    getSpriteIndex(modelLayer, x, y) {
      const tileDepth = limitToTiles(x, width) + limitToTiles(y, depth);

      return tileDepth * 2 + getLayer(PARTS[modelLayer], rotation);
    },
    hasSnow,
    isTrimmed: true,
  });

  return sprites.map(
    ({ canvas, mask, width: spriteWidth, height: spriteHeight, index, left, top }): FurnitureSprite => ({
      canvas,
      mask,
      width: spriteWidth,
      height: spriteHeight,
      originX: origin[0] - left,
      originY: origin[1] - top,
      tileDepth: Math.floor(index / 2),
      layer: index % 2 ? 1 : 0,
    }),
  );
}

/** The smallest area that all sprites of an item fit in, in pixels from its back corner. */
export function getSpritesArea(sprites: Pick<FurnitureSprite, 'originX' | 'originY' | 'width' | 'height'>[]): Area {
  const left = Math.min(...sprites.map(({ originX }) => -originX));
  const top = Math.min(...sprites.map(({ originY }) => -originY));
  const right = Math.max(...sprites.map(({ originX, width }) => width - originX));
  const bottom = Math.max(...sprites.map(({ originY, height }) => height - originY));

  return { left, top, width: right - left, height: bottom - top };
}

/** The sprites that make up a solid item, from back to front. */
export function getFurnitureSprites(
  definition: SolidDefinition & { id: string },
  rotation: number,
  variant: number,
  frame: number,
  hasSnow = false,
): FurnitureSprite[] {
  const key = [definition.id, rotation, variant, frame, hasSnow].join('|');
  let sprites = spriteCache.get(key);

  if (!sprites) {
    sprites = createSprites(definition, rotation, variant, frame, hasSnow);
    spriteCache.set(key, sprites);
  }

  return sprites;
}
