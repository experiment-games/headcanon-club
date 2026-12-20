import { shadeColour } from '../drawing/colour';
import type { Point3D } from '../types';
import type { ShapeBuilder } from './definition';

interface SpringForm {
  /** In tiles. */
  radius: number;
  /** In pixels. */
  height: number;
  coils: number;
  colour: string;
}

/** An upright spring: bright coils around a dark middle. The centre is at its bottom. */
export function addSpring(
  { startShape, addCylinder }: ShapeBuilder,
  { x, y, z }: Point3D,
  { radius, height, coils, colour }: SpringForm,
): void {
  const step = height / coils;
  const coilHeight = Math.max(1, Math.min(2, step / 2));
  startShape();
  addCylinder(x, y, radius * 0.72, z, z + height, shadeColour(colour, -0.45));

  for (let i = 0; i < coils; i++) {
    const bottom = z + i * step + (step - coilHeight) / 2;
    addCylinder(x, y, radius, bottom, bottom + coilHeight, colour);
  }
}
