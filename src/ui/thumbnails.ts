import { TILE_HALF_WIDTH } from '../config';
import { getContext } from '../drawing/canvas';
import type { FurnitureDefinition, SolidDefinition, WallDefinition } from '../furniture/definition';
import { getFurnitureSprites, getSpritesArea } from '../furniture/furnitureSprites';
import { createFlatImage, createWallImage } from '../furniture/itemImages';
import { getInitialState, getVariant } from '../furniture/states';
import { getPictureWallSurroundings, PICTURE_SURROUNDINGS } from '../rendering/surroundings';
import { drawWhenSeen } from './drawWhenSeen';

interface Size {
  width: number;
  height: number;
}

const ITEM_BUTTON_SIZE: Size = { width: 84, height: 56 };

/** Draws both layers of an item as wide as its tiles, without the empty space above and below it. */
function createSolidThumbnail(definition: SolidDefinition & { id: string }, variant: number): HTMLCanvasElement {
  const sprites = getFurnitureSprites(definition, 0, variant, 0);
  const { top, height } = getSpritesArea(sprites);

  const canvas = document.createElement('canvas');
  canvas.width = (definition.width + definition.depth) * TILE_HALF_WIDTH + 2;
  canvas.height = height;
  const context = getContext(canvas);

  for (const sprite of sprites) {
    context.drawImage(sprite.canvas, definition.depth * TILE_HALF_WIDTH + 1 - sprite.originX, -sprite.originY - top);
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

/** Creates an empty place that becomes a thumbnail once the player can see it. Only for a button with a fixed size. */
export function createLateThumbnail(definition: FurnitureDefinition, maximumSize = ITEM_BUTTON_SIZE): HTMLElement {
  const place = document.createElement('span');
  // As high as the picture can be, so that it is there as soon as the top of it scrolls into the view.
  place.style.height = `${maximumSize.height}px`;
  drawWhenSeen(place, () => place.replaceWith(createThumbnail(definition, maximumSize)));

  return place;
}
