import { mixColours, shadeColour } from '../drawing/colour';
import type { Sculptor } from '../drawing/solids';
import type { Torso } from './definition';

/**
 * The layers of an avatar. The lower legs of someone seated are on their own, because they are behind the seat when the
 * avatar faces away from the camera.
 */
export const HANGING_LEGS_LAYER = 0;
export const BODY_LAYER = 1;

export const WHITE = '#fffdf6';

/** Half the depth and width of the upper body, in tiles. */
export const TORSO_DEPTH = 0.14;
export const TORSO_WIDTH = 0.23;

/** The width of one character of a picture on the chest, in tiles. */
const PICTURE_PIXEL = 0.062;

const DARK_CHANNEL_SUM = 380;

/** Gets a version of a colour that stands out from it: lighter for a dark colour, and darker for a light one. */
export function getContrast(colour: string): string {
  const channels = [1, 3, 5].map((start) => parseInt(colour.slice(start, start + 2), 16));
  const isDark = channels.reduce((sum, channel) => sum + channel, 0) < DARK_CHANNEL_SUM;

  return isDark ? mixColours(colour, WHITE, 0.6) : shadeColour(colour, -0.35);
}

/** Adds a small picture to the chest. Every text is a row from top to bottom, with a # for every pixel. */
export function addChestPicture({ addBox }: Sculptor, torso: Torso, rows: string[], colour: string): void {
  const front = torso.x + TORSO_DEPTH;
  const pictureTop = torso.top - 2;

  rows.forEach((row, i) => {
    const left = torso.y - (row.length / 2) * PICTURE_PIXEL;

    for (const { index, 0: run } of row.matchAll(/#+/g)) {
      const minY = left + index * PICTURE_PIXEL;
      const top = pictureTop - i;
      addBox(front, minY, top - 1, front + 0.015, minY + run.length * PICTURE_PIXEL, top, colour);
    }
  });
}

/** Adds a hood that hangs down behind the neck. */
export function addHood({ startShape, addBox }: Sculptor, { x, y, top }: Torso, colour: string): void {
  startShape(BODY_LAYER);
  addBox(x - 0.25, y - 0.17, top - 4, x - 0.1, y + 0.17, top + 1, colour, { chamfer: 0.06 });
}
