import { TILE_LENGTH } from '../config';
import type { Point3D } from '../types';

/** How far something is turned around a point, in degrees. */
export interface Turn {
  /** Moves what hangs below the point towards +x, and what stands on it towards -x. */
  forward?: number;
  /** Moves what hangs below the point towards +y, and what stands on it towards -y. */
  sideways?: number;
  /** Turns around the upright axis, from +x towards +y. Goes last. */
  twist?: number;
}

/** Turns two coordinates by an angle in degrees, from the first towards the second. */
function turnPair(first: number, second: number, degrees: number): [number, number] {
  if (degrees === 0) {
    return [first, second];
  }

  const angle = (degrees * Math.PI) / 180;
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);

  return [first * cosine - second * sine, first * sine + second * cosine];
}

/** Turns a point around another one. Lengths stay the same, although x and y are in tiles and z is in pixels. */
export function turnAround(point: Point3D, pivot: Point3D, { forward = 0, sideways = 0, twist = 0 }: Turn): Point3D {
  let x = point.x - pivot.x;
  let y = point.y - pivot.y;
  let z = (point.z - pivot.z) / TILE_LENGTH;
  [x, z] = turnPair(x, z, forward);
  [y, z] = turnPair(y, z, sideways);
  [x, y] = turnPair(x, y, twist);

  return { x: pivot.x + x, y: pivot.y + y, z: pivot.z + z * TILE_LENGTH };
}

/** The direction that a flat surface faces, from two directions along it. */
export function getNormal(origin: Point3D, first: Point3D, second: Point3D): Point3D {
  const firstX = first.x - origin.x;
  const firstY = first.y - origin.y;
  const firstZ = (first.z - origin.z) / TILE_LENGTH;
  const secondX = second.x - origin.x;
  const secondY = second.y - origin.y;
  const secondZ = (second.z - origin.z) / TILE_LENGTH;

  return {
    x: firstY * secondZ - firstZ * secondY,
    y: firstZ * secondX - firstX * secondZ,
    z: firstX * secondY - firstY * secondX,
  };
}
