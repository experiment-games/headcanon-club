import { TILE_HALF_HEIGHT, TILE_HALF_WIDTH, TILE_LENGTH } from '../config';
import type { Point3D, Vector } from '../types';
import type { Curve, Part } from './solids';

/** How a model fits on its sprites. The scene is the model after it has been turned. */
export interface Frame {
  width: number;
  height: number;
  /** Where point 0,0 of the scene is inside the sprites, at floor height. */
  origin: Vector;
  toScene: (point: Vector) => Vector;
  toModel: (point: Vector) => Vector;
  spriteCount: number;
  /** Which sprite a pixel belongs to, given the layer of its part and where it is in the scene. */
  getSpriteIndex: (layer: number, x: number, y: number) => number;
  /** Whether snow has fallen on the model. */
  hasSnow?: boolean;
  /** Leaves out empty sprites, and makes the others only as large as what is on them. */
  isTrimmed?: boolean;
}

export interface Surface {
  part: Part;
  isTop: boolean;
  /** Which way it faces in the scene. */
  normal: Point3D;
  isRound?: boolean;
  curve?: Curve;
}

/** Turns a direction along with the model. */
export function turnDirection({ toScene }: Frame, { x, y, z }: Point3D): Point3D {
  const [startX, startY] = toScene([0, 0]);
  const [endX, endY] = toScene([x, y]);

  return { x: endX - startX, y: endY - startY, z };
}

/** Where the surface under a pixel is in the scene. */
export function getScenePoint({ origin }: Frame, x: number, y: number, depth: number): Point3D {
  const across = (x + 0.5 - origin[0]) / TILE_HALF_WIDTH;

  return {
    x: (depth + across) / 2,
    y: (depth - across) / 2,
    z: origin[1] + depth * TILE_HALF_HEIGHT - (y + 0.5),
  };
}

/** Which way the smooth surface of a ball faces at a point, in the scene. */
function getCurveNormal({ centre, radii, form }: Curve, point: Point3D, frame: Frame): Point3D {
  const [modelX, modelY] = frame.toModel([point.x, point.y]);

  const getSlope = (distance: number, radius: number) =>
    (Math.sign(distance) * Math.abs(distance / radius) ** (form.squareness - 1)) / radius;

  return turnDirection(frame, {
    x: getSlope(modelX - centre.x, radii.x),
    y: getSlope(modelY - centre.y, radii.y),
    z: getSlope(point.z - centre.z, radii.z) * TILE_LENGTH,
  });
}

/** Which way a surface faces at a point, in the scene. */
export function getNormalAt({ curve, normal }: Surface, point: Point3D, frame: Frame): Point3D {
  return curve ? getCurveNormal(curve, point, frame) : normal;
}

/** The size of a direction, to compare its parts with. */
export function getDirectionSize({ x, y, z }: Point3D): number {
  return Math.abs(x) + Math.abs(y) + Math.abs(z) || 1;
}
