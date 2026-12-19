import { getContext } from '../drawing/canvas';
import { getGroundStyles } from '../drawing/snowyGround';
import { isSnowy } from '../rendering/surroundings';
import type { Vector } from '../types';
import { getGround } from '../world/roomShapes';
import { grounds } from '../world/state';

// A small picture of the grounds. It is seen from the same side as the grounds themselves, so that everything is where
// the player expects it.

/** Half the size of a tile in the picture, in pixels. */
const HALF_WIDTH = 2;
const HALF_HEIGHT = 1;

const { width, depth } = grounds.shape;
const PICTURE_WIDTH = (width + depth) * HALF_WIDTH;
const PICTURE_HEIGHT = (width + depth) * HALF_HEIGHT;

/** Where a point of the grounds is in the picture: from 0 to 1, from its top left corner. */
export function getMapPosition([x, y]: Vector): { left: number; top: number } {
  return { left: (x - y + depth) / (width + depth), top: (x + y) / (width + depth) };
}

export function createMapPicture(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = PICTURE_WIDTH;
  canvas.height = PICTURE_HEIGHT;
  const context = getContext(canvas);
  const styles = getGroundStyles(isSnowy(grounds.shape));

  for (let y = 0; y < depth; y++) {
    for (let x = 0; x < width; x++) {
      const ground = getGround(grounds.shape, x, y);

      if (ground) {
        context.fillStyle = styles[ground].colour;
        context.fillRect((x - y + depth - 1) * HALF_WIDTH, (x + y) * HALF_HEIGHT, HALF_WIDTH * 2, HALF_HEIGHT * 2);
      }
    }
  }

  return canvas;
}
