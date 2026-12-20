import { createSpriteCanvas } from '../drawing/canvas';
import { outlineImage } from '../drawing/pixels';
import { CATALOGUE } from '../furniture/catalogue';
import type { FurnitureDefinition } from '../furniture/definition';
import { type FurnitureSprite, getFurnitureSprites, getSpritesArea } from '../furniture/furnitureSprites';
import { createFlatImage, createWallImage, type ItemImage } from '../furniture/itemImages';
import { getVariant } from '../furniture/states';
import { canEnchant, getFurnitureLift, listShownPieces } from '../magic/enchantments';
import { wand } from '../magic/wandState';
import type { Context2D, Furniture, Vector } from '../types';
import { uiState } from '../ui/uiState';
import { getFrame } from './drawList';
import { getSurroundings, getWallSurroundings } from './surroundings';
import { toScreen } from './view';

const OUTLINE_COLOUR = '#ffc94d';

/** The value of the pixels of an outline in a mask. */
const OUTLINE_MASK = 2;

interface Outline extends ItemImage {
  /** The middle of the top edge, inside the image. */
  topX: number;
  topY: number;
}

const outlineCache = new Map<string, Outline>();

/** The part of a sprite that says where its outline is. */
type MaskedSprite = Pick<FurnitureSprite, 'mask' | 'width' | 'height' | 'originX' | 'originY'>;

function createOutline(sprites: MaskedSprite[]): Outline {
  const area = getSpritesArea(sprites);
  const { width, height } = area;
  const outline = createSpriteCanvas(width, height);
  let left = width;
  let right = 0;
  let top = height;
  outline.context.fillStyle = OUTLINE_COLOUR;

  for (const { mask, width: spriteWidth, originX, originY } of sprites) {
    mask.forEach((value, i) => {
      if (value === OUTLINE_MASK) {
        const x = (i % spriteWidth) - originX - area.left;
        const y = Math.floor(i / spriteWidth) - originY - area.top;
        outline.context.fillRect(x, y, 1, 1);
        left = Math.min(left, x);
        right = Math.max(right, x + 1);
        top = Math.min(top, y);
      }
    });
  }

  return { canvas: outline.canvas, originX: -area.left, originY: -area.top, topX: (left + right) / 2, topY: top };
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

    const { canvas, originX, originY } = image;

    return createOutline([
      { mask: outlineImage(canvas), width: canvas.width, height: canvas.height, originX, originY },
    ]);
  }

  return createOutline(getFurnitureSprites(definition, rotation, variant, frame));
}

function getOutline(furniture: Furniture): Outline {
  const definition = CATALOGUE[furniture.type];
  const variant = getVariant(definition, furniture.state, getSurroundings());
  const frame = getFrame(definition);
  const { type, rotation } = furniture;
  const key = [type, rotation, variant, frame].join('|');
  let outline = outlineCache.get(key);

  if (!outline) {
    outline = createFurnitureOutline(definition, rotation, variant, frame);
    outlineCache.set(key, outline);
  }

  return outline;
}

/** The piece that a spell goes to: while drawing, or under the mouse if the player has picked a spell. */
function findWandTarget(): Furniture | null {
  const hoveredFurniture = uiState.hoveredItem?.furniture;
  const isAiming = wand.pickedSpell !== null && hoveredFurniture !== undefined && canEnchant(hoveredFurniture);

  return wand.target ?? (isAiming ? hoveredFurniture : null);
}

/** Outlines the piece that is selected or that the wand points at, on top of everything that stands in front of it. */
export function drawSelection(context: Context2D): void {
  const furniture = uiState.selectedFurniture ?? findWandTarget();

  for (const piece of furniture ? listShownPieces(furniture) : []) {
    const { canvas, originX, originY } = getOutline(piece);
    const [x, y] = toScreen(piece.x, piece.y, getFurnitureLift(furniture!));
    context.drawImage(canvas, x - originX, y - originY);
  }
}

/** The screen position of the middle of the top edge of a piece's outline. */
export function getOutlineTop(furniture: Furniture): Vector {
  const { originX, originY, topX, topY } = getOutline(furniture);
  const [x, y] = toScreen(furniture.x, furniture.y);

  return [x - originX + topX, y - originY + topY];
}
