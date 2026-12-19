import { shadeColour } from '../../drawing/colour';
import type { SolidDefinition } from '../definition';

const ORANGE = '#f07f2e';

export default {
  name: 'Cone',
  category: 'sport',
  searchWords: 'traffic pylon training orange',
  width: 1,
  depth: 1,
  build({ startShape, addBox, addCylinder }) {
    startShape();
    addBox(0.28, 0.28, 0, 0.72, 0.72, 2, shadeColour(ORANGE, -0.12), { chamfer: 0.05 });
    startShape();
    addCylinder(0.5, 0.5, 0.17, 2, 7, ORANGE, { taper: 0.04 });
    addCylinder(0.5, 0.5, 0.13, 7, 11, '#fffdf6', { taper: 0.03 });
    addCylinder(0.5, 0.5, 0.1, 11, 17, ORANGE, { taper: 0.05 });
  },
} satisfies SolidDefinition;
