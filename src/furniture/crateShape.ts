import { shadeColour } from '../drawing/colour';
import type { ShapeBuilder } from './definition';

const WOOD = '#c98a4f';

/** The inside of a crate on a counter. Whatever is in it starts at this height, in pixels. */
export const CRATE_FLOOR = 20;

const CRATE_TOP = 25;

/** Adds a low crate on a counter, which is open at the top. */
export function addCrate({ startShape, addBox }: ShapeBuilder): void {
  startShape();
  addBox(0.12, 0.1, 18, 0.78, 0.9, CRATE_FLOOR, shadeColour(WOOD, -0.25));

  for (const x of [0.12, 0.72]) {
    startShape();
    addBox(x, 0.1, 18, x + 0.06, 0.9, CRATE_TOP, WOOD);
  }

  for (const y of [0.1, 0.84]) {
    startShape();
    addBox(0.12, y, 18, 0.78, y + 0.06, CRATE_TOP, shadeColour(WOOD, 0.06));
  }
}
