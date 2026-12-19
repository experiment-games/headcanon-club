import { getContext } from '../drawing/canvas';
import { WALLS } from '../drawing/palette';
import type { FurnitureDefinition, SolidDefinition, WallDefinition } from '../furniture/definition';
import { getFurnitureSprites } from '../furniture/furnitureSprites';
import { createFlatImage, createWallImage } from '../furniture/itemImages';
import { getInitialState, getVariant } from '../furniture/states';
import { getDarkness, getSky } from '../rendering/sky';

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
  const noon = 12;
  const surroundings = { trim: WALLS[0].trim, sky: getSky(noon), darkness: getDarkness(noon), now: 0 };

  return createWallImage(definition, 'right', surroundings, variant).canvas;
}

function drawItem(definition: FurnitureDefinition): HTMLCanvasElement {
  // With music, so that everything looks its best.
  const variant = getVariant(definition, getInitialState(definition), {
    musicOn: true,
    beat: 0,
    isDark: false,
    now: 0,
  });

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
