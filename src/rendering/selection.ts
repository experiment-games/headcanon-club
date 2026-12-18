import { createSpriteCanvas } from '../drawing/canvas';
import { outlineLayers } from '../drawing/pixels';
import { CATALOGUE } from '../furniture/catalogue';
import type { FurnitureDefinition } from '../furniture/definition';
import { getFurnitureSprites } from '../furniture/furnitureSprites';
import { createFlatImage, createWallImage, type ItemImage } from '../furniture/itemImages';
import { getVariant } from '../furniture/states';
import type { Context2D, Furniture, Vector } from '../types';
import { uiState } from '../ui/uiState';
import { getFrame } from './drawList';
import { getSurroundings, getWallSurroundings } from './surroundings';
import { toScreen } from './view';

const OUTLINE_COLOUR = '#ffc94d';

/** The value that outlineLayers() gives to the pixels of an outline in a mask. */
const OUTLINE_MASK = 2;

interface Outline extends ItemImage {
  /** The middle of the top edge, inside the image. */
  topX: number;
  topY: number;
}

const outlineCache = new Map<string, Outline>();

function createOutline(masks: Uint8Array[], { canvas, originX, originY }: ItemImage): Outline {
  const { width, height } = canvas;
  const outline = createSpriteCanvas(width, height);
  let left = width;
  let right = 0;
  let top = height;
  outline.context.fillStyle = OUTLINE_COLOUR;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (masks.some((mask) => mask[y * width + x] === OUTLINE_MASK)) {
        outline.context.fillRect(x, y, 1, 1);
        left = Math.min(left, x);
        right = Math.max(right, x + 1);
        top = Math.min(top, y);
      }
    }
  }

  return { canvas: outline.canvas, originX, originY, topX: (left + right) / 2, topY: top };
}

function createFurnitureOutline(
  definition: FurnitureDefinition,
  rotation: number,
  variant: number,
  frame: number,
): Outline {
  if (definition.isFlat || definition.isOnWall) {
    const image = definition.isFlat
      ? createFlatImage(definition, rotation, variant)
      : createWallImage(definition, rotation === 0 ? 'left' : 'right', getWallSurroundings(), variant);

    return createOutline(outlineLayers([image.canvas]), image);
  }

  const sprites = getFurnitureSprites(definition, rotation, variant, frame);

  return createOutline(
    sprites.map((sprite) => sprite.mask),
    sprites[0],
  );
}

function getOutline(furniture: Furniture): Outline {
  const definition = CATALOGUE[furniture.type];
  const variant = getVariant(definition, furniture.state, getSurroundings());
  const frame = getFrame(definition);
  const key = [furniture.type, furniture.rotation, variant, frame].join('|');
  let outline = outlineCache.get(key);

  if (!outline) {
    outline = createFurnitureOutline(definition, furniture.rotation, variant, frame);
    outlineCache.set(key, outline);
  }

  return outline;
}

/** Outlines the selected piece, on top of everything that stands in front of it. */
export function drawSelection(context: Context2D): void {
  const { selectedFurniture } = uiState;

  if (selectedFurniture) {
    const { canvas, originX, originY } = getOutline(selectedFurniture);
    const [x, y] = toScreen(selectedFurniture.x, selectedFurniture.y);
    context.drawImage(canvas, x - originX, y - originY);
  }
}

/** The screen position of the middle of the top edge of a piece's outline. */
export function getOutlineTop(furniture: Furniture): Vector {
  const { originX, originY, topX, topY } = getOutline(furniture);
  const [x, y] = toScreen(furniture.x, furniture.y);

  return [x - originX + topX, y - originY + topY];
}
