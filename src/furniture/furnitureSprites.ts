import { TILE_HALF_HEIGHT, TILE_HALF_WIDTH } from '../config';
import { createModelSprites } from '../drawing/modelSprites';
import { createSculptor, type Model } from '../drawing/solids';
import type { Sprite, Vector } from '../types';
import type { SeatPart, SolidDefinition } from './definition';
import { getFootprint, listTiles, rotatePoint } from './geometry';

/** Seats have a second layer that is drawn in front of whoever is sitting. */
type Layer = 0 | 1;

/** The part of an item that stands on one tile, in one layer. */
export interface FurnitureSprite extends Sprite {
  /** Where the back corner of the item is inside the sprite. */
  originX: number;
  originY: number;
  /** How much closer to the camera its tile is than the back tile of the item: x + y in tiles. */
  tileDepth: number;
  layer: Layer;
}

/** Space above the floor for the tallest item. */
const MAXIMUM_HEIGHT = 62;

/** Keeps the surface of a part that ends where two tiles meet on its own tile. */
const TILE_MARGIN = 1e-3;

/** The layers of the model are indexes in this list. */
const SEAT_PARTS: (SeatPart | undefined)[] = [undefined, 'back', 'leftArm', 'rightArm'];

const spriteCache = new Map<string, FurnitureSprite[]>();

function getLayer(seatPart: SeatPart | undefined, rotation: number): Layer {
  switch (seatPart) {
    case 'back':
      return rotation >= 2 ? 1 : 0;
    case 'leftArm':
      return rotation === 1 || rotation === 2 ? 1 : 0;
    case 'rightArm':
      return rotation === 0 || rotation === 3 ? 1 : 0;
    default:
      return 0;
  }
}

function buildModel(definition: SolidDefinition, variant: number, frame: number): Model {
  const { model, sculptor } = createSculptor();

  const shapes = {
    ...sculptor,
    startShape: (seatPart?: SeatPart) => sculptor.startShape(SEAT_PARTS.indexOf(seatPart)),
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
): FurnitureSprite[] {
  const footprint = getFootprint(definition, rotation);
  const { width, depth } = footprint;
  const origin: Vector = [depth * TILE_HALF_WIDTH + 1, MAXIMUM_HEIGHT + 1];
  const backwards = (4 - rotation) % 4;

  // From back to front, because an outline goes on the last sprite that it touches.
  const tileDepths = listTiles(footprint)
    .map(([x, y]) => ({ x, y, tileDepth: x + y }))
    .sort((first, second) => first.tileDepth - second.tileDepth);

  const sprites = createModelSprites(buildModel(definition, variant, frame), {
    width: (width + depth) * TILE_HALF_WIDTH + 2,
    height: MAXIMUM_HEIGHT + (width + depth) * TILE_HALF_HEIGHT + 3,
    origin,
    toScene: ([x, y]) => rotatePoint(x, y, rotation, definition),
    toModel: ([x, y]) => rotatePoint(x, y, backwards, footprint),
    spriteCount: tileDepths.length * 2,
    getSpriteIndex(modelLayer, x, y) {
      const tileX = limitToTiles(x, width);
      const tileY = limitToTiles(y, depth);
      const tileIndex = tileDepths.findIndex((tile) => tile.x === tileX && tile.y === tileY);

      return tileIndex * 2 + getLayer(SEAT_PARTS[modelLayer], rotation);
    },
  });

  return sprites
    .map((sprite, i): FurnitureSprite => ({
      ...sprite,
      originX: origin[0],
      originY: origin[1],
      tileDepth: tileDepths[Math.floor(i / 2)].tileDepth,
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
): FurnitureSprite[] {
  const key = [definition.id, rotation, variant, frame].join('|');
  let sprites = spriteCache.get(key);

  if (!sprites) {
    sprites = createSprites(definition, rotation, variant, frame);
    spriteCache.set(key, sprites);
  }

  return sprites;
}
