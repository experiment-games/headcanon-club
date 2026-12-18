import { TILE_HALF_HEIGHT, TILE_HALF_WIDTH } from '../config';
import { createSpriteCanvas } from '../drawing/canvas';
import { sortBackToFront } from '../drawing/depthSort';
import { drawBox, outlineLayers } from '../drawing/pixels';
import type { BoxBounds, Fill, Sprite, Vector } from '../types';
import type { DrawShape, SeatPart, SolidDefinition } from './catalogue';
import { getFootprint, rotatePoint } from './geometry';

/** Seats have a second layer that is drawn in front of whoever is sitting. */
export const LAYERS = [0, 1] as const;
export type Layer = (typeof LAYERS)[number];

export interface FurnitureSprite extends Sprite {
  /** Where the back corner of the item is inside the sprite. */
  originX: number;
  originY: number;
  /** Size in tiles after rotation. */
  footprintWidth: number;
  footprintDepth: number;
}

type BoxPart = BoxBounds & { fill: Fill; seatPart?: SeatPart; draw?: undefined };
type ShapePart = BoxBounds & { draw: DrawShape; seatPart?: undefined };
type Part = BoxPart | ShapePart;

/** Space above the floor for the tallest item. */
const MAXIMUM_HEIGHT = 62;
const TOLERANCE = 1e-6;

const spriteCache = new Map<string, FurnitureSprite | null>();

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

function isBehind(part: Part, other: Part): boolean {
  return (
    part.maxX <= other.minX + TOLERANCE || part.maxY <= other.minY + TOLERANCE || part.maxZ <= other.minZ + TOLERANCE
  );
}

function collectParts(definition: SolidDefinition, state: number, frame: number): Part[] {
  const parts: Part[] = [];

  definition.build(
    (minX, minY, minZ, maxX, maxY, maxZ, fill, seatPart) => {
      parts.push({ minX, minY, minZ, maxX, maxY, maxZ, fill, seatPart });
    },
    (minX, minY, minZ, maxX, maxY, maxZ, draw) => {
      parts.push({ minX, minY, minZ, maxX, maxY, maxZ, draw });
    },
    state,
    frame,
  );

  return parts;
}

function rotatePart(part: Part, definition: SolidDefinition, rotation: number): Part {
  if (part.draw) {
    return part;
  }

  const [startX, startY] = rotatePoint(part.minX, part.minY, rotation, definition);
  const [endX, endY] = rotatePoint(part.maxX, part.maxY, rotation, definition);

  return {
    ...part,
    minX: Math.min(startX, endX),
    maxX: Math.max(startX, endX),
    minY: Math.min(startY, endY),
    maxY: Math.max(startY, endY),
  };
}

function createSprites(
  definition: SolidDefinition,
  rotation: number,
  state: number,
  frame: number,
): (FurnitureSprite | null)[] {
  const parts = collectParts(definition, state, frame);
  const { width, depth } = getFootprint(definition, rotation);
  const origin: Vector = [depth * TILE_HALF_WIDTH + 1, MAXIMUM_HEIGHT + 1];

  const sprites = LAYERS.map((layer): FurnitureSprite | null => {
    const layerParts = parts
      .filter((part) => getLayer(part.seatPart, rotation) === layer)
      .map((part) => rotatePart(part, definition, rotation));

    if (!layerParts.length) {
      return null;
    }

    const { canvas, context } = createSpriteCanvas(
      (width + depth) * TILE_HALF_WIDTH + 2,
      MAXIMUM_HEIGHT + (width + depth) * TILE_HALF_HEIGHT + 3,
    );

    for (const part of sortBackToFront(layerParts, isBehind)) {
      if (part.draw) {
        part.draw(context, origin[0], origin[1] + TILE_HALF_HEIGHT);
      } else {
        drawBox(context, origin, part, part.fill);
      }
    }

    return {
      canvas,
      width: canvas.width,
      height: canvas.height,
      mask: new Uint8Array(),
      originX: origin[0],
      originY: origin[1],
      footprintWidth: width,
      footprintDepth: depth,
    };
  });

  const visibleSprites = sprites.filter((sprite) => sprite !== null);
  const masks = outlineLayers(visibleSprites.map((sprite) => sprite.canvas));

  visibleSprites.forEach((sprite, i) => {
    sprite.mask = masks[i];
  });

  return sprites;
}

/** The sprite for one layer of a solid item, or null if that layer is empty. */
export function getFurnitureSprite(
  definition: SolidDefinition & { id: string },
  rotation: number,
  state: number,
  frame: number,
  layer: Layer,
): FurnitureSprite | null {
  const key = [definition.id, rotation, state, frame].join('|');

  if (!spriteCache.has(`${key}|${layer}`)) {
    createSprites(definition, rotation, state, frame).forEach((sprite, i) => {
      spriteCache.set(`${key}|${i}`, sprite);
    });
  }

  return spriteCache.get(`${key}|${layer}`) ?? null;
}
