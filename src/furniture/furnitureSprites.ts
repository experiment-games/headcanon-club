import { TILE_HALF_HEIGHT, TILE_HALF_WIDTH } from '../config';
import { createSpriteCanvas, getContext } from '../drawing/canvas';
import { sortBackToFront } from '../drawing/depthSort';
import { drawBox, drawLeaf, outlineLayers } from '../drawing/pixels';
import type { BoxBounds, Context2D, Fill, LeafShape, Point3D, Sprite, Vector } from '../types';
import type { SeatPart, ShapeBuilder, SolidDefinition } from './definition';
import { cutToTile, getFootprint, listTiles, rotatePoint } from './geometry';

/** Seats have a second layer that is drawn in front of whoever is sitting. */
const LAYERS = [0, 1] as const;
type Layer = (typeof LAYERS)[number];

/** The part of an item that stands on one tile, in one layer. */
export interface FurnitureSprite extends Sprite {
  /** Where the back corner of the item is inside the sprite. */
  originX: number;
  originY: number;
  /** How much closer to the camera its tile is than the back tile of the item: x + y in tiles. */
  tileDepth: number;
  layer: Layer;
}

type BoxPart = BoxBounds & { fill: Fill; taper: number; isGlass?: boolean; seatPart?: SeatPart; leaf?: undefined };
type LeafPart = BoxBounds & { colour: string; leaf: LeafShape; isGlass?: undefined; seatPart?: undefined };
type Part = BoxPart | LeafPart;

/** Space above the floor for the tallest item. */
const MAXIMUM_HEIGHT = 62;
const TOLERANCE = 1e-6;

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

function collectParts(definition: SolidDefinition, variant: number, frame: number): Part[] {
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
  definition.build(shapes, variant, frame);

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

/** The part that stands on one tile. Only plain boxes can be cut, so other shapes belong to the tile under their middle. */
function getPartOnTile(part: Part, tile: Vector, footprint: { width: number; depth: number }): Part | null {
  if (!part.leaf && !part.taper) {
    return cutToTile(part, tile, footprint);
  }

  const middleX = (part.minX + part.maxX) / 2;
  const middleY = (part.minY + part.maxY) / 2;
  const middle: BoxBounds = {
    ...part,
    minX: middleX,
    maxX: middleX + TOLERANCE,
    minY: middleY,
    maxY: middleY + TOLERANCE,
  };

  return cutToTile(middle, tile, footprint) && part;
}

function drawParts(context: Context2D, origin: Vector, parts: Part[]): void {
  for (const part of sortBackToFront(parts, isBehind)) {
    if (part.leaf) {
      drawLeaf(context, origin, part.leaf, part.colour);
    } else {
      drawBox(context, origin, part, part.fill, part.taper);
    }
  }
}

/** Removes what is always covered by later sprites, so that it doesn't show through a see-through preview. */
function eraseHiddenPixels(sprites: FurnitureSprite[]): void {
  sprites.forEach((sprite, i) => {
    const context = getContext(sprite.canvas);
    context.globalCompositeOperation = 'destination-out';

    for (const laterSprite of sprites.slice(i + 1)) {
      context.drawImage(laterSprite.canvas, 0, 0);
    }

    context.globalCompositeOperation = 'source-over';
  });
}

function createSprites(
  definition: SolidDefinition,
  rotation: number,
  variant: number,
  frame: number,
): FurnitureSprite[] {
  const parts = collectParts(definition, variant, frame);
  const footprint = getFootprint(definition, rotation);
  const { width, depth } = footprint;
  const origin: Vector = [depth * TILE_HALF_WIDTH + 1, MAXIMUM_HEIGHT + 1];
  const sprites: FurnitureSprite[] = [];

  for (const tile of listTiles(footprint)) {
    for (const layer of LAYERS) {
      const spriteParts = parts
        .filter((part) => getLayer(part.seatPart, rotation) === layer)
        .map((part) => getPartOnTile(rotatePart(part, definition, rotation), tile, footprint))
        .filter((part) => part !== null);

      if (!spriteParts.length) {
        continue;
      }

      const { canvas, context } = createSpriteCanvas(
        (width + depth) * TILE_HALF_WIDTH + 2,
        MAXIMUM_HEIGHT + (width + depth) * TILE_HALF_HEIGHT + 3,
      );
      drawParts(context, origin, spriteParts);

      sprites.push({
        canvas,
        width: canvas.width,
        height: canvas.height,
        mask: new Uint8Array(),
        originX: origin[0],
        originY: origin[1],
        tileDepth: tile[0] + tile[1],
        layer,
      });
    }
  }

  sprites.sort((first, second) => first.tileDepth - second.tileDepth || first.layer - second.layer);
  eraseHiddenPixels(sprites);
  const masks = outlineLayers(sprites.map((sprite) => sprite.canvas));

  sprites.forEach((sprite, i) => {
    sprite.mask = masks[i];
  });

  return sprites;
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
