import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const PAINT = '#7fc6c0';
const KIBBLE = '#a8683a';

/** The colours of the stacked bowls, from bottom to top. */
const BOWLS = [COLOURS.coral, COLOURS.mustard, '#5c8fd6'];

export default {
  name: 'Pet food cupboard',
  category: 'pets',
  searchWords: 'animal cat dog kibble bowl treats',
  width: 1,
  depth: 1,
  build({ startShape, addBox, addCylinder, addHollowBox, addGlass, addBall, addMark }) {
    // Cupboard with two doors, and a paw on each
    startShape();
    addBox(0.16, 0.1, 0, 0.74, 0.9, 2, COLOURS.dark);
    startShape();
    addBox(0.14, 0.07, 2, 0.76, 0.93, 16, PAINT);

    for (const y of [0.1, 0.51]) {
      const middle = y + 0.195;
      startShape();
      addBox(0.76, y, 3, 0.79, y + 0.39, 15, shadeColour(PAINT, 0.22));
      addMark({ x: 0.79, y: middle, z: 8 }, 3, 2, COLOURS.cream);
      addMark({ x: 0.79, y: middle, z: 11 }, 1, 1, COLOURS.cream, [-2, 0]);
      addMark({ x: 0.79, y: middle, z: 11 }, 1, 1, COLOURS.cream, [0, -1]);
      addMark({ x: 0.79, y: middle, z: 11 }, 1, 1, COLOURS.cream, [2, 0]);
    }

    startShape();
    addBox(0.09, 0.03, 16, 0.84, 0.97, 18, COLOURS.wood, { bevel: 0.02 });

    // Sack of food, with a fish on it
    startShape();
    addBox(0.2, 0.1, 18, 0.5, 0.48, 31, '#f4e6c6', { chamfer: 0.04, taper: [0.06, 0.01] });
    addBox(0.23, 0.11, 31, 0.47, 0.47, 33, '#e4503f', { taper: [0.06, 0] });
    addMark({ x: 0.47, y: 0.29, z: 25 }, 4, 3, '#5c8fd6');
    addMark({ x: 0.47, y: 0.29, z: 25 }, 1, 3, '#5c8fd6', [3, -1]);

    // Bowls in each other
    BOWLS.forEach((colour, i) => {
      startShape();
      addCylinder(0.62, 0.3, 0.1, 18 + i * 2, 21 + i * 2, colour, { taper: -0.035 });
    });

    // Jar of treats
    startShape();
    addHollowBox(0.34, 0.6, 18, 0.62, 0.86, 28, '#d8eef0', { chamfer: 0.06 });
    startShape();
    addBall({ x: 0.48, y: 0.73, z: 20 }, { x: 0.12, y: 0.11, z: 5 }, KIBBLE, { minZ: 18 });
    startShape();
    addGlass(0.34, 0.6, 18, 0.62, 0.86, 28, '#d8eef0', 0.3, { chamfer: 0.06 });
    startShape();
    addCylinder(0.48, 0.73, 0.14, 28, 30, COLOURS.coral, { bevel: 0.04 });
  },
} satisfies SolidDefinition;
