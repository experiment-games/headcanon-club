import { TILE_HALF_HEIGHT, TILE_HALF_WIDTH } from '../config';
import { createModelSprites } from '../drawing/modelSprites';
import { createSculptor, type Model } from '../drawing/solids';
import type { Sprite, Vector } from '../types';
import type { SolidDefinition, SurroundingPart } from './definition';
import { getFootprint, rotatePoint } from './geometry';

/** What people can be in has a second layer that is drawn in front of them. */
type Layer = 0 | 1;

/** The part of an item that is equally far from the camera, in one layer. */
export interface FurnitureSprite extends Sprite {
  /** Where the back corner of the item is inside the sprite. */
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

/** The layers of the model are indexes in this list. */
const PARTS: (SurroundingPart | undefined)[] = [undefined, 'back', 'left', 'right', 'front', 'top'];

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

function buildModel(definition: SolidDefinition, variant: number, frame: number): Model {
  const { model, sculptor } = createSculptor();

  const shapes = {
    ...sculptor,
    startShape: (part?: SurroundingPart) => sculptor.startShape(PARTS.indexOf(part)),
  };
  definition.build(shapes, variant, frame);

  return model;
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
  const { height = DEFAULT_HEIGHT } = definition;
  const origin: Vector = [depth * TILE_HALF_WIDTH + 1, height + 1];
  const backwards = (4 - rotation) % 4;

  const sprites = createModelSprites(buildModel(definition, variant, frame), {
    width: (width + depth) * TILE_HALF_WIDTH + 2,
    height: height + (width + depth) * TILE_HALF_HEIGHT + 3,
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
  });

  return sprites
    .map((sprite, i): FurnitureSprite => ({
      ...sprite,
      originX: origin[0],
      originY: origin[1],
      tileDepth: Math.floor(i / 2),
      layer: i % 2 ? 1 : 0,
    }))
    .filter(({ mask }) => mask.some((value) => value > 0));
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
