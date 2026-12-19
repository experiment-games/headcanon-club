import { getAvatarSprites } from '../avatar/avatarSprites';
import type { LookPartId } from '../avatar/lookParts';
import { STANDING_STILL } from '../avatar/posture';
import { getContext } from '../drawing/canvas';
import type { Look } from '../types';

const FRONT = 1;

/** How many pixels on the screen a pixel of the picture is. */
const PICTURE_SCALE = 2;

const PICTURE_SIZES = {
  small: { width: 22, height: 15 },
  large: { width: 40, height: 28 },
  /** Fits a whole person. */
  tall: { width: 28, height: 38 },
};

export type PictureSize = keyof typeof PICTURE_SIZES;

/** The height in the sprite of an avatar that goes in the middle of a picture. */
const MIDDLES: Record<LookPartId, number> = {
  body: 25,
  hair: 20,
  hat: 18,
  face: 27,
  top: 35,
  bottoms: 46,
  shoes: 50,
  extra: 33,
};

/** The same, for a picture of a whole person. */
const WHOLE_MIDDLE = 36;

/** Creates an empty picture of a part of someone. */
export function createLookPicture(size: PictureSize = 'large'): HTMLCanvasElement {
  const { width, height } = PICTURE_SIZES[size];
  const picture = document.createElement('canvas');
  picture.width = width;
  picture.height = height;
  picture.style.width = `${width * PICTURE_SCALE}px`;
  picture.style.height = `${height * PICTURE_SCALE}px`;

  return picture;
}

/** Takes off what would hide the part that a picture is about. */
function uncover(look: Look, part: LookPartId): Look {
  if (part === 'body') {
    return { ...look, clothes: { ...look.clothes, hat: undefined, face: undefined, extra: undefined } };
  }

  return part === 'hair' ? { ...look, clothes: { ...look.clothes, hat: undefined } } : look;
}

/** Shows one part of how someone looks, such as only the shoes. A tall picture shows everything. */
export function drawLookPicture(picture: HTMLCanvasElement, look: Look, part: LookPartId, facing = FRONT): void {
  const { width, height } = picture;
  const { canvas } = getAvatarSprites(uncover(look, part), facing, STANDING_STILL).body;
  const middle = height === PICTURE_SIZES.tall.height ? WHOLE_MIDDLE : MIDDLES[part];
  const context = getContext(picture);
  context.clearRect(0, 0, width, height);
  context.drawImage(canvas, (width - canvas.width) / 2, Math.round(height / 2) - middle);
}
