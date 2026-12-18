import { getContext } from '../drawing/canvas';
import { WALLS } from '../drawing/palette';
import type { FurnitureDefinition, SolidDefinition, WallDefinition } from '../furniture/catalogue';
import { getFurnitureSprites } from '../furniture/furnitureSprites';
import { createFlatImage, createWallImage } from '../furniture/itemImages';
import { getDarkness, getSky } from '../rendering/sky';

const MAXIMUM_WIDTH = 84;
const MAXIMUM_HEIGHT = 56;

/** Draws both layers of an item, without the empty space above and below it. */
function createSolidThumbnail(definition: SolidDefinition & { id: string }): HTMLCanvasElement {
  const sprites = getFurnitureSprites(definition, 0, 1, 0);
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

function createWallThumbnail(definition: WallDefinition): HTMLCanvasElement {
  const noon = 12;
  const surroundings = { trim: WALLS[0].trim, sky: getSky(noon), darkness: getDarkness(noon), now: 0 };

  return createWallImage(definition, 'right', surroundings).canvas;
}

function drawItem(definition: FurnitureDefinition): HTMLCanvasElement {
  if (definition.isOnWall) {
    return createWallThumbnail(definition);
  }

  return definition.isFlat ? createFlatImage(definition, 0).canvas : createSolidThumbnail(definition);
}

/** Creates a picture of an item that fits on a button of the catalogue. */
export function createThumbnail(definition: FurnitureDefinition): HTMLCanvasElement {
  const thumbnail = drawItem(definition);
  const scale = Math.min(2, MAXIMUM_WIDTH / thumbnail.width, MAXIMUM_HEIGHT / thumbnail.height);
  thumbnail.style.width = `${thumbnail.width * scale}px`;
  thumbnail.style.height = `${thumbnail.height * scale}px`;

  return thumbnail;
}
