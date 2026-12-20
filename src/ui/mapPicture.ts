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

/** How far apart the middles of two pins have to be, as a part of the width of the picture. */
const PIN_DISTANCE = 0.112;

/** How often pins that overlap are pushed away from each other. */
const PUSH_COUNT = 60;

/** A place in the picture: from 0 to 1, from its top left corner. */
export interface MapPosition {
  left: number;
  top: number;
}

/**
 * Where the pins for points of the grounds are in the picture. Those that would cover each other move apart, only as far
 * as needed.
 */
export function getPinPositions(points: Vector[]): MapPosition[] {
  const { width, depth } = grounds.shape;
  const size = width + depth;
  const aspect = HALF_HEIGHT / HALF_WIDTH;
  const pins = points.map(([x, y]) => ({ x: (x - y + depth) / size, y: ((x + y) / size) * aspect }));

  for (let i = 0; i < PUSH_COUNT; i++) {
    pins.forEach((pin, j) => {
      for (const other of pins.slice(j + 1)) {
        const distance = Math.hypot(other.x - pin.x, other.y - pin.y) || Number.EPSILON;
        const push = Math.max(0, PIN_DISTANCE - distance) / 2 / distance;
        const [pushX, pushY] = [(other.x - pin.x) * push, (other.y - pin.y) * push];
        pin.x -= pushX;
        pin.y -= pushY;
        other.x += pushX;
        other.y += pushY;
      }
    });
  }

  return pins.map(({ x, y }) => ({ left: x, top: y / aspect }));
}

export function createMapPicture(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const { width, depth } = grounds.shape;
  canvas.width = (width + depth) * HALF_WIDTH;
  canvas.height = (width + depth) * HALF_HEIGHT;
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
