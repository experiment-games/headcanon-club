import { shadeColour } from '../../drawing/colour';
import type { SolidDefinition } from '../definition';

const ROCK = '#9a98ac';
const MOSS = '#5f9e58';

export default {
  name: 'Boulder',
  category: 'scenery',
  width: 1,
  depth: 1,
  build({ startShape, addBox, addMark }) {
    startShape();
    addBox(0.16, 0.2, 0, 0.74, 0.8, 9, ROCK, { chamfer: 0.14, taper: 0.1, bevel: 0.05 });
    addMark({ x: 0.4, y: 0.45, z: 9 }, 3, 1, MOSS);
    addMark({ x: 0.74, y: 0.6, z: 4 }, 2, 1, shadeColour(ROCK, -0.25));
    startShape();
    addBox(0.56, 0.5, 0, 0.92, 0.9, 5, shadeColour(ROCK, 0.08), { chamfer: 0.1, taper: 0.06, bevel: 0.04 });
  },
} satisfies SolidDefinition;
