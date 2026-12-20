import { TILE_HALF_HEIGHT, TILE_HALF_WIDTH } from '../config';
import type { Context2D, Vector } from '../types';
import { getContext } from './canvas';

const OUTLINE_RGBA = [27, 22, 50, 235];

/** Projects a point in the room (x and y in tiles, z in pixels), given the screen position of tile 0,0. */
export function projectPoint(origin: Vector, x: number, y: number, z = 0): Vector {
  return [origin[0] + (x - y) * TILE_HALF_WIDTH, origin[1] + (x + y) * TILE_HALF_HEIGHT - z];
}

/** Fills a convex polygon line by line, so that every edge is made of hard pixels. */
export function fillPolygon(context: Context2D, points: Vector[], colour: string): void {
  const { top, bottom } = getRows(points);
  context.fillStyle = colour;

  for (let y = top; y < bottom; y++) {
    const { left, right } = getSpan(points, y + 0.5);

    if (right > left) {
      context.fillRect(left, y, right - left, 1);
    }
  }
}

/** From which row of pixels to which a polygon is. The last one is not a part of it. */
export function getRows(points: Vector[]): { top: number; bottom: number } {
  let top = Infinity;
  let bottom = -Infinity;

  for (const [, y] of points) {
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }

  return { top: Math.floor(top), bottom: Math.ceil(bottom) };
}

/** From which pixel to which a convex polygon is at a height. If it isn't there, the left is higher than the right. */
export function getSpan(points: Vector[], height: number): { left: number; right: number } {
  let left = Infinity;
  let right = -Infinity;
  let start = points[points.length - 1];

  for (const end of points) {
    if (start[1] <= height !== end[1] <= height) {
      const x = start[0] + ((height - start[1]) / (end[1] - start[1])) * (end[0] - start[0]);
      left = Math.min(left, x);
      right = Math.max(right, x);
    }

    start = end;
  }

  return { left: Math.round(left), right: Math.round(right) };
}

/** Draws a line of one pixel wide (Bresenham's algorithm). */
export function drawLine(context: Context2D, start: Vector, end: Vector, colour: string): void {
  let [x, y] = start.map(Math.round);
  const [endX, endY] = end.map(Math.round);
  const deltaX = Math.abs(endX - x);
  const deltaY = -Math.abs(endY - y);
  const stepX = x < endX ? 1 : -1;
  const stepY = y < endY ? 1 : -1;
  let error = deltaX + deltaY;
  context.fillStyle = colour;
  context.fillRect(x, y, 1, 1);

  while (x !== endX || y !== endY) {
    const doubledError = 2 * error;

    if (doubledError >= deltaY) {
      error += deltaY;
      x += stepX;
    }

    if (doubledError <= deltaX) {
      error += deltaX;
      y += stepY;
    }

    context.fillRect(x, y, 1, 1);
  }
}

export function fillEllipse(
  context: Context2D,
  centreX: number,
  centreY: number,
  radiusX: number,
  radiusY: number,
  colour: string,
): void {
  context.fillStyle = colour;

  for (let y = -radiusY; y <= radiusY; y++) {
    const halfWidth = Math.round(radiusX * Math.sqrt(Math.max(0, 1 - (y * y) / (radiusY * radiusY + 0.01))));

    if (halfWidth > 0) {
      context.fillRect(Math.round(centreX - halfWidth), Math.round(centreY + y), halfWidth * 2, 1);
    }
  }
}

/** Marks the pixels of an image that are part of the sprite. */
function createMask(image: ImageData): Uint8Array {
  const mask = new Uint8Array(image.width * image.height);

  for (let i = 0; i < mask.length; i++) {
    mask[i] = image.data[i * 4 + 3] > 40 ? 1 : 0;
  }

  return mask;
}

/** Draws a dark outline of one pixel wide around an image. In the returned mask, 1 is the image and 2 its outline. */
export function outlineImage(canvas: HTMLCanvasElement): Uint8Array {
  const { width, height } = canvas;
  const context = getContext(canvas);
  const image = context.getImageData(0, 0, width, height);
  const mask = createMask(image);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;

      const isOutline =
        mask[i] === 0 &&
        ((x > 0 && mask[i - 1] === 1) ||
          (x < width - 1 && mask[i + 1] === 1) ||
          (y > 0 && mask[i - width] === 1) ||
          (y < height - 1 && mask[i + width] === 1));

      if (isOutline) {
        image.data.set(OUTLINE_RGBA, i * 4);
        mask[i] = 2; // Not 1, or the outline would get an outline of its own.
      }
    }
  }

  context.putImageData(image, 0, 0);

  return mask;
}
