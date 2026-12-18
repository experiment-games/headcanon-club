import { TILE_HALF_HEIGHT, TILE_HALF_WIDTH } from '../config';
import type { BoxBounds, Context2D, Fill, LeafShape, Point3D, Vector } from '../types';
import { getContext } from './canvas';
import { shadeColour } from './colour';

const OUTLINE_RGBA = [27, 22, 50, 235];

/** Projects a point in the room (x and y in tiles, z in pixels), given the screen position of tile 0,0. */
export function projectPoint(origin: Vector, x: number, y: number, z = 0): Vector {
  return [origin[0] + (x - y) * TILE_HALF_WIDTH, origin[1] + (x + y) * TILE_HALF_HEIGHT - z];
}

/** Fills a convex polygon line by line, so that every edge is made of hard pixels. */
export function fillPolygon(context: Context2D, points: Vector[], colour: string): void {
  const heights = points.map((point) => point[1]);
  const top = Math.floor(Math.min(...heights));
  const bottom = Math.ceil(Math.max(...heights));
  context.fillStyle = colour;

  for (let y = top; y < bottom; y++) {
    const middle = y + 0.5;
    let left = Infinity;
    let right = -Infinity;

    points.forEach((start, i) => {
      const end = points[(i + 1) % points.length];
      const isCrossed = (start[1] <= middle && end[1] > middle) || (end[1] <= middle && start[1] > middle);

      if (isCrossed) {
        const x = start[0] + ((middle - start[1]) / (end[1] - start[1])) * (end[0] - start[0]);
        left = Math.min(left, x);
        right = Math.max(right, x);
      }
    });

    const width = Math.round(right) - Math.round(left);

    if (width > 0) {
      context.fillRect(Math.round(left), y, width, 1);
    }
  }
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

/**
 * Draws an isometric box: its top, and the two sides that point at the camera.
 * A taper makes the top smaller by that many tiles on every side.
 */
export function drawBox(context: Context2D, origin: Vector, box: BoxBounds, fill: Fill, taper = 0): void {
  const { minX, minY, minZ, maxX, maxY, maxZ } = box;
  const bottom = (x: number, y: number) => projectPoint(origin, x, y, minZ);
  const colours =
    typeof fill === 'string' ? { top: shadeColour(fill, 0.16), left: fill, right: shadeColour(fill, -0.22) } : fill;

  const backTop = projectPoint(origin, minX + taper, minY + taper, maxZ);
  const leftTop = projectPoint(origin, minX + taper, maxY - taper, maxZ);
  const rightTop = projectPoint(origin, maxX - taper, minY + taper, maxZ);
  const frontTop = projectPoint(origin, maxX - taper, maxY - taper, maxZ);

  fillPolygon(context, [leftTop, frontTop, bottom(maxX, maxY), bottom(minX, maxY)], colours.left);
  fillPolygon(context, [rightTop, frontTop, bottom(maxX, maxY), bottom(maxX, minY)], colours.right);
  fillPolygon(context, [backTop, rightTop, frontTop, leftTop], colours.top);
}

/** Draws a leaf as two halves. The one that points to the right is darker, like the right side of a box. */
export function drawLeaf(context: Context2D, origin: Vector, { stem, tip, width }: LeafShape, colour: string): void {
  const deltaX = tip.x - stem.x;
  const deltaY = tip.y - stem.y;
  const length = Math.hypot(deltaX, deltaY);

  // The widest point is a bit closer to the stem, and bulges up because leaves hang down towards their tip.
  const middle: Point3D = {
    x: stem.x + deltaX * 0.45,
    y: stem.y + deltaY * 0.45,
    z: Math.max(stem.z, tip.z) + 1,
  };
  const sideX = ((-deltaY / length) * width) / 2;
  const sideY = ((deltaX / length) * width) / 2;
  const project = ({ x, y, z }: Point3D) => projectPoint(origin, x, y, z);

  for (const side of [1, -1]) {
    const edge = project({ x: middle.x + sideX * side, y: middle.y + sideY * side, z: middle.z - 1 });
    const isRightHalf = (sideX - sideY) * side > 0;
    const halfColour = shadeColour(colour, isRightHalf ? -0.16 : 0.1);
    fillPolygon(context, [project(stem), edge, project(middle)], halfColour);
    fillPolygon(context, [project(middle), edge, project(tip)], halfColour);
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

/**
 * Draws a dark outline of one pixel wide around the combined silhouette of all layers of one sprite.
 * The layers share a single outline, so there are no lines where its parts meet. Returns a hit mask per layer.
 */
export function outlineLayers(canvases: HTMLCanvasElement[]): Uint8Array[] {
  const { width, height } = canvases[0];
  const contexts = canvases.map((canvas) => getContext(canvas));
  const images = contexts.map((context) => context.getImageData(0, 0, width, height));
  const masks = images.map(createMask);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;

      if (masks.some((mask) => mask[i] === 1)) {
        continue;
      }

      const layer = masks.findLastIndex(
        (mask) =>
          (x > 0 && mask[i - 1] === 1) ||
          (x < width - 1 && mask[i + 1] === 1) ||
          (y > 0 && mask[i - width] === 1) ||
          (y < height - 1 && mask[i + width] === 1),
      );

      if (layer >= 0) {
        images[layer].data.set(OUTLINE_RGBA, i * 4);
        masks[layer][i] = 2; // Not 1, or the outline would get an outline of its own.
      }
    }
  }

  contexts.forEach((context, i) => context.putImageData(images[i], 0, 0));

  return masks;
}
