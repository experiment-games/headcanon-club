import { shadeColour } from '../drawing/colour';
import { COLOURS } from '../drawing/palette';
import type { ShapeBuilder } from './definition';

/** The front of everything that belongs to a juice bar. */
export const BAMBOO = '#d8a95c';

/** A bar counter, to put something on. Its ends are flat, so that counters next to each other form a long one. */
export function addCounter({ startShape, addBox }: ShapeBuilder, front: string = COLOURS.navy): void {
  startShape();
  addBox(0.14, 0, 0, 0.68, 1, 2, COLOURS.dark);
  startShape();
  addBox(0.1, 0, 2, 0.72, 1, 15, front);

  for (const minY of [0.07, 0.54]) {
    startShape();
    addBox(0.7, minY, 4, 0.75, minY + 0.39, 13, shadeColour(front, 0.14));
  }

  startShape();
  addBox(0.04, 0, 15, 0.86, 1, 17, COLOURS.wood);
  addBox(0.04, 0, 17, 0.86, 1, 18, COLOURS.wood, { taper: [0.02, 0] });
}
