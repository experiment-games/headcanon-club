import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

/** The folded blankets that stick out of the chest: their y, colour and height. */
const BLANKETS: [y: number, colour: string, top: number][] = [
  [0.14, '#e8827a', 18],
  [0.38, '#8fd3e8', 20],
  [0.62, '#b58ad0', 17],
];

export default {
  name: 'Blanket chest',
  category: 'decoration',
  searchWords: 'box storage warm cosy bed',
  width: 1,
  depth: 1,
  build({ startShape, addBox, addMark }) {
    startShape();
    addBox(0.2, 0.06, 0, 0.8, 0.94, 12, COLOURS.wood);

    for (const y of [0.18, 0.76]) {
      startShape();
      addBox(0.19, y, 0, 0.82, y + 0.06, 12, COLOURS.metal);
    }

    for (const [y, colour, top] of BLANKETS) {
      startShape();
      addBox(0.32, y, 10, 0.74, y + 0.22, top, colour, { chamfer: 0.04, bevel: 0.03 });
      addBox(0.32, y, 13, 0.75, y + 0.22, 14, shadeColour(colour, 0.35));
    }

    // Lid, open at the back
    startShape();
    addBox(0.1, 0.05, 10, 0.2, 0.95, 26, COLOURS.darkWood, { bevel: 0.03 });
    startShape();
    addBox(0.8, 0.42, 6, 0.84, 0.58, 11, COLOURS.mustard);
    addMark({ x: 0.84, y: 0.5, z: 8 }, 1, 2, COLOURS.dark);
  },
} satisfies SolidDefinition;
