import { TILE_HALF_HEIGHT, TILE_HALF_WIDTH } from '../config';
import { createSpriteCanvas } from '../drawing/canvas';
import { sortBackToFront } from '../drawing/depthSort';
import { drawBox, drawLeaf, outlineLayers } from '../drawing/pixels';
import type { BoxBounds, Fill, LeafShape, Point3D, Sprite, Vector } from '../types';
import type { SeatPart, ShapeBuilder, SolidDefinition } from './catalogue';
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

type BoxPart = BoxBounds & { fill: Fill; taper: number; isGlass?: boolean; seatPart?: SeatPart; leaf?: undefined };
type LeafPart = BoxBounds & { colour: string; leaf: LeafShape; isGlass?: undefined; seatPart?: undefined };
type Part = BoxPart | LeafPart;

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

function isInside(part: BoxBounds, container: BoxBounds): boolean {
  return (
    part.minX >= container.minX - TOLERANCE &&
    part.minY >= container.minY - TOLERANCE &&
    part.minZ >= container.minZ - TOLERANCE &&
    part.maxX <= container.maxX + TOLERANCE &&
    part.maxY <= container.maxY + TOLERANCE &&
    part.maxZ <= container.maxZ + TOLERANCE
  );
}

function isBehind(part: Part, other: Part): boolean {
  if (other.isGlass && isInside(part, other)) {
    return true;
  }

  return (
    part.maxX <= other.minX + TOLERANCE || part.maxY <= other.minY + TOLERANCE || part.maxZ <= other.minZ + TOLERANCE
  );
}

function createLeafPart(leaf: LeafShape, colour: string): LeafPart {
  const { stem, tip } = leaf;

  return {
    leaf,
    colour,
    minX: Math.min(stem.x, tip.x),
    minY: Math.min(stem.y, tip.y),
    minZ: Math.min(stem.z, tip.z),
    maxX: Math.max(stem.x, tip.x),
    maxY: Math.max(stem.y, tip.y),
    maxZ: Math.max(stem.z, tip.z),
  };
}

function collectParts(definition: SolidDefinition, state: number, frame: number): Part[] {
  const parts: Part[] = [];

  const shapes: ShapeBuilder = {
    addBox(minX, minY, minZ, maxX, maxY, maxZ, fill, seatPart) {
      parts.push({ minX, minY, minZ, maxX, maxY, maxZ, fill, taper: 0, seatPart });
    },
    addTaperedBox(minX, minY, minZ, maxX, maxY, maxZ, taper, fill) {
      parts.push({ minX, minY, minZ, maxX, maxY, maxZ, fill, taper });
    },
    addGlass(minX, minY, minZ, maxX, maxY, maxZ, fill) {
      parts.push({ minX, minY, minZ, maxX, maxY, maxZ, fill, taper: 0, isGlass: true });
    },
    addLeaf(stem, tip, width, colour) {
      parts.push(createLeafPart({ stem, tip, width }, colour));
    },
  };
  definition.build(shapes, state, frame);

  return parts;
}

function rotatePart(part: Part, definition: SolidDefinition, rotation: number): Part {
  if (part.leaf) {
    const { stem, tip, width } = part.leaf;
    const rotate = ({ x, y, z }: Point3D): Point3D => {
      const [rotatedX, rotatedY] = rotatePoint(x, y, rotation, definition);

      return { x: rotatedX, y: rotatedY, z };
    };

    return createLeafPart({ stem: rotate(stem), tip: rotate(tip), width }, part.colour);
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
      if (part.leaf) {
        drawLeaf(context, origin, part.leaf, part.colour);
      } else {
        drawBox(context, origin, part, part.fill, part.taper);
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
