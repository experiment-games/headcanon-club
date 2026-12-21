import { shadeColour } from '../drawing/colour';
import type { Point3D } from '../types';
import type { ShapeBuilder } from './definition';
import { INVENTOR } from './inventorShape';

// What the walls of the scrapyard are put together from: tyres, toolboxes and painted sheets.

export const TYRE = '#3b3a5a';
export const WOOD = '#c98a4f';
export const DARK_WOOD = '#8a5230';

/** The bright paints of the yard, for what should differ from piece to piece. */
export const PAINTS = [INVENTOR.teal, INVENTOR.red, INVENTOR.brass, INVENTOR.copper, INVENTOR.cream, '#4aa9d8'];

export interface TyreForm {
  /** In tiles. */
  radius: number;
  /** In pixels. */
  height: number;
  /** The colour of the wheel in its middle. Without it, the tyre is empty. */
  hub?: string;
}

/** A tyre that lies flat. The point is the middle of its bottom. */
export function addTyre(
  { startShape, addCylinder, addMark }: ShapeBuilder,
  { x, y, z }: Point3D,
  { radius, height, hub }: TyreForm,
): void {
  startShape();
  addCylinder(x, y, radius, z, z + height, TYRE, { bevel: 0.05 });
  addCylinder(x, y, radius + 0.004, z + height - 2, z + height - 1, shadeColour(TYRE, 0.16));

  // The profile of the tyre, on the two sides that can be seen
  for (const [stepX, stepY] of [
    [1, 0],
    [0.7, 0.7],
    [0, 1],
  ]) {
    addMark({ x: x + stepX * radius, y: y + stepY * radius, z: z + height / 2 }, 1, 2, shadeColour(TYRE, 0.3));
  }

  startShape();
  addCylinder(x, y, radius * 0.56, z + height - 0.6, z + height, hub ?? shadeColour(TYRE, -0.45));

  if (hub) {
    addMark({ x, y, z: z + height }, 2, 1, shadeColour(hub, -0.4));
  }
}

/** A toolbox with a lid and a handle. The point is the middle of its bottom, and it is long along y. */
export function addToolbox({ startShape, addBox, addMark }: ShapeBuilder, { x, y, z }: Point3D, colour: string): void {
  startShape();
  addBox(x - 0.2, y - 0.32, z, x + 0.2, y + 0.32, z + 5, colour, { chamfer: 0.03 });
  addBox(x - 0.21, y - 0.33, z + 5, x + 0.21, y + 0.33, z + 7, shadeColour(colour, -0.18), {
    chamfer: 0.03,
    bevel: 0.03,
  });
  addMark({ x: x + 0.21, y, z: z + 5 }, 2, 2, INVENTOR.paleBrass);
  addMark({ x, y: y + 0.33, z: z + 5 }, 2, 2, INVENTOR.paleBrass);
  startShape();
  addBox(x - 0.03, y - 0.14, z + 7, x + 0.03, y + 0.14, z + 8.5, INVENTOR.darkIron);
}
