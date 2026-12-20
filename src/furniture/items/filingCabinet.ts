import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const STEEL = '#6f7396';
const DRAWERS = [3, 14, 25];

export default {
  name: 'Filing cabinet',
  category: 'decoration',
  searchWords: 'office drawers papers detective',
  width: 1,
  depth: 1,
  build({ startShape, addBox, addMark }) {
    startShape();
    addBox(0.12, 0.12, 0, 0.72, 0.88, 2, COLOURS.dark);
    startShape();
    addBox(0.1, 0.1, 2, 0.74, 0.9, 37, STEEL, { bevel: 0.02 });

    for (const z of DRAWERS) {
      startShape();
      addBox(0.74, 0.14, z, 0.78, 0.86, z + 10, shadeColour(STEEL, 0.12), { bevel: 0.01 });
      addMark({ x: 0.78, y: 0.5, z: z + 7 }, 4, 2, '#f6efe2');
      addMark({ x: 0.78, y: 0.5, z: z + 3 }, 4, 1, COLOURS.mustard);
    }

    // Papers that didn't fit any more
    for (const [i, colour] of ['#f6efe2', '#fff0c4', '#cfe8f2'].entries()) {
      startShape();
      addBox(0.2 + i * 0.03, 0.2 + i * 0.05, 37 + i * 2, 0.62, 0.66 + i * 0.04, 39 + i * 2, colour);
    }
  },
} satisfies SolidDefinition;
