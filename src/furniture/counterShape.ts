import { shadeColour } from '../drawing/colour';
import { COLOURS } from '../drawing/palette';
import type { AddBox } from './definition';

/** A bar counter, to put something on. */
export function addCounter(addBox: AddBox): void {
  addBox(0.1, 0, 0, 0.72, 1, 15, COLOURS.navy);
  addBox(0.72, 0.06, 3, 0.76, 0.94, 12, shadeColour(COLOURS.navy, 0.18));
  addBox(0.04, 0, 15, 0.86, 1, 18, COLOURS.wood);
}
