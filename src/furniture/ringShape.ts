import type { Point3D } from '../types';
import type { ShapeBuilder } from './definition';

interface RingSize {
  /** From the middle to the outside, in tiles. */
  radius: number;
  thickness: number;
  /** In pixels. */
  height: number;
  segments: number;
}

/** A ring that lies flat, with an open middle. The centre is at its bottom. */
export function addRing(
  { addBox, turnParts }: ShapeBuilder,
  centre: Point3D,
  { radius, thickness, height, segments }: RingSize,
  colour: string,
): void {
  const halfLength = Math.tan(Math.PI / segments) * radius;

  for (let i = 0; i < segments; i++) {
    turnParts(centre, { twist: (i / segments) * 360 }, () =>
      addBox(
        centre.x + radius - thickness,
        centre.y - halfLength,
        centre.z,
        centre.x + radius,
        centre.y + halfLength,
        centre.z + height,
        colour,
      ),
    );
  }
}
