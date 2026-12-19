import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SurroundingPart, SolidDefinition } from '../definition';

const IRON = '#3b4a52';
const PLANK = '#c98a4f';

const SIDES: [part: SurroundingPart, y: number][] = [
  ['left', 0.08],
  ['right', 1.84],
];

export default {
  name: 'Garden bench',
  category: 'garden',
  searchWords: 'park seat sofa chair',
  width: 1,
  depth: 2,
  seats: [
    [0, 0],
    [0, 1],
  ],
  seatHeight: 12,
  build({ startShape, addBox }) {
    // Iron sides, with a wooden armrest each
    for (const [part, y] of SIDES) {
      startShape();
      addBox(0.14, y, 0, 0.22, y + 0.08, 10, IRON);
      addBox(0.8, y, 0, 0.88, y + 0.08, 10, IRON);
      addBox(0.14, y, 8, 0.88, y + 0.08, 10, IRON);
      startShape(part);
      addBox(0.8, y, 10, 0.88, y + 0.08, 17, IRON);
      addBox(0.2, y - 0.01, 17, 0.9, y + 0.09, 19, COLOURS.darkWood, { bevel: 0.02 });
      startShape('back');
      addBox(0.12, y, 10, 0.2, y + 0.08, 30, IRON);
    }

    // Planks
    for (const [i, x] of [0.26, 0.47, 0.68].entries()) {
      startShape();
      addBox(x, 0.05, 10, x + 0.18, 1.95, 12, shadeColour(PLANK, i * 0.06 - 0.04), { bevel: 0.015 });
    }

    for (const [i, z] of [14, 20, 26].entries()) {
      startShape('back');
      addBox(0.15, 0.05, z, 0.22, 1.95, z + 4, shadeColour(PLANK, i * 0.05), { bevel: 0.02 });
    }
  },
} satisfies SolidDefinition;
