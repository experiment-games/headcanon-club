import { TILE_HALF_HEIGHT } from '../config';
import type { BoxBounds, Context2D, Sprite, Vector } from '../types';
import { createSpriteCanvas } from './canvas';
import { shadeColour } from './colour';
import { sortBackToFront } from './depthSort';
import { fillPolygon, outlineLayers, projectPoint } from './pixels';

export type ColouredBox = BoxBounds & { colour: string };

export interface SpriteSize {
  width: number;
  height: number;
  /** Where the middle of the tile is inside the sprite, at floor height. */
  feetX: number;
  feetY: number;
}

const TOLERANCE = 1e-6;

/** Draws a box turned by any angle around the middle of the tile: its top, and the sides that face the camera. */
function drawTurnedBox(context: Context2D, origin: Vector, box: ColouredBox, angle: number): void {
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);

  const project = ([x, y]: Vector, z: number): Vector => {
    const turnedX = 0.5 + (x - 0.5) * cosine - (y - 0.5) * sine;
    const turnedY = 0.5 + (x - 0.5) * sine + (y - 0.5) * cosine;

    return projectPoint(origin, turnedX, turnedY, z);
  };

  const corners: Vector[] = [
    [box.minX, box.minY],
    [box.maxX, box.minY],
    [box.maxX, box.maxY],
    [box.minX, box.maxY],
  ];

  /** The direction that each side points in. Side i lies between corner i and the next one. */
  const sideDirections: Vector[] = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];

  sideDirections.forEach(([x, y], i) => {
    const turnedX = x * cosine - y * sine;
    const turnedY = x * sine + y * cosine;
    const facesCamera = turnedX + turnedY >= 0.01;

    if (facesCamera) {
      const start = corners[i];
      const end = corners[(i + 1) % corners.length];
      const shadow = (-0.22 * Math.max(0, turnedX)) / (Math.abs(turnedX) + Math.abs(turnedY));
      fillPolygon(
        context,
        [project(start, box.maxZ), project(end, box.maxZ), project(end, box.minZ), project(start, box.minZ)],
        shadeColour(box.colour, shadow),
      );
    }
  });

  const top = corners.map((corner) => project(corner, box.maxZ));
  fillPolygon(context, top, shadeColour(box.colour, 0.16));
}

/**
 * Creates sprites from boxes that look towards +x, turned to a facing (0-7).
 * Every layer becomes its own sprite, but they share one outline.
 */
export function createTurnedSprites(layers: ColouredBox[][], facing: number, size: SpriteSize): Sprite[] {
  const angle = (facing * Math.PI) / 4;

  // The direction towards the camera, seen from the boxes.
  const cameraX = Math.cos(angle) + Math.sin(angle);
  const cameraY = Math.cos(angle) - Math.sin(angle);

  const isBehind = (box: ColouredBox, other: ColouredBox) =>
    (cameraX > 0.01 && box.maxX <= other.minX + TOLERANCE) ||
    (cameraX < -0.01 && box.minX >= other.maxX - TOLERANCE) ||
    (cameraY > 0.01 && box.maxY <= other.minY + TOLERANCE) ||
    (cameraY < -0.01 && box.minY >= other.maxY - TOLERANCE) ||
    box.maxZ <= other.minZ + TOLERANCE;

  const { width, height, feetX, feetY } = size;
  const origin: Vector = [feetX, feetY - TILE_HALF_HEIGHT];

  const canvases = layers.map((boxes) => {
    const { canvas, context } = createSpriteCanvas(width, height);

    for (const box of sortBackToFront(boxes, isBehind)) {
      drawTurnedBox(context, origin, box, angle);
    }

    return canvas;
  });

  const masks = outlineLayers(canvases);

  return canvases.map((canvas, i) => ({ canvas, mask: masks[i], width, height }));
}
