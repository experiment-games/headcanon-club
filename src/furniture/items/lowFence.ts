import { shadeColour } from '../../drawing/colour';
import type { SolidDefinition } from '../definition';

const WOOD = '#c98a4f';
const POSTS = [0.12, 1.36, 2.6, 3.84];

/** How high the beam along the top is, which people on skates slide along. */
const TOP = 12;

/** A fence of wood to lean on, at the edge of the water. */
export default {
  name: 'Low fence',
  category: 'scenery',
  width: 1,
  depth: 4,
  isRail: true,
  build({ startShape, addBox }) {
    for (const y of POSTS) {
      startShape();
      addBox(0.42, y - 0.07, 0, 0.58, y + 0.07, TOP - 2, shadeColour(WOOD, -0.26), { chamfer: 0.03 });
    }

    startShape();
    addBox(0.46, 0.06, 4, 0.54, 3.94, 6, shadeColour(WOOD, -0.08));
    startShape();
    addBox(0.4, 0.02, TOP - 2, 0.6, 3.98, TOP, WOOD, { bevel: 0.02 });
  },
} satisfies SolidDefinition;
