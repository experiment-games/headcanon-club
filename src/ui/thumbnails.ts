import { getContext } from '../drawing/canvas';
import type { FurnitureDefinition, SolidDefinition, WallDefinition } from '../furniture/definition';
import { getFurnitureSprites } from '../furniture/furnitureSprites';
import { createFlatImage, createWallImage } from '../furniture/itemImages';
import { getInitialState, getVariant } from '../furniture/states';
import { getPictureWallSurroundings, PICTURE_SURROUNDINGS } from '../rendering/surroundings';

interface Size {
  width: number;
  height: number;
}

const ITEM_BUTTON_SIZE: Size = { width: 84, height: 56 };

/** Draws both layers of an item, without the empty space above and below it. */
function createSolidThumbnail(definition: SolidDefinition & { id: string }, variant: number): HTMLCanvasElement {
  const sprites = getFurnitureSprites(definition, 0, variant, 0);
  const { width } = sprites[0];
  const firstPixel = Math.min(...sprites.map(({ mask }) => mask.findIndex((value) => value > 0)));
  const lastPixel = Math.max(...sprites.map(({ mask }) => mask.findLastIndex((value) => value > 0)));
  const top = Math.floor(firstPixel / width);
  const bottom = Math.floor(lastPixel / width);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = bottom - top + 1;
  const context = getContext(canvas);

  for (const sprite of sprites) {
    context.drawImage(sprite.canvas, 0, -top);
  }

  return canvas;
}

function createWallThumbnail(definition: WallDefinition, variant: number): HTMLCanvasElement {
  return createWallImage(definition, 'right', getPictureWallSurroundings(0), variant).canvas;
}

function drawItem(definition: FurnitureDefinition): HTMLCanvasElement {
  const variant = getVariant(definition, getInitialState(definition), PICTURE_SURROUNDINGS);

  if (definition.isOnWall) {
    return createWallThumbnail(definition, variant);
  }

  return definition.isFlat ? createFlatImage(definition, 0, variant).canvas : createSolidThumbnail(definition, variant);
}

/** Creates a picture of an item that fits on a button. */
export function createThumbnail(definition: FurnitureDefinition, maximumSize = ITEM_BUTTON_SIZE): HTMLCanvasElement {
  const thumbnail = drawItem(definition);
  const scale = Math.min(2, maximumSize.width / thumbnail.width, maximumSize.height / thumbnail.height);
  thumbnail.style.width = `${thumbnail.width * scale}px`;
  thumbnail.style.height = `${thumbnail.height * scale}px`;

  return thumbnail;
}
